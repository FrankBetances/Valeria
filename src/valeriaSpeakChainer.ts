// ============================================================================
// Valeria+ · Encadenamiento seguro de locuciones con rescate temporal (P9 / B9)
//
// Combina onDone / onError del motor de voz en un único callback que dispara
// exactamente una vez, con temporizador de rescate y pausa opcional, todo
// cancelable al desmontar la pantalla. Módulo puro sin JSX.
// ============================================================================

export function createSpeakChainer(
  timers: Set<ReturnType<typeof setTimeout>>,
  isMounted: () => boolean,
) {
  return (fn: () => void, maxWaitMs = 15000, pauseMs = 0) => {
    let fired = false;
    const clear = (id: ReturnType<typeof setTimeout>) => {
      clearTimeout(id);
      timers.delete(id);
    };
    const run = () => {
      if (!isMounted()) return;
      if (pauseMs > 0) {
        const p = setTimeout(() => {
          timers.delete(p);
          if (isMounted()) fn();
        }, pauseMs);
        timers.add(p);
      } else {
        fn();
      }
    };
    const timer = setTimeout(() => {
      if (!fired) {
        fired = true;
        timers.delete(timer);
        if (isMounted()) fn();
      }
    }, maxWaitMs);
    timers.add(timer);
    const once = () => {
      if (!fired) {
        fired = true;
        clear(timer);
        run();
      }
    };
    return { onDone: once, onError: once };
  };
}
