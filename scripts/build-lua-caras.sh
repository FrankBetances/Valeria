#!/usr/bin/env bash
# Regenera android-native/valeria-ar/src/main/assets/caras/ con el dibujo real del firmware.
# Uso: scripts/build-lua-caras.sh [ruta de lua-firmware]   (por omisión ../lua-firmware)
set -euo pipefail
cd "$(dirname "$0")/.."
FW="${1:-../lua-firmware}"
[ -d "$FW/core/src" ] || { echo "No encuentro lua-firmware en $FW" >&2; exit 1; }
OUT=android-native/valeria-ar/src/main/assets/caras
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
"${CXX:-c++}" -std=c++17 -O2 -I"$FW/core/include" -I"$FW/sim" -o "$TMP/caras" \
  scripts/build-lua-caras.cpp "$FW"/core/src/*.cpp "$FW/sim/png.cpp" -lm -lz
mkdir -p "$OUT"
"$TMP/caras" "$OUT"
