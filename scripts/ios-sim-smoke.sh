#!/usr/bin/env bash
set -euo pipefail

# Smoke test de arranque en simulador iOS (T3).
# Uso: scripts/ios-sim-smoke.sh <UDID> <BUNDLE_ID> <APP_PATH> <OUT_DIR> <PREFIX>
UDID="${1:?Falta UDID del simulador}"
BUNDLE_ID="${2:?Falta bundle id}"
APP_PATH="${3:?Falta ruta al .app}"
OUT_DIR="${4:?Falta directorio de salida}"
PREFIX="${5:-iphone}"

mkdir -p "$OUT_DIR"
LOG_FILE="$OUT_DIR/${PREFIX}-launch.log"
PNG_FILE="$OUT_DIR/${PREFIX}-launch.png"

echo "=== Arrancando simulador $UDID ($PREFIX) ==="
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b

# Barra de estado limpia y determinista
xcrun simctl status_bar "$UDID" override \
  --time "09:41" \
  --batteryState charged \
  --batteryLevel 100 \
  --wifiBars 3 \
  --cellularBars 4 2>/dev/null || true

echo "=== Instalando $APP_PATH ==="
xcrun simctl uninstall "$UDID" "$BUNDLE_ID" 2>/dev/null || true
xcrun simctl install "$UDID" "$APP_PATH"

APP_EXEC=$(defaults read "$APP_PATH/Info.plist" CFBundleExecutable 2>/dev/null || echo "Valeria")
echo "Ejecutable: $APP_EXEC"

# Captura de logs del proceso durante 15s
xcrun simctl spawn "$UDID" log stream \
  --style compact \
  --predicate "process == \"$APP_EXEC\" OR eventMessage CONTAINS \"ReactNative\" OR eventMessage CONTAINS \"Unhandled JS Exception\"" \
  > "$LOG_FILE" 2>&1 &
LOG_PID=$!

echo "=== Lanzando $BUNDLE_ID ==="
LAUNCH_OUT=$(xcrun simctl launch "$UDID" "$BUNDLE_ID")
echo "$LAUNCH_OUT"
APP_PID=$(echo "$LAUNCH_OUT" | awk '{print $2}')

sleep 15

# Comprobar que el proceso sigue vivo tras 15 s (sin crash nativo al abrir)
ALIVE=0
if [ -n "$APP_PID" ] && (kill -0 "$APP_PID" 2>/dev/null || xcrun simctl spawn "$UDID" launchctl list | grep -q "$BUNDLE_ID"); then
  ALIVE=1
fi
echo "Proceso tras 15s (PID=$APP_PID): alive=$ALIVE" | tee -a "$LOG_FILE"

echo "=== Capturando pantalla en $PNG_FILE ==="
xcrun simctl io "$UDID" screenshot "$PNG_FILE"
ls -lh "$PNG_FILE" "$LOG_FILE"

kill "$LOG_PID" 2>/dev/null || true
wait "$LOG_PID" 2>/dev/null || true

# Comprobar si hubo crash report en DiagnosticReports
CRASHES=$(find "$HOME/Library/Logs/DiagnosticReports" -maxdepth 2 -name "${APP_EXEC}*" -mmin -5 2>/dev/null || true)
if [ -n "$CRASHES" ]; then
  echo "ERROR: Se detectaron crash reports recientes:" | tee -a "$LOG_FILE"
  echo "$CRASHES" | tee -a "$LOG_FILE"
  head -n 80 $(echo "$CRASHES" | head -n 1) >> "$LOG_FILE" || true
  exit 1
fi

if grep -v '^Filtering the log data' "$LOG_FILE" | grep -qE "Unhandled JS Exception|Fatal Exception|EXC_BAD_ACCESS|SIGABRT"; then
  echo "ERROR: Excepción fatal detectada en $LOG_FILE"
  tail -n 60 "$LOG_FILE"
  exit 1
fi

if [ "$ALIVE" -ne 1 ]; then
  echo "ERROR: La app no siguió viva tras 15 segundos"
  echo "--- Motivo de cierre según el sistema (RunningBoard/launchd/FrontBoard) ---"
  xcrun simctl spawn "$UDID" log show --last 3m --style compact \
    --predicate "eventMessage CONTAINS[c] \"$BUNDLE_ID\" OR eventMessage CONTAINS[c] \"$APP_EXEC\"" 2>/dev/null \
    | grep -iE "terminat|exit|crash|kill|jetsam|watchdog|reason|signal|abort" | tail -n 40 || true
  echo "--- Informes de fallo (cualquier antigüedad) ---"
  find "$HOME/Library/Logs/DiagnosticReports" "$HOME/Library/Logs/CoreSimulator" -maxdepth 3 -iname "*${APP_EXEC}*" 2>/dev/null | head -n 5
  for f in $(find "$HOME/Library/Logs/DiagnosticReports" -maxdepth 3 -iname "*${APP_EXEC}*" 2>/dev/null | head -n 1); do head -n 120 "$f"; done
  echo "--- Últimas líneas del registro de la app sin ruido del sistema ---"
  grep -vE "com.apple.(network|xpc|UIKit|Accessibility|securityd|KeyboardArbiter)|RunningBoardServices|nw_activity" "$LOG_FILE" | tail -n 60
  exit 1
fi

echo "OK: $PREFIX arrancó, siguió viva 15s y generó captura ($PNG_FILE)"
