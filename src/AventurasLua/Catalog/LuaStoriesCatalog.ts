// ============================================================================
// Aventuras con Lúa · Lúa y las Palabras — Catálogo de Cuentos Interactivos
// 10 cuentos graduados por edad (2-3 hasta 7-10 años) en castellano estándar.
// Las variantes afectivas dominicanas («gatico») viven en esDO/luaStoriesEsDO.ts.
// Cada cuento incluye gradación real de páginas y sintaxis, 3 preguntas de
// comprensión distintas, vocabulario clave y consigna de dibujo libre.
// ============================================================================

import type { AgeBand } from './LuaAssessmentCatalog';
import type { PictoKey } from '../../ValeriaPixelArt';

export interface LuaStoryQuestion {
  id: string;
  question: string;
  options: Array<{
    id: string;
    text: string;
    isCorrect: boolean;
    /**
     * Ficha de la opción. Obligatoria en 0-2 y 2-3: a esa edad no se lee, y
     * las respuestas deben poder resolverse mirando la imagen.
     */
    pic?: PictoKey;
  }>;
  hint: string;
}

export interface LuaVocabularyCard {
  word: string;
  definition: string;
  pic?: PictoKey;
}

export interface LuaStory {
  id: string;
  number: number; // 1 a 10
  title: string;
  ageBand: AgeBand;
  suggestedAgeText: string;
  paragraphs: string[];
  comprehensionQuestions: LuaStoryQuestion[];
  newWords: LuaVocabularyCard[];
  drawingPrompt: string;
}

export const LUA_STORIES_CATALOG: LuaStory[] = [
  {
    id: 'lua_story_01',
    number: 1,
    title: 'Coco busca a mamá',
    ageBand: '2-3',
    suggestedAgeText: '2–3 años',
    paragraphs: [
      'Coco es un pollito amarillo.',
      'Coco camina y dice: ¡pío, pío!',
      'Coco busca a su mamá.',
      '¡Allí está mamá gallina en el nido!',
      'Mamá lo abraza y son felices.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_01_q1',
        question: '¿Qué animal es Coco?',
        options: [
          { id: 'opt_pollito', text: 'Un pollito amarillo', pic: 'pollito', isCorrect: true },
          { id: 'opt_perrito', text: 'Un perro', pic: 'perro', isCorrect: false },
          { id: 'opt_gatico', text: 'Un gato', pic: 'gato', isCorrect: false },
        ],
        hint: 'Coco tiene plumas y es amarillo.',
      },
      {
        id: 'story_01_q2',
        question: '¿Qué sonido hace Coco?',
        options: [
          { id: 'opt_pio', text: '¡Pío, pío!', pic: 'pollito', isCorrect: true },
          { id: 'opt_muu', text: '¡Muu, muu!', pic: 'vaca', isCorrect: false },
          { id: 'opt_guau', text: '¡Guau, guau!', pic: 'perro', isCorrect: false },
        ],
        hint: 'Los pollitos dicen ¡pío, pío!',
      },
      {
        id: 'story_01_q3',
        question: '¿A quién encontró Coco al final?',
        options: [
          { id: 'opt_mama', text: 'A su mamá gallina', pic: 'gallina', isCorrect: true },
          { id: 'opt_vaca', text: 'A una vaca', pic: 'vaca', isCorrect: false },
          { id: 'opt_pato', text: 'A un pato', pic: 'pato', isCorrect: false },
        ],
        hint: 'Encontró a su mamá en el nido.',
      },
    ],
    newWords: [
      { word: 'Pollito', pic: 'pollito', definition: 'La cría de la gallina: pequeño, amarillo y dice ¡pío, pío!' },
      { word: 'Sol', pic: 'sol', definition: 'La estrella brillante que nos da calor y luz en el día.' },
      { word: 'Casa', pic: 'casa', definition: 'Lugar seguro y acogedor donde descansamos en familia.' },
    ],
    drawingPrompt: 'Dibuja a Coco junto a su mamá gallina bajo el sol.',
  },
  {
    id: 'lua_story_02',
    number: 2,
    title: 'El gato y la pelota',
    ageBand: '2-3',
    suggestedAgeText: '2–3 años',
    paragraphs: [
      'Mimi es un gato muy juguetón.',
      'Rueda su pelota azul por el patio.',
      'La pelota llega hasta Toby, el perro.',
      'Toby la trae moviendo la cola.',
      'Ahora el gato y Toby juegan juntos.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_02_q1',
        question: '¿De qué color es la pelota de Mimi?',
        options: [
          { id: 'opt_azul', text: 'Azul', pic: 'color-azul', isCorrect: true },
          { id: 'opt_roja', text: 'Roja', pic: 'color-rojo', isCorrect: false },
          { id: 'opt_amarilla', text: 'Amarilla', pic: 'color-amarillo', isCorrect: false },
        ],
        hint: 'La pelota es del color del cielo.',
      },
      {
        id: 'story_02_q2',
        question: '¿Quién devolvió la pelota?',
        options: [
          { id: 'opt_toby', text: 'Toby, el perro', pic: 'perro', isCorrect: true },
          { id: 'opt_pato', text: 'Un pato', pic: 'pato', isCorrect: false },
          { id: 'opt_rana', text: 'Un sapo', pic: 'sapo', isCorrect: false },
        ],
        hint: 'Es un amigo que mueve la cola.',
      },
      {
        id: 'story_02_q3',
        question: '¿Qué hacen Mimi y Toby juntos?',
        options: [
          { id: 'opt_juegan', text: 'Juegan con la pelota', pic: 'pelota', isCorrect: true },
          { id: 'opt_duermen', text: 'Duermen en la cama', pic: 'dormir', isCorrect: false },
          { id: 'opt_comen', text: 'Comen manzana', pic: 'comer', isCorrect: false },
        ],
        hint: 'Ruedan el juguete redondo en el patio.',
      },
    ],
    newWords: [
      { word: 'Gato', pic: 'gato', definition: 'Animal ágil con bigotes que hace miau.' },
      { word: 'Perro', pic: 'perro', definition: 'Amigo fiel y juguetón que mueve la cola y hace guau.' },
      { word: 'Pelota', pic: 'pelota', definition: 'Juguete redondo que bota y rueda para jugar en equipo.' },
    ],
    drawingPrompt: 'Dibuja a Mimi el gato y a Toby el perro jugando con la pelota azul.',
  },
  {
    id: 'lua_story_03',
    number: 3,
    title: 'Vamos a la granja',
    ageBand: '2-3',
    suggestedAgeText: '2–3 años',
    paragraphs: [
      'Ana visita la granja del abuelo.',
      'La vaca grande dice: ¡muuu, muuu!',
      'La gallina pasea con sus pollitos.',
      'El perro mueve la cola: ¡guau, guau!',
      'Ana saluda feliz con la mano.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_03_q1',
        question: '¿A dónde fue Ana de visita?',
        options: [
          { id: 'opt_granja', text: 'A la granja del abuelo', pic: 'casa', isCorrect: true },
          { id: 'opt_playa', text: 'A la playa', pic: 'playa', isCorrect: false },
          { id: 'opt_escuela', text: 'A la montaña', pic: 'montana', isCorrect: false },
        ],
        hint: 'Allí viven la vaca, la gallina y el perro.',
      },
      {
        id: 'story_03_q2',
        question: '¿Qué sonido hace la vaca?',
        options: [
          { id: 'opt_muuu', text: '¡Muuu, muuu!', pic: 'vaca', isCorrect: true },
          { id: 'opt_miau', text: '¡Miau, miau!', pic: 'gato', isCorrect: false },
          { id: 'opt_kikiriki', text: '¡Pío, pío!', pic: 'pollito', isCorrect: false },
        ],
        hint: 'Juntamos los labios y decimos ¡muuu!',
      },
      {
        id: 'story_03_q3',
        question: '¿Cómo saludó Ana a los animales?',
        options: [
          { id: 'opt_mano', text: 'Saludando con la mano', pic: 'mano', isCorrect: true },
          { id: 'opt_corriendo', text: 'Corriendo muy rápido', pic: 'correr', isCorrect: false },
          { id: 'opt_escondida', text: 'Durmiendo en casa', pic: 'dormir', isCorrect: false },
        ],
        hint: 'Levantó su mano para decir hola.',
      },
    ],
    newWords: [
      { word: 'Vaca', pic: 'vaca', definition: 'Animal que vive en el campo, come hierba fresca y da leche.' },
      { word: 'Gallina', pic: 'gallina', definition: 'Ave que vive en la granja y pasea con sus pollitos.' },
      { word: 'Perro', pic: 'perro', definition: 'Compañero leal que saluda alegremente cuando llegamos.' },
    ],
    drawingPrompt: 'Dibuja la granja con la vaca, la gallina y el perro saludando a Ana.',
  },
  {
    id: 'lua_story_04',
    number: 4,
    title: 'El arbolito que quería flores',
    ageBand: '3-4',
    suggestedAgeText: '3–4 años',
    paragraphs: [
      'En el patio de la escuela crecía un arbolito pequeño.',
      'El arbolito miraba los árboles grandes y quería tener flores.',
      'El sol le daba calor cada mañana y la lluvia mojaba sus raíces.',
      'Día tras día, el arbolito estiró sus ramas verdes hacia el cielo.',
      'Una mañana de primavera, ¡brotaron muchas flores rosadas!',
      'Las mariposas y las abejas vinieron a visitar al arbolito feliz.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_04_q1',
        question: '¿Dónde crecía el arbolito pequeño?',
        options: [
          { id: 'opt_patio', text: 'En el patio de la escuela', isCorrect: true },
          { id: 'opt_maceta', text: 'En una maceta dentro de casa', isCorrect: false },
          { id: 'opt_orilla', text: 'En la orilla del mar', isCorrect: false },
        ],
        hint: 'Crecía donde los niños juegan en el patio.',
      },
      {
        id: 'story_04_q2',
        question: '¿Qué ayudó al arbolito a crecer?',
        options: [
          { id: 'opt_sol_lluvia', text: 'El calor del sol y la lluvia', isCorrect: true },
          { id: 'opt_nieve', text: 'El viento frío y la nieve', isCorrect: false },
          { id: 'opt_sombra', text: 'La oscuridad de la noche', isCorrect: false },
        ],
        hint: 'Las plantas necesitan agua y luz del sol.',
      },
      {
        id: 'story_04_q3',
        question: '¿Quiénes visitaron al arbolito cuando floreció?',
        options: [
          { id: 'opt_mariposas_abejas', text: 'Las mariposas y las abejas', isCorrect: true },
          { id: 'opt_peces', text: 'Los peces del río', isCorrect: false },
          { id: 'opt_osos', text: 'Dos osos grandes', isCorrect: false },
        ],
        hint: 'Son amigos con alas que buscan flores.',
      },
    ],
    newWords: [
      { word: 'Árbol', pic: 'arbol', definition: 'Planta alta con tronco fuerte de madera y ramas llenas de hojas.' },
      { word: 'Flor', pic: 'flor', definition: 'Parte colorida y perfumada que brota en las plantas.' },
      { word: 'Primavera', pic: 'brote', definition: 'Estación del año llena de luz donde la naturaleza florece.' },
    ],
    drawingPrompt: 'Dibuja al arbolito lleno de flores rosadas rodeado de mariposas.',
  },
  {
    id: 'lua_story_05',
    number: 5,
    title: 'Un día de frutas',
    ageBand: '3-4',
    suggestedAgeText: '3–4 años',
    paragraphs: [
      'Mía fue al mercado con su abuela para comprar frutas.',
      'Primero eligieron una manzana roja y muy brillante.',
      'Luego encontraron uvas moradas y una cesta de fresas dulces.',
      'En casa, las dos lavaron las frutas con agua limpia.',
      'Después cortaron las frutas en trozos para hacer una ensalada.',
      'Toda la familia merendó junta y contó historias en la mesa.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_05_q1',
        question: '¿A dónde fue Mía con su abuela?',
        options: [
          { id: 'opt_mercado', text: 'Al mercado a comprar frutas', isCorrect: true },
          { id: 'opt_parque', text: 'Al parque a jugar', isCorrect: false },
          { id: 'opt_cine', text: 'Al cine a ver una película', isCorrect: false },
        ],
        hint: 'Fueron al lugar donde venden frutas frescas.',
      },
      {
        id: 'story_05_q2',
        question: '¿Qué frutas compraron en el mercado?',
        options: [
          { id: 'opt_frutas_correctas', text: 'Manzana, fresas y uvas', isCorrect: true },
          { id: 'opt_comida_rapida', text: 'Patatas fritas y refresco', isCorrect: false },
          { id: 'opt_verduras', text: 'Zanahoria y cebolla', isCorrect: false },
        ],
        hint: 'Una era roja y redonda, y otras moradas en racimo.',
      },
      {
        id: 'story_05_q3',
        question: '¿Qué hizo la familia al final?',
        options: [
          { id: 'opt_familia_junta', text: 'Comieron juntos la ensalada y contaron historias', isCorrect: true },
          { id: 'opt_salieron_correr', text: 'Salieron corriendo sin merendar', isCorrect: false },
          { id: 'opt_durmieron', text: 'Se fueron a dormir sin hablar', isCorrect: false },
        ],
        hint: 'Compartieron la merienda alrededor de la mesa.',
      },
    ],
    newWords: [
      { word: 'Manzana', pic: 'manzana', definition: 'Fruta crujiente y deliciosa, de piel roja o verde.' },
      { word: 'Uvas', pic: 'uvas', definition: 'Pequeñas frutas jugosas que crecen juntas en racimos.' },
      { word: 'Fresas', pic: 'fresa', definition: 'Frutas dulces de color rojo vivo con hojitas verdes.' },
    ],
    drawingPrompt: 'Dibuja un cuenco con trozos de manzana, fresas y uvas para la ensalada.',
  },
  {
    id: 'lua_story_06',
    number: 6,
    title: 'La casita de arena',
    ageBand: '4-5',
    suggestedAgeText: '4–5 años',
    paragraphs: [
      'Sofía y su familia pasaron la tarde en la playa.',
      'Llevaron cubos y palas para hacer una casita de arena.',
      'Sofía buscó conchas de muchos colores en la orilla.',
      'Puso las conchas en las paredes y el techo de la casita.',
      'Las olas suaves llegaban despacio y mojaban la arena fresca.',
      'Al caer el sol, el cielo se pintó de dorado y naranja, y se hicieron una foto.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_06_q1',
        question: '¿Qué construyó la familia de Sofía en la orilla?',
        options: [
          { id: 'opt_casita_arena', text: 'Una casita de arena', isCorrect: true },
          { id: 'opt_barco_madera', text: 'Un barco de madera', isCorrect: false },
          { id: 'opt_puente_piedra', text: 'Un puente de piedras', isCorrect: false },
        ],
        hint: 'Usaron cubos y palas en la arena.',
      },
      {
        id: 'story_06_q2',
        question: '¿Con qué decoró Sofía las paredes de la casita?',
        options: [
          { id: 'opt_conchas', text: 'Con conchas marinas de colores', isCorrect: true },
          { id: 'opt_hojas_secas', text: 'Con hojas secas', isCorrect: false },
          { id: 'opt_pintura', text: 'Con pintura de témpera', isCorrect: false },
        ],
        hint: 'Las buscó en la orilla junto al agua.',
      },
      {
        id: 'story_06_q3',
        question: '¿De qué color se pintó el cielo al caer el sol?',
        options: [
          { id: 'opt_naranja', text: 'De dorado y naranja', isCorrect: true },
          { id: 'opt_verde', text: 'De verde brillante', isCorrect: false },
          { id: 'opt_negro', text: 'De negro oscuro con lluvia', isCorrect: false },
        ],
        hint: 'Son los colores cálidos del atardecer.',
      },
    ],
    newWords: [
      { word: 'Ola', pic: 'ola', definition: 'Movimiento ondulante del agua del mar que llega a la orilla.' },
      { word: 'Concha', pic: 'concha', definition: 'Caparazón duro y brillante que protege a los moluscos del mar.' },
      { word: 'Playa', pic: 'playa', definition: 'Orilla de mar o río cubierta de arena limpia.' },
    ],
    drawingPrompt: 'Dibuja la casita de arena decorada con conchas frente a las olas y el atardecer.',
  },
  {
    id: 'lua_story_07',
    number: 7,
    title: 'El pececito y sus amigos nuevos',
    ageBand: '4-5',
    suggestedAgeText: '4–5 años',
    paragraphs: [
      'Nemi era un pececito azul que vivía en un arrecife.',
      'El arrecife estaba lleno de corales de muchos colores.',
      'Un día Nemi vio a una estrella de mar dorada.',
      'Junto a las rocas también jugaba un cangrejo simpático.',
      'Los tres inventaron un juego: esconderse detrás de las conchas.',
      'Cada uno contaba y después buscaba a sus amigos por turnos.',
      'Desde entonces nadan y juegan juntos todas las mañanas.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_07_q1',
        question: '¿De qué color era el pececito Nemi?',
        options: [
          { id: 'opt_pez_azul', text: 'Azul', isCorrect: true },
          { id: 'opt_pez_rojo', text: 'Rojo oscuro', isCorrect: false },
          { id: 'opt_pez_verde', text: 'Verde rayado', isCorrect: false },
        ],
        hint: 'Era del color del mar y del cielo.',
      },
      {
        id: 'story_07_q2',
        question: '¿A quiénes conoció Nemi en el arrecife?',
        options: [
          { id: 'opt_estrella_cangrejo', text: 'A una estrella de mar y un cangrejo', isCorrect: true },
          { id: 'opt_tiburon', text: 'A un tiburón grande', isCorrect: false },
          { id: 'opt_gaviota', text: 'A una gaviota', isCorrect: false },
        ],
        hint: 'Uno tiene forma de estrella y otro camina por las rocas.',
      },
      {
        id: 'story_07_q3',
        question: '¿A qué jugaban los tres amigos?',
        options: [
          { id: 'opt_esconderse', text: 'A esconderse y encontrarse por turnos', isCorrect: true },
          { id: 'opt_carreras', text: 'A saltar fuera del agua', isCorrect: false },
          { id: 'opt_pelear', text: 'A quitarse los juguetes', isCorrect: false },
        ],
        hint: 'Se escondían detrás de las conchas.',
      },
    ],
    newWords: [
      { word: 'Pez', pic: 'pez', definition: 'Animal acuático con aletas y escamas que nada en el agua.' },
      { word: 'Arrecife', pic: 'estrella-mar', definition: 'Lugar submarino de corales y piedras donde viven muchos peces.' },
      { word: 'Estrella de mar', pic: 'estrella-mar', definition: 'Animal marino con forma de estrella de cinco puntas.' },
    ],
    drawingPrompt: 'Dibuja a Nemi el pececito azul jugando al escondite con la estrella y el cangrejo.',
  },
  {
    id: 'lua_story_08',
    number: 8,
    title: 'Las estrellas del cielo',
    ageBand: '5-7',
    suggestedAgeText: '5–7 años',
    paragraphs: [
      'Era una noche despejada y tranquila de verano.',
      'El abuelo de Iván sacó dos sillas al jardín para mirar el cielo.',
      'Las luces de la casa se apagaron para ver mejor las estrellas.',
      '—Mira allá arriba, esa estrella brilla mucho —dijo el abuelo señalando.',
      'Iván empezó a contar las estrellas que encontraba una por una.',
      'Mientras contaban, el abuelo le contó historias bonitas sobre la luna.',
      'Iván pensó en lo grande que es el universo y lo bien que estaba con su abuelo.',
      'Antes de entrar a dormir, cerró los ojos y pidió un deseo a la estrella más brillante.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_08_q1',
        question: '¿Quién acompañó a Iván a mirar las estrellas?',
        options: [
          { id: 'opt_abuelo_ivan', text: 'Su abuelo', isCorrect: true },
          { id: 'opt_maestro', text: 'Su maestro', isCorrect: false },
          { id: 'opt_vecino', text: 'Un vecino desconocido', isCorrect: false },
        ],
        hint: 'Sacó dos sillas al jardín y le contó historias.',
      },
      {
        id: 'story_08_q2',
        question: '¿De qué hablaron mientras miraban la noche?',
        options: [
          { id: 'opt_universo', text: 'Del universo y de historias sobre la luna', isCorrect: true },
          { id: 'opt_tareas', text: 'De deberes de matemáticas', isCorrect: false },
          { id: 'opt_autobuses', text: 'De horarios de trenes', isCorrect: false },
        ],
        hint: 'Miraban hacia arriba, hacia el cielo nocturno.',
      },
      {
        id: 'story_08_q3',
        question: '¿Qué hizo Iván antes de entrar a dormir?',
        options: [
          { id: 'opt_pidio_deseo', text: 'Pidió un deseo mirando la estrella más brillante', isCorrect: true },
          { id: 'opt_lloro', text: 'Se enfadó con su abuelo', isCorrect: false },
          { id: 'opt_rompio_silla', text: 'Dejó las sillas bajo la lluvia', isCorrect: false },
        ],
        hint: 'Cerró los ojos y pensó en algo bonito.',
      },
    ],
    newWords: [
      { word: 'Estrella', pic: 'estrella', definition: 'Astro con luz propia que brilla en el cielo nocturno.' },
      { word: 'Luna', pic: 'luna', definition: 'Satélite natural de la Tierra que ilumina nuestras noches.' },
      { word: 'Amigos', pic: 'abrazo', definition: 'Personas queridas con quienes compartimos confianza y momentos felices.' },
    ],
    drawingPrompt: 'Dibuja a Iván y a su abuelo mirando el cielo nocturno lleno de estrellas brillantes.',
  },
  {
    id: 'lua_story_09',
    number: 9,
    title: 'El jardín de mariposas',
    ageBand: '5-7',
    suggestedAgeText: '5–7 años',
    paragraphs: [
      'En la escuela de Valentina, la maestra tuvo una gran idea.',
      'Propuso crear un jardín de flores para invitar a las mariposas.',
      'Cada niño preparó la tierra y plantó una semilla diferente.',
      'Todos prometieron regar sus plantas con cuidado cada día.',
      'Durante varias semanas esperaron con paciencia y miraron crecer los brotes.',
      'Las pequeñas hojas verdes se hicieron más fuertes gracias al sol y al agua.',
      'Una mañana, el patio se llenó de flores amarillas, rojas y violetas.',
      'Las mariposas llegaron a volar entre los pétalos y la clase celebró el «Día de las Mariposas».',
    ],
    comprehensionQuestions: [
      {
        id: 'story_09_q1',
        question: '¿Qué propuso la maestra de Valentina a la clase?',
        options: [
          { id: 'opt_jardin_mariposas', text: 'Plantar flores para crear un jardín de mariposas', isCorrect: true },
          { id: 'opt_construir_piscina', text: 'Construir una piscina grande', isCorrect: false },
          { id: 'opt_pintar_coches', text: 'Pintar coches de juguete', isCorrect: false },
        ],
        hint: 'Querían llenar el patio de flores y colores.',
      },
      {
        id: 'story_09_q2',
        question: '¿Qué hicieron los niños durante varias semanas?',
        options: [
          { id: 'opt_regar_cuidar', text: 'Regaron y cuidaron los brotes con paciencia', isCorrect: true },
          { id: 'opt_olvidaron', text: 'Se olvidaron de las semillas', isCorrect: false },
          { id: 'opt_arrancaron', text: 'Arrancaron las hojas verdes', isCorrect: false },
        ],
        hint: 'Las cuidaron cada día mientras crecían.',
      },
      {
        id: 'story_09_q3',
        question: '¿Por qué estaban todos tan orgullosos al final?',
        options: [
          { id: 'opt_trabajo_equipo', text: 'Por el jardín que lograron trabajando en equipo', isCorrect: true },
          { id: 'opt_ganaron_dinero', text: 'Porque ganaron dinero', isCorrect: false },
          { id: 'opt_comieron_dulces', text: 'Porque no fueron a clase', isCorrect: false },
        ],
        hint: 'Cada niño ayudó a cuidar su semilla.',
      },
    ],
    newWords: [
      { word: 'Semilla', pic: 'semilla', definition: 'Grano del que nace y se desarrolla una nueva planta.' },
      { word: 'Paciencia', definition: 'Capacidad de esperar con calma mientras las cosas crecen.' },
      { word: 'Equipo', pic: 'abrazo', definition: 'Grupo de personas que colaboran unidas con un objetivo común.' },
    ],
    drawingPrompt: 'Dibuja el jardín florecido con mariposas de muchos colores y a los niños celebrando.',
  },
  {
    id: 'lua_story_10',
    number: 10,
    title: 'El equipo que cuidó la playa',
    ageBand: '7-10',
    suggestedAgeText: '7–10 años',
    paragraphs: [
      'Un grupo de amigos del barrio fue a pasar el día a la playa.',
      'Al llegar, vieron botellas de plástico y papeles sobre la arena.',
      'Decidieron formar un equipo para limpiar juntos la orilla.',
      'Se pusieron guantes y llevaron bolsas grandes para recoger la basura.',
      'Cada amigo revisó una parte de la playa y separó los plásticos.',
      'Entre la arena limpia también encontraron conchas y caracolas bonitas.',
      'Al final de la tarde, la playa quedó limpia y brillante bajo el sol.',
      'Comieron fruta juntos para celebrar y quedaron en volver cada mes para cuidarla.',
    ],
    comprehensionQuestions: [
      {
        id: 'story_10_q1',
        question: '¿Qué decidieron hacer los amigos al ver basura en la arena?',
        options: [
          { id: 'opt_jornada_limpieza', text: 'Formar un equipo para limpiar la playa', isCorrect: true },
          { id: 'opt_torneo_futbol', text: 'Hacer un torneo de fútbol', isCorrect: false },
          { id: 'opt_vender_comida', text: 'Vender refrescos en la orilla', isCorrect: false },
        ],
        hint: 'Se pusieron guantes y llevaron bolsas.',
      },
      {
        id: 'story_10_q2',
        question: 'Además de recoger basura, ¿qué encontraron en la arena?',
        options: [
          { id: 'opt_caracolas_conchas', text: 'Conchas y caracolas bonitas', isCorrect: true },
          { id: 'opt_monedas_oro', text: 'Monedas de oro enterradas', isCorrect: false },
          { id: 'opt_juguetes_rotos', text: 'Juguetes con pilas', isCorrect: false },
        ],
        hint: 'Eran tesoros del mar.',
      },
      {
        id: 'story_10_q3',
        question: '¿Qué acordó el grupo para el futuro?',
        options: [
          { id: 'opt_compromiso_mensual', text: 'Volver cada mes para cuidar la playa', isCorrect: true },
          { id: 'opt_no_volver', text: 'No volver nunca más a la playa', isCorrect: false },
          { id: 'opt_cobrar_entrada', text: 'Cobrar entrada a los visitantes', isCorrect: false },
        ],
        hint: 'Querían mantener la playa siempre limpia.',
      },
    ],
    newWords: [
      { word: 'Equipo', pic: 'abrazo', definition: 'Grupo de personas que se ayudan para lograr algo juntos.' },
      { word: 'Playa', pic: 'playa', definition: 'Orilla del mar cubierta de arena.' },
      { word: 'Cuidar', pic: 'concha', definition: 'Proteger y mantener limpio un lugar que nos gusta.' },
    ],
    drawingPrompt: 'Dibuja la playa limpia y brillante con el grupo de amigos comiendo fruta.',
  },
];

export const getStoryById = (id: string): LuaStory | undefined =>
  LUA_STORIES_CATALOG.find((s) => s.id === id);

export const getStoriesByAge = (ageBand: AgeBand): LuaStory[] =>
  LUA_STORIES_CATALOG.filter((s) => s.ageBand === ageBand);
