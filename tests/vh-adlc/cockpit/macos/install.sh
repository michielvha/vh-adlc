#!/bin/bash
set -euo pipefail
umask 077

source_dir=$(cd -- "$(dirname -- "$0")" && pwd)
applications="$HOME/Applications"
app="$applications/vh-adlc Desktop Probe.app"
source_hash=$(/usr/bin/shasum -a 256 "$source_dir/main.m" "$source_dir/install.sh" | /usr/bin/awk '{ print $1 }')

if [[ $# -gt 1 || ( $# -eq 1 && $1 != --replace ) ]]; then
    printf 'Usage: %s [--replace]\n' "$0" >&2
    exit 1
fi

if [[ -e "$app" ]]; then
    if [[ -L "$app" || ! -f "$app/Contents/Resources/source.sha256" ]] ||
        ! /usr/bin/codesign --verify --strict -R '=identifier "pro.vhco.vh-adlc-desktop-probe"' "$app"; then
        printf 'The existing app is not a verified Desktop Probe installation\n' >&2
        exit 1
    fi
    if [[ $(cat "$app/Contents/Resources/source.sha256") == "$source_hash" ]]; then
        printf 'Already installed at %s\n' "$app"
        exit 0
    fi
    if [[ ${1:-} != --replace ]]; then
        printf 'An existing app at %s has a different build. Use --replace to keep a backup and update it.\n' "$app" >&2
        exit 1
    fi
fi

mkdir -p "$applications"
build=$(mktemp -d "$applications/.vh-adlc-probe.XXXXXXXX")
trap 'rm -rf -- "$build"' EXIT
staged="$build/vh-adlc Desktop Probe.app"
mkdir -p "$staged/Contents/MacOS" "$staged/Contents/Resources"
cat > "$staged/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key><string>vh-adlc-desktop-probe</string>
    <key>CFBundleIdentifier</key><string>pro.vhco.vh-adlc-desktop-probe</string>
    <key>CFBundleName</key><string>vh-adlc Desktop Probe</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleVersion</key><string>1</string>
    <key>LSMinimumSystemVersion</key><string>14.0</string>
    <key>LSUIElement</key><true/>
</dict>
</plist>
PLIST
printf '%s\n' "$source_hash" > "$staged/Contents/Resources/source.sha256"
/usr/bin/xcrun clang -Wall -Wextra -Werror -fobjc-arc -mmacosx-version-min=14.0 \
    -framework AppKit -framework CoreGraphics -framework ImageIO -framework ScreenCaptureKit \
    "$source_dir/main.m" -o "$staged/Contents/MacOS/vh-adlc-desktop-probe"
/usr/bin/codesign --sign - "$staged"
/usr/bin/codesign --verify --strict "$staged"
if [[ -e "$app" ]]; then
    backup=$(mktemp -d "$applications/.vh-adlc-probe-backup.XXXXXXXX")
    mv "$app" "$backup/"
    printf 'Previous build kept at %s\n' "$backup"
fi
if ! mv -n "$staged" "$app" || [[ -e "$staged" ]]; then
    if [[ -n ${backup:-} && ! -e "$app" ]]; then mv "$backup/${app##*/}" "$app"; fi
    printf 'Could not install Desktop Probe\n' >&2
    exit 1
fi
printf 'Installed at %s\n' "$app"
