// ============================================================================
// Aventuras con Lúa · Lúa y las Palabras — Catálogo de Canciones Tradicionales
// 10 canciones tradicionales: la app enseña la letra (sin recitarla con TTS),
// ofrece acompañamiento musical offline (melodía instrumental local), e incluye
// 3 ejercicios por canción (1 tarea interactiva + 2 ejercicios con distractores
// plausibles que NO aparecen en la letra, evitando el descarte inmediato).
// ============================================================================
import type { AgeBand } from './LuaAssessmentCatalog';
import type { PictoKey } from '../../ValeriaPixelArt';

export type SongTheme =
  | 'rutina_manana'
  | 'conteo'
  | 'colores'
  | 'vocales_motor'
  | 'onomatopeyas'
  | 'higiene_secuencia'
  | 'esquema_corporal'
  | 'frutas_alimentacion'
  | 'cortesia_social'
  | 'orden_transicion';

export interface LuaSongRhythm {
  bpm: number;
  beatsPerLine: number;
  accentEvery: number;
}

export interface LuaSongExercise {
  id: string;
  kind: 'comprehension' | 'vocab';
  prompt: string;
  options: Array<{
    id: string;
    text: string;
    isCorrect: boolean;
    pic?: PictoKey;
  }>;
  hint: string;
}

export interface LuaSong {
  id: string;
  number: number; // 1 a 10
  ageBands: AgeBand[];
  title: string;
  subtitle: string;
  theme: SongTheme;
  consigna: string;
  lyrics: string[];
  /** Pauta del recitado rítmico de antes del 11/2026. Ya no se usa. */
  rhythm?: LuaSongRhythm;
  /** Ilustraciones destacadas para la vista de la canción (ej. naranja y limón). */
  visualPics?: PictoKey[];
  /** Pictogramas opcionales por elemento de la tarea interactiva. */
  elementPics?: Record<string, PictoKey>;
  interactiveTask: {
    title: string;
    description: string;
    actionType:
      | 'drawing'
      | 'counter'
      | 'color_picker'
      | 'vowel_motion'
      | 'animal_tap'
      | 'sequence_ordering'
      | 'body_touch'
      | 'social_practice'
      | 'item_matching';
    elements?: string[];
  };
  /** Dos ejercicios adicionales (comprensión + vocabulario/discriminación)
   *  con distractores fuera de la letra, sumando 3 ejercicios por canción. */
  exercises: LuaSongExercise[];
}

export const LUA_SONGS_CATALOG: LuaSong[] = [
  {
    id: 'lua_song_01',
    number: 1,
    ageBands: ['0-2', '2-3', '3-4'],
    title: 'Sol, solecito',
    subtitle: 'Canción tradicional · rutina de la mañana',
    theme: 'rutina_manana',
    visualPics: ['sol'],
    consigna: 'Cántala tú al empezar el día, despacio. Al decir «sol», señalad juntos la ventana.',
    lyrics: [
      'Sol, solecito,',
      'caliéntame un poquito,',
      'por hoy, por mañana,',
      'por toda la semana.',
    ],
    interactiveTask: {
      title: 'Dibuja el sol sonriente',
      description: 'Dibuja en la pantalla al sol brillando y tu cara sonriendo al despertar.',
      actionType: 'drawing',
    },
    exercises: [
      {
        id: 'song_01_ex1',
        kind: 'comprehension',
        prompt: '¿Qué le pedimos al solecito en la canción?',
        options: [
          { id: 's1_e1_a', text: 'Que nos caliente un poquito', isCorrect: true, pic: 'sol' },
          { id: 's1_e1_b', text: 'Que nos traiga nieve', isCorrect: false, pic: 'nube' },
          { id: 's1_e1_c', text: 'Que nos cante de noche', isCorrect: false, pic: 'luna' },
        ],
        hint: 'En la canción decimos: caliéntame un poquito.',
      },
      {
        id: 'song_01_ex2',
        kind: 'vocab',
        prompt: '¿Cuándo queremos calor del sol?',
        options: [
          { id: 's1_e2_a', text: 'Por toda la semana', isCorrect: true },
          { id: 's1_e2_b', text: 'Solo en vacaciones', isCorrect: false },
          { id: 's1_e2_c', text: 'Solo dentro del armario', isCorrect: false },
        ],
        hint: 'Escucha el final: por hoy, por mañana, por toda la semana.',
      },
    ],
  },
  {
    id: 'lua_song_02',
    number: 2,
    ageBands: ['2-3', '3-4', '4-5'],
    title: 'Un elefante se balanceaba',
    subtitle: 'Canción tradicional · contar del 1 al 10',
    theme: 'conteo',
    visualPics: ['elefante'],
    consigna: 'Cántala tú y sumad un elefante en cada vuelta, hasta diez. Toca el número cada vez que llega otro.',
    lyrics: [
      'Un elefante se balanceaba',
      'sobre la tela de una araña.',
      'Como veía que resistía,',
      'fue a llamar a otro elefante.',
      'Dos elefantes se balanceaban',
      'sobre la tela de una araña.',
      'Como veían que resistía,',
      'fueron a llamar a otro elefante.',
    ],
    interactiveTask: {
      title: 'Cuenta los elefantes',
      description: 'Toca un número cada vez que llega otro elefante, del 1 al 10.',
      actionType: 'counter',
      elements: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    },
    exercises: [
      {
        id: 'song_02_ex1',
        kind: 'comprehension',
        prompt: '¿Dónde se balanceaba el elefante?',
        options: [
          { id: 's2_e1_a', text: 'Sobre la tela de una araña', isCorrect: true },
          { id: 's2_e1_b', text: 'Sobre un tobogán del parque', isCorrect: false, pic: 'tobogan' },
          { id: 's2_e1_c', text: 'Dentro de un barco azul', isCorrect: false, pic: 'barco' },
        ],
        hint: 'Mira la segunda línea de la canción.',
      },
      {
        id: 'song_02_ex2',
        kind: 'vocab',
        prompt: '¿A quién fueron a llamar cuando vieron que resistía?',
        options: [
          { id: 's2_e2_a', text: 'A otro elefante', isCorrect: true, pic: 'elefante' },
          { id: 's2_e2_b', text: 'A una jirafa alta', isCorrect: false, pic: 'jirafa' },
          { id: 's2_e2_c', text: 'A un pato amarillo', isCorrect: false, pic: 'pato' },
        ],
        hint: 'Cada vez se suma un elefante más.',
      },
    ],
  },
  {
    id: 'lua_song_03',
    number: 3,
    ageBands: ['2-3', '3-4', '4-5'],
    title: 'De colores',
    subtitle: 'Canción tradicional · los colores',
    theme: 'colores',
    consigna: 'Cántala tú y señalad cada color en la pantalla y en lo que tengáis alrededor.',
    lyrics: [
      'De colores,',
      'de colores se visten los campos en la primavera.',
      'De colores,',
      'de colores son los pajaritos que vienen de fuera.',
      'De colores,',
      'de colores es el arco iris que vemos lucir.',
      'Y por eso los grandes amores',
      'de muchos colores me gustan a mí.',
    ],
    interactiveTask: {
      title: 'Toca los colores',
      description: 'Toca cada color: rojo, naranja, amarillo, verde, azul y morado.',
      actionType: 'color_picker',
      elements: ['Rojo', 'Naranja', 'Amarillo', 'Verde', 'Azul', 'Morado'],
    },
    exercises: [
      {
        id: 'song_03_ex1',
        kind: 'comprehension',
        prompt: '¿Qué vemos lucir de colores en la canción?',
        options: [
          { id: 's3_e1_a', text: 'El arco iris', isCorrect: true },
          { id: 's3_e1_b', text: 'Un tren de madera', isCorrect: false, pic: 'tren' },
          { id: 's3_e1_c', text: 'Un zapato rojo', isCorrect: false, pic: 'zapato' },
        ],
        hint: 'Aparece en el cielo cuando brilla el sol después de llover.',
      },
      {
        id: 'song_03_ex2',
        kind: 'vocab',
        prompt: '¿En qué estación se visten los campos de colores?',
        options: [
          { id: 's3_e2_a', text: 'En la primavera', isCorrect: true, pic: 'flor' },
          { id: 's3_e2_b', text: 'En pleno invierno', isCorrect: false },
          { id: 's3_e2_c', text: 'Durante la noche', isCorrect: false, pic: 'luna' },
        ],
        hint: 'Es la estación en que nacen las flores.',
      },
    ],
  },
  {
    id: 'lua_song_04',
    number: 4,
    ageBands: ['3-4', '4-5', '5-7'],
    title: 'La mar estaba serena',
    subtitle: 'Canción tradicional · juego de vocales',
    theme: 'vocales_motor',
    visualPics: ['ola'],
    consigna: 'Cántala tú primero normal. Después elegid una vocal y cantadla cambiando todas las vocales por esa.',
    lyrics: [
      'La mar estaba serena,',
      'serena estaba la mar.',
      'Con la a:',
      'La mar astaba sarana,',
      'sarana astaba la mar.',
      'Con la i:',
      'Li mir istibi sirini,',
      'sirini istibi li mir.',
    ],
    interactiveTask: {
      title: 'Elige la vocal',
      description: 'Toca una vocal y cantad la canción entera solo con ella.',
      actionType: 'vowel_motion',
      elements: ['A', 'E', 'I', 'O', 'U'],
    },
    exercises: [
      {
        id: 'song_04_ex1',
        kind: 'comprehension',
        prompt: '¿Cómo estaba la mar al principio de la canción?',
        options: [
          { id: 's4_e1_a', text: 'Serena', isCorrect: true, pic: 'ola' },
          { id: 's4_e1_b', text: 'Dormida en una cama', isCorrect: false, pic: 'cama' },
          { id: 's4_e1_c', text: 'Llena de nieve', isCorrect: false },
        ],
        hint: 'Canta la primera línea: La mar estaba...',
      },
      {
        id: 'song_04_ex2',
        kind: 'vocab',
        prompt: '¿Cómo suena «serena» cuando jugamos con la vocal i?',
        options: [
          { id: 's4_e2_a', text: 'Sirini', isCorrect: true },
          { id: 's4_e2_b', text: 'Sarana', isCorrect: false },
          { id: 's4_e2_c', text: 'Sorono', isCorrect: false },
        ],
        hint: 'Cambiamos todas las vocales por la i.',
      },
    ],
  },
  {
    id: 'lua_song_05',
    number: 5,
    ageBands: ['0-2', '2-3', '3-4'],
    title: 'Los pollitos dicen',
    subtitle: 'Canción tradicional · sonidos de animales',
    theme: 'onomatopeyas',
    visualPics: ['pollito', 'gallina'],
    elementPics: { Pollito: 'pollito', Gallina: 'gallina' },
    consigna: 'Cántala tú y haced juntos el «pío, pío, pío» y el gesto de acurrucarse.',
    lyrics: [
      'Los pollitos dicen',
      'pío, pío, pío,',
      'cuando tienen hambre,',
      'cuando tienen frío.',
      'La gallina busca',
      'el maíz y el trigo,',
      'les da la comida',
      'y les presta abrigo.',
      'Bajo sus dos alas,',
      'acurrucaditos,',
      'hasta el otro día',
      'duermen los pollitos.',
    ],
    interactiveTask: {
      title: 'Toca al animal y haz su sonido',
      description: 'Toca al pollito y a la gallina e imitad cómo hace cada uno.',
      actionType: 'animal_tap',
      elements: ['Pollito', 'Gallina'],
    },
    exercises: [
      {
        id: 'song_05_ex1',
        kind: 'comprehension',
        prompt: '¿Qué busca la gallina para los pollitos?',
        options: [
          { id: 's5_e1_a', text: 'El maíz y el trigo', isCorrect: true },
          { id: 's5_e1_b', text: 'Queso y galletas', isCorrect: false, pic: 'queso' },
          { id: 's5_e1_c', text: 'Pelotas de colores', isCorrect: false, pic: 'pelota' },
        ],
        hint: 'La gallina busca comida para ellos.',
      },
      {
        id: 'song_05_ex2',
        kind: 'vocab',
        prompt: '¿Dónde duermen los pollitos hasta el otro día?',
        options: [
          { id: 's5_e2_a', text: 'Bajo sus dos alas', isCorrect: true, pic: 'gallina' },
          { id: 's5_e2_b', text: 'Dentro de una cesta', isCorrect: false, pic: 'cesta' },
          { id: 's5_e2_c', text: 'Encima de la silla', isCorrect: false, pic: 'silla' },
        ],
        hint: 'Duermen acurrucaditos con su mamá gallina.',
      },
    ],
  },
  {
    id: 'lua_song_06',
    number: 6,
    ageBands: ['2-3', '3-4', '4-5'],
    title: 'Pimpón',
    subtitle: 'Canción tradicional · lavarse',
    theme: 'higiene_secuencia',
    visualPics: ['jabon', 'mano-limpia'],
    elementPics: {
      'Moja tus manos': 'manos-mojadas',
      'Frota con jabón': 'jabon',
      Enjuaga: 'gota',
      Sécalas: 'toalla',
    },
    consigna: 'Cántala tú mientras hacéis como Pimpón: lavarse la cara y las manos con agua y jabón.',
    lyrics: [
      'Pimpón es un muñeco',
      'muy guapo y de cartón,',
      'se lava la carita',
      'con agua y con jabón.',
      'Pimpón, dame la mano',
      'con un fuerte apretón,',
      'que quiero ser tu amigo,',
      'Pimpón, Pimpón, Pimpón.',
    ],
    interactiveTask: {
      title: 'Ordena los 4 pasos',
      description: 'Ordena los 4 pasos para lavarse las manos como Pimpón.',
      actionType: 'sequence_ordering',
      elements: ['Moja tus manos', 'Frota con jabón', 'Enjuaga', 'Sécalas'],
    },
    exercises: [
      {
        id: 'song_06_ex1',
        kind: 'comprehension',
        prompt: '¿De qué material es el muñeco Pimpón?',
        options: [
          { id: 's6_e1_a', text: 'De cartón', isCorrect: true },
          { id: 's6_e1_b', text: 'De lana suave', isCorrect: false, pic: 'lana' },
          { id: 's6_e1_c', text: 'De metal brillante', isCorrect: false, pic: 'lata' },
        ],
        hint: 'Escucha el segundo verso: muy guapo y de...',
      },
      {
        id: 'song_06_ex2',
        kind: 'vocab',
        prompt: '¿Qué usa Pimpón para lavarse la carita?',
        options: [
          { id: 's6_e2_a', text: 'Agua y jabón', isCorrect: true, pic: 'jabon' },
          { id: 's6_e2_b', text: 'Cepillo y miel', isCorrect: false, pic: 'miel' },
          { id: 's6_e2_c', text: 'Esponja de papel', isCorrect: false, pic: 'papel' },
        ],
        hint: 'Hace espuma para quedar muy limpio.',
      },
    ],
  },
  {
    id: 'lua_song_07',
    number: 7,
    ageBands: ['2-3', '3-4', '4-5'],
    title: 'Cabeza, hombros, rodillas y pies',
    subtitle: 'Canción tradicional · las partes del cuerpo',
    theme: 'esquema_corporal',
    elementPics: {
      Cabeza: 'cara-feliz',
      Hombros: 'vestir',
      Rodillas: 'rodilla',
      Pies: 'pie',
    },
    consigna: 'Cántala tú y tocad cada parte del cuerpo al nombrarla. Cada vuelta, un poco más rápido.',
    lyrics: [
      'Cabeza, hombros, rodillas, pies,',
      'rodillas, pies.',
      'Cabeza, hombros, rodillas, pies,',
      'rodillas, pies.',
      'Ojos, orejas, boca y nariz.',
      'Cabeza, hombros, rodillas, pies,',
      'rodillas, pies.',
    ],
    interactiveTask: {
      title: 'Señala las partes del cuerpo',
      description: 'Toca cabeza, hombros, rodillas y pies.',
      actionType: 'body_touch',
      elements: ['Cabeza', 'Hombros', 'Rodillas', 'Pies'],
    },
    exercises: [
      {
        id: 'song_07_ex1',
        kind: 'comprehension',
        prompt: '¿Qué parte de la cara aparece en la canción?',
        options: [
          { id: 's7_e1_a', text: 'Ojos, orejas, boca y nariz', isCorrect: true, pic: 'boca' },
          { id: 's7_e1_b', text: 'Codos y dedos', isCorrect: false, pic: 'codo' },
          { id: 's7_e1_c', text: 'Zapatos y gorra', isCorrect: false, pic: 'gorra' },
        ],
        hint: 'Está justo antes del último estribillo.',
      },
      {
        id: 'song_07_ex2',
        kind: 'vocab',
        prompt: '¿Qué parte tocamos justo después de las rodillas?',
        options: [
          { id: 's7_e2_a', text: 'Los pies', isCorrect: true, pic: 'pie' },
          { id: 's7_e2_b', text: 'Las manos', isCorrect: false, pic: 'mano' },
          { id: 's7_e2_c', text: 'El pelo', isCorrect: false, pic: 'pelo' },
        ],
        hint: 'Cabeza, hombros, rodillas y...',
      },
    ],
  },
  {
    id: 'lua_song_08',
    number: 8,
    ageBands: ['2-3', '3-4', '4-5'],
    title: 'Naranja dulce',
    subtitle: 'Canción tradicional · frutas y turnos',
    theme: 'frutas_alimentacion',
    visualPics: ['naranja', 'limon'],
    elementPics: { Naranja: 'naranja', Limón: 'limon' },
    consigna: 'Cántala tú en corro, de la mano. Al terminar, un abrazo.',
    lyrics: [
      'Naranja dulce,',
      'limón partido,',
      'dame un abrazo',
      'que yo te pido.',
    ],
    interactiveTask: {
      title: 'Las frutas de la canción',
      description: 'Toca la naranja y el limón.',
      actionType: 'item_matching',
      elements: ['Naranja', 'Limón'],
    },
    exercises: [
      {
        id: 'song_08_ex1',
        kind: 'comprehension',
        prompt: '¿Qué dos frutas salen en la canción?',
        options: [
          { id: 's8_e1_a', text: 'Naranja y limón', isCorrect: true, pic: 'naranja' },
          { id: 's8_e1_b', text: 'Pera y manzana', isCorrect: false, pic: 'pera' },
          { id: 's8_e1_c', text: 'Fresa y plátano', isCorrect: false, pic: 'fresa' },
        ],
        hint: 'Una es dulce y la otra es amarilla.',
      },
      {
        id: 'song_08_ex2',
        kind: 'vocab',
        prompt: '¿Qué pedimos al final de la canción?',
        options: [
          { id: 's8_e2_a', text: 'Un abrazo', isCorrect: true, pic: 'abrazo' },
          { id: 's8_e2_b', text: 'Un globo rojo', isCorrect: false, pic: 'globo' },
          { id: 's8_e2_c', text: 'Una cuchara limpia', isCorrect: false, pic: 'cuchara' },
        ],
        hint: 'Lo damos con los dos brazos abiertos.',
      },
    ],
  },
  {
    id: 'lua_song_09',
    number: 9,
    ageBands: ['3-4', '4-5', '5-7'],
    title: 'Al corro de la patata',
    subtitle: 'Canción tradicional · jugar juntos',
    theme: 'cortesia_social',
    visualPics: ['naranja', 'limon'],
    consigna: 'Cantadla en corro, de la mano. Se pide jugar con un «por favor» y al terminar se dan las gracias.',
    lyrics: [
      'Al corro de la patata,',
      'comeremos ensalada,',
      'lo que comen los señores,',
      'naranjitas y limones.',
      '¡Achupé, achupé,',
      'sentadita me quedé!',
    ],
    interactiveTask: {
      title: 'Practica con Lúa',
      description: 'Pide jugar con un «Por favor…» y responde con un alegre «¡Muchas gracias!».',
      actionType: 'social_practice',
      elements: ['"Por favor…"', '"¡Muchas gracias!"'],
    },
    exercises: [
      {
        id: 'song_09_ex1',
        kind: 'comprehension',
        prompt: '¿Qué comeremos en el corro según la canción?',
        options: [
          { id: 's9_e1_a', text: 'Ensalada', isCorrect: true, pic: 'plato' },
          { id: 's9_e1_b', text: 'Torta de chocolate', isCorrect: false, pic: 'torta' },
          { id: 's9_e1_c', text: 'Pan con miel', isCorrect: false, pic: 'pan' },
        ],
        hint: 'Rima con patata en la segunda línea.',
      },
      {
        id: 'song_09_ex2',
        kind: 'vocab',
        prompt: '¿Qué frutas comen los señores en la canción?',
        options: [
          { id: 's9_e2_a', text: 'Naranjitas y limones', isCorrect: true, pic: 'limon' },
          { id: 's9_e2_b', text: 'Uvas y cerezas', isCorrect: false, pic: 'uvas' },
          { id: 's9_e2_c', text: 'Sandía y piña', isCorrect: false, pic: 'sandia' },
        ],
        hint: 'Son las mismas frutas cítricas de «Naranja dulce».',
      },
    ],
  },
  {
    id: 'lua_song_10',
    number: 10,
    ageBands: ['2-3', '3-4', '4-5'],
    title: 'Estrellita, ¿dónde estás?',
    subtitle: 'Canción tradicional · calma y cierre',
    theme: 'orden_transicion',
    visualPics: ['estrella', 'luna'],
    consigna: 'Cántala tú bajito para cerrar la sesión, mientras recogéis los juguetes.',
    lyrics: [
      'Estrellita, ¿dónde estás?',
      'Me pregunto qué serás.',
      'En el cielo o en el mar,',
      'un diamante de verdad.',
      'Estrellita, ¿dónde estás?',
      'Me pregunto qué serás.',
    ],
    interactiveTask: {
      title: 'Cada objeto a su lugar',
      description: 'Toca cada objeto para guardarlo en su lugar.',
      actionType: 'item_matching',
      elements: ['Pelota → Caja de juguetes', 'Cuento → Estante de libros'],
    },
    exercises: [
      {
        id: 'song_10_ex1',
        kind: 'comprehension',
        prompt: '¿Con qué comparamos a la estrellita?',
        options: [
          { id: 's10_e1_a', text: 'Con un diamante de verdad', isCorrect: true, pic: 'estrella' },
          { id: 's10_e1_b', text: 'Con una bombilla grande', isCorrect: false, pic: 'bombilla-encendida' },
          { id: 's10_e1_c', text: 'Con una cometa de papel', isCorrect: false, pic: 'cometa' },
        ],
        hint: 'Brilla mucho en el cielo o en el mar.',
      },
      {
        id: 'song_10_ex2',
        kind: 'vocab',
        prompt: '¿Dónde buscamos a la estrellita en la canción?',
        options: [
          { id: 's10_e2_a', text: 'En el cielo o en el mar', isCorrect: true, pic: 'ola' },
          { id: 's10_e2_b', text: 'En la tienda o en el coche', isCorrect: false, pic: 'coche' },
          { id: 's10_e2_c', text: 'Debajo de la mesa', isCorrect: false, pic: 'mesa' },
        ],
        hint: 'Mira la tercera línea de la letra.',
      },
    ],
  },
];

export const getSongById = (id: string): LuaSong | undefined =>
  LUA_SONGS_CATALOG.find((s) => s.id === id);
