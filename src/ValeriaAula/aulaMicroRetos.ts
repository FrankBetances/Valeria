// ============================================================================
// Valeria+ · Modo aula · 12 Micro-retos cotidianos sin pantalla (0–6)
//
// 12 tarjetas breves (2–3 minutos) en 6 rutinas escolares reales: llegada/asamblea,
// merienda/comedor, transición de actividad, cuento en grupo, juego libre/rincón
// y patio/calma. Traducidas a es / gl / en / ca en lenguaje educativo no clínico.
// El registro local de «Hecho hoy» se guarda cifrado en `STORAGE_KEYS.aulaMicroRetos`.
// ============================================================================
import { STORAGE_KEYS } from '../valeriaTheme';
import { readEncryptedJSON, writeEncryptedJSON } from '../valeriaCrypto';
import { withLock } from '../valeriaFollowUp';
import type { UiLang } from '../valeriaUiLang';

export type AulaMicroRutina =
  | 'llegada'
  | 'merienda'
  | 'transicion'
  | 'cuento'
  | 'juego'
  | 'patio';

export const AULA_MICRO_RUTINAS: readonly AulaMicroRutina[] = [
  'llegada',
  'merienda',
  'transicion',
  'cuento',
  'juego',
  'patio',
];

export interface AulaMicroRetoCard {
  readonly id: string;
  readonly rutina: AulaMicroRutina;
  readonly titulo: string;
  readonly objetivo: string;
  readonly queHacer: string;
  readonly queEvitar: string;
}

export interface AulaMicroRetoLogEntry {
  id: string;
  day: string;
  at: string;
}

interface LocalizedAulaMicroReto {
  readonly id: string;
  readonly rutina: AulaMicroRutina;
  readonly text: Record<UiLang, {
    readonly titulo: string;
    readonly objetivo: string;
    readonly queHacer: string;
    readonly queEvitar: string;
  }>;
}

const MAX_LOG_ENTRIES = 180;

const CATALOG: readonly LocalizedAulaMicroReto[] = [
  // ── 1 · Llegada / Asamblea (2) ──
  {
    id: 'aula_mr_llegada_1',
    rutina: 'llegada',
    text: {
      es: {
        titulo: 'Saludo visual a su altura',
        objetivo: 'Dar una bienvenida previsible antes de empezar el corro.',
        queHacer: 'Agáchate a la altura de su mirada, señala su foto o pictograma del día y espera 5 segundos.',
        queEvitar: 'No lances varias preguntas seguidas nada más cruzar la puerta.',
      },
      en: {
        titulo: 'Eye-level visual greeting',
        objetivo: 'Offer a predictable welcome before circle time begins.',
        queHacer: 'Crouch to eye level, point to their photo or daily symbol, and wait 5 seconds.',
        queEvitar: 'Avoid asking multiple rapid questions right at the doorway.',
      },
      ca: {
        titulo: 'Salutació visual a la seva alçada',
        objetivo: 'Donar una benvinguda previsible abans de començar la rotllana.',
        queHacer: 'Ajup-te a l’alçada de la seva mirada, assenyala el seu pictograma del dia i espera 5 segons.',
        queEvitar: 'No llencis diverses preguntes seguides tot just creuar la porta.',
      },
      gl: {
        titulo: 'Saúdo visual á súa altura',
        objetivo: 'Dar unha benvida previsible antes de comezar a asemblea.',
        queHacer: 'Agáchate á altura da súa mirada, sinala a súa foto ou pictograma do día e agarda 5 segundos.',
        queEvitar: 'Non lances varias preguntas seguidas nada máis cruzar a porta.',
      },
    },
  },
  {
    id: 'aula_mr_llegada_2',
    rutina: 'llegada',
    text: {
      es: {
        titulo: 'Elegir una canción de inicio',
        objetivo: 'Promover iniciativa comunicativa con dos apoyos visuales reales.',
        queHacer: 'Muestra dos tarjetas de canción (p. ej. sol o lluvia) y valida tanto señalar como vocalizar.',
        queEvitar: 'No elijas siempre por el niño si aún está mirando las tarjetas.',
      },
      en: {
        titulo: 'Pick the opening song',
        objetivo: 'Encourage communication initiative with two real visual choices.',
        queHacer: 'Hold up two song cards (e.g., sun or rain) and honour pointing, gaze, or sounds.',
        queEvitar: 'Avoid choosing immediately for the child while they are still looking.',
      },
      ca: {
        titulo: 'Triar la cançó d’inici',
        objetivo: 'Afavorir la iniciativa comunicativa amb dues opcions visuals reals.',
        queHacer: 'Mostra dues targetes de cançó (p. ex. sol o pluja) i valida tant assenyalar com vocalitzar.',
        queEvitar: 'No triïs abans d’hora si encara està mirant les targetes.',
      },
      gl: {
        titulo: 'Escoller a canción de inicio',
        objetivo: 'Favorecer a iniciativa comunicativa con dúas opcións visuais reais.',
        queHacer: 'Mostra dúas tarxetas de canción (p. ex. sol ou choiva) e valida sinalar, mirar ou vocalizar.',
        queEvitar: 'Non escollas pola crianza mentres aínda está a observar as tarxetas.',
      },
    },
  },

  // ── 2 · Merienda / Comedor (2) ──
  {
    id: 'aula_mr_merienda_1',
    rutina: 'merienda',
    text: {
      es: {
        titulo: 'Pedir «más» con pausa',
        objetivo: 'Crear oportunidad de petición funcional sin sobrecarga.',
        queHacer: 'Ofrece porciones pequeñas de fruta o agua, muestra el gesto o pictograma de «más» y aguarda en calma.',
        queEvitar: 'No llenes el plato de golpe eliminando la necesidad de pedir.',
      },
      en: {
        titulo: 'Asking for “more” with a pause',
        objetivo: 'Create a natural moment to request without pressure.',
        queHacer: 'Serve small portions, model the sign or picture for “more”, and pause calmly.',
        queEvitar: 'Avoid filling the entire plate at once or demanding exact spoken words.',
      },
      ca: {
        titulo: 'Demanar «més» amb pausa',
        objetivo: 'Crear una oportunitat natural de petició sense pressió.',
        queHacer: 'Serveix porcions petites, modela el gest o pictograma de «més» i fes una pausa en calma.',
        queEvitar: 'No omplis tot el plat de cop ni exigeixis una repetició forçada.',
      },
      gl: {
        titulo: 'Pedir «máis» con pausa',
        objetivo: 'Crear unha oportunidade funcional de petición sen sobrecarga.',
        queHacer: 'Ofrece racións pequenas, mostra o xesto ou pictograma de «máis» e agarda en calma.',
        queEvitar: 'Non enchas o prato de golpe quitando a ocasión de pedir.',
      },
    },
  },
  {
    id: 'aula_mr_merienda_2',
    rutina: 'merienda',
    text: {
      es: {
        titulo: 'Dos vasos, dos colores',
        objetivo: 'Practicar comprensión en contexto cotidiano y escucha selectiva.',
        queHacer: 'Di despacio «¿vaso azul o vaso rojo?» con ambos objetos cerca para elegir mirando o tocando.',
        queEvitar: 'No hables de espaldas mientras el grupo hace ruido con las sillas.',
      },
      en: {
        titulo: 'Two cups, two colours',
        objetivo: 'Practise everyday listening comprehension with clear visual anchors.',
        queHacer: 'Ask slowly “blue cup or red cup?” holding both within reach so they can point or touch.',
        queEvitar: 'Avoid speaking from across the room while chairs scrape noisily.',
      },
      ca: {
        titulo: 'Dos gots, dos colors',
        objetivo: 'Practicar comprensió quotidiana amb suport visual clar.',
        queHacer: 'Digues a poc a poc «got blau o got vermell?» amb tots dos davant perquè assenyali o toqui.',
        queEvitar: 'No parlis d’esquena ni des de lluny amb soroll de cadires.',
      },
      gl: {
        titulo: 'Dous vasos, dúas cores',
        objetivo: 'Practicar comprensión cotiá con apoio visual próximo.',
        queHacer: 'Pregunta amodo «vaso azul ou vaso vermello?» cos dous obxectos preto para sinalar ou tocar.',
        queEvitar: 'Non fales de costas nin de lonxe entre o ruído das cadeiras.',
      },
    },
  },

  // ── 3 · Transición de actividad (2) ──
  {
    id: 'aula_mr_transicion_1',
    rutina: 'transicion',
    text: {
      es: {
        titulo: 'Cédula «Primero → Después» en la mesa',
        objetivo: 'Anticipar el cambio de tarea reduciendo bloqueo e incertidumbre.',
        queHacer: 'Señala la cédula sobre la mesa: «Primero guardar piezas, después patio» y marca el final con un gesto suave.',
        queEvitar: 'No retires el material sin aviso previo ni cambies de consigna a mitad.',
      },
      en: {
        titulo: 'Tabletop “First → Next” card',
        objetivo: 'Preview activity changes to reduce uncertainty.',
        queHacer: 'Point to the desk card: “First tidy blocks, next playground”, keeping instructions short.',
        queEvitar: 'Avoid taking toys away abruptly without warning.',
      },
      ca: {
        titulo: 'Cèdula «Primer → Després» a la taula',
        objetivo: 'Anticipar el canvi d’activitat reduint la incertesa.',
        queHacer: 'Assenyala la targeta: «Primer recollir peces, després pati» amb un gest tranquil de tancament.',
        queEvitar: 'No retiris el material de cop sense avisar abans.',
      },
      gl: {
        titulo: 'Cédula «Primeiro → Despois» na mesa',
        objetivo: 'Anticipar o cambio de actividade reducindo a incerteza.',
        queHacer: 'Sinala a tarxeta na mesa: «Primeiro recoller pezas, despois patio» cun xesto sereno.',
        queEvitar: 'Non retires o material de súpeto sen aviso previo.',
      },
    },
  },
  {
    id: 'aula_mr_transicion_2',
    rutina: 'transicion',
    text: {
      es: {
        titulo: 'Objeto puente hasta la silla',
        objetivo: 'Acompañar desplazamientos dentro del aula con seguridad.',
        queHacer: 'Entrega al niño una llave visual del siguiente rincón (libro, pincel o pala) para llevarla hasta allí.',
        queEvitar: 'No guíes tirando del brazo sin explicarle adónde vais.',
      },
      en: {
        titulo: 'Transition object to the next corner',
        objetivo: 'Support smooth classroom movement with a tangible cue.',
        queHacer: 'Hand over a small cue object from the next station (a book, brush, or scoop) to carry there.',
        queEvitar: 'Avoid pulling gently by the arm without showing where you are going.',
      },
      ca: {
        titulo: 'Objecte pont fins al racó',
        objetivo: 'Acompanyar desplaçaments dins l’aula amb seguretat visual.',
        queHacer: 'Dona-li un objecte clau del racó següent (conte, pinzell o pala) perquè el porti fins allà.',
        queEvitar: 'No guiïs estirant el braç sense mostrar abans cap on aneu.',
      },
      gl: {
        titulo: 'Obxecto ponte ata o recanto',
        objetivo: 'Acompañar desprazamentos pola aula con seguridade.',
        queHacer: 'Entréga-lle un obxecto guía do seguinte recanto (conto, pincel ou pa) para levalo ata alí.',
        queEvitar: 'Non tires do brazo sen mostrar antes cara a onde ides.',
      },
    },
  },

  // ── 4 · Cuento en grupo (2) ──
  {
    id: 'aula_mr_cuento_1',
    rutina: 'cuento',
    text: {
      es: {
        titulo: 'Sostener el objeto del cuento',
        objetivo: 'Mantener atención conjunta sin exigir silencio inmóvil.',
        queHacer: 'Asigna un muñeco o imagen del relato para enseñarlo cuando aparezca en la página.',
        queEvitar: 'No corrijas constantemente si necesita moverse sentado sobre un cojín.',
      },
      en: {
        titulo: 'Holding a story prop',
        objetivo: 'Build shared story focus without forcing stillness.',
        queHacer: 'Give a small puppet or picture card from the story to hold up when that character appears.',
        queEvitar: 'Avoid interrupting the story repeatedly for minor fidgeting on the mat.',
      },
      ca: {
        titulo: 'Sostenir l’objecte del conte',
        objetivo: 'Afavorir l’atenció compartida sense exigir immobilitat.',
        queHacer: 'Dona-li un ninot o imatge del relat perquè l’ensenyi al grup quan surti a la pàgina.',
        queEvitar: 'No interrompis el relat per petits moviments al coixí.',
      },
      gl: {
        titulo: 'Soster o obxecto do conto',
        objetivo: 'Fomentar a atención compartida sen esixir inmobilidade.',
        queHacer: 'Deixa un boneco ou imaxe do relato para ensinalo ao grupo cando apareza na páxina.',
        queEvitar: 'Non interrompas o conto por pequenos movementos no coxín.',
      },
    },
  },
  {
    id: 'aula_mr_cuento_2',
    rutina: 'cuento',
    text: {
      es: {
        titulo: 'Expandir una palabra del álbum',
        objetivo: 'Enriquecer vocabulario en contexto natural del cuento.',
        queHacer: 'Si dice o señala «guau» o «perro», responde natural y cálido: «¡Sí, perro grande que corre!»',
        queEvitar: 'No pidas «di: el perro grande está corriendo» como repetición mecánica.',
      },
      en: {
        titulo: 'Expand one picture-book word',
        objetivo: 'Model richer vocabulary naturally from what the child notices.',
        queHacer: 'If the child points or says “woof” or “dog”, expand warmly: “Yes, big dog running!”',
        queEvitar: 'Avoid demanding a full sentence repetition before turning the page.',
      },
      ca: {
        titulo: 'Ampliar una paraula del conte',
        objetivo: 'Enriquir vocabulari de manera natural a partir del seu interès.',
        queHacer: 'Si assenyala o diu «gos», respon amb calidesa: «Sí, un gos gran que corre!»',
        queEvitar: 'No demanis repetir una frase llarga abans de passar pàgina.',
      },
      gl: {
        titulo: 'Ampliar unha palabra do álbum',
        objetivo: 'Enriquecer vocabulario natural a partir do seu sinal.',
        queHacer: 'Se sinala ou di «can», responde con calma: «Si, un can grande que corre!»',
        queEvitar: 'Non pidas repetir unha frase longa antes de pasar de páxina.',
      },
    },
  },

  // ── 5 · Juego libre / Rincón (2) ──
  {
    id: 'aula_mr_juego_1',
    rutina: 'juego',
    text: {
      es: {
        titulo: 'Turno de dos piezas',
        objetivo: 'Practicar alternancia compartida entre iguales con regla simple.',
        queHacer: 'Juega a encajar o apilar una pieza tú y una pieza cada niño diciendo «tu turno» al señalar.',
        queEvitar: 'No impongas filas largas ni esperas superiores a 15–20 segundos.',
      },
      en: {
        titulo: 'Two-piece turn-taking',
        objetivo: 'Practise simple shared turns with peers using visual cues.',
        queHacer: 'Model stacking “my turn, your turn” with pairs or trios using a clear pointing gesture.',
        queEvitar: 'Avoid long waiting lines longer than 15–20 seconds.',
      },
      ca: {
        titulo: 'Torn de dues peces',
        objetivo: 'Practicar alternança compartida amb una regla clara i breu.',
        queHacer: 'Feu una torre per parelles: «el meu torn, el teu torn» assenyalant amb la mà.',
        queEvitar: 'No organitzis cues llargues amb esperes de més de 20 segons.',
      },
      gl: {
        titulo: 'Quenda de dúas pezas',
        objetivo: 'Practicar alternancia compartida cunha regra sinxela e curta.',
        queHacer: 'Xogade a apilar en parella dicindo «a miña quenda, a túa quenda» ao sinalar.',
        queEvitar: 'Non formes ringleiras longas con esperas maiores de 20 segundos.',
      },
    },
  },
  {
    id: 'aula_mr_juego_2',
    rutina: 'juego',
    text: {
      es: {
        titulo: 'Comentar lo que ya hace',
        objetivo: 'Conectar lenguaje con la acción que atrae su foco en el rincón.',
        queHacer: 'Observa 10 segundos y narra su juego con frases breves («el coche sube… ¡abajo!»).',
        queEvitar: 'No cambies el tema del juego haciendo preguntas de examen («¿de qué color es?»).',
      },
      en: {
        titulo: 'Sportscast their play',
        objetivo: 'Connect meaningful words directly to what the child is focused on.',
        queHacer: 'Watch for 10 seconds first, then add brief playful words (“car goes up… down!”).',
        queEvitar: 'Avoid hijacking their play with quiz questions like “what colour is that?”.',
      },
      ca: {
        titulo: 'Comentar el que ja fa',
        objetivo: 'Connectar llenguatge amb l’acció que ja té la seva atenció al racó.',
        queHacer: 'Observa 10 segons i narra el seu joc amb frases breus («el cotxe puja… avall!»).',
        queEvitar: 'No trenquis el fil amb preguntes tipus examen («quin color és?»).',
      },
      gl: {
        titulo: 'Comentar o que xa fai',
        objetivo: 'Conectar linguaxe coa acción que atrae a súa atención no recanto.',
        queHacer: 'Observa 10 segundos e acompaña con frases curtas («o coche sobe… abaixo!»).',
        queEvitar: 'Non cortes o xogo con preguntas tipo exame («de que cor é?»).',
      },
    },
  },

  // ── 6 · Patio / Calma (2) ──
  {
    id: 'aula_mr_patio_1',
    rutina: 'patio',
    text: {
      es: {
        titulo: 'Tarjeta «Pedir ayuda» o descanso',
        objetivo: 'Ofrecer salida respetuosa cuando sube el bullicio del patio.',
        queHacer: 'Deja visible el pictograma de «descanso/ayuda» cerca de la puerta o banco tranquilo y respóndele de inmediato.',
        queEvitar: 'No esperes a que llore o se tape los oídos para ofrecer un rincón sereno.',
      },
      en: {
        titulo: '“Ask for help” or quiet break card',
        objetivo: 'Provide an easy communication exit when playground noise builds up.',
        queHacer: 'Keep a “break / help” picture reachable near a quiet bench and honour it right away.',
        queEvitar: 'Avoid waiting until sensory overload turns into distress before offering calm space.',
      },
      ca: {
        titulo: 'Targeta «Demanar ajuda» o pausa',
        objetivo: 'Oferir una sortida comunicativa quan puja el soroll al pati.',
        queHacer: 'Mantén visible el pictograma de «pausa / ajuda» prop d’un banc tranquil i respon al moment.',
        queEvitar: 'No esperis que es tapi les orelles o plori per oferir un racó calmat.',
      },
      gl: {
        titulo: 'Tarxeta «Pedir axuda» ou pausa',
        objetivo: 'Ofrecer unha saída respectuosa cando sobe o ruído do patio.',
        queHacer: 'Deixa accesible o pictograma de «pausa / axuda» preto dun banco tranquilo e respóndelle axiña.',
        queEvitar: 'Non agardes a que chore ou tape os oídos para ofrecer un espazo sereno.',
      },
    },
  },
  {
    id: 'aula_mr_patio_2',
    rutina: 'patio',
    text: {
      es: {
        titulo: 'Vuelta a la calma en 3 respiraciones',
        objetivo: 'Facilitar la reentrada del patio al aula reduciendo ruido y ritmo.',
        queHacer: 'Al regresar al aula, atenúa la luz 30 segundos y guía tres respiraciones lentas mirando un reloj visual o manos.',
        queEvitar: 'No pidas empezar una ficha de mesa justo al instante de entrar corriendo.',
      },
      en: {
        titulo: 'Three-breath classroom reset',
        objetivo: 'Ease the transition from noisy playground to indoor focus.',
        queHacer: 'Upon re-entering, dim lights briefly for 30 seconds and take three slow shared breaths.',
        queEvitar: 'Avoid starting tabletop tasks the second children walk in from active play.',
      },
      ca: {
        titulo: 'Tornada a la calma en 3 respiracions',
        objetivo: 'Suavitzar el retorn del pati cap a l’aula baixant el ritme.',
        queHacer: 'En entrar a classe, abaixa la llum 30 segons i guia tres respiracions lentes mirant les mans.',
        queEvitar: 'No comencis una tasca de taula tot just entrar corrent del pati.',
      },
      gl: {
        titulo: 'Volta á calma en 3 respiracións',
        objetivo: 'Facilitar a reentrada do patio á aula baixando o ritmo.',
        queHacer: 'Ao entrar na clase, baixa a luz 30 segundos e guía tres respiracións lentas mirando as mans.',
        queEvitar: 'Non comeces unha tarefa de mesa xusto no instante de entrar correndo.',
      },
    },
  },
];

export const TOTAL_AULA_MICRO_RETOS = CATALOG.length;

export function getAulaMicroRetos(lang: UiLang): AulaMicroRetoCard[] {
  return CATALOG.map((item) => {
    const loc = item.text[lang] ?? item.text.es;
    return {
      id: item.id,
      rutina: item.rutina,
      titulo: loc.titulo,
      objetivo: loc.objetivo,
      queHacer: loc.queHacer,
      queEvitar: loc.queEvitar,
    };
  });
}

const dayStamp = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function readAulaMicroRetosLog(): Promise<AulaMicroRetoLogEntry[]> {
  const raw = await readEncryptedJSON<AulaMicroRetoLogEntry[]>(STORAGE_KEYS.aulaMicroRetos);
  return Array.isArray(raw) ? raw : [];
}

export async function markAulaMicroRetoDone(
  retoId: string,
  now = new Date(),
): Promise<{ ok: boolean; log: AulaMicroRetoLogEntry[] }> {
  if (!CATALOG.some((c) => c.id === retoId)) {
    return { ok: false, log: await readAulaMicroRetosLog() };
  }
  const day = dayStamp(now);
  return withLock(STORAGE_KEYS.aulaMicroRetos, async () => {
    const cur = await readAulaMicroRetosLog();
    if (cur.some((e) => e.id === retoId && e.day === day)) {
      return { ok: true, log: cur };
    }
    const next = [...cur, { id: retoId, day, at: now.toISOString() }].slice(-MAX_LOG_ENTRIES);
    const ok = await writeEncryptedJSON(STORAGE_KEYS.aulaMicroRetos, next);
    return { ok, log: ok ? next : cur };
  });
}

export function isAulaMicroRetoDoneToday(log: readonly AulaMicroRetoLogEntry[], retoId: string, now = new Date()): boolean {
  const day = dayStamp(now);
  return log.some((e) => e.id === retoId && e.day === day);
}

export function countAulaMicroRetosThisWeek(log: readonly AulaMicroRetoLogEntry[], now = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const monday = dayStamp(start);
  const today = dayStamp(now);
  return log.filter((e) => e.day >= monday && e.day <= today).length;
}
