// Actividades de RA: L02–L05 (Solo Lúa) y los quince sets v2.0 de Construye con
// Lúa, S0–S14 (arSetActivities.ts). Desde el 27/12/2026 la cámara reconoce los
// sets y a Lúa V6 por sus marcas y confirma sola los pasos con `auto`; el botón
// del adulto vale siempre. L01 y L07 (cámara frontal) viven en luaSolo.ts.
// L06 (VRA) eliminada por Frank el 9/11/2026. Nada se locuta.
import type { AdultText, LuaSemanticExpression, TripartiteCycle } from './types';
import type { LuaMoodCode } from './engine/LuaLink';
import { AR_SET_ACTIVITIES } from './arSetActivities';
import { a } from './worlds/retos';

export type ArTapActivityId = 'L02' | 'L03' | 'L04' | 'L05'
  | 'S0' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'S8' | 'S9' | 'S10' | 'S11' | 'S12' | 'S13' | 'S14';

export interface ArTapEvent {
  readonly id: string;
  readonly title: AdultText;
  readonly expression: LuaSemanticExpression;
  /** Cara de compañía (MOOD) en lugar de la expresión: antojo, ronroneo, comer. */
  readonly mood?: LuaMoodCode;
  /** Piezas (sin el sufijo de tamaño) que se iluminan. `@L` y `@R`: la de ese lado. */
  readonly on?: readonly string[];
  readonly auto?: ArAutoRule;
}

/**
 * Cuándo confirma la cámara el paso por su cuenta. `a` y `b` son códigos de pieza
 * con marca, o 'LUA'. Distancias entre centros de marca, en milímetros.
 */
export interface ArAutoRule {
  readonly kind: 'moved' | 'near' | 'turn' | 'tiltLeft' | 'tiltRight' | 'level' | 'home';
  readonly a: readonly string[];
  readonly b?: readonly string[];
  readonly mm?: number;
  /** Grados que hay que bajar a la izquierda desde el modelo dibujado para que quede a nivel. */
  readonly flat?: number;
}

export interface ArTapActivity {
  readonly id: ArTapActivityId;
  readonly group: 'LUA' | 'SET';
  readonly title: AdultText;
  readonly summary: AdultText;
  readonly ages: string;
  readonly cycle: TripartiteCycle;
  readonly events: readonly ArTapEvent[];
}

const cycle = (
  trigger: AdultText, question: AdultText, step: AdultText,
  hint1: AdultText, hint2: AdultText, make: AdultText, transfer: AdultText,
): TripartiteCycle => ({
  observa: { phenomenonTrigger: trigger, socraticQuestion: question, mandatorySilenceSec: 5 },
  experimenta: { adultStepByStep: step, hints: { level1Socratic: hint1, level2PhysicalModel: hint2 } },
  construye: { tangibleMakeChallenge: make, transferQuestion: transfer },
});

export const AR_TAP_ACTIVITIES: readonly ArTapActivity[] = [
  {
    id: 'L02', group: 'LUA', ages: '1–6',
    title: a(['¿Hacia dónde mira Lúa?', 'Where is Lúa looking?', 'Cap a on mira la Lúa?', 'Cara a onde mira Lúa?']),
    summary: a(['Girar a Lúa sobre la mesa y descubrir qué tiene delante.', 'Turn Lúa on the table and find what is in front of her.', 'Girar la Lúa sobre la taula i descobrir què té davant.', 'Xirar a Lúa sobre a mesa e descubrir que ten diante.']),
    cycle: cycle(
      a(['Gira a Lúa un cuarto de vuelta, despacio, y espera en silencio.', 'Turn Lúa a quarter turn, slowly, and wait in silence.', 'Gira la Lúa un quart de volta, a poc a poc, i espera en silenci.', 'Xira a Lúa un cuarto de volta, amodo, e agarda en silencio.']),
      a(['¿Adónde apunta ahora la nariz de Lúa?', 'Where is Lúa’s nose pointing now?', 'Cap a on apunta ara el nas de la Lúa?', 'Cara a onde apunta agora o nariz de Lúa?']),
      a(['Pon tres cosas alrededor de Lúa y pide al niño que la gire hacia cada una.', 'Put three things around Lúa and ask the child to turn her towards each one.', 'Posa tres coses al voltant de la Lúa i demana al nen que la giri cap a cadascuna.', 'Pon tres cousas arredor de Lúa e pídelle ao neno que a xire cara a cada unha.']),
      a(['Si la cola mira hacia ti, ¿hacia dónde miran sus ojos?', 'If her tail points at you, where are her eyes looking?', 'Si la cua mira cap a tu, cap a on miren els seus ulls?', 'Se o rabo mira cara a ti, cara a onde miran os seus ollos?']),
      a(['Ponte detrás del niño y gira a Lúa con él: su izquierda es la de Lúa.', 'Sit behind the child and turn Lúa together: her left is Lúa’s left.', 'Posa’t darrere del nen i gireu la Lúa junts: la seva esquerra és la de la Lúa.', 'Ponte detrás do neno e xirade a Lúa xuntos: a súa esquerda é a de Lúa.']),
      a(['Construye con bloques un camino y deja a Lúa mirando hacia el final.', 'Build a path with blocks and leave Lúa facing its end.', 'Construeix un camí amb blocs i deixa la Lúa mirant cap al final.', 'Constrúe un camiño con bloques e deixa a Lúa mirando cara ao final.']),
      a(['¿Hacia dónde miras tú cuando quieres ir a la puerta?', 'Which way do you face when you want to go to the door?', 'Cap a on mires tu quan vols anar a la porta?', 'Cara a onde miras ti cando queres ir á porta?']),
    ),
    events: [
      { id: 'L02.GIRA', title: a(['Ha girado a Lúa', 'Turned Lúa', 'Ha girat la Lúa', 'Xirou a Lúa']), expression: 'curiosa', auto: { kind: 'turn', a: ['LUA'] } },
      { id: 'L02.ALINEA', title: a(['Lúa mira a la cosa pedida', 'Lúa faces the thing asked', 'La Lúa mira la cosa demanada', 'Lúa mira á cousa pedida']), expression: 'alegre' },
      { id: 'L02.FIN', title: a(['Las tres, conseguidas', 'All three done', 'Totes tres, aconseguides', 'As tres, conseguidas']), expression: 'celebra_corta' },
    ],
  },
  {
    id: 'L03', group: 'LUA', ages: '1–4',
    title: a(['La merienda del pez dorado', 'The goldfish snack', 'El berenar del peix daurat', 'A merenda do peixe dourado']),
    summary: a(['Acercar una pieza a la boca de Lúa, despacio, para darle de comer.', 'Bring a piece slowly to Lúa’s mouth to feed her.', 'Acostar una peça a la boca de la Lúa, a poc a poc, per donar-li menjar.', 'Achegar unha peza á boca de Lúa, amodo, para darlle de comer.']),
    cycle: cycle(
      a(['Lúa tiene antojo. Acerca un bloque por delante, muy despacio.', 'Lúa is craving a snack. Bring a block slowly up to her front.', 'La Lúa té ganes de menjar. Acosta un bloc per davant, molt a poc a poc.', 'Lúa ten antollo. Achega un bloque por diante, moi amodo.']),
      a(['¿Qué ha hecho Lúa cuando el bloque llegó a su boca?', 'What did Lúa do when the block reached her mouth?', 'Què ha fet la Lúa quan el bloc ha arribat a la seva boca?', 'Que fixo Lúa cando o bloque chegou á súa boca?']),
      a(['El niño entrega piezas desde cerca, desde lejos y por delante, sin golpear.', 'The child hands over pieces from close, from far and from the front, without bumping.', 'El nen lliura peces des de prop, des de lluny i per davant, sense cops.', 'O neno entrega pezas de preto, de lonxe e por diante, sen golpear.']),
      a(['¿La boca de Lúa está arriba en las orejas o delante en la cara?', 'Is Lúa’s mouth up by her ears or at the front of her face?', 'La boca de la Lúa és dalt a les orelles o davant a la cara?', 'A boca de Lúa está arriba nas orellas ou diante na cara?']),
      a(['Guía el codo del niño en una entrega lenta.', 'Guide the child’s elbow through a slow hand-over.', 'Guia el colze del nen en un lliurament lent.', 'Guía o cóbado do neno nunha entrega lenta.']),
      a(['Monta con cuatro bloques una bandeja y ordena la merienda por colores.', 'Build a tray with four blocks and sort the snack by colour.', 'Munta amb quatre blocs una safata i ordena el berenar per colors.', 'Monta con catro bloques unha bandexa e ordena a merenda por cores.']),
      a(['¿Cómo le das algo a alguien sin que se caiga?', 'How do you hand something to someone without dropping it?', 'Com dones una cosa a algú sense que caigui?', 'Como lle dás algo a alguén sen que caia?']),
    ),
    events: [
      { id: 'L03.ANTOJO', title: a(['Lúa espera la merienda', 'Lúa waits for her snack', 'La Lúa espera el berenar', 'Lúa agarda a merenda']), expression: 'espera_serena', mood: 1 },
      { id: 'L03.ENTREGA', title: a(['La pieza llega a su boca', 'The piece reaches her mouth', 'La peça arriba a la boca', 'A peza chega á súa boca']), expression: 'alegre', mood: 3 },
      { id: 'L03.GRACIAS', title: a(['Merienda terminada', 'Snack finished', 'Berenar acabat', 'Merenda rematada']), expression: 'gratitud' },
    ],
  },
  {
    id: 'L04', group: 'LUA', ages: '2–6',
    title: a(['El despertar sereno de Lúa', 'Lúa’s calm wake-up', 'El despertar serè de la Lúa', 'O espertar sereno de Lúa']),
    summary: a(['Quedarse tranquilo mirando a Lúa hasta que se despierta.', 'Stay calm, looking at Lúa, until she wakes up.', 'Quedar-se tranquil mirant la Lúa fins que es desperta.', 'Quedar tranquilo mirando a Lúa ata que esperta.']),
    cycle: cycle(
      a(['Lúa duerme. Quédate muy quieto mirándola y espera.', 'Lúa is asleep. Stay very still looking at her and wait.', 'La Lúa dorm. Queda’t molt quiet mirant-la i espera.', 'Lúa dorme. Quédate moi quieto mirándoa e agarda.']),
      a(['¿Qué hacemos con el cuerpo para despertarla sin asustarla?', 'What do we do with our body to wake her without scaring her?', 'Què fem amb el cos per despertar-la sense espantar-la?', 'Que facemos co corpo para espertala sen asustala?']),
      a(['El niño mira a Lúa, quieto, entre uno y tres segundos. Tú confirmas cuando lo logra.', 'The child looks at Lúa, still, for one to three seconds. You confirm when they manage it.', 'El nen mira la Lúa, quiet, entre un i tres segons. Tu ho confirmes quan ho aconsegueix.', 'O neno mira a Lúa, quieto, entre un e tres segundos. Ti confírmalo cando o logra.']),
      a(['Respira despacito, como un gato dormido…', 'Breathe slowly, like a sleeping cat…', 'Respira a poc a poc, com un gat adormit…', 'Respira amodiño, coma un gato durmido…']),
      a(['Apoya con suavidad las manos en sus hombros mientras miráis juntos a Lúa.', 'Rest your hands gently on their shoulders while you both look at Lúa.', 'Recolza suaument les mans a les seves espatlles mentre mireu junts la Lúa.', 'Apoia suavemente as mans nos seus ombros mentres mirades xuntos a Lúa.']),
      a(['Con dos baldosas lisas, haced una cama para acostar a Lúa al acabar.', 'With two smooth tiles, make a bed to put Lúa to sleep at the end.', 'Amb dues rajoles llises, feu un llit per posar a dormir la Lúa en acabar.', 'Con dúas baldosas lisas, facede unha cama para deitar a Lúa ao rematar.']),
      a(['¿Cómo te gusta que te despierten por la mañana?', 'How do you like to be woken up in the morning?', 'Com t’agrada que et despertin al matí?', 'Como che gusta que te esperten pola mañá?']),
    ),
    events: [
      { id: 'L04.DORMIDA', title: a(['Lúa duerme', 'Lúa is asleep', 'La Lúa dorm', 'Lúa dorme']), expression: 'descanso_lejos' },
      { id: 'L04.CALMA', title: a(['Mirada tranquila sostenida', 'Calm look held', 'Mirada tranquil·la sostinguda', 'Mirada tranquila mantida']), expression: 'alivio' },
      { id: 'L04.DESPIERTA', title: a(['Lúa se despierta', 'Lúa wakes up', 'La Lúa es desperta', 'Lúa esperta']), expression: 'esperanza' },
    ],
  },
  {
    id: 'L05', group: 'LUA', ages: '3–6',
    title: a(['La caricia y el ronroneo', 'The stroke and the purr', 'La carícia i el ronc', 'A aloumiño e o ronroneo']),
    summary: a(['Acariciar a Lúa con mano lenta, como una pluma, para que ronronee.', 'Stroke Lúa with a slow hand, like a feather, so she purrs.', 'Acariciar la Lúa amb mà lenta, com una ploma, perquè faci el ronc.', 'Aloumiñar a Lúa con man lenta, coma unha pluma, para que ronronee.']),
    cycle: cycle(
      a(['Acaricia despacio el lomo de Lúa y espera en silencio.', 'Stroke Lúa’s back slowly and wait in silence.', 'Acaricia a poc a poc l’esquena de la Lúa i espera en silenci.', 'Aloumiña amodo o lombo de Lúa e agarda en silencio.']),
      a(['¿Cómo se siente en los dedos cuando la acariciamos muy despacito?', 'How does it feel in our fingers when we stroke her very slowly?', 'Com se sent als dits quan l’acariciem molt a poc a poc?', 'Como se sente nos dedos cando a aloumiñamos moi amodiño?']),
      a(['El niño prueba «mano rápida como lluvia» y «mano lenta como pluma». Confirma la lenta.', 'The child tries a “fast rain hand” and a “slow feather hand”. Confirm the slow one.', 'El nen prova «mà ràpida com la pluja» i «mà lenta com una ploma». Confirma la lenta.', 'O neno proba «man rápida coma a chuvia» e «man lenta coma unha pluma». Confirma a lenta.']),
      a(['¿Con cuál de las dos manos empieza Lúa a ronronear?', 'Which of the two hands makes Lúa start purring?', 'Amb quina de les dues mans comença la Lúa a fer el ronc?', 'Con cal das dúas mans empeza Lúa a ronronear?']),
      a(['Acaricia primero el dorso de su mano a ese ritmo lento.', 'First stroke the back of their hand at that slow pace.', 'Acaricia primer el dors de la seva mà a aquest ritme lent.', 'Aloumiña primeiro o dorso da súa man a ese ritmo lento.']),
      a(['Monta con bloques un rincón de calma junto a Lúa.', 'Build a calm corner next to Lúa with blocks.', 'Munta amb blocs un racó de calma al costat de la Lúa.', 'Monta con bloques un recuncho de calma xunto a Lúa.']),
      a(['¿Qué te ayuda a ti a estar tranquilo?', 'What helps you feel calm?', 'Què t’ajuda a tu a estar tranquil?', 'Que che axuda a ti a estar tranquilo?']),
    ),
    events: [
      { id: 'L05.MANO_LENTA', title: a(['Caricia lenta', 'Slow stroke', 'Carícia lenta', 'Aloumiño lento']), expression: 'ternura', mood: 2 },
      { id: 'L05.MANO_RAPIDA', title: a(['Caricia rápida (sin reproche)', 'Fast stroke (no telling off)', 'Carícia ràpida (sense retret)', 'Aloumiño rápido (sen reproche)']), expression: 'neutra' },
      { id: 'L05.RINCON', title: a(['Rincón de calma montado', 'Calm corner built', 'Racó de calma muntat', 'Recuncho de calma montado']), expression: 'celebra_corta' },
    ],
  },
  ...AR_SET_ACTIVITIES,
];

export function arTapActivity(id: string): ArTapActivity | undefined {
  return AR_TAP_ACTIVITIES.find((x) => x.id === id);
}
