// ============================================================================
// Valeria+ · Catálogo de cadeas de INTERFACE · Galego (gl-ES)
//
// Tipado contra o catálogo base en castelán (src/i18n/strings.es.ts): calquera
// clave engadida alí e ausente aquí rompe `npm run typecheck`. É deliberado —
// unha cadea que falta ten que romper a compilación, nunca aparecer en branco
// na tableta dunha familia.
//
// POR QUE EXISTE (set/2026). O galego era desde xullo de 2026 a variedade de
// terapia MELLOR cuberta —banco clínico completo nos oito bloques e voz
// neuronal propia (Celtia, Proxecto Nós)— e a única lingua cooficial SEN
// interface. Iso significaba que no hospital onde se pilota a app, en Lugo,
// Celtia faláballe en galego ao neno mentres a logopeda e a familia lían os
// botóns en castelán; e que o catalán, sen hospital, si tiña a app enteira na
// súa lingua. Esa asimetría non se sostiña nin clínica nin institucionalmente.
//
// Criterio de lingua: galego normativo da RAG (acordo ortográfico de 2003).
//   · «neno / nena», «persoa coidadora» ou «adulto acompañante»; «titor» só
//     no sentido legal da ficha.
//   · Terminoloxía clínica: «hipoacusia», «audiófono», «implante coclear»,
//     «pares mínimos», «logopeda», «xordeira».
//   · Segunda persoa de confianza (ti), como no castelán da app.
//   · Sen castelanismos de bulto: «axustes» (non «ajustes»), «gardar» (non
//     «guardar»), «pechar», «amosar», «obxectivo», «exercicio», «suxestión».
//   · Maiúscula só ao principio en botóns, títulos e mensaxes.
//
// ✅ AVALIADO E VALIDADO POR ACOPROS (comunicado por Frank o 6/9/2026), que é
// a mesma dobre validación que se lle esixiu ao inglés (logopeda de Howard) e
// ao catalán (Maria, Barcelona), e a mesma casa que validou o banco clínico
// galego en xullo de 2026.
//
// As cadeas LOCUTADAS non viven aquí (ver a cabeceira de strings.es.ts): van
// nos bancos por variedade, porque o corpus de voz enuméraas para pre-xerar o
// seu audio con Celtia.
// ============================================================================
import { UiStrings } from './strings.es';

export const GL: UiStrings = {
  common: {
    continue: 'Continuar',
    back: 'Atrás',
    cancel: 'Cancelar',
    save: 'Gardar',
    close: 'Pechar',
    accept: 'Aceptar',
    loading: 'Cargando…',
    qrTooLong: 'Resumo demasiado longo para o QR',
  },

  // [v11] Etiquetas da barra de lapelas inferior. OLLO: son etiquetas VISIBLES,
  // non nomes de ruta. Os nomes de ruta internos non se traducen nin se
  // renomean, porque a telemetría do piloto indexa por nome de ruta.
  tabs: {
    therapies: 'Exercicios',
    academy: 'Academy',
    settings: 'Axustes',
    therapiesA11y: 'Exercicios. Bloques de exercicios para practicar ou recomendar.',
    academyA11y: 'Academy. Formación para o adulto coidador.',
    settingsA11y: 'Axustes. Lembranzas, voz, idioma e acceso profesional.',
  },

  welcome: {
    tagline: 'Entende a súa linguaxe, practica na casa. Lúa acompáñavos.',
    sub: 'Primeiro fórmaste, despois practicades xuntos na casa. Valeria rexistra o progreso.',
    start: 'Comezar',
    trust: 'Os datos non saen do dispositivo · RXPD / HIPAA',
  },
  luaIntro: {
    title: 'Coñece a Lúa',
    sub: 'A mascota física que vos acompaña e anima en cada sesión de práctica.',
    deviceAlt: 'Lúa, a gata de Valeria, na pantalla do seu aparello',
    request: 'Quero unha Lúa',
    who: 'Quen vai practicar hoxe?',
    newPatient: 'Perfil novo',
    newPatientSub: 'Crear unha ficha desde cero',
    existing: 'Xa teño un perfil',
    existingSub: 'Abrir unha ficha da lista',
  },

  credits: {
    kicker: 'Proxecto desenvolvido por',
    authorRole: 'Otorrinolaringólogo infantil',
    collaborators: 'En colaboración con',
    acoprosDesc: 'Asociación de Colaboración e Promoción do Xordo',
    quisqueyaDesc: 'Práctica da linguaxe',
    recognition: 'Recoñecemento',
    qualitySeal: 'Selo de Calidade',
    qualitySealDesc: 'ITEMAS · Instituto de Salud Carlos III · 2024',
    voiceCredit:
      'Voz neuronal en castelán: «Sharvard» (Piper · rhasspy/piper-voices). '
      + 'En galego: «Celtia» · Proxecto Nós. '
      + 'Euskaraz: HiTZ-TTS · ILENIA/NEL-GAITU (UPV/EHU · Aholab). '
      + 'In English: «LJSpeech» (Piper · rhasspy/piper-voices, MIT), '
      + 'a partir de gravacións de LibriVox en dominio público.',
    arCredit:
      'Realidade Aumentada: seguimento facial con MediaPipe Tasks (Google, Apache 2.0) '
      + 'e escena 3D con Filament (Google, Apache 2.0), ambos executándose integramente '
      + 'no dispositivo. Modelos 3D xerados para o proxecto e liberados en CC0.',
  },

  patientSelect: {
    title: 'Selecciona un perfil',
    subtitle: (n: number): string =>
      n === 0 ? 'Continúa onde o deixaches'
        : n === 1 ? '1 perfil rexistrado neste dispositivo'
          : `${n} perfís rexistrados neste dispositivo`,
    emptyTitle: 'Aínda non hai perfís',
    emptyBody: 'Rexistra o teu primeiro perfil para empezar a recomendar exercicios.',
    newPatient: 'Rexistrar perfil novo',
    patientFallback: 'Perfil',
    noDiagnosis: 'Sen observación rexistrada',
    privacy: 'Perfís almacenados e cifrados neste dispositivo.',
  },

  // OLLO coas tres listas de opcións (xénero, vínculo, patoloxía): o que se
  // GARDA é o literal castelán, porque outras partes da app o len para enrutar.
  // Aquí só se traduce a ETIQUETA que se pinta.
  ficha: {
    title: 'Ficha de Rexistro',
    subtitle: 'Datos do neno',

    sectionChild: 'Neno / Nena',
    sectionCaregiver: 'Titor / Coidador',
    sectionDiagnosis: 'Observación e equipo',

    fullName: 'Nome e apelidos',
    fullNamePlaceholder: 'Nome do neno',
    birthDate: 'Data de nacemento',
    birthDatePlaceholder: 'DD / MM / AAAA',
    gender: 'Xénero',

    caregiverName: 'Nome completo',
    caregiverNamePlaceholder: 'Nome do titor',
    relationship: 'Vínculo familiar',
    relationshipPlaceholder: 'Selecciona o vínculo…',
    email: 'Correo electrónico',
    emailPlaceholder: 'titor@correo.com',
    phone: 'Teléfono / WhatsApp',
    phoneHint: 'Usarase para enviar os informes clínicos.',
    phonePlaceholder: 'Ex. 600 123 456',

    therapyLanguage: 'Lingua da práctica',
    therapyLanguageHint: 'Aplicarase ao seleccionar este perfil. Sen elixir, mantense a da app.',

    glDialect: 'Variedade do galego',
    glDialectHint: 'No occidente (costa da Coruña e Pontevedra) sesease. Se o elixes, o par casa / caza sae do banco e o micrófono deixa de contar o seseo como erro.',
    glDialectDistincion: 'Distingue s / z',
    glDialectSeseo: 'Sesea',

    pathology: 'Motivo de consulta',
    pathologyPlaceholder: 'Selecciona unha patoloxía…',
    prescriber: 'Médico que recomenda (ORL / Pediatra)',
    prescriberPlaceholder: 'Dr./Dra. …',
    therapist: 'Logopeda asignado',
    therapistPlaceholder: 'Nome do logopeda',

    required: 'Este campo é obrigatorio.',
    invalidEmail: 'Introduce un correo válido.',
    saved: 'Ficha gardada neste dispositivo. Non sae de aquí.',
    save: 'Gardar ficha',
    continueToAcademy: 'Empezar pola formación →',
    footer: 'Todo queda no dispositivo: sen servidor nin contas · cumpre o RXPD / HIPAA.',

    // id almacenado (castelán, inmutable) → etiqueta visible
    genderLabel: (id: string): string =>
      id === 'Niña' ? 'Nena'
        : id === 'Niño' ? 'Neno'
          : id === 'Otro' ? 'Outro'
            : id,
    relationshipLabel: (id: string): string =>
      id === 'Madre' ? 'Nai'
        : id === 'Padre' ? 'Pai'
          : id === 'Tutor legal' ? 'Titor/a legal'
            : id === 'Logopeda' ? 'Logopeda'
              : id,
    pathologyLabel: (id: string): string =>
      id === 'Hipoacusia con Implante Coclear' ? 'Hipoacusia con implante coclear'
        : id === 'Hipoacusia con Audífono' ? 'Hipoacusia con audiófono'
          : id === 'Hipoacusia sin Audífono' ? 'Hipoacusia sen audiófono'
            : id === 'Trastorno Específico del Lenguaje' ? 'Trastorno do desenvolvemento da linguaxe (TDL)'
              : id === 'Retraso Simple del Lenguaje' ? 'Atraso simple da linguaxe'
                : id === 'Trastorno del Espectro Autista (TEA)' ? 'Trastorno do espectro autista (TEA)'
                  : id === 'Dislalia' ? 'Dislalia'
                    : id === 'Otros' ? 'Outros'
                      : id,
  },

  // Hub de bloques + lista prescribible. O que NON se traduce aquí: o nome, a
  // categoría e a idade de cada exercicio saen do banco de contido terapéutico
  // (valeriaExerciseBank), que se localiza por VARIEDADE, non por interface.
  hub: {
    kickerPractice: 'PRÁCTICA DE MESA',
    title: 'Exercicios',
    subtitle: 'Escolle que queres practicar hoxe',
    sectionStart: 'Para comezar',
    sectionSpeech: 'Fala e linguaxe',
    sectionReading: 'Lectura e escritura',
    sectionBuild: 'Construír e explorar',
    streak: (n: number): string => `${n} ${n === 1 ? 'día de racha' : 'días de racha'}`,
    level: (n: number, name: string): string => `Nivel ${n} · ${name}`,
    sectionTraining: 'A TÚA FORMACIÓN',
    sectionBlocks: 'BLOQUES DE EXERCICIOS',

    pairsTitle: 'Pares de sons',
    pairsSub: 'Dislalias: rotacismo, sigmatismo e máis, con xogo de voz.',
    pairsBrief: 'Contrastes de son para dislalias.',
    pairsA11y: 'Practicar pares mínimos para dislalias',
    semanticTitle: 'Vocabulario',
    semanticSub: 'Escenarios diarios, progresión léxica e contrastes con acción física.',
    semanticBrief: 'Vocabulario e frases do día a día.',
    semanticA11y: 'Practicar expansión semántica e progresión léxica',
    hearingTitle: 'Audición',
    hearingSub: 'Inspirado no protocolo ACOPROS: sons, vocabulario, frases e uso social, organizado por idades.',
    hearingBrief: 'Detectar, discriminar e recoñecer.',
    hearingA11y: 'Abrir exercicios de audición',
    languageTitle: 'Linguaxe',
    languageSub: 'Protocolo familiar: atención conxunta, imitación, comprensión e máis.',
    languageBrief: 'Atención conxunta e comprensión.',
    languageA11y: 'Abrir exercicios de linguaxe',
    autismTitle: 'TEA',
    autismSub: 'Acompañamento comunicativo e espera estruturada: atención conxunta triangulada, reparación comunicativa e flexibilidade. Retos lúdicos sempre manuais.',
    autismBrief: 'Pragmática e flexibilidade social.',
    autismA11y: 'Abrir exercicios do módulo TEA',
    dyslexiaTitle: 'Dislexia',
    dyslexiaSub: 'Conciencia fonolóxica, síntese fonémica, pseudopalabras e rastrexo de letras xiradas (b/d, p/q).',
    dyslexiaBrief: 'Conciencia fonolóxica e lectura.',
    dyslexiaA11y: 'Abrir exercicios do módulo Dislexia',
    arTitle: 'Realidade Aumentada',
    arSub: 'Xestos coa cámara e xogo cos sets de Constrúe con Lúa, con Lúa ou sen ela.',
    arBrief: 'Sets e Lúa, con cámara ou sen ela.',
    arA11y: (n: number): string => `Abrir o bloque de realidade aumentada, ${n} exercicios`,
    sensoryTitle: 'Adaptación a sons',
    sensorySub: 'Familiarización auditiva gradual, modulación e anticipación visual ante sons cotiáns.',
    sensoryBrief: 'Anticipación e tolerancia a sons.',
    sensoryA11y: (n: number): string => `Abrir exercicios de integración sensorial auditiva, ${n} actividades`,
    sensoryBadge: (n: number): string => `${n} actividades`,

    // Encerado Máxico · Grafomotricidade e Escritura.
    writingTitle: 'Grafomotricidade',
    writingSub: 'Trazo guiado con pauta Montessori e control da orde para evitar a inversión b / d.',
    writingBrief: 'Trazo guiado e letras críticas.',
    writingA11y: (n: number): string => `Abrir o encerado máxico de Lúa, ${n} trazos guiados`,
    writingBadge: (n: number): string => `${n} trazos`,

    luaTitle: 'Aventuras con Lúa',
    luaSub: 'Banco interactivo de linguaxe, contos, cancións e imprimibles por idade (0 a 10 anos).',
    luaBrief: 'Linguaxe, contos e cancións.',
    luaA11y: (n: number): string => `Abrir Aventuras con Lúa, ${n} actividades interactivas`,
    luaBadge: (n: number): string => `${n} act.`,

    statStreakUnit: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),
    pairsBadge: (n: number): string => `${n} pares`,
    semanticBadge: (n: number): string => `${n} escenarios`,
    therapiesBadge: (n: number): string => `${n} exercicios`,
    activeBadge: (n: number): string => `${n} activas`,

    remindersTitle: 'Lembranzas de sesión',
    remindersOff: 'Avisos na pantalla de bloqueo para non perder a racha. Ti elixes en que franxas, dunha a catro.',
    remindersPickHint: 'Elixe abaixo as franxas que queiras.',
    remindersNone: 'Sen avisos: non chegará ningunha notificación.',
    remindersSummary: (n: number, hours: string): string =>
      n === 1
        ? `1 aviso ao día (${hours}) na pantalla de bloqueo.`
        : `${n} avisos ao día (${hours}) na pantalla de bloqueo.`,
    remindersOn: (summary: string): string => `Lembranzas activadas: ${summary} 🔔`,
    remindersDisabled: 'Lembranzas desactivadas.',
    remindersNoPermission: 'Non se puido activar: concede o permiso de notificacións ao sistema.',
    remindersNoSchedule: 'Non se puido programar: concede o permiso de notificacións ao sistema.',
    remindersNoSlots: 'Sen franxas activas: lembranzas desactivadas.',
    // id de franxa (inmutable) → etiqueta e descrición visibles
    slotLabel: (id: string, hour: number): string => {
      const name = id === 'manana' ? 'Mañá' : id === 'mediodia' ? 'Mediodía' : id === 'tarde' ? 'Tarde' : 'Noite';
      return `${name} · ${hour}:00`;
    },
    slotHint: (id: string): string =>
      id === 'manana' ? 'Convite á sesión do día.'
        : id === 'mediodia' ? 'Lembranza curta a media xornada.'
          : id === 'tarde' ? 'Última chamada para non perder a racha.'
            : 'Consello para o adulto, non aviso de xogo.',

    proAccessTitle: 'Acceso Profesional',
    proAccessSub: 'Exportar evidencia de usabilidade do piloto (PIN do logopeda).',
    proAccessA11y: 'Acceso profesional: exportar evidencia de usabilidade',
    proPinSubtitle: 'Introduce o PIN do logopeda para exportar a evidencia de usabilidade do piloto.',
    proUnlocked: 'Modo profesional desbloqueado.',

    backToBlocks: 'Bloques',
    tabHearing: '👂 Audición',
    tabLanguage: '💬 Linguaxe',
    tabAutism: '🧠 TEA',
    tabDyslexia: '📖 Dislexia',
    protocolHearing: 'PROTOCOLO ACOPROS · AUDICIÓN',
    protocolLanguage: 'PROTOCOLO FAMILIAR · LINGUAXE',
    protocolAutism: 'ACOMPAÑAMENTO COMUNICATIVO · ESPERA ESTRUTURADA',
    protocolDyslexia: 'PROTOCOLO DISLEXIA · FONOLOXÍA E ACCESO LÉXICO',

    editingOn: 'Edición profesional habilitada',
    editingOff: 'Modo Familia · só lectura',
    blockChip: (total: number, prescribed: number): string => `${total} exercicios · ${prescribed} recomendados`,
    fullSession: 'Sesión completa',
    fullSessionSub: (n: number): string => `Os ${n} exercicios recomendados seguidos, con pausas de movemento`,
    fullSessionA11y: (n: number): string => `Practicar os ${n} exercicios recomendados seguidos`,
    prescribedCount: (n: number): string => `${n} recomendados`,
    practiceA11y: (name: string): string => `Practicar ${name}`,
    otherAges: 'Outras',

    refHearing:
      'Actividades inspiradas nos materiais de práctica auditiva de ACOPROS '
      + '(Asociación Coruñesa de Promoción do Xordo), organizadas en 4 áreas: sons, '
      + 'vocabulario, frases e uso social. As idades son orientativas: empeza polas da '
      + 'idade do teu pequeno e deixa que o logopeda axuste a configuración profesional.',
    refAutism:
      'Acompañamento comunicativo e espera estruturada: a app orquestra as continxencias, pero a carga (quebra '
      + 'pragmática, ruído, gata distractora) SEMPRE a acciona o adulto desde o Panel do '
      + 'Adulto e é reversible ao instante. A app nunca interrompe nin axusta nada soa, e '
      + 'o veredicto clínico é sempre teu e do teu logopeda.',
    refDyslexia:
      'Batería de conciencia fonolóxica e acceso léxico. A validación por voz respecta a '
      + 'fala de cada variedade (en dominicano, o seseo ou o s aspirado NUNCA contan '
      + 'como erro) e a Criba de Pseudopalabras corta en 5 ensaios con pausa de descarga.',

    protocolCardOpen: 'Ver a ficha do protocolo',
    protocolCardClose: 'Agochar a ficha',
    notPrescribed: 'Non recomendado',
    prescribedOf: (active: number, total: number): string => `${active} de ${total} recomendadas`,
    savePrescription: 'Gardar Configuración profesional',
    savedPrescription: (n: number): string => `Configuración profesional gardada · ${n} exercicios activos.`,
    saveHelper: 'A selección gárdase no dispositivo e a edición bloquéase de novo.',
    lockedHint: 'Modo Familia · só o logopeda pode modificar a configuración profesional.',

    teaConsentTitle: 'Antes de empezar con TEA',
    teaConsentBreak: 'Quebra Pragmática',
    teaConsentBody1: 'Este módulo inclúe a ',
    teaConsentBody2:
      ': un exercicio no que TI conxelas a app a propósito (unha orde absurda ou un '
      + 'silencio) para observar como o teu pequeno repara a comunicación. Pode xerarlle unha '
      + 'frustración breve e controlada — é o obxectivo clínico, recomendado polo voso logopeda.',
    teaConsentItem1: '✋ O reto lúdico lánzalo sempre ti, desde o Panel do Adulto.',
    teaConsentItem2: '↩️ É reversible ao instante: un toque e a app volve á normalidade.',
    teaConsentItem3: '🚫 A app nunca interrompe, sobe a dificultade nin decide soa.',
    teaConsentItem4: '🛑 Se o teu pequeno se desborda, para: non hai ningún mínimo que cumprir.',
    teaConsentAccept: 'Enténdoo e acepto o encadre',
    teaConsentAcceptA11y: 'Aceptar o encadre e entrar no módulo TEA',
    teaConsentLater: 'Agora non',

    // Nomes de nivel da gamificación (valeriaGamification dáos en castelán; o
    // índice é estable, o nome non).
    levelNameByIndex: (i: number): string =>
      ['Gatiña', 'Gata Curiosa', 'Gata Xoguetona', 'Gata Valente',
        'Gata Exploradora', 'Gata Saltareira', 'Gata Sabia', 'Gata Sixilosa',
        'Gata Estrela', 'Gran Gata', 'Gata Lunar', 'Gata Lendaria'][i]
      ?? 'Gata Lendaria',

    luaPurring: 'Ronroneo!',
    luaEating: 'Que rico!',
    luaCraving: 'Ten antollo',
    luaPatShort: 'Acariñame',
    luaFeedFish: 'Dar peixiño',
    luaFeedFishA11y: 'Dar peixiño a Lúa',
    luaPatA11y: 'Acariñar a gata Lúa',
    luaPatHintA11y: 'Toca para acariñala e ver o seu ronroneo',
  },

  // --------------------------------------------------------------------------
  // Premios: a colección de Lúa. A COPIA vive aquí; que se gaña e cando, en
  // valeriaGamification. Os ids son inmutables (viaxan en AsyncStorage).
  // --------------------------------------------------------------------------
  awards: {
    open: 'Premios',
    title: 'Os premios de Lúa',
    subtitle: 'O que conseguiches e o que che falta.',
    close: 'Pechar',
    levelLine: (n: number, name: string): string => `Nivel ${n} · ${name}`,
    xpToNext: (n: number): string => `${n} XP para o seguinte nivel`,
    xpTotal: (n: number): string => `${n} XP en total`,
    maxLevel: 'Nivel máximo acadado!',
    streakLine: (n: number): string => (n === 1 ? '1 día de racha' : `${n} días de racha`),
    streakNone: 'Empeza hoxe a túa racha',
    collection: (won: number, total: number): string => `Insignias · ${won} de ${total}`,
    levelTrack: 'Escaleira de niveis',
    lockedHint: 'As insignias en gris aínda non están conseguidas.',
    a11yOpen: 'Abrir a colección de premios de Lúa',
    badgeA11y: (name: string, won: boolean): string =>
      `${name}. ${won ? 'Conseguida' : 'Aínda non conseguida'}.`,

    wardrobeTitle: 'O armario e premios de Lúa',
    itemSlotHead: 'Cabeza',
    itemSlotNeck: 'Pescozo',
    itemSlotSnack: 'Premio',
    itemEquipped: 'Posto en Lúa',
    itemEquipAction: 'Toca para poñer',
    itemSnackAvailable: 'Dispoñible para premiar',
    itemA11y: (name: string, unlocked: boolean, equipped: boolean): string =>
      `${name}. ${unlocked ? (equipped ? 'Posto en Lúa' : 'Toca para poñer') : 'Bloqueado'}.`,

    itemName: (id: string): string => ({
      snack_fish: 'Peixiño Saboroso',
      neck_red_bow: 'Lazo Escarlata',
      head_flower: 'Flor Turquesa Valeria',
      neck_bell: 'Axóuxere Relucente',
      head_wizard: 'Gorro de Maga Estelar',
    }[id] ?? id),


    itemUnlockCondition: (id: string): string => ({
      snack_fish: 'Dispoñible desde o principio',
      neck_red_bow: 'Completa 3 sesións de exercicios',
      head_flower: 'Acada unha racha de 3 días',
      neck_bell: 'Completa 10 sesións de exercicios',
      head_wizard: 'Acada o Nivel 5 de Lúa',
    }[id] ?? ''),

    badgeName: (id: string): string => ({
      primera: 'Primeiro paso de Lúa',
      ses10: 'Paseo amigo',
      ses25: 'Gran exploradora',
      ses50: 'Guía do carreiro',
      ses100: 'Pacto centenario',
      racha3: 'Axóuxere sonoro',
      racha7: 'Semana cantareira',
      racha14: 'Melodía constante',
      racha30: 'Campá de ouro',
      perfecta: 'Oído de lince',
      perf5: 'Radar máxico',
      perf10: 'Antena de cristal',
      madrugadora: 'Almorzo sonoro',
      nocturna: 'Conto de lúa',
      finde: 'Mochila de fin de semana',
      maraton: 'Nobelo de historias',
      regreso: 'Aperta de benvida',
      nivel10: 'Raíña da linguaxe',
    }[id] ?? id),

    // A descrición é a REGRA de desbloqueo, non adorno: o adulto úsaa para
    // dicirlle ao neno que falta. Cabe en tres liñas de 10 px (~55 caracteres);
    // pasarse córtaa cun «…» e deixa a insignia sen explicar.
    badgeDesc: (id: string): string => ({
      primera: 'Completa a túa primeira sesión con Lúa.',
      ses10: '10 sesións de camiño xuntos.',
      ses25: '25 sesións descubrindo palabras.',
      ses50: '50 sesións: Lúa sabe o camiño.',
      ses100: '100 sesións. Un vínculo para sempre.',
      racha3: '3 días seguidos practicando.',
      racha7: '7 días seguidos practicando.',
      racha14: '14 días seguidos practicando.',
      racha30: '30 días seguidos practicando.',
      perfecta: 'Consegue 3★ en todos os exercicios dunha sesión.',
      perf5: 'Consegue 5 sesións perfectas.',
      perf10: 'Consegue 10 sesións perfectas.',
      madrugadora: 'Practica antes das 10 da mañá.',
      nocturna: 'Practica despois das 8 da tarde.',
      finde: 'Practica un sábado ou un domingo.',
      maraton: 'Seis exercicios ou máis nunha soa sesión.',
      regreso: 'Volve practicar tras unha semana de pausa.',
      nivel10: 'Acada o nivel 10 e a súa coroa.',
    }[id] ?? ''),
  },


  // Test de Ling. Os SEIS SONS e as súas consignas non están aquí: saen de
  // `lingContentForLocale`, que se localiza por VARIEDADE de terapia. Aquí vive
  // o que le o adulto: a pregunta previa, a escala de valoración e o veredicto.
  ling: {
    title: 'Test de Ling',
    titleDone: 'Test completado',
    subAsk: (name: string): string => `${name} · Comprobación auditiva`,
    subTest: (name: string): string => `${name} · 6 sons de Ling`,
    subDone: (name: string): string => `${name} · Resultado de hoxe`,

    askTitle: 'Antes de empezar',
    askQuestion1: 'O neno usa ',
    askQuestionHearingAids: 'audiófonos',
    askQuestionOr: ' ou ',
    askQuestionImplant: 'implante coclear',
    askQuestion2: '?',
    askSub: 'Se os usa, convén comprobar primeiro que oe ben hoxe co Test de Ling.',
    yesTitle: 'Si, usa audiófonos / implante',
    yesSub: 'Realizar o Test de Ling (6 sons)',
    noTitle: 'Non',
    noSub: 'Ir directamente aos exercicios',

    instrKicker: 'A TÚA QUENDA, TITOR',
    instrTitle: 'Tapa a boca e produce o son',
    stageLabel: 'PRODUCE ESTE SON',
    scaleTitle: 'Como respondeu?',
    scaleSub: 'Marca a resposta do neno a este son',
    scaleIdentifies: 'Identifica',
    scaleIdentifiesDesc: 'Repite ou recoñece o son correctamente.',
    scaleDetects: 'Detecta',
    scaleDetectsDesc: 'Reacciona ou levanta a man ao oílo.',
    scaleNoResponse: 'Sen resposta',
    scaleNoResponseDesc: 'Non reacciona ao son.',
    legendNoResponseShort: 'Sen resp.',

    resultGoodTitle: 'Oe con claridade!',
    resultGoodSub: 'Identificou os 6 sons. O equipo auditivo funciona ben hoxe.',
    resultGoodRec: 'Todo en orde. Podes continuar cos exercicios de audición con normalidade.',
    resultCheckTitle: 'Revisar o equipo',
    resultCheckSub: 'Non reaccionou a algún son. Comproba as pilas, o molde e o volume antes de seguir.',
    resultCheckRec: 'Revisa o audiófono / implante (pilas, conexión, programa) e repite o test. Se persiste, consulta co ORL.',
    resultDetectTitle: 'Detecta todos os sons',
    resultDetectSub: (ident: number, total: number): string =>
      `Detectou os ${total} e identificou ${ident} de ${total}. Pode continuar coa sesión.`,
    resultDetectRec: 'Reforza co apoio do titor os sons máis agudos (sh, s). Podes continuar cos exercicios.',

    startExercises: 'Comezar exercicios →',
    repeat: 'Repetir o test',
    months: 'xan feb mar abr mai xuñ xul ago set out nov dec',
  },

  // Pares Mínimos. NON están aquí: as palabras do par, a consigna, a pista, as
  // misións físicas nin a etiqueta de erro — todo iso sae do banco da VARIEDADE
  // activa (valeriaMinimalPairs*). Aquí vive o andamio que le o adulto.
  pairs: {
    soundsLabel: 'Sons',
    // Nombre en llano de cada grupo del banco (Modo Familia). Con la Edición
    // Profesional se ve el nombre técnico del banco.
    groupNames: {
      'Rotacismo': 'Son R',
      'Sigmatismo': 'Son S',
      'Velares': 'Sons K e G',
      'Labiodental': 'Son F',
      'Nasales': 'Sons M e N',
      'Laterales': 'Son L',
      'Gliding': 'R e L que se volven W',
      'Fronting': 'Sons do fondo que van diante',
      'Cluster reduction': 'Grupos de consoantes',
      'Final consonant': 'Consoante final',
      'Voicing': 'Sons xordos e sonoros',
      'Sibilants': 'Sons sibilantes',
      'Vowels': 'Vogais',
      'Rotacisme': 'Son R',
      'Sonoritat sibilant': 'S xorda e S sonora',
      'Xeix i ge': 'Sons X e G',
      'Obertura vocàlica': 'E e O abertas ou pechadas',
      'Laterals': 'Son L',
      'Velars': 'Sons K e G',
      'Oclusivització': 'Sons que se cortan',
      'Nasals': 'Sons M e N',
      'Postalveolar': 'Son X',
      'Abertura vocálica': 'E e O abertas ou pechadas',
      'Laterais': 'Son L',
      'Nasais': 'Sons M e N',
    },
    savedConfig: (active: number, total: number): string => `Configuración gardada · ${active} de ${total} pares activos.`,
    sealA11y: (who: string): string =>
      `Man de ${who}. Premede as dúas mans á vez para continuar, ou mantén premida esta dous segundos.`,
    pinSubtitle: 'Introduce o PIN de 4 díxitos do logopeda para elixir que pares practica a familia.',
    sessionName: (a: string, b: string): string => `Pares mínimos · ${a} / ${b}`,
    noteClean: (phoneme: string): string =>
      `Contraste ${phoneme} sen substitucións detectadas. Fonema consolidándose!`,
    noteSubs: (subs: number, total: number, corr: number, err: string): string =>
      `Substitución detectada en ${subs} de ${total} ensaios; ${corr} con corrección (${err}).`,
    doneClean: (phoneme: string): string =>
      `Ningunha substitución detectada no contraste ${phoneme}. O fonema estase a consolidar!`,
    doneSubs: (subs: number, total: number): string =>
      `O micrófono detectou a substitución en ${subs} de ${total} ensaios. É normal: cada corrección é práctica do contraste.`,
    dialectSensitive: 'ANTES DE PUNTUAR ESTE PAR',
    dialectTransfer: 'ANTES DE PUNTUAR: NENO BILINGÜE',
    dialectRegularIn: (v: string): string => `Trazo regular en: ${v}.`,
    title: 'Pares Mínimos',
    subtitlePick: 'Sons que se parecen · o neno pide a palabra coa súa voz',
    editingOn: 'Edición profesional habilitada',

    howKicker: 'COMO FUNCIONA',
    howBody:
      'Aparecen dúas palabras case iguais (rúa / lúa). A app pide unha en voz alta, o neno '
      + 'dilla ao micrófono e a app detecta se saíu o fonema ou a substitución habitual. '
      + 'Cada ensaio remata cunha misión física en parella e as mans xuntas: sen as mans '
      + 'dos dous na pantalla non se avanza!',
    autoRecord: 'Gravación automática tras a consigna',
    autoRecordSub: 'Por defecto, apagada: o micro agarda a que premades «Xa estou listo».',
    bankLabel: 'BANCO DE CONTRASTES',
    prescribedCount: (n: number): string => `${n} recomendados`,
    toggleA11y: (on: boolean, a: string, b: string): string => `${on ? 'Desactivar' : 'Activar'} o par ${a} e ${b}`,
    practiceA11y: (a: string, b: string): string => `Practicar o par ${a} e ${b}`,
    notPrescribedA11y: (a: string, b: string): string => `Par ${a} e ${b} non recomendado`,
    savePrescription: 'Gardar Configuración profesional',
    saveHelper: 'A selección gárdase no dispositivo e a edición bloquéase de novo.',
    lockedHint: 'Modo Familia · só o logopeda pode cambiar que pares se practican.',

    appSpeaksSlow: 'A APP MODELA DEVAGAR',
    appSpeaks: 'A APP DI',
    stepSay: 'A app está a falar… preparade a voz.',
    stepReady: 'Preparade a voz. Cando o neno estea listo, premede o micrófono.',
    readyBtn: 'Xa estou listo',
    readyBtnA11y: 'Xa estou listo. Empezar a escoitar.',
    repeatPrompt: 'Repetir a consigna',
    stepListen: 'Agora o neno! Di a palabra ao micrófono…',
    stopListening: 'Parar · decide o adulto',
    stepJudge: 'O adulto fai de xuíz: que dixo o neno?',
    saidWord: (w: string): string => `Dixo «${w}»`,
    notUnderstood: 'Non se entendeu · repetir a consigna',
    micNoteKicker: '👤 PARA O ADULTO · O MICRÓFONO',

    successTitle: 'Fonema conseguido!',
    heardBy: (w: string): string => `A app escoitou: «${w}»`,
    adultVerdict: 'Veredicto do adulto.',
    missionCelebration: 'MISIÓN FÍSICA DE CELEBRACIÓN',
    missionCorrective: 'MISIÓN FÍSICA CORRECTIVA',
    sealSuccess: 'Misión feita: mans xuntas para o seguinte ensaio!',

    heardFoil: (w: string): string => `Escoitei «${w}»… era a outra palabra!`,
    almostTitle: 'Case case!',
    notHeardTitle: 'Non te escoitei ben',
    cuePrefix: (cue: string): string => `Pista: ${cue}`,
    almostSub: 'Parécese moito. Escoitade o modelo devagar e outra vez.',
    notHeardSub: 'Este intento non conta. Achegádevos ao micrófono e repetimos.',
    hearSlowModel: 'Oír o modelo devagar',
    retryBtn: '🎤 Outra vez!',

    assistTitle: 'Imitación xuntos (1★)',
    assistSub: (w: string): string =>
      `O adulto di «${w}» moi devagar tocando a meixela do neno, e o neno repítea `
      + 'á vez. Sen présa: hoxe practicámola, mañá sae soa.',
    sealAssist: 'Dixéstela xuntos? Mans xuntas e seguimos!',

    overrideLabel: 'A app oíu mal? Corrixe ti:',
    overridePill: (w: string): string => `dixo «${w}»`,

    doneTitle: 'Par completado!',
    doneSessionTitle: 'Sesión de pares completada!',
    seeResults: 'Ver Resultados →',
    repeatPair: 'Repetir este par',
    otherPair: 'Elixir outro par',

    // Rotación de roles: o neno pasa a xuíz. «O adulto» e non «papá»: o
    // acompañante pode ser calquera, e é o criterio que ACOPROS xa obrigou a
    // aplicar nos bancos.
    swapKicker: '👑 AGORA MANDAS TI!',
    swapTitle: 'O neno fai de xuíz',
    swapListening: '👂 Escoitando o adulto…',
    swapWhich: 'Cal dixo o adulto? Tócaa!',
    swapHit: '✅ Acertou!',
    swapMiss: '❌ Era a outra',
    swapContinue: 'Seguimos coa sesión →',
    swapSkip: 'Saltar esta vez',
    swapIntro: 'O adulto elixe EN SEGREDO unha das dúas palabras e dina en voz alta, sen sinalar.',
    swapIntroAsr: ' A app tamén escoitará para comprobalo.',
    swapSpeakNow: '🎤 Agora, en voz alta!',
    swapAlreadySaid: '🗣️ Xa a dixo → seguir',
    subtitlePlay: 'Sons que se parecen · o neno pide a palabra coa súa voz',
    regionNote: ' · só variedades con distinción s/z',
    streakChip: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),

    sealKicker: 'MANS XUNTAS PARA CONTINUAR',
    sealWhy:
      'Serve para que o exercicio non siga só: ata que non poñedes as dúas mans, a app agarda. '
      + 'Así pechades xuntos cada intento e o adulto non queda mirando desde fóra.',
    sealAdult: 'ADULTO',
    sealChild: 'EU',
    sealPlus: 'á vez',
    sealHint: 'Quen acompañe o neno. Unha soa man libre? Mantén premida unha man 2 segundos.',
  },

  // Expansión Semántica. Do banco da VARIEDADE saen os escenarios, as
  // categorías, as palabras, as consignas locutadas e as accións físicas. Aquí
  // vive o que le o adulto.
  semantic: {
    savedConfig: (active: number, total: number, level: number): string => `Configuración gardada · ${active} de ${total} actividades activas · nivel máximo ${level}.`,
    togglePrescribedA11y: (name: string, on: boolean): string => `${on ? 'Desactivar' : 'Activar'} ${name}`,
    pickRowA11y: (name: string, on: boolean): string => (on ? `Practicar ${name}` : `${name} non recomendado`),
    wordsOf: (available: number, total: number): string => `${available} de ${total} palabras`,
    backPillContinue: 'Seguir',
    backPillBack: 'Volver',
    noMaterialHint: 'Esta actividade non precisa material: abondan as vosas mans e un sitio tranquilo.',
    doneSessionSub: (n: number): string =>
      `${n} palabras traballadas unindo imaxe, voz e acción física. A palabra apréndese cando o neno a vive co corpo, non só cando a oe.`,
    assistSub: (word: string): string =>
      `O adulto di «${word}» moi devagar mirando o neno, e repítena á vez. Sen présa: hoxe practicámola, mañá sae soa.`,
    title: 'Vocabulario',
    setupTitle: 'Preparación',
    doneTitle: 'Completado!',

    howKicker: 'COMO FUNCIONA',
    howBody:
      'Premendo ▶ a app amosa unha imaxe e presenta a palabra nunha frase curta antes de '
      + 'pedila («Isto é a cama. Di: cama.»). O neno repítea coa súa voz e o micrófono '
      + 'valora o intento, aceptando as aproximacións propias da idade. Cada palabra '
      + 'péchase cunha acción física do adulto que a ancora ao corpo e á contorna real.',
    autoRecord: 'Gravación automática tras a consigna',
    autoRecordSub: 'Por defecto, apagada: a consigna soa ao premer ▶ e o micro agarda a que premades para gravar.',

    levelKicker: '📶 NIVEL MÁXIMO DE DIFICULTADE',
    levelHint: 'Co tope en 1, a sesión só presenta as palabras máis familiares de cada categoría.',
    difficultyLabel: (n: number): string =>
      n === 1 ? 'Nivel 1 · o máis familiar'
        : n === 2 ? 'Nivel 2 · familiar'
          : 'Nivel 3 · menos frecuente',

    sectionScenarios: 'RUTINAS DO DÍA',
    sectionCategories: 'CATEGORÍAS LÉXICAS',
    sectionSequences: 'PROGRESIÓN LÉXICA',
    sectionCapsules: 'CÁPSULAS DE CONTRASTE',
    prescribedCount: (n: number): string => `${n} recomendadas`,
    goalKicker: 'QUE SE TRABALLA AQUÍ',
    // ES-07 · paso de ordenar a rutina.
    orderKicker: 'ORDENA A RUTINA',
    orderPhase: 'Ordena',
    orderSuccessTitle: 'Rutina ordenada!',
    orderInstruction: 'Tocade os debuxos en orde: que vai primeiro?',
    orderTileA11y: (label: string): string => `Paso: ${label}`,
    orderPlacedA11y: (label: string, n: number): string => `${label}, colocado no posto ${n}`,
    routineStep: (n: number, total: number): string => `PASO ${n} DE ${total}`,
    sectionGoal: (section: string): string =>
      section === 'scenario' ? 'Rutinas do día: o neno ordena os catro pasos da rutina e despois di cada paso na súa orde.'
        : section === 'category' ? 'Vocabulario novo por campo: empézase polas palabras máis familiares e avánzase ás menos frecuentes.'
          : section === 'sequence' ? 'Vocabulario arredor dun concepto: que é, que ten, que fai e como é.'
            : 'Opostos: primeiro elixir a imaxe correcta e despois dicir a palabra.',
    phaseLabel: (kind: string): string =>
      kind === 'concepto' ? 'Paso 1 · Que é'
        : kind === 'parte' ? 'Paso 2 · Que ten'
          : kind === 'accion' ? 'Paso 3 · Que fai'
            : 'Paso 4 · Como é',
    wordTypeLabel: (kind: string): string =>
      kind === 'sustantivo' ? 'Substantivo'
        : kind === 'verbo' ? 'Verbo'
          : kind === 'adjetivo' ? 'Adxectivo'
            : 'Onomatopea',
    wordCount: (n: number): string => `${n} palabras`,
    routineStepCount: (n: number): string => `${n} pasos`,

    savePrescription: 'Gardar Configuración profesional',
    saveHelper: 'A selección gárdase no dispositivo e a edición bloquéase de novo.',
    lockedHint: 'Modo Familia · só o logopeda pode cambiar que actividades se practican.',
    pinSubtitle: 'Introduce o PIN de 4 díxitos do logopeda para elixir que actividades practica a familia.',

    setupKicker: '🧰 MATERIAL QUE PRECISADES',
    stepsKicker: (n: number): string => `🤝 QUE IDES FACER · ${n} ${n === 1 ? 'PASO' : 'PASOS'}`,
    reviewSetup: 'Ver a preparación',
    reviewSetupA11y: 'Volver ver o material e a dinámica',

    appSpeaksSlow: 'A APP MODELA DEVAGAR',
    appSpeaks: 'A APP DI',
    listen: 'Escoitar',
    listenA11y: 'Escoitar o modelo deste paso',
    stepSay: 'A app está a falar… preparade a voz.',
    stepReady: 'Preparade a voz. Cando o neno estea listo, premede o micrófono.',
    readyBtn: 'Xa estou listo',
    readyBtnA11y: 'Xa estou listo. Empezar a escoitar.',
    tapImage: 'Toca a imaxe correcta!',
    repeatQuestion: 'Repetir a pregunta',
    stepListen: 'Agora o neno! Di a palabra ao micrófono…',
    saidIt: 'Dixoo',
    saidItA11y: 'Dixoo ben, dar por válido',
    almost: 'Case / outra vez',
    almostA11y: 'Case, volver tentalo',
    stopWithoutDeciding: 'Parar sen decidir',
    stepJudge: 'O adulto fai de xuíz: tentou dicilo?',
    notUnderstood: 'Non se entendeu · repetir a consigna',

    successTitle: 'Palabra conseguida!',
    heardBy: (w: string): string => `A app escoitou: «${w}»`,
    adultVerdict: 'Veredicto do adulto.',
    finish: '✅ Rematar!',
    nextStep: '✅ Feito! Seguinte →',
    notHeardTitle: 'Non te oín ben',
    almostTitle: 'Case case!',
    hearSlowModel: 'Oír o modelo devagar',
    retryBtn: '🎤 Outra vez!',
    assistTitle: 'Imitación xuntos (1★)',
    finishShort: 'Rematar!',
    saidTogether: 'Dixémola → seguir',

    doneSessionTitle: 'Sesión completada!',
    streakChip: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),
    seeResults: 'Ver Resultados →',
    repeatBlock: 'Repetir este bloque',
    otherBlock: 'Elixir outro bloque',
    subtitlePick: 'Progresión léxica · do símbolo ao mundo real do neno',
    editingOn: 'Edición profesional habilitada',
    tabScenarios: 'Rutinas',
    tabCategories: 'Categorías',
    tabSequences: 'Progresión',
    tabContrasts: 'Contrastes',
    kindScenario: 'Rutina',
    kindCategory: 'Categoría',
    kindSequence: 'Progresión',
    kindContrast: 'Contraste',
    stepPoints: ' · o neno sinala',
    setupBack: 'Volver á sesión',
    setupReady: 'Xa o teño todo',
    setupReadyA11y: 'Xa o teño todo, empezar',
    notHeardSub: 'O micrófono non captou nada, así que este intento non conta. Achegádevos un pouco e probade outra vez.',
    almostSub: 'Escoitade o modelo devagar e probade outra vez.',
    actionKickerAdult: 'MISIÓN FÍSICA DO ADULTO',
    actionKickerTpr: 'INSTRUCIÓN TPR PARA O ADULTO',
    actionKickerPair: 'ACCIÓN FÍSICA EN PARELLA',
    actionKickerSecond: 'ACCIÓN FÍSICA · SEGUNDA VOLTA',
    capsuleKickerAdj: 'CONTRASTE DE ADXECTIVOS',
    capsuleKickerVerb: 'VERBOS ANTÓNIMOS',
    capsuleRound1: 'VOLTA 1 · COMPRENDER',
    capsuleRound2: 'VOLTA 2 · DICIR',
    capsuleVisualPrompt: (a: string, b: string): string => `Par en contraste: ${a} / ${b}.`,
    capsuleKindAdj: 'Par de adxectivos',
    capsuleKindVerb: 'Verbos antónimos',
    capsuleMeta: 'cápsula TPR · 2 voltas',
    rowScenarioA11y: (title: string): string => `rutina ${title}`,
    rowCategoryA11y: (title: string): string => `categoría ${title}`,
    rowSequenceA11y: (theme: string): string => `progresión ${theme}`,
    rowCapsuleA11y: (a: string, b: string): string => `cápsula de contraste ${a} e ${b}`,

    histNoteContrast: (kind: string, comp: string, nComp: number, prod: string, nProd: number): string =>
      `${kind}: comprensión ${comp}/3 en ${nComp} ${nComp === 1 ? 'volta' : 'voltas'} · produción ${prod}/3 en ${nProd}.`,
    histNoteWords: (kind: string, n: number): string =>
      `${kind}: ${n} palabras traballadas unindo símbolo, voz e acción física.`,
  },

  // Reprodutor de exercicios. Do banco da VARIEDADE saen: nome, código,
  // consigna (`read`), frase, materiais, propostas alternativas, escala EPT por
  // exercicio (`ex.ept`) e todo o contido das roldas. Aquí vive o andamio.
  player: {
    zoomTileA11y: (cap?: string): string => `Ampliar a imaxe de ${cap ?? 'a ficha'}`,
    answerTileA11y: (cap: string): string => `Responder ${cap}. Mantén premido para ampliar a imaxe`,
    roundOf: (cur: number, total: number): string => `Rolda ${cur} de ${total}`,
    trialLimit: (max: number): string =>
      `Límite de ${max} ensaios acadado: descargade coa pausa de movemento e avalía abaixo (ou cambia de rolda).`,
    matchedTileA11y: (cap: string): string => `${cap}: xa unida coa súa vogal`,
    pickTileA11y: (cap: string): string => `Elixir a imaxe de ${cap}`,
    tileChosen: 'elixida',
    vowelA11y: (v: string): string => `Vogal ${v}`,
    fillMicPrompt: (word: string): string => `Cando complete a palabra, preme o micro e que diga: «${word}»`,
    seriesWordRevealedA11y: (n: number, cap: string): string => `Palabra ${n} da serie: ${cap}`,
    seriesWordA11y: (n: number): string => `Responder a palabra ${n} da serie`,
    seriesWordMasked: (n: number): string => `palabra ${n}`,
    hearPhonemes: (phonemes: string): string => `Oír os sons · ${phonemes}`,
    synthesisMicPrompt: (word: string): string =>
      `Preme o micro e que UNA os sons na palabra completa: «${word}»`,
    synthesisSolved: (word: string): string =>
      `A palabra era «${word}». Podes pasar a outra rolda ou avaliar abaixo.`,
    letterOfA11y: (n: number, total: number): string => `Letra ${n} de ${total}`,
    pictureOfA11y: (n: number, total: number): string => `Debuxo ${n} de ${total}`,
    restart: '↺ Volver empezar',
    pluralCardA11y: (label: string): string => `Tarxeta con ${label}`,
    pluralHowManyPrompt: (target: string): string =>
      `Pregúntalle «cantos hai?» e preme o micro para que diga: «${target}»`,
    pluralWhatArePrompt: (target: string): string =>
      `Pregúntalle «que son?» e preme o micro para que diga: «${target}»`,
    orderTilePlacedA11y: (cap: string): string => `Ficha ${cap}, xa colocada`,
    orderTileA11y: (cap: string): string => `Ficha ${cap}`,
    sceneA11y: (label: string): string => `${label}. Oír un exemplo`,
    selloHint: (sec: number): string =>
      `O botón desbloquéase tras ${sec} segundos de espera. Prémeo SÓ cando o neno te mire de verdade a ti (non ao obxecto); despois bloquéase para o seguinte intento.`,
    doneSub: (total: number): string => (total === 1
      ? 'Avaliaches este exercicio. O resultado gardouse no dispositivo.'
      : `Avaliaches as ${total} actividades do plan. O resultado gardouse no dispositivo.`),
    zoomClose: 'Toca para pechar',
    zoomCloseA11y: 'Pechar a imaxe ampliada',
    zoomTip: 'Para ampliar unha imaxe: tócaa, ou nos xogos mantena premida',
    zoomIconA11y: 'Ampliar a icona',
    zoomFaceA11y: 'Ampliar a cara',

    adultOnlyKicker: 'SÓ PARA O ADULTO',
    adultOnlyShow: 'Toca para ver que palabra tes que dicir sen voz.',
    adultOnlyHide: 'Aparta a pantalla do neno. Toca para volver agochala.',
    adultOnlyShowA11y: 'Ver a palabra que debes pronunciar, sen amosarlle a pantalla ao neno',
    adultOnlyHideA11y: 'Agochar a palabra que debes pronunciar',

    judgeSaidIt: 'Dixoo',
    judgeSaidItA11y: 'Xuíz: dixoo ben',
    judgeAlmost: 'Case',
    judgeAlmostA11y: 'Xuíz: case o dixo',
    judgeHint: 'O micro vai lento ou non o entende? Valora ti o intento:',

    materialsKicker: 'ANTES DE EMPEZAR · PRECISARÁS',
    proposalsKicker: 'OUTRAS FORMAS DE FACELA · ALTERNA ENTRE SESIÓNS',
    step1Kicker: 'PASO 1 · CONSIGNA DO TITOR',
    step1Small: 'Este texto é para o adulto: dillo ao neno coas túas palabras',
    listenPrompt: 'Escoitar a consigna',
    newRound: 'Outra rolda',
    newRoundA11y: 'Cambiar a outra rolda con contido novo',
    step2: (label: string): string => `PASO 2 · ${label}`,
    levelLabel: (label: string): string => `NIVEL ${label.toUpperCase()}`,
    guidedActivity: 'Actividade guiada',
    hearWordSlow: 'Oír a palabra devagar',
    modelNote: 'O mellor modelo é a túa voz: dilla ti primeiro, preto e devagar. A voz da app é só un reforzo.',
    trialKicker: (n: number, max: number): string => `XUÍZ · ENSAIO ${n} DE ${max}`,
    trialHint: 'Se o micro falla ou vai lento, valora ti cada intento. Ao chegar ao límite, a app propón unha pausa de movemento para descargar.',

    vowelHint: '1º Toca unha imaxe para oír o seu nome · 2º Toca a vogal coa que empeza',
    allMatched: '🎉 Todas unidas! Podes pasar a outra rolda ou avaliar abaixo.',
    allFound: '🎉 Todas atopadas! Podes pasar a outra rolda ou avaliar abaixo.',
    matrixDone: '🎉 Matriz completa! Podes pasar a outra rolda ou avaliar abaixo.',
    hearAllNames: 'Oír todos os nomes',
    hearFullWord: '1º Oír a palabra completa',
    hearWords: 'Oír as palabras',
    hearFullSeries: 'Oír a serie completa',
    hearOptions: 'Oír as opcións',
    hearSentence: '1º Oír a frase',
    intruderHint: 'Só polo oído: primeiro escoitade a serie completa; despois o neno toca o altofalante da palabra que non soa coma as demais.',
    synthesisHint: 'A app di cada son por separado, cunha pausa entre eles. O neno úneos e di a palabra completa.',
    synthesisA11y: 'Oír os sons por separado',
    findAllOf: 'BUSCA TODAS AS',
    namedLabel: 'NOMEADOS',
    orderHint: 'En orde de lectura (→): o neno NOMEA o debuxo en voz alta e tócao. Ti persegues o seu dedo co teu, coma no pilla-pilla.',
    startOver: '↺ Volver empezar',
    sentenceRetry: 'Case… volve escoitar a frase e probade outra vez.',
    promptTextKicker: 'TEXTO · PODES LELO TI EN VOZ ALTA',
    hearExample: '🔊 Oír exemplo',

    selloKicker: 'PUNTO DE MIRADA · INSTIGACIÓN RETARDADA',
    selloWait: (s: number): string => `⏳ Agarda ${s} s…`,
    selloGive: 'Dar punto de mirada',
    selloGiveA11y: 'Dar un punto de mirada por contacto visual real',
    selloCount: (stars: string, n: number): string => `Puntos de mirada: ${stars} (${n})`,
    breakNow: '⏸️ Interromper agora (cápsula sorpresa)',
    breakNowA11y: 'Interromper agora cunha cápsula de movemento sorpresa',

    step3Kicker: 'PASO 3 · VERSIÓN EN MOVEMENTO',
    waitTxt: 'Agarda e observa a resposta do neno',

    step4Kicker: 'PASO 4 · AVALIACIÓN',
    scoreTitle: 'Como lle saíu?',
    scoreSubRounds: 'Xogade as roldas que queirades e toca a frase que mellor describa a súa resposta',
    scoreSub: 'Toca a frase que mellor describa a súa resposta',
    eptToggle: 'Que é a escala EPT-3?',
    eptToggleA11y: 'Que é a escala EPT-3',
    eptExplain:
      'A EPT-3 é a escala de 3 niveis coa que se anota como respondeu o neno en cada '
      + 'actividade: 1★ aínda non o consegue, 2★ conségueo coa axuda do adulto e 3★ '
      + 'conségueo el só. Non é unha nota: serve para que o logopeda vexa o progreso entre sesións.',
    nextUpKicker: 'A CONTINUACIÓN · ANÚNCIALLO ANTES DE CAMBIAR',

    doneTitle: 'Sesión completada!',
    streakChip: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),
    streakExtended: 'Racha ampliada! Volve mañá para non perdela.',
    levelChip: (n: number, name: string, up: boolean): string =>
      `Nivel ${n} · ${name}${up ? ' · SUBICHES DE NIVEL!' : ''}`,
    xpToNext: (n: number): string => `${n} XP para o seguinte nivel`,
    badgesTitle: 'LOGROS DESBLOQUEADOS!',
    doneStatKicker: 'PROMEDIO DA SESIÓN · ESCALA EPT-3 (DE 1★ A 3★)',
    seeResults: 'Ver Resultados →',
    repeatSession: 'Repetir a sesión',
    sessionName: 'Sesión de exercicios',
    headerDone: 'Sesión Completada',
    headerPlaying: 'Sesión de Exercicios',
    noteGreat: 'Sesión moi fluída, gran resposta nas consignas.',
    noteGood: 'Boa sesión, algunha consigna custou pero mantívose atento.',
    noteHard: 'Sesión difícil hoxe, convén reforzar con máis apoio do titor.',
    seriesSolved: '✅ Solución da serie: estas eran as palabras que soaron, na mesma orde.',
    seriesHint: '🔊 Cada tarxeta é unha palabra da serie, na orde en que soan. As palabras vense ao responder.',
    hearQuestion: 'Oír a pregunta',
    // Roles S-V-O do xogo de construír frases. O ROL declárao o banco de contido
    // (castelán); a pregunta que se lle amosa ao neno é andamio.
    roleQuestion: (role: string): string =>
      role === 'Sujeto' ? 'Quen?'
        : role === 'Verbo' ? 'Que fai?'
          : role === 'Objeto' ? 'Que cousa?'
            : role,
    // MS-4 · cuadrícula sintáctica de composición libre (claves de Fitzgerald).
    composeHear: 'Oír a frase',
    composeClear: '↺ Baleirar',
    composeEmpty: 'Toca unha ficha',
    composeActNow: 'Agora representádea co corpo',
    composeSlotA11y: (role: string, cap: string | null): string =>
      (cap ? `${role}: ${cap}. Tocar para baleirar` : `${role}: baleiro`),
    composeOptionA11y: (cap: string, role: string): string => `${cap}, para ${role}`,
    redirecting: (s: number): string => `Redirixindo a resultados en ${s}s…`,
    prescribedPlan: (n: number): string => `Plan recomendado · ${n} exercicios`,
  },

  // Panel do adulto, modais e resultados. Regra de sempre: o que a app LOCUTA
  // sae do banco da variedade; o que o adulto LE está aquí.
  adult: {
    kicker: 'PANEL DO ADULTO · RETO EXTRA',
    openA11y: 'Abrir o panel do adulto',
    closeA11y: 'Pechar o panel do adulto',
    distractorTitle: 'Gata distractora (dobre tarefa)',
    distractorSub: 'A gata asómase e móvese polo bordo; o neno debe seguir atendendo á voz. Tocala non conta como erro.',
    launchPragmatic: 'Lanzar unha quebra pragmática',
    hint: 'Controis manuais para adestrar a escoita en ambiente real. Úsaos se o voso logopeda vos o pautou: a app nunca os activa nin os axusta soa.',
    stepDownA11y: (label: string): string => `Baixar ${label}`,
    stepUpA11y: (label: string): string => `Subir ${label}`,
    arHint: 'O que se lle vai esixir ao pequeno en cada exercicio. Fíxalos ti antes de empezar e non cambian durante a sesión: a app mide e rexistra, o criterio clínico é sempre voso.',
    arHoldLabel: 'Sostén do xesto (AR-1)',
    arHoldHint: 'Canto tempo debe manter os beizos redondeados para que o coche chegue á meta.',
    arTurnLabel: 'Xiro de cabeza (AR-2)',
    arTurnHint: 'Cantos graos debe xirar cara ao son para contar como orientación.',
    arWindowLabel: 'Xanela de resposta (AR-2)',
    arWindowHint: 'Tempo que se lle dá tras o son. Fóra de xanela é «sen resposta», nunca «erro».',
    arDwellLabel: 'Fixación para elixir (AR-3)',
    arDwellHint: 'Canto debe mirar un debuxo para seleccionalo. O anel de progreso amósallo.',
    gazePointerHint: 'O iris é máis preciso; o nariz, máis estable en teléfonos modestos. Se o punteiro treme, cambia a nariz: o exercicio non se entera.',
    arKicker: '🎯 REALIDADE AUMENTADA · LIMIARES CLÍNICOS',
    gazePointer: 'Punteiro da mirada (AR-3)',
    pointerIris: 'Iris',
    pointerNose: 'Nariz',
    pointerIrisA11y: 'Punteiro por iris',
    pointerNoseA11y: 'Punteiro por nariz',
  },

  pragmatic: {
    kicker: 'QUEBRA PRAGMÁTICA · SÓ ADULTOS',
    warnTitle: 'Esta tarefa xerará frustración útil',
    warnBody:
      'Vas romper a comunicación A PROPÓSITO para observar como o teu fillo/a a repara. '
      + 'É normal (e valioso) que se estrañe, proteste ou se frustre un pouco: esa reacción '
      + 'É o exercicio. Faino unha soa vez, con calma, e remata sempre cunha aperta '
      + 'e a orde dita ben.',
    closeLoopUpset:
      'Pecha agora a quebra: repite a orde ben dita, valida a emoción («confundinte, '
      + 'verdade?») e dádevos unha aperta. A reparación adulta tamén ensina.',
    notToday: 'Hoxe non',
    understood: 'Entendido, seguimos',
    swapVariant: 'Prefiro a outra variante →',
    didIt: 'Xa o fixen · que fixo o neno?',
    repairTitle: 'Como reparou a quebra?',
    repairBody: 'Elixe o PRIMEIRO que fixo o teu fillo/a. Non hai respostas malas: todas informan.',
    recorded: 'Rexistrado',
    closeLoop: 'Pecha o círculo: repite a orde ben dita e celebra a súa reacción. Reparar é unha habilidade, e acábaa de practicar!',
    backToSession: 'Volver á sesión',
    // Estresores: instrucións para o adulto, non texto locutado.
    stressorMurmurTitle: 'Murmurio',
    stressorMurmurText: 'Dá unha orde sinxela en voz MOI baixa e pouco clara, mirando cara a outro lado. Exemplo: «tráeme o…» (ininteligible).',
    stressorAbsurdTitle: 'Orde absurda',
    stressorAbsurdText: 'Pide algo imposible ou sen sentido con cara seria. Exemplo: «Pon o zapato dentro da neveira» ou «Dáme a nube da mesa».',
    // Escala de reparación: observación clínica do adulto.
    repairAskLabel: 'Pediu repetición',
    repairAskDesc: '«Que?», «outra vez?», achegouse a escoitar',
    repairRephraseLabel: 'Reformulou',
    repairRephraseDesc: 'Corrixiu ou negociou a orde absurda coas súas palabras',
    repairGestureLabel: 'Usou xestos',
    repairGestureDesc: 'Sinalou, encolleu os ombros, buscou a túa mirada',
    repairWithdrawLabel: 'Illouse',
    repairWithdrawDesc: 'Retirouse da interacción ou cambiou de actividade',
    repairCryLabel: 'Choro',
    repairCryDesc: 'Desborde emocional ante a quebra',
    repairNoneLabel: 'Non rexistrou a quebra',
    repairNoneDesc: 'Seguiu coma se a orde fose normal',
  },

  breaks: {
    routeKicker: '🏠 RUTA DE ROTINA · TPR 2.0',
    adultBanner: '👤 Panel do adulto · o neno NON toca a pantalla: escoita e actúa con obxectos reais.',
    ready: '▶ Estamos listos',
    repeatOrder: '🔊 Repetir a orde',
    repeatOrderA11y: 'Repetir a orde en voz alta',
    structure: (focus: string): string => `Estrutura: ${focus}`,
    notThisTime: '✖️ Non esta vez',
    skip: 'Saltar esta vez',
    tprKicker: '🧩 CÁPSULA TPR · ESCOITA E MÓVETE',
    tprSub: 'A app di a orde en voz alta e o neno responde co corpo (Total Physical Response).',
    tprRepeat: '🔊 Repetir a orde',
    tprDoneLast: '✅ Feito! Seguimos →',
    tprDone: '✅ Fíxoo!',
    routeDoneLast: '✅ Fíxoo · rematar',
    routeDone: '✅ Fíxoo',
    // Ancoraxe Visual Distante (20-20-20). O texto di SUXESTIÓN en todas as súas
    // formas: nada aquí detén a sesión e o pé déixao por escrito.
    visualAnchorKicker: '👁️ DESCANSO VISUAL · REGRA 20-20-20',
    visualAnchorTitle: 'Descanso visual recomendado',
    visualAnchorBody: 'Levades 20 minutos de pantalla preto. Lúa está lista para unha pausa de 20 segundos: que mire algo distante —unha xanela, o fondo da sala— mentres a gata dorme.',
    visualAnchorStart: (n: number): string => `▶ Empezar os ${n} segundos`,
    visualAnchorRunning: (n: number): string => `Mirando lonxe · ${n} s`,
    visualAnchorFarAway: 'Que siga mirando o máis lonxe que haxa na sala. Lúa dorme ata que remate.',
    visualAnchorResume: 'Retomar agora',
    visualAnchorLater: 'Agora non',
    visualAnchorHint: 'Lúa adormece durante a pausa. A sesión non se detén.',
    visualAnchorFoot: 'Suxestión · a app non detén a sesión, a pausa decídela ti.',
  },

  pro: {
    pinEnterBtn: "Entrar",
    pinDelete: "Borrar a última cifra",
    pinDigits: (n: number, max = 4): string => `${n} de ${max} cifras escritas`,
    unlockPill: 'Desbloquear a Edición Profesional',
    unlockedPill: 'Modo profesional activo',
    unlockedNotify: 'Modo profesional desbloqueado.',
    modalTitle: 'Modo Profesional',
    pinError: 'PIN incorrecto. Téntao de novo.',
    setupTitle: 'Primeiro acceso profesional',
    setupSub: 'Aínda non hai ningún profesional dado de alta. Crea o teu perfil e escolle un PIN persoal de 4 díxitos (non existe PIN mestre).',
    setupBtn: 'Crear profesional e abrir',
    pinLockedWait: (sec: number): string => sec >= 60 ? `Bloqueado por intentos fallidos. Agarda ${Math.ceil(sec / 60)} min.` : `Bloqueado por intentos fallidos. Agarda ${sec} s.`,
    pinSubtitleDefault: 'Introduce o PIN persoal de 4 díxitos do logopeda para editar a configuración profesional.',
    shareCancelled: 'Exportación cancelada · o rexistro consérvase para reintentar.',
    shareFailed: 'Non se puido abrir o menú de compartir · o rexistro consérvase.',
    exportKicker: '🔓 MODO PROFESIONAL · EXPORTACIÓN',
    exportTitle: 'Evidencia de usabilidade',
    exportSub: 'Escanea o QR para o resumo sen conexión ou comparte o rexistro completo cando haxa conexión.',
    qrCaption: 'Resumo sen conexión · escaneable coa cámara',
    shareLog: '📤 Compartir o rexistro completo (email · WhatsApp)',
    packaging: 'Empaquetando o rexistro…',
    shareTitle: 'Rexistro de usabilidade · Valeria+ (piloto)',
    exportPurged: 'Rexistro exportado e purgado do dispositivo.',
    statSessions: 'Sesións',
    statTprAbandon: 'Abandono TPR',
    statMisclicks: 'Misclicks',
    statSusMean: 'Media SUS',
    statSusAnswers: 'Respostas SUS',
    statFullBlocks: '4 bloques',
  },

  sus: {
    kicker: '💬 UNHA PREGUNTA RÁPIDA',
    question: 'Foi doado integrar este exercicio na rutina do meu fillo/a.',
    scaleA11y: (v: number, label: string): string => `${v} de 5: ${label}`,
    thanks: 'Grazas por axudarnos a mellorar Valeria+!',
    sub: 'Toca a cariña que mellor o describa. É anónimo e só tardas un segundo.',
    disagree: 'Nada de acordo',
    agree: 'Moi de acordo',
    neutral: 'Neutral',
    somewhat: 'Bastante',
    slightly: 'Pouco',
  },

  results: {
    back: '‹ Volver aos exercicios',
    title: 'Resultados e Evolución',
    noPatient: 'Perfil sen ficha rexistrada',
    recordNumber: (nhc: string): string => `NHC ${nhc}`,

    gameTitle: 'Motivación e logros',
    currentStreak: 'racha actual',
    totalXp: 'XP total',
    bestStreak: 'mellor racha',
    level: (n: number, name: string): string => `Nivel ${n} · ${name}`,
    xpToNext: (n: number): string => `${n} XP para o seguinte nivel`,
    badgesLabel: (won: number, total: number): string => `INSIGNIAS · ${won}/${total}`,

    adherenceTitle: 'Adherencia semanal',
    adherenceLabel: 'Adherencia da semana',
    adherenceValue: (done: number, goal: number): string => `${done} de ${goal} sesións completadas`,

    evolutionTitle: 'Evolución por estrelas',
    pairsChartSub: 'Pares mínimos · % de ensaios coa substitución detectada polo micrófono (baixar = mellorar)',
    sessionsCount: (n: number): string => `${n} ${n === 1 ? 'sesión' : 'sesións'}`,
    arTargetMs: (ms: number): string => `obxectivo ${ms} ms`,
    arMeasuredOn: (device: string, level: string, fps: number): string =>
      `Medido en ${device} · nivel ${level} · ${fps} fps sostidos`,
    arVoidedTrials: (n: number): string =>
      ` · ${n} ensaio${n === 1 ? '' : 's'} anulado${n === 1 ? '' : 's'} por movemento do teléfono`,
    evolutionSub: (n: number): string => `Promedio de estrelas · últimas ${n} sesións`,
    trendUp: (d: number): string => `▲ +${d} ★`,
    trendDown: (d: number): string => `▼ ${d} ★`,
    trendStable: '= estable',

    // Reconto do micrófono. Decisión de Frank: isto é un APOIO DO EXERCICIO e
    // nada máis. Non é unha medida da linguaxe, non ten finalidade sanitaria e
    // non entra en ningunha decisión clínica.
    speechTitle: 'Reconto do micrófono',
    speechSub: 'Cantas palabras da frase pedida recoñeceu o micrófono. É un apoio do exercicio, non unha medida.',
    speechWpu: 'palabras por frase',
    speechCoverage: 'da frase pedida',
    speechUtterances: (n: number): string => (n === 1 ? 'frase practicada' : 'frases practicadas'),
    speechNote:
      'Isto NON é unha medida clínica nin ten finalidade sanitaria. É un apoio do exercicio: serve '
      + 'para que o neno vexa por onde vai e para que ti vexas que palabra caeu. Non avalía a '
      + 'linguaxe, non vale para un informe, e non debe usarse para tomar '
      + 'ningunha decisión sobre a práctica. Quen valora como fala o neno es ti, coa escala '
      + 'EPT-3, igual que no resto da app.',

    phonemeTitle: 'Substitución por fonema',
    pmFirstSession: 'primeira sesión',
    pmImproving: (d: number): string => `▼ ${d} pp · mellora`,
    pmWorsening: (d: number): string => `▲ +${d} pp · reforzar`,

    arNoTiming: 'Xogouse sen cronometrar: fan falta altofalantes externos por cable para medir os tempos. Os acertos si quedaron rexistrados.',
    arNoTrials: 'Aínda non hai ensaios con medida neste exercicio.',
    arTrials: 'ensaios',
    arVoided: 'anulados',
    arMean: (unit: string): string => `media (${unit})`,
    arMax: (unit: string): string => `máximo (${unit})`,
    arShareLine: (name: string, n: number, medida: string): string => `• ${name}: ${n} ensaios · ${medida}`,
    arTrial1: 'ensaio 1',
    arLabel: (id: string): string => {
      switch (id) {
        case 'ar1': return 'Sostén do xesto';
        case 'ar2': return 'Latencia do xiro';
        case 'ar3': return 'Fixación ata elixir';
        case 'ar4': return 'Busca espacial de Lúa';
        case 'ar5': return 'Latencia de lanzamento';
        case 'ar6': return 'Sostén de praxia mímica';
        default: return 'Medida AR';
      }
    },
    arHint: (id: string): string => {
      switch (id) {
        case 'ar1': return 'Milisegundos que mantivo o redondeo labial en cada ensaio. A liña de puntos é o obxectivo que fixastes vós.';
        case 'ar2': return 'Milisegundos entre o son e o xiro de cabeza. Só aparecen os ensaios que se puideron cronometrar.';
        case 'ar3': return 'Milisegundos de mirada sostida ata confirmar o debuxo.';
        case 'ar4': return 'Milisegundos ata localizar a Lúa coa retícula foveal e aliñar a postura cefálica.';
        case 'ar5': return 'Milisegundos desde que Lúa pide o peixe ata que o pequeno remata o xesto de lanzalo.';
        case 'ar6': return 'Milisegundos que sostivo a expresión ou praxia facial guiada con simetría bilateral.';
        default: return 'Milisegundos medidos durante o exercicio de realidade aumentada.';
      }
    },
    arTitle: (id: string): string => {
      switch (id) {
        case 'ar1': return 'AR-1 · Cinemática orofacial';
        case 'ar2': return 'AR-2 · Localización do son';
        case 'ar3': return 'AR-3 · Selección por fixación';
        case 'ar4': return 'AR-4 · Busca espacial de Lúa';
        case 'ar5': return 'AR-5 · Alimentar a Lúa';
        case 'ar6': return 'AR-6 · Espello mímico con Buddy Lúa';
        default: return `AR · ${id.toUpperCase()}`;
      }
    },
    arTrialN: (n: number): string => `ensaio ${n}`,

    historyLabel: 'HISTORIAL DE SESIÓNS',
    historyCount: (n: number): string => `${n} rexistradas`,
    average: (v: string): string => `Promedio: ${v} / 3`,
    understands: '👆 COMPRENDE',
    produces: '🗣 PRODUCE',
    responsesKicker: '📝 RESPOSTAS REXISTRADAS',

    newSession: 'Iniciar unha sesión nova →',
    backGhost: '↩ Volver aos exercicios',
    sharePdf: '📄 Compartir PDF',
    footNote: 'Historial almacenado unicamente neste dispositivo (local-first).',
    shareTitle: 'Resultados Valeria+',
    // Historial de EXEMPLO que se amosa antes de que existan sesións reais.
    demoHistory: (): Array<{ date: string; name: string; note: string }> => [
      { date: '10 xuñ', name: 'Asociación vocal inicial', note: 'Custoulle arrincar, pero acabou asociando as vogais con apoio.' },
      { date: '12 xuñ', name: 'Detección do intruso', note: 'Boa sesión, atopou o intruso tras a pregunta guía.' },
      { date: '15 xuñ', name: 'Recoñecemento de emocións', note: 'Moi concentrado hoxe, nomeou case todas as emocións.' },
      { date: '17 xuñ', name: 'Estrutura S-V-O', note: 'Construíu frases completas cos dados, gran avance.' },
      { date: '19 xuñ', name: 'Sesión de exercicios', note: 'Excelente. Respondeu as consignas case sen axuda.' },
    ],
    // Informe que o clínico comparte. Léeo unha persoa, así que segue o idioma
    // da interface.
    shareHeader: 'VALERIA+ · Resultados e Evolución',
    shareAdherence: (pct: number, done: number, goal: number): string => `Adherencia semanal: ${pct}% (${done}/${goal})`,
    shareTrend: (trend: string): string => `Tendencia: ${trend}`,
    shareHistory: 'Historial de sesións:',
    sharePm: 'Pares mínimos · substitución por fonema:',
    shareAr: 'Realidade aumentada · magnitudes medidas:',
    shareFoot: 'Informe local-first xerado no dispositivo.',
    shareSessionLine: (date: string, name: string, avg: string, stars: string, split: string, resp: string): string =>
      `• ${date} · ${name} — ${avg}/3 ${stars}${split}${resp}`,
    shareSplit: (comp: string, prod: string): string => ` [comprende ${comp}/3 · produce ${prod}/3]`,
    shareResponse: (code: string, text: string): string => `\n    · ${code} respondeu: «${text}»`,
    sharePmLine: (phoneme: string, pct: number, n: number): string =>
      `• ${phoneme}: ${pct}% de substitución na última sesión (${n} ${n === 1 ? 'sesión' : 'sesións'})`,
    shareArMeasure: (label: string, mean: number, unit: string, max: number, n: number): string =>
      `${label.toLowerCase()} media ${mean} ${unit} (máx. ${max} ${unit}, n=${n})`,
    shareArNoTiming: 'sen medida cronometrada',
    shareArVoided: (n: number): string => ` · ${n} anulados por movemento do teléfono`,
    shareDevice: (mk: string, model: string, level: string, fps: string): string =>
      `\n  Medido en ${mk} ${model} · nivel de aptitude ${level} · ${fps} fps sostidos`,
    shareThresholds: (hold: number, turn: number, win: number, dwell: number): string =>
      `\n  Limiares fixados polo adulto: sostén ${hold} ms · xiro ${turn}° · xanela ${win} ms · fixación ${dwell} ms`,
    emptyTitle: 'Aínda non hai sesións rexistradas',
    emptySub: 'Completa a túa primeira actividade e verás aquí a evolución e o historial deste perfil.',
    emptyHistoryLine: 'Sen sesións rexistradas aínda.',
    extraModulesTitle: 'Outras áreas practicadas',
    sensorySummary: (sessions: number, xp: number): string =>
      `Integración sensorial: ${sessions} ${sessions === 1 ? 'sesión' : 'sesións'} (${xp} XP)`,
    writingSummary: (sessions: number): string =>
      `Pizarra Máxica: ${sessions} ${sessions === 1 ? 'práctica' : 'prácticas'}`,
    lingSummary: (ident: number, detect: number, date: string): string =>
      `Test de Ling (${date}): ${ident} identificados · ${detect} detectados`,
  },

  // Notificacións locais. Escríbeas a app e léeas o ADULTO na pantalla de
  // bloqueo, así que seguen o idioma de interface. As mensaxes prográmanse por
  // adiantado: ao cambiar de idioma hai que REPROGRAMAR, ou os avisos xa en cola
  // seguirían chegando no idioma anterior (faino AppNavigator).
  notifications: {
    channelName: 'Lembranzas de sesión',
    planProgress: (done: number, planned: number, area: string) => `Esta semana: ${done} de ${planned} sesións de ${area}`,
    messages: (): Array<{ title: string; body: string }> => [
      { title: '🐱 A gata Lúa agárdate!', body: '5 minutiños de xogo valen ouro. Facemos unha sesión rápida?' },
      { title: '🔥 Non perdas a túa racha!', body: 'Unha sesión ao día mantén viva a chama. Imos xogar!' },
      { title: '👂 Momento de escoitar', body: 'Probamos o xogo dos sons? Só leva uns minutos.' },
      { title: '⭐ Hora de gañar estrelas', body: 'Cada exercicio suma XP. A por as 3 estrelas!' },
      { title: '🐸 A saltar e aprender!', body: 'Os xogos con movemento son os favoritos. Xogamos?' },
      { title: '🎯 Pequeno reto, gran avance', body: 'Un exercicio agora = un gran paso na súa linguaxe.' },
      { title: '🎉 Valeria ten un xogo novo!', body: 'Entra e descobre a pausa activa de hoxe.' },
      { title: '💪 Constancia = progreso', body: 'As familias que practican a diario ven o dobre de avance.' },
      { title: '🌈 Un anaquiño xuntos', body: 'Xogar, mover o corpo e aprender: todo nunha sesión Valeria.' },
      { title: '🏆 O teu logro agárdate', body: 'Estás preto de desbloquear unha insignia nova. Entra a por ela!' },
      { title: '🎵 Oes iso?', body: 'É a hora do Test de Ling e dos xogos de audición.' },
      { title: '🧩 Última chamada do día', body: 'Aínda estás a tempo de sumar a sesión de hoxe. Ánimo!' },
    ],
    parentTips: (): Array<{ title: string; body: string }> => [
      {
        title: '👀 Consello 1 · Os teus ollos e a túa boca son o seu mapa',
        body: 'Para aprender a articular, o teu fillo precisa ver como se fabrican as palabras. Agáchate ao seu nivel, mírao aos ollos e deixa que vexa a túa boca: o seu cerebro é un espello que copia os teus movementos. Se lle falas desde outra habitación, de costas ou mirando o móbil, quítaslle o mapa visual que precisa para mover os beizos e a lingua.',
      },
      {
        title: '📵 Consello 2 · A trampa das pantallas educativas',
        body: 'Móbiles, tabletas e televisores non ensinan a falar, aínda que o programa repita números ou cores. A linguaxe viva require quendas: falar, escoitar e responder. Unha pantalla non fai pausas para escoitar o teu fillo, non lle sorrí cando o tenta nin o corrixe con agarimo. As horas de práctica real só llas podes dar ti.',
      },
      {
        title: '🤫 Consello 3 · A regra do silencio',
        body: 'Os adultos falamos rápido e enchemos todos os silencios. Cando lle ofrezas algo (por exemplo, leite) e lle preguntes «que queres?», fai unha pausa e conta mentalmente ata cinco. Dálle tempo ao seu cerebro para procesar e organizar os músculos. Ese silencio estratéxico é o que o empurra a usar un son, un xesto ou unha palabra.',
      },
      {
        title: '🛁 Consello 4 · A rutina é a túa mellor aliada',
        body: 'Non precisas unha hora de exercicios nin materiais caros. O mellor momento para a linguaxe é o que xa fas cada día: mentres o bañas, nomea o xabón, a auga e as partes do corpo; mentres recollen a roupa, nomea as cores. Repetir palabras sinxelas en situacións reais da casa grava o vocabulario de forma definitiva.',
      },
      {
        title: '🐶 Consello 5 · Expande o que di, sen rifar',
        body: 'Se sinala un can e di «guau guau», non lle digas «así non se di»: devólvelle a frase mellorada, «si, é un can grande!». Se di «auga», respóndelle «queres beber auga». Ao expandir as súas palabras sen criticalo dáslle o modelo correcto e confírmaslle que o seu intento de comunicarse foi exitoso e valorado.',
      },
    ],
  },

  // Compoñentes de voz compartidos (ValeriaVoiceUI): botón de escoita, mapa da
  // quenda, xogo de micrófono, rexistro de resposta, tarxeta «Voz da app» e
  // bloque de privacidade do micrófono.
  voice: {
    listen: 'Escoitar',
    listenA11y: (text: string): string => `Escoitar: ${text}`,

    phaseListen: 'Escoita',
    phaseRepeat: 'Repite',
    phaseVerdict: 'Veredicto',
    phaseMission: 'Misión',
    currentPhase: (label: string): string => `Fase actual: ${label}`,

    micKicker: 'XOGO DE VOZ · AGORA O NENO!',
    micPrompt: (target: string): string => `Preme o micro e que diga: «${target}»`,
    micHearModel: 'Oír o modelo',
    micStartA11y: 'Empezar a escoitar',
    micStopA11y: 'Deixar de escoitar',
    micListening: 'Escoitando…',
    micTapToSpeak: 'Toca para falar',
    micHeard: 'A app escoitou:',
    micUnavailable:
      'O xogo de micrófono actívase na app instalada (APK). Mentres tanto, '
      + 'o neno pode repetir a palabra e ti valoras abaixo.',
    // Veredicto VISUAL do intento (para o adulto). O FALADO vai por
    // micVerdictSayFor, nos bancos por variedade: son cousas distintas.
    micVerdicts: [
      { icon: '👂', title: 'Outra vez xuntos', sub: 'Escoitade a palabra devagar e repetide á vez.' },
      { icon: '💪', title: 'Case case!', sub: 'Parécese moito. Repetide o modelo e probade outra vez.' },
      { icon: '🎉', title: 'Dixoo xenial!', sub: 'A app entendeu a palabra obxectivo.' },
    ],

    micCoverage: (hits: number, total: number): string =>
      `${hits} de ${total} palabras da frase`,

    sentenceCardsKicker: 'LÁMINAS DA FRASE',
    sentenceCardsProgress: (hits: number, total: number): string => `${hits} de ${total} palabras`,
    sentenceWordMatched: (word: string): string => `Palabra conseguida: ${word}`,
    sentenceWordPending: (word: string): string => `Palabra pendente: ${word}`,

    captureKicker: '📝 REXISTRA A SÚA RESPOSTA',
    capturePrompt: 'Grava co micro ou escribe o que dixo o neno.',
    capturePlaceholder: 'Escribe aquí o que dixo…',
    captureWriteA11y: 'Escribir a resposta do neno',
    captureRecordA11y: 'Gravar a resposta co micrófono',
    captureStopA11y: 'Deixar de gravar',
    captureListening: 'Escoitando… fala agora',
    captureOk: '✓ Resposta rexistrada: gardarase coa sesión en Resultados.',

    cardTitle: 'Voz da app',
    varietyLabel: 'Variedade da voz',
    // Nomes das variedades: endónimos, coma no resto da app.
    localeEs: 'Castelán',
    localeGl: 'Galego',
    localeEsDO: 'Dominicano',
    localeEu: 'Euskara',
    localeEnUS: 'English (US)',
    localeCa: 'Català',
    varietyA11y: (label: string, beta: boolean): string =>
      `Voz en ${label}${beta ? ', en probas' : ''}`,

    chipChecking: 'Comprobando…',
    chipNatural: '✓ Voz natural',
    chipStandard: 'Voz estándar',
    chipPoor: 'Voz mellorable',
    chipCeltia: '✓ Voz Celtia',
    chipHitz: '✓ HiTZ ahotsa',
    chipPiperEn: '✓ Piper en_US',
    chipMatxaCa: '✓ Veu Matxa (AINA)',

    detailSearching: 'Buscando a mellor voz en castelán instalada neste dispositivo…',
    detailNoVoice:
      'Non hai ningunha voz en castelán instalada: a app non poderá ler as consignas ata descargala.',
    detailDo: (name: string): string =>
      `En dominicano a app usa a voz latina do dispositivo${name ? ` («${name}»)` : ''} e o micrófono `
      + 'en es-DO. Se soa peninsular ou robótica, instala unha voz de Español (Latinoamérica).',
    detailGood: (name: string): string =>
      `A app usará a mellor voz do dispositivo${name ? ` («${name}»)` : ''}. Soa natural, non robótica.`,
    detailAndroidPoor:
      'Este dispositivo só ofrece unha voz sinxela e pode soar robótica. Instala as voces de '
      + 'Google (de balde e sen conexión) para que a app soe natural.',
    detailIosPoor:
      'Podes mellorar a voz en Axustes → Accesibilidade → Contido lido → Voces → Español, '
      + 'descargando a voz mellorada.',
    detailEn:
      'A voz neuronal en inglés (Piper en_US) viaxa dentro da app e funciona sen conexión: toca '
      + '«Probar a voz» para oíla. Os exercicios teñen banco propio e guía dialectal asinada: non '
      + 'se marcan como erro os trazos do inglés afroamericano nin os do falante bilingüe. Ao '
      + 'elixir esta variedade cambian a locución, o micrófono e o idioma da interface.',

    testVoice: '▶ Probar a voz',
    testVoiceA11y: 'Probar como soa a voz',
    installGoogle: '⬇️ Instalar as voces de Google',
    installGoogleA11y: 'Instalar as voces de Google',
    recheck: '🔄 Volver comprobar',
    recheckA11y: 'Volver comprobar a voz',
    installHint:
      'Tras instalar: Axustes → Sistema → Saída de texto a voz → elixe «Motor de voz de Google» e '
      + 'descarga a voz de Español (España). Despois volve aquí e toca «Volver comprobar».',
    voiceStatsSummary: (appPct: number, phonePct: number): string =>
      `Esta semana: ${appPct} % voz Valeria+, ${phonePct} % voz do teléfono`,
    voiceStatsEmpty: 'Esta semana: aínda sen locucións rexistradas',

    privCapture:
      '⏺ CAPTURA DE CORPUS ACTIVA. Esta build garda no dispositivo o audio da quenda de fala. '
      + 'Non é unha build de produción: non debe usarse nunha sesión normal nin quedar no aparello '
      + 'dunha familia.',
    privKicker: 'MICRÓFONO DO EXERCICIO',
    privChecking: 'Comprobando onde se procesa a voz do neno nesta variedade…',
    privLocal: (label: string): string =>
      `En ${label} o recoñecemento faise dentro do teléfono: o audio da quenda de fala non sae `
      + 'do dispositivo.',
    privLocalFailed: (label: string): string =>
      `O paquete de ${label} figura instalado, pero ao escoitar de verdade o recoñecedor do teléfono `
      + 'non arrincou. Para non deixar o exercicio roto, a app volveu ao servizo de recoñecemento '
      + 'do sistema, que pode enviar o audio aos seus servidores. Toca «Volver comprobar» para '
      + 'tentalo outra vez en local.',
    privNotCapable: (label: string): string =>
      `Este dispositivo non sabe recoñecer voz sen conexión, así que en ${label} o audio da quenda de `
      + 'fala procésao o servizo de recoñecemento do sistema, que pode envialo aos seus servidores.',
    privNoService: (label: string): string =>
      `Este dispositivo non expón ningún servizo de recoñecemento de voz, así que en ${label} o xogo `
      + 'de micrófono non pode funcionar. Comproba en Axustes que o recoñecemento de voz do sistema '
      + 'estea instalado e activado.',
    privCanDownload: (label: string): string =>
      `Este móbil pode recoñecer sen conexión, pero fáltalle o paquete de ${label}. Mentres tanto, o `
      + 'audio da quenda de fala procésao o servizo do sistema, que pode envialo aos seus servidores.',
    privNoDownload: (label: string): string =>
      `Falta o paquete de ${label} e esta versión de Android non permite descargalo desde a app. Podes `
      + 'instalalo en Axustes → Sistema → Idiomas → Entrada por voz; ata entón o audio procésao '
      + 'o servizo do sistema.',
    privOffer: (label: string): string =>
      `Se descargas o paquete de ${label}, a voz do neno deixa de saír do teléfono. Ocupa espazo e `
      + 'descárgase unha soa vez; os exercicios funcionan igual se prefires non facelo.',
    privDownload: '⬇️ Descargar o paquete',
    privDownloadA11y: (label: string): string =>
      `Descargar o paquete de recoñecemento de voz en ${label}`,
    privNotNow: 'Agora non',
    privNotNowA11y: 'Non descargar o paquete de voz',
    privRecheckA11y: 'Volver comprobar onde se recoñece a voz',
    privNoteOk: '✓ Paquete descargado. A partir de agora a voz recoñécese dentro do teléfono.',
    privNoteDialog:
      'Abriuse a pantalla de descarga do sistema. Cando remate, toca «Volver comprobar».',
    privNoteCancelled: 'Descarga cancelada. Séguese usando o recoñecemento do sistema.',
    privNoteFailed:
      'Non se puido pedir a descarga neste dispositivo. Podes facelo desde Axustes → Sistema → '
      + 'Idiomas → Entrada por voz.',
    privNoteDeclined: 'Sen problema: os exercicios funcionan igual co recoñecemento do sistema.',
    privLastListen: (local: boolean): string =>
      `Última escoita desta sesión: ${local ? 'no teléfono' : 'servizo do sistema'}.`,
    privRecognizer: (name: string): string => `Recoñecedor do sistema: ${name}.`,
  },

  // Control de ruído babble do panel do adulto.
  noise: {
    kicker: 'RUÍDO DE FONDO (BABBLE)',
    off: 'apagado',
    levelTag: (n: number): string => `nivel ${n}`,
    hint: 'Só o controlas ti: sobe o murmurio de cafetería pouco a pouco se o teu logopeda cho indicou. A app nunca o cambia soa.',
    sliderA11y: 'Nivel de ruído de fondo',
    silence: 'Silencio',
    cafe: 'Cafetería',
  },

  settings: {
    uiLangTitle: 'Idioma da aplicación',
    uiLangHint:
      'Cambia a app enteira: os menús que les ti e tamén o que soa nos '
      + 'exercicios. Se queres a interface nun idioma e os exercicios noutro, '
      + 'cámbiaa despois en «Voz da app».',
    uiLangAuto: 'Automático',
    uiLangAutoHint: 'Segue o idioma dos exercicios.',
    uiLangEs: 'Español',
    uiLangEn: 'English',
    uiLangCa: 'Català',
    uiLangGl: 'Galego',
  },


  // Bloque de Realidade Aumentada. A cámara MIRA, non grava: o texto de
  // consentimento é parte do muro MDR, non adorno — tradúcese enteiro ou non se
  // traduce (unha mestura de idiomas aquí é un consentimento inválido).
  ar: {
    warmupSkip: 'Saltar o quecemento',
    warmupSkipA11y: 'Saltar o quecemento e comezar sen medir o teléfono',
    warmupTimeout: 'O quecemento non respondeu en 60 segundos. Podes repetilo ou saltalo.',
    provisionalNote: 'Nivel provisional: saltouse o quecemento e este teléfono non está medido. Non conta como medida do aparello.',
    catSub: 'Xoga cos sets de Constrúe con Lúa, con Lúa ou sen ela.',
    catLuaSolo: 'SÓ LÚA',
    catSets: 'CADA SET POR SEPARADO',
    catSetsLua: 'CADA SET CON LÚA',
    catCamera: 'Coa cámara',
    catTap: 'Confírmao o adulto',
    catCameraOff: 'Esta tableta non ten a cámara de RA: esta actividade non se abre aquí.',
    catModeSolo: 'Só o set: Lúa non fai falta.',
    catModeLua: 'Set con Lúa: Lúa reacciona ao que pasa na mesa.',
    catRowA11y: (title: string): string => `Abrir ${title}. Ábreo a persoa adulta.`,
    sceneKicker: 'NA MESA · REALIDADE AUMENTADA',
    sceneSub: 'Cámara traseira: toca a mesa e aparecen as pezas do set a tamaño real, paso a paso coma no manual. Despois xógase sobre a maqueta e cada paso confírmalo ti.',
    sceneOpen: 'Ver na mesa (RA)',
    sceneOpenA11y: (title: string): string => `Abrir ${title} na mesa coa cámara traseira`,
    scenePlace: 'Toca a mesa onde está o set',
    sceneSearch: 'Move a tableta amodo para que atope a mesa',
    sceneClose: 'Rematar',
    sceneReplace: 'Recolocar',
    sceneLua: 'Lúa: ',
    sceneUnavailable: 'Esta tableta non pode abrir a escena (precisa ARCore con cámara traseira). Continúa cos botóns desta pantalla.',
    sceneDenied: 'Sen permiso de cámara a escena non se abre. Continúa cos botóns desta pantalla.',
    sceneDone: (n: number): string => `${n} pasos confirmados na mesa.`,
    scenePlay: 'Xogar',
    sceneHide: 'Agochar o modelo',
    sceneShow: 'Ver o modelo',
    sceneStep: (n: number): string => `Paso ${n}`,
    sceneStepHint: (n: number, total: number, pieces: string): string => (pieces ? `Paso ${n} de ${total}: coloca ${pieces} onde flota en cor. O gris xa está posto.` : `Paso ${n} de ${total}: comproba a montaxe co modelo.`),
    sceneLuaHint: 'Pon a Lúa onde aparece a súa figura, mirando cara á tableta, e preme Xogar.',
    sceneStage: 'Polo de agora os pasos confírmaos o adulto: a cámara aínda non recoñece as pezas.',
    title: 'Realidade Aumentada',
    subPreparing: 'Preparando a sesión',
    subUnsupported: 'Non dispoñible neste dispositivo',
    subConsent: 'Antes de acender a cámara',
    subWarmup: 'Quecemento con Lúa',
    subNotApt: 'Este teléfono non dá para estes xogos',
    subLevel: (label: string): string => `Nivel deste teléfono: ${label}`,
    sessionDone: 'Sesión rematada',
    oneMoment: 'Un momento…',

    busyMeasuring: 'Medindo este teléfono… (uns 90 segundos)',
    busyCalibrating: 'Imos xogar a seguir a Lúa polas esquinas (15 segundos)…',
    busyOpeningCamera: 'Abrindo a cámara…',

    noticeAptitudeFailed: 'Non se puido completar a proba neste teléfono. Podes tentalo de novo.',
    noticeCameraBusy: 'Outra aplicación está a usar a cámara. Péchaa e volve tentalo.',
    noticeArServicesOutdated: 'Actualiza «Servizos de Google para RA» desde Play Store e volve tentalo.',
    noticeArServicesMissing: 'Este bloque precisa «Servizos de Google para RA». Acepta a instalación cando cha ofreza.',
    noticeArServicesInstalling: '«Servizos de Google para RA» aínda se está a instalar. Agarda uns segundos e volve tentalo.',
    noticeCameraDenied: 'Sen permiso de cámara non se pode facer o quecemento. Podes concedelo e volver tentalo.',
    noticeCalibrationFailed: 'A calibración non se completou. Coloca o teléfono apoiado, en horizontal, a un palmo e medio da cara e proba outra vez.',
    noticeLaunchFailed: 'O exercicio non chegou a abrirse. Comproba que a app ten permiso de cámara.',
    noticeDenied: 'Sen permiso de cámara non hai exercicios de Realidade Aumentada. O resto da app funciona igual.',
    noticeTimeout: 'O exercicio pechouse porque a cámara deixou de ver a cara do pequeno. Apoia o teléfono en horizontal, a un palmo e medio da súa cara e á altura dos seus ollos, e proba outra vez.',

    noticeNoMeasurement: 'O quecemento rematou sen poder medir nada. Pecha as demais aplicacións que usen a cámara, comproba que hai luz abondo e volve tentalo. En «Ver os sinais en vivo» podes comprobar se a cámara está a entregar imaxe.',
    noticeReviewUnavailable: 'O Modo Revisión non está dispoñible nesta versión da app.',

    busyReview: 'Preparando o Modo Revisión…',
    reviewBanner: 'MODO REVISIÓN · Este teléfono NON está caracterizado. O que fagas aquí non se rexistra, non conta para o neno e non entra no estudo.',
    reviewEnter: 'Modo Revisión (PIN profesional)',
    reviewEnterA11y: 'Entrar no Modo Revisión co PIN profesional',
    reviewPinSubtitle: 'O Modo Revisión abre os exercicios sen o quecemento. Non mide nada: é para revisar as pantallas, non para usar cun pequeno.',

    unsupportedTitle: 'Aquí non se pode xogar aínda',
    unsupportedBody: 'Estes exercicios precisan a cámara frontal e unha versión da app instalada no teléfono (non funcionan na vista previa de Expo Go). Os outros seis bloques de exercicios funcionan exactamente igual de ben.',

    consentTitle: 'Que fai a cámara nestes xogos',
    consentLead1: 'Neste bloque a cámara frontal non grava: ',
    consentLeadStrong: 'mira',
    consentLead2: '. Serve para saber se o teu pequeno redondea os beizos, xira a cabeza cara a un son ou mira un debuxo, e para que o coche, o can ou a mazá reaccionen a ese xesto.',
    consentNoRecordStrong: 'Non se grava nin se garda ningunha imaxe.',
    consentNoRecord: ' Cada fotograma analízase e descártase ao instante.',
    consentNoUploadStrong: 'Ningún vídeo sae do teléfono.',
    consentNoUpload: ' Toda a análise ocorre aquí dentro, sen internet.',
    consentNoFaceIdStrong: 'Non se recoñece a cara de ninguén.',
    consentNoFaceId: ' Só se miden xestos: graos, milisegundos e proporcións.',
    consentMicOffPre: 'En dous dos tres exercicios o ',
    consentMicOffStrong: 'micrófono está apagado',
    consentMicOffPost: ': prémiase o esforzo motor antes de pedir que fale.',
    consentRevoke: 'Podes saír en calquera momento e retirar este permiso desde os axustes de Android.',
    consentAccept: 'Enténdoo e acepto',
    consentAcceptA11y: 'Aceptar o uso da cámara e continuar',
    consentDecline: 'Agora non',

    warmupTitle: 'Un xogo de quecemento de minuto e medio',
    warmupBody1a: 'Cada teléfono é distinto e estes exercicios esixen bastante. Antes de empezar, a app fai unha proba curta —mirar a Lúa, seguila ás esquinas, escoitar dous sons— para saber que pode ofrecer ',
    warmupBody1Strong: 'neste teléfono concreto',
    warmupBody1b: '. Faise unha soa vez.',
    warmupBody2a: 'Apoia o teléfono nun libro ou nunha caixa, en ',
    warmupBody2Strong: 'horizontal',
    warmupBody2b: ', a un palmo e medio da cara do pequeno (uns 30-35 cm), e déixao quieto.',
    warmupStart: 'Empezar o quecemento',
    warmupStartA11y: 'Empezar o quecemento',
    warmupRedo: 'Repetir o quecemento',
    warmupRedoA11y: 'Repetir o quecemento deste teléfono',

    notAptTitle: 'Mellor non forzalo',
    notAptBody: 'Non é un fallo teu nin do pequeno: a cámara e os debuxos en 3D á vez piden máis do que este aparello pode soster, e un exercicio a tiróns non mide nada.',
    notAptNoFrontCamera: 'Este teléfono non ofrece a súa cámara frontal á Realidade Aumentada. Non é cuestión de actualizar nada: os exercicios deste bloque precisan ver a cara do pequeno e aquí non poden.',
    notAptDeviceUnsupported: 'Este teléfono non está entre os que admiten Realidade Aumentada. Non é cuestión de actualizar nada: o resto de bloques de Valeria+ funcionan con normalidade.',
    notAptBack: 'Volver aos bloques',

    levelLabel: (level: string): string => ({
      A: 'Instrumento', B: 'Clínico', C: 'Reducido', D: 'Non apto',
    }[level] ?? level),
    levelNote: (level: string): string => ({
      A: 'Este teléfono mide con precisión abonda: os tres exercicios están dispoñibles e a sesión pode entrar no estudo.',
      B: 'Os exercicios funcionan ben, pero o reloxo da cámara ou a saída de audio non permiten cronometrar o xiro: a localización do son xógase sen rexistrar tempos.',
      C: 'O punteiro deste teléfono é demasiado inestable para tres dianas: a selección por mirada vai con dúas, que é unha elección forzada perfectamente válida.',
      D: 'Este teléfono non sostén a cámara e a escena 3D á vez. O bloque de Realidade Aumentada non aparece; os outros seis funcionan igual de ben.',
    }[level] ?? ''),
    levelHeading: (maker: string, model: string, level: string, label: string): string =>
      `${maker} ${model} · nivel ${level} (${label})`,

    shareProfile: 'Compartir a ficha do teléfono',
    shareProfileA11y: 'Compartir a ficha técnica deste teléfono',
    shareTitle: 'Valeria+ · ficha de aptitude do teléfono',
    shareHeader: 'VALERIA+ · Censo de dispositivos (bloque de Realidade Aumentada)',
    shareMaker: 'Fabricante', shareModel: 'Modelo', shareOs: 'Sistema',
    shareLevel: 'NIVEL DE APTITUDE',
    shareFps: 'fps sostidos (p5)', shareThermal: 'Caída térmica',
    shareTimestamps: 'Marcas de tempo de cámara', shareJitter: 'Jitter de audio',
    shareJitterNone: 'sen medir (sen montaxe)',
    sharePointer: 'RMS do punteiro', shareImu: 'IMU dispoñible',
    shareYes: 'si', shareNo: 'non',
    shareScreen: 'Pantalla', shareSeparation: 'Separación acadable con 3 dianas',
    shareFooter: (date: string): string =>
      `Medido o ${date}. Sen datos do neno: é a ficha do aparello.`,

    exercisesKicker: 'EXERCICIOS DISPOÑIBLES',
    practiceA11y: (name: string): string => `Practicar ${name}`,
    unavailableA11y: (name: string): string => `${name}: non dispoñible neste teléfono`,
    flagGameOnly: 'Xógase, pero sen cronometrar o xiro: fai falta unha montaxe de altofalantes.',
    flagTwoTargets: 'Con dous debuxos en pantalla: neste teléfono tres quedarían demasiado xuntos.',
    flagUnavailable: 'Non dispoñible neste teléfono.',

    liveSignals: 'Ver os sinais en vivo',
    liveSignalsA11y: 'Ver os sinais en vivo, ferramenta para a logopeda',
    liveSignalsSub: 'Para a logopeda: distancia, graos de xiro, apertura de beizos e fotogramas por segundo, en cru. Sen reforzo e sen rexistrar nada.',

    setupTitle: 'Como colocar o teléfono',
    setupBody: 'Apoiado nun libro, nunha caixa ou contra a parede, en horizontal, a un palmo e medio da cara. A pantalla avisa en verde cando a posición vale. Se o teléfono se move durante un ensaio, ese ensaio anúlase: é preferible perdelo a apuntalo mal.',

    measuredTitle: 'O que se mediu',
    mdrNote: 'Estes son datos en bruto, non unha valoración. A app mide e anota; quen interpreta se isto é moito ou pouco para o voso pequeno é a vosa logopeda.',
    backToExercises: 'Volver aos exercicios',
    streakLine: (days: number, level: number, levelName: string): string =>
      `${days} ${days === 1 ? 'día' : 'días'} de racha · Nivel ${level} · ${levelName}`,

    rowTrials: 'Ensaios xogados',
    rowVoided: 'Ensaios anulados (o teléfono moveuse)',
    rowHoldMax: 'Sostén máis longo',
    rowHoldMean: 'Sostén medio',
    rowHoldTarget: 'Obxectivo fixado por vós',
    rowCatchTrials: 'Ensaios sen son (control)',
    rowTimedTurns: 'Xiros medidos con reloxo',
    rowTimedTurnsNone: 'ningún: xogouse sen cronómetro',
    rowLatencyMedian: 'Latencia mediana do xiro',
    rowTargets: 'Dianas en pantalla',
    rowDwellMean: 'Fixación media ata elixir',
    rowAcquisitionMean: 'Tempo medio de busca espacial',
    rowJitterRms: 'Estabilidade angular (Jitter RMS)',
    rowThrowVelocityMean: 'Velocidade media de lanzamento',
    rowThrowLatency: 'Latencia media de lanzamento',
    rowAimDeviation: 'Desviación media de puntería',
    rowMimicHoldMean: 'Sostén medio de praxia',
    rowSymmetryMean: 'Simetría bilateral media',
  },
  academy: {
    back: '‹ Volver',
    backA11y: 'Volver ao hub de Academy',
    headerTitle: 'Academy',
    headerSub: 'Entende que lle pasa ao teu pequeno e como acompañalo, en cápsulas de dous minutos.',
    langFallbackNotice: 'As cápsulas de formación aínda non están en galego: léelas en castelán. O resto da app e todos os exercicios si están en galego.',
    progressTxt: (completed: number, total: number, pct: number): string => `${completed}/${total} · ${pct}%`,
    xpTxt: (xp: number): string => `${xp} XP`,
    hubCardTag: 'PARA TI',
    hubCardSub: 'Entende o trastorno antes de exercitalo: Linguaxe, Hipoacusia, Dislalias, Dislexia e TEA.',
    hubCardComplete: 'Formación completada',
    hubCardProgress: (completed: number, total: number, pct: number): string => `${completed}/${total} unidades · ${pct}%`,
    hubCardA11y: (completed: number, total: number): string => `Valeria Academy: formación para coidadores. ${completed} de ${total} cápsulas completadas.`,
    nextStepKicker: 'EMPEZA POR AQUÍ',
    nextStepReason: (domain: string): string => `Suxerido pola ficha: ${domain}.`,
    priorityA11y: (title: string, domain: string): string => `Prioridade suxerida: ${title}. Dominio ${domain}.`,
    whyKicker: 'POR QUE ESTA CÁPSULA?',
    readTime: (min: number): string => `${min} min de lectura`,
    startCapsule: 'Empezar a cápsula',
    domainsKicker: 'DOMINIOS FORMATIVOS',
    domainCardA11y: (label: string, completed: number, total: number, level: string): string => `${label}. ${completed} de ${total} completadas. Nivel ${level}.`,
    comingSoon: 'Proximamente',
    slideOf: (cur: number, total: number): string => `Diapositiva ${cur} de ${total}`,
    nextSlide: 'Seguinte',
    takeQuiz: 'Facer o quiz',
    quizKicker: 'MICROQUIZ · COMPROBACIÓN',
    quizSub: 'Responde a estas preguntas para fixar o aprendido.',
    questionOf: (cur: number, total: number): string => `Pregunta ${cur} de ${total}`,
    passedTitle: 'Cápsula superada!',
    failedTitle: 'Case o tes',
    scoreSub: (pct: number): string => `Acertaches o ${pct}% das preguntas.`,
    passRequirement: (threshold: number): string => `Precisas polo menos ${threshold}% para superala. Repasa e volve tentalo!`,
    claimXp: (xp: number): string => `Reclamar +${xp} XP`,
    reviewAndRetry: 'Repasar e reintentar',
    close: 'Pechar',
    closeA11y: 'Pechar a xanela de Academy',
    badgesKicker: 'INSIGNIAS DO DOMINIO',
    noBadgesYet: 'Completa cápsulas para desbloquear insignias.',
    capsulesKicker: 'CÁPSULAS DISPOÑIBLES',
    completedTag: 'COMPLETADA',
    perfectTag: '100% PERFECTO',
    deviceGuideTitle: 'Hipoacusia / Xordeira',
    deviceGuideProgress: (completed: number, total: number, pct: number, level: string): string => `${completed}/${total} guías · ${pct}% · ${level}`,
    tabClinicalConcepts: 'Conceptos clínicos',
    tabDeviceManagement: 'Manexo de dispositivos',
    earAnatomyCaption: 'Como viaxa o son ata a cóclea.',
    markSeen: 'Marcar como vista',
    seenTag: '✓ Vista',
    claimGuideXp: (xp: number): string => `+${xp} XP`,
    badgesTxt: (count: number): string => `${count} ${count === 1 ? 'insignia' : 'insignias'}`,
    backToCapsules: 'Volver ás cápsulas',
    signPreviewTitle: 'Configuracións de man debuxadas',
    signPreviewSub: 'As 27 letras do alfabeto dactilolóxico están na cápsula «O alfabeto dactilolóxico».',
    nextQuestion: 'Seguinte pregunta',
    seeResult: 'Ver o resultado',
    exitQuiz: 'Saír',
    receptiveLang: 'Linguaxe Receptiva (Comprensión)',
    expressiveLang: 'Linguaxe Expresiva (Produción / Fala)',

    // Rótulos dos esquemas vectoriais de hardware auditivo. Van dentro do SVG e
    // por iso están CENTRADOS: ancorados á esquerda, o inglés (máis longo) saía
    // do viewBox de 200.
    schema: {
      earA11y: 'Esquema do oído co percorrido do son en cinco pasos: orella, conduto, tímpano, ósos pequenos e cóclea, e o nervio cara ao cerebro.',
      earBrain: 'Cerebro',
      earSteps: ['A orella recolle o son.', 'O son viaxa polo conduto.', 'O tímpano vibra.', 'Tres ósos pequenos pasan a vibración.', 'A cóclea convértea en sinal; o nervio lévaa ao cerebro.'] as readonly string[],
      earOuter: 'Externo',
      earMiddle: 'Medio',
      earCochlea: 'Cóclea',
      aidA11y: 'Esquema dun audiófono retroauricular: corpo, tubo e molde.',
      aidMic: 'Micrófono',
      aidMold: 'Molde',
      aidTube: 'Tubo',
      ciA11y: 'Esquema dun implante coclear: procesador externo, antena con imán e electrodos na cóclea.',
      ciProcessor: 'Procesador',
      ciCoil: 'Antena / imán',
      ciElectrodes: 'Electrodos',
      baA11y: 'Esquema dun implante osteointegrado: procesador, piar ancorado ao óso e transmisión por vía ósea.',
      baAbutment: 'Piar (óso)',
      baProcessor: 'Procesador',
      baBone: 'Vía ósea',
    },
  },
  sensory: {
    blockTag: 'MÓDULO SENSORIAL',
    blockTitle: 'Adaptación a sons',
    blockSubtitle: 'Familiarización auditiva gradual, modulación e anticipación visual ante sons cotiáns.',
    xpTotal: (xp: number): string => `${xp} XP`,
    sessionsCount: (n: number): string => `${n} ${n === 1 ? 'sesión' : 'sesións'}`,
    clinicalNoticeTitle: 'Muro de Control Adulto e Seguridade',
    clinicalNoticeBody:
      'Ti configuras a intensidade e a duración. O neno ou a nena pode pedir unha pausa ou deter o exercicio en calquera momento. Parar nunca é un fallo nin resta progreso.',
    activitiesHeader: 'ACTIVIDADES SENSORIAIS',
    // SEN-01 · Escoita previa do adulto (ACOPROS, 3.ª rolda).
    previewKicker: 'ESCOITA PREVIA · SÓ PARA O ADULTO',
    previewBody: 'Escoita os once sons antes de escoller actividade, sen configurar nada. Faino sen o neno diante: non é unha sesión de exposición e non se rexistra.',
    previewPlayAll: 'Escoitar todos',
    previewStop: 'Parar',
    previewItemA11y: (label: string, playing: boolean): string => (playing ? `Parar ${label}` : `Escoitar ${label}`),
    // SEN-03 · Que distingue cada actividade.
    startingPointKicker: 'PUNTO DE PARTIDA DESTA ACTIVIDADE',
    sharedScreenNote: 'As seis actividades usan esta mesma pantalla. O que cambia é o obxectivo e o punto de partida: o son, a intensidade, a duración e quen arrinca o son. Todo se pode cambiar abaixo.',
    startSound: (s: string): string => `Son: ${s}`,
    startIntensity: (n: number): string => `Intensidade: ${n} de 5`,
    startDuration: (d: string): string => `Quenda: ${d}`,
    agencyChild: 'A sinal do menor (preme o adulto)',
    agencyAuto: 'Entra só ao rematar a conta atrás',
    pilotBadge: 'PILOTO FUNCIONAL',
    inDevBadge: 'PROXIMAMENTE',
    availableTag: 'Dispoñible',
    inDevTag: 'En desenvolvemento',

    // Prescrición do logopeda sobre as seis actividades (PIN profesional).
    prescribedOf: (active: number, total: number): string => `${active} de ${total} recomendadas`,
    notPrescribed: 'Non recomendada',
    pinSubtitle: 'Introduce o PIN de 4 díxitos do logopeda para elixir que actividades sensoriais practica a familia.',
    proUnlocked: 'Modo profesional desbloqueado.',
    savePrescription: 'Gardar Configuración profesional',
    saveHelper: 'A selección gárdase no dispositivo e a edición bloquéase de novo.',
    savedPrescription: (n: number): string => `Configuración profesional gardada · ${n} actividades sensoriais activas.`,
    lockedHint: 'Modo Familia · só o logopeda pode cambiar que actividades sensoriais se practican.',
    prescriptionEmpty: 'Sen actividades recomendadas. O logopeda decide cales se practican.',
    completedTimes: (n: number): string => `Completada ${n} ${n === 1 ? 'vez' : 'veces'}`,

    isa01Title: 'O meu son, o meu botón',
    isa01Desc: 'Construír control, axencia e previsibilidade sobre o estímulo sonoro.',
    isa02Title: 'Semáforo de sons',
    isa02Desc: 'Asociar sinal visual, inicio e fin do estímulo.',
    isa03Title: 'Detective de sons',
    isa03Desc: 'Identificar sons cotiáns sen sobrecarga.',
    isa04Title: 'Preto e lonxe',
    isa04Desc: 'Explorar distancia e intensidade baixo control adulto.',
    isa05Title: 'Atopa a voz',
    isa05Desc: 'Práctica de figura-fondo simple con ruído suave.',
    isa06Title: 'Ambientes vivos cotiáns',
    isa06Desc: 'Simulación controlada de aula escolar, centro comercial e rúa con tráfico e obras.',

    catAll: 'Todos',
    catEcological: 'Ambientes vivos (Colexio, Súper, Rúa)',
    catAppliances: 'Electrodomésticos',
    catAlerts: 'Alertas e Natureza',
    ecologicalBadge: 'AMBIENTE VIVO SIMULADO',

    adultGateTag: 'CONTROL ADULTO · CONFIGURACIÓN',
    prepTitle: 'Preparación da Sesión',
    customizeFold: 'Cambiar son, intensidade ou duración',
    prepSubtitle: 'Axusta os parámetros antes de ceder o dispositivo.',
    selectStimulusLabel: 'Estímulo ou ambiente acústico',
    selectCategoryLabel: 'Filtrar por tipo de contorna',
    intensityLabel: 'Intensidade sonora relativa',
    intensityHint1: 'Nivel 1: Moi suave (filtrado sublimiar)',
    intensityHint2: 'Nivel 2: Suave (volume baixo confortable)',
    intensityHint3: 'Nivel 3: Media (volume ambiente controlado)',
    intensityHint4: 'Nivel 4: Moderada (estímulo natural graduado)',
    intensityHint5: 'Nivel 5: Media-alta (achegamento ecolóxico)',
    durationLabel: 'Duración da microexposición',
    tierMicro: 'Micro (3s)',
    tierShort: 'Curta (7s)',
    tierMedium: 'Media (15s)',
    tprStrategyTitle: 'Estratexia de regulación asociada (TPR)',
    startWithChildBtn: 'Iniciar a sesión co neno/a',

    anticipationKicker: 'ANTICIPACIÓN VISUAL',
    anticipationSub: 'O son vai comezar sen sorpresas.',

    exploringTag: 'EXPLORACIÓN CONTROLADA',
    listeningNotice: 'Son en reprodución. Mantén a calma.',
    pressToStartNotice: 'Toca o botón cando esteas preparado/a para escoitar.',
    noAudioNotice: 'Este dispositivo non reproduce o estímulo sonoro.',
    noAudioWarning:
      'Este dispositivo non pode reproducir o son do exercicio. A sesión pódese percorrer, pero NON hai estímulo auditivo: non a uses como exposición real.',
    luaQuietHint: 'Lúa acompaña en silencio e tranquilidade.',
    mySoundMyButton: 'O meu son, o meu botón',
    soundActiveBtn: 'Escoitando…',
    askPauseBtn: 'Pedir unha pausa',
    stopActivityBtn: 'Deter',

    pausedTag: 'PAUSA SEGURA',
    pausedTitle: 'Pausa para regularse',
    pausedSubtitle: 'Parar está ben e é parte da aprendizaxe.',
    stoppingIsOkTitle: 'A autorregulación é un éxito',
    stoppingIsOkBody:
      'Decidiches pausar. Respira fondo ou realiza a estratexia de calma antes de continuar.',
    tryThisStrategy: 'Estratexia de calma suxerida:',
    resumeBtn: 'Retomar o son',
    closeAndRateBtn: 'Finalizar e rexistrar',

    sessionCloseTag: 'REXISTRO CLÍNICO ADULTO',
    sessionSummaryTitle: 'Valoración da Sesión',
    sessionSummarySub: 'O adulto rexistra a resposta. A participación sempre suma progreso.',
    childResponseLabel: 'Como respondeu o neno ou a nena?',
    respCalm: 'Tranquilo / Regulado',
    respAttentive: 'Atento / Con curiosidade',
    respSensitive: 'Sensible / Pediu unha pausa',
    respOverwhelmed: 'Incomodidade / Detención temperá',
    tprAppliedToggle: 'Realizouse a estratexia de calma (TPR)',
    saveSessionBtn: 'Gardar a sesión e sumar XP',

    wellDoneTitle: 'Sesión completada!',
    wellDoneSub: 'Exploraches e regulaches a escoita con éxito.',
    xpAddedToSensorySilo: 'Engadidos ao progreso de Integración Sensorial',
    backToSensoryListBtn: 'Volver ás actividades sensoriais',
  },

  // O Encerado Máxico de Lúa · Módulo de Grafomotricidade, Escritura e Dislexia
  writing: {
    kicker: 'ENCERADO MÁXICO DE LÚA',
    title: 'Grafomotricidade e Escritura',
    sub: 'Trazado guiado con lapis óptico · Dislexia e discriminación de grafemas',
    tabCritical: 'Letras críticas',
    tabWarmup: 'Lazos',
    tabFree: 'Encerado libre',
    // O que soa é o NOME da letra, non o fonema illado: o botón di o que fai.
    hearModel: 'Oír a letra',
    clearCanvas: 'Limpar o encerado',
    undo: 'Desfacer',
    toggleGuide: 'Pauta Montessori',
    checkStroke: 'Comprobar o trazo!',
    strokeCompleted: 'Trazo perfecto!',
    strokeCompletedSub: 'Seguiches a dirección e a orde sen dubidar.',
    strokeAlmost: 'Case o tes!',
    strokeAlmostSub: 'Segue as frechas e os puntos de control en orde.',
    strokeColor: 'Cor do xiz máxico',
    strokeWidth: 'Grosor do trazo',
    targetLetter: (l: string): string => `Traza a letra: ${l}`,
    targetWord: (w: string): string => `Escribe a palabra: ${w}`,
    targetLoop: 'Segue o camiño de Lúa sen levantar o lapis',
    nextExercise: 'Seguinte trazo →',
    prevExercise: 'Trazo anterior',
    progress: (curr: number, total: number): string => `Trazo ${curr} de ${total}`,
    congratsTitle: 'Encerado completado!',
    congratsSub: 'Completaches todos os trazos da serie con gran destreza.',


    // Barra de ferramentas: só se len en voz alta (lector de pantalla).
    colorTurquoise: 'Xiz turquesa',
    colorGold: 'Xiz dourado',
    colorCoral: 'Xiz coral',
    colorSky: 'Xiz azul ceo',
    colorViolet: 'Xiz lavanda',
    widthFine: 'Trazo fino',
    widthMedium: 'Trazo medio',
    widthThick: 'Trazo groso',
  },

  luaHub: {
    title: 'Aventuras con Lúa',
    subtitle: 'Actividades de linguaxe e comunicación por idade',
    allAges: 'Todas',
    band02: '0–2 anos',
    band23: '2–3 anos',
    band34: '3–4 anos',
    band45: '4–5 anos',
    band57: '5–7 anos',
    band710: '7–10 anos',
    bandSubtitle02: 'Atención conxunta, imitación e vocalizacións',
    bandSubtitle23: 'Vocabulario e fonoloxía temperá',
    bandSubtitle34: 'Instrucións, pragmática e fluidez suave',
    bandSubtitle45: 'Narrativa, sintaxe e conceptos',
    bandSubtitle57: 'Conciencia fonolóxica e estratexias de fluidez',
    bandSubtitle710: 'Linguaxe abstracta, narrativa complexa e autorregulación',

    secAssessmentTitle: 'Exercicios con Lúa',
    secAssessmentSub: 'Lúa pide unha cousa cada vez, graduada por idade. Acerte ou non, devólvella ben dita, sen dicirlle que está mal.',
    secAssessmentBadge: (n: number): string => `${n} exercicios`,
    secStoriesTitle: 'Contos con Lúa',
    secStoriesSub: '10 historias ilustradas con comprensión, vocabulario clave e debuxo libre.',
    secStoriesBadge: (n: number): string => `${n} contos`,
    secSongsTitle: 'Outras actividades',
    secSongsSub: '10 cancións e xogos de ritmo e movemento, con pausas activas.',
    secSongsBadge: (n: number): string => `${n} cancións`,

    evalProgress: (curr: number, total: number): string => `Exercicio ${curr} de ${total}`,
    evalClinicalSupport: 'Pauta de apoio para o adulto',
    evalAdultCue: 'Para o adulto',
    evalAdultRecord: 'Rexistro do adulto',
    evalAdultRecordHint: 'Observa o pequeno e marca o que fixo. Isto non o elixe el.',
    activityFinish: 'Rematar e gañar o premio',
    activityDone: 'Actividade completada! Lúa viuno.',
    sectionEmptyForBand: 'Aínda non hai nada desta sección para esta idade.',
    gameBlankSlot: 'Espazo libre',
    gameClue: (n: number): string => `Pista ${n}`,
    gameMatchedPair: 'Parella atopada!',
    gameTryAgain: 'Proba con outra tarxeta',
    gameSeqGood: 'Moi ben! Segue a orde',
    secGamesTitle: 'Xogos con Lúa',
    secGamesSub: 'Xogos de selección: memorama, imaxe-palabra, sons iniciais, secuencias, clasificación, atención e pistas.',
    secGamesBadge: (n: number): string => `${n} xogos`,
    evalTargetReinforcement: 'Excelente resposta!',
    evalRecastModel: 'Modelado suxerido (sen castigo)',
    evalAdultGuidance: 'Guía clínica práctica',
    evalPlayAudio: 'Escoitar outra vez',
    evalNextQuestion: 'Seguinte exercicio →',
    evalPrevQuestion: '← Anterior',
    evalFinishBand: 'Completar a serie',
    evalBandCompletedTitle: 'Serie completada!',
    evalBandCompletedSub: 'Fixeches todos os exercicios desta idade con Lúa.',
    evalBackToHub: 'Volver ao módulo',
    evalTryAgain: 'Repetir a serie',

    storyPages: (curr: number, total: number): string => `Páxina ${curr} de ${total}`,
    storyReadAloud: 'Ler en voz alta',
    storyVocabTitle: 'Vocabulario clave',
    storyQuestionsTitle: 'Preguntas de comprensión',
    storyDrawingPrompt: 'Debuxa con Lúa',
    storyOpenDrawing: 'Abrir o lenzo de debuxo',

        rhythmTitle: 'Recitado rítmico',
    rhythmHint: 'A app non canta: recita a letra a un pulso constante. Seguide o punto que se acende e dicide un verso por compás. Serve para marcar sílabas, baixar a velocidade da fala e practicar o acento.',
    rhythmStart: '▶ Recitar a pulso',
    rhythmStop: '■ Parar o pulso',
    rhythmTempo: (bpm: number): string => `${bpm} pulsos por minuto`,
    rhythmA11y: (bpm: number, beats: number): string =>
      `Metrónomo visual: ${bpm} pulsos por minuto, ${beats} pulsos por verso.`,

    songPlayTrack: 'Reproducir a canción',
    songSingNote: 'Lúa non canta: cántala ti. É unha canción tradicional que seguramente xa coñeces; cántaa á túa maneira e ao teu ritmo.',
    songMotorInstructions: 'Instrucións de movemento',
    songPraxiasTitle: 'Praxias e articulación',

    printableAges: (age: string): string => `Idade recomendada: ${age}`,
  },

  steam: {
    hubTileTitle: 'Constrúe con Lúa',
    hubTileDesc: 'Sete mundos STEAM con pezas e Lúa.',
    hubTileMeta: (n: number): string => `${n} mundos`,
    hubTileA11y: (n: number): string => `Constrúe con Lúa: ${n} mundos STEAM con pezas e Lúa`,
    hubTileHint: 'Abre os mundos, os seus retos por idade e o perfil de adaptación.',
    worldsKicker: 'MUNDOS STEAM',
    worldsNote: 'Cada mundo ten un fenómeno real e cinco retos, de 0 a 6 anos.',
    worldMeta: (n: number): string => `${n} retos · 0–6 anos`,
    worldA11y: (title: string): string => `Abrir o mundo ${title}. Ábreo a persoa adulta.`,
    worldHint: 'Amosa o fenómeno, os cinco retos por idade e as prácticas enlazadas.',
    luaSoloTile: 'Só Lúa',
    luaSoloTileMeta: (n: number): string => `${n} actividades · sen pezas, coa cámara`,
    luaSoloTileA11y: 'Abrir Só Lúa: actividades coa cámara e sen pezas. Ábreo a persoa adulta.',
    luaSoloNotLinked: 'Lúa non está enlazada: a actividade xógase igual, só na tableta.',
    luaSoloNote: 'Sen pezas na mesa. A cámara frontal mira a cara do neno e as imaxes non se gardan.',
    luaSoloAges: (ages: string): string => `${ages} anos`,
    luaSoloStart: 'Abrir a cámara',
    luaSoloStartA11y: (title: string): string => `Abrir a cámara para ${title}`,
    luaSoloLuaNote: 'A Lúa física cambia de cara ao comezar e ao rematar, non durante o xesto.',
    luaSoloUnavailable: 'Este aparello non pode abrir esta actividade co seu nivel de cámara.',
    recommended: 'Recomendado',
    profileKicker: 'PERFIL DE ADAPTACIÓN',
    profileNone: 'Sen perfil',
    profileTitle: (name: string): string => `Perfil: ${name}`,
    profileHint: 'Escólleo a persoa adulta con PIN. Axusta os mundos; a app nunca o deduce.',
    profileA11y: (name: string): string => `Perfil de adaptación: ${name}. Cambialo pide o PIN.`,
    profilePinSubtitle: 'Introduce o PIN para cambiar o perfil de adaptación.',
    profileSheetTitle: 'Perfil de adaptación',
    profileSheetBody: 'Cambia como se presentan os mundos: que se recomenda primeiro, se Lúa reacciona sen luces e se se ofrece o Test de Ling. Non abre nin pecha actividades.',
    profileOptionA11y: (name: string): string => `Escoller o perfil ${name}`,
    profiles: {
      hearing_ic: { name: 'Audiófono ou implante', note: 'Ofrece o Test de Ling antes de comezar. O pulso vese, non se oe: usa o metrónomo de luz.' },
      autism_tea: { name: 'Anticipación e calma', note: 'Le o microconto antes de montar. Lúa reacciona sen luces nin vibración. Avisa antes de cada cambio.' },
      dyslexia: { name: 'Ritmo e sílabas', note: 'Busca o pulso silábico no Set 2 e segue na mesa co bloque de dislexia.' },
      speech_motricity: { name: 'Sopro e boca', note: 'O Set 4 traballa o sopro con boquilla individual. Sen esixir sons: xógase co aire.' },
    },
    back: 'Volver',
    backA11y: 'Volver á pantalla anterior',
    phenomenonKicker: 'O FENÓMENO',
    storyBefore: 'Antes de montar',
    storyAfter: 'Ao recoller',
    challengesKicker: 'RETOS POR IDADE',
    challengeMeta: (age: string, stage: string, minutes: number): string => `${age} anos · ${stage} · ${minutes} min`,
    challengeA11y: (title: string, age: string): string => `Abrir o reto ${title}, de ${age} anos.`,
    warmupKicker: 'QUECEMENTO EN AVENTURAS CON LÚA',
    warmupStory: (title: string): string => `Conto: ${title}`,
    warmupSong: (title: string): string => `Canción: ${title}`,
    warmupGame: (title: string): string => `Xogo: ${title}`,
    warmupA11y: (title: string): string => `Abrir ${title} en Aventuras con Lúa`,
    tabletopKicker: 'PRÁCTICAS DE MESA ENLAZADAS',
    tabletopA11y: (title: string): string => `Abrir a práctica de mesa ${title}`,
    academyKicker: 'CÁPSULA PARA A PERSOA ADULTA',
    academyOpen: 'Abrir en Academy',
    academyA11y: 'Abrir a cápsula deste mundo en Academy',
    profileNoteKicker: 'AXUSTE DO PERFIL',
    lingFirst: 'Test de Ling antes de comezar',
    lingFirstA11y: 'Abrir o Test de Ling antes do reto',
    standKicker: 'Soporte da tableta',
    stand: (cm: number, deg: number): string => `${cm} cm de alto · ${deg}° de inclinación. O neno mira a mesa, non a pantalla.`,
    cycleTitle: 'Ciclo en tres pasos',
    stepObserve: '1. Observa',
    stepTry: '2. Experimenta',
    stepBuild: '3. Constrúe',
    silenceStart: 'Comezar os 5 s de silencio',
    silenceStartA11y: 'Comeza o silencio de cinco segundos. Non soa nada.',
    silenceAgain: 'Repetir o silencio',
    silenceLeft: (seconds: number): string => `Silencio: ${seconds}`,
    silenceDone: 'Agora, a pregunta.',
    hintN1: 'Pista 1 · Pregunta',
    hintN2: 'Pista 2 · Modelo coas mans',
    hintA11y: (label: string): string => `${label}. Ábrese ou péchase.`,
    eventsKicker: 'CONFIRMA O QUE PASA NA MESA',
    eventsNote: 'Preme cando o neno o faga. Lúa reacciona despois do fenómeno, nunca enriba.',
    eventA11y: (title: string): string => `Confirmar: ${title}`,
    luaKicker: 'LÚA',
    luaLinked: 'Lúa enlazada: a cara sae cara ao aparello.',
    luaMirror: 'Lúa sen enlace: a cara vese aquí, na tableta.',
    vibrationLabel: 'Vibración do cubo',
    vibrationOff: 'Apagada',
    vibrationOn: 'Acendida, nivel mínimo',
    vibrationA11y: 'Vibración do cubo de Lúa. Preme para acendela ou apagala',
    luaWaiting: 'Agardando a que remate o son…',
    luaFace: (face: string): string => `Cara de Lúa: ${face}`,
    luaIdle: 'Lúa agarda.',
    wordKicker: 'PALABRA PARA A PERSOA ADULTA',
    tprKicker: 'Orde en inglés (TPR)',
    criterionKicker: 'CONSÉGUESE CANDO',
    observationKicker: 'QUE ANOTAR (SEN PUNTUAR)',
    achieved: 'Reto conseguido',
    achievedA11y: 'A persoa adulta marca o reto como conseguido. Lúa celébrao.',
    achievedDone: 'Feito. Lúa celébrao. Parar á metade tamén vale.',
    spatial: {
      dimensions: 'Grande e pequeno',
      shapes: 'Formas',
      position: 'Posición',
      orientation: 'Orientación',
      quantity: 'Cantidade',
      deictics: 'Aquí e alí',
      properties: 'Propiedades',
      pattern: 'Serie',
    },
    axes: {
      auditory_perception: 'Percepción auditiva',
      phonology_speech: 'Fonoloxía e fala',
      lexicon_semantics: 'Léxico e semántica',
      morphosyntax_narrative: 'Frases e narración',
      interaction_pragmatics: 'Interacción',
      sensory_regulation: 'Regulación sensorial',
      graphomotor: 'Grafomotricidade',
    },
    faces: {
      neutra: 'neutra', atenta: 'atenta', animo: 'animando', fase_veredicto: 'pensando', lo_dijo: 'díxoo!',
      nivel: 'sobe de nivel', impulso: 'impulso', calma: 'calma', no_coincide: 'outra vez', exito: 'éxito',
      alegria: 'alegría', amor: 'tenrura', gratitud: 'gratitude', tranquilidad: 'tranquila', esperanza: 'esperanza',
      orgullo: 'orgullo', inspiracion: 'curiosa', diversion: 'divertida', dormida: 'durmida', mision: 'misión',
      antojo: 'antollo', ronroneo: 'ronroneo', comiendo: 'comendo', celebrando: 'celebrando', serena: 'serena',
      ficha: 'ficha', insignia: 'insignia', accesorio: 'accesorio',
    } as Record<string, string>,
  },
  followUp: {
    kicker: 'entre consultas',
    title: 'Seguimento',
    entryTitle: 'Seguimento entre consultas',
    entrySub: 'O recomendado fronte ao feito, semana a semana, e notas co profesional',
    adminName: 'Administración',
    pinLocked: 'Demasiados intentos. Agarda 30 segundos.',
    pinSubtitle: 'Cada profesional entra co seu propio PIN de 4 díxitos. O que recomenda e escribe queda asinado co seu nome.',
    hiddenNotPlanned: (n: number) => `${n} actividade${n === 1 ? '' : 's'} non recomendadas: só as ve o profesional co seu PIN.`,
    proActive: (name: string) => `Profesional: ${name}`,
    familyMode: 'Modo familia · só o recomendado',
    adherenceTitle: 'Feito fronte a recomendado',
    thisWeek: 'sesións esta semana',
    pctOfPlan: (p: number) => `${p} % do recomendado`,
    weekOf: (d: string) => `Semana do ${d}`,
    doneOfPlanned: (d: number, p: number) => `${d} de ${p} sesións`,
    noPlan: 'Aínda non hai frecuencia recomendada. Fíxaa o profesional co seu PIN.',
    legendDone: 'Feito',
    legendPlanned: 'Recomendado',
    planTitle: 'Frecuencia recomendada',
    planSubPro: 'Sesións por semana de cada área. Gárdase co teu nome e a data.',
    planSubFamily: 'O que recomendou o profesional para a casa.',
    perWeek: (n: number) => `${n} ${n === 1 ? 'vez' : 'veces'} por semana`,
    signedBy: (who: string, date: string) => `Recomendado por ${who} o ${date}`,
    savePlan: 'Gardar a frecuencia',
    planSaved: 'Frecuencia gardada',
    less: (a: string) => `Unha sesión menos de ${a}`,
    more: (a: string) => `Unha sesión máis de ${a}`,
    areas: { audicion: 'Audición', lenguaje: 'Linguaxe', tea: 'Comunicación (TEA)', dislexia: 'Lectoescritura', pares: 'Pares mínimos', expansion: 'Vocabulario', sensorial: 'Sensorial', escritura: 'Escritura', aventuras: 'Aventuras con Lúa', ra: 'Realidade Aumentada', tpr: 'Cápsulas TPR', steam: 'Retos STEAM' },
    notesTitle: 'Notas co profesional',
    notesDisclaimer: 'Canle sen présa: o profesional leo na seguinte revisión. Non é para urxencias nin dá consellos automáticos. Se hoxe che preocupa algo, chama ao teu centro; nunha urxencia, ao 112.',
    noNotes: 'Aínda non hai notas.',
    fromFamily: 'Familia',
    fromPro: 'Profesional',
    imported: 'recibida por código',
    reviewed: (who: string, date: string) => `Lida por ${who} o ${date}`,
    pendingBadge: (n: number) => `${n} sen ler`,
    familyNoteLabel: 'A túa dúbida ou observación',
    familyNotePh: 'Por exemplo: esta semana di «ato» en vez de «gato» cando está canso.',
    saveFamilyNote: 'Gardar nota para o profesional',
    noteSaved: 'Nota gardada',
    importLabel: 'Enviáronche indicacións por mensaxe?',
    importPh: 'Pega aquí VALERIA-NOTA2:…, VALERIA-VINCULO1:… ou VALERIA-LEIDO2:…',
    importBtn: 'Importar código',
    importOk: 'Indicacións engadidas',
    importBad: 'Ese código non é válido. Cópiao enteiro.',
    proNoteLabel: (name: string) => `Indicación de ${name} para a familia`,
    proNotePh: 'Indicación escrita para a casa.',
    saveProNote: 'Gardar neste aparello',
    makeCode: 'Enviar como código',
    makeCodeHelp: 'Xera un código cifrado e asinado (ou QR se cabe) para enviar por mensaxe.',
    codeShareTitle: 'Seguimento · Valeria+',
    codeShareIntro: 'Abre Valeria+ › Seguimento e pega este código ou toca a ligazón valeria://:',
    markReviewed: (n: number) => `Marcar ${n} nota${n === 1 ? '' : 's'} da familia como lida${n === 1 ? '' : 's'}`,
    shareTitle: 'Outros centros',
    shareSub: 'Se o autorizas, calquera profesional que siga ao neno (logopeda, otorrino, atención temperá) pode ler este resumo: a frecuencia recomendada e o feito. Non inclúe a ficha clínica nin se conecta con ningunha historia clínica.',
    consentLabel: 'Autorizo compartir o resumo',
    consentOn: (date: string) => `Autorizado o ${date}. Podes retiralo cando queiras.`,
    consentRevoked: (date: string) => `Autorización retirada o ${date}.`,
    consentOff: 'Sen autorización: o resumo non se pode compartir.',
    qrCaption: 'Resumo curto (frecuencia e últimas 4 semanas) · escanéao coa cámara',
    shareBtn: 'Compartir o resumo completo',
    revokeNote: 'Ao retirar a autorización xa non se pode xerar o resumo. O xa compartido con outros centros non se pode recuperar nin borrar desde aquí.',
    summaryHeader: 'Valeria+ · Resumo de estimulación na casa',
    summaryGenerated: 'Xerado o',
    summaryFooter: 'Resumo compartido con autorización da familia. Non é un informe clínico.',
    prosTitle: 'Profesionais e PIN',
    prosSub: (n: number) => `${n} profesional${n === 1 ? '' : 'is'} con PIN propio neste aparello.`,
    prosNone: 'Aínda non hai profesionais dados de alta. O primeiro desbloqueo pide crear o primeiro profesional co seu propio PIN.',
    lockNow: 'Pechar a sesión profesional',
    roles: { logopeda: 'Logopeda', orl: 'Otorrino', atencion: 'Atención temperá', docente: 'Docente', otro: 'Outro' },
    removePro: (name: string) => `Quitar a ${name}`,
    addPro: 'Dar de alta un profesional',
    namePh: 'Nome e apelidos',
    centrePh: 'Centro',
    pinPh: 'PIN de 4 díxitos',
    addProBtn: 'Dar de alta',
    proAdded: 'Profesional dado de alta',
    errName: 'Falta o nome.',
    errPinFormat: 'O PIN son 4 números.',
    errPinTaken: 'Ese PIN xa o usa outra persoa. Escolle outro.',
    pin2Ph: "Repite o PIN",
    errPinMismatch: "Os dous PIN non coinciden. Escríbeos outra vez.",
    forgotPin: 'Esquecín o PIN',
    forgotConfirmTitle: 'Borrar os profesionais?',
    forgotConfirmBody: 'Bórranse os profesionais e os seus PIN deste aparello. As notas asinadas antes conservan a verificación e as seguintes quedarán marcadas «tras restablecer».',
    forgotConfirm: 'Borrar',
    resetNote: 'A familia borrou os profesionais deste aparello porque ninguén lembraba o PIN.',
    noPatientTitle: 'Escolle ou rexistra un perfil',
    noPatientBody: 'As pautas, sesións e notas pertencen a un perfil concreto. Selecciona unha ficha para abrir o seu seguimento.',
    choosePatientBtn: 'Escoller perfil',
    saveError: 'Non se puido gardar no dispositivo. O teu texto consérvase para reintentar.',
    verifiedSignedBy: (who: string, centre: string) => centre ? `Verificada: asinada por ${who} (${centre})` : `Verificada: asinada por ${who}`,
    notVerifiedReject: 'Non verificada: non se pode importar',
    wrongPatientError: 'Esta nota é doutro perfil ou falta vincular este aparello',
    legacyUnverifiedTag: 'formato antigo, non verificada',
    postResetTag: 'tras restablecer',
    duplicateNote: 'Esta nota xa estaba importada.',
    sendToPro: 'Enviar ao profesional',
    familySendHelp: 'Xera un código ou QR cifrado coa túa dúbida para que o profesional a importe.',
    codeReadyQr: 'Código cifrado listo · escanea o QR ou compárteo',
    codeTooLongForQr: 'Código demasiado longo para QR · usa Compartir',
    shareCodeBtn: 'Compartir código',
    shareLinkBtn: 'Compartir ligazón',
    scanQrBtn: 'Escanear QR',
    scanQrTitle: 'Escanear código QR',
    scanQrSub: 'Apunta ao QR VALERIA-VINCULO1, VALERIA-NOTA2 ou VALERIA-LEIDO2 do outro aparello.',
    scanQrNeedPerm: 'Necesitamos permiso de cámara para escanear o código QR.',
    scanQrGrantPerm: 'Permitir cámara',
    scanQrWebHint: 'En navegador web pega o código ou usa un lector externo.',
    linkTitle: 'Vínculo entre aparellos',
    linkSub: 'En consulta, vincula o teléfono da familia e o do profesional unha soa vez co QR do perfil.',
    showLinkQrBtn: 'Amosar QR de vínculo',
    scanLinkBtn: 'Escanear vínculo',
    linkedDevices: (n: number) => `${n} vínculo${n === 1 ? '' : 's'} activo${n === 1 ? '' : 's'} para este perfil.`,
    linkOk: (who: string) => `Vínculo gardado (${who}).`,
    linkBad: 'Código de vínculo non válido.',
    linkQrCaption: 'QR VALERIA-VINCULO1 · escanéao desde o outro aparello',
    receiptReadyTitle: 'Acuse de lectura asinado',
    receiptReadySub: 'Comparte ou amosa este QR para que a familia vexa que liches as súas notas.',
    receiptImported: (who: string, date: string, n: number) => `Acuse verificado: ${n} nota${n === 1 ? '' : 's'} lida${n === 1 ? '' : 's'} por ${who} (${date}).`,
    includeFamilyNotes: 'Incluír notas escritas pola familia',
    includeFamilyWarn: 'Por defecto só van as indicacións profesionais. Actívao só se confirmas compartir tamén as notas da familia.',
    summaryFamilyTag: '[Familia]',
    summaryProTag: '[Profesional]',
    exportImportTitle: 'Copia cifrada do perfil (.valeria)',
    exportImportSub: 'Sen copias automáticas na nube. Para cambiar de aparello, exporta o perfil cunha frase secreta (non inclúe as claves dos profesionais).',
    passphrasePh: 'Frase secreta (mín. 6 caracteres)',
    passphraseConfirmPh: 'Repite a frase secreta',
    exportPatientBtn: 'Exportar perfil (.valeria)',
    importPatientBtn: 'Importar perfil (.valeria)',
    exportPasteLabel: 'Pega o contido do ficheiro .valeria',
    exportPastePh: 'VALERIA-EXPORT1:…',
    exportPickFileBtn: 'Escoller ficheiro .valeria',
    exportShortPass: 'A frase secreta necesita polo menos 6 caracteres.',
    exportPassMismatch: 'As dúas frases secretas non coinciden.',
    exportReadyShare: 'Copia .valeria cifrada lista.',
    exportBadFile: 'Non se puido descifrar: ficheiro non válido ou frase incorrecta.',
    exportImportOk: (name: string) => `Perfil importado: ${name}.`,
  },
  cartera: {
    welcomeBtn: `Son profesional · Carteira`,
    welcomeBtnA11y: `Son profesional. Abrir a miña carteira de perfís.`,
    kicker: `carteira`,
    title: `A miña carteira`,
    countNone: `Aínda sen perfís`,
    count: (n: number) => `${n} ${n === 1 ? 'perfil' : 'perfís'}`,
    pinSubtitle: `Entra co teu PIN profesional de 4 díxitos. A primeira vez crearás o teu perfil: nome, profesión e centro.`,
    lockBtn: `Pechar sesión`,
    addTitle: `Engadir perfil`,
    addAliasPh: `Alias (non poñas o nome completo)`,
    addEdadPh: `Idade (por exemplo, 4 anos)`,
    addHint: `A familia abre Seguimento › «Vincular co meu profesional» e móstrache o seu QR. De cada perfil só se gardan o alias e a idade.`,
    addScanBtn: `Escanear o QR da familia`,
    addNoLinkBtn: `Engadir sen vincular`,
    scanReportBtn: `Escanear informe`,
    scanSub: `Apunta ao QR de vínculo (VALERIA-VINCULO1) ou ao informe (VALERIA-INFORME1) da familia.`,
    pasteLabel: `Envioucho por mensaxe?`,
    pastePh: `Pega aquí VALERIA-VINCULO1:… ou VALERIA-INFORME1:…`,
    pasteBtn: `Importar código`,
    searchPh: `Buscar por alias`,
    empty: `Aínda non hai perfís na túa carteira.`,
    emptyHint: `Engade o primeiro escaneando o QR da súa familia.`,
    noMatch: `Ningún alias coincide coa busca.`,
    noAlias: (n: number) => `Perfil ${n}`,
    lastReport: (d: number) => d === 0 ? `Último informe: hoxe` : d === 1 ? `Último informe: onte` : `Último informe: hai ${d} días`,
    noReport: `Sen informe aínda`,
    weekPct: (p: number) => `${p} % a última semana`,
    noWeek: `Sen semana completa`,
    review: (d: string) => `Revisión: ${d}`,
    unlinked: `Sen vincular`,
    pendingLink: `Falta que a familia escanee o teu QR`,
    patientAdded: (alias: string) => `${alias} engadido á túa carteira.`,
    patientDup: (alias: string) => `${alias} xa estaba na túa carteira: vínculo actualizado.`,
    linkBad: `Ese código non é un vínculo de Valeria+.`,
    notFamily: `Ese vínculo está asinado por un profesional, non por unha familia. Pídelle á familia que abra Seguimento › «Vincular co meu profesional».`,
    reportOk: (alias: string) => `Informe de ${alias} gardado.`,
    reportDup: (alias: string) => `O informe de ${alias} xa estaba gardado.`,
    reportWrongPatient: `Ese informe é dun perfil que non está na túa carteira.`,
    reportUnverified: `Non verificado: a sinatura ou a clave non coinciden. Non se garda.`,
    badCode: `Ese código non é válido. Cópiao enteiro.`,
    saveError: `Non se puido gardar no aparello.`,
    notFound: `Este perfil xa non está na carteira.`,
    patientKicker: `perfil`,
    patientNoAge: `Sen idade indicada`,
    patientAge: (e: string) => `Idade: ${e}`,
    identityTitle: `Alias e idade`,
    aliasLabel: `Alias`,
    edadLabel: `Idade`,
    identityNote: `A carteira só garda o alias e a idade. Nada máis do neno ou da nena.`,
    saveIdentity: `Gardar`,
    identitySaved: `Gardado`,
    planTitle: `Pauta para a casa`,
    planSub: `Veces por semana de cada módulo. Con cero, o módulo non entra na pauta.`,
    lessA11y: (a: string) => `Unha vez menos de ${a}`,
    moreA11y: (a: string) => `Unha vez máis de ${a}`,
    reviewTitle: `Próxima revisión`,
    review1: `1 semana`,
    review2: `2 semanas`,
    review4: `4 semanas`,
    reviewFree: `Outra data`,
    reviewNone: `Sen data`,
    reviewDatePh: `AAAA-MM-DD`,
    reviewInvalid: `Escribe a data como AAAA-MM-DD.`,
    reviewOn: (d: string) => `Revisión o ${d}`,
    noteTitle: `Nota para a familia`,
    notePh: `Que practicar e como, en poucas palabras.`,
    noteCount: (n: number, max: number) => `${n}/${max}`,
    genBtn: `Xerar pase`,
    genTitle: `Pase de consulta`,
    genReady: `Pase listo. A familia escanéao en Seguimento › «Escanear pase» ou recíbeo por mensaxe.`,
    genTooLong: `O pase é demasiado longo para un QR. Usa «Compartir código».`,
    genNoLink: `Primeiro vincula á familia.`,
    genEmpty: `Elixe polo menos un módulo para xerar o pase.`,
    genNoPro: `Volve entrar co teu PIN.`,
    shareBtn: `Compartir código`,
    shareLinkBtn: `Compartir ligazón`,
    shareIntro: `O meu pase de consulta de Valeria+. Abre Valeria+ › Seguimento e pega este código ou toca a ligazón:`,
    shareTitle: `Pase de consulta · Valeria+`,
    chartTitle: `Feito fronte a recomendado`,
    chartSub: `Por semana, segundo os informes da familia.`,
    chartEmpty: `Aínda non hai informes. O gráfico aparece cando a familia envíe o primeiro.`,
    legendDone: `Feito`,
    legendPlanned: `Recomendado`,
    weekA11y: (d: string, done: number, planned: number) => `Semana do ${d}: ${done} de ${planned}`,
    familyNotesTitle: `Notas da familia`,
    familyNotesNone: `Ningún informe trae notas.`,
    reportOn: (d: string) => `Informe do ${d}`,
    pasesTitle: `Pases enviados`,
    pasesNone: `Aínda non xeraches ningún pase.`,
    paseSeen: `a familia recibiuno`,
    linkTitle: `Vínculo coa familia`,
    linkNone: `Este perfil non está vinculado.`,
    linkPending: `Vínculo creado: falta que a familia o escanee en Seguimento › «Escanear QR».`,
    linkLinked: (d: string) => `Vinculado o ${d}.`,
    linkBtn: `Vincular: amosar o meu QR`,
    linkQrCaption: `A familia escanéao en Seguimento › «Escanear QR».`,
    removeBtn: `Quitar da carteira`,
    removeAsk: (alias: string) => `Queres quitar a ${alias} da túa carteira? Bórranse a súa pauta, os seus informes e a clave do vínculo deste aparello. A familia consérvao todo o que é seu.`,
    removeConfirm: `Si, quitar`,
    familyLinkBtn: `Vincular co meu profesional`,
    familyLinkSub: `Móstralle este QR ao teu profesional: el escanéao e quedades vinculados. Non fai falta ningún PIN.`,
    scanPaseBtn: `Escanear pase`,
    signerAskTitle: `Aceptas a este profesional?`,
    signerAsk: (name: string, role: string, centre: string) => centre ? `Aceptas a ${name}, ${role}, ${centre}?` : `Aceptas a ${name}, ${role}?`,
    signerAskBody: `Se o aceptas, a súa pauta e a súa nota gárdanse no teu Seguimento.`,
    signerAccept: `Si, aceptar`,
    signerReject: `Non`,
    signerRejected: `Pase non aceptado. Non se gardou nada.`,
    paseImported: (who: string, n: number, review: string) => `Pase de ${who} gardado: ${n} ${n === 1 ? 'módulo recomendado' : 'módulos recomendados'}${review ? ` · revisión o ${review}` : ''}.`,
    paseDup: `Ese pase xa estaba gardado.`,
    reportTitle: `Enviar informe ao meu profesional`,
    reportSub: `O feito fronte ao recomendado cada semana, desde o teu último pase. Vai cifrado e asinado.`,
    reportNotePh: `Nota para o teu profesional (opcional)`,
    reportBtn: `Enviar informe ao meu profesional`,
    reportReady: `Informe listo · o teu profesional escanéao na súa carteira, ou compárteo por mensaxe.`,
    reportNoPlan: `Aínda non tes pauta. Escanea primeiro o pase do teu profesional.`,
    reportNoLink: `Primeiro vincula co teu profesional.`,
    reportShareIntro: `O meu informe de seguimento de Valeria+. Na túa carteira, escanea o QR ou pega este código:`,
    reportShareTitle: `Informe de seguimento · Valeria+`,
    thisWeekTitle: `Esta semana tócavos`,
    thisWeekMore: (n: number) => `e ${n} máis`,
    thisWeekReview: (d: string) => `Revisión: ${d}`,
    thisWeekA11y: `Abrir Seguimento`,
    doneOf: (d: number, p: number) => `${d} de ${p}`,
  },
  errorBoundary: {
    title: 'Algo non saíu como esperabamos',
    body: 'Lúa gardou o teu sitio. Podes volver ao inicio e seguir cando queiras.',
    backHome: 'Volver ao inicio',
  },
  adultGate: {
    kicker: 'acompañamento adulto',
    title: 'Uso con persoa adulta',
    body: 'Valeria+ úsaa unha persoa adulta xunto ao neno ou á nena. Pídelle á túa familia ou logopeda que a abra.',
    actionBtn: 'Son a persoa adulta',
    mathPrompt: (a: number, b: number) => `Para entrar, resolve esta multiplicación: ${a} × ${b}`,
    mathPh: 'Resultado',
    mathVerify: 'Entrar',
    mathWrong: 'Comproba a operación e téntao de novo.',
    backToNotice: 'Volver',
  },
  followUpP6: {
    sendPlanCode: 'Enviar frecuencia como código (VALERIA-PAUTA2)',
    planCodeReady: 'Código de frecuencia asinado listo',
    planImported: 'Frecuencia recomendada importada e verificada.',
    importHint: 'Pega VALERIA-NOTA2:…, VALERIA-PAUTA2:…, VALERIA-VINCULO1:… ou VALERIA-LEIDO2:…',
    shareReportHtmlBtn: 'Compartir informe de consulta (HTML)',
    reportTitle: 'Valeria+ · Informe de consulta entre sesións',
  },
  voiceAudit: {
    entryTitle: 'Auditoría do banco de voz',
    entrySub: 'Escoita e marca locucións por idioma e estilo detrás do PIN profesional',
    kicker: 'auditoría · PIN profesional',
    title: 'Banco de voz',
    playBtn: 'Reproducir',
    markBtn: 'Marcar',
    unmarkBtn: 'Quitar marca',
    markedBadge: (n: number) => `${n} marcada${n === 1 ? '' : 's'}`,
    exportMarksBtn: 'Exportar marcas (.txt)',
    noMarks: 'Aínda non hai locucións marcadas.',
    reasonTitle: 'Motivo da marca',
    reasons: {
      pronunciation: 'Pronunciación',
      volume: 'Volume',
      cut: 'Corte ao final',
      tone: 'Ton ou ritmo',
    },
  },
  caregiverVoice: {
    cardTitle: 'Voz da casa no modelo',
    consentLabel: 'Autorizo gravar a voz do coidador neste aparello',
    consentSub: 'As gravacións gárdanse só aquí, cifradas, e bórranse ao retirar o permiso.',
    consentWithdrawWarn: 'Se retiras o permiso elimínanse todas as gravacións gardadas.',
    sourceLabel: 'Fonte do modelo falado',
    sourceApp: 'Voz da app',
    sourceHome: 'Voz da casa',
    recordBtn: 'Gravar modelo',
    stopBtn: 'Deter gravación',
    playBtn: 'Oír voz da casa',
    deleteBtn: 'Borrar gravación',
    recordedBadge: 'Gravada neste aparello',
    noMicPerm: 'Fai falla permiso de micrófono para gravar.',
    recordingNow: 'Gravando mostra local…',
  },

  // Modo aula (P5–P6): entrada, PIN, Hub, alumnado e plan de sesión. Ton
  // profesional, para docentes de educación especial. Só alias e apoios
  // pedagóxicos: ningún dato persoal nin de saúde do alumno.
  aula: {
    kicker: 'Modo aula',
    welcomeBtn: 'Son docente · Modo aula',
    welcomeBtnA11y: 'Son docente. Entrar no modo aula.',

    pinCreateTitle: 'Crea o teu PIN de docente',
    pinCreateSub: 'Entre 4 e 6 cifras.',
    pinCreateNote: 'Protexe a aula e a saída do recuncho autónomo. Gárdase cifrado neste aparello e non se pode recuperar: anótao nun lugar seguro.',
    pinConfirmTitle: 'Repite o PIN',
    pinConfirmSub: 'Escríbeo outra vez para confirmar.',
    pinEnterTitle: 'PIN de docente',
    pinEnterSub: 'Introdúceo para entrar na aula.',
    pinExitTitle: 'Saír do modo aula',
    pinExitSub: 'Pon o teu PIN para volver ao inicio.',
    pinMismatch: 'Os dous PIN non coinciden. Volve comezar.',
    pinWrong: (left: number): string =>
      left === 1 ? 'PIN incorrecto. Queda 1 intento.' : `PIN incorrecto. Quedan ${left} intentos.`,
    pinLocked: (mmss: string): string => `Demasiados erros. Agarda ${mmss} para volver tentalo.`,
    pinSaveFail: 'Non se puido gardar o PIN. Téntao de novo.',
    pinDigits: (n: number, max = 4): string => `${n} de ${max} cifras escritas`,
    regTitle: "Rexistro de docente",
    regSub: "O teu nome, o centro e un PIN de 4 cifras. O mesmo PIN abre a aula e a túa carteira.",
    regMigrateSub: "O PIN pasa a 4 cifras e vai co teu nome. Rexístrate unha vez; o antigo deixa de valer.",
    regNamePh: "O teu nome",
    regCentrePh: "Centro (opcional)",
    regAulaPh: "Nome da aula (opcional)",
    regPinPh: "PIN de 4 cifras",
    regPin2Ph: "Repite o PIN",
    regBtn: "Rexistrarme e entrar",
    regNote: "O PIN protexe a aula e a saída do recuncho autónomo. Gárdase cifrado neste aparello e non se pode recuperar: anótao nun lugar seguro.",
    regErrName: "Escribe o teu nome.",
    regErrPin: "O PIN ten que ter 4 cifras.",
    regErrPinTaken: "Ese PIN xa o usa outro profesional neste aparello. Escolle outro.",
    pinDelete: 'Borrar a última cifra',
    pinSetBtn: 'Crear PIN',
    pinEnterBtn: 'Entrar',
    pinExitBtn: 'Saír',

    hubTitleDefault: 'A miña aula',
    studentsCount: (n: number): string =>
      n === 0 ? 'Aínda sen alumnado' : n === 1 ? '1 alumno' : `${n} alumnos`,
    renameBtn: 'Cambiar o nome',
    renameBtnA11y: 'Cambiar o nome da aula',
    renameTitle: 'Nome da aula',
    renameHint: 'Por exemplo: Aula TEA, 2.º ciclo. Non uses nomes de alumnos.',
    renamePh: 'A miña aula',
    todayKicker: 'Sesión de hoxe',
    todayEmptyTitle: 'Prepara a sesión',
    todayEmptySub: 'Elixe de 3 a 6 actividades e o alumnado que ven hoxe.',
    todayMeta: (pasos: number, alumnos: number, modo: string): string =>
      `${pasos} pasos · ${alumnos === 1 ? '1 alumno' : `${alumnos} alumnos`} · ${modo}`,
    todayStart: 'Comezar',
    todayPrepare: 'Preparar',
    firstKicker: 'Primeiros pasos',
    firstTitle: 'A túa aula, lista en dous minutos',
    firstBody: 'O modo aula organiza unha sesión para varios alumnos, con axenda visual e rexistro rápido das axudas.',
    firstBtn: 'Engadir o primeiro alumno',
    alumnosTitle: 'Alumnado',
    addAlumno: 'Engadir',
    addAlumnoA11y: 'Engadir un alumno',
    alumnoA11y: (alias: string, stale: boolean): string =>
      stale ? `${alias}. Máis de 7 días sen rexistro.` : alias,
    staleLegend: 'Punto laranxa: máis de 7 días sen rexistro.',
    accesosTitle: 'Planificar e seguir',
    rutinasTitle: 'Rutinas',
    rutinasSub: (n: number): string =>
      n === 0 ? 'Plans de sesión que se repiten cada semana.' : n === 1 ? '1 rutina gardada' : `${n} rutinas gardadas`,
    seguimientoTitle: 'Seguimento do grupo',
    seguimientoSub: 'Rexistros e curva de axudas.',
    soon: 'Próximamente',
    formacionTitle: 'Formación',
    formacionSub: 'Cápsulas de TEA, dislexia, hipoacusia e signos.',
    exitBtn: 'Saír do modo aula',
    modos: {
      turnos: { label: 'Por quendas', desc: 'Unha tableta para varios alumnos: Lúa anuncia a quen lle toca.' },
      pizarra: { label: 'Encerado', desc: 'Actividade de grupo proxectada, con letra grande.' },
      autonomo: { label: 'Recuncho autónomo', desc: 'Un alumno traballa só; para saír fai falta o teu PIN.' },
    },

    alumnoNewTitle: 'Novo alumno',
    alumnoEditTitle: 'Editar alumno',
    aliasLabel: 'Alias',
    aliasPh: 'Un alias, p. ex. Sol',
    aliasHint: 'Un alias, non o nome real.',
    aliasRequired: 'Escribe un alias para gardar.',
    avatarLabel: 'Avatar',
    avatarIcons: {
      cat: 'Gato', dog: 'Can', bird: 'Paxaro', fish: 'Peixe', rabbit: 'Coello', turtle: 'Tartaruga',
      squirrel: 'Esquío', panda: 'Panda', snail: 'Caracol', rocket: 'Foguete', star: 'Estrela', flower: 'Flor',
    },
    avatarColors: ['Amarelo', 'Turquesa', 'Rosa', 'Lila', 'Verde', 'Laranxa'],
    avatarA11y: (icono: string, color: string, on: boolean): string =>
      `${icono}, ${color}${on ? ', elixido' : ''}`,
    linguaLabel: 'Lingua de traballo',
    apoyosTitle: 'Como lle axuda traballar',
    apoyosSub: 'Opcional. Só configura a sesión; non describe o alumno.',
    apoyos: {
      pictogramas: { label: 'Pictogramas', desc: 'Ao comezar a súa quenda, un recordatorio ao docente: apoiar cada consigna con pictogramas.' },
      espera_larga: { label: 'Espera longa', desc: 'O temporizador entre pasos dura o dobre.' },
      sin_ruido: { label: 'Sen ruído de fondo', desc: 'Ocúltanse as actividades con ruído de fondo.' },
      respuesta_senalar: { label: 'Responde sinalando', desc: 'Ao comezar a súa quenda, un recordatorio ao docente: aceptar a resposta por sinalamento.' },
      pantalla_simple: { label: 'Pantalla simple', desc: 'A sesión mostra un paso cada vez.' },
    },
    dataNotice: 'Non escribas nomes reais nin datos de saúde. O centro é responsable destes datos.',
    saveAlumno: 'Gardar alumno',
    saveFail: 'Non se puido gardar. Téntao de novo.',
    deleteAlumno: 'Eliminar alumno',
    deleteTitle: (alias: string): string => `Eliminar a ${alias}?`,
    deleteBody: 'Bórranse tamén os seus rexistros, o seu xogo e o seu historial neste aparello. Non se pode desfacer.',
    deleteConfirm: 'Eliminar',

    planTitle: 'Plan de sesión',
    planSub: 'Alumnado, pasos e modo.',
    tabNueva: 'Sesión',
    tabRutinas: (n: number): string => `Rutinas (${n})`,
    nameLabel: 'Título da sesión',
    namePh: 'Luns de linguaxe',
    nameDefault: 'Sesión da aula',
    alumnosLabel: 'Alumnado',
    alumnosAll: 'Todos',
    alumnosNone: 'Aínda non hai alumnado. Engade o primeiro para asignarlle a sesión.',
    alumnosAdd: 'Engadir alumno',
    apoyosGrupo: 'Apoios do alumnado elixido',
    stepsLabel: 'Pasos',
    stepsCount: (n: number): string => `${n} de 6 · mínimo 3`,
    stepsEmpty: 'Aínda non hai pasos. Engade de 3 a 6 actividades.',
    stepsAdd: 'Engadir actividade',
    stepsFull: 'Alcanzouse o máximo de 6 pasos',
    stepUp: (t: string): string => `Subir ${t}`,
    stepDown: (t: string): string => `Baixar ${t}`,
    stepRemove: (t: string): string => `Quitar ${t}`,
    stepNoise: (names: string): string => `Con ruído de fondo: non axeitada para ${names}.`,
    pickTitle: 'Elixir actividade',
    pickSearch: 'Buscar por nome ou área',
    pickAll: 'Todas',
    pickDone: 'Feito',
    pickAdd: (t: string): string => `Engadir ${t}`,
    pickAdded: 'Engadida',
    pickEmpty: 'Ningunha actividade coincide coa busca.',
    pickHidden: (n: number, names: string): string =>
      `Ocúltanse ${n} actividades con ruído de fondo: ${names} ten activado «Sen ruído de fondo».`,
    areas: {
      audicion: 'Audición', lenguaje: 'Linguaxe', tea: 'TEA', dislexia: 'Dislexia', pares: 'Pares de sons',
      vocabulario: 'Vocabulario', sensorial: 'Sensorial', escritura: 'Escritura', aventuras: 'Aventuras con Lúa', steam: 'STEAM',
    },
    modoLabel: 'Modo de sesión',
    rutinaLabel: 'Rutina semanal',
    rutinaSub: 'Opcional. A sesión de hoxe propónse o día que elixas.',
    dayNone: 'Sen día',
    dayShort: ['Do', 'Lu', 'Ma', 'Mé', 'Xo', 'Ve', 'Sá'],
    dayLong: ['domingo', 'luns', 'martes', 'mércores', 'xoves', 'venres', 'sábado'],
    errSteps: (n: number): string => `Engade entre 3 e 6 pasos (agora hai ${n}).`,
    errAlumnos: 'Elixe polo menos un alumno.',
    saveRutina: 'Gardar como rutina',
    savedRutina: 'Rutina gardada',
    rutinasEmpty: 'Aínda non hai rutinas. Prepara unha sesión e gárdaa para reutilizala.',
    rutinaMeta: (dia: string, pasos: number, alumnos: number): string =>
      `${dia} · ${pasos} pasos · ${alumnos === 1 ? '1 alumno' : `${alumnos} alumnos`}`,
    rutinaSinDia: 'Sen día fixo',
    editRutina: (t: string): string => `Editar a rutina ${t}`,
    deleteRutina: 'Eliminar rutina',
    deleteRutinaTitle: (t: string): string => `Eliminar «${t}»?`,
    deleteRutinaBody: 'A rutina desaparece do plan. Os rexistros do alumnado non se tocan.',
    newSession: 'Sesión nova',

    // Plan: botón dobre (P7 · revisión P5/P6)
    startNow: 'Comezar agora',
    startNowA11y: 'Comezar agora esta sesión sen gardala como rutina',

    // PIN para saír do recuncho autónomo
    pinUnlockTitle: 'Saír do recuncho autónomo',
    pinUnlockSub: 'Pon o teu PIN para que o docente retome a sesión.',
    pinUnlockBtn: 'Desbloquear',

    // Sesión na aula (P7)
    sesMissing: 'Non se atopa a sesión. Volve á aula e prepárala de novo.',
    sesNoStudents: 'Esta sesión non ten alumnos. Volve ao plan e escolle polo menos un.',
    sesBackPlan: 'Volver á aula',
    sesStepOf: (n: number, total: number): string => `Paso ${n} de ${total}`,
    agendaA11y: 'Axenda da sesión, primeiro e despois',
    agendaNow: 'Agora',
    agendaNext: 'Despois',
    agendaDone: 'Feito',
    agendaSkipped: 'Saltado',
    agendaLater: 'Máis tarde',
    agendaItemA11y: (i: number, titulo: string, estado: string): string => `Paso ${i}: ${titulo}. ${estado}.`,
    transKicker: 'Agora toca',
    transHint: 'Respira. Daquí a un momento comezamos.',
    transSkip: 'Comezar xa',
    transTimerA11y: (s: number): string => (s === 1 ? 'Queda 1 segundo' : `Quedan ${s} segundos`),
    transLong: 'Espera longa: o dobre de tempo.',
    turnKicker: 'Quenda',
    turnTitle: (alias: string): string => `Lle toca a ${alias}`,
    turnProgress: (i: number, n: number): string => `Quenda ${i} de ${n}`,
    turnStart: 'Comezar',
    turnStartA11y: (alias: string): string => `Comezar a quenda de ${alias}`,
    turnRepeat: 'Repetir o que di Lúa',
    turnActivity: 'Actividade',
    remindLabel: 'Para o docente',
    remindPicto: 'Apoia cada consigna con pictogramas.',
    remindPoint: 'Acepta a resposta por sinalización.',
    launchFail: 'Non se puido abrir a actividade. Téntao de novo ou salta este paso.',
    boardKicker: 'Actividade de grupo',
    boardTitle: 'Toda a aula',
    boardStars: (n: number): string => (n === 1 ? '1 estrela da aula' : `${n} estrelas da aula`),
    autoKicker: 'Recuncho autónomo',
    autoHold: 'Mantén premido 2 segundos para saír',
    autoHoldA11y: 'Saír do recuncho autónomo. Mantén premido 2 segundos e pon o PIN do docente.',
    autoHoldHint: 'Pide o PIN do docente.',
    autoLocked: 'O docente revisará o resultado ao rematar.',
    teacherBtn: 'Docente',
    teacherBtnA11y: 'Abrir os controis do docente',
    teacherTitle: 'Controis do docente',
    teacherVoice: 'Voz de Lúa',
    teacherVoiceOn: 'Activada',
    teacherVoiceOff: 'Silenciada',
    teacherSkipTurn: 'Saltar esta quenda',
    teacherLeave: 'Saír da sesión',
    teacherClose: 'Pechar controis',
    planChangeTitle: 'Cambio de plan',
    planChangeHint: 'Salta ou reordena os pasos que quedan. Lúa avisa o grupo.',
    planSkip: (t: string): string => `Saltar ${t}`,
    planSkipBtn: 'Saltar',
    planNoSteps: 'Non quedan pasos por cambiar.',
    sayTurn: 'Agora tócache a ti!',
    sayChange: 'Cambio de plan',
    sayAula: 'Moi ben, aula!',
    sheetTitle: (alias: string): string => `Como lle foi a ${alias}?`,
    sheetActivity: (t: string): string => `Actividade: ${t}`,
    resLogrado: 'Logrado',
    resConAyuda: 'Con axuda',
    resNoLogrado: 'Non logrado',
    sheetHelpTitle: 'Que axuda necesitou?',
    ayudas: { fisica: 'Física', modelado: 'Modelado', gestual: 'Xestual', verbal: 'Verbal', visual: 'Visual' },
    sheetNoteBtn: 'Engadir unha nota',
    sheetNoteLabel: 'Nota (opcional)',
    sheetNotePh: 'Que axudou ou que pasou',
    sheetNoteHint: 'Sen nomes reais nin datos de saúde.',
    sheetNextAlumno: 'Seguinte alumno',
    sheetNextStep: 'Seguinte paso',
    sheetFinish: 'Ver o resumo',
    sheetOmit: 'Omitir este rexistro',
    sheetSaveFail: 'Non se puido gardar o rexistro. Téntao de novo.',
    autoOneHint: 'O recuncho autónomo é para un só alumno.',
    autoKept: (alias: string): string => `Recuncho autónomo: só ${alias || 'o primeiro alumno'}. Desmarcáronse os demais.`,
    sheetPick: 'Escolle un resultado para continuar.',
    finalTitle: 'Moi ben, aula!',
    finalSub: 'Resumo da sesión',
    finalStat: (logrados: number, ayuda: number, no: number): string =>
      `${logrados} logrado${logrados === 1 ? '' : 's'} · ${ayuda} con axuda · ${no} non logrado${no === 1 ? '' : 's'}`,
    finalNone: 'Sen rexistros nesta sesión.',
    finalStars: (n: number): string => (n === 1 ? '1 estrela da aula' : `${n} estrelas da aula`),
    finalSave: 'Gardar e volver á aula',
    finalLockedHint: 'Cando o docente poña o seu PIN, verá o resumo.',
    // Seguimento, informe e nota para a casa (P8)
    segTitle: 'Seguimento',
    segSub: 'O que pasou na aula, segundo os rexistros do docente.',
    segTabAlumno: 'Por alumno',
    segTabGrupo: 'Por grupo',
    segPickAlumno: 'Alumno',
    segStatSesiones: 'Sesións',
    segStatActividades: 'Actividades',
    segStatLogrados: 'Logrados',
    segGameLine: (nivel: number, xp: number): string => `Lúa: nivel ${nivel} · ${xp} XP`,
    segCurveTitle: 'Curva de axudas',
    segCurveSub: 'Rexistros por semana, últimas 8 semanas',
    segWeekA11y: (inicio: string, l: number, c: number, n: number): string =>
      `Semana do ${inicio}: logrado ${l}, con axuda ${c}, non logrado ${n}.`,
    segHelpTitle: 'A axuda que máis se usa',
    segHelpNone: 'Aínda non hai rexistros con axuda.',
    segHelpTop: (nombre: string, n: number): string => `${nombre} · ${n} ${n === 1 ? 'vez' : 'veces'}`,
    segTrendTitle: 'Comparado co mes anterior',
    trendLess: 'Menos axuda que o mes anterior',
    trendMore: 'Máis axuda que o mes anterior',
    trendSame: 'Unha axuda semellante á do mes anterior',
    trendFew: 'Aínda hai poucos rexistros para comparar co mes anterior.',
    trendDetail: (r: string, p: string): string => `Con axuda: ${r} dos rexistros das últimas 4 semanas e ${p} das 4 anteriores.`,
    trendNote: 'É un cálculo cos teus rexistros, non unha avaliación.',
    segEmptyTitle: 'Aínda non hai rexistros',
    segEmptyBody: 'Os rexistros nacen ao rematar cada actividade dunha sesión: un toque en «Logrado», «Con axuda» ou «Non logrado». Cando haxa algúns, aquí verás a curva de axudas.',
    segEmptyBtn: 'Preparar unha sesión',
    segNoStudents: 'Engade alumnos para ver o seu seguimento.',
    segTopTitle: 'Actividades con máis «Logrado»',
    segTopSub: 'Últimas 8 semanas, con todo o grupo.',
    segTopNone: 'Aínda non hai ningunha actividade con «Logrado».',
    segTopCount: (n: number): string => (n === 1 ? '1 logrado' : `${n} logrados`),
    segStaleTitle: 'Sen rexistro en 7 días',
    segStaleNone: 'Todos os alumnos teñen algún rexistro desta semana.',
    segStaleDays: (n: number): string => `Hai ${n} días`,
    segStaleNever: 'Sen rexistros polo momento',
    segReportBtn: 'Informe do período',
    segReportBtnA11y: 'Preparar o informe do período para compartir',
    reportTitle: 'Informe da aula',
    reportSub: 'Resumo dos rexistros do período, sen datos clínicos.',
    reportScopeLabel: 'De quen',
    reportScopeAll: 'Todo o grupo',
    reportPeriodLabel: 'Período',
    reportPeriod: (n: number): string => `Últimas ${n} semanas`,
    reportPreviewTitle: 'Texto do informe',
    reportShare: 'Compartir o informe',
    reportShareFail: 'Non se puido abrir a folla de compartir neste aparello.',
    reportShareTitle: 'Informe da aula · Valeria+',
    reportQrTitle: 'QR co resumo curto',
    reportQrHint: 'Para pasar o resumo a outro aparello coa cámara. Só alias e contas.',
    reportEmpty: 'Non hai rexistros neste período.',
    reportHead: (aula: string, desde: string, hasta: string): string => `Valeria+ · Informe da aula «${aula}»\nPeríodo: ${desde} - ${hasta}`,
    reportAlumnoLine: (alias: string, ses: number, act: number, l: number, c: number, n: number): string =>
      `${alias}: ${ses} sesi${ses === 1 ? 'ón' : 'óns'}, ${act} actividade${act === 1 ? '' : 's'} (${l} lograda${l === 1 ? '' : 's'}, ${c} con axuda, ${n} non lograda${n === 1 ? '' : 's'})`,
    reportNoRegs: (alias: string): string => `${alias}: sen rexistros neste período`,
    reportAyudaLine: (nombre: string, n: number): string => `   Axuda máis usada: ${nombre} (${n})`,
    reportActsLine: (lista: string): string => `   Actividades: ${lista}`,
    reportFoot: 'Resumo dos rexistros do docente. Só describe o observado na aula.',
    reportQrLegend: 'Orde: logrado / con axuda / non logrado',
    reportQrLine: (alias: string, act: number, l: number, c: number, n: number): string => `${alias}: ${act} act. · ${l}/${c}/${n}`,
    reportQrMore: (n: number): string => `e ${n} máis`,
    homeTitle: 'Nota para a familia',
    homeSub: 'Un resumo do traballado esta semana, para envialo á familia pola canle que use o centro.',
    homeNone: 'Aínda non hai actividades rexistradas esta semana.',
    homeBtn: 'Compartir a nota',
    homeText: (alias: string, acts: string): string =>
      `Valeria+ · Nota da aula\nEsta semana, na aula, ${alias} traballou: ${acts}.\nÉ un resumo do que fixemos, non unha avaliación. Se queredes repetir algunha actividade na casa, facédeo con calma e sen présa.`,
    groupLabel: 'Grupo ou clase (opcional)',
    groupPh: 'Ex. Aula A · Mañá',
    templatesTitle: 'Modelos dun toque',
    templatesSub: 'Enche título, pasos e modo ao instante.',
    templateTitles: {
      lenguaje: 'Mañá de linguaxe',
      lectura: 'Lectura e trazos',
      calma_tea: 'Calma e anticipación',
      pizarra_steam: 'Grupo no encerado',
    },
    groupFilterAll: 'Todos',
    presentTodayBtn: 'Presentes hoxe',
    presentClearBtn: 'Limpar selección',
    duplicateBtn: 'Duplicar a outro día',
    duplicatedHint: 'Copia lista: elixe outro día e garda a rutina.',
    reportHtmlBtn: 'Exportar informe HTML',
    reportHtmlTitle: 'Informe HTML da aula · Valeria+',
    reportHtmlHeading: (aula: string, desde: string, hasta: string): string => `Informe da aula «${aula}» (${desde} - ${hasta})`,
    reportHtmlColAlias: 'Alias',
    reportHtmlColSessions: 'Sesións',
    reportHtmlColActivities: 'Actividades',
    reportHtmlColResults: 'Logrado / Axuda / Non',
    reportHtmlColHelp: 'Axuda principal',
    reportHtmlColRecent: 'Actividades traballadas',
    homeProposalBtn: 'Proposta para a casa',
    homeProposalTitle: 'Proposta para a casa · Valeria+',
    homeProposalText: (who: string, acts: string): string =>
      `Valeria+ · Proposta para a casa (${who})\nEsta semana practicamos na aula: ${acts}.\nNa casa podedes repetir unha actividade 5 minutos con calma e xogo, sen présa.`,
  },

  voiceErrors: {
    network:
      'O recoñecemento estase facendo por internet e non hai conexión. Conecta o aparello á rede, ou descarga o paquete de voz desde «Voz da app» para que funcione sen conexión.',
    audioCapture: 'Outra aplicación está usando o micrófono. Péchaa (ou corta a chamada) e probade outra vez.',
    busy: 'O recoñecedor de voz está ocupado con outra petición. Agardade un momento e probade outra vez.',
    client: 'O recoñecedor de voz do sistema non puido atender a petición. Probade outra vez; se segue, reiniciade o aparello.',
    languageNotSupported:
      'O recoñecedor do sistema non ten esta lingua. Descarga o seu paquete de voz desde «Voz da app», ou cambia de variedade nesa mesma tarxeta.',
    serviceNotAllowed: 'O sistema non permite á app usar o recoñecemento de voz. Revisa os permisos en Axustes.',
    unknown: (code: string): string => `Non se puido escoitar (${code || 'motivo descoñecido'}).`,
    asrUnavailable: 'O recoñecemento de voz non está dispoñible neste dispositivo.',
    micPermissionNeeded: 'Concede o permiso de micrófono para xogar coa voz.',
    micPermissionError: 'Non se puido pedir o permiso de micrófono.',
  },
};
