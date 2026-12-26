#!/usr/bin/env bash
# scripts/make-icon.html から HP のアイコン（512・192・iPhone 用 180）を作る。Windows の Edge と PowerShell を使う
# Edge の画面なし撮影は窓の幅に下限があるため、512 で撮ってから縮める
set -euo pipefail
cd "$(dirname "$0")/.."
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
PUB="$(pwd -W)/public"
"$EDGE" --headless --disable-gpu --hide-scrollbars --window-size=512,512 --screenshot="$PUB/icon-512.png" "file:///$(pwd -W)/scripts/make-icon.html" 2>/dev/null
for pair in "192:icon-192.png" "180:apple-touch-icon.png"; do
  size="${pair%%:*}"; name="${pair#*:}"
  powershell.exe -NoProfile -Command "Add-Type -AssemblyName System.Drawing; \$s=[System.Drawing.Image]::FromFile('$PUB/icon-512.png'); \$b=New-Object System.Drawing.Bitmap $size,$size; \$g=[System.Drawing.Graphics]::FromImage(\$b); \$g.InterpolationMode='HighQualityBicubic'; \$g.DrawImage(\$s,0,0,$size,$size); \$b.Save('$PUB/$name',[System.Drawing.Imaging.ImageFormat]::Png); \$g.Dispose(); \$b.Dispose(); \$s.Dispose()"
done
echo "public/icon-512.png public/icon-192.png public/apple-touch-icon.png"
