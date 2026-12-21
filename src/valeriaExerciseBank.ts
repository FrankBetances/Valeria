// ============================================================================
// Valeria+ · Banco de ejercicios (Audición + Lenguaje) — módulo PURO de datos
// La base de datos de mini-juegos (18 Audición + 7 Lenguaje + 6 TEA + 6 Dislexia)
// con sus reglas
// EPT-3, rondas de contenido (VARIANTS) y sesión por defecto. Antes vivía dentro
// de ValeriaExercisePlayerScreen; se extrajo a un módulo puro para que:
//   1) el player lo consuma como antes (misma DB, sin duplicar datos), y
//   2) el corpus de voz (valeriaVoiceCorpus, build-time) pueda ENUMERAR lo que
//      estas pantallas locutan y hornear su voz neuronal (Sharvard) — hasta
//      ahora Audición y Lenguaje caían siempre a la voz del sistema.
//
// Módulo PURO: solo importa otros módulos puros de datos (valeriaExerciseMeta).
// No debe importar react-native ni expo: un script Node lo compila y ejecuta.
// ============================================================================
import { META_BY_ID, metaIndexFor } from './valeriaExerciseMeta';
import type { UiLang } from './valeriaUiLang';

// ----------------------------------------------------------------------------
// Tipos
// ----------------------------------------------------------------------------
// 'syn' (Dislexia): síntesis fonémica rítmica — fonemas aislados con latencia
// forzada y fusión por micro o botonera de Juez. 'rotation' (Dislexia): rastreo
// visual de grafías con inversión espacial (b/d, p/q) con captura de misclicks.
// 'ran' (Dislexia DX-6): matriz de denominación rápida (RAN) — el niño nombra
// cada dibujo en orden de lectura y lo toca al nombrarlo; el estresor temporal
// es la "persecución dactilar" ANALÓGICA del adulto, jamás un cronómetro.
export type Stage = 'phrase' | 'vowels' | 'fill' | 'intruder' | 'emotions' | 'order' | 'instruction' | 'choice' | 'plural' | 'syn' | 'rotation' | 'ran' | 'compose' | 'tom';

export interface Tile { cap: string; emoji: string; }

// ----------------------------------------------------------------------------
// 'compose' · cuadrícula sintáctica de composición libre (claves de Fitzgerald)
// ----------------------------------------------------------------------------
// Qué añade sobre 'order', que ya existe: `order` da UNA frase y el niño la
// reordena —reconoce—; aquí elige cada pieza y la frase la produce él. Es el
// salto de identificar una estructura a generarla, y es donde se ve si tiene la
// estructura o si recita la única frase que le enseñamos.
//
// El COLOR es la clave de Fitzgerald, convención de los tableros CAA desde los
// años 50: cada función gramatical tiene el suyo y es constante, de modo que el
// niño aprende la sintaxis por la posición y el color antes de leer la palabra.
// Va en el dato y no en el código porque la función la decide el banco.
//
// Y el ORDEN de las ranuras es el orden de la frase EN ESA VARIEDAD. No es
// decorativo: el euskera coloca el verbo al final, así que su banco declara
// Sujeto-Objeto-Verbo. Cablear S-V-O aquí enseñaría a un niño vascófono a
// construir mal su lengua.
export type FitzgeraldRole = 'subject' | 'action' | 'object';

export interface ComposeOption extends Tile {
  // Clave de pictograma propio (ES-09). Sin ella, FichaVisual cae al emoji.
  pic?: string;
  // Determinante para la EXPANSIÓN escrita («la» + «manzana» → «la manzana»).
  // Vacío donde la lengua no lo necesita: el euskera lo lleva en el sufijo y el
  // inglés lo trae ya en el `cap` («the dog»), que es como lo escribe su banco.
  det?: string;
}

export interface ComposeSlot {
  role: string;          // etiqueta visible de la ranura («Sujeto», «Aditza»…)
  fitz: FitzgeraldRole;  // color de Fitzgerald; constante en toda la app
  options: ComposeOption[];
}

export interface Exercise {
  code: string;
  name: string;
  category: string;
  read: string;            // consigna que lee el tutor en voz alta
  stage: Stage;
  stageLabel?: string;
  ept: [string, string, string]; // reglas EPT-3 (1★, 2★, 3★)
  move: string;            // variante del ejercicio con movimiento corporal
  age?: string;            // edad orientativa (los evaluadores pidieron dividir por edad)
  materials?: string;      // material real necesario, anunciado ANTES de empezar
  // datos de mini-juego
  phrase?: string; phraseEmoji?: string;
  // 'vowels': fichas imagen↔vocal · 'ran': matriz de denominación rápida
  // (los dibujos se nombran y tocan en orden de lectura).
  tiles?: Tile[];
  fillBefore?: string; fillAfter?: string; fillAnswer?: string; fillEmoji?: string; fillCap?: string;
  intruder?: Tile[]; intruderAnswer?: number;
  emotionFace?: string; emotionAnswer?: string;
  parts?: { role: string; cap: string; emoji: string }[]; sentence?: string;
  // 'compose': una ranura por función gramatical, EN EL ORDEN DE LA LENGUA.
  composeSlots?: ComposeSlot[];
  instrIcon?: string; instrHint?: string;
  // 'choice': escucha un audio y toca la imagen correcta (adivinanzas, género)
  choicePrompt?: string; choiceLabel?: string; choiceVoice?: 'slow' | 'tutor'; options?: Tile[]; optionAnswer?: number;
  // ¿Se ENSEÑA el texto de `choicePrompt`, además de locutarse? Por defecto no:
  // en una tarea de identificación auditiva, imprimir la respuesta en pantalla
  // la resuelve sin escuchar. Dos excepciones pedidas por ACOPROS:
  //   'visible' · SE-2. La adivinanza solo se podía OÍR, así que el adulto que
  //               prefiere leerla —o que necesita repetirla con sus palabras—
  //               tenía que reproducir el audio para enterarse de qué decía.
  //   'adulto'  · RA-2. El adulto tiene que pronunciar la palabra SIN VOZ, y
  //               para saber cuál era no le quedaba más remedio que reproducir
  //               el audio delante del niño, que es justo lo que arruina la
  //               tarea. Se le da el texto, plegado y con aviso de no enseñarlo.
  promptDisplay?: 'visible' | 'adulto';
  // Formas alternativas de ejecutar la MISMA actividad. Nace de ACOPROS sobre
  // Atención Conjunta: repetida siempre igual, el niño anticipa la respuesta y
  // la ejecuta de forma mecánica, con lo que deja de medir lo que dice medir.
  // No es contenido nuevo ni otro ejercicio: es el mismo objetivo con otro
  // envoltorio, para que el adulto pueda alternar entre sesiones.
  proposals?: string[];
  // 'plural': tarjeta con UNO frente a tarjeta con MUCHOS. `gender` da la
  // concordancia del artículo/cuantificador («una flor», «muchas flores»).
  plural?: { cap: string; capPlural: string; emoji: string; gender: 'm' | 'f' };
  // es-DO (Quisqueya Habla · guía QH-0.2 §4.3): en dominicano la -s del plural se
  // aspira/elide, así que el plural NO puede evaluarse por la ese final. Cuando
  // evalPluralByDeterminer está activo, el modelo de micrófono exige el
  // DETERMINANTE + sustantivo ("muchos gatos"), y es el determinante el que marca
  // el número. El pliegue dialectal (valeriaVoice) tolera la -s ausente.
  evalPluralByDeterminer?: boolean;
  pluralDeterminer?: string;
  // registro de respuesta libre (voz o escrito) y práctica de micro dirigida
  capture?: string;
  micTarget?: string; micPrompt?: string; micAlt?: string[];
  // escenas visuales tocables con ejemplo hablado (apoyo visual de PR-2)
  scenes?: { emoji: string; label: string; say: string }[];
  // Progresión Inicial → Intermedio → Avanzado dentro de la misma sesión
  // (ejercicios de Lenguaje, protocolo ACOPROS). Si está presente, sustituye
  // a `read`/`instrIcon`/`instrHint` para cada uno de los 3 sub-pasos.
  levels?: { label: 'Inicial' | 'Intermedio' | 'Avanzado'; read: string; instrIcon: string; instrHint: string }[];
  // ---- Módulos TEA y Dislexia (campos OPCIONALES: no tocan los stages previos) ----
  // Dislexia DX-1: intruso AUDITIVO PURO — sin soporte textual; el niño escucha
  // la serie y aísla el intruso por el oído (validación plegada por variedad).
  auditoryOnly?: boolean;
  // Dislexia DX-3 ('syn'): fonemas aislados que la app emite con latencia
  // forzada entre ellos (phonemeGapMs, 500 ms por protocolo); la fusión se
  // recoge por micro (STT) o por la botonera de Juez de MicPracticeCard.
  phonemes?: string[];
  phonemeGapMs?: number;
  // Dislexia DX-5 ('rotation'): rejilla de grafías con inversión espacial; el
  // niño toca TODAS las apariciones de `target`. Los toques fuera de ficha los
  // captura ValeriaMisclickBoundary (mapa de calor X,Y bajo estrés).
  rotationTargets?: { target: string; grid: string[] };
  // Dislexia DX-4: límite RÍGIDO de ensayos por bloque (fatiga cognitiva);
  // al alcanzarlo el player intercala una cápsula TPR de descarga obligatoria.
  maxTrials?: number;
  // TEA-1: Instigación Retardada (Time Delay) — el punto de mirada queda bloqueado
  // ese nº de segundos y el adulto lo retiene hasta contacto visual real.
  timeDelaySec?: number;
  // TEA-4: el adulto puede inyectar una cápsula TPR abrupta A MITAD de flujo
  // (transición interrumpida). Siempre manual: botón en el player, jamás automático.
  manualBreak?: boolean;
  // Teoría de la Mente (TEA-7..9): escenas paso a paso con audiodescripción.
  tomSteps?: Array<{ emoji: string; text: string; audioDesc: string }>;
  // Guía breve para el adulto/maestro sobre cómo mediar sin dar la respuesta.
  adultMediation?: string;
  // Atención (AT-1): segundos de espera guiada («Para, Mira y Actúa») antes de habilitar opciones.
  waitSec?: number;
  // Dislexia (DX-7): bloques silábicos visuales de apoyo.
  syllableChips?: string[];
}

// ----------------------------------------------------------------------------
// Base de datos de ejercicios (18 Audición + 7 Lenguaje + 6 TEA + 6 Dislexia) con reglas EPT-3
// ----------------------------------------------------------------------------
// Código, nombre, categoría y edad vienen de la fuente única compartida con
// la pantalla de selección (valeriaExerciseMeta).
const meta = (id: string) => {
  const m = META_BY_ID[id];
  return { code: m.code, name: m.name, category: m.category, age: m.age };
};

export const DB: Record<string, Exercise> = {
  ff1: { ...meta('ff1'),
    read: 'El niño toca una imagen para oír su nombre y después toca la vocal con la que empieza. La app le dice si acertó.',
    stage: 'vowels', stageLabel: 'Une cada imagen con su vocal',
    tiles: [{ cap: 'araña', emoji: '🕷️' }, { cap: 'elefante', emoji: '🐘' }, { cap: 'isla', emoji: '🏝️' }],
    move: 'Dibujad la vocal en el aire con el brazo bien grande cada vez que acierte.',
    ept: ['Todavía no une la imagen con su vocal, ni con ayuda.', 'Acierta la vocal cuando el adulto le da una pista.', 'Une cada imagen con su vocal él solo.'] },
  ff2: { ...meta('ff2'),
    read: 'Di tú primero la palabra, cerca del niño y despacio, y anímale a repetirla. La voz de la app es solo un apoyo extra.',
    stage: 'phrase', stageLabel: 'Repite la palabra', phrase: 'ZAPATO', phraseEmoji: '👟',
    move: 'Marchad por la sala pisando fuerte una sílaba en cada paso: ZA-PA-TO.',
    ept: ['Todavía no imita el sonido o queda muy lejos de la palabra.', 'Repite la palabra después de oírtela a ti varias veces.', 'Dice la palabra él solo, con todas sus vocales claras.'] },
  ff3: { ...meta('ff3'),
    read: 'Primero pulsa 🔊 para que el niño oiga la palabra completa. Después, que toque la vocal que le falta a la palabra escrita.',
    stage: 'fill', stageLabel: 'Escucha la palabra y completa la vocal', fillBefore: 'S', fillAfter: 'L', fillAnswer: 'O', fillEmoji: '☀️', fillCap: 'sol',
    move: 'Cuando encuentre la vocal, brazos arriba formando un sol gigante.',
    ept: ['Todavía no encuentra la vocal que falta, ni con ayuda.', 'Completa la palabra si le repites el sonido o le das una pista.', 'Escucha la palabra y toca la vocal que falta él solo.'] },
  se1: { ...meta('se1'),
    read: 'Pulsa 🔊 para oír el nombre de las cuatro palabras. Tres van juntas y una no. El niño toca la que NO va con las demás.',
    stage: 'intruder', stageLabel: 'Toca la palabra que no va con las demás',
    intruder: [{ cap: 'manzana', emoji: '🍎' }, { cap: 'plátano', emoji: '🍌' }, { cap: 'uva', emoji: '🍇' }, { cap: 'coche', emoji: '🚗' }], intruderAnswer: 3,
    move: 'Si se come, tocaos la barriga; si es el intruso, ¡salto de estrella!',
    ept: ['Todavía no encuentra la palabra que no va con las demás.', 'La encuentra cuando le haces una pregunta de ayuda («¿cuáles se comen?»).', 'La encuentra él solo y explica por qué no va con las otras.'] },
  se2: { ...meta('se2'),
    read: 'Pulsa 🔊 para oír la adivinanza (o léela tú). El niño responde tocando una de las tres imágenes.',
    stage: 'choice', stageLabel: 'Escucha la adivinanza y toca la respuesta',
    choicePrompt: 'Empieza por pe, y es una fruta amarilla y alargada. ¿Qué es?', choiceLabel: 'Oír la adivinanza', choiceVoice: 'tutor',
    promptDisplay: 'visible',
    options: [{ cap: 'plátano', emoji: '🍌' }, { cap: 'pera', emoji: '🍐' }, { cap: 'pelota', emoji: '⚽' }], optionAnswer: 0,
    move: 'Buscad por la habitación un objeto real que empiece por la misma letra.',
    ept: ['Todavía no adivina la respuesta, ni con más pistas.', 'Acierta después de repetirle la adivinanza o darle otra pista.', 'Acierta a la primera, solo con oír la adivinanza.'] },
  se3: { ...meta('se3'),
    materials: 'Un muñeco o peluche y prendas de verdad: gorro, zapatos, camiseta…',
    read: 'Coge el muñeco y la ropa. Dale al niño una orden cada vez: «Ponle el gorro al muñeco». Cambia de prenda en cada turno.',
    stage: 'instruction', instrIcon: '🧥', instrHint: 'El niño escucha tu orden y viste al muñeco con la prenda correcta.',
    move: 'Jugad a vestirse de verdad: que traiga el gorro corriendo y se lo ponga.',
    ept: ['Todavía no reconoce las prendas ni cumple la orden.', 'Pone la prenda correcta si antes se lo enseñas tú una vez.', 'Escucha la orden y viste al muñeco él solo.'] },
  ms1: { ...meta('ms1'),
    read: 'El niño toca la tarjeta donde hay MUCHOS. Después pregúntale «¿qué son?» para que lo diga con la ese final: «gatos».',
    stage: 'plural', stageLabel: 'Toca donde hay muchos y dilo',
    plural: { cap: 'gato', capPlural: 'gatos', emoji: '🐱', gender: 'm' },
    move: 'Un salto grande si hay UNO, muchos saltitos seguidos si hay MUCHOS.',
    ept: ['Todavía no distingue entre «uno» y «muchos».', 'Dice el plural («gatos») si tú se lo dices antes.', 'Toca donde hay muchos y dice el plural él solo.'] },
  ms2: { ...meta('ms2'),
    read: 'Pulsa 🔊 para oír la palabra. El niño toca la imagen correcta. Después jugad al revés: tú señalas una imagen y él dice la palabra.',
    stage: 'choice', stageLabel: 'Escucha la palabra y toca la imagen',
    choicePrompt: 'niña', choiceLabel: 'Oír la palabra', choiceVoice: 'slow',
    options: [{ cap: 'niño', emoji: '👦' }, { cap: 'niña', emoji: '👧' }], optionAnswer: 1,
    move: 'Un lado de la sala es "niño" y el otro "niña": ¡corre al lado correcto!',
    ept: ['Todavía confunde las palabras de chico y de chica.', 'Acierta si le recuerdas el final de la palabra: «niñ-o», «niñ-a».', 'Toca la imagen y dice la palabra correcta él solo.'] },
  ms3: { ...meta('ms3'),
    read: 'Pulsa 🔊 para que el niño oiga la frase. Después, que toque las palabras en orden para construirla: quién, qué hace y qué cosa.',
    stage: 'order', stageLabel: 'Escucha la frase y ordena las palabras',
    parts: [{ role: 'Sujeto', cap: 'niño', emoji: '👦' }, { role: 'Verbo', cap: 'come', emoji: '😋' }, { role: 'Objeto', cap: 'manzana', emoji: '🍎' }], sentence: 'El niño come la manzana.',
    move: 'Teatralizad la frase: el niño hace de actor y "come" una manzana imaginaria.',
    ept: ['Solo dice palabras sueltas («niño», «manzana»).', 'Construye la frase si tú le ayudas a empezarla.', 'Ordena las palabras y dice la frase completa él solo.'] },
  ms4: { ...meta('ms4'),
    read: 'Tres columnas de color: quién, qué hace y qué cosa. El niño elige UNA ficha de cada columna y arma la frase que él quiera, no una frase dada. Después la oye entera y la representáis con el cuerpo.',
    stage: 'compose', stageLabel: 'Elige una ficha de cada color y di tu frase',
    composeSlots: [
      { role: 'Sujeto', fitz: 'subject', options: [
        { cap: 'gato', emoji: '🐱', pic: 'gato', det: 'El' },
        { cap: 'perro', emoji: '🐶', pic: 'perro', det: 'El' },
        { cap: 'gallina', emoji: '🐔', pic: 'gallina', det: 'La' },
      ] },
      { role: 'Verbo', fitz: 'action', options: [
        { cap: 'come', emoji: '😋', pic: 'comer' },
        { cap: 'lava', emoji: '🧼', pic: 'jabon' },
        { cap: 'coge', emoji: '🖐️', pic: 'mano' },
      ] },
      { role: 'Objeto', fitz: 'object', options: [
        { cap: 'plátano', emoji: '🍌', pic: 'platano', det: 'el' },
        { cap: 'pelota', emoji: '⚽', pic: 'pelota', det: 'la' },
        { cap: 'zapato', emoji: '👟', pic: 'zapato', det: 'el' },
      ] },
    ],
    move: 'Representad la frase que haya salido, aunque sea disparatada: si la gallina lava el zapato, lavad un zapato imaginario cacareando. Lo raro da risa, y la risa fija la estructura.',
    ept: ['Elige fichas sueltas sin llegar a una frase.', 'Completa las tres si le señalas la columna que falta.', 'Elige las tres él solo y dice la frase entera en voz alta.'] },
  pr1: { ...meta('pr1'),
    read: 'Señala cosas de la habitación y pregúntale: «¿Qué es esto?». Graba o escribe abajo lo que responda el niño.',
    stage: 'instruction', instrIcon: '💬', instrHint: 'Primero responde él a tus preguntas; luego anímale a preguntarte a ti «¿qué es esto?».',
    capture: 'Pregúntale «¿qué es esto?» señalando un objeto. Graba con el micro o escribe su respuesta.',
    move: 'Pasead por la casa como exploradores señalando objetos: "¿qué es esto?" en cada parada.',
    ept: ['Todavía no responde a la pregunta.', 'Responde si primero le das tú un ejemplo de respuesta.', 'Responde él solo e incluso te hace preguntas a ti.'] },
  pr2: { ...meta('pr2'),
    materials: 'Un peluche o muñeco',
    read: 'El peluche está dormido: hablad muy bajito para no despertarlo. Cuando «se despierte», volved a la voz normal. Registra abajo cómo lo hace.',
    stage: 'instruction', instrIcon: '😴', instrHint: 'Peluche dormido = voz bajita. Peluche despierto = voz normal. El niño debe cambiar su voz con el juego.',
    scenes: [
      { emoji: '😴', label: 'Dormido → voz bajita', say: 'Shhh… el peluche está dormido. Hablamos muy muy bajito.' },
      { emoji: '😀', label: 'Despierto → voz normal', say: '¡Ya se despertó el peluche! Ahora hablamos con voz normal.' },
    ],
    capture: 'Graba o escribe cómo habló el niño: ¿bajó la voz con el peluche dormido?',
    move: 'Caminad de puntillas hablando bajito; a la señal, ¡voz normal y paso fuerte!',
    ept: ['Habla igual de fuerte aunque el peluche duerma.', 'Baja la voz cuando tú se lo recuerdas.', 'Cambia él solo entre voz bajita y voz normal según el juego.'] },
  pr3: { ...meta('pr3'),
    read: 'Mira la cara grande con el niño. Pulsa 🔊 si quiere oír las opciones. Él toca cómo se siente la cara.',
    stage: 'emotions', stageLabel: 'Reconoce la emoción', emotionFace: '😀', emotionAnswer: 'Alegría',
    move: 'Imitad la emoción con todo el cuerpo: cara, brazos y postura de estatua.',
    ept: ['Todavía no reconoce cómo se siente la cara.', 'Acierta la emoción si le das pistas («mira su boca»).', 'Dice la emoción él solo y explica por qué se siente así.'] },
  pr4: { ...meta('pr4'),
    read: 'Tápate la boca y di una palabra casi sin voz. Si el niño no la entiende, debe pedirte: «¿qué?» o «¿cómo?». Eso es lo que practicamos: pedir que se lo repitan.',
    stage: 'instruction', instrIcon: '🙋', instrHint: 'El objetivo NO es repetir palabras: es que el niño aprenda a pedir que le repitas lo que no entendió.',
    micTarget: 'cómo', micAlt: ['qué'], micPrompt: 'Cuando no te entienda, pulsa el micro y que pida: «¿cómo?» o «¿qué?»',
    move: 'Susurra una orden desde lejos; si no se entiende, que venga corriendo y pida "¿qué?".',
    ept: ['Se queda callado o abandona cuando no entiende algo.', 'Pide «¿qué?» si tú le recuerdas que puede pedirlo.', 'Pide «¿qué?» o «¿cómo?» él solo cuando no entiende.'] },

  // ==========================================================================
  // Rehabilitación auditiva ACOPROS (Expansión de Protocolos) · 5 ejercicios.
  // Escucha en ruido para usuarios de audífono/implante: el entrenamiento en
  // silencio clínico fracasa luego en aulas ruidosas. TODO estresor acústico es
  // MANUAL (muro MDR): el deslizador de ruido del Panel del Adulto, la propia
  // voz del cuidador (volumen/distancia) o sus labios sin voz. La app jamás
  // ajusta la relación señal/ruido ni mide umbrales.
  // ==========================================================================
  ra1: { ...meta('ra1'),
    read: 'Primero en silencio: di SOLO el nombre del animal con tu voz normal —«vaca»— y que lo toque. Cuando acierte tranquilo, sube POCO A POCO el ruido de fondo desde el Panel del Adulto (abajo) y repite con otro animal. Tu voz es la señal: no grites ni exageres; si lo ves fatigado, baja el ruido.',
    stage: 'choice', stageLabel: 'Escucha la voz del adulto y toca el animal',
    choicePrompt: 'vaca', choiceLabel: 'Apoyo: oír la palabra', choiceVoice: 'tutor',
    options: [{ cap: 'vaca', emoji: '🐄' }, { cap: 'oveja', emoji: '🐑' }, { cap: 'caballo', emoji: '🐴' }, { cap: 'gallina', emoji: '🐔' }],
    optionAnswer: 0,
    move: 'Granja en casa: esconded los animales de peluche y buscadlos con la música puesta bajita.',
    ept: ['Todavía no encuentra el animal pedido, ni en silencio.', 'Acierta en silencio, pero pierde la orden al subir el ruido.', 'Encuentra el animal pedido incluso con ruido de fondo alto.'] },
  ra2: { ...meta('ra2'),
    read: 'PRIMERO sin voz: di la palabra solo moviendo los labios, despacio y con tu cara bien iluminada, y que el niño toque la imagen leyendo tus labios. DESPUÉS pulsa 🔊 para devolverle el sonido y confirmar. No le corrijas con un «no»: repite el modelo con voz y labios a la vez.',
    stage: 'choice', stageLabel: 'Lee los labios del adulto y toca la imagen',
    choicePrompt: 'pato', choiceLabel: 'Después: oír la palabra con voz', choiceVoice: 'slow',
    promptDisplay: 'adulto',
    options: [{ cap: 'pato', emoji: '🦆' }, { cap: 'luna', emoji: '🌙' }, { cap: 'sol', emoji: '☀️' }],
    optionAnswer: 0,
    move: 'Jugad al espejo mudo: uno dice una palabra sin voz y el otro la adivina. ¡Cambiad de papeles!',
    ept: ['Todavía no reconoce ninguna palabra solo por los labios.', 'La reconoce si después le das el modelo con voz y labios juntos.', 'Reconoce la palabra él solo, únicamente leyendo los labios.'] },
  ra3: { ...meta('ra3'),
    read: 'Cuatro palabras que suenan casi igual. Di tú la palabra objetivo con voz normal y que la toque. En cada ronda hazlo un poco más difícil CON TU CUERPO: baja el volumen de tu voz o aléjate un paso más. La app no toca el volumen: el estresor eres tú, y tú decides cuándo parar.',
    stage: 'choice', stageLabel: 'Escucha la palabra y toca la imagen correcta',
    choicePrompt: 'plato', choiceLabel: 'Apoyo: oír la palabra', choiceVoice: 'slow',
    options: [{ cap: 'plato', emoji: '🍽️' }, { cap: 'pato', emoji: '🦆' }, { cap: 'gato', emoji: '🐱' }, { cap: 'zapato', emoji: '👟' }],
    optionAnswer: 0,
    move: 'Teléfono viajero: susúrrale la palabra al oído desde cada esquina de la habitación.',
    ept: ['Todavía confunde las palabras parecidas, incluso con voz cercana y clara.', 'Acierta con voz normal y cerca, pero falla al bajar la voz o alejarte.', 'Distingue la palabra correcta incluso con voz bajita o desde lejos.'] },
  ra4: { ...meta('ra4'),
    read: 'Pulsa 🔊 para que oiga la orden COMPLETA de tres pasos. Después, candado humano: sujeta sus manos con suavidad y cuenta hasta 5 en silencio antes de dejarle tocar. Esa espera obliga a guardar la orden en la memoria, no a vaciarla corriendo.',
    stage: 'order', stageLabel: 'Escucha los tres pasos, espera y tócalos en orden',
    parts: [{ role: 'Primero', cap: 'sol', emoji: '☀️' }, { role: 'Luego', cap: 'perro', emoji: '🐶' }, { role: 'Después', cap: 'casa', emoji: '🏠' }],
    sentence: 'Toca el sol, luego el perro y después la casa.',
    move: 'Circuito de órdenes: «toca la puerta, luego el sofá y después la ventana», con la misma espera de 5 segundos.',
    ept: ['Todavía no retiene la secuencia: toca lo primero que ve.', 'Completa la secuencia si le repites la orden o le recuerdas un paso.', 'Guarda los tres pasos durante la espera y los toca en orden él solo.'] },
  ra5: { ...meta('ra5'),
    materials: 'Una campanita, unas llaves o un sonajero (algo que suene claro)',
    read: 'Ponte DETRÁS del niño, donde no te vea. Haz sonar el objeto a un lado (izquierda o derecha) y que señale con el brazo de dónde vino el sonido ANTES de girarse a mirar. Alterna los lados sin seguir un patrón fijo.',
    stage: 'instruction', instrIcon: '🧭', instrHint: 'Escucha binaural: ¿de qué lado viene el sonido? Señalar antes de mirar. Clave en usuarios de implante unilateral.',
    capture: 'Anota qué lado acierta más y cuál le cuesta (p. ej. «acierta casi siempre a la derecha, duda a la izquierda»).',
    move: 'Marco Polo sonoro: con los ojos cerrados, que camine hacia la campanita que suena.',
    ept: ['Todavía no localiza el lado del sonido: señala al azar o no responde.', 'Acierta el lado si repites el sonido varias veces o es muy fuerte.', 'Señala el lado correcto a la primera, incluso con sonidos suaves.'] },
  atencion_conjunta: { ...meta('atencion_conjunta'),
    materials: 'Un bote de burbujas. Si no tienes, sirve cualquier cosa que le llame mucho la atención y puedas mover: una linterna, un molinillo, un juguete con luz o un globo.',
    proposals: [
      'Burbujas: hazlas cerca de tu cara y espera. Cada vez que te mire, sopla otra.',
      'Linterna a oscuras: mueve el haz por la pared y llévalo despacio hasta tu cara.',
      'Globo hinchado y suelto: mírale a los ojos, di su nombre y suéltalo cuando te mire.',
      'Ventana o espejo: mirad juntos algo que pase fuera y señálalo; busca que siga tu dedo.',
      'Juguete de cuerda: dale cuerda, ponlo entre los dos y espera a que te mire antes de soltarlo.',
    ],
    read: 'Llama al niño por su nombre y haz burbujas. Busca su mirada y el contacto visual.',
    stage: 'instruction', instrIcon: '👀', instrHint: 'Desarrolla contacto visual, seguimiento de la mirada y respuesta al nombre.',
    ept: ['Necesita ayuda física para sostener la mirada un instante.', 'Responde a su nombre después de llamarlo varias veces.', 'Te mira él solo y sigue tu mirada.'],
    move: 'Perseguid y explotad burbujas juntos: una burbuja, una mirada.',
    levels: [
      { label: 'Inicial', instrIcon: '🫧', read: 'Acerca las burbujas muy cerca de tu cara y llama su nombre. Busca un contacto visual breve, aunque sea de un instante.', instrHint: 'Estímulo de alto interés y muy cercano. Cualquier mirada breve cuenta.' },
      { label: 'Intermedio', instrIcon: '👀', read: 'Haz burbujas a un brazo de distancia. Llama su nombre y señala con el dedo hacia las burbujas.', instrHint: 'Favorece el seguimiento de la mirada hacia donde el tutor señala.' },
      { label: 'Avanzado', instrIcon: '🙋', read: 'Desde el otro lado de la habitación, llama su nombre una sola vez sin estímulo motivador a la vista.', instrHint: 'Busca respuesta espontánea al nombre sin apoyo visual ni cercanía.' },
    ] },
  imitacion: { ...meta('imitacion'),
    materials: 'Nada imprescindible: tus manos bastan. Si lo tienes, un tambor o cualquier cosa que suene al golpearla (una caja, una olla con una cuchara de madera).',
    read: 'Haz un gesto (aplaudir, tocar el tambor) y anímale a imitarte. Después una sílaba: "pa-pa". Y cuando la repita, una palabra corta: "pato".',
    stage: 'instruction', instrIcon: '👏', instrHint: 'Imita en espejo gestos motores gruesos, sílabas y, al final, palabras cortas de dos sílabas.',
    ept: ['Todavía no copia gestos ni sonidos.', 'Imita gestos o sonidos sueltos con ayuda del adulto.', 'Repite gestos, sílabas y palabras cortas justo después de verlos, como un espejo.'],
    move: 'Espejo humano: imitad gestos grandes (brazos, saltos, giros) por turnos.',
    levels: [
      { label: 'Inicial', instrIcon: '👏', read: 'Aplaude despacio frente a él y guía sus manos la primera vez. Repite el gesto solo, sin pedirle todavía ningún sonido.', instrHint: 'Gesto motor grueso aislado, con ayuda física si es necesario. Todavía no se pide voz.' },
      { label: 'Intermedio', instrIcon: '🥁', read: 'Toca el tambor dos veces y di "pa-pa". Cuando lo repita, usa esa misma sílaba dentro de una palabra corta: "pato".', instrHint: 'De la sílaba repetida a la palabra de dos sílabas que empieza igual, sin apoyo físico.' },
      { label: 'Avanzado', instrIcon: '🪞', read: 'Combina un gesto y una palabra corta nueva ("salta" mientras saltas, "vamos" mientras andáis) y observa si la imita en espejo, a la primera y sin repetir el modelo.', instrHint: 'Imitación inmediata de gesto + palabra nueva, sin repetición del modelo.' },
    ] },
  comprension: { ...meta('comprension'),
    materials: 'Una pelota y dos o tres objetos que él conozca bien y sepa nombrar (su vaso, un coche, un peluche). Las partes del cuerpo no necesitan material.',
    read: 'Dale una orden de un paso: "Dame la pelota". Pídele que señale partes del cuerpo.',
    stage: 'instruction', instrIcon: '🧠', instrHint: 'Comprende instrucciones de un paso e identifica partes del cuerpo y objetos.',
    ept: ['No obedece instrucciones ni señala elementos solicitados.', 'Ejecuta la orden con ayuda de gestos de señalamiento.', 'Comprende la instrucción puramente verbal y la ejecuta.'],
    move: 'Jugad a "Simón dice" con órdenes de un paso y partes del cuerpo.',
    levels: [
      { label: 'Inicial', instrIcon: '🤲', read: 'Dile "Dame la pelota" mientras señalas la pelota con el dedo.', instrHint: 'Orden de un paso con apoyo gestual directo del tutor.' },
      { label: 'Intermedio', instrIcon: '🧍', read: 'Pídele "Tócate la nariz" y "Tócate la cabeza" sin gestos de apoyo.', instrHint: 'Identificación de partes del cuerpo solo con instrucción verbal.' },
      { label: 'Avanzado', instrIcon: '🧩', read: 'Dile sin ningún gesto: "Dame la pelota y siéntate". Observa si ejecuta los dos pasos en orden.', instrHint: 'Orden verbal de dos pasos, sin ningún apoyo gestual.' },
    ] },
  expresion: { ...meta('expresion'),
    materials: 'Un vaso y agua a la vista pero fuera de su alcance, y un muñeco o lámina de un perro. La clave es que el agua se vea y no la pueda coger solo: es lo que crea la necesidad de pedirla.',
    read: '¿Cómo hace el perro? "Guau". Anímale a nombrar y pedir: "quiero agua".',
    stage: 'phrase', stageLabel: 'Evoca y nombra', phrase: 'QUIERO AGUA', phraseEmoji: '💧',
    ept: ['Solo usa gestos o balbuceos para pedir lo que necesita.', 'Dice palabras sencillas después de oírtelas a ti.', 'Dice palabras y frases de dos palabras él solo.'],
    move: 'Carrera hasta el grifo: solo se abre si dice la palabra mágica "agua".',
    levels: [
      { label: 'Inicial', instrIcon: '🐶', read: 'Muéstrale el muñeco del perro y modela: "Guau". Espera que repita la onomatopeya.', instrHint: 'Imitación directa de una onomatopeya tras el modelo del adulto.' },
      { label: 'Intermedio', instrIcon: '🏷️', read: 'Muéstrale un vaso de agua sin decir nada y pregúntale: "¿Qué es esto?".', instrHint: 'Nombrar un objeto familiar de forma espontánea, sin modelo previo.' },
      { label: 'Avanzado', instrIcon: '🗣️', read: 'Ofrécele el vaso vacío y espera a que pida espontáneamente "quiero agua" combinando las dos palabras.', instrHint: 'Combinación espontánea de dos palabras en una petición funcional.' },
    ] },
  comunicacion_funcional: { ...meta('comunicacion_funcional'),
    // Lista deliberadamente ABIERTA (petición de ACOPROS): lo que hace que el
    // ejercicio funcione no es un material concreto sino la SITUACIÓN —algo que
    // le guste mucho y que no pueda conseguir solo—. Cerrar la lista dejaría
    // fuera a las familias que no tengan justo esos objetos.
    materials: 'Cualquier cosa que le guste mucho y que no pueda conseguir él solo. Ideas, no lista cerrada: un bote con rosca que no abra, su juguete favorito en un estante alto, una bolsa de gusanitos cerrada, pompas, un juego de cosquillas o de columpio (aquí el "material" eres tú).',
    read: 'Para de hacer algo divertido y espera. Anímale a pedir "más" o "ayuda".',
    stage: 'instruction', instrIcon: '🙌', instrHint: 'Pide juego o ayuda con palabras, gestos o signos.',
    ept: ['Se frustra o no intenta comunicarse cuando algo no sale.', 'Pide ayuda o "más" si tú le dices antes la palabra.', 'Pide con palabras o signos, él solo y con intención clara.'],
    move: 'Columpio, avión o cosquillas: para el juego y espera a que pida "más".',
    levels: [
      { label: 'Inicial', instrIcon: '🤚', read: 'Detén un juego divertido (cosquillas, columpio) y modela el gesto + palabra "más". Ayúdale a imitarlo.', instrHint: 'Petición de "más" con gesto y palabra modelados por el tutor.' },
      { label: 'Intermedio', instrIcon: '🔒', read: 'Dale un bote cerrado con algo que le guste dentro y espera. Si se frustra, sugiere a media voz "ayuda".', instrHint: 'Petición de "ayuda" ante un obstáculo, con pista verbal parcial.' },
      { label: 'Avanzado', instrIcon: '💬', read: 'Crea otra situación de necesidad (juguete fuera de alcance) sin dar ninguna pista y espera la petición espontánea.', instrHint: 'Inicio espontáneo de la petición, sin pistas verbales ni gestuales.' },
    ] },
  regulacion_conductual: { ...meta('regulacion_conductual'),
    // El nivel Avanzado da por hecha una agenda visual que nadie ha explicado
    // cómo se hace (ACOPROS). Se explica AQUÍ porque `materials` es lo único
    // que la pantalla enseña ANTES de empezar: leerlo a mitad de la transición
    // no sirve de nada, hay que haberla montado antes de sentarse con el niño.
    materials: 'Una agenda visual, preparada ANTES de empezar. Se hace en cinco minutos: elige 3 o 4 actividades del rato que vais a pasar juntos, pon una imagen de cada una (pictograma, foto o dibujo tuyo) en tiras de cartón o en una hoja, colócalas de izquierda a derecha en el orden real y di en voz alta cuánto dura cada una («cuentos, un ratito corto; luego baño»). Al terminar cada actividad, él mismo retira o tacha su imagen. Además, algo que le guste de verdad para la recompensa del paso 2: no tiene que ser una ficha ni una pegatina, vale lo que a él le funcione.',
    read: 'Avisa del cambio de actividad con la agenda visual y espera con tranquilidad.',
    stage: 'instruction', instrIcon: '🗂️', instrHint: 'Anticipa y acepta el cambio de actividad con apoyo visual y una recompensa que le motive de verdad.',
    ept: ['Se enfada o se descontrola en los cambios de actividad.', 'Acepta el cambio si al terminar gana la recompensa acordada.', 'Cambia de actividad tranquilo y por sí mismo.'],
    move: 'Marchad juntos hacia la siguiente actividad cantando la canción de las transiciones.',
    levels: [
      { label: 'Inicial', instrIcon: '🖼️', read: 'Muéstrale la imagen de la siguiente actividad y haz una cuenta atrás visual de 5 a 1 antes de cambiar.', instrHint: 'Anticipación con apoyo visual fuerte y cuenta atrás.' },
      { label: 'Intermedio', instrIcon: '🎫', read: 'Avisa el cambio una sola vez y dale al terminar, con calma, la recompensa que hayáis acordado.', instrHint: 'Acepta el cambio con una recompensa elegida con él: la que le motive, no la que nos parezca a nosotros.' },
      { label: 'Avanzado', instrIcon: '📅', read: 'Deja que consulte solo su agenda visual y haga la transición sin que tengas que avisarle.', instrHint: 'Transición autónoma siguiendo la agenda que preparasteis antes, sin aviso directo del tutor.' },
    ] },
  interaccion_social: { ...meta('interaccion_social'),
    materials: 'Bloques o piezas apilables para los turnos, y un muñeco con una cuchara y un plato para el juego simbólico. Una pelota que rueda vale para la variante en movimiento.',
    read: 'Juega por turnos: "Ahora tú, ahora yo". Inicia un juego simbólico sencillo.',
    stage: 'instruction', instrIcon: '🤝', instrHint: 'Respeta turnos, inicia juego simbólico y responde afectivamente.',
    ept: ['Juega solo y rechaza compartir turnos.', 'Acepta turnos y participa si tú guías el juego.', 'Empieza juegos con otros y mantiene el toma y daca.'],
    move: 'Pasaos una pelota rodando: solo habla quien la tiene. ¡Turno y movimiento!',
    levels: [
      { label: 'Inicial', instrIcon: '🔁', read: 'Apila un bloque y dile "ahora tú". Ayúdale físicamente si no responde al turno.', instrHint: 'Turno simple guiado, con ayuda física si es necesario.' },
      { label: 'Intermedio', instrIcon: '🍽️', read: 'Ofrécele un muñeco y una cuchara; modela "vamos a darle de comer" y espera que continúe el juego simbólico.', instrHint: 'Inicio de juego simbólico breve con apoyo del modelo.' },
      { label: 'Avanzado', instrIcon: '🎭', read: 'Deja que proponga él un juego de turnos o simbólico y mantén el intercambio sin dirigirlo.', instrHint: 'Reciprocidad espontánea: el niño inicia y mantiene el intercambio.' },
    ] },

  // ==========================================================================
  // Módulo TEA (PRT + TCC) · 6 ejercicios sobre infraestructura existente.
  // El estresor SIEMPRE es manual y reversible (Panel del Adulto); la app solo
  // registra lo que el adulto decidió. Ningún ejercicio ajusta dificultad.
  // ==========================================================================
  tea1: { ...meta('tea1'),
    read: 'Coloca un objeto muy motivador entre tu cara y el niño. Espera 3 segundos ANTES de dar ninguna pista (instigación retardada): el botón «Dar punto de mirada» se desbloquea solo tras esa espera. Púlsalo ÚNICAMENTE cuando haya contacto visual real contigo, no con el objeto.',
    stage: 'instruction', instrIcon: '👁️', instrHint: 'Triangula la atención: objeto → tu mirada → el niño. El punto de mirada se retiene hasta el contacto visual real; la espera de 3 s es la instigación retardada (Time Delay).',
    timeDelaySec: 3,
    move: 'Esconde el objeto tras tu espalda y camina despacio: que te busque la mirada antes de enseñárselo.',
    ept: ['Todavía no alterna la mirada entre el objeto y tu cara, ni con espera.', 'Te mira si retienes el objeto junto a tu cara y le das una pista.', 'Alterna la mirada objeto→tú él solo, dentro de la espera de 3 segundos.'] },
  tea2: { ...meta('tea2'),
    read: 'Este ejercicio usa el Quiebre Pragmático del Panel del Adulto: congelas la app a propósito (orden absurda o silencio) y observas cómo repara el niño la comunicación. Es un estresor MANUAL y reversible al instante: tú decides cuándo empieza y cuándo acaba. Ábrelo abajo en el Panel del Adulto y registra la estrategia que uses.',
    stage: 'instruction', instrIcon: '🎭', instrHint: 'La "frustración útil" es 100 % humana: la app nunca interrumpe sola. Registra la estrategia de reparación (pedir repetición, gesto, reformular…) en el propio quiebre.',
    move: 'Tras cada reparación lograda, celebradlo con un choque de manos bien exagerado.',
    ept: ['No registra el quiebre: se aísla o se desborda sin buscar reparar.', 'Repara con gesto o mirada si tú le sostienes la espera con calma.', 'Repara él solo con petición verbal («¿qué?», «otra vez») o reformulando.'] },
  tea3: { ...meta('tea3'),
    read: 'Pulsa 🔊 para que la voz de la app dicte la orden motora y, MIENTRAS suena, haz tú una acción contradictoria (la voz dice «toca tu nariz» y tú te tocas la cabeza). El objetivo es que el niño siga el AUDIO e inhiba la copia de tu gesto.',
    stage: 'instruction', instrIcon: '🪞', instrHint: 'Inhibición de ecopraxia: seguir la voz, no tu cuerpo. Alterna órdenes congruentes e incongruentes para que no anticipe.',
    move: 'Jugad a «la voz manda»: la orden sonora vale, el gesto del adulto engaña. ¡Cambiad de papeles!',
    ept: ['Copia siempre tu gesto (ecopraxia sistemática), aunque oiga la orden.', 'Sigue el audio si le recuerdas «hazlo como DICE, no como HAGO».', 'Sigue la orden hablada él solo aunque tu gesto lo contradiga.'] },
  tea4: { ...meta('tea4'),
    read: 'A mitad del juego que más le esté gustando, pulsa «Interrumpir ahora»: aparecerá una cápsula de movimiento abrupta. Observa la transición: ¿la tolera, protesta y sigue, o abandona? Tú decides el momento exacto; la app jamás interrumpe sola.',
    stage: 'instruction', instrIcon: '⏸️', instrHint: 'Flexibilidad cognitiva ante transiciones no anticipadas. El corte es manual y reversible: puedes saltar la cápsula al instante si se desborda.',
    manualBreak: true,
    move: 'Convertid la interrupción en juego: «¡estatua!», tres respiraciones sopladas y de vuelta a la actividad.',
    ept: ['Abandona la sesión o se desborda con la interrupción, aun con ayuda.', 'Acepta la transición si tú anticipas y acompañas la cápsula.', 'Tolera el corte, hace la cápsula y retoma la actividad él solo.'] },
  tea5: { ...meta('tea5'),
    read: 'Pulsa 🔊 para oír las cuatro palabras. Tres van juntas y una no: el niño toca la que NO va con las demás. Después sube POCO A POCO el ruido de fondo desde el Panel del Adulto y repite con otra ronda: anota cómo cambia el acierto con cada nivel de ruido.',
    stage: 'intruder', stageLabel: 'Toca la palabra que no va con las demás',
    intruder: [{ cap: 'perro', emoji: '🐶' }, { cap: 'gato', emoji: '🐱' }, { cap: 'caballo', emoji: '🐴' }, { cap: 'cuchara', emoji: '🥄' }], intruderAnswer: 3,
    move: 'Clasificad juguetes reales en dos cajas (animales / cosas de comer) con música de fondo bajita.',
    ept: ['Todavía no clasifica la categoría, ni en silencio.', 'Clasifica en silencio, pero pierde la categoría al subir el ruido.', 'Mantiene la clasificación correcta incluso con ruido de fondo alto.'] },
  tea6: { ...meta('tea6'),
    read: 'Pulsa 🔊 para oír la orden con DOS pistas a la vez (forma Y color). Si atiende a una sola pista y falla (toca el círculo rojo), NO lo penalices: verbaliza tú la contingencia con naturalidad —«ese es rojo, pero es un círculo; yo quiero el cuadrado»— y deja que lo intente otra vez. Premia el intento comunicativo, no la perfección.',
    stage: 'choice', stageLabel: 'Toca la ficha con las DOS pistas correctas',
    choicePrompt: 'El cuadrado rojo.', choiceLabel: 'Oír la orden', choiceVoice: 'tutor',
    options: [{ cap: 'cuadrado rojo', emoji: '🟥' }, { cap: 'círculo rojo', emoji: '🔴' }, { cap: 'cuadrado azul', emoji: '🟦' }],
    optionAnswer: 0,
    move: 'Búsqueda con dos pistas por la casa: «tráeme algo BLANDO y AZUL». Celebrad cada hallazgo.',
    ept: ['Atiende a una sola pista (solo el color o solo la forma), incluso con ayuda.', 'Acierta las dos pistas cuando tú le desglosas la contingencia («rojo sí, pero círculo no»).', 'Responde a las dos pistas simultáneas él solo, a la primera orden.'] },

  // ==========================================================================
  // Módulo Dislexia (fonología + acceso léxico) · 6 ejercicios.
  // La validación fonológica pasa por el pliegue dialectal (normalizeSpeech →
  // foldDominican en es-DO): seseo, /s/ implosiva y líquidas en coda NO penalizan.
  // ==========================================================================
  dx1: { ...meta('dx1'),
    read: 'Pulsa 🔊 para que la voz dicte la serie completa. Tres palabras riman y una no: el niño toca el altavoz de la que NO suena como las demás. Sin apoyo de texto: solo el oído.',
    stage: 'intruder', stageLabel: 'Escucha la serie y toca la que no suena igual',
    auditoryOnly: true,
    intruder: [{ cap: 'pino', emoji: '🔊' }, { cap: 'fino', emoji: '🔊' }, { cap: 'lino', emoji: '🔊' }, { cap: 'mesa', emoji: '🔊' }], intruderAnswer: 3,
    move: 'Palmada en la rodilla con cada palabra que rima; brazos en cruz cuando suene la intrusa.',
    ept: ['Todavía no aísla la palabra que no rima, ni repitiendo la serie.', 'La encuentra si le repites la serie más despacio o en parejas.', 'Aísla la intrusa él solo con una sola escucha de la serie.'] },
  dx2: { ...meta('dx2'),
    read: 'El niño lee la frase de la pantalla en voz alta, de un tirón y sin silabear. Cuando lo consiga en calma, activa la Gata Distractora y algo de ruido desde el Panel del Adulto y repite con otra ronda: valora tú la fluidez, no la app.',
    stage: 'phrase', stageLabel: 'Lee la frase de un tirón', phrase: 'EL OSO COME PAN', phraseEmoji: '🐻',
    move: 'Leed la frase caminando: un paso por palabra, sin pararse entre sílabas.',
    ept: ['Silabea o se detiene en cada palabra, incluso sin distractores.', 'Lee fluido en silencio, pero vuelve a silabear con la gata o el ruido.', 'Mantiene la lectura fluida incluso con interferencia visual y ruido.'] },
  dx3: { ...meta('dx3'),
    read: 'Pulsa «Oír los sonidos»: la app emite cada sonido por separado, con una pausa entre ellos. El niño debe unirlos y decir la palabra completa. Recoge la fusión con el micro; si el reconocimiento falla o va lento, valora tú abajo con la escala.',
    stage: 'syn', stageLabel: 'Une los sonidos y di la palabra',
    phonemes: ['mmm', 'a', 'nnn', 'o'], phonemeGapMs: 500,
    phrase: 'MANO', phraseEmoji: '✋',
    move: 'Un salto por cada sonido y, al decir la palabra entera, ¡salto de estrella!',
    ept: ['Todavía no une los sonidos: repite fonemas sueltos o abandona.', 'Fusiona la palabra si le repites los sonidos con menos pausa.', 'Une los sonidos y dice la palabra completa él solo a la primera.'] },
  dx4: { ...meta('dx4'),
    read: 'La palabra de la pantalla es inventada: no se puede adivinar, solo decodificar. El niño la lee en voz alta tal cual suena. Máximo 5 ensayos: al llegar al límite, la app propone una pausa de movimiento obligatoria para descargar.',
    stage: 'phrase', stageLabel: 'Lee la palabra inventada tal cual suena', phrase: 'MEPOTI', phraseEmoji: '🪄',
    maxTrials: 5,
    move: 'Decid la pseudopalabra dando una palmada por sílaba: ME-PO-TI.',
    ept: ['Todavía no decodifica la pseudopalabra: la sustituye por palabras reales.', 'La lee con apoyo silabeado del adulto o tras varios modelos.', 'La decodifica él solo, completa y sin convertirla en una palabra real.'] },
  dx5: { ...meta('dx5'),
    read: 'Di al niño qué letra buscar (la grande del recuadro) y que toque TODAS las que encuentre en el panel. Las letras gemelas giradas (b/d, p/q) intentan engañarle. Si quieres carga extra, activa la Gata Distractora desde el Panel del Adulto.',
    stage: 'rotation', stageLabel: 'Encuentra todas las letras objetivo',
    rotationTargets: { target: 'b', grid: ['b', 'd', 'p', 'b', 'q', 'd', 'b', 'p', 'd', 'q', 'b', 'd'] },
    move: 'Dibujad la letra objetivo gigante en el aire: la barriga de la «b» mira hacia delante, como al leer.',
    ept: ['Todavía confunde sistemáticamente las letras giradas (b/d, p/q).', 'Encuentra las letras objetivo con pistas («mira hacia dónde mira la barriga»).', 'Encuentra todas las letras objetivo él solo, sin caer en las giradas.'] },
  dx6: { ...meta('dx6'),
    read: 'El niño nombra cada dibujo EN VOZ ALTA y en orden de lectura (de izquierda a derecha), tocándolo al nombrarlo. El estresor eres tú: persigue su dedo por la pantalla con el tuyo, como un juego de pilla-pilla. Sin cronómetros: si lo ves acelerado o frustrado, frena tu dedo o detén la persecución.',
    stage: 'ran', stageLabel: 'Nombra cada dibujo en orden, ¡sin parar!',
    tiles: [
      { cap: 'sol', emoji: '☀️' }, { cap: 'gato', emoji: '🐱' }, { cap: 'pan', emoji: '🍞' }, { cap: 'flor', emoji: '🌸' },
      { cap: 'pan', emoji: '🍞' }, { cap: 'flor', emoji: '🌸' }, { cap: 'sol', emoji: '☀️' }, { cap: 'gato', emoji: '🐱' },
      { cap: 'gato', emoji: '🐱' }, { cap: 'sol', emoji: '☀️' }, { cap: 'flor', emoji: '🌸' }, { cap: 'pan', emoji: '🍞' },
    ],
    move: 'RAN de casa: recorred una estantería nombrando cada objeto seguido, como leyendo un renglón.',
    ept: ['Todavía nombra con pausas largas o pierde el orden de lectura.', 'Nombra la matriz completa pero se atasca en algunos dibujos o necesita modelo.', 'Nombra toda la matriz seguida, fluida y en orden, aun con la persecución del dedo.'] },

  // ==========================================================================
  // TEA · Teoría de la Mente (ToM) y Falsas Creencias (niveles 1 a 3)
  // Enfoque educativo y mediación adulta: la guía nunca se locuta al niño.
  // ==========================================================================
  tea7: { ...meta('tea7'),
    read: 'Mirad juntos las escenas paso a paso. Después pregunta qué siente el personaje según lo que deseaba.',
    stage: 'tom',
    stageLabel: 'Teoría de la Mente · Nivel 1: deseo y emoción',
    tomSteps: [
      { emoji: '🍎', text: 'Lúa quería comer su manzana roja.', audioDesc: 'Escena uno: Lúa mira contenta una manzana roja porque tiene hambre.' },
      { emoji: '😢', text: 'La manzana rodó al suelo y se perdió.', audioDesc: 'Escena dos: la manzana se cae, rueda debajo de la mesa y Lúa se queda sin ella.' },
    ],
    choicePrompt: '¿Cómo se siente Lúa ahora?',
    choiceLabel: 'Oír la pregunta',
    choiceVoice: 'tutor',
    options: [
      { cap: 'triste', emoji: '😢' },
      { cap: 'contenta', emoji: '😄' },
      { cap: 'dormida', emoji: '😴' },
    ],
    optionAnswer: 0,
    adultMediation: 'Pregunta primero «¿qué quería Lúa?» y luego «¿lo consiguió?». Deja un silencio de 5 segundos sin señalar la respuesta.',
    move: 'En un cuento o en casa, parad una escena y preguntad: «¿qué quería y cómo se sintió al pasar esto?».',
    ept: ['Identifica la emoción solo si el adulto nombra la causa.', 'Relaciona deseo y emoción con una pregunta guía.', 'Explica él solo qué siente el personaje y por qué.'] },
  tea8: { ...meta('tea8'),
    read: 'Recorred las tres escenas despacio. Fijaos en quién estaba en la habitación cuando se cambió el objeto.',
    stage: 'tom',
    stageLabel: 'Teoría de la Mente · Nivel 2: falsa creencia de lugar',
    tomSteps: [
      { emoji: '📦', text: 'Lúa guarda su pelota en la caja azul.', audioDesc: 'Escena uno: Lúa mete su pelota dentro de la caja azul y se va a la cocina.' },
      { emoji: '🧺', text: 'Mientras Lúa no mira, Coco cambia la pelota a la cesta verde.', audioDesc: 'Escena dos: Lúa no está en la sala. Coco saca la pelota y la esconde en la cesta verde.' },
      { emoji: '🚪', text: 'Lúa vuelve a la habitación a buscar su pelota.', audioDesc: 'Escena tres: Lúa regresa. No vio dónde puso Coco la pelota.' },
    ],
    choicePrompt: '¿Dónde buscará Lúa su pelota primero?',
    choiceLabel: 'Oír la pregunta',
    choiceVoice: 'tutor',
    options: [
      { cap: 'en la caja azul', emoji: '📦' },
      { cap: 'en la cesta verde', emoji: '🧺' },
      { cap: 'en la ventana', emoji: '🪟' },
    ],
    optionAnswer: 0,
    adultMediation: 'Usa dos preguntas de control antes de decidir: «¿dónde la dejó Lúa?» y «¿vio Lúa cómo Coco la movía?». Valida el razonamiento, no solo el acierto.',
    move: 'Jugad con dos vasos y un muñeco: un personaje sale de la mesa, escondéis el objeto en el otro vaso y preguntáis dónde cree que está.',
    ept: ['Señala siempre donde está el objeto ahora (realidad actual).', 'Recuerda que Lúa no miró cuando se le da la pista visual.', 'Anticipa que buscará en la caja azul y explica que Lúa no vio el cambio.'] },
  tea9: { ...meta('tea9'),
    read: 'Descubrid juntos qué hay dentro del envase. Luego pensad qué creerá alguien que todavía no lo ha abierto.',
    stage: 'tom',
    stageLabel: 'Teoría de la Mente · Nivel 3: contenido inesperado',
    tomSteps: [
      { emoji: '🖍️', text: 'Aquí hay una caja cerrada de lápices de colores.', audioDesc: 'Escena uno: se ve una caja cerrada con dibujo de lápices de colores por fuera.' },
      { emoji: '🥄', text: 'La abrimos y dentro hay cucharas.', audioDesc: 'Escena dos: al abrir la caja descubrimos cucharas en lugar de lápices.' },
      { emoji: '🧒', text: 'Entra tu amigo, que todavía no ha abierto la caja.', audioDesc: 'Escena tres: llega un amigo que solo ve la tapa cerrada por fuera.' },
    ],
    choicePrompt: '¿Qué creerá tu amigo que hay dentro antes de abrirla?',
    choiceLabel: 'Oír la pregunta',
    choiceVoice: 'tutor',
    options: [
      { cap: 'lápices de colores', emoji: '🖍️' },
      { cap: 'cucharas', emoji: '🥄' },
      { cap: 'pelotas', emoji: '⚽' },
    ],
    optionAnswer: 0,
    adultMediation: 'Cierra de nuevo la caja antes de preguntar: «si él solo ve el dibujo de fuera, ¿qué pensará?». Evita corregir en negativo; invitad a mirar la pista del envase.',
    move: 'En casa, meted un bloque dentro de una caja de pañuelos y preguntad a otro familiar qué cree que hay dentro antes de mirar.',
    ept: ['Responde con lo que sabe tras abrirla (cucharas).', 'Rectifica cuando el adulto le señala la tapa cerrada.', 'Distingue lo que él sabe de lo que creerá la otra persona.'] },

  // ==========================================================================
  // Dislexia · Ampliación de conciencia fonológica y lectoescritura (DX-7..9)
  // ==========================================================================
  dx7: { ...meta('dx7'),
    read: 'Escuchad la palabra dividida en sílabas y quitad, añadid o girad la sílaba indicada para descubrir la palabra nueva.',
    stage: 'choice',
    stageLabel: 'Manipulación silábica y fonémica',
    syllableChips: ['CA', 'MI', 'SA'],
    choicePrompt: 'Si a CA-MI-SA le quitamos CA, ¿qué palabra queda?',
    choiceLabel: 'Oír el reto',
    choiceVoice: 'tutor',
    options: [
      { cap: 'MISA', emoji: '✨' },
      { cap: 'CAMI', emoji: '👕' },
      { cap: 'MESA', emoji: '🪑' },
    ],
    optionAnswer: 0,
    move: 'Escribid cada sílaba en una tarjeta suelta: quitad la primera o dadles la vuelta físicamente sobre la mesa.',
    ept: ['Necesita ayuda completa para separar o quitar la sílaba.', 'Resuelve el reto apoyándose en las tarjetas de sílabas.', 'Manipula sílabas con soltura y dice la palabra resultante.'] },
  dx8: { ...meta('dx8'),
    read: 'Escucha la palabra despacio y toca la forma escrita correcta. Presta atención a los grupos br/bl, pr/pl, tr/dr y pares g/j, c/z, ll/y, m/n.',
    stage: 'choice',
    stageLabel: 'Correspondencia grafema-fonema gradual',
    choicePrompt: 'Brazo',
    choiceLabel: 'Oír la palabra',
    choiceVoice: 'slow',
    options: [
      { cap: 'BRAZO', emoji: '💪' },
      { cap: 'BLAZO', emoji: '🔤' },
      { cap: 'BARZO', emoji: '🔤' },
    ],
    optionAnswer: 0,
    move: 'Alargad juntos el sonido de la segunda letra (b-rrr-azo vs b-lll-azo) sintiendo dónde vibra la lengua.',
    ept: ['Confunde el grupo consonántico o el par ortográfico con frecuencia.', 'Elige la grafía correcta tras escuchar el alargamiento de sonidos.', 'Discrimina la forma correcta a la primera sin apoyo extra.'] },
  dx9: { ...meta('dx9'),
    read: 'Lee en voz alta la palabra inventada tal cual suena. Son listas graduadas de 1 a 3 para entrenar la lectura fonológica sin adivinar de memoria.',
    stage: 'phrase',
    stageLabel: 'Pseudopalabras graduadas · validación adulta',
    phrase: 'MOPA',
    phraseEmoji: '🧩',
    maxTrials: 5,
    move: 'Dad una palmada por cada sílaba antes de leerla seguida. Si hay cansancio al llegar a 5 intentos, haced una pausa de estiramiento.',
    ept: ['Sustituye la pseudopalabra por una palabra real conocida.', 'La decodifica por sílabas con apoyo del adulto.', 'La lee completa y precisa por ruta fonológica.'] },

  // ==========================================================================
  // Atención y Control Inhibitorio (funciones ejecutivas, enfoque educativo)
  // ==========================================================================
  at1: { ...meta('at1'),
    read: 'Jugamos al semáforo: primero paramos, escuchamos y miramos la pantalla hasta que se ponga en verde. Solo entonces tocamos la respuesta.',
    stage: 'choice',
    stageLabel: 'Para, Mira y Actúa · Semáforo de respuesta',
    waitSec: 4,
    choicePrompt: 'Toca la estrella azul cuando el semáforo esté en verde.',
    choiceLabel: 'Oír la consigna',
    choiceVoice: 'tutor',
    options: [
      { cap: 'estrella azul', emoji: '🌟' },
      { cap: 'círculo rojo', emoji: '🔴' },
      { cap: 'cuadrado amarillo', emoji: '🟨' },
    ],
    optionAnswer: 0,
    move: 'Haced el semáforo en la vida real antes de una tarea: manos quietas en rojo, ojos al frente en amarillo y acción en verde.',
    ept: ['Toca repetidamente la pantalla antes de que acabe la espera.', 'Consigue esperar con recordatorio verbal tranquilo del adulto.', 'Espera la luz verde con calma y responde de forma precisa.'] },
  at2: { ...meta('at2'),
    read: 'Busca y toca todos los símbolos iguales al modelo grande. Ignora los dibujos que están ahí solo para despistar.',
    stage: 'rotation',
    stageLabel: 'Atención selectiva con distractores',
    rotationTargets: { target: '★', grid: ['★', '●', '▲', '✦', '★', '●', '★', '▲', '✦', '●', '★', '▲'] },
    move: 'Usad una regla o el dedo guía fila por fila, de izquierda a derecha, para mantener el foco sin saltar líneas.',
    ept: ['Se distrae o marca varios distractores seguidos.', 'Encuentra la mayoría si el adulto señala la fila activa.', 'Localiza todos los objetivos manteniendo la atención de inicio a fin.'] },
  at3: { ...meta('at3'),
    read: 'Escucha la secuencia corta con atención y toca los dibujos en el mismo orden. Empezamos por un paso, luego dos y después tres.',
    stage: 'order',
    stageLabel: 'Consignas secuenciales cortas (1, 2 y 3 pasos)',
    parts: [
      { role: 'Primero', cap: 'guardar el lápiz', emoji: '✏️' },
    ],
    sentence: 'Guarda el lápiz.',
    move: 'Dad consignas cortas por casa o en clase pidiendo que el niño repita los pasos con los dedos (1, 2 y 3) antes de empezar.',
    ept: ['Recuerda solo un paso o pierde el orden.', 'Completa la secuencia con apoyo visual o repetición.', 'Sigue todos los pasos en orden correcto sin ayuda.'] },
};

// ----------------------------------------------------------------------------
// Rondas de contenido por ejercicio: los testers se aburrían porque cada
// mini-juego tenía UN único ítem fijo (siempre "zapato", siempre el coche de
// intruso…), que además se memoriza tras jugarlo una vez. Cada entrada
// sobreescribe los datos del mini-juego para esa ronda; la ronda 1 usa los
// datos base del ejercicio ({}). Solo emojis con soporte amplio (pre-2019).
// ----------------------------------------------------------------------------
export const VARIANTS: Record<string, Partial<Exercise>[]> = {
  ff1: [
    {},
    { tiles: [{ cap: 'oso', emoji: '🐻' }, { cap: 'uvas', emoji: '🍇' }, { cap: 'avión', emoji: '✈️' }] },
    { tiles: [{ cap: 'águila', emoji: '🦅' }, { cap: 'erizo', emoji: '🦔' }, { cap: 'oveja', emoji: '🐑' }] },
  ],
  ff2: [
    {},
    { phrase: 'PELOTA', phraseEmoji: '⚽' },
    { phrase: 'MARIPOSA', phraseEmoji: '🦋' },
    { phrase: 'TOMATE', phraseEmoji: '🍅' },
  ],
  ff3: [
    {},
    { fillBefore: 'P', fillAfter: 'N', fillAnswer: 'A', fillEmoji: '🍞', fillCap: 'pan' },
    { fillBefore: 'L', fillAfter: 'NA', fillAnswer: 'U', fillEmoji: '🌙', fillCap: 'luna' },
    { fillBefore: 'P', fillAfter: 'NO', fillAnswer: 'I', fillEmoji: '🌲', fillCap: 'pino' },
  ],
  se1: [
    {},
    {
      read: 'Pulsa 🔊 para oír el nombre de las cuatro palabras. Tres son animales y una no. El niño toca la que NO va con las demás.',
      intruder: [{ cap: 'perro', emoji: '🐶' }, { cap: 'gato', emoji: '🐱' }, { cap: 'vaca', emoji: '🐄' }, { cap: 'zapato', emoji: '👟' }],
      intruderAnswer: 3,
    },
    {
      read: 'Pulsa 🔊 para oír el nombre de las cuatro palabras. Tres son para vestirse y una no. El niño toca la que NO va con las demás.',
      intruder: [{ cap: 'gorro', emoji: '🧢' }, { cap: 'camiseta', emoji: '👕' }, { cap: 'zapato', emoji: '👟' }, { cap: 'plátano', emoji: '🍌' }],
      intruderAnswer: 3,
    },
  ],
  se2: [
    {},
    {
      choicePrompt: 'Empieza por eme, y es una fruta roja y redonda. ¿Qué es?',
      options: [{ cap: 'manzana', emoji: '🍎' }, { cap: 'mariposa', emoji: '🦋' }, { cap: 'moto', emoji: '🏍️' }], optionAnswer: 0,
    },
    {
      choicePrompt: 'Empieza por ese, brilla en el cielo y nos da calor. ¿Qué es?',
      options: [{ cap: 'sol', emoji: '☀️' }, { cap: 'serpiente', emoji: '🐍' }, { cap: 'sopa', emoji: '🍲' }], optionAnswer: 0,
    },
    {
      choicePrompt: 'Empieza por u, es pequeña, morada y viene en racimos. ¿Qué es?',
      options: [{ cap: 'uva', emoji: '🍇' }, { cap: 'pera', emoji: '🍐' }, { cap: 'sandía', emoji: '🍉' }], optionAnswer: 0,
    },
  ],
  ms1: [
    {},
    {
      read: 'El niño toca la tarjeta donde hay MUCHAS. Después pregúntale «¿qué son?» para que lo diga con la ese final: «flores».',
      plural: { cap: 'flor', capPlural: 'flores', emoji: '🌸', gender: 'f' },
    },
    {
      read: 'El niño toca la tarjeta donde hay MUCHOS. Después pregúntale «¿qué son?» para que lo diga terminado en «-ces»: «peces».',
      plural: { cap: 'pez', capPlural: 'peces', emoji: '🐟', gender: 'm' },
    },
  ],
  ms2: [
    {},
    { choicePrompt: 'abuela', options: [{ cap: 'abuelo', emoji: '👴' }, { cap: 'abuela', emoji: '👵' }], optionAnswer: 1 },
    { choicePrompt: 'rey', options: [{ cap: 'rey', emoji: '🤴' }, { cap: 'reina', emoji: '👸' }], optionAnswer: 0 },
    { choicePrompt: 'gallina', options: [{ cap: 'gallo', emoji: '🐓' }, { cap: 'gallina', emoji: '🐔' }], optionAnswer: 1 },
  ],
  ms3: [
    {},
    {
      parts: [{ role: 'Sujeto', cap: 'niña', emoji: '👧' }, { role: 'Verbo', cap: 'lanza', emoji: '🤾' }, { role: 'Objeto', cap: 'pelota', emoji: '⚽' }],
      sentence: 'La niña lanza la pelota.',
    },
    {
      parts: [{ role: 'Sujeto', cap: 'perro', emoji: '🐶' }, { role: 'Verbo', cap: 'come', emoji: '😋' }, { role: 'Objeto', cap: 'hueso', emoji: '🦴' }],
      sentence: 'El perro come el hueso.',
    },
  ],
  pr3: [
    {},
    { emotionFace: '😢', emotionAnswer: 'Tristeza' },
    { emotionFace: '😠', emotionAnswer: 'Enfado' },
    { emotionFace: '🤕', emotionAnswer: 'Dolor' },
  ],
  // ---- Rehabilitación auditiva ACOPROS ----
  ra1: [
    {},
    { choicePrompt: 'oveja', optionAnswer: 1 },
    { choicePrompt: 'gallina', optionAnswer: 3 },
  ],
  ra2: [
    {},
    { choicePrompt: 'boca', options: [{ cap: 'boca', emoji: '👄' }, { cap: 'flor', emoji: '🌸' }, { cap: 'tren', emoji: '🚆' }], optionAnswer: 0 },
    { choicePrompt: 'oso', options: [{ cap: 'oso', emoji: '🐻' }, { cap: 'pie', emoji: '🦶' }, { cap: 'uva', emoji: '🍇' }], optionAnswer: 0 },
  ],
  ra3: [
    {},
    { choicePrompt: 'gato', optionAnswer: 2 },
    { choicePrompt: 'zapato', optionAnswer: 3 },
  ],
  ra4: [
    {},
    {
      parts: [{ role: 'Primero', cap: 'luna', emoji: '🌙' }, { role: 'Luego', cap: 'gato', emoji: '🐱' }, { role: 'Después', cap: 'flor', emoji: '🌸' }],
      sentence: 'Toca la luna, luego el gato y después la flor.',
    },
    {
      parts: [{ role: 'Primero', cap: 'pan', emoji: '🍞' }, { role: 'Luego', cap: 'pez', emoji: '🐟' }, { role: 'Después', cap: 'árbol', emoji: '🌳' }],
      sentence: 'Toca el pan, luego el pez y después el árbol.',
    },
  ],
  // ---- TEA ----
  tea5: [
    {},
    {
      read: 'Pulsa 🔊 para oír las cuatro palabras. Tres se comen y una no: el niño toca la que NO va con las demás. Sube el ruido desde el Panel del Adulto ronda a ronda y anota cómo cambia el acierto.',
      intruder: [{ cap: 'manzana', emoji: '🍎' }, { cap: 'pan', emoji: '🍞' }, { cap: 'queso', emoji: '🧀' }, { cap: 'pelota', emoji: '⚽' }],
      intruderAnswer: 3,
    },
    {
      read: 'Pulsa 🔊 para oír las cuatro palabras. Tres son para vestirse y una no: el niño toca la que NO va con las demás. Mantén el nivel de ruido que estés probando y compara con las rondas anteriores.',
      intruder: [{ cap: 'gorro', emoji: '🧢' }, { cap: 'camiseta', emoji: '👕' }, { cap: 'zapato', emoji: '👟' }, { cap: 'fresa', emoji: '🍓' }],
      intruderAnswer: 3,
    },
  ],
  tea6: [
    {},
    {
      choicePrompt: 'El círculo azul.',
      options: [{ cap: 'círculo azul', emoji: '🔵' }, { cap: 'cuadrado azul', emoji: '🟦' }, { cap: 'círculo rojo', emoji: '🔴' }],
      optionAnswer: 0,
    },
    {
      choicePrompt: 'La estrella amarilla.',
      options: [{ cap: 'círculo amarillo', emoji: '🟡' }, { cap: 'estrella amarilla', emoji: '⭐' }, { cap: 'corazón amarillo', emoji: '💛' }],
      optionAnswer: 1,
    },
  ],
  // ---- Dislexia ----
  dx1: [
    {},
    { intruder: [{ cap: 'pata', emoji: '🔊' }, { cap: 'lata', emoji: '🔊' }, { cap: 'rata', emoji: '🔊' }, { cap: 'luna', emoji: '🔊' }], intruderAnswer: 3 },
    { intruder: [{ cap: 'casa', emoji: '🔊' }, { cap: 'pasa', emoji: '🔊' }, { cap: 'taza', emoji: '🔊' }, { cap: 'perro', emoji: '🔊' }], intruderAnswer: 3 },
    { intruder: [{ cap: 'sol', emoji: '🔊' }, { cap: 'col', emoji: '🔊' }, { cap: 'gol', emoji: '🔊' }, { cap: 'mesa', emoji: '🔊' }], intruderAnswer: 3 },
  ],
  dx2: [
    {},
    { phrase: 'LA NIÑA BEBE ZUMO', phraseEmoji: '🧃' },
    { phrase: 'MI GATO SALTA ALTO', phraseEmoji: '🐱' },
  ],
  dx3: [
    {},
    { phonemes: ['sss', 'ooo', 'lll'], phrase: 'SOL', phraseEmoji: '☀️' },
    { phonemes: ['lll', 'u', 'nnn', 'a'], phrase: 'LUNA', phraseEmoji: '🌙' },
  ],
  dx4: [
    {},
    { phrase: 'FASLUMO', phraseEmoji: '🌀' },
    { phrase: 'TINELO', phraseEmoji: '🎈' },
    { phrase: 'BURDINA', phraseEmoji: '🎪' },
  ],
  dx5: [
    {},
    { rotationTargets: { target: 'd', grid: ['d', 'b', 'q', 'd', 'p', 'b', 'd', 'q', 'b', 'p', 'd', 'b'] } },
    { rotationTargets: { target: 'p', grid: ['p', 'q', 'b', 'p', 'd', 'q', 'p', 'b', 'q', 'd', 'p', 'q'] } },
    { rotationTargets: { target: 'q', grid: ['q', 'p', 'd', 'q', 'b', 'p', 'q', 'd', 'p', 'b', 'q', 'd'] } },
  ],
  dx6: [
    {},
    {
      tiles: [
        { cap: 'luna', emoji: '🌙' }, { cap: 'perro', emoji: '🐶' }, { cap: 'casa', emoji: '🏠' }, { cap: 'pez', emoji: '🐟' },
        { cap: 'casa', emoji: '🏠' }, { cap: 'pez', emoji: '🐟' }, { cap: 'luna', emoji: '🌙' }, { cap: 'perro', emoji: '🐶' },
        { cap: 'perro', emoji: '🐶' }, { cap: 'luna', emoji: '🌙' }, { cap: 'pez', emoji: '🐟' }, { cap: 'casa', emoji: '🏠' },
      ],
    },
    {
      // RAN de colores: mismo paradigma con la serie cromática básica.
      tiles: [
        { cap: 'rojo', emoji: '🟥' }, { cap: 'azul', emoji: '🟦' }, { cap: 'verde', emoji: '🟩' }, { cap: 'amarillo', emoji: '🟨' },
        { cap: 'verde', emoji: '🟩' }, { cap: 'amarillo', emoji: '🟨' }, { cap: 'rojo', emoji: '🟥' }, { cap: 'azul', emoji: '🟦' },
        { cap: 'azul', emoji: '🟦' }, { cap: 'verde', emoji: '🟩' }, { cap: 'amarillo', emoji: '🟨' }, { cap: 'rojo', emoji: '🟥' },
      ],
    },
  ],
  tea7: [
    {},
    {
      tomSteps: [
        { emoji: '⚽', text: 'Leo quería jugar con su pelota y la buscaba por el patio.', audioDesc: 'Escena uno: Leo busca su pelota porque quiere jugar un partido.' },
        { emoji: '😄', text: 'La encontró junto al árbol y empezó a jugar.', audioDesc: 'Escena dos: Leo ve la pelota junto al árbol y sonríe mucho.' },
      ],
      choicePrompt: '¿Cómo se siente Leo ahora?',
      options: [{ cap: 'contento', emoji: '😄' }, { cap: 'triste', emoji: '😢' }, { cap: 'asustado', emoji: '😨' }],
      optionAnswer: 0,
    },
    {
      tomSteps: [
        { emoji: '🌳', text: 'Ana quería salir a correr al parque.', audioDesc: 'Escena uno: Ana tiene puestas las zapatillas porque quiere ir al parque.' },
        { emoji: '🌧️', text: 'De pronto empezó a llover muy fuerte.', audioDesc: 'Escena dos: caen muchas gotas en la ventana y deben quedarse en casa.' },
      ],
      choicePrompt: '¿Cómo se siente Ana al no poder salir?',
      options: [{ cap: 'desilusionada', emoji: '😔' }, { cap: 'emocionada', emoji: '😄' }, { cap: 'dormida', emoji: '😴' }],
      optionAnswer: 0,
    },
  ],
  tea8: [
    {},
    {
      tomSteps: [
        { emoji: '🎒', text: 'Marcos guarda su libro dentro de la mochila.', audioDesc: 'Escena uno: Marcos deja su libro en la mochila y sale al patio.' },
        { emoji: '🗄️', text: 'Sofía mueve el libro al cajón sin que Marcos lo vea.', audioDesc: 'Escena dos: Marcos está fuera. Sofía saca el libro y lo guarda en el cajón.' },
        { emoji: '📚', text: 'Marcos vuelve a clase a leer su libro.', audioDesc: 'Escena tres: Marcos regresa para buscar su libro.' },
      ],
      choicePrompt: '¿Dónde buscará Marcos su libro primero?',
      options: [{ cap: 'en la mochila', emoji: '🎒' }, { cap: 'en el cajón', emoji: '🗄️' }, { cap: 'en la puerta', emoji: '🚪' }],
      optionAnswer: 0,
    },
  ],
  tea9: [
    {},
    {
      tomSteps: [
        { emoji: '🍪', text: 'En la mesa hay una caja cerrada de galletas.', audioDesc: 'Escena uno: una caja metálica cerrada con dibujo de galletas.' },
        { emoji: '🧦', text: 'La abrimos y dentro hay calcetines.', audioDesc: 'Escena dos: al destaparla vemos calcetines doblados en vez de galletas.' },
        { emoji: '👩', text: 'Entra mamá, que todavía no la ha abierto.', audioDesc: 'Escena tres: mamá entra a la cocina y solo ve la tapa de galletas.' },
      ],
      choicePrompt: '¿Qué creerá mamá que hay dentro antes de abrirla?',
      options: [{ cap: 'galletas', emoji: '🍪' }, { cap: 'calcetines', emoji: '🧦' }, { cap: 'lápices', emoji: '🖍️' }],
      optionAnswer: 0,
    },
  ],
  dx7: [
    {},
    {
      syllableChips: ['PE', 'LO', 'TA'],
      choicePrompt: 'Si a PE-LO-TA le quitamos TA, ¿qué queda?',
      options: [{ cap: 'PELO', emoji: '💇' }, { cap: 'LOTA', emoji: '🔤' }, { cap: 'PATO', emoji: '🦆' }],
      optionAnswer: 0,
    },
    {
      syllableChips: ['SOL', '+', 'A'],
      choicePrompt: 'Si a SOL le añadimos A al final, ¿qué palabra sale?',
      options: [{ cap: 'SOLA', emoji: '☀️' }, { cap: 'SALA', emoji: '🛋️' }, { cap: 'SOPA', emoji: '🍲' }],
      optionAnswer: 0,
    },
    {
      syllableChips: ['PA', '⇄', 'TO'],
      choicePrompt: 'Si cambiamos el orden de PA-TO al revés, ¿qué sale?',
      options: [{ cap: 'TOPA', emoji: '🔄' }, { cap: 'PATO', emoji: '🦆' }, { cap: 'POTA', emoji: '🔤' }],
      optionAnswer: 0,
    },
  ],
  dx8: [
    {},
    {
      choicePrompt: 'Plato',
      options: [{ cap: 'PLATO', emoji: '🍽️' }, { cap: 'PRATO', emoji: '🔤' }, { cap: 'PALTO', emoji: '🔤' }],
      optionAnswer: 0,
    },
    {
      choicePrompt: 'Tren',
      options: [{ cap: 'TREN', emoji: '🚂' }, { cap: 'DREN', emoji: '🔤' }, { cap: 'TERN', emoji: '🔤' }],
      optionAnswer: 0,
    },
    {
      choicePrompt: 'Jirafa',
      options: [{ cap: 'JIRAFA', emoji: '🦒' }, { cap: 'GIRAFA', emoji: '🔤' }, { cap: 'LIRAFA', emoji: '🔤' }],
      optionAnswer: 0,
    },
    {
      choicePrompt: 'Zapato',
      options: [{ cap: 'ZAPATO', emoji: '👟' }, { cap: 'CAPATO', emoji: '🔤' }, { cap: 'FAPATO', emoji: '🔤' }],
      optionAnswer: 0,
    },
    {
      choicePrompt: 'Llave',
      options: [{ cap: 'LLAVE', emoji: '🔑' }, { cap: 'YAVE', emoji: '🔤' }, { cap: 'LAFE', emoji: '🔤' }],
      optionAnswer: 0,
    },
    {
      choicePrompt: 'Mano',
      options: [{ cap: 'MANO', emoji: '✋' }, { cap: 'NAMO', emoji: '🔤' }, { cap: 'MAMO', emoji: '🔤' }],
      optionAnswer: 0,
    },
  ],
  dx9: [
    {},
    { phrase: 'TILO', phraseEmoji: '🧩' },
    { phrase: 'BRAPEL', phraseEmoji: '🧩' },
    { phrase: 'TRILFO', phraseEmoji: '🧩' },
    { phrase: 'PLASTEMO', phraseEmoji: '🧩' },
    { phrase: 'DRONCULA', phraseEmoji: '🧩' },
  ],
  at1: [
    {},
    {
      waitSec: 4,
      choicePrompt: 'Toca la luna cuando el semáforo esté en verde.',
      options: [{ cap: 'luna', emoji: '🌙' }, { cap: 'sol', emoji: '☀️' }, { cap: 'nube', emoji: '☁️' }],
      optionAnswer: 0,
    },
    {
      waitSec: 5,
      choicePrompt: 'Espera en silencio y toca el triángulo verde.',
      options: [{ cap: 'triángulo verde', emoji: '▲' }, { cap: 'círculo naranja', emoji: '🟠' }, { cap: 'cuadrado azul', emoji: '🟦' }],
      optionAnswer: 0,
    },
  ],
  at2: [
    {},
    { rotationTargets: { target: 'p', grid: ['p', 'q', 'b', 'd', 'p', 'd', 'q', 'p', 'b', 'q', 'p', 'd'] } },
    { rotationTargets: { target: '▲', grid: ['▲', '▼', '◆', '●', '▲', '●', '▲', '▼', '◆', '●', '▲', '◆'] } },
  ],
  at3: [
    {},
    {
      parts: [
        { role: 'Primero', cap: 'sentarse en la silla', emoji: '🪑' },
        { role: 'Después', cap: 'mirar al frente', emoji: '👀' },
      ],
      sentence: 'Primero siéntate en la silla y después mira al frente.',
    },
    {
      parts: [
        { role: 'Primero', cap: 'coger la mochila', emoji: '🎒' },
        { role: 'Luego', cap: 'guardar el libro', emoji: '📘' },
        { role: 'Después', cap: 'ponerse la chaqueta', emoji: '🧥' },
      ],
      sentence: 'Primero coge la mochila, luego guarda el libro y después ponte la chaqueta.',
    },
  ],
};

export const DEFAULT_SESSION = ['ff1', 'ff2', 'se1', 'pr3', 'ms3'];

// Opciones del mini-juego de emociones (stage 'emotions'). Vive aquí, en el
// módulo puro, para que la pantalla y el corpus compartan la MISMA fuente: al
// tocar una emoción se locuta su etiqueta como pieza atómica (voz neuronal).
export const EMO: { face: string; label: string }[] = [
  { face: '😀', label: 'Alegría' }, { face: '😢', label: 'Tristeza' },
  { face: '😠', label: 'Enfado' }, { face: '🤕', label: 'Dolor' },
];

// Frases FIJAS que la pantalla concatena con un refuerzo aleatorio. Se sacan
// aquí para que el player y el corpus usen el mismo literal: la pantalla las
// locuta como pieza atómica de una secuencia (speakToChildSeq), nunca dentro
// de una cadena compuesta que la voz neuronal no podría resolver.
export const SESSION_DONE_LEAD = '¡Sesión completada!';           // + elogio al cerrar sesión
export const PLURAL_HINT = 'Ahí solo hay uno. Busca donde hay muchos.'; // fallo en el juego de plural
export const TOUCH_IMAGE_HINT = 'Primero toca una imagen.';       // FF-1 sin ficha seleccionada

// Veredictos hablados del juego de micrófono (MicPracticeCard), indexados por
// MatchLevel (0 = otra vez, 1 = casi, 2 = genial). Fuente única: la UI los
// locuta vía micVerdictSayFor y el corpus los hornea desde aquí.
export const MIC_VERDICT_SAY: [string, string, string] = [
  'Vamos a escucharla otra vez.',
  '¡Casi! Vamos a intentarlo otra vez.',
  '¡Muy bien! ¡Lo has dicho genial!',
];

// Etiquetas del juego de plural con concordancia de género («un gato»/«muchos
// gatos», «una flor»/«muchas flores»). Una sola fuente: pantalla y corpus las
// construyen igual, así que el asset neuronal resuelve exacto.
type PluralData = NonNullable<Exercise['plural']>;
export const pluralOneLabel = (p: PluralData): string => `${p.gender === 'f' ? 'una' : 'un'} ${p.cap}`;
export const pluralManyLabel = (p: PluralData): string => `${p.gender === 'f' ? 'muchas' : 'muchos'} ${p.capPlural}`;

// ----------------------------------------------------------------------------
// Selección por VARIEDAD (locale) — Audición y Lenguaje
// ----------------------------------------------------------------------------
// El player consume el banco de la variedad activa a través de estos selectores
// (patrón de valeriaPairBanks / valeriaSemanticBanks). En es-DO (Quisqueya
// Habla · QH-2.3) se aplican los overrides dominicanos: léxico local (carro,
// guineo…), consignas adaptadas y el plural evaluado por determinante. El resto
// de variedades usa el banco base sin cambios.
import { EXERCISE_ESDO, VARIANTS_ESDO } from './valeriaExerciseEsDO';
import {
  EXERCISE_EN, VARIANTS_EN, EMO_EN, SESSION_DONE_LEAD_EN,
  PLURAL_HINT_EN, EMOTION_PROMPT_EN, TOUCH_IMAGE_HINT_EN,
} from './valeriaExerciseEn';
import { MIC_VERDICT_SAY_EN } from './valeriaContentEn';
import {
  EXERCISE_EU, VARIANTS_EU, EMO_EU, MIC_VERDICT_SAY_EU,
  SESSION_DONE_LEAD_EU, PLURAL_HINT_EU, EMOTION_PROMPT_EU, TOUCH_IMAGE_HINT_EU,
} from './valeriaExerciseEu';
import {
  EXERCISE_GL, VARIANTS_GL, EMO_GL, MIC_VERDICT_SAY_GL,
  SESSION_DONE_LEAD_GL, PLURAL_HINT_GL, EMOTION_PROMPT_GL, TOUCH_IMAGE_HINT_GL,
} from './valeriaExerciseGl';
import {
  EXERCISE_CA, VARIANTS_CA, EMO_CA, MIC_VERDICT_SAY_CA,
  SESSION_DONE_LEAD_CA, PLURAL_HINT_CA, EMOTION_PROMPT_CA, TOUCH_IMAGE_HINT_CA,
} from './valeriaExerciseCa';

// `loc` se tipa como string a propósito: así este banco NO importa valeriaLocale
// (que arrastra AsyncStorage) y sigue siendo PURO para el corpus de voz, que lo
// compila y ejecuta en Node sin react-native. Distingue es-DO (overrides
// dialectales), eu (contenido vasco reautorizado) y gl (contenido galego
// reautorizado: antes el galego caía al castellano en TODA esta pantalla).
export function dbForLocale(loc: string): Record<string, Exercise> {
  const ov = loc === 'es-DO' ? EXERCISE_ESDO : loc === 'eu' ? EXERCISE_EU : loc === 'gl' ? EXERCISE_GL
    : loc === 'en-US' ? EXERCISE_EN : loc === 'ca' ? EXERCISE_CA : null;
  if (!ov) return DB;
  const out: Record<string, Exercise> = {};
  for (const [id, ex] of Object.entries(DB)) out[id] = { ...ex, ...(ov[id] ?? {}) };
  return out;
}

// ---- Campos que lee SOLO el adulto: siguen el idioma de la INTERFAZ --------
//
// Un ejercicio mezcla dos audiencias. Lo que se le dice o se le pide al NIÑO
// va en la variedad de terapia (`read` y `move` los LOCUTA la app; las fichas,
// la frase y los fonemas los evalúa el micrófono). Lo que solo lee el ADULTO
// —el criterio EPT-3 con el que puntúa, el nombre del ejercicio, el material
// que tiene que preparar— es interfaz, y va en su idioma.
//
// Sin esto los dos ejes se contradecían dentro de la misma pantalla: la lista
// de bloques ya resolvía por idioma de interfaz (getExercisesForBlock) y el
// player seguía resolviendo todo por variedad, así que con la UI en inglés se
// entraba desde "Vowel articulation" a un ejercicio titulado "Articulación de
// vocales" y se puntuaba con una escala EPT-3 en castellano. Lo cazó Frank.
//
// La lista es CERRADA y ninguno de sus campos entra en `linesForExercise`: si
// alguno lo hiciera, se pediría al TTS inglés que leyera castellano, que es
// justo lo que evita EN_THERAPY_CONTENT_READY. El gate check-adult-fields.js
// comprueba las dos cosas.
export const ADULT_ONLY_FIELDS = [
  'name', 'category', 'age', 'stageLabel', 'ept',
  'materials', 'instrHint', 'micPrompt', 'choiceLabel', 'proposals', 'adultMediation',
] as const;

// `levels` va aparte: dentro del mismo objeto conviven `read` (locutado, se
// queda en la variedad) y `label`/`instrHint` (los lee el adulto).
const mergeLevels = (base: Exercise['levels'], ui: Exercise['levels']): Exercise['levels'] => {
  if (!base || !ui) return base;
  return base.map((lv, i) => (ui[i] ? { ...lv, label: ui[i].label, instrHint: ui[i].instrHint } : lv));
};

// Banco de la variedad `loc` con los campos de adulto en el idioma `uiLang`.
// Solo interviene cuando los dos ejes discrepan; con gl, eu o es-DO no toca
// nada, porque su adulto lee la interfaz en castellano y el contenido en su
// lengua, que es lo que ya hacía.
export function dbFor(loc: string, uiLang: string): Record<string, Exercise> {
  const db = dbForLocale(loc);
  // Los tres idiomas de interfaz por su nombre, no `=== 'en' ? 'en' : 'es'`:
  // ese ternario mandaba el catalán al índice CASTELLANO y la ficha del
  // ejercicio salía «Articulación de vocales» bajo una cabecera catalana.
  const ui: UiLang = uiLang === 'en' ? 'en' : uiLang === 'ca' ? 'ca' : 'es';
  // Nombre, categoría y edad SIEMPRE desde valeriaExerciseMeta en el idioma de
  // la interfaz, coincidan o no los dos ejes: el banco base los hornea con
  // `meta()` desde el índice castellano y el overlay inglés no los repite, así
  // que con `en-US` la ficha del ejercicio seguía enseñando «3-4 años» bajo una
  // cabecera inglesa. Lo encontró el recorrido de la app, no el typecheck.
  const idx = metaIndexFor(ui);
  // El resto de campos de adulto solo hay que moverlos cuando los dos ejes
  // discrepan; si coinciden, el banco de la variedad ya está en su idioma.
  // Campos de adulto: solo hay que moverlos cuando los dos ejes discrepan.
  // `ca` con variedad `ca` no discrepa —el banco catalán ya está en catalán—,
  // y con cualquier otra variedad el adulto catalán lee los campos del banco
  // catalán, igual que el inglés lee los del inglés.
  const adult = ui === 'en' && loc !== 'en-US' ? EXERCISE_EN
    : ui === 'ca' && loc !== 'ca' ? EXERCISE_CA
      : ui === 'es' && (loc === 'en-US' || loc === 'ca') ? DB
        : null;

  const out: Record<string, Exercise> = {};
  for (const [id, ex] of Object.entries(db)) {
    const patch: Partial<Exercise> = {};
    const src = adult?.[id];
    if (src) {
      for (const f of ADULT_ONLY_FIELDS) {
        if (src[f] !== undefined) (patch as Record<string, unknown>)[f] = src[f];
      }
    }
    const m = idx[id];
    if (m) Object.assign(patch, { name: m.name, category: m.category, age: m.age });
    out[id] = src
      ? { ...ex, ...patch, levels: mergeLevels(ex.levels, src.levels) }
      : { ...ex, ...patch };
  }
  return out;
}

// Igual para las rondas de contenido: una variante puede traer su propio
// `stageLabel` o su propio `ept`, y tienen que seguir la misma regla.
export function variantsFor(loc: string, uiLang: string): Record<string, Partial<Exercise>[]> {
  const vars = variantsForLocale(loc);
  const adult = uiLang === 'en' && loc !== 'en-US' ? VARIANTS_EN
    : uiLang === 'ca' && loc !== 'ca' ? VARIANTS_CA
      : uiLang === 'es' && (loc === 'en-US' || loc === 'ca') ? VARIANTS
        : null;
  if (!adult) return vars;
  const out: Record<string, Partial<Exercise>[]> = {};
  for (const [id, rounds] of Object.entries(vars)) {
    const src = adult[id];
    out[id] = rounds.map((r, i) => {
      const from = src?.[i];
      if (!from) return r;
      const patch: Partial<Exercise> = {};
      for (const f of ADULT_ONLY_FIELDS) {
        if (r[f] !== undefined && from[f] !== undefined) (patch as Record<string, unknown>)[f] = from[f];
      }
      return { ...r, ...patch };
    });
  }
  return out;
}

export function variantsForLocale(loc: string): Record<string, Partial<Exercise>[]> {
  if (loc === 'es-DO') return { ...VARIANTS, ...VARIANTS_ESDO };
  if (loc === 'eu') return { ...VARIANTS, ...VARIANTS_EU };
  if (loc === 'gl') return { ...VARIANTS, ...VARIANTS_GL };
  if (loc === 'en-US') return { ...VARIANTS, ...VARIANTS_EN };
  if (loc === 'ca') return { ...VARIANTS, ...VARIANTS_CA };
  return VARIANTS;
}

// ---- Constantes de pantalla localizadas por variedad (Audición/Lenguaje) ----
// El player las consume por variedad activa (patrón dbForLocale). En eu cambian
// las emociones, el cierre de sesión, la pista de plural y el prompt de emoción.
export const emoForLocale = (loc: string): { face: string; label: string }[] =>
  loc === 'eu' ? EMO_EU : loc === 'gl' ? EMO_GL : loc === 'en-US' ? EMO_EN
    : loc === 'ca' ? EMO_CA : EMO;
export const sessionDoneLeadFor = (loc: string): string =>
  loc === 'eu' ? SESSION_DONE_LEAD_EU : loc === 'gl' ? SESSION_DONE_LEAD_GL
    : loc === 'en-US' ? SESSION_DONE_LEAD_EN : loc === 'ca' ? SESSION_DONE_LEAD_CA
      : SESSION_DONE_LEAD;
export const pluralHintFor = (loc: string): string =>
  loc === 'eu' ? PLURAL_HINT_EU : loc === 'gl' ? PLURAL_HINT_GL
    : loc === 'en-US' ? PLURAL_HINT_EN : loc === 'ca' ? PLURAL_HINT_CA : PLURAL_HINT;
// Aviso de "toca una imagen" (FF-1 sin ficha elegida): en euskera resuelve el
// asset neuronal HiTZ y en galego el de Celtia; en el resto, el castellano
// (Sharvard / voz del sistema).
export const touchImageHintFor = (loc: string): string =>
  loc === 'eu' ? TOUCH_IMAGE_HINT_EU : loc === 'gl' ? TOUCH_IMAGE_HINT_GL
    : loc === 'en-US' ? TOUCH_IMAGE_HINT_EN : loc === 'ca' ? TOUCH_IMAGE_HINT_CA
      : TOUCH_IMAGE_HINT;
// Veredicto hablado del micro por variedad: en euskera locuta el veredicto
// vasco (asset HiTZ) y en galego el galego (asset Celtia); el resto usa el
// castellano, que en las sesiones es resuelve el asset de Sharvard.
export const micVerdictSayFor = (loc: string, lvl: 0 | 1 | 2): string =>
  loc === 'eu' ? MIC_VERDICT_SAY_EU[lvl] : loc === 'gl' ? MIC_VERDICT_SAY_GL[lvl]
    : loc === 'en-US' ? MIC_VERDICT_SAY_EN[lvl] : loc === 'ca' ? MIC_VERDICT_SAY_CA[lvl]
      : MIC_VERDICT_SAY[lvl];
// Pregunta corta de la emoción (título/zoom) y prompt hablado (con opciones).
export const emotionQuestionFor = (loc: string): string =>
  loc === 'eu' ? EMOTION_PROMPT_EU : loc === 'gl' ? EMOTION_PROMPT_GL
    : loc === 'en-US' ? EMOTION_PROMPT_EN : loc === 'ca' ? EMOTION_PROMPT_CA
      : '¿Cómo se siente?';
export const emotionPromptFor = (loc: string, emo: { label: string }[]): string => {
  const opciones = emo.map((e) => e.label).join(', ');
  if (loc === 'eu') return `${EMOTION_PROMPT_EU} ${opciones}?`;
  if (loc === 'gl') return `${EMOTION_PROMPT_GL} ${opciones}?`;
  if (loc === 'en-US') return `${EMOTION_PROMPT_EN} ${opciones}?`;
  if (loc === 'ca') return `${EMOTION_PROMPT_CA} ${opciones}?`;
  return `¿Cómo se siente? ¿${opciones}?`;
};

// Etiquetas de plural por variedad: eu pospone "bat"/"asko" sin género; gl usa
// determinante con género propio («un gato»/«moitos gatos», «unha flor»/«moitas
// flores»), así que no puede reutilizar el constructor castellano.
export const pluralOneLabelFor = (loc: string, p: NonNullable<Exercise['plural']>): string => {
  // El inglés no tiene género gramatical: el determinante es invariable y el
  // número lo marca la -s. Por eso `gender` se ignora aquí, aunque el tipo lo
  // exija para los bancos iberorrománicos.
  if (loc === 'en-US') return `one ${p.cap}`;
  if (loc === 'eu') return `${p.cap} bat`;
  if (loc === 'gl') return `${p.gender === 'f' ? 'unha' : 'un'} ${p.cap}`;
  if (loc === 'ca') return `${p.gender === 'f' ? 'una' : 'un'} ${p.cap}`;
  return pluralOneLabel(p);
};
export const pluralManyLabelFor = (loc: string, p: NonNullable<Exercise['plural']>): string => {
  if (loc === 'en-US') return `many ${p.capPlural}`;
  if (loc === 'eu') return `${p.cap} asko`;
  if (loc === 'gl') return `${p.gender === 'f' ? 'moitas' : 'moitos'} ${p.capPlural}`;
  if (loc === 'ca') return `${p.gender === 'f' ? 'moltes' : 'molts'} ${p.capPlural}`;
  return pluralManyLabel(p);
};

// ----------------------------------------------------------------------------
// Enumeración de voz (contrato con el corpus neuronal)
// ----------------------------------------------------------------------------
// Espejo EXACTO de lo que locuta ValeriaExercisePlayerScreen (+ los apoyos de
// voz de ValeriaVoiceUI que estas pantallas montan). Cada línea es un par
// (estilo, texto) que el corpus hornea como asset neuronal es (Sharvard). Si un
// literal cambia en el player, cambia aquí y su asset deja de resolver: cae a la
// voz del sistema (degrada, nunca rompe). Solo se enumera lo DETERMINISTA: las
// concatenaciones con frases de refuerzo aleatorias («niña. ¡Muy bien!») no se
// pueden pre-hornear y siguen usando la voz del sistema, igual que hasta ahora.
export interface VoiceLine { style: 'tutor' | 'child' | 'slow'; text: string; }

// Frases FIJAS de los apoyos de voz compartidos (ValeriaVoiceUI) que montan las
// pantallas de Audición y Lenguaje: veredictos de MicPracticeCard y el aviso de
// "toca una imagen" del player.
const EXERCISE_FIXED_LINES: VoiceLine[] = [
  // Veredictos del micro (MicPracticeCard los locuta vía micVerdictSayFor).
  ...MIC_VERDICT_SAY.map((t): VoiceLine => ({ style: 'child', text: t })),
  { style: 'child', text: TOUCH_IMAGE_HINT }, // matchVowel sin selección (FF-1)
  // Piezas atómicas de las secuencias con refuerzo (speakToChildSeq): la
  // etiqueta de cada emoción, el arranque de "sesión completada" y la pista
  // del juego de plural. El refuerzo aleatorio ya está en los bancos.
  ...EMO.map((e): VoiceLine => ({ style: 'child', text: e.label })),
  { style: 'child', text: SESSION_DONE_LEAD },
  { style: 'child', text: PLURAL_HINT },
  // Prompt de emociones con opciones (SpeakButton «Oír las opciones» de PR-3):
  // MISMO literal que construye emotionPromptFor en el player, para que
  // resuelva asset neuronal en vez de caer siempre a la voz del sistema.
  { style: 'tutor', text: emotionPromptFor('es', EMO) },
];

// Constructores de etiqueta de plural inyectables (es antepone artículo con
// género; eu pospone "bat"/"asko" sin género). Por defecto, los del castellano.
type PluralLabeler = (p: NonNullable<Exercise['plural']>) => string;

// Líneas de voz de un ejercicio ya "resuelto" (base + variante de ronda fusionada).
const linesForExercise = (ex: Exercise, pluralOne: PluralLabeler, pluralMany: PluralLabeler): VoiceLine[] => {
  const out: VoiceLine[] = [];
  // Consigna: los ejercicios con niveles (Lenguaje, ACOPROS) leen cada nivel;
  // el resto lee la consigna base. Voz por defecto de SpeakButton = 'tutor'.
  if (ex.levels?.length) for (const lv of ex.levels) out.push({ style: 'tutor', text: lv.read });
  else out.push({ style: 'tutor', text: ex.read });
  // Versión en movimiento (SpeakButton voice="child").
  out.push({ style: 'child', text: ex.move });
  // Modelo lento de la palabra/frase (SpeakButton voice="slow" → se minuscula).
  if (ex.phrase) out.push({ style: 'slow', text: ex.phrase.toLowerCase() });
  // Juego de vocales: nombre de cada ficha y el "oír todos" concatenado.
  if (ex.tiles?.length) {
    for (const t of ex.tiles) out.push({ style: 'slow', text: t.cap.toLowerCase() });
    out.push({ style: 'slow', text: ex.tiles.map((t) => t.cap).join(', ').toLowerCase() });
  }
  if (ex.fillCap) out.push({ style: 'slow', text: ex.fillCap.toLowerCase() });
  // Intruso: "oír las palabras" concatenado + cada ficha como eco atómico
  // 'child' (al tocarla se locuta «palabra» y luego el refuerzo, en secuencia).
  if (ex.intruder?.length) {
    out.push({ style: 'slow', text: ex.intruder.map((t) => t.cap).join(', ').toLowerCase() });
    for (const t of ex.intruder) out.push({ style: 'child', text: t.cap });
  }
  // Adivinanza/género: la pregunta se locuta con la voz declarada en el dato.
  if (ex.choicePrompt) {
    out.push(ex.choiceVoice === 'slow'
      ? { style: 'slow', text: ex.choicePrompt.toLowerCase() }
      : { style: 'tutor', text: ex.choicePrompt });
  }
  // Cada opción como eco atómico 'child' («opción» + refuerzo en secuencia).
  if (ex.options?.length) for (const o of ex.options) out.push({ style: 'child', text: o.cap });
  // Orden S-V-O: la frase (SpeakButton voice="child") y el modelo de cada ficha.
  if (ex.sentence) out.push({ style: 'child', text: ex.sentence });
  if (ex.parts?.length) for (const p of ex.parts) out.push({ style: 'slow', text: p.cap.toLowerCase() });
  // Composición libre: cada ficha es una pieza atómica que se locuta al
  // colocarla y al repasar la frase. Se enumera SOLO la pieza, nunca la frase
  // completa: las combinaciones son el producto de las tres columnas (27 con
  // 3×3×3) y hornearlas todas metería en el APK audio que casi nadie oirá,
  // teniendo el encadenado de piezas el mismo resultado.
  if (ex.composeSlots?.length) {
    for (const sl of ex.composeSlots) for (const o of sl.options) out.push({ style: 'slow', text: o.cap.toLowerCase() });
  }
  // Plural: el modelo de MicPracticeCard es la forma en plural, y los ecos
  // atómicos 'child' de cada tarjeta («un X» / «muchos Y») + refuerzo/pista.
  if (ex.plural) {
    out.push({ style: 'slow', text: ex.plural.capPlural.toLowerCase() });
    out.push({ style: 'child', text: pluralOne(ex.plural) });
    out.push({ style: 'child', text: pluralMany(ex.plural) });
  }
  // Escenas con ejemplo hablado (PR-2, voz child).
  if (ex.scenes?.length) for (const sc of ex.scenes) out.push({ style: 'child', text: sc.say });
  // Práctica de micro dirigida (PR-4): el objetivo se oye como modelo lento.
  if (ex.micTarget) out.push({ style: 'slow', text: ex.micTarget.toLowerCase() });
  // Síntesis fonémica (DX-3): cada fonema se emite como pieza atómica lenta,
  // con la latencia entre ellos gestionada por el player (nunca concatenados).
  if (ex.phonemes?.length) for (const ph of ex.phonemes) out.push({ style: 'slow', text: ph.toLowerCase() });
  return out;
};

// Enumeración parametrizada: la comparte la base es y cada variedad localizada
// (eu). Recibe su DB/variantes ya resueltas, sus líneas fijas y sus
// constructores de etiqueta de plural, para hornear la voz de cada variedad.
export interface ExerciseSpeechConfig {
  db: Record<string, Exercise>;
  variants: Record<string, Partial<Exercise>[]>;
  fixed: VoiceLine[];
  pluralOne: PluralLabeler;
  pluralMany: PluralLabeler;
}

export function enumerateExerciseSpeechFor(cfg: ExerciseSpeechConfig): VoiceLine[] {
  const out: VoiceLine[] = [...cfg.fixed];
  for (const [id, ex] of Object.entries(cfg.db)) {
    // Ronda 1 = datos base ({}); las variantes sobreescriben campos. Se enumeran
    // todas: los ids duplicados los colapsa el corpus (Map por id).
    const rounds = cfg.variants[id] ?? [{}];
    for (const v of rounds) out.push(...linesForExercise({ ...ex, ...v }, cfg.pluralOne, cfg.pluralMany));
  }
  return out;
}

export function enumerateExerciseSpeech(): VoiceLine[] {
  return enumerateExerciseSpeechFor({
    db: DB, variants: VARIANTS, fixed: EXERCISE_FIXED_LINES,
    pluralOne: pluralOneLabel, pluralMany: pluralManyLabel,
  });
}
