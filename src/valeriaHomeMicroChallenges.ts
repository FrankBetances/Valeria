// ============================================================================
// Valeria+ · Micro-retos cotidianos sin pantalla para casa (P8 / C2)
//
// 24 tarjetas de 3 minutos en 5 momentos reales del día (baño, merienda,
// paseo, cuento y juego libre), escritas en es / gl / en / ca en lenguaje
// educativo no clínico (R28). El registro de «Hecho hoy» se guarda cifrado en
// `@valeria_micro_retos_v1` (sin datos personales).
// ============================================================================
import { STORAGE_KEYS } from './valeriaTheme';
import { readEncryptedJSON, writeEncryptedJSON } from './valeriaCrypto';
import { withLock } from './valeriaFollowUp';
import type { UiLang } from './valeriaUiLang';

export type MicroRetoMomento = 'bano' | 'merienda' | 'paseo' | 'cuento' | 'juego';

export const MICRO_RETO_MOMENTOS: readonly MicroRetoMomento[] = [
  'bano', 'merienda', 'paseo', 'cuento', 'juego',
];

export interface MicroRetoCard {
  readonly id: string;
  readonly momento: MicroRetoMomento;
  readonly titulo: string;
  readonly objetivo: string;
  readonly queDecir: string;
  readonly queEvitar: string;
}

export interface MicroRetoLogEntry {
  id: string;
  day: string;
  at: string;
}

const MAX_LOG_ENTRIES = 180;

interface LocalizedMicroReto {
  readonly id: string;
  readonly momento: MicroRetoMomento;
  readonly text: Record<UiLang, {
    readonly titulo: string;
    readonly objetivo: string;
    readonly queDecir: string;
    readonly queEvitar: string;
  }>;
}

const CATALOG: readonly LocalizedMicroReto[] = [
  // ── Baño (5) ──
  {
    id: 'mr_bano_01',
    momento: 'bano',
    text: {
      es: {
        titulo: 'El agua que avisa',
        objetivo: 'Anticipar el paso del agua fría a templada con calma sonora.',
        queDecir: '«Escucha el chorro: primero suena suave, ahora llenamos el vaso.»',
        queEvitar: 'No apures ni abras el grifo de golpe sin avisar.',
      },
      en: {
        titulo: 'Water sound preview',
        objetivo: 'Anticipate bath transitions with calm auditory focus.',
        queDecir: '“Listen to the tap: first it sounds soft, now we fill the cup.”',
        queEvitar: 'Avoid turning on loud water suddenly without previewing.',
      },
      ca: {
        titulo: 'L’aigua que avisa',
        objetivo: 'Anticipar els passos del bany amb calma sonora.',
        queDecir: '«Escolta el raig: primer sona suau, ara omplim el got.»',
        queEvitar: 'No obris l’aixeta de cop ni facis pressa.',
      },
      gl: {
        titulo: 'A auga que avisa',
        objetivo: 'Anticipar os pasos do baño con calma sonora.',
        queDecir: '«Escoita o chorro: primeiro soa suave, agora enchemos o vaso.»',
        queEvitar: 'Non abras a billa de golpe nin metas présa.',
      },
    },
  },
  {
    id: 'mr_bano_02',
    momento: 'bano',
    text: {
      es: {
        titulo: 'Partes del cuerpo en el espejo',
        objetivo: 'Nombrar y señalar vocabulario corporal durante el secado.',
        queDecir: '«¿Secamos primero la oreja o la nariz? ¡Tú eliges!»',
        queEvitar: 'No exijas que repita la palabra si prefiere señalar.',
      },
      en: {
        titulo: 'Mirror body parts',
        objetivo: 'Name and point to body words while drying off.',
        queDecir: '“Do we dry your ear or your nose first? You choose!”',
        queEvitar: 'Do not insist on spoken repetition if they point.',
      },
      ca: {
        titulo: 'Parts del cos al mirall',
        objetivo: 'Anomenar i assenyalar vocabulari corporal en eixugar-se.',
        queDecir: '«Eixuguem primer l’orella o el nas? Tu tries!»',
        queEvitar: 'No exigeixis que repeteixi si prefereix assenyalar.',
      },
      gl: {
        titulo: 'Partes do corpo no espello',
        objetivo: 'Nomear e sinalar vocabulario corporal ao secar.',
        queDecir: '«Secamos primeiro a orella ou o nariz? Ti escolles!»',
        queEvitar: 'Non esixas que repita a palabra se prefire sinalar.',
      },
    },
  },
  {
    id: 'mr_bano_03',
    momento: 'bano',
    text: {
      es: {
        titulo: 'Burbujas con /p/ y /b/',
        objetivo: 'Jugar con sonidos labiales suaves mirando la cara.',
        queDecir: '«¡Pom, pom! ¡Pum! ¿Hacemos una bomba de espuma?»',
        queEvitar: 'No corrijas la articulación; solo diviértete modelando.',
      },
      en: {
        titulo: 'Bubble /p/ and /b/ pops',
        objetivo: 'Play with easy lip sounds while making eye contact.',
        queDecir: '“Pop, pop! Boom! Shall we pop a big foam bubble?”',
        queEvitar: 'Avoid drilling or correcting pronunciation harshly.',
      },
      ca: {
        titulo: 'Bombolles amb /p/ i /b/',
        objetivo: 'Jugar amb sons labials suaus mirant-vos a la cara.',
        queDecir: '«Pom, pom! Pum! Fem una bombolla gran d’escuma?»',
        queEvitar: 'No corregeixis l’articulació; modela tot jugant.',
      },
      gl: {
        titulo: 'Burbullas con /p/ e /b/',
        objetivo: 'Xogar con sons labiais suaves mirando a cara.',
        queDecir: '«Pom, pom! Pum! Facemos unha burbulla grande de escuma?»',
        queEvitar: 'Non corrixas a articulación; simplemente modela xogando.',
      },
    },
  },
  {
    id: 'mr_bano_04',
    momento: 'bano',
    text: {
      es: {
        titulo: 'Hundir o flotar',
        objetivo: 'Predecir y explicar en 1 frase qué pasa con dos juguetes.',
        queDecir: '«El pato flota arriba. ¿Qué hará la cuchara?»',
        queEvitar: 'No llenes el silencio enseguida: espera 5 segundos su idea.',
      },
      en: {
        titulo: 'Sink or float',
        objetivo: 'Predict and describe what happens with two bath toys.',
        queDecir: '“The duck floats on top. What will the spoon do?”',
        queEvitar: 'Avoid answering immediately: pause 5 seconds for their idea.',
      },
      ca: {
        titulo: 'S’enfonsa o sura?',
        objetivo: 'Predir i explicar amb una frase què passa amb dues joguines.',
        queDecir: '«El pato sura a dalt. Què farà la cullera?»',
        queEvitar: 'No omplis el silenci de seguida: espera 5 segons.',
      },
      gl: {
        titulo: 'Afunde ou flota?',
        objetivo: 'Predicir e explicar nunha frase que pasa con dous xoguetes.',
        queDecir: '«O pato flota arriba. Que fará a culler?»',
        queEvitar: 'Non enchas o silencio de inmediato: agarda 5 segundos.',
      },
    },
  },
  {
    id: 'mr_bano_05',
    momento: 'bano',
    text: {
      es: {
        titulo: 'Tres pasos de cepillado',
        objetivo: 'Seguir una secuencia breve: primero, después y final.',
        queDecir: '«Primero pasta, después cepillo arriba y abajo, final enjuague.»',
        queEvitar: 'No des tres órdenes largas a la vez.',
      },
      en: {
        titulo: 'Three brushing steps',
        objetivo: 'Follow a short sequence: first, next, and finish.',
        queDecir: '“First toothpaste, next brush up and down, finish with water.”',
        queEvitar: 'Do not rush or stack long multi-part instructions.',
      },
      ca: {
        titulo: 'Tres passos per raspallar',
        objetivo: 'Seguir una seqüència curta: primer, després i final.',
        queDecir: '«Primer pasta, després raspall amunt i avall, final aigua.»',
        queEvitar: 'No donis ordres llargues totes juntes.',
      },
      gl: {
        titulo: 'Tres pasos de cepillado',
        objetivo: 'Seguir unha secuencia curta: primeiro, despois e final.',
        queDecir: '«Primeiro pasta, despois cepillo arriba e abaixo, final auga.»',
        queEvitar: 'Non deas ordes longas todas xuntas.',
      },
    },
  },

  // ── Merienda (5) ──
  {
    id: 'mr_mer_01',
    momento: 'merienda',
    text: {
      es: {
        titulo: 'Elegir entre dos opciones',
        objetivo: 'Fomentar petición espontánea mostrando dos alimentos reales.',
        queDecir: '«¿Quieres manzana roja o plátano dulce?»',
        queEvitar: 'No entregues lo que quiere antes de que mire o elija.',
      },
      en: {
        titulo: 'Pick between two snacks',
        objetivo: 'Encourage spontaneous choice with two real food items.',
        queDecir: '“Would you like red apple or sweet banana?”',
        queEvitar: 'Avoid handing over the snack before waiting for a choice.',
      },
      ca: {
        titulo: 'Triar entre dues opcions',
        objetivo: 'Fomentar la petició espontània mostrant dos aliments reals.',
        queDecir: '«Vols poma vermella o plàtan dolç?»',
        queEvitar: 'No ho donis abans que miri o esculli.',
      },
      gl: {
        titulo: 'Escoller entre dúas opcións',
        objetivo: 'Fomentar a petición espontánea mostrando dous alimentos reais.',
        queDecir: '«Queres mazá vermella ou plátano doce?»',
        queEvitar: 'Non llo deas antes de que mire ou escolla.',
      },
    },
  },
  {
    id: 'mr_mer_02',
    momento: 'merienda',
    text: {
      es: {
        titulo: '¿Crujiente o blando?',
        objetivo: 'Ampliar adjetivos sensoriales probando bocados pequeños.',
        queDecir: '«El pan hace ¡crac! Es crujiente. El queso es blando.»',
        queEvitar: 'No fuerces a probar texturas nuevas si rechaza alguna.',
      },
      en: {
        titulo: 'Crunchy or soft?',
        objetivo: 'Expand descriptive words through tiny tasting bites.',
        queDecir: '“Bread goes crunch! It’s crunchy. Cheese feels soft.”',
        queEvitar: 'Never force a child to eat an uncomfortable texture.',
      },
      ca: {
        titulo: 'Cruixent o tou?',
        objetivo: 'Ampliar adjectius sensorials tastant bocins petits.',
        queDecir: '«El pa fa crac! És cruixent. El formatge és tou.»',
        queEvitar: 'No forcis a tastar textures que rebutja.',
      },
      gl: {
        titulo: 'Crocante ou brando?',
        objetivo: 'Ampliar adxectivos sensoriais probando bocado pequenos.',
        queDecir: '«O pan fai crac! É crocante. O queixo é brando.»',
        queEvitar: 'Non forces a probar texturas se algunha lle molesta.',
      },
    },
  },
  {
    id: 'mr_mer_03',
    momento: 'merienda',
    text: {
      es: {
        titulo: 'Poner el vaso de dos colores',
        objetivo: 'Comprender conceptos espaciales (encima, al lado, dentro).',
        queDecir: '«Pon la servilleta debajo del plato y la cuchara al lado.»',
        queEvitar: 'No hagas la tarea por él sin darle tiempo de probar.',
      },
      en: {
        titulo: 'Table helper positions',
        objetivo: 'Practise spatial words like under, next to, and inside.',
        queDecir: '“Put the napkin under the plate and the spoon next to it.”',
        queEvitar: 'Do not step in and place it right away without waiting.',
      },
      ca: {
        titulo: 'Parar taula amb posicions',
        objetivo: 'Comprendre conceptes espacials (a sobre, al costat, dins).',
        queDecir: '«Posa el tovalló sota el plat i la cullera al costat.»',
        queEvitar: 'No ho facis tu abans de donar-li uns segons.',
      },
      gl: {
        titulo: 'Poñer a mesa con posicións',
        objetivo: 'Comprender conceptos espaciais (enriba, ao lado, dentro).',
        queDecir: '«Pon o pano debaixo do prato e a culler ao lado.»',
        queEvitar: 'Non o fagas por el sen darlle tempo a probalo.',
      },
    },
  },
  {
    id: 'mr_mer_04',
    momento: 'merienda',
    text: {
      es: {
        titulo: 'Ampliar en una palabra',
        objetivo: 'Recoger su frase y devolverla con un detalle más.',
        queDecir: 'Si dice «más agua», responde: «Sí, más agua fresquita en tu vaso.»',
        queEvitar: 'No digas «así no se dice» ni pidas repetición forzada.',
      },
      en: {
        titulo: 'Expand by one word',
        objetivo: 'Echo the child’s phrase naturally while adding one detail.',
        queDecir: 'If they say “more milk”, answer: “Yes, more cold milk in your cup.”',
        queEvitar: 'Avoid saying “say it properly” or interrupting their flow.',
      },
      ca: {
        titulo: 'Ampliar amb una paraula',
        objetivo: 'Recollir la seva frase i tornar-la amb un detall més.',
        queDecir: 'Si diu «més aigua», respon: «Sí, més aigua fresqueta al teu got.»',
        queEvitar: 'No diguis «així no es diu» ni demanis repetició forçada.',
      },
      gl: {
        titulo: 'Ampliar nunha palabra',
        objetivo: 'Recoller a súa frase e devolvela cun detalle máis.',
        queDecir: 'Se di «máis auga», responde: «Si, máis auga fresquiña no teu vaso.»',
        queEvitar: 'Non digas «así non se di» nin pidas repetición forzada.',
      },
    },
  },
  {
    id: 'mr_mer_05',
    momento: 'merienda',
    text: {
      es: {
        titulo: 'Soplar suavemente la infusión',
        objetivo: 'Controlar el soplo suave mientras jugáis con servilletas o pajitas.',
        queDecir: '«Sopla despacio para mover el barquito de papel en la mesa.»',
        queEvitar: 'No lo presentes como ejercicio obligatorio si ya está cansado.',
      },
      en: {
        titulo: 'Gentle paper breeze',
        objetivo: 'Practise calm breath control blowing a folded paper across the table.',
        queDecir: '“Blow gently so the little paper boat sails across the table.”',
        queEvitar: 'Do not keep going if the child looks tired.',
      },
      ca: {
        titulo: 'Bufar suau a taula',
        objetivo: 'Controlar el buf suau movent un vaixell de paper per la taula.',
        queDecir: '«Bufa a poc a poc per fer navegar el vaixell de paper.»',
        queEvitar: 'No ho allarguis si ja mostra cansament.',
      },
      gl: {
        titulo: 'Soprar amodiño na mesa',
        objetivo: 'Controlar o sopro suave movendo un barquiño de papel.',
        queDecir: '«Sopra amodiño para mover o barquiño de papel pola mesa.»',
        queEvitar: 'Non o manteñas se xa está canso.',
      },
    },
  },

  // ── Paseo (5) ──
  {
    id: 'mr_pas_01',
    momento: 'paseo',
    text: {
      es: {
        titulo: 'Cazadores de sonidos en la calle',
        objetivo: 'Detectar un sonido lejano y señalar de dónde viene.',
        queDecir: '«¡Chss, para un segundo! ¿Oyes el pájaro arriba o el autobús lejos?»',
        queEvitar: 'No señales tú primero; deja que busque con la mirada.',
      },
      en: {
        titulo: 'Street sound detectives',
        objetivo: 'Notice a distant sound and locate its direction.',
        queDecir: '“Shh, pause a second! Do you hear the bird up high or the bus far away?”',
        queEvitar: 'Avoid pointing right away; let the child search first.',
      },
      ca: {
        titulo: 'Caçadors de sons al carrer',
        objetivo: 'Detectar un so llunyà i assenyalar d’on ve.',
        queDecir: '«Xxxt, atura’t un segon! Sents l’ocell a dalt o el bus lluny?»',
        queEvitar: 'No assenyalis tu primer; deixa que busqui amb la mirada.',
      },
      gl: {
        titulo: 'Cazadores de sons na rúa',
        objetivo: 'Detectar un son lonxe e sinalar de onde vén.',
        queDecir: '«Chss, para un segundo! Oes o paxaro arriba ou o bus lonxe?»',
        queEvitar: 'Non sinale ti primeiro; deixa que busque coa mirada.',
      },
    },
  },
  {
    id: 'mr_pas_02',
    momento: 'paseo',
    text: {
      es: {
        titulo: 'Tres cosas de un color',
        objetivo: 'Practicar atención visual y categorías durante el trayecto.',
        queDecir: '«Vamos a buscar tres cosas amarillas antes de llegar a la esquina.»',
        queEvitar: 'No conviertas el paseo en examen rápido.',
      },
      en: {
        titulo: 'Three things in one colour',
        objetivo: 'Practise visual attention and naming along the walk.',
        queDecir: '“Let’s spot three yellow things before we reach the corner.”',
        queEvitar: 'Avoid turning the walk into a fast quiz.',
      },
      ca: {
        titulo: 'Tres coses d’un color',
        objetivo: 'Practicar atenció visual i categories durant el trajecte.',
        queDecir: '«Busquem tres coses grogues abans d’arribar a la cantonada.»',
        queEvitar: 'No converteixis el passeig en un examen.',
      },
      gl: {
        titulo: 'Tres cousas dunha cor',
        objetivo: 'Practicar atención visual e categorías polo camiño.',
        queDecir: '«Busquemos tres cousas amarelas antes de chegar á esquina.»',
        queEvitar: 'Non convertas o paseo nun exame rápido.',
      },
    },
  },
  {
    id: 'mr_pas_03',
    momento: 'paseo',
    text: {
      es: {
        titulo: 'Carteles con mi letra',
        objetivo: 'Reconocer una letra crítica (b, d, p, s) en rótulos reales.',
        queDecir: '«Mira esa panadería: empieza por /p/, como pelota.»',
        queEvitar: 'No pidas que lea carteles enteros si aún empieza con letras sueltas.',
      },
      en: {
        titulo: 'Street sign letter hunt',
        objetivo: 'Spot a target letter (b, d, p, s) on real shop signs.',
        queDecir: '“Look at that bakery sign: it starts with /b/, just like boat!”',
        queEvitar: 'Do not ask them to read full signs if they only track single letters.',
      },
      ca: {
        titulo: 'Rètols amb la meva lletra',
        objetivo: 'Reconèixer una lletra clau (b, d, p, s) en cartells reals.',
        queDecir: '«Mira aquella fleca o pastisseria: comença per /p/, com pilota.»',
        queEvitar: 'No demanis que llegeixi cartells sencers si només busca lletres.',
      },
      gl: {
        titulo: 'Carteis coa miña letra',
        objetivo: 'Recoñecer unha letra clave (b, d, p, s) en rótulos reais.',
        queDecir: '«Mira esa panadería: empeza por /p/, como pelota.»',
        queEvitar: 'Non pidas que lea carteis enteiros se só busca letras.',
      },
    },
  },
  {
    id: 'mr_pas_04',
    momento: 'paseo',
    text: {
      es: {
        titulo: 'Ritmo de pasos largos y cortos',
        objetivo: 'Seguir contrastes de duración y velocidad corporalmente.',
        queDecir: '«Pa-so lar-go… pa-si-tos ra-pi-di-tos hasta el árbol.»',
        queEvitar: 'Hazlo solo en tramos de acera segura sin tráfico cercano.',
      },
      en: {
        titulo: 'Long and short step rhythm',
        objetivo: 'Feel slow vs fast syllable rhythm with footsteps.',
        queDecir: '“Sloooow steps… tiny-quick-steps up to that tree.”',
        queEvitar: 'Only play on safe pavements well away from traffic.',
      },
      ca: {
        titulo: 'Ritme de passos llargs i curts',
        objetivo: 'Seguir contrastos de durada i velocitat amb el cos.',
        queDecir: '«Pas llarg… pas-sets rà-pids fins a aquell arbre.»',
        queEvitar: 'Només en trams segurs de vorera ampla.',
      },
      gl: {
        titulo: 'Ritmo de pasos longos e curtos',
        objetivo: 'Seguir contrastes de duración e velocidade co corpo.',
        queDecir: '«Pa-so lon-go… pa-si-ños rá-pi-dos ata esa árbore.»',
        queEvitar: 'Faino só en beirarrúas seguras lonxe do tráfico.',
      },
    },
  },
  {
    id: 'mr_pas_05',
    momento: 'paseo',
    text: {
      es: {
        titulo: 'Contar qué vimos al volver',
        objetivo: 'Recordar 2 cosas en orden («primero vimos… y luego…»).',
        queDecir: '«En el parque primero subimos al tobogán y luego vimos un perro.»',
        queEvitar: 'No corrijas la gramática si la idea temporal ya se entiende.',
      },
      en: {
        titulo: 'Two-step walk recap',
        objetivo: 'Recall 2 events in sequence (“first we saw… and then…”).',
        queDecir: '“At the park first we went down the slide, and then we saw a dog.”',
        queEvitar: 'Avoid fixing grammar while they tell you what happened.',
      },
      ca: {
        titulo: 'Explicar què hem vist en tornar',
        objetivo: 'Recordar 2 coses en ordre («primer… i després…»).',
        queDecir: '«Al parc primer hem anat al tobogan i després hem vist un gos.»',
        queEvitar: 'No tallis el relat per corregir paraules.',
      },
      gl: {
        titulo: 'Contar que vimos ao volver',
        objetivo: 'Lembrar 2 cousas en orde («primeiro… e logo…»).',
        queDecir: '«No parque primeiro fomos ao tobogán e logo vimos un can.»',
        queEvitar: 'Non cortes o relato para corrixir palabras.',
      },
    },
  },

  // ── Cuento (5) ──
  {
    id: 'mr_cue_01',
    momento: 'cuento',
    text: {
      es: {
        titulo: 'Mirar primero las ilustraciones',
        objetivo: 'Anticipar la historia hablando de los dibujos antes de leer.',
        queDecir: '«Antes de leer: ¿qué crees que lleva el oso en la mochila?»',
        queEvitar: 'No pases rápido las páginas solo para terminar el libro.',
      },
      en: {
        titulo: 'Picture walk first',
        objetivo: 'Predict the story by talking about pictures before reading text.',
        queDecir: '“Before we read: what do you think is in the bear’s backpack?”',
        queEvitar: 'Avoid rushing through pages just to reach the end.',
      },
      ca: {
        titulo: 'Mirar primer les il·lustracions',
        objetivo: 'Anticipar la història comentant els dibuixos abans de llegir.',
        queDecir: '«Abans de llegir: què creus que porta l’ós a la motxilla?»',
        queEvitar: 'No passis pàgines amb pressa només per acabar.',
      },
      gl: {
        titulo: 'Mirar primeiro as ilustracións',
        objetivo: 'Anticipar a historia falando dos debuxos antes de ler.',
        queDecir: '«Antes de ler: que cres que leva o oso na mochila?»',
        queEvitar: 'Non pases páxinas con présa só por rematar o conto.',
      },
    },
  },
  {
    id: 'mr_cue_02',
    momento: 'cuento',
    text: {
      es: {
        titulo: 'Voces diferentes por personaje',
        objetivo: 'Diferenciar tono grave, agudo o lento con el cuerpo y la voz.',
        queDecir: '«El gigante habla muuuy despacito… y el ratón habla finiiito.»',
        queEvitar: 'No tapes tu boca con el libro mientras lees.',
      },
      en: {
        titulo: 'Character voices',
        objetivo: 'Contrast slow deep voices and light fast voices cleanly.',
        queDecir: '“The giant speaks veeery slowly… and the tiny mouse speaks fast.”',
        queEvitar: 'Keep the book low so your face and lips stay visible.',
      },
      ca: {
        titulo: 'Veus diferents per personatge',
        objetivo: 'Diferenciar to greu, agut o lent jugant amb l’entonació.',
        queDecir: '«El gegant parla mooolt a poc a poc… i el ratolí ben finet.»',
        queEvitar: 'No tapïs la boca amb el llibre mentre llegeixes.',
      },
      gl: {
        titulo: 'Voces distintas por personaxe',
        objetivo: 'Diferenciar ton grave, agudo ou lento coa voz e o xesto.',
        queDecir: '«O xigante fala moooi amodiño… e o ratiño fala finiño.»',
        queEvitar: 'Non tapes a boca co libro mentres les.',
      },
    },
  },
  {
    id: 'mr_cue_03',
    momento: 'cuento',
    text: {
      es: {
        titulo: 'Una sola pregunta curiosa',
        objetivo: 'Invitar a pensar sin convertir la lectura en un interrogatorio.',
        queDecir: '«¿Cómo te parece que se siente Lúa en esta página?»',
        queEvitar: 'No hagas cinco preguntas seguidas en cada hoja.',
      },
      en: {
        titulo: 'Just one curious question',
        objetivo: 'Spark conversation gently without quizzing every page.',
        queDecir: '“How do you think the cat feels on this page?”',
        queEvitar: 'Avoid asking five check questions on every page.',
      },
      ca: {
        titulo: 'Una sola pregunta curiosa',
        objetivo: 'Convidar a pensar sense convertir la lectura en un interrogatori.',
        queDecir: '«Com creus que se sent en aquesta pàgina?»',
        queEvitar: 'No facis cinc preguntes seguides a cada full.',
      },
      gl: {
        titulo: 'Unha soa pregunta curiosa',
        objetivo: 'Convidar a pensar sen converter o conto nun interrogatorio.',
        queDecir: '«Como che parece que se sente nesta páxina?»',
        queEvitar: 'Non fagas cinco preguntas seguidas en cada folla.',
      },
    },
  },
  {
    id: 'mr_cue_04',
    momento: 'cuento',
    text: {
      es: {
        titulo: 'Seguir la línea con el dedo',
        objetivo: 'Asociar izquierda-derecha y palabras clave repetidas.',
        queDecir: '«Cuando oigas “luna”, toca el dibujo de la luna conmigo.»',
        queEvitar: 'No obligues a leer palabras difíciles en voz alta.',
      },
      en: {
        titulo: 'Finger-follow repeat words',
        objetivo: 'Build left-to-right print awareness around a repeated word.',
        queDecir: '“Every time you hear ‘moon’, tap the moon picture with me.”',
        queEvitar: 'Do not push the child to decode hard words out loud.',
      },
      ca: {
        titulo: 'Seguir la línia amb el dit',
        objetivo: 'Associar esquerra-dreta i una paraula repetida del conte.',
        queDecir: '«Quan sentis “lluna”, toca el dibuix de la lluna amb mi.»',
        queEvitar: 'No obliguis a llegir paraules difícils en veu alta.',
      },
      gl: {
        titulo: 'Seguir a liña co dedo',
        objetivo: 'Asociar esquerda-dereita e unha palabra clave repetida.',
        queDecir: '«Cando oias “lúa”, toca o debuxo da lúa comigo.»',
        queEvitar: 'Non obrigues a ler palabras difíciles en voz alta.',
      },
    },
  },
  {
    id: 'mr_cue_05',
    momento: 'cuento',
    text: {
      es: {
        titulo: 'Inventar otro final en 30 segundos',
        objetivo: 'Activar expresión libre eligiendo entre dos finales posibles.',
        queDecir: '«¿Y si en vez de dormir se van a buscar fresas al bosque?»',
        queEvitar: 'No rechaces un final disparatado: síguele la broma.',
      },
      en: {
        titulo: '30-second new ending',
        objetivo: 'Encourage playful imagination with two funny ending ideas.',
        queDecir: '“What if instead of going to bed, they went to look for berries?”',
        queEvitar: 'Never dismiss a silly ending—build on it together.',
      },
      ca: {
        titulo: 'Inventar un altre final',
        objetivo: 'Activar l’expressió lliure triant un final divertit.',
        queDecir: '«I si en lloc de dormir van a buscar maduixes al bosc?»',
        queEvitar: 'No rebutgis un final esbojarrat: segueix-li el joc.',
      },
      gl: {
        titulo: 'Inventar outro final en 30 segundos',
        objetivo: 'Activar a expresión libre escollendo un final divertido.',
        queDecir: '«E se en vez de durmir van buscar amorodos ao bosque?»',
        queEvitar: 'Non rexeites un final disparatado: ségueo xogando.',
      },
    },
  },

  // ── Juego libre (4) -> 5+5+5+5+4 = 24 exactos ──
  {
    id: 'mr_jue_01',
    momento: 'juego',
    text: {
      es: {
        titulo: 'La torre con turno verbal',
        objetivo: 'Turnos alternos con frase corta antes de colocar cada bloque.',
        queDecir: '«Mi turno: pongo el rojo. ¡Tu turno!»',
        queEvitar: 'No quites el control de la construcción; acompaña al mismo nivel.',
      },
      en: {
        titulo: 'Turn-taking tower',
        objetivo: 'Alternate turns with one short phrase before adding each block.',
        queDecir: '“My turn: red block on top. Your turn!”',
        queEvitar: 'Avoid taking over the game; sit eye-level and follow their lead.',
      },
      ca: {
        titulo: 'La torre per torns',
        objetivo: 'Torns alterns amb una frase curta abans de col·locar cada peça.',
        queDecir: '«El meu torn: poso el vermell. El teu torn!»',
        queEvitar: 'No dirigeixis tot el joc; acompanya al mateix nivell.',
      },
      gl: {
        titulo: 'A torre por quendas',
        objetivo: 'Quendas alternas cunha frase curta antes de poñer cada peza.',
        queDecir: '«A miña quenda: poño o vermello. A túa quenda!»',
        queEvitar: 'Non dirixas todo o xogo; acompaña ao mesmo nivel.',
      },
    },
  },
  {
    id: 'mr_jue_02',
    momento: 'juego',
    text: {
      es: {
        titulo: '¿Qué falta en la manta?',
        objetivo: 'Trabajar memoria visual nombrando 3 objetos antes de esconder 1.',
        queDecir: '«Cuchara, pelota y llaves… ¡tapa los ojos! ¿Cuál se ha escondido?»',
        queEvitar: 'Empieza siempre con solo 2 o 3 objetos para asegurar éxito.',
      },
      en: {
        titulo: 'What’s missing under the cloth?',
        objetivo: 'Practise naming & recall with 3 everyday objects.',
        queDecir: '“Spoon, ball, keys… close your eyes! Which one is hiding?”',
        queEvitar: 'Start with just 2–3 easy objects so it feels fun and achievable.',
      },
      ca: {
        titulo: 'Què falta sota el mocador?',
        objetivo: 'Treballar memòria visual amb 3 objectes quotidians.',
        queDecir: '«Cullera, pilota i claus… tanca els ulls! Quin s’ha amagat?»',
        queEvitar: 'Comença amb 2 o 3 objectes per assegurar èxit i joc.',
      },
      gl: {
        titulo: 'Que falta baixo o pano?',
        objetivo: 'Traballar memoria visual con 3 obxectos cotiáns.',
        queDecir: '«Culler, pelota e chaves… pecha os ollos! Cal se agochou?»',
        queEvitar: 'Comeza sempre con 2 ou 3 obxectos para garantir éxito.',
      },
    },
  },
  {
    id: 'mr_jue_03',
    momento: 'juego',
    text: {
      es: {
        titulo: 'Casita de sonidos escondidos',
        objetivo: 'Discriminar qué objeto suena dentro de una caja opaca.',
        queDecir: '«Agitamos la caja: ¿suenan las llaves metálicas o el pompón suave?»',
        queEvitar: 'No uses objetos demasiado pequeños sin supervisión directa.',
      },
      en: {
        titulo: 'Mystery sound box',
        objetivo: 'Listen and guess whether keys or a soft pom-pom are inside.',
        queDecir: '“Listen closely: do you hear the keys or the soft pom-pom?”',
        queEvitar: 'Never leave small parts unsupervised.',
      },
      ca: {
        titulo: 'Caixa de sons misteriosa',
        objetivo: 'Endevinar si dins la caixa sonen claus o un pompó tou.',
        queDecir: '«Agitem la caixa: sonen les claus o el pompó tou?»',
        queEvitar: 'No facis servir peces petites sense supervisió directa.',
      },
      gl: {
        titulo: 'Caixa de sons misteriosa',
        objetivo: 'Discriminar se dentro da caixa soan chaves ou un pompón.',
        queDecir: '«Axitamos a caixa: soan as chaves ou o pompón suave?»',
        queEvitar: 'Non uses pezas pequenas sen supervisión directa.',
      },
    },
  },
  {
    id: 'mr_jue_04',
    momento: 'juego',
    text: {
      es: {
        titulo: 'Estatuas con pausa de silencio',
        objetivo: 'Practicar espera atenta e inicio-fin con palmas o tambor.',
        queDecir: '«Bailamos mientras suena la mesa… ¡y estatua al parar!»',
        queEvitar: 'Si un día hay sobrecarga sonora, cambia el tambor por pañuelo.',
      },
      en: {
        titulo: 'Freeze statues with gentle beat',
        objetivo: 'Practise attentive start-and-stop listening with tapping.',
        queDecir: '“We dance while the table taps… and freeze when it stops!”',
        queEvitar: 'Switch to waving a scarf instead of tapping on sensory-heavy days.',
      },
      ca: {
        titulo: 'Estàtues amb pausa de silenci',
        objetivo: 'Practicar escolta d’inici i aturada amb un ritme suau.',
        queDecir: '«Ballem mentre sona la taula… i estàtua quan s’atura!»',
        queEvitar: 'Si hi ha sobrecàrrega sonora, fes servir un mocador visual.',
      },
      gl: {
        titulo: 'Estatuas con pausa de silencio',
        objetivo: 'Practicar escoita de inicio e parada cun ritmo suave.',
        queDecir: '«Bailamos mentres soa a mesa… e estatua ao parar!»',
        queEvitar: 'Se hai sobrecarga sonora, cambia o tambor por un pano.',
      },
    },
  },
];

export const TOTAL_MICRO_RETOS = CATALOG.length;

export function getMicroRetos(lang: UiLang): MicroRetoCard[] {
  return CATALOG.map((item) => {
    const loc = item.text[lang] ?? item.text.es;
    return {
      id: item.id,
      momento: item.momento,
      titulo: loc.titulo,
      objetivo: loc.objetivo,
      queDecir: loc.queDecir,
      queEvitar: loc.queEvitar,
    };
  });
}

export const dayStamp = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function readMicroRetosLog(): Promise<MicroRetoLogEntry[]> {
  const raw = await readEncryptedJSON<MicroRetoLogEntry[]>(STORAGE_KEYS.microRetos);
  return Array.isArray(raw) ? raw : [];
}

export async function markMicroRetoDone(
  retoId: string,
  now = new Date(),
): Promise<{ ok: boolean; log: MicroRetoLogEntry[] }> {
  if (!CATALOG.some((c) => c.id === retoId)) {
    return { ok: false, log: await readMicroRetosLog() };
  }
  const day = dayStamp(now);
  return withLock(STORAGE_KEYS.microRetos, async () => {
    const cur = await readMicroRetosLog();
    if (cur.some((e) => e.id === retoId && e.day === day)) {
      return { ok: true, log: cur };
    }
    const next = [...cur, { id: retoId, day, at: now.toISOString() }].slice(-MAX_LOG_ENTRIES);
    const ok = await writeEncryptedJSON(STORAGE_KEYS.microRetos, next);
    return { ok, log: ok ? next : cur };
  });
}

export function isMicroRetoDoneToday(log: readonly MicroRetoLogEntry[], retoId: string, now = new Date()): boolean {
  const day = dayStamp(now);
  return log.some((e) => e.id === retoId && e.day === day);
}

export function countMicroRetosThisWeek(log: readonly MicroRetoLogEntry[], now = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const monday = dayStamp(start);
  const today = dayStamp(now);
  return log.filter((e) => e.day >= monday && e.day <= today).length;
}
