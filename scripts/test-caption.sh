#!/usr/bin/env bash
# test-caption.sh — render a sample caption ("THE HEIR WALKS ALONE", t=1.0–4.0)
# onto an MP4 and extract a verification frame at t=2.0.
#
# Usage:
#   scripts/test-caption.sh                     # generates a 5s test pattern as input
#   scripts/test-caption.sh path/to/clip.mp4    # uses your clip
#
# Outputs:
#   test_caption.mp4
#   test_caption_frame.png

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FONT="${CAPTION_FONT:-$REPO_ROOT/assets/fonts/DejaVuSansCondensed-Bold.ttf}"
FALLBACK_FONT="$REPO_ROOT/assets/fonts/BarlowCondensed-Bold.ttf"
[ -f "$FONT" ] || FONT="$FALLBACK_FONT"
OUT_VIDEO="${OUT_VIDEO:-$REPO_ROOT/test_caption.mp4}"
OUT_FRAME="${OUT_FRAME:-$REPO_ROOT/test_caption_frame.png}"
INPUT="${1:-}"

if [ ! -f "$FONT" ]; then
  echo "Error: caption font not found at $FONT" >&2
  echo "Expected DejaVuSansCondensed-Bold.ttf or BarlowCondensed-Bold.ttf in assets/fonts/" >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "Error: ffmpeg not on PATH" >&2
  exit 1
fi

GENERATED_INPUT=""
if [ -z "$INPUT" ]; then
  GENERATED_INPUT="$(mktemp -t caption-input-XXXXXX).mp4"
  trap 'rm -f "$GENERATED_INPUT"' EXIT
  echo "No input provided — generating 5s 1080p test pattern at $GENERATED_INPUT"
  ffmpeg -hide_banner -loglevel error -y \
    -f lavfi -i "testsrc2=size=1920x1080:rate=30:duration=5" \
    -f lavfi -i "anullsrc=channel_layout=stereo:sample_rate=48000" \
    -shortest -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac \
    "$GENERATED_INPUT"
  INPUT="$GENERATED_INPUT"
fi

if [ ! -f "$INPUT" ]; then
  echo "Error: input not found: $INPUT" >&2
  exit 1
fi

# Manga engine R&D spec:
#   text=THE HEIR WALKS ALONE, t=1.0..4.0
#   font: DejaVu Sans Condensed Bold
#   color: warm amber 0xF2C879 (no alpha)
#   border: 2px black, 2px y-shadow
#   box: 0x0a0510 @ 65%, boxborderw=28
#   y=h-h/6-text_h/2 (lower-third), x centered
#   fontsize=44, fade: 0.4s in, 0.4s out via alpha expression
FONT_ESC="$(echo "$FONT" | sed 's|:|\\:|g')"
DRAWTEXT="drawtext=fontfile='${FONT_ESC}'\
:text='THE HEIR WALKS ALONE'\
:fontcolor=0xF2C879\
:fontsize=44\
:bordercolor=black:borderw=2\
:shadowcolor=black:shadowx=0:shadowy=2\
:box=1:boxcolor=0x0a0510@0.65:boxborderw=28\
:x=(w-text_w)/2:y=h-h/6-text_h/2\
:alpha='if(lt(t,1.4),(t-1.0)/0.4,if(gt(t,3.6),(4.0-t)/0.4,1))'\
:enable='between(t,1.0,4.0)'"

echo "Rendering captioned clip → $OUT_VIDEO"
ffmpeg -hide_banner -loglevel error -y \
  -i "$INPUT" \
  -vf "$DRAWTEXT" \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -c:a copy -movflags +faststart \
  "$OUT_VIDEO"

echo "Extracting verification frame @ t=2.0s → $OUT_FRAME"
ffmpeg -hide_banner -loglevel error -y \
  -ss 2.0 -i "$OUT_VIDEO" \
  -frames:v 1 -q:v 2 \
  "$OUT_FRAME"

echo
echo "Done."
echo "  video: $OUT_VIDEO"
echo "  frame: $OUT_FRAME"
