#!/usr/bin/env bash
# Monta o EXE em qualquer sistema com Go e Python. Uso: apps/windows/montar.sh <arquivo.exe>
set -euo pipefail
sai="$(realpath -m "$1")"; cd "$(dirname "$0")"
../montar.sh "$PWD/web"; python3 icone.py icone.png icone_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o "$sai" .
echo "pronto: $sai"
