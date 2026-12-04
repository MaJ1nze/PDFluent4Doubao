#!/bin/sh
set -eu

extension_id=${1:-}
case "$extension_id" in
  ''|*[!a-p]*) echo 'Usage: sh install.sh <Chrome extension ID>' >&2; exit 1 ;;
esac
if [ "$(uname -s)" != Darwin ] || [ "${#extension_id}" -ne 32 ]; then
  echo 'PDFluent requires macOS and a 32-character Chrome extension ID.' >&2
  exit 1
fi

host=io.github.maj1nze.pdfluent
app=${PDFLUENT_APP_PATH:-"$HOME/Applications/PDFluent.app"}
host_dir=${PDFLUENT_CHROME_DATA:-"$HOME/Library/Application Support/Google/Chrome"}/NativeMessagingHosts
source_app=${2:-"$(dirname "$0")/PDFluent.app"}
if [ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$source_app/Contents/Info.plist")" != "$host" ]; then
  echo 'The PDFluent app bundle is missing or invalid.' >&2
  exit 1
fi
/usr/bin/codesign --verify --strict "$source_app"

umask 077
mkdir -p "$(dirname "$app")" "$host_dir"
app_dir=$(cd "$(dirname "$app")" && pwd -P)
app="$app_dir/$(basename "$app")"
host_dir=$(cd "$host_dir" && pwd -P)
manifest="$host_dir/$host.json"
if [ -d "$manifest" ]; then
  echo 'The native messaging manifest path is in use by a directory.' >&2
  exit 1
fi
lock="$app_dir/.pdfluent-install.lock"
mkdir "$lock"
stage=
config=
committed=false
replaced=false
cleanup() {
  if [ "$committed" = false ] && [ -n "$stage" ]; then
    if [ "$replaced" = true ]; then mv "$app" "$stage/Failed-PDFluent.app" || true; fi
    if [ -d "$stage/Previous-PDFluent.app" ] && [ ! -e "$app" ]; then
      mv "$stage/Previous-PDFluent.app" "$app" || true
    fi
  fi
  if [ -n "$config" ]; then rm -f "$config"; fi
  if [ -n "$stage" ] && [ ! -d "$stage/Previous-PDFluent.app" ]; then rm -rf "$stage"; fi
  rmdir "$lock"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

stage=$(mktemp -d "$app_dir/.pdfluent-install.XXXXXX")
config=$(mktemp "$host_dir/.pdfluent-host.XXXXXX")
/usr/bin/plutil -create xml1 "$config"
/usr/bin/plutil -insert name -string "$host" "$config"
/usr/bin/plutil -insert description -string 'PDFluent macOS PDF selection companion' "$config"
/usr/bin/plutil -insert path -string "$app/Contents/MacOS/PDFluent" "$config"
/usr/bin/plutil -insert type -string stdio "$config"
/usr/bin/plutil -insert allowed_origins -array "$config"
/usr/bin/plutil -insert allowed_origins.0 -string "chrome-extension://$extension_id/" "$config"
/usr/bin/plutil -convert json "$config"
chmod 600 "$config"

if [ -e "$app" ]; then
  if [ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Contents/Info.plist")" != "$host" ]; then
    echo "Choose an installation path for PDFluent that is available." >&2
    exit 1
  fi
fi
if ! cmp -s "$source_app/Contents/MacOS/PDFluent" "$app/Contents/MacOS/PDFluent"; then
  /usr/bin/ditto "$source_app" "$stage/PDFluent.app"
  if [ -d "$app" ]; then mv "$app" "$stage/Previous-PDFluent.app"; fi
  mv "$stage/PDFluent.app" "$app"
  replaced=true
fi
mv -f "$config" "$manifest"
committed=true
printf '%s\n' "$app" "$manifest"
