#!/bin/bash -p
set -euo pipefail
export PATH=/usr/bin:/bin LANG=C LC_ALL=C
unset CDPATH
umask 077

fail() { printf '%s\n' "$*" >&2; exit 1; }
[[ $(/usr/bin/uname -s) = Darwin ]] || fail "The private dashboard launcher requires macOS."
uid=$(/usr/bin/id -u)
[[ $uid != 0 ]] || fail "Run the dashboard as the trusted owner, without sudo."
real_home=$(/usr/bin/dscacheutil -q user -a uid "$uid" | /usr/bin/awk '/^dir: / { sub(/^dir: /, ""); print; exit }')
[[ $real_home = /* ]] || fail "Could not resolve the account home directory."
root="$real_home/.vh-adlc-dashboard"
fixture=0
if [[ ${1:-} = --fixture ]]; then
  [[ $# -ge 3 && $2 = "$real_home/"* && $2 != "$root" && $2 != "$root/"* ]] ||
    fail "Use a separate disposable fixture directory under the account home."
  root=$2
  fixture=1
  shift 2
fi

no_acl_grants() {
  local detail
  detail=$(/bin/ls -lde "$1") || fail "Could not inspect a launcher path."
  if /usr/bin/grep -Eq '^[[:space:]]*[0-9]+:.*[[:space:]]allow[[:space:]]' <<< "$detail"; then
    fail "A launcher path has an ACL that grants additional access."
  fi
}

protected_path() {
  local path=$1 runtime=${2:-0} node owner mode group links
  [[ $path = /* && $path != *//* && $path != */./* && $path != */../* &&
     $path != */. && $path != */.. && $path != *[[:cntrl:]]* ]] ||
    fail "Use a normalized absolute physical path."
  node=$path
  while [[ $node != / ]]; do
    [[ -e $node && ! -L $node ]] || fail "Launcher inputs must exist and use physical paths."
    read -r owner mode group links <<< "$(/usr/bin/stat -f '%u %Lp %g %l' "$node")"
    [[ $owner = 0 || $owner = "$uid" ]] || fail "A launcher path has unexpected ownership."
    (( (8#$mode & 0002) == 0 )) || fail "A launcher path is writable by other users."
    if (( (8#$mode & 0020) != 0 )); then
      [[ $runtime = 1 && $group = 80 ]] || fail "A launcher path is writable by an untrusted group."
    fi
    if [[ -f $node && $links != 1 ]]; then fail "A launcher file has additional hard links."; fi
    no_acl_grants "$node"
    node=${node%/*}
    [[ -n $node ]] || node=/
  done
}

private_dir() {
  protected_path "$1"
  [[ -d $1 && $(/usr/bin/stat -f '%u %Lp' "$1") = "$uid 700" ]] ||
    fail "Dashboard settings and marketplace source directories must be owner-only."
}

private_file() {
  protected_path "$1"
  [[ -f $1 && $(/usr/bin/stat -f '%u' "$1") = "$uid" ]] || fail "Unexpected private file."
  local mode
  mode=$(/usr/bin/stat -f '%Lp' "$1")
  (( (8#$mode & 0077) == 0 )) || fail "Unexpected access to a private file."
}

sha256() {
  /usr/bin/env -i PATH=/usr/bin:/bin LC_ALL=C /usr/bin/shasum -a 256 "$1" | /usr/bin/awk '{ print $1 }'
}

tree_is_safe() {
  local tree=$1 bad listing
  bad=$(/usr/bin/find "$tree" \( ! -user "$uid" -o ! \( -type f -o -type d \) -o -perm -002 -o -perm -020 \
    -o \( -type f -links +1 \) \) -print -quit)
  [[ -z $bad ]] || fail "The selected package contains an unsafe entry."
  listing=$(/usr/bin/find "$tree" -exec /bin/ls -lde {} +)
  if /usr/bin/grep -Eq '^[[:space:]]*[0-9]+:.*[[:space:]]allow[[:space:]]' <<< "$listing"; then
    fail "The selected package grants additional ACL access."
  fi
}

valid_revision() { [[ $1 =~ ^[0-9a-f]{40}$ ]]; }

load_runtime() {
  protected_path "$1" 1
  [[ -x $1 && -f $1 ]] || fail "Choose an absolute, verified Bun executable."
}

verify_version() {
  local installed=$1 stage=${2:-0} files entries runtime_path runtime_digest
  local info="$installed/.verification"
  protected_path "$installed"
  if [[ $stage = 0 && $(/usr/bin/stat -f '%Lp' "$installed") != 500 ]]; then
    fail "The selected package was not sealed."
  fi
  tree_is_safe "$installed"
  private_file "$info/contents.sha256"
  private_file "$info/runtime"
  private_file "$info/bunfig.toml"
  files=$(/usr/bin/find "$installed" -type f ! -path "$info/contents.sha256" -print | /usr/bin/wc -l)
  entries=$(/usr/bin/wc -l < "$info/contents.sha256")
  (( files == entries )) || fail "The selected package has missing or extra files."
  (cd "$installed" && /usr/bin/env -i PATH=/usr/bin:/bin LC_ALL=C /usr/bin/shasum -a 256 -c .verification/contents.sha256 >/dev/null) ||
    fail "The selected package failed checksum verification."
  [[ -f $installed/scripts/workstream/cli.ts && -f $installed/scripts/workstream/launch.sh &&
     -f $installed/scripts/workstream/hub-server.ts && -f $installed/.claude-plugin/plugin.json ]] ||
    fail "The selected package does not contain the private dashboard."
  {
    IFS= read -r runtime_path
    IFS= read -r runtime_digest
  } < "$info/runtime"
  load_runtime "$runtime_path"
  [[ $(sha256 "$runtime_path") = "$runtime_digest" ]] || fail "The selected Bun runtime changed."
  selected_runtime=$runtime_path
}

git_source() {
  /usr/bin/env -i PATH=/usr/bin:/bin LC_ALL=C HOME="$root" GIT_CONFIG_NOSYSTEM=1 \
    GIT_CONFIG_GLOBAL=/dev/null GIT_NO_REPLACE_OBJECTS=1 /usr/bin/git --git-dir="$source/.git" "$@"
}

scratch=
staged_version=
locked=0
cleanup() {
  if [[ -n $staged_version && -d $staged_version ]]; then
    /bin/chmod -R u+rwX "$staged_version"
    /bin/rm -rf "$staged_version"
  fi
  if [[ -n $scratch && -e $scratch ]]; then
    /bin/chmod -R u+rwX "$scratch"
    /bin/rm -rf "$scratch"
  fi
  if [[ $locked = 1 ]]; then /bin/rmdir "$root/.update-lock"; fi
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

begin_update() {
  if [[ ! -e $root && ! -L $root ]]; then
    protected_path "${root%/*}"
    /bin/mkdir -m 700 "$root"
  fi
  private_dir "$root"
  /bin/mkdir -m 700 "$root/.update-lock" 2>/dev/null || fail "Another installer holds the update lock."
  locked=1
  if [[ ! -e $root/versions && ! -L $root/versions ]]; then /bin/mkdir -m 700 "$root/versions"; fi
  private_dir "$root/versions"
  scratch=$(/usr/bin/mktemp -d "$root/.install.XXXXXXXX")
}

write_selection() {
  local version=$1
  if [[ -e $root/current || -L $root/current ]]; then private_file "$root/current"; fi
  printf '%s\n' "$version" > "$scratch/current"
  /bin/mv -f "$scratch/current" "$root/current"
}

case ${1:-} in
  install)
    [[ $# = 5 ]] || fail "Usage: launch.sh install claude|codex PROTECTED_MARKETPLACE FULL_COMMIT ABSOLUTE_BUN"
    host=$2
    source=$3
    revision=$4
    runtime=$5
    valid_revision "$revision" || fail "Select the exact 40-character marketplace commit."
    case $host in
      claude) catalog=.claude-plugin/marketplace.json ;;
      codex) catalog=.agents/plugins/marketplace.json ;;
      *) fail "Choose the Claude or Codex marketplace." ;;
    esac
    [[ $source = "$real_home/"* && $source != "$root" && $source != "$root/"* ]] ||
      fail "Keep the upstream marketplace in a separate protected directory."
    private_dir "$source"
    protected_path "$source/.git"
    [[ -d $source/.git && ! -e $source/.git/commondir && ! -e $source/.git/objects/info/alternates &&
       ! -e $source/.git/objects/info/http-alternates ]] || fail "Use a standalone owner-controlled marketplace clone."
    tree_is_safe "$source/.git"
    if git_source config --local --no-includes --get-regexp '^include(if)?\.' >/dev/null; then
      fail "The protected marketplace cannot include outside Git configuration."
    fi
    [[ $(git_source cat-file -t "$revision") = commit ]] || fail "The selected Git object is not a commit."
    load_runtime "$runtime"
    begin_update
    /bin/mkdir -m 700 "$scratch/payload" "$scratch/payload/.verification"
    info="$scratch/payload/.verification"
    printf '[install]\nauto = "disable"\n' > "$info/bunfig.toml"
    (
      cd "$scratch"
      git_source cat-file blob "$revision:$catalog" |
        /usr/bin/env -i HOME="$root" PATH=/usr/bin:/bin LC_ALL=C "$runtime" --config="$info/bunfig.toml" --no-env-file --no-install -e '
          const entry = JSON.parse(await Bun.stdin.text()).plugins.filter((item) => item.name === "vh-adlc");
          const source = entry[0]?.source;
          if (entry.length !== 1 || (Bun.argv[1] === "claude"
            ? source !== "./plugins/vh-adlc"
            : source?.source !== "local" || source.path !== "./plugins/vh-adlc")) process.exit(1);' "$host"
    ) || fail "The selected marketplace revision does not specify the bundled vh-adlc plugin."
    git_source ls-tree -r --full-tree "$revision" -- plugins/vh-adlc > "$scratch/tree"
    while read -r mode kind object file; do
      [[ ( $mode = 100644 || $mode = 100755 ) && $kind = blob &&
         $file =~ ^plugins/vh-adlc/[a-zA-Z0-9_./-]+$ && $file != plugins/vh-adlc/.verification/* ]] ||
        fail "The marketplace revision contains an unsupported payload entry."
      printf '%s\n' "$object" >> "$scratch/expected"
      printf './%s\n' "${file#plugins/vh-adlc/}" >> "$scratch/files"
    done < "$scratch/tree"
    [[ -s $scratch/files ]] || fail "The marketplace payload is empty."
    git_source archive --format=tar "$revision" plugins/vh-adlc |
      /usr/bin/tar -xf - -C "$scratch/payload" --strip-components 2
    (
      cd "$scratch/payload"
      git_source hash-object --no-filters --stdin-paths < "$scratch/files" > "$scratch/actual"
      /usr/bin/cmp -s "$scratch/expected" "$scratch/actual"
    ) || fail "The archived payload does not exactly match the selected commit."
    printf '%s\n%s\n' "$runtime" "$(sha256 "$runtime")" > "$info/runtime"
    (
      cd "$scratch/payload"
      /usr/bin/find . -type f ! -path './.verification/contents.sha256' -exec \
        /usr/bin/env -i PATH=/usr/bin:/bin LC_ALL=C /usr/bin/shasum -a 256 {} + > .verification/contents.sha256
      /bin/chmod -R go-rwx,u-w .
      /bin/chmod 700 .
    )
    verify_version "$scratch/payload" 1
    selected="$root/versions/$revision"
    if [[ -e $selected || -L $selected ]]; then
      verify_version "$selected"
      /usr/bin/cmp -s "$info/runtime" "$selected/.verification/runtime" ||
        fail "This revision is already installed with another Bun runtime."
    else
      stage_path="$root/versions/${scratch##*/}"
      [[ ! -e $stage_path && ! -L $stage_path ]] || fail "An unrelated installation stage already exists."
      /bin/mv "$scratch/payload" "$stage_path"
      staged_version="$stage_path"
      /bin/chmod 500 "$staged_version"
      /bin/mv "$staged_version" "$selected"
    fi
    if [[ ! -e $root/launch.sh && ! -L $root/launch.sh ]]; then
      /usr/bin/install -m 500 "$selected/scripts/workstream/launch.sh" "$root/launch.sh"
    else
      private_file "$root/launch.sh"
    fi
    write_selection "$revision"
    printf 'Selected vh-adlc marketplace commit %s\n' "$revision"
    ;;
  select)
    [[ $# = 2 ]] && valid_revision "$2" || fail "Usage: launch.sh select INSTALLED_FULL_COMMIT"
    begin_update
    verify_version "$root/versions/$2"
    write_selection "$2"
    ;;
  exec)
    shift
    private_dir "$root"
    private_dir "$root/versions"
    private_file "$root/current"
    IFS= read -r revision < "$root/current"
    [[ $(/usr/bin/wc -l < "$root/current") -eq 1 ]] && valid_revision "$revision" || fail "Invalid active package selection."
    selected="$root/versions/$revision"
    verify_version "$selected"
    case ${1:-} in hub|help|--help) ;; *) fail "Use the trusted launcher for private hub commands." ;; esac
    if [[ $fixture = 1 && ${1:-} = hub && ${2:-} != prepare && ${2:-} != copy ]]; then
      fail "Run the private hub fixture through the local verifier."
    fi
    cd "$selected"
    exec /usr/bin/env -i HOME="$root" PATH=/usr/bin:/bin LC_ALL=C TERM=dumb "$selected_runtime" \
      --config="$selected/.verification/bunfig.toml" --no-env-file --no-install \
      "$selected/scripts/workstream/cli.ts" "$@"
    ;;
  *) fail "Usage: launch.sh install|select|exec ..." ;;
esac
