#!/usr/bin/env bash
set -euo pipefail

# Recorrido de 5 pantallas en simulador iOS mediante deep links `valeria://` (T7 / A5).
# Sustituye a Maestro tras el timeout de su driver XCTest en iOS 26.2 (run 47532573478).
# Uso: scripts/ios-sim-tour.sh <UDID> <OUT_DIR> <PREFIX>
UDID="${1:?Falta UDID}"
OUT_DIR="${2:?Falta directorio de salida}"
PREFIX="${3:-iphone}"

mkdir -p "$OUT_DIR"

capture() {
  local route="$1"
  local slug="$2"
  echo "=== [$PREFIX] Abriendo valeria://$route → $slug.png ==="
  xcrun simctl openurl "$UDID" "valeria://${route}"
  sleep 4
  xcrun simctl io "$UDID" screenshot "$OUT_DIR/${PREFIX}-${slug}.png"
  ls -lh "$OUT_DIR/${PREFIX}-${slug}.png"
}

capture "welcome"    "01-welcome"
capture "aula"       "02-modo-aula"
capture "ficha"      "03-ficha"
capture "ejercicios" "04-ejercicios"
capture "ejercicio"  "05-ejercicio"

echo "OK: 5 capturas completadas para $PREFIX"
