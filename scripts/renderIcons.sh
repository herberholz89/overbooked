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
# The web build's first page draws the mark from here, before any script runs.
mkdir -p public/brand && cp assets/brand/mark.svg public/brand/mark.svg

# Startup images: the mark, 96 pt wide, in the middle of the wall, for each screen in
# src/theme/startupImages.ts (keep the two lists the same; a test checks every file exists).
mkdir -p public/startup
for screen in 440x956x3 402x874x3 420x912x3 430x932x3 393x852x3 428x926x3 390x844x3 375x812x3 414x896x3 414x896x2 375x667x2; do
  IFS=x read -r w h r <<<"$screen"
  out="public/startup/$((w * r))x$((h * r)).png"
  render assets/brand/startup.svg $((96 * r)) "$out" >/dev/null
  sips -p $((h * r)) $((w * r)) --padColor 1F3B3A "$out" >/dev/null 2>&1
  sips -g pixelWidth -g pixelHeight "$out" | tr '\n' ' '; echo
done
