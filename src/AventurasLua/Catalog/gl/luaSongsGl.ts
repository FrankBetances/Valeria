// ============================================================================
// Aventuras con Lúa · Cancións en GALEGO
//
// Sincronizado co catálogo base: 10 cancións tradicionais coa súa letra
// tradicional e os 2 exercicios adicionais (3 exercicios en total por peza)
// con distractores que non aparecen na letra.
// ============================================================================
import type { LuaSong } from '../LuaSongsCatalog';

export interface LuaSongExerciseOverride {
  prompt?: string;
  hint?: string;
  options?: Record<string, string>;
}

export type LuaSongOverride = Partial<Omit<LuaSong, 'interactiveTask' | 'exercises'>> & {
  interactiveTask?: Partial<LuaSong['interactiveTask']>;
  exercises?: LuaSongExerciseOverride[];
};

export const LUA_SONGS_GL: Record<string, LuaSongOverride> = {
  lua_song_01: {
    title: 'Sol, solecito',
    subtitle: 'Canción tradicional · rutina da mañá',
    consigna: 'Cántaa ti ao comezar o día, amodo. Ao dicir «sol», sinalade xuntos a fiestra.',
    lyrics: [
      'Sol, solecito,',
      'caliéntame un poquito,',
      'por hoy, por mañana,',
      'por toda la semana.',
    ],
    interactiveTask: {
      title: 'Debuxa o sol sorrinte',
      description: 'Debuxa na pantalla o sol brillando e a túa cara sorrindo ao espertar.',
    },
    exercises: [
      {
        prompt: 'Que lle pedimos ao sol na canción?',
        hint: 'Na canción dicimos: caliéntame un poquito.',
        options: {
          s1_e1_a: 'Que nos quente un pouquiño',
          s1_e1_b: 'Que nos traia neve',
          s1_e1_c: 'Que nos cante pola noite',
        },
      },
      {
        prompt: 'Cando queremos a calor do sol?',
        hint: 'Escoita o final: por hoxe, por mañá, por toda a semana.',
        options: {
          s1_e2_a: 'Por toda a semana',
          s1_e2_b: 'Só nas vacacións',
          s1_e2_c: 'Só dentro do armario',
        },
      },
    ],
  },
  lua_song_02: {
    title: 'Un elefante se balanceaba',
    subtitle: 'Canción tradicional · contar do 1 ao 10',
    consigna: 'Cántaa ti e sumade un elefante en cada volta, ata dez. Toca o número cada vez que chega outro.',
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
      title: 'Conta os elefantes',
      description: 'Toca un número cada vez que chega outro elefante, do 1 ao 10.',
    },
    exercises: [
      {
        prompt: 'Onde se abaneaba o elefante?',
        hint: 'Mira a segunda liña da canción.',
        options: {
          s2_e1_a: 'Sobre a tea dunha araña',
          s2_e1_b: 'Sobre un tobogán do parque',
          s2_e1_c: 'Dentro dun barco azul',
        },
      },
      {
        prompt: 'A quen foron chamar cando viron que resistía?',
        hint: 'Cada vez súmase un elefante máis.',
        options: {
          s2_e2_a: 'A outro elefante',
          s2_e2_b: 'A unha xirafa alta',
          s2_e2_c: 'A un pato amarelo',
        },
      },
    ],
  },
  lua_song_03: {
    title: 'De colores',
    subtitle: 'Canción tradicional · as cores',
    consigna: 'Cántaa ti e sinalade cada cor na pantalla e no que teñades arredor.',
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
      title: 'Toca as cores',
      description: 'Toca cada cor: vermello, laranxa, amarelo, verde, azul e morado.',
      elements: ['Vermello', 'Laranxa', 'Amarelo', 'Verde', 'Azul', 'Morado'],
    },
    exercises: [
      {
        prompt: 'Que vemos lucir de cores na canción?',
        hint: 'Aparece no ceo cando brilla o sol despois de chover.',
        options: {
          s3_e1_a: 'O arco da vella',
          s3_e1_b: 'Un tren de madeira',
          s3_e1_c: 'Un zapato vermello',
        },
      },
      {
        prompt: 'En que estación se visten os campos de cores?',
        hint: 'É a estación na que nacen as flores.',
        options: {
          s3_e2_a: 'Na primavera',
          s3_e2_b: 'En pleno inverno',
          s3_e2_c: 'Durante a noite',
        },
      },
    ],
  },
  lua_song_04: {
    title: 'La mar estaba serena',
    subtitle: 'Canción tradicional · xogo de vogais',
    consigna: 'Cántaa ti primeiro normal. Despois escollede unha vogal e cantádea cambiando todas as vogais por esa.',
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
      title: 'Escolle a vogal',
      description: 'Toca unha vogal e cantade a canción enteira só con ela.',
    },
    exercises: [
      {
        prompt: 'Como estaba o mar ao principio da canción?',
        hint: 'Canta a primeira liña: La mar estaba...',
        options: {
          s4_e1_a: 'Serena',
          s4_e1_b: 'Durmida nunha cama',
          s4_e1_c: 'Chea de neve',
        },
      },
      {
        prompt: 'Como soa «serena» cando xogamos coa vogal i?',
        hint: 'Cambiamos todas as vogais pola i.',
        options: {
          s4_e2_a: 'Sirini',
          s4_e2_b: 'Sarana',
          s4_e2_c: 'Sorono',
        },
      },
    ],
  },
  lua_song_05: {
    title: 'Los pollitos dicen',
    subtitle: 'Canción tradicional · sons de animais',
    consigna: 'Cántaa ti e facede xuntos o «pío, pío, pío» e o xesto de acubillarse.',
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
      title: 'Toca o animal e fai o seu son',
      description: 'Toca o pitiño e a galiña e imitade como fai cada un.',
      elements: ['Pitiño', 'Galiña'],
    },
    exercises: [
      {
        prompt: 'Que busca a galiña para os pitiños?',
        hint: 'A galiña busca comida para eles.',
        options: {
          s5_e1_a: 'O millo e o trigo',
          s5_e1_b: 'Queixo e galletas',
          s5_e1_c: 'Pelotas de cores',
        },
      },
      {
        prompt: 'Onde dormen os pitiños ata o outro día?',
        hint: 'Dormen acubillados coa súa mamá galiña.',
        options: {
          s5_e2_a: 'Baixo as súas dúas ás',
          s5_e2_b: 'Dentro dunha cesta',
          s5_e2_c: 'Enriba da cadeira',
        },
      },
    ],
  },
  lua_song_06: {
    title: 'Pimpón',
    subtitle: 'Canción tradicional · lavarse',
    consigna: 'Cántaa ti mentres facedes coma Pimpón: lavar a cara e as mans con auga e xabón.',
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
      title: 'Ordena os 4 pasos',
      description: 'Ordena os 4 pasos para lavar as mans coma Pimpón.',
      elements: ['Molla as mans', 'Frota con xabón', 'Aclara', 'Sécaas'],
    },
    exercises: [
      {
        prompt: 'De que material é o boneco Pimpón?',
        hint: 'Escoita o segundo verso: muy guapo y de...',
        options: {
          s6_e1_a: 'De cartón',
          s6_e1_b: 'De la suave',
          s6_e1_c: 'De metal brillante',
        },
      },
      {
        prompt: 'Que usa Pimpón para lavar a cariña?',
        hint: 'Fai escuma para quedar moi limpo.',
        options: {
          s6_e2_a: 'Auga e xabón',
          s6_e2_b: 'Cepillo e mel',
          s6_e2_c: 'Esponxa de papel',
        },
      },
    ],
  },
  lua_song_07: {
    title: 'Cabeza, ombros, xeonllos e pés',
    subtitle: 'Canción tradicional · as partes do corpo',
    consigna: 'Cántaa ti e tocade cada parte do corpo ao nomeala. Cada volta, un pouco máis rápido.',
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
      title: 'Sinala as partes do corpo',
      description: 'Toca cabeza, ombros, xeonllos e pés.',
      elements: ['Cabeza', 'Ombros', 'Xeonllos', 'Pés'],
    },
    exercises: [
      {
        prompt: 'Que parte da cara aparece na canción?',
        hint: 'Está xusto antes do último retrouso.',
        options: {
          s7_e1_a: 'Ollos, orellas, boca e nariz',
          s7_e1_b: 'Cóbados e dedos',
          s7_e1_c: 'Zapatos e gorra',
        },
      },
      {
        prompt: 'Que parte tocamos xusto despois dos xeonllos?',
        hint: 'Cabeza, ombros, xeonllos e...',
        options: {
          s7_e2_a: 'Os pés',
          s7_e2_b: 'As mans',
          s7_e2_c: 'O pelo',
        },
      },
    ],
  },
  lua_song_08: {
    title: 'Naranja dulce',
    subtitle: 'Canción tradicional · froitas e quendas',
    consigna: 'Cántaa ti en roda, da man. Ao rematar, unha aperta.',
    lyrics: [
      'Naranja dulce,',
      'limón partido,',
      'dame un abrazo',
      'que yo te pido.',
    ],
    interactiveTask: {
      title: 'As froitas da canción',
      description: 'Toca a laranxa e o limón.',
      elements: ['Laranxa', 'Limón'],
    },
    exercises: [
      {
        prompt: 'Que dúas froitas saen na canción?',
        hint: 'Unha é doce e a outra é amarela.',
        options: {
          s8_e1_a: 'Laranxa e limón',
          s8_e1_b: 'Pera e mazá',
          s8_e1_c: 'Amorodo e plátano',
        },
      },
      {
        prompt: 'Que pedimos ao final da canción?',
        hint: 'Dámolo cos dous brazos abertos.',
        options: {
          s8_e2_a: 'Unha aperta',
          s8_e2_b: 'Un globo vermello',
          s8_e2_c: 'Unha culler limpa',
        },
      },
    ],
  },
  lua_song_09: {
    title: 'Al corro de la patata',
    subtitle: 'Canción tradicional · xogar xuntos',
    consigna: 'Cantádea en roda, da man. Pídese xogar cun «por favor» e ao rematar danse as grazas.',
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
      description: 'Pide xogar cun «Por favor…» e responde cun alegre «Moitas grazas!».',
      elements: ['«Por favor…»', '«Moitas grazas!»'],
    },
    exercises: [
      {
        prompt: 'Que comeremos na roda segundo a canción?',
        hint: 'Rima con patata na segunda liña.',
        options: {
          s9_e1_a: 'Ensalada',
          s9_e1_b: 'Torta de chocolate',
          s9_e1_c: 'Pan con mel',
        },
      },
      {
        prompt: 'Que froitas comen os señores na canción?',
        hint: 'Son as mesmas froitas cítricas de «Naranja dulce».',
        options: {
          s9_e2_a: 'Laranxas pequenas e limóns',
          s9_e2_b: 'Uvas e cereixas',
          s9_e2_c: 'Sandía e ananás',
        },
      },
    ],
  },
  lua_song_10: {
    title: 'Estrellita, ¿dónde estás?',
    subtitle: 'Canción tradicional · calma e peche',
    consigna: 'Cántaa ti baixiño para pechar a sesión, mentres recolledes os xoguetes.',
    lyrics: [
      'Estrellita, ¿dónde estás?',
      'Me pregunto qué serás.',
      'En el cielo o en el mar,',
      'un diamante de verdad.',
      'Estrellita, ¿dónde estás?',
      'Me pregunto qué serás.',
    ],
    interactiveTask: {
      title: 'Cada cousa no seu sitio',
      description: 'Toca cada obxecto para gardalo no seu sitio.',
      elements: ['Pelota → Caixa dos xoguetes', 'Conto → Andel dos libros'],
    },
    exercises: [
      {
        prompt: 'Con que comparamos a estreliña?',
        hint: 'Brilla moito no ceo ou no mar.',
        options: {
          s10_e1_a: 'Cun diamante de verdade',
          s10_e1_b: 'Cunha lámpada grande',
          s10_e1_c: 'Cunha cometa de papel',
        },
      },
      {
        prompt: 'Onde buscamos a estreliña na canción?',
        hint: 'Mira a terceira liña da letra.',
        options: {
          s10_e2_a: 'No ceo ou no mar',
          s10_e2_b: 'Na tenda ou no coche',
          s10_e2_c: 'Debaixo da mesa',
        },
      },
    ],
  },
};
