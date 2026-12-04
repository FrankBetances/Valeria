// ============================================================================
// Valeria+ · Cédulas visuales de anticipación e historias sociales (P6 / E3)
//
// Secuencias visuales breves («Primero · Después · Final») pensadas para
// anticipar cambios de actividad, espera de turno, calma sonora o inicio en
// casa. Cero datos personales: solo títulos cortos y pasos con icono. Las
// cédulas creadas por el docente/familia se guardan cifradas en
// `@valeria_aula_cedulas` (XChaCha20-Poly1305).
// ============================================================================
import { STORAGE_KEYS } from '../valeriaTheme';
import { randomHex, readEncryptedJSON, writeEncryptedJSON } from '../valeriaCrypto';
import { withLock } from '../valeriaFollowUp';
import type { UiLang } from '../valeriaUiLang';

export type CedulaCategoria = 'transicion' | 'aula' | 'casa' | 'sensorial';
export type CedulaIcono = 'clock' | 'ear' | 'hand' | 'heart' | 'home' | 'sparkles' | 'check' | 'music';

export const CEDULA_ICONS: readonly CedulaIcono[] = [
  'clock', 'ear', 'hand', 'heart', 'home', 'sparkles', 'check', 'music',
];
export const CEDULA_CATEGORIAS: readonly CedulaCategoria[] = ['transicion', 'aula', 'casa', 'sensorial'];
export const MAX_CUSTOM_CEDULAS = 20;

export interface CedulaPaso {
  readonly id: string;
  readonly icono: CedulaIcono;
  readonly texto: string;
}

export interface CedulaVisual {
  readonly id: string;
  readonly titulo: string;
  readonly categoria: CedulaCategoria;
  readonly pasos: readonly CedulaPaso[];
  readonly custom?: boolean;
}

interface CedulaLocalized {
  titulo: string;
  pasos: readonly string[];
}

interface BuiltInSpec {
  id: string;
  categoria: CedulaCategoria;
  iconos: readonly CedulaIcono[];
  copy: Record<UiLang, CedulaLocalized>;
}

const BUILT_IN: readonly BuiltInSpec[] = [
  {
    id: 'cambio_actividad',
    categoria: 'transicion',
    iconos: ['clock', 'hand', 'sparkles'],
    copy: {
      es: {
        titulo: 'Cambiar de actividad',
        pasos: ['Primero terminamos este juego con calma.', 'Después guardamos la tableta o las fichas.', 'Al final elegimos el siguiente paso juntos.'],
      },
      en: {
        titulo: 'Switching activities',
        pasos: ['First we finish this game calmly.', 'Then we put the tablet or cards away.', 'At the end we pick the next step together.'],
      },
      ca: {
        titulo: "Canviar d'activitat",
        pasos: ['Primer acabem aquest joc amb calma.', 'Després desem la tauleta o les fitxes.', 'Al final triem el pas següent junts.'],
      },
      gl: {
        titulo: 'Cambiar de actividade',
        pasos: ['Primeiro rematamos este xogo con calma.', 'Despois gardamos a tableta ou as fichas.', 'Ao final eliximos o seguinte paso xuntos.'],
      },
    },
  },
  {
    id: 'esperar_turno',
    categoria: 'aula',
    iconos: ['ear', 'clock', 'check'],
    copy: {
      es: {
        titulo: 'Esperar mi turno',
        pasos: ['Mientras juega otro compañero miro y escucho.', 'Cuento despacio con mis manos mientras espero.', 'Cuando Lúa me llame, empieza mi turno.'],
      },
      en: {
        titulo: 'Waiting for my turn',
        pasos: ['While a classmate plays, I watch and listen.', 'I count slowly on my fingers while I wait.', 'When Lua calls my name, my turn starts.'],
      },
      ca: {
        titulo: 'Esperar el meu torn',
        pasos: ["Mentre juga un company miro i escolto.", 'Compto a poc a poc amb les mans mentre espero.', 'Quan la Lúa em cridi, comença el meu torn.'],
      },
      gl: {
        titulo: 'Agardar pola miña quenda',
        pasos: ['Mentres xoga outro compañeiro miro e escoito.', 'Conto devagar coas mans mentres agardo.', 'Cando Lúa me chame, comeza a miña quenda.'],
      },
    },
  },
  {
    id: 'mucho_ruido',
    categoria: 'sensorial',
    iconos: ['ear', 'hand', 'heart'],
    copy: {
      es: {
        titulo: 'Cuando hay mucho ruido',
        pasos: ['Si un sonido me molesta, señalo el pictograma de parar.', 'Me pongo los cascos o busco un rincón tranquilo.', 'Respiro hondo tres veces hasta sentirme mejor.'],
      },
      en: {
        titulo: 'When it feels too loud',
        pasos: ['If a sound bothers me, I point to the stop card.', 'I put on headphones or move to a quiet corner.', 'I take three slow breaths until I feel settled.'],
      },
      ca: {
        titulo: 'Quan hi ha massa soroll',
        pasos: ['Si un so em molesta, assenyalo el pictograma de parar.', 'Em poso els cascs o busco un racó tranquil.', 'Respiro fons tres vegades fins a trobar-me millor.'],
      },
      gl: {
        titulo: 'Cando hai moito ruído',
        pasos: ['Se un son me molesta, sinalo o pictograma de parar.', 'Poño os cascos ou busco un recuncho tranquilo.', 'Respiro fondo tres veces ata sentirme mellor.'],
      },
    },
  },
  {
    id: 'practica_casa',
    categoria: 'casa',
    iconos: ['home', 'clock', 'sparkles'],
    copy: {
      es: {
        titulo: 'Empezar la práctica en casa',
        pasos: ['Nos sentamos juntos en un lugar cómodo.', 'Hacemos solo dos o tres juegos cortos sin prisa.', 'Al terminar celebramos el esfuerzo y cerramos la app.'],
      },
      en: {
        titulo: 'Starting home practice',
        pasos: ['We sit together in a comfortable quiet spot.', 'We do only two or three short games with no rush.', 'When done we celebrate effort and close the app.'],
      },
      ca: {
        titulo: 'Començar la pràctica a casa',
        pasos: ['Ens asseiem junts en un lloc còmode i tranquil.', 'Fem només dos o tres jocs curts sense presses.', "En acabar celebrem l'esforç i tanquem l'app."],
      },
      gl: {
        titulo: 'Comezar a práctica na casa',
        pasos: ['Sentamos xuntos nun sitio cómodo e tranquilo.', 'Facemos só dous ou tres xogos curtos sen présa.', 'Ao rematar celebramos o esforzo e pechamos a app.'],
      },
    },
  },
  {
    id: 'pedir_ayuda',
    categoria: 'sensorial',
    iconos: ['hand', 'heart', 'check'],
    copy: {
      es: {
        titulo: 'Pedir ayuda o descanso',
        pasos: ['Si algo resulta difícil, no pasa nada por parar.', 'Toco «Ayuda» o «Descanso» en el tablero.', 'El adulto me acompaña o hacemos una pausa corta.'],
      },
      en: {
        titulo: 'Asking for help or a break',
        pasos: ['If something feels hard, it is okay to pause.', 'I tap “Help” or “Break” on the board.', 'The grown-up stays with me or we take a short pause.'],
      },
      ca: {
        titulo: 'Demanar ajuda o descans',
        pasos: ['Si alguna cosa costa, no passa res per aturar-se.', 'Toco «Ajuda» o «Descans» al tauler.', "L'adult m'acompanya o fem una pausa curta."],
      },
      gl: {
        titulo: 'Pedir axuda ou descanso',
        pasos: ['Se algo custa, non pasa nada por parar.', 'Toco «Axuda» ou «Descanso» no taboleiro.', 'A persoa adulta acompáñame ou facemos unha pausa curta.'],
      },
    },
  },
  {
    id: 'terminar_recoger',
    categoria: 'transicion',
    iconos: ['check', 'music', 'home'],
    copy: {
      es: {
        titulo: 'Terminar y recoger',
        pasos: ['Miramos cuántas estrellas o fichas hemos conseguido.', 'Recogemos el material en su sitio.', 'Ahora toca descansar o jugar libremente.'],
      },
      en: {
        titulo: 'Finishing and tidying up',
        pasos: ['We check how many stars or cards we completed.', 'We put the materials back in their spot.', 'Now it is time to rest or enjoy free play.'],
      },
      ca: {
        titulo: 'Acabar i recollir',
        pasos: ['Mirem quantes estrelles o fitxes hem fet.', 'Recollim el material al seu lloc.', 'Ara toca descansar o jugar lliurement.'],
      },
      gl: {
        titulo: 'Rematar e recoller',
        pasos: ['Miramos cantas estrelas ou fichas completamos.', 'Recollemos o material no seu sitio.', 'Agora toca descansar ou xogar libremente.'],
      },
    },
  },
];

export function builtInCedulas(lang: UiLang): CedulaVisual[] {
  return BUILT_IN.map((spec) => {
    const loc = spec.copy[lang] ?? spec.copy.es;
    return {
      id: spec.id,
      titulo: loc.titulo,
      categoria: spec.categoria,
      pasos: loc.pasos.map((texto, idx) => ({
        id: `${spec.id}_${idx}`,
        icono: spec.iconos[idx] ?? 'check',
        texto,
      })),
    };
  });
}

export async function readCustomCedulas(): Promise<CedulaVisual[]> {
  try {
    const raw = await readEncryptedJSON<CedulaVisual[]>(STORAGE_KEYS.aulaCedulas);
    return Array.isArray(raw) ? raw.filter((c) => c && typeof c.id === 'string' && typeof c.titulo === 'string' && Array.isArray(c.pasos)) : [];
  } catch (e) {
    return [];
  }
}

export async function saveCustomCedula(input: {
  id?: string;
  titulo: string;
  categoria: CedulaCategoria;
  pasos: readonly { icono: CedulaIcono; texto: string }[];
}): Promise<CedulaVisual | null> {
  const titulo = input.titulo.trim().slice(0, 48);
  const pasosClean = input.pasos
    .map((p, i) => ({
      id: `p_${i}_${randomHex(4)}`,
      icono: CEDULA_ICONS.includes(p.icono) ? p.icono : 'check',
      texto: p.texto.trim().slice(0, 80),
    }))
    .filter((p) => p.texto.length > 0)
    .slice(0, 5);
  if (!titulo || pasosClean.length < 2) return null;

  return withLock(STORAGE_KEYS.aulaCedulas, async () => {
    const existing = await readCustomCedulas();
    const id = input.id && input.id.trim() ? input.id.trim() : `custom_${randomHex(8)}`;
    const nextItem: CedulaVisual = {
      id,
      titulo,
      categoria: CEDULA_CATEGORIAS.includes(input.categoria) ? input.categoria : 'transicion',
      pasos: pasosClean,
      custom: true,
    };
    const idx = existing.findIndex((c) => c.id === id);
    const updated = idx >= 0
      ? existing.map((c, k) => (k === idx ? nextItem : c))
      : [nextItem, ...existing].slice(0, MAX_CUSTOM_CEDULAS);
    const ok = await writeEncryptedJSON(STORAGE_KEYS.aulaCedulas, updated);
    return ok ? nextItem : null;
  });
}

export async function deleteCustomCedula(id: string): Promise<boolean> {
  return withLock(STORAGE_KEYS.aulaCedulas, async () => {
    const existing = await readCustomCedulas();
    const next = existing.filter((c) => c.id !== id);
    if (next.length === existing.length) return true;
    return writeEncryptedJSON(STORAGE_KEYS.aulaCedulas, next);
  });
}
