#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SOURCE="${1:-$ROOT/assets/branding/master.png}"
PYTHON="${ICON_PYTHON:-python3}"
[[ -f "$SOURCE" ]] || { echo "Missing icon: $SOURCE" >&2; exit 1; }
"$PYTHON" -c 'from PIL import Image' || { echo 'Pillow is required. See assets/branding/README.md.' >&2; exit 1; }
STAGE="$(mktemp -d "${TMPDIR:-/tmp}/atlas-icons.XXXXXXXX")"
trap 'rm -rf "$STAGE"' EXIT
"$PYTHON" "$ROOT/scripts/atlas-icon-assets.py" render "$STAGE" "$SOURCE"
# Use the user's converter on a directory containing only PNGs. Both executable and zsh function/alias are supported.
if command -v towebp >/dev/null 2>&1; then
  towebp "$STAGE/convert"
elif [[ -x /bin/zsh ]]; then
  /bin/zsh -ic 'command -v towebp >/dev/null || { echo "towebp not found in zsh" >&2; exit 127; }; towebp "$1"' atlas-icons "$STAGE/convert"
else
  echo 'towebp not found. Install or expose your own command first.' >&2; exit 127
fi
"$PYTHON" "$ROOT/scripts/atlas-icon-assets.py" validate "$STAGE"
# No project assets are touched before conversion and decoding succeed.
mkdir -p "$ROOT/public" "$ROOT/assets/branding" "$ROOT/assets/native"
cp "$STAGE/master.png" "$ROOT/assets/branding/master.png"
cp "$STAGE/public/"* "$ROOT/public/"
cp "$STAGE/convert/"*.webp "$ROOT/public/"
cp -R "$STAGE/native/"* "$ROOT/assets/native/"
rm -f "$ROOT/public/favicon.svg"
echo 'Updated web, PWA, Android and iOS icon assets. Run npm test and npm run build before committing.'
