#!/usr/bin/env bash
# Junta a página em uma pasta única, com as letras dentro, para os aplicativos funcionarem sem internet.
# Uso: apps/montar.sh <pasta de destino>
set -euo pipefail
aqui="$(cd "$(dirname "$0")" && pwd)"; web="$aqui/.."; d="$1"; mkdir -p "$d/assets" "$d/fontes" "$d/ia"
cp "$web"/{app.js,video.js,estilo.css} "$d/"; cp "$web/assets/icone.svg" "$d/assets/"; cp "$aqui"/fontes/* "$d/fontes/"; cp "$web"/ia/* "$d/ia/"
sed -e 's#<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>#<link rel="stylesheet" href="fontes/fontes.css">#' -e '/property="og:/d' -e '/apple-touch-icon/d' "$web/index.html" > "$d/index.html"
if grep -q googleapis "$d/index.html"; then echo "ainda há fonte externa" >&2; exit 1; fi
