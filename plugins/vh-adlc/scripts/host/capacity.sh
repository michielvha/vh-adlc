#!/usr/bin/env bash
# Host capacity check, run before any fan-out: creating a worktree, starting another session or
# sub-agent, or launching parallel or long local work (reviews, test suites, cluster runs).
#
# Usage: capacity.sh [--no-load] [PATH...]   (defaults to the working directory and the temp directory)
# --no-load checks the disk only, for work that only reads: no load average and no number of items.
# Prints one line per check and ends with `capacity: ok` (exit 0) or `capacity: blocked` (exit 1).
#
# Thresholds, each overridable through the environment:
#   VH_ADLC_MIN_FREE_GIB           free space on each filesystem          (default 20, or a quarter of a smaller one)
#   VH_ADLC_MAX_USED_PCT           used share of each filesystem          (no default: checked only when set)
#   VH_ADLC_MAX_BTRFS_METADATA_PCT used share of allocated btrfs metadata (default 80)
#   VH_ADLC_MAX_LOAD_PER_CPU       one-minute load average per CPU        (default 2)
#
# The line `sessions: N ...` says how many items of one chat may run here. scripts/items/host.ts reads it, so
# its words are a contract. N follows the CPUs and the memory, unless ~/.config/vh-adlc/max-running holds a number (1 to 9999).
# That is a file and not a variable, because a command over ssh does not read a shell profile.
#
# Btrfs needs its own check: when metadata chunks are full and no device has unallocated space for a
# new one, every write stalls or fails with "No space left on device" while df still reports free space.
# Per-device unallocated space, the real limit, is readable only as root, so the unprivileged check
# uses a conservative metadata ratio instead.
set -u

min_free_gib=${VH_ADLC_MIN_FREE_GIB:-}
max_used_pct=${VH_ADLC_MAX_USED_PCT:-}
max_meta_pct=${VH_ADLC_MAX_BTRFS_METADATA_PCT:-80}
max_load_per_cpu=${VH_ADLC_MAX_LOAD_PER_CPU:-2}

check_load=1
if [ "${1:-}" = "--no-load" ]; then
  check_load=0
  shift
fi
if [ "$#" -gt 0 ]; then
  paths=("$@")
else
  paths=("$PWD" "${TMPDIR:-/tmp}")
fi

blocked=0
if [ -n "$min_free_gib" ] && ! [[ $min_free_gib =~ ^[0-9]{1,9}([.][0-9]{1,3})?$ ]]; then
  echo "blocked VH_ADLC_MIN_FREE_GIB: must be a number of GiB with at most three decimals"
  blocked=1
  min_free_gib=
fi
nl='
'
seen=$nl

# gt A B: succeeds when the number A is greater than B (decimals allowed).
gt() { awk -v a="$1" -v b="$2" 'BEGIN { exit !(a + 0 > b + 0) }'; }

for path in "${paths[@]}"; do
  if [ ! -e "$path" ]; then
    echo "blocked $path: path does not exist"
    blocked=1
    continue
  fi
  # POSIX df: filesystem, 1024-blocks, used, available, capacity, mounted on. Both names may contain spaces, so the
  # row is read from the last numbers before a mount point. Printed here: size, available and used share, and on a
  # line of its own the mount, whole.
  line=$(df -Pk "$path" 2>/dev/null | awk 'NR == 2 {
    rest = $0
    while (match(rest, /[ \t][0-9]+[ \t]+[0-9]+[ \t]+-?[0-9]+[ \t]+[0-9]+%[ \t]+\//)) {
      split(substr(rest, RSTART, RLENGTH), n); sub(/%/, "", n[4])
      rest = substr(rest, RSTART + RLENGTH - 1); found = n[1] " " n[3] " " n[4] "\n" rest
    }
    if (found != "") print found
  }')
  if [ -z "$line" ]; then
    echo "blocked $path: df could not read the filesystem"
    blocked=1
    continue
  fi
  mount=${line#*"$nl"}
  read -r size_kib avail_kib used_pct <<<"${line%%"$nl"*}"
  case "$seen" in *"$nl$mount$nl"*) continue ;; esac
  seen="$seen$mount$nl"

  # Whole KiB decide, each rounded once and up; only what is printed is rounded to read easily.
  if [ -n "$min_free_gib" ]; then
    thousandths=${min_free_gib#*.}000
    if [ "$thousandths" = "${min_free_gib}000" ]; then thousandths=000; fi
    min_kib=$((((10#${min_free_gib%%.*} * 1000 + 10#${thousandths:0:3}) * 1048576 + 999) / 1000))
    limit="limit: $min_free_gib GiB free"
  else
    min_kib=$(((size_kib + 3) / 4))
    if [ "$min_kib" -gt 20971520 ]; then min_kib=20971520; fi
    limit="limit: $(awk -v k="$min_kib" 'BEGIN { v = sprintf("%.1f", k / 1048576); sub(/[.]0$/, "", v); print v }') GiB free"
  fi
  state=ok
  if [ "$avail_kib" -lt "$min_kib" ]; then
    state=blocked
  fi
  if [ -n "$max_used_pct" ]; then
    limit="$limit, below ${max_used_pct}% used"
    if ! gt "$max_used_pct" "$used_pct"; then
      state=blocked
    fi
  fi
  if [ "$state" = blocked ]; then
    blocked=1
    # Cut off and not rounded, so that room just below the limit does not read as the limit.
    free_gib=$(awk -v k="$avail_kib" 'BEGIN { printf "%.2f", int(k / 1048576 * 100) / 100 }')
  else
    free_gib=$(awk -v k="$avail_kib" 'BEGIN { printf "%.1f", k / 1048576 }')
  fi
  echo "$state $mount: ${free_gib} GiB free, ${used_pct}% used ($limit)"

  fstype=$(stat -f -c %T "$path" 2>/dev/null || true)
  if [ "$fstype" = "btrfs" ] && command -v findmnt >/dev/null 2>&1; then
    uuid=$(findmnt -no UUID --target "$path" 2>/dev/null | head -n 1)
    alloc="/sys/fs/btrfs/$uuid/allocation/metadata"
    if [ -n "$uuid" ] && [ -r "$alloc/total_bytes" ] && [ -r "$alloc/bytes_used" ]; then
      meta_pct=$(awk -v u="$(cat "$alloc/bytes_used")" -v t="$(cat "$alloc/total_bytes")" \
        'BEGIN { if (t > 0) printf "%.1f", u * 100 / t; else print 0 }')
      state=ok
      if ! gt "$max_meta_pct" "$meta_pct"; then
        state=blocked
        blocked=1
      fi
      echo "$state $mount: btrfs metadata ${meta_pct}% of its allocated chunks used (limit: below ${max_meta_pct}%; if blocked, the owner frees space or runs a filtered balance as root)"
    fi
  fi
done

cpus=$(getconf _NPROCESSORS_ONLN 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 1)
if [ -r /proc/loadavg ]; then
  load1=$(awk '{ print $1 }' /proc/loadavg)
else
  load1=$(sysctl -n vm.loadavg 2>/dev/null | awk '{ gsub("[{}]", ""); print $1 }')
fi
if [ "$check_load" -eq 1 ] && [ -n "${load1:-}" ]; then
  limit=$(awk -v c="$cpus" -v m="$max_load_per_cpu" 'BEGIN { print c * m }')
  state=ok
  if gt "$load1" "$limit"; then
    state=blocked
    blocked=1
  fi
  echo "$state load: ${load1} over ${cpus} CPUs (limit: ${limit})"
fi

# Work that only reads starts no item, so the number of items does not matter to it and is not read.
if [ "$check_load" -eq 1 ]; then
  own="${HOME:-}/.config/vh-adlc/max-running"
  if [ -e "$own" ] || [ -L "$own" ]; then
    # Every blank goes only from the ends, so two numbers never read as one.
    count=$(awk 'NR == 1 { gsub(/^[ \t\r]+|[ \t\r]+$/, ""); n = $0 } NR > 1 && /[^ \t\r]/ { n = "" ; exit } END { print n }' "$own" 2>/dev/null)
    case "$count" in
      '' | 0* | *[!0-9]* | ?????*)
        echo "blocked sessions: ~/.config/vh-adlc/max-running must hold one whole number from 1 to 9999, without a leading zero"
        blocked=1
        ;;
      *) echo "sessions: $count from ~/.config/vh-adlc/max-running" ;;
    esac
  else
    # A test points VH_ADLC_MEMINFO at a file of its own. macOS has no such file.
    memory=$(awk '$1 == "MemTotal:" { print $2 }' "${VH_ADLC_MEMINFO:-/proc/meminfo}" 2>/dev/null)
    case "$memory" in '' | *[!0-9]*) memory=$(sysctl -n hw.memsize 2>/dev/null | awk '{ printf "%.0f", $1 / 1024 }') ;; esac
    # $memory is in KiB. One item for each CPU and each 4 GiB, and never fewer than 3.
    count=0
    size=unknown
    if [ -n "$memory" ]; then
      count=$(((memory + 2097152) / 4194304))
      size="$(((memory + 524288) / 1048576)) GiB"
    fi
    if [ "$count" -gt "$cpus" ]; then count=$cpus; fi
    if [ "$count" -lt 3 ]; then count=3; fi
    echo "sessions: $count by default ($cpus CPUs, $size memory)"
  fi
fi

if [ "$blocked" -ne 0 ]; then
  echo "capacity: blocked"
  exit 1
fi
echo "capacity: ok"
