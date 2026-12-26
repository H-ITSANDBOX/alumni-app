#!/usr/bin/env bash
# HP の画面を、幅 320・390・1280 × ページ（/・/join・/install）で撮る。Windows の Edge を使う
# 1枚の PNG に、実際の画面の高さの窓を4つ横に並べ、それぞれ1画面分ずつ下へ動かした状態を写す
# （Edge の画面なし撮影は窓の幅に下限があるため、幅を決めた iframe の中に開く）
# 出力: .superpowers/screens/<ページ>-<幅>.png（git の対象外）
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=.superpowers/screens
DIST="$OUT/dist"
PORT=8091
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"

rm -rf "$OUT" && mkdir -p "$OUT"
npx expo export -p web --output-dir "$DIST" > "$OUT/build.log" 2>&1 || grep -q Exported "$OUT/build.log"
node scripts/serve-dist.js "$DIST" "$PORT" > /dev/null &
SERVER=$!
trap 'kill $SERVER 2>/dev/null || true' EXIT
sleep 1

for width in 320 390 1280; do
  if [ "$width" = 1280 ]; then height=900; else height=844; fi
  for page in top join install; do
    if [ "$page" = top ]; then url=/; else url="/$page"; fi
    frames=""
    for i in 0 1 2 3; do
      frames="$frames<iframe src='$url' data-i='$i' style='width:${width}px;height:${height}px;border:0;background:#fff;margin-right:8px'></iframe>"
    done
    cat > "$DIST/shot.html" <<HTML
<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#777;white-space:nowrap">$frames
<script>
setTimeout(() => {
  for (const f of document.querySelectorAll('iframe')) {
    const w = f.contentWindow, y = Number(f.dataset.i) * $height;
    w.scrollTo(0, y);
    for (const el of w.document.querySelectorAll('*')) {
      if (el.scrollHeight > el.clientHeight + 10 && /auto|scroll/.test(w.getComputedStyle(el).overflowY)) el.scrollTop = y;
    }
  }
}, 6000);
</script></body></html>
HTML
    total=$(( (width + 8) * 4 ))
    "$EDGE" --headless --disable-gpu --hide-scrollbars --virtual-time-budget=20000 \
      --window-size="$total,$height" --screenshot="$(pwd -W)/$OUT/$page-$width.png" "http://localhost:$PORT/shot.html" 2>/dev/null
    echo "$OUT/$page-$width.png"
  done
done
