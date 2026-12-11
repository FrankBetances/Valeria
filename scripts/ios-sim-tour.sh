#!/usr/bin/env bash
set -euo pipefail

# Recorrido de 5 pantallas en simulador iOS mediante deep links `valeria://` + AXe (T7 / A5).
# En iOS 26+, `xcrun simctl openurl` muestra el diálogo del sistema «Open in "Valeria+"?»;
# AXe pulsa «Open» (por etiqueta de accesibilidad o, como respaldo, por coordenadas lógicas).
# Uso: scripts/ios-sim-tour.sh <UDID> <OUT_DIR> <PREFIX>
UDID="${1:?Falta UDID}"
OUT_DIR="${2:?Falta directorio de salida}"
PREFIX="${3:-iphone}"

mkdir -p "$OUT_DIR"

# 1) Bienvenida: la app ya está abierta en Welcome tras ios-sim-smoke.sh (sin diálogo).
echo "=== [$PREFIX] Captura inicial → 01-welcome.png ==="
sleep 2
xcrun simctl io "$UDID" screenshot "$OUT_DIR/${PREFIX}-01-welcome.png"
ls -lh "$OUT_DIR/${PREFIX}-01-welcome.png"

# Respaldo de coordenadas lógicas para el botón «Open» del alert del sistema en iOS 26.2:
#   - iPhone 16 Pro (402x874 pt): x ≈ 68%, y ≈ 54%
#   - iPad Air 13"  (1032x1376 pt): x ≈ 57%, y ≈ 50.8%
read -r FALLBACK_X FALLBACK_Y < <(python3 - "$UDID" "$PREFIX" <<'PY'
import json, re, subprocess, sys
udid, prefix = sys.argv[1], sys.argv[2]
w, h = (402, 874) if prefix == "iphone" else (1032, 1376)
try:
    out = subprocess.check_output(["axe", "--output", "json", "displays", "--udid", udid], text=True, stderr=subprocess.DEVNULL)
    data = json.loads(out)
    # Buscar width/height en el JSON de displays si existe
    text = json.dumps(data)
    mw = re.search(r'"width"\s*:\s*(\d+(?:\.\d+)?)', text)
    mh = re.search(r'"height"\s*:\s*(\d+(?:\.\d+)?)', text)
    if mw and mh:
        pw, ph = float(mw.group(1)), float(mh.group(1))
        if 300 <= pw <= 1600 and 500 <= ph <= 2000:
            w, h = pw, ph
except Exception:
    pass
if w < 600:
    print(int(round(w * 0.68)), int(round(h * 0.54)))
else:
    print(int(round(w * 0.57)), int(round(h * 0.508)))
PY
)
echo "[$PREFIX] Coordenadas de respaldo para botón Open: x=$FALLBACK_X y=$FALLBACK_Y"

FIRST_OPEN=1
dismiss_open_alert() {
  sleep 1.5
  if axe tap --label "Open" --udid "$UDID" >/dev/null 2>&1; then
    echo "[$PREFIX] Diálogo aceptado vía axe tap --label Open"
    FIRST_OPEN=0
  elif [ "$FIRST_OPEN" -eq 1 ]; then
    echo "[$PREFIX] Primer openurl sin --label Open en árbol; usando coordenadas ($FALLBACK_X, $FALLBACK_Y)"
    axe tap -x "$FALLBACK_X" -y "$FALLBACK_Y" --udid "$UDID" || true
    FIRST_OPEN=0
  fi
}

capture() {
  local route="$1"
  local slug="$2"
  echo "=== [$PREFIX] Abriendo valeria://$route → $slug.png ==="
  xcrun simctl openurl "$UDID" "valeria://${route}"
  dismiss_open_alert
  sleep 3
  xcrun simctl io "$UDID" screenshot "$OUT_DIR/${PREFIX}-${slug}.png"
  ls -lh "$OUT_DIR/${PREFIX}-${slug}.png"
}

capture "aula"         "02-modo-aula"
capture "ficha"        "03-ficha"
capture "ejercicios"   "04-ejercicios"
capture "ejercicio"    "05-ejercicio"
capture "micro-retos"  "06-micro-retos"
capture "aula-plan"    "07-aula-plan"
capture "seguimiento"  "08-seguimiento"
capture "rutina-casa"  "09-rutina-casa"
capture "aula-hub"     "10-aula-hub"
capture "aula-cedulas" "11-aula-cedulas"
capture "aula-informe" "12-aula-informe"
capture "steam"        "13-steam"
capture "ra"           "14-ra"
capture "aventuras"    "15-aventuras"
capture "academia"     "16-academia"
capture "cartera"      "17-cartera"

echo "=== [$PREFIX] Resumen SHA-256 de capturas ==="
shasum -a 256 "$OUT_DIR/${PREFIX}-"*.png
echo "OK: 17 capturas completadas para $PREFIX"
