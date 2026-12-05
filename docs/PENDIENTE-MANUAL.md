# Pendiente del manual (apuntado por Frank el 5/12/2026)

1. **Cédulas visuales (modo aula, `manual-casos-de-uso.html`, tarea «Preparar el plan de la sesión y usar Cédulas Especiales»).**
   El manual dice que las seis cédulas son «espera tranquila, transición de mesa, asamblea, ducha o calma auditiva». Ninguna existe.
   Las reales (`src/ValeriaAula/aulaCedulas.ts`): cambiar de actividad, esperar mi turno, cuando hay mucho ruido,
   empezar la práctica en casa, pedir ayuda o descanso, terminar y recoger. Hay que corregir el texto, revisar su captura
   y regenerar el PDF y el DOCX.
2. **Repaso del manual v18 entero contra el código.** El v18 (P10, Antigravity) se regeneró sin contrastar cada tarea con
   su pantalla: ya han salido dos errores (registro, R56, corregido en `290aadf8`; cédulas, punto 1). Cada capítulo se
   comprueba contra su pantalla y sus textos de `src/i18n/strings.es.ts`, y cada captura se mira.
