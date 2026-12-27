#!/usr/bin/env bash
# El lector de marcas, minificado con las reglas del módulo (consumer-rules.pro), sobre las
# mismas fotos: lo que R8 rompa se ve aquí y no en el teléfono. Con el android.jar de la API
# mínima, además, dice qué métodos de Java usa que ese Android no tiene.
#   minificado.sh $ANDROID_HOME/build-tools/36.0.0/lib/d8.jar CARPETA_DE_FOTOS [android-24/android.jar]
set -euo pipefail
cd "$(dirname "$0")"; aqui=$PWD; t="$aqui/build/minificado"; mkdir -p "$t"
printf -- '-keep class MainKt { public static void main(java.lang.String[]); }\n-keep class groovy.** { *; }\n-keep class org.apache.groovy.** { *; }\n-keep class org.codehaus.groovy.** { *; }\n-dontwarn **\n-keepattributes *\n' > "$t/p.pro"
cat ../../android-native/valeria-ar/consumer-rules.pro >> "$t/p.pro"
lib="$aqui/build/install/ar-prueba/lib"
java -cp "$1" com.android.tools.r8.R8 --release --classfile --output "$t/min.jar" --pg-conf "$t/p.pro" --lib "$(dirname "$(dirname "$(readlink -f "$(command -v java)")")")" "$lib"/{ar-prueba,boofcv,ddogleg,ejml,georegression,kotlin}*.jar 2>&1 | grep -i 'error' || true
echo "Minificado: $(stat -c %s "$t/min.jar") bytes"
java -cp "$t/min.jar:$(ls "$lib"/groovy*.jar | paste -sd:)" MainKt "$2" | tail -3
if [ -n "${3:-}" ]; then
  java -cp "$1" com.android.tools.r8.tracereferences.TraceReferences --check --lib "$3" --source "$t/min.jar" 2>&1 | grep -v 'groovy\|javax/imageio\|java/awt\|^Picked' | head -40 || true
fi
