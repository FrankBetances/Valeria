#!/usr/bin/env node
/**
 * Workaround puntual para expo/expo#52754 en expo-modules-jsi@58.0.21..23 con
 * Xcode 26.2/26.3 (Swift 6.2.3/6.2.4): `sending 'slot' risks causing data races`
 * en `JavaScriptObject.swift:946`.
 *
 * Pasa la dirección del puntero temporal como `UInt` al closure síncrono
 * `JavaScriptActor.assumeIsolated` y reconstruye el puntero dentro.
 * Idempotente; solo se ejecuta en el job de iOS, sin tocar package.json ni Android.
 */
const fs = require('fs');
const path = require('path');

const TARGET = path.join(
  __dirname,
  '..',
  'node_modules',
  'expo-modules-jsi',
  'apple',
  'Sources',
  'ExpoModulesJSI',
  'Runtime',
  'Values',
  'JavaScriptObject.swift',
);

if (!fs.existsSync(TARGET)) {
  console.log('[patch-expo-modules-jsi] No existe JavaScriptObject.swift; omitido.');
  process.exit(0);
}

const src = fs.readFileSync(TARGET, 'utf8');
if (src.includes('let slotAddr = UInt(bitPattern: slot)')) {
  console.log('[patch-expo-modules-jsi] Parche ya aplicado.');
  process.exit(0);
}

const BEFORE = `    // The isolated closure below runs synchronously on this thread.
    nonisolated(unsafe) let slot = buffer.baseAddress!
    expo.emplaceUndefined(slot)
    defer {
      expo.destroyValues(slot, 1)
    }
    // The runtime can't be deallocated during a call on its JavaScript thread, so it's borrowed without
    // a retain.
    try runtime._withUnsafeGuaranteedRef { runtime in
      try JavaScriptActor.assumeIsolated {
        try encode(JavaScriptValue.Slot(slot), runtime)
      }
    }`;

const AFTER = `    // The isolated closure below runs synchronously on this thread.
    // Workaround expo/expo#52754 (Xcode 26.2+/Swift 6.2.3+).
    let slot = buffer.baseAddress!
    let slotAddr = UInt(bitPattern: slot)
    expo.emplaceUndefined(slot)
    defer {
      expo.destroyValues(slot, 1)
    }
    // The runtime can't be deallocated during a call on its JavaScript thread, so it's borrowed without
    // a retain.
    try runtime._withUnsafeGuaranteedRef { runtime in
      try JavaScriptActor.assumeIsolated {
        let isolatedSlot = UnsafeMutablePointer<facebook.jsi.Value>(bitPattern: slotAddr)!
        try encode(JavaScriptValue.Slot(isolatedSlot), runtime)
      }
    }`;

if (!src.includes(BEFORE)) {
  console.warn('[patch-expo-modules-jsi] Bloque esperado no encontrado (¿versión distinta de expo-modules-jsi?); sin cambios.');
  process.exit(0);
}

fs.writeFileSync(TARGET, src.replace(BEFORE, AFTER), 'utf8');
console.log('[patch-expo-modules-jsi] Aplicado parche expo/expo#52754 en JavaScriptObject.swift.');
