#!/usr/bin/env bash
# Monta e assina o APK só com as ferramentas oficiais do Android, sem Gradle.
# Precisa de: BUILD_TOOLS, ANDROID_JAR, CHAVE (keystore com o apelido "estudio80") e SENHA_CHAVE.
# Uso: apps/android/montar.sh <arquivo.apk>
set -euo pipefail
aqui="$(cd "$(dirname "$0")" && pwd)"; sai="$(realpath -m "$1")"; t="$(mktemp -d)"
"$aqui/../montar.sh" "$t/assets"
"$BUILD_TOOLS/aapt2" compile --dir "$aqui/res" -o "$t/res.zip"
"$BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest "$aqui/AndroidManifest.xml" -A "$t/assets" -o "$t/base.apk" "$t/res.zip"
mkdir -p "$t/classes" "$t/dex"
# -parameters: sem ele, o d8 falha com classes internas geradas pelo Java 21
javac -parameters -nowarn -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d "$t/classes" $(find "$aqui/src" -name '*.java')
"$BUILD_TOOLS/d8" --release --min-api 29 --lib "$ANDROID_JAR" --output "$t/dex" $(find "$t/classes" -name '*.class')
(cd "$t/dex" && zip -q "$t/base.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f 4 "$t/base.apk" "$sai"
export SENHA_CHAVE; "$BUILD_TOOLS/apksigner" sign --ks "$CHAVE" --ks-key-alias estudio80 --ks-pass env:SENHA_CHAVE "$sai"
"$BUILD_TOOLS/apksigner" verify "$sai" && echo "pronto: $sai"
