#!/bin/sh
# Builds, then copies the app to the Kindle plugged in over USB (macOS: /Volumes/Kindle).
# Usage: tools/deploy.sh [Kindle documents folder]

set -e
cd "$(dirname "$0")/.."

KINDLE_DOCS="${1:-/Volumes/Kindle/documents}"

if [ ! -d "$KINDLE_DOCS" ]; then
    echo "Kindle not connected ($KINDLE_DOCS not found)"
    exit 1
fi

python3 tools/build.py --bump

rm -rf "${KINDLE_DOCS:?}/IllusionPresident"
cp -R build/documents/IllusionPresident "$KINDLE_DOCS/"
cp build/documents/IllusionPresident.sh "$KINDLE_DOCS/"
echo "App copied to $KINDLE_DOCS"

# macOS creates ._* files on every copy: remove them.
dot_clean -m "$KINDLE_DOCS/IllusionPresident" 2>/dev/null || true
rm -f "${KINDLE_DOCS:?}/._IllusionPresident.sh"
