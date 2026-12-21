// ============================================================================
// Aventuras con Lúa · Contos en GALEGO
//
// Sincronizado co catálogo base: mesmo número de páxinas, ids de preguntas e
// opcións, e `suggestedAgeText` de `lua_story_01` en 2–3 anos.
// ============================================================================

export interface LuaStoryQuestionOverride {
  question?: string;
  hint?: string;
  /** id da opción → texto. Nunca `isCorrect` nin `pic`. */
  options?: Record<string, string>;
}

export interface LuaStoryOverride {
  title?: string;
  suggestedAgeText?: string;
  paragraphs?: string[];
  drawingPrompt?: string;
  /** id da pregunta → textos. */
  questions?: Record<string, LuaStoryQuestionOverride>;
  /** Por posición: as tres tarxetas de vocabulario, sen tocar a ficha. */
  newWords?: Array<{ word: string; definition: string }>;
}

export const LUA_STORIES_GL: Record<string, LuaStoryOverride> = {
  lua_story_01: {
    title: 'Coco busca a mamá',
    suggestedAgeText: '2–3 anos',
    paragraphs: [
      'Coco é un pitiño amarelo.',
      'Coco camiña e di: pío, pío!',
      'Coco busca a súa mamá.',
      'Alí está mamá galiña no niño!',
      'Mamá abrázao e son felices.',
    ],
    questions: {
      story_01_q1: {
        question: 'Que animal é Coco?',
        hint: 'Coco ten plumas e é amarelo.',
        options: { opt_pollito: 'Un pitiño amarelo', opt_perrito: 'Un can', opt_gatico: 'Un gato' },
      },
      story_01_q2: {
        question: 'Que son fai Coco?',
        hint: 'Os pitiños din pío, pío!',
        options: { opt_pio: 'Pío, pío!', opt_muu: 'Muu, muu!', opt_guau: 'Guau, guau!' },
      },
      story_01_q3: {
        question: 'A quen atopou Coco ao final?',
        hint: 'Atopou a súa mamá no niño.',
        options: { opt_mama: 'A súa mamá galiña', opt_vaca: 'A unha vaca', opt_pato: 'A un pato' },
      },
    },
    newWords: [
      { word: 'Pitiño', definition: 'A cría da galiña: pequeno, amarelo e di pío, pío!' },
      { word: 'Sol', definition: 'A estrela brillante que nos dá calor e luz durante o día.' },
      { word: 'Casa', definition: 'Lugar seguro e acolledor onde descansamos en familia.' },
    ],
    drawingPrompt: 'Debuxa a Coco xunto á súa mamá galiña baixo o sol.',
  },
  lua_story_02: {
    title: 'O gato e a pelota',
    suggestedAgeText: '2–3 anos',
    paragraphs: [
      'Mimi é un gato moi xoguetón.',
      'Roda a súa pelota azul polo patio.',
      'A pelota chega ata Toby, o can.',
      'Toby tráea movendo o rabo.',
      'Agora o gato e Toby xogan xuntos.',
    ],
    questions: {
      story_02_q1: {
        question: 'De que cor é a pelota de Mimi?',
        hint: 'A pelota é da cor do ceo.',
        options: { opt_azul: 'Azul', opt_roja: 'Vermella', opt_amarilla: 'Amarela' },
      },
      story_02_q2: {
        question: 'Quen devolveu a pelota?',
        hint: 'É un amigo que move o rabo.',
        options: { opt_toby: 'Toby, o can', opt_pato: 'Un pato', opt_rana: 'Unha ra' },
      },
      story_02_q3: {
        question: 'Que fan Mimi e Toby xuntos?',
        hint: 'Rodan o xoguete redondo polo patio.',
        options: { opt_juegan: 'Xogan coa pelota', opt_duermen: 'Dormen na cama', opt_comen: 'Comen mazá' },
      },
    },
    newWords: [
      { word: 'Gato', definition: 'Animal áxil con bigotes que fai miau.' },
      { word: 'Can', definition: 'Amigo fiel e xoguetón que move o rabo e fai guau.' },
      { word: 'Pelota', definition: 'Xoguete redondo que bota e roda para xogar en equipo.' },
    ],
    drawingPrompt: 'Debuxa a Mimi o gato e a Toby o can xogando coa pelota azul.',
  },
  lua_story_03: {
    title: 'Imos á granxa',
    suggestedAgeText: '2–3 anos',
    paragraphs: [
      'Ana visita a granxa do avó.',
      'A vaca grande di: muuu, muuu!',
      'A galiña pasea cos seus pitiños.',
      'O can move o rabo: guau, guau!',
      'Ana saúda feliz coa man.',
    ],
    questions: {
      story_03_q1: {
        question: 'A onde foi Ana de visita?',
        hint: 'Alí viven a vaca, a galiña e o can.',
        options: { opt_granja: 'Á granxa do avó', opt_playa: 'Á praia', opt_escuela: 'Á montaña' },
      },
      story_03_q2: {
        question: 'Que son fai a vaca?',
        hint: 'Xuntamos os beizos e dicimos muuu!',
        options: { opt_muuu: 'Muuu, muuu!', opt_miau: 'Miau, miau!', opt_kikiriki: 'Pío, pío!' },
      },
      story_03_q3: {
        question: 'Como saudou Ana os animais?',
        hint: 'Levantou a man para dicir ola.',
        options: { opt_mano: 'Saudando coa man', opt_corriendo: 'Correndo moi rápido', opt_escondida: 'Durmindo na casa' },
      },
    },
    newWords: [
      { word: 'Vaca', definition: 'Animal que vive no campo, come herba fresca e dá leite.' },
      { word: 'Galiña', definition: 'Ave que vive na granxa e pasea cos seus pitiños.' },
      { word: 'Can', definition: 'Compañeiro leal que saúda alegre cando chegamos.' },
    ],
    drawingPrompt: 'Debuxa a granxa coa vaca, a galiña e o can saudando a Ana.',
  },
  lua_story_04: {
    title: 'A árbore que quería flores',
    suggestedAgeText: '3–4 anos',
    paragraphs: [
      'No patio da escola medraba unha árbore pequena.',
      'A árbore miraba as árbores grandes e quería ter flores.',
      'O sol dáballe calor cada mañá e a chuvia mollaba as súas raíces.',
      'Día tras día, a árbore estirou as pólas verdes cara ao ceo.',
      'Unha mañá de primavera, agromaron moitas flores rosadas!',
      'As bolboretas e as abellas viñeron visitar a árbore feliz.',
    ],
    questions: {
      story_04_q1: {
        question: 'Onde medraba a árbore pequena?',
        hint: 'Medraba onde os nenos xogan no patio.',
        options: { opt_patio: 'No patio da escola', opt_maceta: 'Nunha maceta dentro da casa', opt_orilla: 'Á beira do mar' },
      },
      story_04_q2: {
        question: 'Que axudou a árbore a medrar?',
        hint: 'As plantas precisan auga e luz do sol.',
        options: { opt_sol_lluvia: 'A calor do sol e a chuvia', opt_nieve: 'O vento frío e a neve', opt_sombra: 'A escuridade da noite' },
      },
      story_04_q3: {
        question: 'Quen visitou a árbore cando floreceu?',
        hint: 'Son amigos con ás que buscan flores.',
        options: { opt_mariposas_abejas: 'As bolboretas e as abellas', opt_peces: 'Os peixes do río', opt_osos: 'Dous osos grandes' },
      },
    },
    newWords: [
      { word: 'Árbore', definition: 'Planta alta con tronco forte de madeira e pólas cheas de follas.' },
      { word: 'Flor', definition: 'Parte colorida e recendente que agroma nas plantas.' },
      { word: 'Primavera', definition: 'Estación do ano chea de luz na que a natureza florece.' },
    ],
    drawingPrompt: 'Debuxa a árbore chea de flores rosadas rodeada de bolboretas.',
  },
  lua_story_05: {
    title: 'Un día de froitas',
    suggestedAgeText: '3–4 anos',
    paragraphs: [
      'Mía foi á praza coa súa avoa para mercar froita.',
      'Primeiro escolleron unha mazá vermella e moi brillante.',
      'Despois atoparon uvas moradas e unha cesta de amorodos doces.',
      'Na casa, as dúas lavaron a froita con auga limpa.',
      'Logo cortaron a froita en anacos para facer unha ensalada.',
      'Toda a familia merendou xunta e contou historias na mesa.',
    ],
    questions: {
      story_05_q1: {
        question: 'A onde foi Mía coa súa avoa?',
        hint: 'Foron ao lugar onde venden froita fresca.',
        options: { opt_mercado: 'Á praza a mercar froita', opt_parque: 'Ao parque a xogar', opt_cine: 'Ao cine a ver unha película' },
      },
      story_05_q2: {
        question: 'Que froitas mercaron na praza?',
        hint: 'Unha era vermella e redonda, e outras moradas en acio.',
        options: { opt_frutas_correctas: 'Mazá, amorodos e uvas', opt_comida_rapida: 'Patacas fritas e refresco', opt_verduras: 'Cenoria e cebola' },
      },
      story_05_q3: {
        question: 'Que fixo a familia ao final?',
        hint: 'Compartiron a merenda arredor da mesa.',
        options: { opt_familia_junta: 'Comeron xuntos a ensalada e contaron historias', opt_salieron_correr: 'Saíron correndo sen merendar', opt_durmieron: 'Foron durmir sen falar' },
      },
    },
    newWords: [
      { word: 'Mazá', definition: 'Froita crocante e deliciosa, de pel vermella ou verde.' },
      { word: 'Uvas', definition: 'Pequenas froitas zumarentas que medran xuntas en acios.' },
      { word: 'Amorodos', definition: 'Froitas doces de cor vermella viva con follas verdes.' },
    ],
    drawingPrompt: 'Debuxa unha cunca con anacos de mazá, amorodos e uvas para a ensalada.',
  },
  lua_story_06: {
    title: 'A casiña de area',
    suggestedAgeText: '4–5 anos',
    paragraphs: [
      'Sofía e a súa familia pasaron a tarde na praia.',
      'Levaron caldeiros e pas para facer unha casiña de area.',
      'Sofía buscou cunchas de moitas cores na beira.',
      'Puxo as cunchas nas paredes e no teito da casiña.',
      'As ondas suaves chegaban amodo e mollaban a area fresca.',
      'Ao caer o sol, o ceo pintouse de dourado e laranxa, e fixeron unha foto.',
    ],
    questions: {
      story_06_q1: {
        question: 'Que construíu a familia de Sofía na beira?',
        hint: 'Usaron caldeiros e pas na area.',
        options: { opt_casita_arena: 'Unha casiña de area', opt_barco_madera: 'Un barco de madeira', opt_puente_piedra: 'Unha ponte de pedras' },
      },
      story_06_q2: {
        question: 'Con que decorou Sofía as paredes da casiña?',
        hint: 'Buscounas na beira xunto á auga.',
        options: { opt_conchas: 'Con cunchas mariñas de cores', opt_hojas_secas: 'Con follas secas', opt_pintura: 'Con pintura de témpera' },
      },
      story_06_q3: {
        question: 'De que cor se pintou o ceo ao caer o sol?',
        hint: 'Son as cores cálidas do serán.',
        options: { opt_naranja: 'De dourado e laranxa', opt_verde: 'De verde brillante', opt_negro: 'De negro escuro con chuvia' },
      },
    },
    newWords: [
      { word: 'Onda', definition: 'Movemento ondulante da auga do mar que chega á beira.' },
      { word: 'Cuncha', definition: 'Casca dura e brillante que protexe os moluscos do mar.' },
      { word: 'Praia', definition: 'Beira de mar ou río cuberta de area limpa.' },
    ],
    drawingPrompt: 'Debuxa a casiña de area decorada con cunchas fronte ás ondas e ao serán.',
  },
  lua_story_07: {
    title: 'O peixiño e os seus amigos novos',
    suggestedAgeText: '4–5 anos',
    paragraphs: [
      'Nemi era un peixiño azul que vivía nun arrecife.',
      'O arrecife estaba cheo de corais de moitas cores.',
      'Un día Nemi viu unha estrela de mar dourada.',
      'Xunto ás rochas tamén xogaba un caranguexo simpático.',
      'Os tres inventaron un xogo: agocharse detrás das cunchas.',
      'Cada un contaba e despois buscaba os amigos por quendas.',
      'Desde entón nadan e xogan xuntos todas as mañás.',
    ],
    questions: {
      story_07_q1: {
        question: 'De que cor era o peixiño Nemi?',
        hint: 'Era da cor do mar e do ceo.',
        options: { opt_pez_azul: 'Azul', opt_pez_rojo: 'Vermello escuro', opt_pez_verde: 'Verde raiado' },
      },
      story_07_q2: {
        question: 'A quen coñeceu Nemi no arrecife?',
        hint: 'Un ten forma de estrela e outro camiña polas rochas.',
        options: { opt_estrella_cangrejo: 'A unha estrela de mar e un caranguexo', opt_tiburon: 'A un tiburón grande', opt_gaviota: 'A unha gaivota' },
      },
      story_07_q3: {
        question: 'A que xogaban os tres amigos?',
        hint: 'Agochábanse detrás das cunchas.',
        options: { opt_esconderse: 'A agocharse e atoparse por quendas', opt_carreras: 'A saltar fóra da auga', opt_pelear: 'A quitarse os xoguetes' },
      },
    },
    newWords: [
      { word: 'Peixe', definition: 'Animal acuático con aletas e escamas que nada na auga.' },
      { word: 'Arrecife', definition: 'Lugar submarino de corais e pedras onde viven moitos peixes.' },
      { word: 'Estrela de mar', definition: 'Animal mariño con forma de estrela de cinco puntas.' },
    ],
    drawingPrompt: 'Debuxa a Nemi o peixiño azul xogando ao agocho coa estrela e o caranguexo.',
  },
  lua_story_08: {
    title: 'As estrelas do ceo',
    suggestedAgeText: '5–7 anos',
    paragraphs: [
      'Era unha noite despexada e tranquila de verán.',
      'O avó de Iván sacou dúas cadeiras ao xardín para mirar o ceo.',
      'As luces da casa apagáronse para ver mellor as estrelas.',
      '—Mira alá arriba, esa estrela brilla moito —dixo o avó sinalando.',
      'Iván empezou a contar as estrelas que atopaba unha por unha.',
      'Mentres contaban, o avó contoulle historias bonitas sobre a lúa.',
      'Iván pensou no grande que é o universo e o ben que estaba co seu avó.',
      'Antes de entrar a durmir, pechou os ollos e pediu un desexo á estrela máis brillante.',
    ],
    questions: {
      story_08_q1: {
        question: 'Quen acompañou a Iván a mirar as estrelas?',
        hint: 'Sacou dúas cadeiras ao xardín e contoulle historias.',
        options: { opt_abuelo_ivan: 'O seu avó', opt_maestro: 'O seu mestre', opt_vecino: 'Un veciño descoñecido' },
      },
      story_08_q2: {
        question: 'De que falaron mentres miraban a noite?',
        hint: 'Miraban cara arriba, cara ao ceo nocturno.',
        options: { opt_universo: 'Do universo e de historias sobre a lúa', opt_tareas: 'De deberes de matemáticas', opt_autobuses: 'De horarios de trens' },
      },
      story_08_q3: {
        question: 'Que fixo Iván antes de entrar a durmir?',
        hint: 'Pechou os ollos e pensou en algo bonito.',
        options: { opt_pidio_deseo: 'Pediu un desexo mirando a estrela máis brillante', opt_lloro: 'Enfadouse co seu avó', opt_rompio_silla: 'Deixou as cadeiras baixo a chuvia' },
      },
    },
    newWords: [
      { word: 'Estrela', definition: 'Astro con luz propia que brilla no ceo nocturno.' },
      { word: 'Lúa', definition: 'Satélite natural da Terra que ilumina as nosas noites.' },
      { word: 'Amigos', definition: 'Persoas queridas coas que compartimos confianza e momentos felices.' },
    ],
    drawingPrompt: 'Debuxa a Iván e ao seu avó mirando o ceo nocturno cheo de estrelas brillantes.',
  },
  lua_story_09: {
    title: 'O xardín de bolboretas',
    suggestedAgeText: '5–7 anos',
    paragraphs: [
      'Na escola de Valentina, a mestra tivo unha gran idea.',
      'Propuxo crear un xardín de flores para convidar as bolboretas.',
      'Cada neno preparou a terra e plantou unha semente diferente.',
      'Todos prometeron regar as plantas con coidado cada día.',
      'Durante varias semanas agardaron con paciencia e miraron medrar os gromos.',
      'As pequenas follas verdes fixéronse máis fortes grazas ao sol e á auga.',
      'Unha mañá, o patio encheuse de flores amarelas, vermellas e violetas.',
      'As bolboretas chegaron a voar entre os pétalos e a clase celebrou o «Día das Bolboretas».',
    ],
    questions: {
      story_09_q1: {
        question: 'Que propuxo a mestra de Valentina á clase?',
        hint: 'Querían encher o patio de flores e cores.',
        options: { opt_jardin_mariposas: 'Plantar flores para crear un xardín de bolboretas', opt_construir_piscina: 'Construír unha piscina grande', opt_pintar_coches: 'Pintar coches de xoguete' },
      },
      story_09_q2: {
        question: 'Que fixeron os nenos durante varias semanas?',
        hint: 'Coidáronas cada día mentres medraban.',
        options: { opt_regar_cuidar: 'Regaron e coidaron os gromos con paciencia', opt_olvidaron: 'Esquecéronse das sementes', opt_arrancaron: 'Arrincaron as follas verdes' },
      },
      story_09_q3: {
        question: 'Por que estaban todos tan orgullosos ao final?',
        hint: 'Cada neno axudou a coidar a súa semente.',
        options: { opt_trabajo_equipo: 'Polo xardín que lograron traballando en equipo', opt_ganaron_dinero: 'Porque gañaron diñeiro', opt_comieron_dulces: 'Porque non foron á clase' },
      },
    },
    newWords: [
      { word: 'Semente', definition: 'Gran do que nace e se desenvolve unha planta nova.' },
      { word: 'Paciencia', definition: 'Capacidade de agardar con calma mentres as cousas medran.' },
      { word: 'Equipo', definition: 'Grupo de persoas que colaboran unidas cun obxectivo común.' },
    ],
    drawingPrompt: 'Debuxa o xardín florecido con bolboretas de moitas cores e os nenos celebrando.',
  },
  lua_story_10: {
    title: 'O equipo que coidou a praia',
    suggestedAgeText: '7–10 anos',
    paragraphs: [
      'Un grupo de amigos do barrio foi pasar o día á praia.',
      'Ao chegar, viron botellas de plástico e papeis sobre a area.',
      'Decidiron formar un equipo para limpar xuntos a beira.',
      'Puxeron luvas e levaron bolsas grandes para recoller o lixo.',
      'Cada amigo revisou unha parte da praia e separou os plásticos.',
      'Entre a area limpa tamén atoparon cunchas e caramuxos bonitos.',
      'Ao final da tarde, a praia quedou limpa e brillante baixo o sol.',
      'Comeron froita xuntos para celebralo e quedaron en volver cada mes para coidala.',
    ],
    questions: {
      story_10_q1: {
        question: 'Que decidiron facer os amigos ao ver lixo na area?',
        hint: 'Puxeron luvas e levaron bolsas.',
        options: { opt_jornada_limpieza: 'Formar un equipo para limpar a praia', opt_torneo_futbol: 'Facer un torneo de fútbol', opt_vender_comida: 'Vender refrescos na beira' },
      },
      story_10_q2: {
        question: 'Ademais de recoller lixo, que atoparon na area?',
        hint: 'Eran tesouros do mar.',
        options: { opt_caracolas_conchas: 'Cunchas e caramuxos bonitos', opt_monedas_oro: 'Moedas de ouro enterradas', opt_juguetes_rotos: 'Xoguetes con pilas' },
      },
      story_10_q3: {
        question: 'Que acordou o grupo para o futuro?',
        hint: 'Querían manter a praia sempre limpa.',
        options: { opt_compromiso_mensual: 'Volver cada mes para coidar a praia', opt_no_volver: 'Non volver nunca máis á praia', opt_cobrar_entrada: 'Cobrar entrada aos visitantes' },
      },
    },
    newWords: [
      { word: 'Equipo', definition: 'Grupo de persoas que se axudan para lograr algo xuntos.' },
      { word: 'Praia', definition: 'Beira do mar cuberta de area.' },
      { word: 'Coidar', definition: 'Protexer e manter limpo un lugar que nos gusta.' },
    ],
    drawingPrompt: 'Debuxa a praia limpia e brillante co grupo de amigos comendo froita.',
  },
};
