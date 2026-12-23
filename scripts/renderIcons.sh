#!/bin/bash
# Renders every icon PNG from assets/brand/*.svg. Run by hand after changing the drawing (macOS only:
# qlmanage draws the SVG, sips resizes it). The PNGs are committed; no build runs this.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

render() { # svg size out
  qlmanage -t -s "$2" -o "$tmp" "$1" >/dev/null 2>&1
  mv "$tmp/$(basename "$1").png" "$3"
  sips -g pixelWidth -g pixelHeight "$3" | tr '\n' ' '; echo
}

render assets/brand/icon.svg 1024 assets/images/icon.png
for spec in "512 public/icons/icon-512.png" "192 public/icons/icon-192.png" \
            "180 public/icons/apple-touch-icon.png" "48 assets/images/favicon.png"; do
  set -- $spec
  cp assets/images/icon.png "$2"
  sips -z "$1" "$1" "$2" >/dev/null
  sips -g pixelWidth -g pixelHeight "$2" | tr '\n' ' '; echo
done
render assets/brand/mark.svg 512 assets/images/splash-mark.png
