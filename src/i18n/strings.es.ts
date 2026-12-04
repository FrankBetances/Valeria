// ============================================================================
// Valeria+ · Catálogo de cadenas de INTERFAZ · castellano (EN-2.1)
//
// Este fichero es la FUENTE DE VERDAD del catálogo: su forma define el tipo
// `UiStrings`, y `strings.en.ts` se declara con ese tipo. Consecuencia
// buscada: si aquí se añade una clave y allí no, `npm run typecheck` falla.
// Una cadena que falta tiene que romper el build, no aparecer en blanco en la
// tablet de una familia.
//
// Convenciones:
//   · Un namespace por pantalla, más `common` para lo compartido.
//   · Texto con datos dentro → función tipada, nunca concatenación en la
//     pantalla: el orden de las palabras cambia entre idiomas.
//   · Las cadenas LOCUTADAS no viven aquí. Van en los bancos por variedad
//     (valeriaContent*.ts) porque el corpus de voz las enumera para
//     pre-generar su audio; mezclarlas rompería esa tubería.
// ============================================================================

export const ES = {
  common: {
    continue: 'Continuar',
    back: 'Atrás',
    cancel: 'Cancelar',
    save: 'Guardar',
    close: 'Cerrar',
    accept: 'Aceptar',
    loading: 'Cargando…',
    qrTooLong: 'Resumen demasiado largo para el QR',
  },

  // [v11] Etiquetas de la barra de pestañas inferior. OJO: son etiquetas
  // VISIBLES, no nombres de ruta. Los nombres de ruta internos no se traducen
  // ni se renombran, porque la telemetría del piloto indexa por nombre de ruta
  // (valeriaTelemetry.noteScreen) y renombrarlos partiría la serie histórica.
  tabs: {
    therapies: 'Ejercicios',
    academy: 'Academy',
    settings: 'Ajustes',
    therapiesA11y: 'Ejercicios. Bloques de ejercicios para practicar o recomendar.',
    academyA11y: 'Academy. Formación para el adulto cuidador.',
    settingsA11y: 'Ajustes. Recordatorios, voz, idioma y acceso profesional.',
  },

  welcome: {
    tagline: 'Entiende su lenguaje, practica en casa. Lúa os acompaña.',
    sub: 'Primero te formas, después practicáis juntos en casa. Valeria registra el progreso.',
    start: 'Comenzar',
    trust: 'Los datos no salen del dispositivo · RGPD / HIPAA',
  },
  // Pantalla de presentación de Lúa física, entre Créditos y la ficha.
  // Sin la palabra «terapia»: no se lee en ninguna cadena de la app.
  luaIntro: {
    title: 'Conoce a Lúa',
    sub: 'La mascota física que os acompaña y anima en cada sesión de práctica.',
    deviceAlt: 'Lúa, la gata de Valeria, en la pantalla de su aparato',
    request: 'Quiero una Lúa',
    who: '¿Quién va a practicar hoy?',
    newPatient: 'Perfil nuevo',
    newPatientSub: 'Crear una ficha desde cero',
    existing: 'Ya tengo un perfil',
    existingSub: 'Abrir una ficha de la lista',
  },

  credits: {
    kicker: 'Proyecto desarrollado por',
    authorRole: 'Otorrinolaringólogo infantil',
    collaborators: 'En colaboración con',
    acoprosDesc: 'Asociación de Colaboración y Promoción del Sordo',
    quisqueyaDesc: 'Práctica del lenguaje',
    recognition: 'Reconocimiento',
    qualitySeal: 'Sello de Calidad',
    qualitySealDesc: 'ITEMAS · Instituto de Salud Carlos III · 2024',
    voiceCredit:
      'Voz neuronal en castellano: «Sharvard» (Piper · rhasspy/piper-voices). '
      + 'En galego: «Celtia» · Proxecto Nós. '
      + 'Euskaraz: HiTZ-TTS · ILENIA/NEL-GAITU (UPV/EHU · Aholab). '
      + 'In English: «LJSpeech» (Piper · rhasspy/piper-voices, MIT), '
      + 'a partir de grabaciones de LibriVox en dominio público.',
    arCredit:
      'Realidad Aumentada: seguimiento facial con MediaPipe Tasks (Google, Apache 2.0) '
      + 'y escena 3D con Filament (Google, Apache 2.0), ambos ejecutándose íntegramente '
      + 'en el dispositivo. Modelos 3D generados para el proyecto y liberados en CC0.',
  },

  patientSelect: {
    title: 'Selecciona un perfil',
    // Cero, uno y varios se resuelven aquí: en inglés el plural no coincide
    // con el castellano y la pantalla no debe saber de morfología.
    subtitle: (n: number): string =>
      n === 0 ? 'Continúa donde lo dejaste'
        : n === 1 ? '1 perfil registrado en este dispositivo'
          : `${n} perfiles registrados en este dispositivo`,
    emptyTitle: 'Aún no hay perfiles',
    emptyBody: 'Registra tu primer perfil para empezar a recomendar ejercicios.',
    newPatient: 'Registrar nuevo perfil',
    patientFallback: 'Perfil',
    noDiagnosis: 'Sin observación registrada',
    privacy: 'Perfiles almacenados y cifrados en este dispositivo.',
  },

  // Ficha de registro. OJO con las tres listas de opciones (género, vínculo,
  // patología): lo que se GUARDA es el literal castellano, porque otras partes
  // de la app lo leen para enrutar —`domainFromPatologia` en Academy y el
  // `/Audífono|Implante Coclear/` que decide si toca Test de Ling—. Traducir el
  // valor almacenado rompería esas rutas y, peor, las fichas ya guardadas en los
  // dispositivos. Así que el id sigue siendo castellano y aquí solo se traduce
  // la ETIQUETA que se pinta.
  ficha: {
    title: 'Ficha de Registro',
    subtitle: 'Datos del niño',

    sectionChild: 'Niño / Niña',
    sectionCaregiver: 'Tutor / Cuidador',
    sectionDiagnosis: 'Observación y equipo',

    fullName: 'Nombre y apellidos',
    fullNamePlaceholder: 'Nombre del niño',
    birthDate: 'Fecha de nacimiento',
    birthDatePlaceholder: 'DD / MM / AAAA',
    gender: 'Género',

    caregiverName: 'Nombre completo',
    caregiverNamePlaceholder: 'Nombre del tutor',
    relationship: 'Vínculo familiar',
    relationshipPlaceholder: 'Selecciona el vínculo…',
    email: 'Correo electrónico',
    emailPlaceholder: 'tutor@correo.com',
    phone: 'Teléfono / WhatsApp',
    phoneHint: 'Se usará para enviar los reportes clínicos.',
    phonePlaceholder: 'Ej. 600 123 456',

    // La lengua en la que este niño hace la terapia. Vive en la ficha y no en
    // los ajustes del aparato porque es del NIÑO: en una consulta bilingüe,
    // seleccionarlo la pone sola.
    therapyLanguage: 'Lengua de la práctica',
    therapyLanguageHint: 'Se aplicará al seleccionar a este perfil. Sin elegir, se mantiene la de la app.',

    // Solo aparece con la terapia en galego. El occidente sesea y el oriente
    // distingue; de esto dependen el par casa/caza y el pliegue del micrófono.
    glDialect: 'Variedad del gallego',
    glDialectHint: 'En el occidente (costa de A Coruña y Pontevedra) se sesea. Si lo eliges, el par casa / caza sale del banco y el micrófono deja de contar el seseo como error.',
    glDialectDistincion: 'Distingue s / z',
    glDialectSeseo: 'Sesea',

    pathology: 'Motivo de consulta',
    pathologyPlaceholder: 'Selecciona una patología…',
    prescriber: 'Médico que recomienda (ORL / Pediatra)',
    prescriberPlaceholder: 'Dr./Dra. …',
    therapist: 'Logopeda asignado',
    therapistPlaceholder: 'Nombre del logopeda',

    required: 'Este campo es obligatorio.',
    invalidEmail: 'Introduce un correo válido.',
    saved: 'Ficha guardada en este dispositivo. No sale de aquí.',
    save: 'Guardar ficha',
    continueToAcademy: 'Empezar por la formación →',
    footer: 'Todo se queda en el dispositivo: sin servidor y sin cuentas · cumple RGPD / HIPAA.',

    // id almacenado (castellano, inmutable) → etiqueta visible
    genderLabel: (id: string): string => id,
    relationshipLabel: (id: string): string => id,
    pathologyLabel: (id: string): string => id,
  },

  // Hub de bloques + lista prescribible. Lo que NO se traduce aquí: el nombre,
  // la categoría y la edad de cada ejercicio salen del banco de contenido
  // terapéutico (valeriaExerciseBank), que se localiza por VARIEDAD, no por
  // idioma de interfaz.
  hub: {
    kickerPractice: 'PRÁCTICA DE MESA',
    title: 'Ejercicios',
    subtitle: 'Elige qué quieres practicar hoy',
    sectionStart: 'Para empezar',
    sectionSpeech: 'Habla y lenguaje',
    sectionReading: 'Lectura y escritura',
    sectionBuild: 'Construir y explorar',
    streak: (n: number): string => `${n} ${n === 1 ? 'día de racha' : 'días de racha'}`,
    level: (n: number, name: string): string => `Nivel ${n} · ${name}`,
    sectionTraining: 'TU FORMACIÓN',
    sectionBlocks: 'BLOQUES DE EJERCICIOS',

    pairsTitle: 'Pares de sonidos',
    pairsSub: 'Dislalias: rotacismo, sigmatismo y más con juego de voz.',
    pairsBrief: 'Contrastes de sonido para dislalias.',
    pairsA11y: 'Practicar pares mínimos para dislalias',
    semanticTitle: 'Vocabulario',
    semanticSub: 'Escenarios diarios, progresión léxica y contrastes con acción física.',
    semanticBrief: 'Vocabulario y frases del día a día.',
    semanticA11y: 'Practicar expansión semántica y progresión léxica',
    hearingTitle: 'Audición',
    hearingSub: 'Inspirado en el protocolo ACOPROS: sonidos, vocabulario, frases y uso social, organizado por edades.',
    hearingBrief: 'Detectar, discriminar y reconocer.',
    hearingA11y: 'Abrir ejercicios de audición',
    languageTitle: 'Lenguaje',
    languageSub: 'Protocolo familiar: atención conjunta, imitación, comprensión y más.',
    languageBrief: 'Atención conjunta y comprensión.',
    languageA11y: 'Abrir ejercicios de lenguaje',
    autismTitle: 'TEA',
    autismSub: 'Acompañamiento comunicativo y espera estructurada: atención conjunta triangulada, reparación comunicativa y flexibilidad. Retos lúdicos siempre manuales.',
    autismBrief: 'Pragmática y flexibilidad social.',
    autismA11y: 'Abrir ejercicios del módulo TEA',
    dyslexiaTitle: 'Dislexia',
    dyslexiaSub: 'Conciencia fonológica, síntesis fonémica, pseudopalabras y rastreo de letras giradas (b/d, p/q).',
    dyslexiaBrief: 'Conciencia fonológica y lectura.',
    dyslexiaA11y: 'Abrir ejercicios del módulo Dislexia',
    arTitle: 'Realidad Aumentada',
    arSub: 'Gestos con la cámara y juego con los sets de Construye con Lúa, con Lúa o sin ella.',
    arBrief: 'Sets y Lúa, con o sin cámara.',
    arA11y: (n: number): string => `Abrir el bloque de realidad aumentada, ${n} ejercicios`,
    sensoryTitle: 'Adaptación a sonidos',
    sensorySub: 'Familiarización auditiva gradual, modulación y anticipación visual ante sonidos cotidianos.',
    sensoryBrief: 'Anticipación y tolerancia a sonidos.',
    sensoryA11y: (n: number): string => `Abrir ejercicios de integración sensorial auditiva, ${n} actividades`,
    sensoryBadge: (n: number): string => `${n} actividades`,

    // Pizarra Mágica · Grafomotricidad y Escritura.
    writingTitle: 'Grafomotricidad',
    writingSub: 'Trazo guiado con pauta Montessori y control del orden para evitar la inversión b / d.',
    writingBrief: 'Trazo guiado y letras críticas.',
    writingA11y: (n: number): string => `Abrir la pizarra mágica de Lúa, ${n} trazos guiados`,
    writingBadge: (n: number): string => `${n} trazos`,

    luaTitle: 'Aventuras con Lúa',
    luaSub: 'Banco interactivo de lenguaje, cuentos, canciones e imprimibles por edad (0 a 10 años).',
    luaBrief: 'Lenguaje, cuentos y canciones.',
    luaA11y: (n: number): string => `Abrir Aventuras con Lúa, ${n} actividades interactivas`,
    luaBadge: (n: number): string => `${n} act.`,

    statStreakUnit: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),
    pairsBadge: (n: number): string => `${n} pares`,
    semanticBadge: (n: number): string => `${n} escenarios`,
    therapiesBadge: (n: number): string => `${n} ejercicios`,
    activeBadge: (n: number): string => `${n} activas`,

    remindersTitle: 'Recordatorios de sesión',
    remindersOff: 'Avisos en la pantalla de bloqueo para no perder la racha. Tú eliges en qué franjas, de una a cuatro.',
    remindersPickHint: 'Elige abajo las franjas que quieras.',
    remindersNone: 'Sin avisos: no llegará ninguna notificación.',
    remindersSummary: (n: number, hours: string): string =>
      n === 1
        ? `1 aviso al día (${hours}) en la pantalla de bloqueo.`
        : `${n} avisos al día (${hours}) en la pantalla de bloqueo.`,
    remindersOn: (summary: string): string => `Recordatorios activados: ${summary} 🔔`,
    remindersDisabled: 'Recordatorios desactivados.',
    remindersNoPermission: 'No se pudo activar: concede el permiso de notificaciones al sistema.',
    remindersNoSchedule: 'No se pudo programar: concede el permiso de notificaciones al sistema.',
    remindersNoSlots: 'Sin franjas activas: recordatorios desactivados.',
    // id de franja (inmutable) → etiqueta y descripción visibles
    slotLabel: (id: string, hour: number): string => {
      const name = id === 'manana' ? 'Mañana' : id === 'mediodia' ? 'Mediodía' : id === 'tarde' ? 'Tarde' : 'Noche';
      return `${name} · ${hour}:00`;
    },
    slotHint: (id: string): string =>
      id === 'manana' ? 'Invitación a la sesión del día.'
        : id === 'mediodia' ? 'Recordatorio corto a media jornada.'
          : id === 'tarde' ? 'Última llamada para no perder la racha.'
            : 'Consejo para el adulto, no aviso de juego.',

    proAccessTitle: 'Acceso Profesional',
    proAccessSub: 'Exportar evidencia de usabilidad del piloto (PIN del logopeda).',
    proAccessA11y: 'Acceso profesional: exportar evidencia de usabilidad',
    proPinSubtitle: 'Introduce el PIN del logopeda para exportar la evidencia de usabilidad del piloto.',
    proUnlocked: 'Modo profesional desbloqueado.',

    backToBlocks: 'Bloques',
    tabHearing: '👂 Audición',
    tabLanguage: '💬 Lenguaje',
    tabAutism: '🧠 TEA',
    tabDyslexia: '📖 Dislexia',
    protocolHearing: 'PROTOCOLO ACOPROS · AUDICIÓN',
    protocolLanguage: 'PROTOCOLO FAMILIAR · LENGUAJE',
    protocolAutism: 'ACOMPAÑAMIENTO COMUNICATIVO · ESPERA ESTRUCTURADA',
    protocolDyslexia: 'PROTOCOLO DISLEXIA · FONOLOGÍA Y ACCESO LÉXICO',

    editingOn: 'Edición profesional habilitada',
    editingOff: 'Modo Familia · solo lectura',
    blockChip: (total: number, prescribed: number): string => `${total} ejercicios · ${prescribed} recomendados`,
    fullSession: 'Sesión completa',
    fullSessionSub: (n: number): string => `Los ${n} ejercicios recomendados seguidos, con pausas de movimiento`,
    fullSessionA11y: (n: number): string => `Practicar los ${n} ejercicios recomendados seguidos`,
    prescribedCount: (n: number): string => `${n} recomendados`,
    practiceA11y: (name: string): string => `Practicar ${name}`,
    otherAges: 'Otras',

    refHearing:
      'Actividades inspiradas en los materiales de práctica auditiva de ACOPROS '
      + '(Asociación Coruñesa de Promoción del Sordo), organizadas en 4 áreas: sonidos, '
      + 'vocabulario, frases y uso social. Las edades son orientativas: empieza por las de '
      + 'la edad de tu peque y deja que el logopeda ajuste la configuración profesional.',
    refAutism:
      'Acompañamiento comunicativo y espera estructurada: la app orquesta las contingencias, pero la carga (quiebre '
      + 'pragmático, ruido, gata distractora) SIEMPRE la acciona el adulto desde el Panel del '
      + 'Adulto y es reversible al instante. La app nunca interrumpe ni ajusta nada sola, y '
      + 'el veredicto clínico es siempre tuyo y de tu logopeda.',
    refDyslexia:
      'Batería de conciencia fonológica y acceso léxico. La validación por voz respeta el '
      + 'habla de cada variedad (en dominicano, el seseo o la ese aspirada NUNCA cuentan '
      + 'como error) y la Criba de Pseudopalabras corta en 5 ensayos con pausa de descarga.',

    protocolCardOpen: 'Ver la ficha del protocolo',
    protocolCardClose: 'Ocultar la ficha',
    notPrescribed: 'No recomendado',
    prescribedOf: (active: number, total: number): string => `${active} de ${total} recomendadas`,
    savePrescription: 'Guardar Configuración profesional',
    savedPrescription: (n: number): string => `Configuración profesional guardada · ${n} ejercicios activos.`,
    saveHelper: 'La selección se guarda en el dispositivo y la edición se bloquea de nuevo.',
    lockedHint: 'Modo Familia · solo el logopeda puede modificar la configuración profesional.',

    teaConsentTitle: 'Antes de empezar con TEA',
    teaConsentBreak: 'Quiebre Pragmático',
    teaConsentBody1: 'Este módulo incluye el ',
    teaConsentBody2:
      ': un ejercicio en el que TÚ congelas la app a propósito (una orden absurda o un '
      + 'silencio) para observar cómo tu peque repara la comunicación. Puede generarle una '
      + 'frustración breve y controlada — es el objetivo clínico, recomendado por vuestro logopeda.',
    teaConsentItem1: '✋ El reto lúdico lo lanzas siempre tú, desde el Panel del Adulto.',
    teaConsentItem2: '↩️ Es reversible al instante: un toque y la app vuelve a la normalidad.',
    teaConsentItem3: '🚫 La app nunca interrumpe, sube la dificultad ni decide sola.',
    teaConsentItem4: '🛑 Si tu peque se desborda, para: no hay ningún mínimo que cumplir.',
    teaConsentAccept: 'Lo entiendo y acepto el encuadre',
    teaConsentAcceptA11y: 'Aceptar el encuadre y entrar al módulo TEA',
    teaConsentLater: 'Ahora no',

    // Nombres de nivel de la gamificación (valeriaGamification los da en
    // castellano; el índice es estable, el nombre no).
    levelNameByIndex: (i: number): string =>
      ['Gatita', 'Gata Curiosa', 'Gata Juguetona', 'Gata Valiente',
        'Gata Exploradora', 'Gata Saltarina', 'Gata Sabia', 'Gata Sigilosa',
        'Gata Estrella', 'Gran Gata', 'Gata Lunar', 'Gata Legendaria'][i]
      ?? 'Gata Legendaria',

    luaPurring: '¡Ronroneo!',
    luaEating: '¡Qué rico!',
    luaCraving: 'Tiene antojo',
    luaPatShort: 'Acaríciame',
    luaFeedFish: 'Dar pescadito',
    luaFeedFishA11y: 'Dar pescadito a Lúa',
    luaPatA11y: 'Acariciar a la gata Lúa',
    luaPatHintA11y: 'Toca para acariciarla y ver su ronroneo',
  },

  // --------------------------------------------------------------------------
  // Premios: la colección de Lúa. La COPIA vive aquí; qué se gana y cuándo, en
  // valeriaGamification. Los ids son inmutables (viajan en AsyncStorage).
  // --------------------------------------------------------------------------
  awards: {
    open: 'Premios',
    title: 'Los premios de Lúa',
    subtitle: 'Lo que has conseguido y lo que te falta.',
    close: 'Cerrar',
    levelLine: (n: number, name: string): string => `Nivel ${n} · ${name}`,
    xpToNext: (n: number): string => `${n} XP para el siguiente nivel`,
    xpTotal: (n: number): string => `${n} XP en total`,
    maxLevel: '¡Nivel máximo alcanzado!',
    streakLine: (n: number): string => (n === 1 ? '1 día de racha' : `${n} días de racha`),
    streakNone: 'Empieza hoy tu racha',
    collection: (won: number, total: number): string => `Insignias · ${won} de ${total}`,
    levelTrack: 'Escalera de niveles',
    lockedHint: 'Las insignias en gris todavía no están conseguidas.',
    a11yOpen: 'Abrir la colección de premios de Lúa',
    badgeA11y: (name: string, won: boolean): string =>
      `${name}. ${won ? 'Conseguida' : 'Todavía no conseguida'}.`,

    wardrobeTitle: 'El armario y premios de Lúa',
    itemSlotHead: 'Cabeza',
    itemSlotNeck: 'Cuello',
    itemSlotSnack: 'Premio',
    itemEquipped: 'Puesto en Lúa',
    itemEquipAction: 'Toca para poner',
    itemSnackAvailable: 'Disponible para premiar',
    itemA11y: (name: string, unlocked: boolean, equipped: boolean): string =>
      `${name}. ${unlocked ? (equipped ? 'Puesto en Lúa' : 'Toca para poner') : 'Bloqueado'}.`,

    itemName: (id: string): string => ({
      snack_fish: 'Pescadito Sabroso',
      neck_red_bow: 'Pajarita Escarlata',
      head_flower: 'Flor Turquesa Valeria',
      neck_bell: 'Cascabel Reluciente',
      head_wizard: 'Gorro de Maga Estelar',
    }[id] ?? id),


    itemUnlockCondition: (id: string): string => ({
      snack_fish: 'Disponible desde el principio',
      neck_red_bow: 'Completa 3 sesiones de ejercicios',
      head_flower: 'Alcanza una racha de 3 días',
      neck_bell: 'Completa 10 sesiones de ejercicios',
      head_wizard: 'Alcanza el Nivel 5 de Lúa',
    }[id] ?? ''),

    badgeName: (id: string): string => ({
      primera: 'Primer paso de Lúa',
      ses10: 'Paseo amigo',
      ses25: 'Gran exploradora',
      ses50: 'Guía del sendero',
      ses100: 'Pacto centenario',
      racha3: 'Cascabel sonoro',
      racha7: 'Semana cantarina',
      racha14: 'Melodía constante',
      racha30: 'Campana de oro',
      perfecta: 'Oído de lince',
      perf5: 'Radar mágico',
      perf10: 'Antena de cristal',
      madrugadora: 'Desayuno sonoro',
      nocturna: 'Cuento de luna',
      finde: 'Mochila de finde',
      maraton: 'Ovillo de historias',
      regreso: 'Abrazo de bienvenida',
      nivel10: 'Reina del lenguaje',
    }[id] ?? id),

    // La descripción es la REGLA de desbloqueo, no adorno: el adulto la usa para
    // decirle al niño qué falta. Cabe en tres líneas de 10 px (numberOfLines={3}
    // en ValeriaAwardsSheet), o sea ~55 caracteres; pasarse la corta con «…» y
    // deja la insignia sin explicar. El nombre ya pone la voz de Lúa.
    badgeDesc: (id: string): string => ({
      primera: 'Completa tu primera sesión con Lúa.',
      ses10: '10 sesiones de camino juntos.',
      ses25: '25 sesiones descubriendo palabras.',
      ses50: '50 sesiones: Lúa sabe el camino.',
      ses100: '100 sesiones. Un vínculo para siempre.',
      racha3: '3 días seguidos practicando.',
      racha7: '7 días seguidos practicando.',
      racha14: '14 días seguidos practicando.',
      racha30: '30 días seguidos practicando.',
      perfecta: 'Logra 3★ en todos los ejercicios de una sesión.',
      perf5: 'Logra 5 sesiones perfectas.',
      perf10: 'Logra 10 sesiones perfectas.',
      madrugadora: 'Practica antes de las 10 de la mañana.',
      nocturna: 'Practica después de las 8 de la tarde.',
      finde: 'Practica un sábado o un domingo.',
      maraton: 'Seis ejercicios o más en una sola sesión.',
      regreso: 'Vuelve a practicar tras una semana de pausa.',
      nivel10: 'Alcanza el nivel 10 y su corona.',
    }[id] ?? ''),
  },


  // Test de Ling. Los SEIS SONIDOS y sus consignas no están aquí: salen de
  // `lingContentForLocale`, que se localiza por VARIEDAD de terapia. Aquí vive
  // lo que lee el adulto: la pregunta previa, la escala de valoración y el
  // veredicto.
  ling: {
    title: 'Test de Ling',
    titleDone: 'Test completado',
    subAsk: (name: string): string => `${name} · Comprobación auditiva`,
    subTest: (name: string): string => `${name} · 6 sonidos de Ling`,
    subDone: (name: string): string => `${name} · Resultado de hoy`,

    askTitle: 'Antes de empezar',
    askQuestion1: '¿El niño usa ',
    askQuestionHearingAids: 'audífonos',
    askQuestionOr: ' o ',
    askQuestionImplant: 'implante coclear',
    askQuestion2: '?',
    askSub: 'Si los usa, conviene comprobar primero que oye bien hoy con el Test de Ling.',
    yesTitle: 'Sí, usa audífonos / implante',
    yesSub: 'Realizar Test de Ling (6 sonidos)',
    noTitle: 'No',
    noSub: 'Ir directamente a los ejercicios',

    instrKicker: 'TU TURNO, TUTOR',
    instrTitle: 'Cúbrete la boca y produce el sonido',
    stageLabel: 'PRODUCE ESTE SONIDO',
    scaleTitle: '¿Cómo respondió?',
    scaleSub: 'Marca la respuesta del niño a este sonido',
    scaleIdentifies: 'Identifica',
    scaleIdentifiesDesc: 'Repite o reconoce el sonido correctamente.',
    scaleDetects: 'Detecta',
    scaleDetectsDesc: 'Reacciona o levanta la mano al oírlo.',
    scaleNoResponse: 'Sin respuesta',
    scaleNoResponseDesc: 'No reacciona al sonido.',
    legendNoResponseShort: 'Sin resp.',

    resultGoodTitle: '¡Oye con claridad!',
    resultGoodSub: 'Identificó los 6 sonidos. El equipo auditivo funciona bien hoy.',
    resultGoodRec: 'Todo en orden. Puedes continuar con los ejercicios de audición con normalidad.',
    resultCheckTitle: 'Revisar el equipo',
    resultCheckSub: 'No reaccionó a algún sonido. Comprueba pilas, molde y volumen antes de seguir.',
    resultCheckRec: 'Revisa el audífono / implante (pilas, conexión, programa) y repite el test. Si persiste, consulta con el ORL.',
    resultDetectTitle: 'Detecta todos los sonidos',
    resultDetectSub: (ident: number, total: number): string =>
      `Detectó los ${total}, e identificó ${ident} de ${total}. Puede continuar con la sesión.`,
    resultDetectRec: 'Refuerza con apoyo del tutor los sonidos más agudos (sh, s). Puedes continuar con los ejercicios.',

    startExercises: 'Comenzar ejercicios →',
    repeat: 'Repetir test',
    months: 'ene feb mar abr may jun jul ago sep oct nov dic',
  },

  // Pares Mínimos. NO están aquí: las palabras del par, la consigna, la pista,
  // las misiones físicas ni la etiqueta de error — todo eso sale del banco de
  // la VARIEDAD activa (valeriaMinimalPairs*). Aquí vive el andamiaje que lee
  // el adulto.
  pairs: {
    soundsLabel: 'Sonidos',
    // Nombre en llano de cada grupo del banco (Modo Familia). Con la Edición
    // Profesional se ve el nombre técnico del banco.
    groupNames: {
      'Rotacismo': 'Sonido R',
      'Sigmatismo': 'Sonido S',
      'Velares': 'Sonidos K y G',
      'Labiodental': 'Sonido F',
      'Nasales': 'Sonidos M y N',
      'Laterales': 'Sonido L',
      'Gliding': 'R y L que se vuelven W',
      'Fronting': 'Sonidos de atrás que van delante',
      'Cluster reduction': 'Grupos de consonantes',
      'Final consonant': 'Consonante final',
      'Voicing': 'Sonidos sordos y sonoros',
      'Sibilants': 'Sonidos silbantes',
      'Vowels': 'Vocales',
      'Rotacisme': 'Sonido R',
      'Sonoritat sibilant': 'S sorda y S sonora',
      'Xeix i ge': 'Sonidos X y G',
      'Obertura vocàlica': 'E y O abiertas o cerradas',
      'Laterals': 'Sonido L',
      'Velars': 'Sonidos K y G',
      'Oclusivització': 'Sonidos que se cortan',
      'Nasals': 'Sonidos M y N',
      'Postalveolar': 'Sonido X',
      'Abertura vocálica': 'E y O abiertas o cerradas',
      'Laterais': 'Sonido L',
      'Nasais': 'Sonidos M y N',
    } as Record<string, string>,
    savedConfig: (active: number, total: number): string => `Configuración guardada · ${active} de ${total} pares activos.`,
    sealA11y: (who: string): string =>
      `Mano de ${who}. Pulsad las dos manos a la vez para continuar, o mantén pulsada esta dos segundos.`,
    pinSubtitle: 'Introduce el PIN de 4 dígitos del logopeda para elegir qué pares practica la familia.',
    sessionName: (a: string, b: string): string => `Pares mínimos · ${a} / ${b}`,
    noteClean: (phoneme: string): string =>
      `Contraste ${phoneme} sin sustituciones detectadas. ¡Fonema consolidándose!`,
    noteSubs: (subs: number, total: number, corr: number, err: string): string =>
      `Sustitución detectada en ${subs} de ${total} ensayos; ${corr} con corrección (${err}).`,
    doneClean: (phoneme: string): string =>
      `Ninguna sustitución detectada en el contraste ${phoneme}. ¡El fonema se está consolidando!`,
    doneSubs: (subs: number, total: number): string =>
      `El micrófono detectó la sustitución en ${subs} de ${total} ensayos. Es normal: cada corrección es práctica del contraste.`,
    // Aviso dialectal del par (EN-0.5). El texto largo vive en el propio par
    // (dialect.note), porque es contenido clínico y cambia con cada contraste;
    // aquí solo van las etiquetas del marco.
    dialectSensitive: 'ANTES DE PUNTUAR ESTE PAR',
    dialectTransfer: 'ANTES DE PUNTUAR: NIÑO BILINGÜE',
    dialectRegularIn: (v: string): string => `Rasgo regular en: ${v}.`,
    title: 'Pares Mínimos',
    subtitlePick: 'Sonidos que se parecen · el niño pide la palabra con su voz',
    editingOn: 'Edición profesional habilitada',

    howKicker: 'CÓMO FUNCIONA',
    howBody:
      'Aparecen dos palabras casi iguales (rana / lana). La app pide una en voz alta, el niño '
      + 'la dice al micrófono y la app detecta si salió el fonema o la sustitución habitual. '
      + 'Cada ensayo termina con una misión física en pareja y las manos juntas: ¡sin las manos '
      + 'de los dos en la pantalla no se avanza!',
    autoRecord: 'Grabación automática tras la consigna',
    autoRecordSub: 'Por defecto, apagada: el micro espera a que pulséis “Ya estoy listo”.',
    bankLabel: 'BANCO DE CONTRASTES',
    prescribedCount: (n: number): string => `${n} recomendados`,
    toggleA11y: (on: boolean, a: string, b: string): string => `${on ? 'Desactivar' : 'Activar'} el par ${a} y ${b}`,
    practiceA11y: (a: string, b: string): string => `Practicar el par ${a} y ${b}`,
    notPrescribedA11y: (a: string, b: string): string => `Par ${a} y ${b} no recomendado`,
    savePrescription: 'Guardar Configuración profesional',
    saveHelper: 'La selección se guarda en el dispositivo y la edición se bloquea de nuevo.',
    lockedHint: 'Modo Familia · solo el logopeda puede cambiar qué pares se practican.',

    appSpeaksSlow: 'LA APP MODELA DESPACIO',
    appSpeaks: 'LA APP DICE',
    stepSay: 'La app está hablando… preparad la voz.',
    stepReady: 'Preparad la voz. Cuando el niño esté listo, pulsad el micrófono.',
    readyBtn: 'Ya estoy listo',
    readyBtnA11y: 'Ya estoy listo. Empezar a escuchar.',
    repeatPrompt: 'Repetir consigna',
    stepListen: '¡Ahora el niño! Di la palabra al micrófono…',
    stopListening: 'Parar · decide el adulto',
    stepJudge: 'El adulto hace de juez: ¿qué dijo el niño?',
    saidWord: (w: string): string => `Dijo “${w}”`,
    notUnderstood: 'No se entendió · repetir consigna',
    micNoteKicker: '👤 PARA EL ADULTO · EL MICRÓFONO',

    successTitle: '¡Fonema conseguido!',
    heardBy: (w: string): string => `La app escuchó: “${w}”`,
    adultVerdict: 'Veredicto del adulto.',
    missionCelebration: 'MISIÓN FÍSICA DE CELEBRACIÓN',
    missionCorrective: 'MISIÓN FÍSICA CORRECTIVA',
    sealSuccess: 'Misión hecha: ¡manos juntas para el siguiente ensayo!',

    heardFoil: (w: string): string => `Escuché “${w}”… ¡era la otra palabra!`,
    almostTitle: '¡Casi casi!',
    notHeardTitle: 'No te escuché bien',
    cuePrefix: (cue: string): string => `Pista: ${cue}`,
    almostSub: 'Se parece mucho. Escuchad el modelo despacio y otra vez.',
    notHeardSub: 'Este intento no cuenta. Acercaos al micrófono y repetimos.',
    hearSlowModel: 'Oír modelo despacio',
    retryBtn: '🎤 ¡Otra vez!',

    assistTitle: 'Imitación juntos (1★)',
    assistSub: (w: string): string =>
      `El adulto dice “${w}” muy despacio tocando la mejilla del niño, y el niño la repite `
      + 'a la vez. Sin prisa: hoy la practicamos, mañana sale sola.',
    sealAssist: '¿La dijisteis juntos? ¡Manos juntas y seguimos!',

    overrideLabel: '¿La app oyó mal? Corrige tú:',
    overridePill: (w: string): string => `dijo “${w}”`,

    doneTitle: '¡Par completado!',
    doneSessionTitle: '¡Sesión de pares completada!',
    seeResults: 'Ver Resultados →',
    repeatPair: 'Repetir este par',
    otherPair: 'Elegir otro par',

    // Rotación de roles: el niño pasa a juez. «El adulto» y no «papá»: el
    // acompañante puede ser cualquiera, y es el criterio que ACOPROS ya obligó
    // a aplicar en los bancos.
    swapKicker: '👑 ¡AHORA MANDAS TÚ!',
    swapTitle: 'El niño hace de juez',
    swapListening: '👂 Escuchando al adulto…',
    swapWhich: '¿Cuál dijo el adulto? ¡Tócala!',
    swapHit: '✅ ¡Acertó!',
    swapMiss: '❌ Era la otra',
    swapContinue: 'Seguimos con la sesión →',
    swapSkip: 'Saltar esta vez',
    swapIntro: 'El adulto elige EN SECRETO una de las dos palabras y la dice en voz alta, sin señalar.',
    swapIntroAsr: ' La app también escuchará para comprobar.',
    swapSpeakNow: '🎤 ¡Ahora, en voz alta!',
    swapAlreadySaid: '🗣️ Ya la dijo → seguir',
    subtitlePlay: 'Sonidos que se parecen · el niño pide la palabra con su voz',
    regionNote: ' · solo variedades con distinción s/z',
    streakChip: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),

    sealKicker: 'MANOS JUNTAS PARA CONTINUAR',
    sealWhy:
      'Sirve para que el ejercicio no siga solo: hasta que no ponéis las dos manos, la app espera. '
      + 'Así cerráis juntos cada intento y el adulto no se queda mirando desde fuera.',
    sealAdult: 'ADULTO',
    sealChild: 'YO',
    sealPlus: 'a la vez',
    sealHint: 'Quien acompañe al niño. ¿Una sola mano libre? Mantén pulsada una mano 2 segundos.',
    sealMotorHint: 'Acceso motor activo: un toque suave en cualquiera de los dos botones desbloquea.',
  },

  // Expansión Semántica. Del banco de la VARIEDAD salen los escenarios, las
  // categorías, las palabras, las consignas locutadas y las acciones físicas.
  // Aquí vive lo que lee el adulto — incluidas cuatro etiquetas (objetivo de
  // sección, nivel de dificultad, fase de progresión y tipo de palabra) que
  // vivían en `valeriaSemanticExpansion.ts`: son texto de interfaz, no
  // contenido, y por eso siguen al idioma de la UI y no a la variedad.
  semantic: {
    savedConfig: (active: number, total: number, level: number): string => `Configuración guardada · ${active} de ${total} actividades activas · nivel máximo ${level}.`,
    togglePrescribedA11y: (name: string, on: boolean): string => `${on ? 'Desactivar' : 'Activar'} ${name}`,
    pickRowA11y: (name: string, on: boolean): string => (on ? `Practicar ${name}` : `${name} no recomendado`),
    wordsOf: (available: number, total: number): string => `${available} de ${total} palabras`,
    backPillContinue: 'Seguir',
    backPillBack: 'Volver',
    noMaterialHint: 'Esta actividad no necesita material: basta con vuestras manos y un sitio tranquilo.',
    doneSessionSub: (n: number): string =>
      `${n} palabras trabajadas uniendo imagen, voz y acción física. La palabra se aprende cuando el niño la vive con el cuerpo, no solo cuando la oye.`,
    assistSub: (word: string): string =>
      `El adulto dice “${word}” muy despacio mirando al niño, y lo repiten a la vez. Sin prisa: hoy la practicamos, mañana sale sola.`,
    title: 'Vocabulario',
    setupTitle: 'Preparación',
    doneTitle: '¡Completado!',

    howKicker: 'CÓMO FUNCIONA',
    howBody:
      'Pulsando ▶ la app enseña una imagen y presenta la palabra en una frase corta antes de '
      + 'pedirla («Esto es la cama. Di: cama.»). El niño la repite con su voz y el micrófono '
      + 'valora el intento, aceptando las aproximaciones propias de la edad. Cada palabra se '
      + 'cierra con una acción física del adulto que la ancla al cuerpo y al entorno real.',
    autoRecord: 'Grabación automática tras la consigna',
    autoRecordSub: 'Por defecto, apagada: la consigna suena al pulsar ▶ y el micro espera a que pulséis para grabar.',

    levelKicker: '📶 NIVEL MÁXIMO DE DIFICULTAD',
    levelHint: 'Con el tope en 1, la sesión solo presenta las palabras más familiares de cada categoría.',
    difficultyLabel: (n: number): string =>
      n === 1 ? 'Nivel 1 · lo más familiar'
        : n === 2 ? 'Nivel 2 · familiar'
          : 'Nivel 3 · menos frecuente',

    sectionScenarios: 'RUTINAS DEL DÍA',
    sectionCategories: 'CATEGORÍAS LÉXICAS',
    sectionSequences: 'PROGRESIÓN LÉXICA',
    sectionCapsules: 'CÁPSULAS DE CONTRASTE',
    prescribedCount: (n: number): string => `${n} recomendadas`,
    goalKicker: 'QUÉ SE TRABAJA AQUÍ',
    // ES-07 · paso de ordenar la rutina.
    orderKicker: 'ORDENA LA RUTINA',
    orderPhase: 'Ordena',
    orderSuccessTitle: '¡Rutina ordenada!',
    orderInstruction: 'Tocad los dibujos en orden: ¿qué va primero?',
    orderTileA11y: (label: string): string => `Paso: ${label}`,
    orderPlacedA11y: (label: string, n: number): string => `${label}, colocado en el puesto ${n}`,
    routineStep: (n: number, total: number): string => `PASO ${n} DE ${total}`,
    sectionGoal: (section: string): string =>
      section === 'scenario' ? 'Rutinas del día: el niño ordena los cuatro pasos de la rutina y después dice cada paso en su orden.'
        : section === 'category' ? 'Vocabulario nuevo por campo: se empieza por las palabras más familiares y se avanza a las menos frecuentes.'
          : section === 'sequence' ? 'Vocabulario alrededor de un concepto: qué es, qué tiene, qué hace y cómo es.'
            : 'Opuestos: primero elegir la imagen correcta y después decir la palabra.',
    phaseLabel: (kind: string): string =>
      kind === 'concepto' ? 'Paso 1 · Qué es'
        : kind === 'parte' ? 'Paso 2 · Qué tiene'
          : kind === 'accion' ? 'Paso 3 · Qué hace'
            : 'Paso 4 · Cómo es',
    wordTypeLabel: (kind: string): string =>
      kind === 'sustantivo' ? 'Sustantivo'
        : kind === 'verbo' ? 'Verbo'
          : kind === 'adjetivo' ? 'Adjetivo'
            : 'Onomatopeya',
    wordCount: (n: number): string => `${n} palabras`,
    routineStepCount: (n: number): string => `${n} pasos`,

    savePrescription: 'Guardar Configuración profesional',
    saveHelper: 'La selección se guarda en el dispositivo y la edición se bloquea de nuevo.',
    lockedHint: 'Modo Familia · solo el logopeda puede cambiar qué actividades se practican.',
    pinSubtitle: 'Introduce el PIN de 4 dígitos del logopeda para elegir qué actividades practica la familia.',

    setupKicker: '🧰 MATERIAL QUE NECESITÁIS',
    stepsKicker: (n: number): string => `🤝 QUÉ VAIS A HACER · ${n} ${n === 1 ? 'PASO' : 'PASOS'}`,
    reviewSetup: 'Ver preparación',
    reviewSetupA11y: 'Volver a ver el material y la dinámica',

    appSpeaksSlow: 'LA APP MODELA DESPACIO',
    appSpeaks: 'LA APP DICE',
    listen: 'Escuchar',
    listenA11y: 'Escuchar el modelo de este paso',
    stepSay: 'La app está hablando… preparad la voz.',
    stepReady: 'Preparad la voz. Cuando el niño esté listo, pulsad el micrófono.',
    readyBtn: 'Ya estoy listo',
    readyBtnA11y: 'Ya estoy listo. Empezar a escuchar.',
    tapImage: '¡Toca la imagen correcta!',
    repeatQuestion: 'Repetir la pregunta',
    stepListen: '¡Ahora el niño! Di la palabra al micrófono…',
    saidIt: 'Lo dijo',
    saidItA11y: 'Lo dijo bien, dar por válido',
    almost: 'Casi / otra vez',
    almostA11y: 'Casi, volver a intentarlo',
    stopWithoutDeciding: 'Parar sin decidir',
    stepJudge: 'El adulto hace de juez: ¿lo intentó decir?',
    notUnderstood: 'No se entendió · repetir consigna',

    successTitle: '¡Palabra conseguida!',
    heardBy: (w: string): string => `La app escuchó: “${w}”`,
    adultVerdict: 'Veredicto del adulto.',
    finish: '✅ ¡Terminar!',
    nextStep: '✅ ¡Hecho! Siguiente →',
    notHeardTitle: 'No te oí bien',
    almostTitle: '¡Casi casi!',
    hearSlowModel: 'Oír modelo despacio',
    retryBtn: '🎤 ¡Otra vez!',
    assistTitle: 'Imitación juntos (1★)',
    finishShort: '¡Terminar!',
    saidTogether: 'La dijimos → seguir',

    doneSessionTitle: '¡Sesión completada!',
    streakChip: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),
    seeResults: 'Ver Resultados →',
    repeatBlock: 'Repetir este bloque',
    otherBlock: 'Elegir otro bloque',
    subtitlePick: 'Progresión léxica · del símbolo al mundo real del niño',
    editingOn: 'Edición profesional habilitada',
    tabScenarios: 'Rutinas',
    tabCategories: 'Categorías',
    tabSequences: 'Progresión',
    tabContrasts: 'Contrastes',
    kindScenario: 'Rutina',
    kindCategory: 'Categoría',
    kindSequence: 'Progresión',
    kindContrast: 'Contraste',
    stepPoints: ' · el niño señala',
    setupBack: 'Volver a la sesión',
    setupReady: 'Ya lo tengo todo',
    setupReadyA11y: 'Ya lo tengo todo, empezar',
    notHeardSub: 'El micrófono no captó nada, así que este intento no cuenta. Acercaos un poco y probad otra vez.',
    almostSub: 'Escuchad el modelo despacio y probad otra vez.',
    actionKickerAdult: 'MISIÓN FÍSICA DEL ADULTO',
    actionKickerTpr: 'INSTRUCCIÓN TPR PARA EL ADULTO',
    actionKickerPair: 'ACCIÓN FÍSICA EN PAREJA',
    actionKickerSecond: 'ACCIÓN FÍSICA · SEGUNDA VUELTA',
    capsuleKickerAdj: 'CONTRASTE DE ADJETIVOS',
    capsuleKickerVerb: 'VERBOS ANTÓNIMOS',
    capsuleRound1: 'VUELTA 1 · COMPRENDER',
    capsuleRound2: 'VUELTA 2 · DECIR',
    capsuleVisualPrompt: (a: string, b: string): string => `Par en contraste: ${a} / ${b}.`,
    capsuleKindAdj: 'Par de adjetivos',
    capsuleKindVerb: 'Verbos antónimos',
    capsuleMeta: 'cápsula TPR · 2 vueltas',
    rowScenarioA11y: (title: string): string => `rutina ${title}`,
    rowCategoryA11y: (title: string): string => `categoría ${title}`,
    rowSequenceA11y: (theme: string): string => `progresión ${theme}`,
    rowCapsuleA11y: (a: string, b: string): string => `cápsula de contraste ${a} y ${b}`,

    histNoteContrast: (kind: string, comp: string, nComp: number, prod: string, nProd: number): string =>
      `${kind}: comprensión ${comp}/3 en ${nComp} ${nComp === 1 ? 'vuelta' : 'vueltas'} · producción ${prod}/3 en ${nProd}.`,
    histNoteWords: (kind: string, n: number): string =>
      `${kind}: ${n} palabras trabajadas uniendo símbolo, voz y acción física.`,
  },

  // Reproductor de ejercicios. Del banco de la VARIEDAD salen: nombre, código,
  // consigna (`read`), frase, materiales, propuestas alternativas, escala EPT
  // por ejercicio (`ex.ept`) y todo el contenido de las rondas. Aquí vive el
  // andamiaje: pasos, botonera de juez, explicación de la escala y cierre.
  player: {
    zoomTileA11y: (cap?: string): string => `Ampliar imagen de ${cap ?? 'la ficha'}`,
    answerTileA11y: (cap: string): string => `Responder ${cap}. Mantén pulsado para ampliar la imagen`,
    roundOf: (cur: number, total: number): string => `Ronda ${cur} de ${total}`,
    trialLimit: (max: number): string =>
      `Límite de ${max} ensayos alcanzado: descargad con la pausa de movimiento y evalúa abajo (o cambia de ronda).`,
    matchedTileA11y: (cap: string): string => `${cap}: ya unida con su vocal`,
    pickTileA11y: (cap: string): string => `Elegir la imagen de ${cap}`,
    tileChosen: 'elegida',
    vowelA11y: (v: string): string => `Vocal ${v}`,
    fillMicPrompt: (word: string): string => `Cuando complete la palabra, pulsa el micro y que diga: “${word}”`,
    seriesWordRevealedA11y: (n: number, cap: string): string => `Palabra ${n} de la serie: ${cap}`,
    seriesWordA11y: (n: number): string => `Responder la palabra ${n} de la serie`,
    seriesWordMasked: (n: number): string => `palabra ${n}`,
    hearPhonemes: (phonemes: string): string => `Oír los sonidos · ${phonemes}`,
    synthesisMicPrompt: (word: string): string =>
      `Pulsa el micro y que UNA los sonidos en la palabra completa: “${word}”`,
    synthesisSolved: (word: string): string =>
      `La palabra era “${word}”. Puedes pasar a otra ronda o evaluar abajo.`,
    letterOfA11y: (n: number, total: number): string => `Letra ${n} de ${total}`,
    pictureOfA11y: (n: number, total: number): string => `Dibujo ${n} de ${total}`,
    restart: '↺ Volver a empezar',
    pluralCardA11y: (label: string): string => `Tarjeta con ${label}`,
    pluralHowManyPrompt: (target: string): string =>
      `Pregúntale «¿cuántos hay?» y pulsa el micro para que diga: “${target}”`,
    pluralWhatArePrompt: (target: string): string =>
      `Pregúntale «¿qué son?» y pulsa el micro para que diga: “${target}”`,
    orderTilePlacedA11y: (cap: string): string => `Ficha ${cap}, ya colocada`,
    orderTileA11y: (cap: string): string => `Ficha ${cap}`,
    sceneA11y: (label: string): string => `${label}. Oír un ejemplo`,
    selloHint: (sec: number): string =>
      `El botón se desbloquea tras ${sec} segundos de espera. Púlsalo SOLO cuando el niño te mire de verdad a ti (no al objeto); después se bloquea para el siguiente intento.`,
    doneSub: (total: number): string => (total === 1
      ? 'Has evaluado este ejercicio. El resultado se ha guardado en el dispositivo.'
      : `Has evaluado las ${total} actividades del plan. El resultado se guardó en el dispositivo.`),
    zoomClose: 'Toca para cerrar',
    zoomCloseA11y: 'Cerrar imagen ampliada',
    zoomTip: 'Para ampliar una imagen: tócala, o en los juegos mantenla pulsada',
    zoomIconA11y: 'Ampliar el icono',
    zoomFaceA11y: 'Ampliar la cara',

    adultOnlyKicker: 'SOLO PARA EL ADULTO',
    adultOnlyShow: 'Toca para ver qué palabra tienes que decir sin voz.',
    adultOnlyHide: 'Aparta la pantalla del niño. Toca para volver a ocultarla.',
    adultOnlyShowA11y: 'Ver la palabra que debes pronunciar, sin enseñar la pantalla al niño',
    adultOnlyHideA11y: 'Ocultar la palabra que debes pronunciar',

    judgeSaidIt: 'Lo dijo',
    judgeSaidItA11y: 'Juez: lo dijo bien',
    judgeAlmost: 'Casi',
    judgeAlmostA11y: 'Juez: casi lo dijo',
    judgeHint: '¿El micro va lento o no le entiende? Valora tú el intento:',

    materialsKicker: 'ANTES DE EMPEZAR · NECESITARÁS',
    proposalsKicker: 'OTRAS FORMAS DE HACERLA · ALTERNA ENTRE SESIONES',
    step1Kicker: 'PASO 1 · CONSIGNA DEL TUTOR',
    step1Small: 'Este texto es para el adulto: díselo al niño con tus palabras',
    listenPrompt: 'Escuchar consigna',
    newRound: 'Otra ronda',
    newRoundA11y: 'Cambiar a otra ronda con contenido nuevo',
    step2: (label: string): string => `PASO 2 · ${label}`,
    levelLabel: (label: string): string => `NIVEL ${label.toUpperCase()}`,
    guidedActivity: 'Actividad guiada',
    hearWordSlow: 'Oír la palabra despacio',
    modelNote: 'El mejor modelo es tu voz: dísela tú primero, cerca y despacio. La voz de la app es solo un refuerzo.',
    trialKicker: (n: number, max: number): string => `JUEZ · ENSAYO ${n} DE ${max}`,
    trialHint: 'Si el micro falla o va lento, valora tú cada intento. Al llegar al límite, la app propone una pausa de movimiento para descargar.',

    vowelHint: '1º Toca una imagen para oír su nombre · 2º Toca la vocal con la que empieza',
    allMatched: '🎉 ¡Todas unidas! Puedes pasar a otra ronda o evaluar abajo.',
    allFound: '🎉 ¡Todas encontradas! Puedes pasar a otra ronda o evaluar abajo.',
    matrixDone: '🎉 ¡Matriz completa! Puedes pasar a otra ronda o evaluar abajo.',
    hearAllNames: 'Oír todos los nombres',
    hearFullWord: '1º Oír la palabra completa',
    hearWords: 'Oír las palabras',
    hearFullSeries: 'Oír la serie completa',
    hearOptions: 'Oír las opciones',
    hearSentence: '1º Oír la frase',
    intruderHint: 'Solo por el oído: primero escuchad la serie completa; después el niño toca el altavoz de la palabra que no suena como las demás.',
    synthesisHint: 'La app dice cada sonido por separado, con una pausa entre ellos. El niño los une y dice la palabra completa.',
    synthesisA11y: 'Oír los sonidos por separado',
    findAllOf: 'BUSCA TODAS LAS',
    namedLabel: 'NOMBRADOS',
    orderHint: 'En orden de lectura (→): el niño NOMBRA el dibujo en voz alta y lo toca. Tú persigues su dedo con el tuyo, como pilla-pilla.',
    startOver: '↺ Volver a empezar',
    sentenceRetry: 'Casi… vuelve a escuchar la frase y probad otra vez.',
    promptTextKicker: 'TEXTO · PUEDES LEERLO TÚ EN VOZ ALTA',
    hearExample: '🔊 Oír ejemplo',

    selloKicker: 'PUNTO DE MIRADA · INSTIGACIÓN RETARDADA',
    selloWait: (s: number): string => `⏳ Espera ${s} s…`,
    selloGive: 'Dar punto de mirada',
    selloGiveA11y: 'Dar un punto de mirada por contacto visual real',
    selloCount: (stars: string, n: number): string => `Puntos de mirada: ${stars} (${n})`,
    breakNow: '⏸️ Interrumpir ahora (cápsula sorpresa)',
    breakNowA11y: 'Interrumpir ahora con una cápsula de movimiento sorpresa',

    step3Kicker: 'PASO 3 · VERSIÓN EN MOVIMIENTO',
    waitTxt: 'Espera y observa la respuesta del niño',

    step4Kicker: 'PASO 4 · EVALUACIÓN',
    scoreTitle: '¿Cómo le ha salido?',
    scoreSubRounds: 'Jugad las rondas que queráis y toca la frase que mejor describa su respuesta',
    scoreSub: 'Toca la frase que mejor describa su respuesta',
    eptToggle: '¿Qué es la escala EPT-3?',
    eptToggleA11y: 'Qué es la escala EPT-3',
    eptExplain:
      'La EPT-3 es la escala de 3 niveles con la que se anota cómo respondió el niño en cada '
      + 'actividad: 1★ todavía no lo consigue, 2★ lo consigue con ayuda del adulto y 3★ lo '
      + 'consigue él solo. No es una nota: sirve para que el logopeda vea el progreso entre sesiones.',
    nextUpKicker: 'A CONTINUACIÓN · ANÚNCIASELO ANTES DE CAMBIAR',

    doneTitle: '¡Sesión completada!',
    streakChip: (n: number): string => (n === 1 ? 'día de racha' : 'días de racha'),
    streakExtended: '¡Racha ampliada! Vuelve mañana para no perderla.',
    levelChip: (n: number, name: string, up: boolean): string =>
      `Nivel ${n} · ${name}${up ? ' · ¡SUBISTE DE NIVEL!' : ''}`,
    xpToNext: (n: number): string => `${n} XP para el siguiente nivel`,
    badgesTitle: '¡LOGROS DESBLOQUEADOS!',
    doneStatKicker: 'PROMEDIO DE LA SESIÓN · ESCALA EPT-3 (DE 1★ A 3★)',
    seeResults: 'Ver Resultados →',
    repeatSession: 'Repetir sesión',
    sessionName: 'Sesión de ejercicios',
    headerDone: 'Sesión Completada',
    headerPlaying: 'Sesión de Ejercicios',
    noteGreat: 'Sesión muy fluida, gran respuesta en las consignas.',
    noteGood: 'Buena sesión, alguna consigna costó pero se mantuvo atento.',
    noteHard: 'Sesión difícil hoy, conviene reforzar con más apoyo del tutor.',
    seriesSolved: '✅ Solución de la serie: estas eran las palabras que sonaron, en el mismo orden.',
    seriesHint: '🔊 Cada tarjeta es una palabra de la serie, en el orden en que suenan. Las palabras se ven al responder.',
    hearQuestion: 'Oír la pregunta',
    // Roles S-V-O del juego de construir frases. El ROL lo declara el banco de
    // contenido (castellano); la pregunta que se le enseña al niño es andamiaje.
    // Los roles que no son S-V-O (Primero/Luego/Después) se muestran tal cual.
    roleQuestion: (role: string): string =>
      role === 'Sujeto' ? '¿Quién?'
        : role === 'Verbo' ? '¿Qué hace?'
          : role === 'Objeto' ? '¿Qué cosa?'
            : role,
    // MS-4 · cuadrícula sintáctica de composición libre (claves de Fitzgerald).
    composeHear: 'Oír la frase',
    composeClear: '↺ Vaciar',
    composeEmpty: 'Toca una ficha',
    composeActNow: 'Ahora representadla con el cuerpo',
    composeSlotA11y: (role: string, cap: string | null): string =>
      (cap ? `${role}: ${cap}. Tocar para vaciar` : `${role}: vacío`),
    composeOptionA11y: (cap: string, role: string): string => `${cap}, para ${role}`,
    redirecting: (s: number): string => `Redirigiendo a resultados en ${s}s…`,
    prescribedPlan: (n: number): string => `Plan recomendado · ${n} ejercicios`,
  },

  // Panel del adulto, modales y resultados. Regla de siempre: lo que la app
  // LOCUTA (órdenes TPR, rutas de rutina) sale del banco de la variedad; lo que
  // el adulto LEE está aquí. El quiebre pragmático y la escala de reparación son
  // instrucciones y observación clínica PARA EL ADULTO, así que son interfaz.
  adult: {
    kicker: 'PANEL DEL ADULTO · RETO EXTRA',
    openA11y: 'Abrir el panel del adulto',
    closeA11y: 'Cerrar el panel del adulto',
    distractorTitle: 'Gata distractora (doble tarea)',
    distractorSub: 'La gata se asoma y se mueve por el borde; el niño debe seguir atendiendo a la voz. Tocarla no cuenta como error.',
    launchPragmatic: 'Lanzar un quiebre pragmático',
    hint: 'Controles manuales para entrenar la escucha en ambiente real. Úsalos si vuestro logopeda os lo ha recomendado: la app nunca los activa ni los ajusta sola.',
    stepDownA11y: (label: string): string => `Bajar ${label}`,
    stepUpA11y: (label: string): string => `Subir ${label}`,
    arHint: 'Lo que se le va a exigir al peque en cada ejercicio. Los fijas tú antes de empezar y no cambian durante la sesión: la app mide y registra, el criterio clínico es siempre vuestro.',
    arHoldLabel: 'Sostén del gesto (AR-1)',
    arHoldHint: 'Cuánto tiempo debe mantener los labios redondeados para que el coche llegue a la meta.',
    arTurnLabel: 'Giro de cabeza (AR-2)',
    arTurnHint: 'Cuántos grados debe girar hacia el sonido para contar como orientación.',
    arWindowLabel: 'Ventana de respuesta (AR-2)',
    arWindowHint: 'Tiempo que se le da tras el sonido. Fuera de ventana es «sin respuesta», nunca «error».',
    arDwellLabel: 'Fijación para elegir (AR-3)',
    arDwellHint: 'Cuánto debe mirar un dibujo para seleccionarlo. El anillo de progreso se lo enseña.',
    gazePointerHint: 'El iris es más preciso; la nariz, más estable en teléfonos modestos. Si el puntero tiembla, cambia a nariz: el ejercicio no se entera.',
    arKicker: '🎯 REALIDAD AUMENTADA · UMBRALES CLÍNICOS',
    gazePointer: 'Puntero de la mirada (AR-3)',
    pointerIris: 'Iris',
    pointerNose: 'Nariz',
    pointerIrisA11y: 'Puntero por iris',
    pointerNoseA11y: 'Puntero por nariz',
    calmNotice: 'Modo Calma activo: el panel de ruido y distractores queda en reposo.',
  },

  pragmatic: {
    kicker: 'QUIEBRE PRAGMÁTICO · SOLO ADULTOS',
    warnTitle: 'Esta tarea generará frustración útil',
    warnBody:
      'Vas a romper la comunicación A PROPÓSITO para observar cómo tu hijo/a la repara. '
      + 'Es normal (y valioso) que se extrañe, proteste o se frustre un poco: esa reacción '
      + 'ES el ejercicio. Hazlo una sola vez, con calma, y termina siempre con un abrazo '
      + 'y la orden dicha bien.',
    closeLoopUpset:
      'Cierra ahora el quiebre: repite la orden bien dicha, valida la emoción («te confundí, '
      + '¿verdad?») y dad un abrazo. La reparación adulta también enseña.',
    notToday: 'Hoy no',
    understood: 'Entendido, seguimos',
    swapVariant: 'Prefiero la otra variante →',
    didIt: 'Ya lo hice · ¿qué hizo el niño?',
    repairTitle: '¿Cómo reparó el quiebre?',
    repairBody: 'Elige lo PRIMERO que hizo tu hijo/a. No hay respuestas malas: todas informan.',
    recorded: 'Registrado',
    closeLoop: 'Cierra el círculo: repite la orden bien dicha y celebra su reacción. Reparar es una habilidad, ¡y la acaba de practicar!',
    backToSession: 'Volver a la sesión',
    // Estresores: instrucciones para el adulto, no texto locutado.
    stressorMurmurTitle: 'Murmullo',
    stressorMurmurText: 'Da una orden sencilla en voz MUY baja y poco clara, mirando hacia otro lado. Ejemplo: “tráeme el…” (ininteligible).',
    stressorAbsurdTitle: 'Orden absurda',
    stressorAbsurdText: 'Pide algo imposible o sin sentido con cara seria. Ejemplo: “Pon el zapato dentro de la nevera” o “Dame la nube de la mesa”.',
    // Escala de reparación: observación clínica del adulto.
    repairAskLabel: 'Pidió repetición',
    repairAskDesc: '“¿Qué?”, “¿otra vez?”, se acercó a escuchar',
    repairRephraseLabel: 'Reformuló',
    repairRephraseDesc: 'Corrigió o negoció la orden absurda con sus palabras',
    repairGestureLabel: 'Usó gestos',
    repairGestureDesc: 'Señaló, encogió los hombros, buscó tu mirada',
    repairWithdrawLabel: 'Se aisló',
    repairWithdrawDesc: 'Se retiró de la interacción o cambió de actividad',
    repairCryLabel: 'Llanto',
    repairCryDesc: 'Desborde emocional ante el quiebre',
    repairNoneLabel: 'No registró el quiebre',
    repairNoneDesc: 'Siguió como si la orden hubiera sido normal',
  },

  breaks: {
    routeKicker: '🏠 RUTA DE RUTINA · TPR 2.0',
    adultBanner: '👤 Panel del adulto · el niño NO toca la pantalla: escucha y actúa con objetos reales.',
    ready: '▶ Estamos listos',
    repeatOrder: '🔊 Repetir la orden',
    repeatOrderA11y: 'Repetir la orden en voz alta',
    structure: (focus: string): string => `Estructura: ${focus}`,
    notThisTime: '✖️ No esta vez',
    skip: 'Saltar esta vez',
    tprKicker: '🧩 CÁPSULA TPR · ESCUCHA Y MUÉVETE',
    tprSub: 'La app dice la orden en voz alta y el niño responde con el cuerpo (Total Physical Response).',
    tprRepeat: '🔊 Repetir orden',
    tprDoneLast: '✅ ¡Hecho! Seguimos →',
    tprDone: '✅ ¡Lo hizo!',
    routeDoneLast: '✅ Lo hizo · terminar',
    routeDone: '✅ Lo hizo',
    // Ancla Visual Lejana (20-20-20). El copy dice SUGERENCIA en todas sus
    // formas: nada aquí detiene la sesión y el pie lo deja por escrito.
    visualAnchorKicker: '👁️ DESCANSO VISUAL · REGLA 20-20-20',
    visualAnchorTitle: 'Descanso visual recomendado',
    visualAnchorBody: 'Lleváis 20 minutos de pantalla cerca. Lúa está lista para una pausa de 20 segundos: que mire algo lejano —una ventana, el fondo de la sala— mientras la gata duerme.',
    visualAnchorStart: (n: number): string => `▶ Empezar los ${n} segundos`,
    visualAnchorRunning: (n: number): string => `Mirando lejos · ${n} s`,
    visualAnchorFarAway: 'Que siga mirando lo más lejos que haya en la sala. Lúa duerme hasta que termine.',
    visualAnchorResume: 'Reanudar ahora',
    visualAnchorLater: 'Ahora no',
    visualAnchorHint: 'Lúa se duerme durante la pausa. La sesión no se detiene.',
    visualAnchorFoot: 'Sugerencia · la app no detiene la sesión, la pausa la decides tú.',
  },

  pro: {
    pinEnterBtn: "Entrar",
    pinDelete: "Borrar la última cifra",
    pinDigits: (n: number, max = 4): string => `${n} de ${max} cifras escritas`,
    unlockPill: 'Desbloquear Edición Profesional',
    unlockedPill: 'Modo profesional activo',
    unlockedNotify: 'Modo profesional desbloqueado.',
    modalTitle: 'Modo Profesional',
    pinError: 'PIN incorrecto. Inténtalo de nuevo.',
    setupTitle: 'Primer acceso profesional',
    setupSub: 'Aún no hay ningún profesional dado de alta. Crea tu usuario y elige un PIN personal de 4 dígitos (no existe PIN maestro).',
    setupBtn: 'Crear profesional y abrir',
    pinLockedWait: (sec: number): string => sec >= 60 ? `Bloqueado por intentos fallidos. Espera ${Math.ceil(sec / 60)} min.` : `Bloqueado por intentos fallidos. Espera ${sec} s.`,
    pinSubtitleDefault: 'Introduce el PIN personal de 4 dígitos del logopeda para editar la configuración profesional.',
    shareCancelled: 'Exportación cancelada · el log se conserva para reintentar.',
    shareFailed: 'No se pudo abrir el menú de compartir · el log se conserva.',
    exportKicker: '🔓 MODO PROFESIONAL · EXPORTACIÓN',
    exportTitle: 'Evidencia de usabilidad',
    exportSub: 'Escanea el QR para el resumen offline o comparte el log completo cuando haya conexión.',
    qrCaption: 'Resumen offline · escaneable con la cámara',
    shareLog: '📤 Compartir log completo (email · WhatsApp)',
    packaging: 'Empaquetando log…',
    shareTitle: 'Log de usabilidad · Valeria+ (piloto)',
    exportPurged: 'Log exportado y purgado del dispositivo.',
    statSessions: 'Sesiones',
    statTprAbandon: 'Abandono TPR',
    statMisclicks: 'Misclicks',
    statSusMean: 'Media SUS',
    statSusAnswers: 'Respuestas SUS',
    statFullBlocks: '4 bloques',
  },

  sus: {
    kicker: '💬 UNA PREGUNTA RÁPIDA',
    question: 'Fue fácil integrar este ejercicio en la rutina de mi hijo/a.',
    scaleA11y: (v: number, label: string): string => `${v} de 5: ${label}`,
    thanks: '¡Gracias por ayudarnos a mejorar Valeria+!',
    sub: 'Toca la carita que mejor lo describa. Es anónimo y solo tardas un segundo.',
    disagree: 'Nada de acuerdo',
    agree: 'Muy de acuerdo',
    neutral: 'Neutral',
    somewhat: 'Bastante',
    slightly: 'Poco',
  },

  results: {
    back: '‹ Volver a ejercicios',
    title: 'Resultados y Evolución',
    noPatient: 'Perfil sin ficha registrada',
    recordNumber: (nhc: string): string => `NHC ${nhc}`,

    gameTitle: 'Motivación y logros',
    currentStreak: 'racha actual',
    totalXp: 'XP total',
    bestStreak: 'mejor racha',
    level: (n: number, name: string): string => `Nivel ${n} · ${name}`,
    xpToNext: (n: number): string => `${n} XP para el siguiente nivel`,
    badgesLabel: (won: number, total: number): string => `INSIGNIAS · ${won}/${total}`,

    adherenceTitle: 'Adherencia semanal',
    adherenceLabel: 'Adherencia de la semana',
    adherenceValue: (done: number, goal: number): string => `${done} de ${goal} sesiones completadas`,

    evolutionTitle: 'Evolución por estrellas',
    pairsChartSub: 'Pares mínimos · % de ensayos con la sustitución detectada por el micrófono (bajar = mejorar)',
    sessionsCount: (n: number): string => `${n} ${n === 1 ? 'sesión' : 'sesiones'}`,
    arTargetMs: (ms: number): string => `objetivo ${ms} ms`,
    arMeasuredOn: (device: string, level: string, fps: number): string =>
      `Medido en ${device} · nivel ${level} · ${fps} fps sostenidos`,
    arVoidedTrials: (n: number): string =>
      ` · ${n} ensayo${n === 1 ? '' : 's'} anulado${n === 1 ? '' : 's'} por movimiento del teléfono`,
    evolutionSub: (n: number): string => `Promedio de estrellas · últimas ${n} sesiones`,
    trendUp: (d: number): string => `▲ +${d} ★`,
    trendDown: (d: number): string => `▼ ${d} ★`,
    trendStable: '= estable',

    // Recuento del micrófono.
    //
    // Decisión de Frank: esto es un APOYO DEL EJERCICIO y nada más. No es una
    // medida del lenguaje, no tiene finalidad sanitaria y no entra en ninguna
    // decisión clínica. Por eso el rótulo no dice «producción», ni «evolución»,
    // ni desde luego «LME» —la longitud media del enunciado se cuenta en
    // morfemas sobre habla espontánea, y esto son frases dictadas—: cualquiera
    // de esas palabras lo convertiría, a ojos de quien lo lea, en un indicador.
    // Dice lo que hace: contar palabras que el micrófono reconoció.
    speechTitle: 'Recuento del micrófono',
    speechSub: 'Cuántas palabras de la frase pedida reconoció el micrófono. Es un apoyo del ejercicio, no una medida.',
    speechWpu: 'palabras por frase',
    speechCoverage: 'de la frase pedida',
    speechUtterances: (n: number): string => (n === 1 ? 'frase practicada' : 'frases practicadas'),
    speechNote:
      'Esto NO es una medida clínica ni tiene finalidad sanitaria. Es un apoyo del ejercicio: sirve '
      + 'para que el niño vea por dónde va y para que tú veas qué palabra se cayó. No evalúa el '
      + 'lenguaje, no vale para un informe, y no debe usarse para tomar '
      + 'ninguna decisión sobre la práctica. Quien valora cómo habla el niño eres tú, con la '
      + 'escala EPT-3, igual que en el resto de la app.',

    phonemeTitle: 'Sustitución por fonema',
    pmFirstSession: 'primera sesión',
    pmImproving: (d: number): string => `▼ ${d} pp · mejora`,
    pmWorsening: (d: number): string => `▲ +${d} pp · reforzar`,

    arNoTiming: 'Se jugó sin cronometrar: hacen falta altavoces externos por cable para medir los tiempos. Los aciertos sí quedaron registrados.',
    arNoTrials: 'Todavía no hay ensayos con medida en este ejercicio.',
    arTrials: 'ensayos',
    arVoided: 'anulados',
    arMean: (unit: string): string => `media (${unit})`,
    arMax: (unit: string): string => `máximo (${unit})`,
    arShareLine: (name: string, n: number, medida: string): string => `• ${name}: ${n} ensayos · ${medida}`,
    arTrial1: 'ensayo 1',
    arLabel: (id: string): string => {
      switch (id) {
        case 'ar1': return 'Sostén del gesto';
        case 'ar2': return 'Latencia del giro';
        case 'ar3': return 'Fijación hasta elegir';
        case 'ar4': return 'Búsqueda espacial de Lúa';
        case 'ar5': return 'Latencia de lanzamiento';
        case 'ar6': return 'Sostén de praxia mímica';
        default: return 'Medida AR';
      }
    },
    arHint: (id: string): string => {
      switch (id) {
        case 'ar1': return 'Milisegundos que mantuvo el redondeo labial en cada ensayo. La línea de puntos es el objetivo que fijasteis vosotros.';
        case 'ar2': return 'Milisegundos entre el sonido y el giro de cabeza. Solo aparecen los ensayos que se pudieron cronometrar.';
        case 'ar3': return 'Milisegundos de mirada sostenida hasta confirmar el dibujo.';
        case 'ar4': return 'Milisegundos hasta localizar a Lúa con la retícula foveal y alinear la postura cefálica.';
        case 'ar5': return 'Milisegundos desde que Lúa pide el pez hasta que el peque termina el gesto de lanzarlo.';
        case 'ar6': return 'Milisegundos que sostuvo la expresión o praxia facial guiada con simetría bilateral.';
        default: return 'Milisegundos medidos durante el ejercicio de realidad aumentada.';
      }
    },
    arTitle: (id: string): string => {
      switch (id) {
        case 'ar1': return 'AR-1 · Cinemática orofacial';
        case 'ar2': return 'AR-2 · Localización del sonido';
        case 'ar3': return 'AR-3 · Selección por fijación';
        case 'ar4': return 'AR-4 · Búsqueda espacial de Lúa';
        case 'ar5': return 'AR-5 · Alimentar a Lúa';
        case 'ar6': return 'AR-6 · Espejo mímico con Buddy Lúa';
        default: return `AR · ${id.toUpperCase()}`;
      }
    },
    arTrialN: (n: number): string => `ensayo ${n}`,

    historyLabel: 'HISTORIAL DE SESIONES',
    historyCount: (n: number): string => `${n} registradas`,
    average: (v: string): string => `Promedio: ${v} / 3`,
    understands: '👆 COMPRENDE',
    produces: '🗣 PRODUCE',
    responsesKicker: '📝 RESPUESTAS REGISTRADAS',

    newSession: 'Iniciar nueva sesión →',
    backGhost: '↩ Volver a ejercicios',
    sharePdf: '📄 Compartir PDF',
    footNote: 'Historial almacenado únicamente en este dispositivo (local-first).',
    shareTitle: 'Resultados Valeria+',
    // Historial de EJEMPLO que se muestra antes de que existan sesiones reales.
    demoHistory: (): Array<{ date: string; name: string; note: string }> => [
      { date: '10 jun', name: 'Asociación vocal inicial', note: 'Le costó arrancar, pero acabó asociando las vocales con apoyo.' },
      { date: '12 jun', name: 'Detección del intruso', note: 'Buena sesión, encontró el intruso tras la pregunta guía.' },
      { date: '15 jun', name: 'Reconocimiento de emociones', note: 'Muy concentrado hoy, nombró casi todas las emociones.' },
      { date: '17 jun', name: 'Estructura S-V-O', note: 'Construyó frases completas con los dados, gran avance.' },
      { date: '19 jun', name: 'Sesión de ejercicios', note: 'Excelente. Respondió las consignas casi sin ayuda.' },
    ],
    // Informe que el clínico comparte. Lo lee una persona, así que sigue al
    // idioma de la interfaz.
    shareHeader: 'VALERIA+ · Resultados y Evolución',
    shareAdherence: (pct: number, done: number, goal: number): string => `Adherencia semanal: ${pct}% (${done}/${goal})`,
    shareTrend: (trend: string): string => `Tendencia: ${trend}`,
    shareHistory: 'Historial de sesiones:',
    sharePm: 'Pares mínimos · sustitución por fonema:',
    shareAr: 'Realidad aumentada · magnitudes medidas:',
    shareFoot: 'Informe local-first generado en el dispositivo.',
    shareSessionLine: (date: string, name: string, avg: string, stars: string, split: string, resp: string): string =>
      `• ${date} · ${name} — ${avg}/3 ${stars}${split}${resp}`,
    shareSplit: (comp: string, prod: string): string => ` [comprende ${comp}/3 · produce ${prod}/3]`,
    shareResponse: (code: string, text: string): string => `\n    · ${code} respondió: “${text}”`,
    sharePmLine: (phoneme: string, pct: number, n: number): string =>
      `• ${phoneme}: ${pct}% de sustitución en la última sesión (${n} ${n === 1 ? 'sesión' : 'sesiones'})`,
    shareArMeasure: (label: string, mean: number, unit: string, max: number, n: number): string =>
      `${label.toLowerCase()} media ${mean} ${unit} (máx. ${max} ${unit}, n=${n})`,
    shareArNoTiming: 'sin medida cronometrada',
    shareArVoided: (n: number): string => ` · ${n} anulados por movimiento del teléfono`,
    shareDevice: (mk: string, model: string, level: string, fps: string): string =>
      `\n  Medido en ${mk} ${model} · nivel de aptitud ${level} · ${fps} fps sostenidos`,
    shareThresholds: (hold: number, turn: number, win: number, dwell: number): string =>
      `\n  Umbrales fijados por el adulto: sostén ${hold} ms · giro ${turn}° · ventana ${win} ms · fijación ${dwell} ms`,
    emptyTitle: 'Aún no hay sesiones registradas',
    emptySub: 'Completa tu primera actividad y verás aquí la evolución y el historial de este perfil.',
    emptyHistoryLine: 'Sin sesiones registradas todavía.',
    extraModulesTitle: 'Otras áreas practicadas',
    sensorySummary: (sessions: number, xp: number): string =>
      `Integración sensorial: ${sessions} ${sessions === 1 ? 'sesión' : 'sesiones'} (${xp} XP)`,
    writingSummary: (sessions: number): string =>
      `Pizarra Mágica: ${sessions} ${sessions === 1 ? 'práctica' : 'prácticas'}`,
    lingSummary: (ident: number, detect: number, date: string): string =>
      `Test de Ling (${date}): ${ident} identificados · ${detect} detectados`,
  },

  // Notificaciones locales. Las escribe la app y las lee el ADULTO en la
  // pantalla de bloqueo, así que siguen al idioma de interfaz. Los mensajes se
  // programan por adelantado: al cambiar de idioma hay que REPROGRAMAR, o los
  // avisos ya en cola seguirían llegando en el idioma anterior (lo hace
  // AppNavigator al suscribirse al cambio).
  notifications: {
    channelName: 'Recordatorios de sesión',
    planProgress: (done: number, planned: number, area: string) => `Esta semana: ${done} de ${planned} sesiones de ${area}`,
    messages: (): Array<{ title: string; body: string }> => [
      { title: '🧸 ¡La osita Valeria te espera!', body: '5 minutitos de juego valen oro. ¿Hacemos una sesión rápida?' },
      { title: '🔥 ¡No pierdas tu racha!', body: 'Una sesión al día mantiene viva la llama. ¡Vamos a jugar!' },
      { title: '👂 Momento de escuchar', body: '¿Probamos el juego de los sonidos? Solo toma unos minutos.' },
      { title: '⭐ Hora de ganar estrellas', body: 'Cada ejercicio suma XP. ¡A por las 3 estrellas!' },
      { title: '🐸 ¡A saltar y aprender!', body: 'Los juegos con movimiento son los favoritos. ¿Jugamos?' },
      { title: '🎯 Pequeño reto, gran avance', body: 'Un ejercicio ahora = un gran paso en su lenguaje.' },
      { title: '🎉 ¡Valeria tiene un juego nuevo!', body: 'Entra y descubre la pausa activa de hoy.' },
      { title: '💪 Constancia = progreso', body: 'Las familias que practican a diario ven el doble de avance.' },
      { title: '🌈 Un ratito juntos', body: 'Jugar, mover el cuerpo y aprender: todo en una sesión Valeria.' },
      { title: '🏆 Tu logro te espera', body: 'Estás cerca de desbloquear una insignia nueva. ¡Entra a por ella!' },
      { title: '🎵 ¿Oyes eso?', body: 'Es la hora del Test de Ling y los juegos de audición.' },
      { title: '🧩 Última llamada del día', body: 'Todavía estás a tiempo de sumar la sesión de hoy. ¡Ánimo!' },
    ],
    parentTips: (): Array<{ title: string; body: string }> => [
      {
        title: '👀 Consejo 1 · Tus ojos y tu boca son su mapa',
        body: 'Para aprender a articular, tu hijo necesita ver cómo se fabrican las palabras. Agáchate a su nivel, mírale a los ojos y deja que vea tu boca: su cerebro es un espejo que copia tus movimientos. Si le hablas desde otra habitación, de espaldas o mirando el celular, le quitas el mapa visual que necesita para mover los labios y la lengua.',
      },
      {
        title: '📵 Consejo 2 · La trampa de las pantallas educativas',
        body: 'Celulares, tabletas y televisores no enseñan a hablar, aunque el programa repita números o colores. El lenguaje vivo requiere turnos: hablar, escuchar y responder. Una pantalla no hace pausas para escuchar a tu hijo, no le sonríe cuando lo intenta ni le corrige con cariño. Las horas de práctica real solo se las puedes dar tú.',
      },
      {
        title: '🤫 Consejo 3 · La regla del silencio',
        body: 'Los adultos hablamos rápido y llenamos todos los silencios. Cuando le ofrezcas algo (por ejemplo, leche) y le preguntes "¿qué quieres?", haz una pausa y cuenta mentalmente hasta cinco. Dale tiempo a su cerebro para procesar y organizar los músculos. Ese silencio estratégico es el que lo empuja a usar un sonido, un gesto o una palabra.',
      },
      {
        title: '🛁 Consejo 4 · La rutina es tu mejor aliada',
        body: 'No necesitas una hora de ejercicios ni materiales costosos. El mejor momento para el lenguaje es lo que ya haces cada día: mientras lo bañas, nombra el jabón, el agua y las partes del cuerpo; mientras recogen la ropa, nombra los colores. Repetir palabras sencillas en situaciones reales de la casa graba el vocabulario de forma definitiva.',
      },
      {
        title: '🐶 Consejo 5 · Expande lo que dice, sin regañar',
        body: 'Si señala un perro y dice "guau guau", no le digas "así no se dice": devuélvele la frase mejorada, "¡sí, es un perro grande!". Si dice "agua", respóndele "quieres tomar agua". Al expandir sus palabras sin criticarlo le das el modelo correcto y le confirmas que su intento de comunicarse fue exitoso y valorado.',
      },
    ],
  },

  // Componentes de voz compartidos (ValeriaVoiceUI): botón de escucha, mapa del
  // turno, juego de micrófono, registro de respuesta, tarjeta «Voz de la app» y
  // bloque de privacidad del micrófono. Se migran juntos porque los cinco viven
  // en el mismo fichero y aparecen dentro de pantallas ya traducidas: sin esto,
  // elegir English dejaba media pantalla en castellano (EN-1.3).
  voice: {
    listen: 'Escuchar',
    listenA11y: (text: string): string => `Escuchar: ${text}`,

    phaseListen: 'Escucha',
    phaseRepeat: 'Repite',
    phaseVerdict: 'Veredicto',
    phaseMission: 'Misión',
    currentPhase: (label: string): string => `Fase actual: ${label}`,

    micKicker: 'JUEGO DE VOZ · ¡AHORA EL NIÑO!',
    micPrompt: (target: string): string => `Pulsa el micro y que diga: “${target}”`,
    micHearModel: 'Oír modelo',
    micStartA11y: 'Empezar a escuchar',
    micStopA11y: 'Dejar de escuchar',
    micListening: 'Escuchando…',
    micTapToSpeak: 'Toca para hablar',
    micHeard: 'La app escuchó:',
    micUnavailable:
      'El juego de micrófono se activa en la app instalada (APK). Mientras tanto, '
      + 'el niño puede repetir la palabra y tú valoras abajo.',
    // Veredicto VISUAL del intento (para el adulto). Lo HABLADO va por
    // micVerdictSayFor, en los bancos por variedad: son cosas distintas.
    micVerdicts: [
      { icon: '👂', title: 'Otra vez juntos', sub: 'Escuchad la palabra despacio y repetid a la vez.' },
      { icon: '💪', title: '¡Casi casi!', sub: 'Se parece mucho. Repetid el modelo y probad otra vez.' },
      { icon: '🎉', title: '¡Lo dijo genial!', sub: 'La app entendió la palabra objetivo.' },
    ],

    // Debajo del veredicto. Dice CUÁNTO de la frase salió, que es lo que las
    // tres estrellas no pueden decir: «casi» le toca igual a quien dijo una
    // palabra de cinco que a quien dijo cuatro.
    micCoverage: (hits: number, total: number): string =>
      `${hits} de ${total} palabras de la frase`,

    sentenceCardsKicker: 'LÁMINAS DE LA FRASE',
    // Corto a propósito: convive en la misma línea con el rótulo, y «conseguidas»
    // lo dice ya el check verde de cada lámina.
    sentenceCardsProgress: (hits: number, total: number): string => `${hits} de ${total} palabras`,
    sentenceWordMatched: (word: string): string => `Palabra conseguida: ${word}`,
    sentenceWordPending: (word: string): string => `Palabra pendiente: ${word}`,

    captureKicker: '📝 REGISTRA SU RESPUESTA',
    capturePrompt: 'Graba con el micro o escribe lo que dijo el niño.',
    capturePlaceholder: 'Escribe aquí lo que dijo…',
    captureWriteA11y: 'Escribir la respuesta del niño',
    captureRecordA11y: 'Grabar la respuesta con el micrófono',
    captureStopA11y: 'Dejar de grabar',
    captureListening: 'Escuchando… habla ahora',
    captureOk: '✓ Respuesta registrada: se guardará con la sesión en Resultados.',

    cardTitle: 'Voz de la app',
    varietyLabel: 'Variedad de la voz',
    // Nombres de las variedades. En castellano se usan los endónimos de siempre;
    // en inglés, los nombres que un cuidador estadounidense reconoce.
    localeEs: 'Castellano',
    localeGl: 'Galego',
    localeEsDO: 'Dominicano',
    localeEu: 'Euskara',
    localeEnUS: 'English (US)',
    localeCa: 'Català',
    varietyA11y: (label: string, beta: boolean): string =>
      `Voz en ${label}${beta ? ', en pruebas' : ''}`,

    chipChecking: 'Comprobando…',
    chipNatural: '✓ Voz natural',
    chipStandard: 'Voz estándar',
    chipPoor: 'Voz mejorable',
    chipCeltia: '✓ Voz Celtia',
    chipHitz: '✓ HiTZ ahotsa',
    chipPiperEn: '✓ Piper en_US',
    chipMatxaCa: '✓ Veu Matxa (AINA)',

    detailSearching: 'Buscando la mejor voz en español instalada en este dispositivo…',
    detailNoVoice:
      'No hay ninguna voz en español instalada: la app no podrá leer las consignas hasta descargarla.',
    detailDo: (name: string): string =>
      `En dominicano la app usa la voz latina del dispositivo${name ? ` («${name}»)` : ''} y el micrófono `
      + 'en es-DO. Si suena peninsular o robótica, instala una voz de Español (Latinoamérica).',
    detailGood: (name: string): string =>
      `La app usará la mejor voz del dispositivo${name ? ` («${name}»)` : ''}. Suena natural, no robótica.`,
    detailAndroidPoor:
      'Este dispositivo solo ofrece una voz sencilla y puede sonar robótica. Instala las voces de '
      + 'Google (gratis y sin conexión) para que la app suene natural.',
    detailIosPoor:
      'Puedes mejorar la voz en Ajustes → Accesibilidad → Contenido leído → Voces → Español, '
      + 'descargando la voz mejorada.',
    // Inglés. Este texto decía que los ejercicios seguían en revisión clínica y
    // que la sesión se quedaba en castellano. Dejó de ser cierto cuando se
    // firmó la guía dialectal (EN-0.5) y EN_THERAPY_CONTENT_READY pasó a true:
    // el banco existe y la variedad se comporta como cualquier otra. El aviso
    // sobrevivió al cambio y estuvo contradiciendo al propio código.
    // Lo que sí hay que seguir diciendo aquí es el respeto dialectal, igual que
    // en `detailDo`: es lo que el adulto necesita saber antes de la primera
    // sesión, no el estado del proyecto.
    detailEn:
      'La voz neuronal en inglés (Piper en_US) viaja dentro de la app y funciona sin conexión: toca '
      + '«Probar la voz» para oírla. Los ejercicios tienen banco propio y guía dialectal firmada: no '
      + 'se marcan como error los rasgos del inglés afroamericano ni los del hablante bilingüe. Al '
      + 'elegir esta variedad cambian la locución, el micrófono y el idioma de la interfaz.',

    testVoice: '▶ Probar la voz',
    testVoiceA11y: 'Probar cómo suena la voz',
    installGoogle: '⬇️ Instalar voces de Google',
    installGoogleA11y: 'Instalar las voces de Google',
    recheck: '🔄 Volver a comprobar',
    recheckA11y: 'Volver a comprobar la voz',
    installHint:
      'Tras instalar: Ajustes → Sistema → Salida de texto a voz → elige «Motor de voz de Google» y '
      + 'descarga la voz de Español (España). Después vuelve aquí y toca «Volver a comprobar».',
    voiceStatsSummary: (appPct: number, phonePct: number): string =>
      `Esta semana: ${appPct} % voz Valeria+, ${phonePct} % voz del teléfono`,
    voiceStatsEmpty: 'Esta semana: aún sin locuciones registradas',

    privCapture:
      '⏺ CAPTURA DE CORPUS ACTIVA. Esta build guarda en el dispositivo el audio del turno de habla. '
      + 'No es una build de producción: no debe usarse en una sesión normal ni quedarse en el aparato '
      + 'de una familia.',
    privKicker: 'MICRÓFONO DEL EJERCICIO',
    privChecking: 'Comprobando dónde se procesa la voz del niño en esta variedad…',
    privLocal: (label: string): string =>
      `En ${label} el reconocimiento se hace dentro del teléfono: el audio del turno de habla no sale `
      + 'del dispositivo.',
    privLocalFailed: (label: string): string =>
      `El paquete de ${label} figura instalado, pero al escuchar de verdad el reconocedor del teléfono `
      + 'no arrancó. Para no dejar el ejercicio roto, la app ha vuelto al servicio de reconocimiento '
      + 'del sistema, que puede enviar el audio a sus servidores. Toca «Volver a comprobar» para '
      + 'intentarlo otra vez en local.',
    privNotCapable: (label: string): string =>
      `Este dispositivo no sabe reconocer voz sin conexión, así que en ${label} el audio del turno de `
      + 'habla lo procesa el servicio de reconocimiento del sistema, que puede enviarlo a sus servidores.',
    privNoService: (label: string): string =>
      `Este dispositivo no expone ningún servicio de reconocimiento de voz, así que en ${label} el juego `
      + 'de micrófono no puede funcionar. Comprueba en Ajustes que el reconocimiento de voz del sistema '
      + 'esté instalado y activado.',
    privCanDownload: (label: string): string =>
      `Este móvil puede reconocer sin conexión, pero le falta el paquete de ${label}. Mientras tanto, el `
      + 'audio del turno de habla lo procesa el servicio del sistema, que puede enviarlo a sus servidores.',
    privNoDownload: (label: string): string =>
      `Falta el paquete de ${label} y esta versión de Android no permite descargarlo desde la app. Puedes `
      + 'instalarlo en Ajustes → Sistema → Idiomas → Entrada por voz; hasta entonces el audio lo procesa '
      + 'el servicio del sistema.',
    privOffer: (label: string): string =>
      `Si descargas el paquete de ${label}, la voz del niño deja de salir del teléfono. Ocupa espacio y se `
      + 'descarga una sola vez; los ejercicios funcionan igual si prefieres no hacerlo.',
    privDownload: '⬇️ Descargar el paquete',
    privDownloadA11y: (label: string): string =>
      `Descargar el paquete de reconocimiento de voz en ${label}`,
    privNotNow: 'Ahora no',
    privNotNowA11y: 'No descargar el paquete de voz',
    privRecheckA11y: 'Volver a comprobar dónde se reconoce la voz',
    privNoteOk: '✓ Paquete descargado. A partir de ahora la voz se reconoce dentro del teléfono.',
    privNoteDialog:
      'Se abrió la pantalla de descarga del sistema. Cuando termine, toca «Volver a comprobar».',
    privNoteCancelled: 'Descarga cancelada. Se sigue usando el reconocimiento del sistema.',
    privNoteFailed:
      'No se pudo pedir la descarga en este dispositivo. Puedes hacerlo desde Ajustes → Sistema → '
      + 'Idiomas → Entrada por voz.',
    privNoteDeclined: 'Sin problema: los ejercicios funcionan igual con el reconocimiento del sistema.',
    privLastListen: (local: boolean): string =>
      `Última escucha de esta sesión: ${local ? 'en el teléfono' : 'servicio del sistema'}.`,
    privRecognizer: (name: string): string => `Reconocedor del sistema: ${name}.`,
  },

  // Slider de ruido babble del panel del adulto. Vivía suelto en el componente:
  // no es una pantalla, así que se quedó fuera de los cinco tramos de EN-2.3.
  noise: {
    kicker: 'RUIDO DE FONDO (BABBLE)',
    off: 'apagado',
    levelTag: (n: number): string => `nivel ${n}`,
    hint: 'Solo lo controlas tú: sube el murmullo de cafetería poco a poco si tu logopeda te lo ha indicado. La app nunca lo cambia sola.',
    sliderA11y: 'Nivel de ruido de fondo',
    silence: 'Silencio',
    cafe: 'Cafetería',
  },

  settings: {
    uiLangTitle: 'Idioma de la aplicación',
    // Antes decía que esto NO cambiaba los ejercicios. Ya no es verdad y era
    // media app en cada idioma: elegir idioma cambia la app entera.
    uiLangHint:
      'Cambia la app entera: los menús que lees tú y también lo que suena en '
      + 'los ejercicios. Si quieres la interfaz en un idioma y los ejercicios en '
      + 'otro, cámbiala después en «Voz de la app».',
    uiLangAuto: 'Automático',
    uiLangAutoHint: 'Sigue al idioma de los ejercicios.',
    uiLangEs: 'Español',
    uiLangEn: 'English',
    uiLangCa: 'Català',
    uiLangGl: 'Galego',
    calmModeTitle: 'Modo Calma',
    calmModeSub: 'Sin confeti, vibraciones fuertes ni estímulos distractores.',
    calmModeOnMsg: 'Modo Calma activado.',
    calmModeOffMsg: 'Modo Calma desactivado.',
    motorAccessTitle: 'Acceso Motor',
    motorAccessSub: 'Antirrebote al tocar y desbloqueo con un solo dedo.',
    motorAccessOnMsg: 'Acceso Motor activado.',
    motorAccessOffMsg: 'Acceso Motor desactivado.',
  },

  caa: {
    openBtn: 'CAA',
    openA11y: 'Abrir tablero rápido de comunicación',
    title: 'Comunicación rápida',
    sub: 'Toca un pictograma para decirlo en voz alta.',
    tileA11y: (word: string): string => `Decir ${word}`,
    words: {
      yo: 'Yo',
      ayuda: 'Ayuda',
      mas: 'Más',
      parar: 'Parar',
      repetir: 'Repetir',
      bien: 'Bien',
      cansado: 'Cansado',
      descanso: 'Descanso',
    },
  },


  // Bloque de Realidad Aumentada. La cámara MIRA, no graba: el copy de
  // consentimiento es parte del muro MDR, no adorno — se traduce entero o no se
  // traduce (una mezcla de idiomas aquí es un consentimiento inválido).
  ar: {
    warmupSkip: 'Saltar calentamiento',
    warmupSkipA11y: 'Saltar el calentamiento y empezar sin medir el teléfono',
    warmupTimeout: 'El calentamiento no respondió en 60 segundos. Puedes repetirlo o saltarlo.',
    provisionalNote: 'Nivel provisional: el calentamiento se saltó y este teléfono no está medido. No cuenta como medida del aparato.',
    catSub: 'Juega con los sets de Construye con Lúa, con Lúa o sin ella.',
    catLuaSolo: 'SOLO LÚA',
    catSets: 'CADA SET POR SU CUENTA',
    catSetsLua: 'CADA SET CON LÚA',
    catCamera: 'Con la cámara',
    catTap: 'Confirma el adulto',
    catCameraOff: 'Esta tableta no tiene la cámara de RA: esta actividad no se abre aquí.',
    catModeSolo: 'Solo el set: Lúa no hace falta.',
    catModeLua: 'Set con Lúa: Lúa reacciona a lo que pasa en la mesa.',
    catRowA11y: (title: string): string => `Abrir ${title}. Lo abre la persona adulta.`,
    sceneKicker: 'EN LA MESA · REALIDAD AUMENTADA',
    sceneSub: 'Cámara trasera: toca la mesa y aparecen las piezas del set a tamaño real, paso a paso como en el manual. Después se juega sobre la maqueta y cada paso lo confirmas tú.',
    sceneOpen: 'Ver en la mesa (RA)',
    sceneOpenA11y: (title: string): string => `Abrir ${title} en la mesa con la cámara trasera`,
    scenePlace: 'Toca la mesa donde está el set',
    sceneSearch: 'Mueve la tableta despacio para que encuentre la mesa',
    sceneClose: 'Terminar',
    sceneReplace: 'Recolocar',
    sceneLua: 'Lúa: ',
    sceneUnavailable: 'Esta tableta no puede abrir la escena (necesita ARCore con cámara trasera). Sigue con los botones de esta pantalla.',
    sceneDenied: 'Sin permiso de cámara no se abre la escena. Sigue con los botones de esta pantalla.',
    sceneDone: (n: number): string => `${n} pasos confirmados en la mesa.`,
    scenePlay: 'Jugar',
    sceneHide: 'Ocultar modelo',
    sceneShow: 'Ver modelo',
    sceneStep: (n: number): string => `Paso ${n}`,
    sceneStepHint: (n: number, total: number, pieces: string): string => (pieces ? `Paso ${n} de ${total}: coloca ${pieces} donde flota en color. Lo gris ya está puesto.` : `Paso ${n} de ${total}: comprueba el montaje con el modelo.`),
    sceneLuaHint: 'Pon a Lúa donde aparece su figura, mirando hacia la tableta, y pulsa Jugar.',
    sceneStage: 'Por ahora los pasos los confirma el adulto: la cámara aún no reconoce las piezas.',
    title: 'Realidad Aumentada',
    subPreparing: 'Preparando la sesión',
    subUnsupported: 'No disponible en este dispositivo',
    subConsent: 'Antes de encender la cámara',
    subWarmup: 'Calentamiento con Lúa',
    subNotApt: 'Este teléfono no da para estos juegos',
    subLevel: (label: string): string => `Nivel de este teléfono: ${label}`,
    sessionDone: 'Sesión terminada',
    oneMoment: 'Un momento…',

    busyMeasuring: 'Midiendo este teléfono… (unos 90 segundos)',
    busyCalibrating: 'Vamos a jugar a seguir a Lúa por las esquinas (15 segundos)…',
    busyOpeningCamera: 'Abriendo la cámara…',

    noticeAptitudeFailed: 'No se pudo completar la prueba en este teléfono. Puedes intentarlo de nuevo.',
    noticeCameraBusy: 'Otra aplicación está usando la cámara. Ciérrala y vuelve a intentarlo.',
    noticeArServicesOutdated: 'Actualiza «Servicios de Google para RA» desde Play Store y vuelve a intentarlo.',
    noticeArServicesMissing: 'Este bloque necesita «Servicios de Google para RA». Acepta la instalación cuando te la ofrezca.',
    noticeArServicesInstalling: '«Servicios de Google para RA» todavía se está instalando. Espera unos segundos y vuelve a intentarlo.',
    noticeCameraDenied: 'Sin permiso de cámara no se puede hacer el calentamiento. Puedes concederlo y volver a intentarlo.',
    noticeCalibrationFailed: 'La calibración no se completó. Coloca el teléfono apoyado, en horizontal, a un palmo y medio de la cara y prueba otra vez.',
    noticeLaunchFailed: 'El ejercicio no llegó a abrirse. Comprueba que la app tiene permiso de cámara.',
    noticeDenied: 'Sin permiso de cámara no hay ejercicios de Realidad Aumentada. El resto de la app funciona igual.',
    noticeTimeout: 'El ejercicio se cerró porque la cámara dejó de ver la cara del peque. Apoya el teléfono en horizontal, a un palmo y medio de su cara y a la altura de sus ojos, y prueba otra vez.',

    // No se pudo medir NADA. Es distinto de «este teléfono no da»: casi siempre
    // es la cámara ocupada o el rastreo que no arrancó, y la acción del adulto
    // es otra.
    noticeNoMeasurement: 'El calentamiento terminó sin poder medir nada. Cierra las demás aplicaciones que usen la cámara, comprueba que hay luz suficiente y vuelve a intentarlo. En «Ver las señales en vivo» puedes comprobar si la cámara está entregando imagen.',
    noticeReviewUnavailable: 'El Modo Revisión no está disponible en esta versión de la app.',

    busyReview: 'Preparando el Modo Revisión…',
    reviewBanner: 'MODO REVISIÓN · Este teléfono NO está caracterizado. Lo que hagas aquí no se registra, no cuenta para el niño y no entra en el estudio.',
    reviewEnter: 'Modo Revisión (PIN profesional)',
    reviewEnterA11y: 'Entrar en Modo Revisión con el PIN profesional',
    reviewPinSubtitle: 'El Modo Revisión abre los ejercicios sin el calentamiento. No mide nada: es para revisar las pantallas, no para usar con un peque.',

    unsupportedTitle: 'Aquí no se puede jugar todavía',
    unsupportedBody: 'Estos ejercicios necesitan la cámara frontal y una versión de la app instalada en el teléfono (no funcionan en la vista previa de Expo Go). Los otros seis bloques de ejercicios funcionan exactamente igual de bien.',

    consentTitle: 'Qué hace la cámara en estos juegos',
    consentLead1: 'En este bloque la cámara frontal no graba: ',
    consentLeadStrong: 'mira',
    consentLead2: '. Sirve para saber si tu peque redondea los labios, gira la cabeza hacia un sonido o mira un dibujo, y para que el coche, el perro o la manzana reaccionen a ese gesto.',
    consentNoRecordStrong: 'No se graba ni se guarda ninguna imagen.',
    consentNoRecord: ' Cada fotograma se analiza y se descarta al instante.',
    consentNoUploadStrong: 'Ningún vídeo sale del teléfono.',
    consentNoUpload: ' Todo el análisis ocurre aquí dentro, sin internet.',
    consentNoFaceIdStrong: 'No se reconoce la cara de nadie.',
    consentNoFaceId: ' Solo se miden gestos: grados, milisegundos y proporciones.',
    consentMicOffPre: 'En dos de los tres ejercicios el ',
    consentMicOffStrong: 'micrófono está apagado',
    consentMicOffPost: ': se premia el esfuerzo motor antes de pedir que hable.',
    consentRevoke: 'Puedes salir en cualquier momento y retirar este permiso desde los ajustes de Android.',
    consentAccept: 'Lo entiendo y acepto',
    consentAcceptA11y: 'Aceptar el uso de la cámara y continuar',
    consentDecline: 'Ahora no',

    warmupTitle: 'Un juego de calentamiento de minuto y medio',
    warmupBody1a: 'Cada teléfono es distinto y estos ejercicios exigen bastante. Antes de empezar, la app hace una prueba corta —mirar a Lúa, seguirla a las esquinas, escuchar dos sonidos— para saber qué puede ofrecer ',
    warmupBody1Strong: 'en este teléfono concreto',
    warmupBody1b: '. Se hace una sola vez.',
    warmupBody2a: 'Apoya el teléfono en un libro o una caja, en ',
    warmupBody2Strong: 'horizontal',
    warmupBody2b: ', a un palmo y medio de la cara del peque (unos 30-35 cm), y déjalo quieto.',
    warmupStart: 'Empezar el calentamiento',
    warmupStartA11y: 'Empezar el calentamiento',
    warmupRedo: 'Repetir el calentamiento',
    warmupRedoA11y: 'Repetir el calentamiento de este teléfono',

    notAptTitle: 'Mejor no forzarlo',
    notAptBody: 'No es un fallo tuyo ni del peque: la cámara y los dibujos en 3D a la vez piden más de lo que este aparato puede sostener, y un ejercicio a tirones no mide nada.',
    notAptNoFrontCamera: 'Este teléfono no ofrece su cámara frontal a la Realidad Aumentada. No es cuestión de actualizar nada: los ejercicios de este bloque necesitan ver la cara del peque y aquí no pueden.',
    notAptDeviceUnsupported: 'Este teléfono no está entre los que admiten Realidad Aumentada. No es cuestión de actualizar nada: el resto de bloques de Valeria+ funcionan con normalidad.',
    notAptBack: 'Volver a los bloques',

    levelLabel: (level: string): string => ({
      A: 'Instrumento', B: 'Clínico', C: 'Reducido', D: 'No apto',
    }[level] ?? level),
    levelNote: (level: string): string => ({
      A: 'Este teléfono mide con precisión suficiente: los tres ejercicios están disponibles y la sesión puede entrar en el estudio.',
      B: 'Los ejercicios funcionan bien, pero el reloj de la cámara o la salida de audio no permiten cronometrar el giro: la localización del sonido se juega sin registrar tiempos.',
      C: 'El puntero de este teléfono es demasiado inestable para tres dianas: la selección por mirada va con dos, que es una elección forzada perfectamente válida.',
      D: 'Este teléfono no sostiene la cámara y la escena 3D a la vez. El bloque de Realidad Aumentada no aparece; los otros seis funcionan igual de bien.',
    }[level] ?? ''),
    levelHeading: (maker: string, model: string, level: string, label: string): string =>
      `${maker} ${model} · nivel ${level} (${label})`,

    shareProfile: 'Compartir ficha del teléfono',
    shareProfileA11y: 'Compartir la ficha técnica de este teléfono',
    shareTitle: 'Valeria+ · ficha de aptitud del teléfono',
    shareHeader: 'VALERIA+ · Censo de dispositivos (bloque de Realidad Aumentada)',
    shareMaker: 'Fabricante', shareModel: 'Modelo', shareOs: 'Sistema',
    shareLevel: 'NIVEL DE APTITUD',
    shareFps: 'fps sostenidos (p5)', shareThermal: 'Caída térmica',
    shareTimestamps: 'Marcas de tiempo de cámara', shareJitter: 'Jitter de audio',
    shareJitterNone: 'sin medir (sin montaje)',
    sharePointer: 'RMS del puntero', shareImu: 'IMU disponible',
    shareYes: 'sí', shareNo: 'no',
    shareScreen: 'Pantalla', shareSeparation: 'Separación alcanzable con 3 dianas',
    shareFooter: (date: string): string =>
      `Medido el ${date}. Sin datos del niño: es la ficha del aparato.`,

    exercisesKicker: 'EJERCICIOS DISPONIBLES',
    practiceA11y: (name: string): string => `Practicar ${name}`,
    unavailableA11y: (name: string): string => `${name}: no disponible en este teléfono`,
    flagGameOnly: 'Se juega, pero sin cronometrar el giro: hace falta un montaje de altavoces.',
    flagTwoTargets: 'Con dos dibujos en pantalla: en este teléfono tres quedarían demasiado juntos.',
    flagUnavailable: 'No disponible en este teléfono.',

    liveSignals: 'Ver las señales en vivo',
    liveSignalsA11y: 'Ver las señales en vivo, herramienta para la logopeda',
    liveSignalsSub: 'Para la logopeda: distancia, grados de giro, apertura de labios y fotogramas por segundo, en crudo. Sin refuerzo y sin registrar nada.',

    setupTitle: 'Cómo colocar el teléfono',
    setupBody: 'Apoyado en un libro, una caja o contra la pared, en horizontal, a un palmo y medio de la cara. La pantalla avisa en verde cuando la posición vale. Si el teléfono se mueve durante un ensayo, ese ensayo se anula: es preferible perderlo a apuntarlo mal.',

    measuredTitle: 'Lo que se ha medido',
    mdrNote: 'Estos son datos en bruto, no una valoración. La app mide y anota; quien interpreta si esto es mucho o poco para vuestro peque es vuestra logopeda.',
    backToExercises: 'Volver a los ejercicios',
    streakLine: (days: number, level: number, levelName: string): string =>
      `${days} ${days === 1 ? 'día' : 'días'} de racha · Nivel ${level} · ${levelName}`,

    rowTrials: 'Ensayos jugados',
    rowVoided: 'Ensayos anulados (el teléfono se movió)',
    rowHoldMax: 'Sostén más largo',
    rowHoldMean: 'Sostén medio',
    rowHoldTarget: 'Objetivo fijado por vosotros',
    rowCatchTrials: 'Ensayos sin sonido (control)',
    rowTimedTurns: 'Giros medidos con reloj',
    rowTimedTurnsNone: 'ninguno: se jugó sin cronómetro',
    rowLatencyMedian: 'Latencia mediana del giro',
    rowTargets: 'Dianas en pantalla',
    rowDwellMean: 'Fijación media hasta elegir',
    rowAcquisitionMean: 'Tiempo medio de búsqueda espacial',
    rowJitterRms: 'Estabilidad angular (Jitter RMS)',
    rowThrowVelocityMean: 'Velocidad media de lanzamiento',
    rowThrowLatency: 'Latencia media de lanzamiento',
    rowAimDeviation: 'Desviación media de puntería',
    rowMimicHoldMean: 'Sostén medio de praxia',
    rowSymmetryMean: 'Simetría bilateral media',
  },
  academy: {
    back: '‹ Volver',
    backA11y: 'Volver al hub de Academy',
    headerTitle: 'Academy',
    headerSub: 'Entiende qué le pasa a tu peque y cómo acompañarle, en cápsulas de dos minutos.',
    langFallbackNotice: 'Las cápsulas de formación todavía no están en catalán: las lees en castellano. El resto de la app y todos los ejercicios sí están en catalán.',
    progressTxt: (completed: number, total: number, pct: number): string => `${completed}/${total} · ${pct}%`,
    xpTxt: (xp: number): string => `${xp} XP`,
    hubCardTag: 'PARA TI',
    hubCardSub: 'Entiende el trastorno antes de ejercitarlo: Lenguaje, Hipoacusia, Dislalias, Dislexia y TEA.',
    hubCardComplete: 'Formación completada',
    hubCardProgress: (completed: number, total: number, pct: number): string => `${completed}/${total} unidades · ${pct}%`,
    hubCardA11y: (completed: number, total: number): string => `Valeria Academy: formación para cuidadores. ${completed} de ${total} cápsulas completadas.`,
    nextStepKicker: 'EMPIEZA POR AQUÍ',
    nextStepReason: (domain: string): string => `Sugerido por la ficha: ${domain}.`,
    priorityA11y: (title: string, domain: string): string => `Prioridad sugerida: ${title}. Dominio ${domain}.`,
    whyKicker: '¿POR QUÉ ESTA CÁPSULA?',
    readTime: (min: number): string => `${min} min de lectura`,
    startCapsule: 'Empezar cápsula',
    domainsKicker: 'DOMINIOS FORMATIVOS',
    domainCardA11y: (label: string, completed: number, total: number, level: string): string => `${label}. ${completed} de ${total} completadas. Nivel ${level}.`,
    comingSoon: 'Próximamente',
    slideOf: (cur: number, total: number): string => `Diapositiva ${cur} de ${total}`,
    nextSlide: 'Siguiente',
    takeQuiz: 'Hacer el quiz',
    quizKicker: 'MICRO-QUIZ · COMPROBACIÓN',
    quizSub: 'Responde a estas preguntas para fijar lo aprendido.',
    questionOf: (cur: number, total: number): string => `Pregunta ${cur} de ${total}`,
    passedTitle: '¡Cápsula superada!',
    failedTitle: 'Casi lo tienes',
    scoreSub: (pct: number): string => `Has acertado el ${pct}% de las preguntas.`,
    passRequirement: (threshold: number): string => `Necesitas al menos ${threshold}% para superarla. ¡Repasa y vuelve a intentarlo!`,
    claimXp: (xp: number): string => `Reclamar +${xp} XP`,
    reviewAndRetry: 'Repasar y reintentar',
    close: 'Cerrar',
    closeA11y: 'Cerrar ventana de Academy',
    badgesKicker: 'INSIGNIAS DEL DOMINIO',
    noBadgesYet: 'Completa cápsulas para desbloquear insignias.',
    capsulesKicker: 'CÁPSULAS DISPONIBLES',
    completedTag: 'COMPLETADA',
    perfectTag: '100% PERFECTO',
    deviceGuideTitle: 'Hipoacusia / Sordera',
    deviceGuideProgress: (completed: number, total: number, pct: number, level: string): string => `${completed}/${total} guías · ${pct}% · ${level}`,
    tabClinicalConcepts: 'Conceptos clínicos',
    tabDeviceManagement: 'Manejo de dispositivos',
    earAnatomyCaption: 'Cómo viaja el sonido hasta la cóclea.',
    markSeen: 'Marcar como vista',
    seenTag: '✓ Vista',
    claimGuideXp: (xp: number): string => `+${xp} XP`,
    badgesTxt: (count: number): string => `${count} ${count === 1 ? 'insignia' : 'insignias'}`,
    backToCapsules: 'Volver a las cápsulas',
    signPreviewTitle: 'Configuraciones de mano dibujadas',
    signPreviewSub: 'Las 27 letras del alfabeto dactilológico están en la cápsula «El alfabeto dactilológico».',
    nextQuestion: 'Siguiente pregunta',
    seeResult: 'Ver resultado',
    exitQuiz: 'Salir',
    receptiveLang: 'Lenguaje Receptivo (Comprensión)',
    expressiveLang: 'Lenguaje Expresivo (Producción / Habla)',

    // Rótulos de los esquemas vectoriales de hardware auditivo. Van dentro del
    // SVG y por eso están CENTRADOS: anclados a la izquierda, el inglés (más
    // largo) se salía del viewBox de 200.
    schema: {
      earA11y: 'Esquema del oído con el recorrido del sonido en cinco pasos: oreja, conducto, tímpano, huesecillos y cóclea, y el nervio hacia el cerebro.',
      earBrain: 'Cerebro',
      earSteps: ['La oreja recoge el sonido.', 'El sonido viaja por el conducto.', 'El tímpano vibra.', 'Tres huesecillos pasan la vibración.', 'La cóclea la convierte en señal; el nervio la lleva al cerebro.'] as readonly string[],
      earOuter: 'Externo',
      earMiddle: 'Medio',
      earCochlea: 'Cóclea',
      aidA11y: 'Esquema de un audífono retroauricular: cuerpo, tubo y molde.',
      aidMic: 'Micrófono',
      aidMold: 'Molde',
      aidTube: 'Tubo',
      ciA11y: 'Esquema de un implante coclear: procesador externo, antena con imán y electrodos en la cóclea.',
      ciProcessor: 'Procesador',
      ciCoil: 'Antena / imán',
      ciElectrodes: 'Electrodos',
      baA11y: 'Esquema de un implante osteointegrado: procesador, pilar anclado al hueso y transmisión por vía ósea.',
      baAbutment: 'Pilar (hueso)',
      baProcessor: 'Procesador',
      baBone: 'Vía ósea',
    },
  },
  sensory: {
    blockTag: 'MÓDULO SENSORIAL',
    blockTitle: 'Adaptación a sonidos',
    blockSubtitle: 'Familiarización auditiva gradual, modulación y anticipación visual ante sonidos cotidianos.',
    xpTotal: (xp: number): string => `${xp} XP`,
    sessionsCount: (n: number): string => `${n} ${n === 1 ? 'sesión' : 'sesiones'}`,
    clinicalNoticeTitle: 'Muro de Control Adulto y Seguridad',
    clinicalNoticeBody:
      'Tú configuras la intensidad y la duración. El niño o la niña puede pedir una pausa o detener el ejercicio en cualquier momento. Parar nunca es un fallo ni resta progreso.',
    activitiesHeader: 'ACTIVIDADES SENSORIALES',
    // SEN-01 · Escucha previa del adulto (ACOPROS, 3.ª ronda).
    previewKicker: 'ESCUCHA PREVIA · SOLO PARA EL ADULTO',
    previewBody: 'Escucha los once sonidos antes de elegir actividad, sin configurar nada. Hazlo sin el niño delante: no es una sesión de exposición y no se registra.',
    previewPlayAll: 'Escuchar todos',
    previewStop: 'Parar',
    previewItemA11y: (label: string, playing: boolean): string => (playing ? `Parar ${label}` : `Escuchar ${label}`),
    // SEN-03 · Qué distingue a cada actividad.
    startingPointKicker: 'PUNTO DE PARTIDA DE ESTA ACTIVIDAD',
    sharedScreenNote: 'Las seis actividades usan esta misma pantalla. Lo que cambia es el objetivo y el punto de partida: el sonido, la intensidad, la duración y quién arranca el sonido. Todo se puede cambiar abajo.',
    startSound: (s: string): string => `Sonido: ${s}`,
    startIntensity: (n: number): string => `Intensidad: ${n} de 5`,
    startDuration: (d: string): string => `Turno: ${d}`,
    agencyChild: 'A señal del menor (pulsa el adulto)',
    agencyAuto: 'Entra solo al acabar la cuenta atrás',
    pilotBadge: 'PILOTO FUNCIONAL',
    inDevBadge: 'PRÓXIMAMENTE',
    availableTag: 'Disponible',
    inDevTag: 'En desarrollo',

    // Prescripción del logopeda sobre las seis actividades (PIN profesional).
    prescribedOf: (active: number, total: number): string => `${active} de ${total} recomendadas`,
    notPrescribed: 'No recomendada',
    pinSubtitle: 'Introduce el PIN de 4 dígitos del logopeda para elegir qué actividades sensoriales practica la familia.',
    proUnlocked: 'Modo profesional desbloqueado.',
    savePrescription: 'Guardar Configuración profesional',
    saveHelper: 'La selección se guarda en el dispositivo y la edición se bloquea de nuevo.',
    savedPrescription: (n: number): string => `Configuración profesional guardada · ${n} actividades sensoriales activas.`,
    lockedHint: 'Modo Familia · solo el logopeda puede cambiar qué actividades sensoriales se practican.',
    prescriptionEmpty: 'Sin actividades recomendadas. El logopeda decide cuáles se practican.',
    completedTimes: (n: number): string => `Completada ${n} ${n === 1 ? 'vez' : 'veces'}`,

    isa01Title: 'Mi sonido, mi botón',
    isa01Desc: 'Construir control, agencia y previsibilidad sobre el estímulo sonoro.',
    isa02Title: 'Semáforo de sonidos',
    isa02Desc: 'Asociar señal visual, inicio y fin del estímulo.',
    isa03Title: 'Detective de sonidos',
    isa03Desc: 'Identificar sonidos cotidianos sin sobrecarga.',
    isa04Title: 'Cerca y lejos',
    isa04Desc: 'Explorar distancia e intensidad bajo control adulto.',
    isa05Title: 'Encuentra la voz',
    isa05Desc: 'Práctica de figura-fondo simple con ruido suave.',
    isa06Title: 'Ambientes vivos cotidianos',
    isa06Desc: 'Simulación controlada de aula escolar, centro comercial y calle con tráfico y obras.',

    catAll: 'Todos',
    catEcological: 'Ambientes vivos (Colegio, Súper, Calle)',
    catAppliances: 'Electrodomésticos',
    catAlerts: 'Alertas y Naturaleza',
    ecologicalBadge: 'AMBIENTE VIVO SIMULADO',

    adultGateTag: 'CONTROL ADULTO · CONFIGURACIÓN',
    prepTitle: 'Preparación de la Sesión',
    customizeFold: 'Cambiar sonido, intensidad o duración',
    prepSubtitle: 'Ajusta los parámetros antes de ceder el dispositivo.',
    selectStimulusLabel: 'Estímulo o ambiente acústico',
    selectCategoryLabel: 'Filtrar por tipo de entorno',
    intensityLabel: 'Intensidad sonora relativa',
    intensityHint1: 'Nivel 1: Muy suave (filtrado sub-umbral)',
    intensityHint2: 'Nivel 2: Suave (volumen bajo confortable)',
    intensityHint3: 'Nivel 3: Media (volumen ambiente controlado)',
    intensityHint4: 'Nivel 4: Moderada (estímulo natural graduado)',
    intensityHint5: 'Nivel 5: Media-alta (acercamiento ecológico)',
    durationLabel: 'Duración de la microexposición',
    tierMicro: 'Micro (3s)',
    tierShort: 'Corta (7s)',
    tierMedium: 'Media (15s)',
    tprStrategyTitle: 'Estrategia de regulación asociada (TPR)',
    startWithChildBtn: 'Iniciar sesión con el niño/a',

    anticipationKicker: 'ANTICIPACIÓN VISUAL',
    anticipationSub: 'El sonido va a comenzar sin sorpresas.',

    exploringTag: 'EXPLORACIÓN CONTROLADA',
    listeningNotice: 'Sonido en reproducción. Mantén la calma.',
    pressToStartNotice: 'Toca el botón cuando estés preparado/a para escuchar.',
    // Expo web y las builds sin el módulo nativo de audio no sacan sonido. Se
    // dice, no se disimula: la primera versión de esta pantalla rotulaba
    // «Sonido en reproducción» sobre el silencio.
    noAudioNotice: 'Este dispositivo no reproduce el estímulo sonoro.',
    noAudioWarning:
      'Este dispositivo no puede reproducir el sonido del ejercicio. La sesión se puede recorrer, pero NO hay estímulo auditivo: no la uses como exposición real.',
    luaQuietHint: 'Lúa acompaña en silencio y tranquilidad.',
    mySoundMyButton: 'Mi sonido, mi botón',
    soundActiveBtn: 'Escuchando…',
    askPauseBtn: 'Pedir pausa',
    stopActivityBtn: 'Detener',

    pausedTag: 'PAUSA SEGURA',
    pausedTitle: 'Pausa para regularse',
    pausedSubtitle: 'Parar está bien y es parte del aprendizaje.',
    stoppingIsOkTitle: 'La autorregulación es un éxito',
    stoppingIsOkBody:
      'Has decidido pausar. Respira hondo o realiza la estrategia de calma antes de continuar.',
    tryThisStrategy: 'Estrategia de calma sugerida:',
    resumeBtn: 'Reanudar sonido',
    closeAndRateBtn: 'Finalizar y registrar',

    sessionCloseTag: 'REGISTRO CLÍNICO ADULTO',
    sessionSummaryTitle: 'Valoración de la Sesión',
    sessionSummarySub: 'El adulto registra la respuesta. La participación siempre suma progreso.',
    childResponseLabel: '¿Cómo ha respondido el niño o la niña?',
    respCalm: 'Tranquilo / Regulado',
    respAttentive: 'Atento / Con curiosidad',
    respSensitive: 'Sensible / Ha pedido pausa',
    respOverwhelmed: 'Incomodidad / Detención temprana',
    tprAppliedToggle: 'Se ha realizado la estrategia de calma (TPR)',
    saveSessionBtn: 'Guardar sesión y sumar XP',

    wellDoneTitle: '¡Sesión completada!',
    wellDoneSub: 'Has explorado y regulado la escucha con éxito.',
    xpAddedToSensorySilo: 'Añadidos al progreso de Integración Sensorial',
    backToSensoryListBtn: 'Volver a actividades sensoriales',
  },

  // La Pizarra Mágica de Lúa · Módulo de Grafomotricidad, Escritura y Dislexia
  writing: {
    kicker: 'PIZARRA MÁGICA DE LÚA',
    title: 'Grafomotricidad y Escritura',
    sub: 'Trazado guiado con lápiz óptico · Dislexia y discriminación de grafemas',
    tabCritical: 'Letras críticas',
    tabWarmup: 'Lazos',
    tabFree: 'Pizarra libre',
    // Lo que suena es el NOMBRE de la letra, no el fonema aislado: el botón
    // dice lo que hace. (Un modelo de fonema aislado necesitaría su propia
    // grabación; mientras no exista, no se promete.)
    hearModel: 'Oír la letra',
    clearCanvas: 'Limpiar pizarra',
    undo: 'Deshacer',
    toggleGuide: 'Pauta Montessori',
    checkStroke: '¡Comprobar trazo!',
    strokeCompleted: '¡Trazo perfecto!',
    strokeCompletedSub: 'Has seguido la dirección y el orden sin dudar.',
    strokeAlmost: '¡Casi lo tienes!',
    strokeAlmostSub: 'Sigue las flechas y los puntos de control en orden.',
    strokeColor: 'Color de tiza mágica',
    strokeWidth: 'Grosor del trazo',
    targetLetter: (l: string): string => `Traza la letra: ${l}`,
    targetWord: (w: string): string => `Escribe la palabra: ${w}`,
    targetLoop: 'Sigue el camino de Lúa sin levantar el lápiz',
    nextExercise: 'Siguiente trazo →',
    prevExercise: 'Trazo anterior',
    progress: (curr: number, total: number): string => `Trazo ${curr} de ${total}`,
    congratsTitle: '¡Pizarra completada!',
    congratsSub: 'Has completado todos los trazos de la serie con gran destreza.',


    // Barra de herramientas: solo se leen en voz alta (lector de pantalla).
    colorTurquoise: 'Tiza turquesa',
    colorGold: 'Tiza dorada',
    colorCoral: 'Tiza coral',
    colorSky: 'Tiza azul cielo',
    colorViolet: 'Tiza lavanda',
    widthFine: 'Trazo fino',
    widthMedium: 'Trazo medio',
    widthThick: 'Trazo grueso',
  },

  luaHub: {
    title: 'Aventuras con Lúa',
    subtitle: 'Actividades de lenguaje y comunicación por edad',
    allAges: 'Todas',
    band02: '0–2 años',
    band23: '2–3 años',
    band34: '3–4 años',
    band45: '4–5 años',
    band57: '5–7 años',
    band710: '7–10 años',
    bandSubtitle02: 'Atención conjunta, imitación y vocalizaciones',
    bandSubtitle23: 'Vocabulario y fonología temprana',
    bandSubtitle34: 'Instrucciones, pragmática y fluidez suave',
    bandSubtitle45: 'Narrativa, sintaxis y conceptos',
    bandSubtitle57: 'Conciencia fonológica y estrategias de fluidez',
    bandSubtitle710: 'Lenguaje abstracto, narrativa compleja y autorregulación',

    secAssessmentTitle: 'Ejercicios con Lúa',
    secAssessmentSub: 'Lúa pide una cosa cada vez, graduada por edad. Acierte o no, se la devuelve bien dicha, sin decirle que está mal.',
    secAssessmentBadge: (n: number): string => `${n} ejercicios`,
    secStoriesTitle: 'Cuentos con Lúa',
    secStoriesSub: '10 historias ilustradas con comprensión, vocabulario clave y dibujo libre.',
    secStoriesBadge: (n: number): string => `${n} cuentos`,
    secSongsTitle: 'Otras actividades',
    secSongsSub: '10 canciones y juegos de ritmo y movimiento, con pausas activas.',
    secSongsBadge: (n: number): string => `${n} canciones`,

    evalProgress: (curr: number, total: number): string => `Ejercicio ${curr} de ${total}`,
    evalClinicalSupport: 'Pauta de apoyo para el adulto',
    evalAdultCue: 'Para el adulto',
    evalAdultRecord: 'Registro del adulto',
    evalAdultRecordHint: 'Observa al peque y marca lo que ha hecho. Esto no lo elige él.',
    activityFinish: 'Terminar y ganar premio',
    activityDone: '¡Actividad completada! Lúa lo ha visto.',
    sectionEmptyForBand: 'Todavía no hay nada de esta sección para esta edad.',
    gameBlankSlot: 'Espacio libre',
    gameClue: (n: number): string => `Pista ${n}`,
    gameMatchedPair: '¡Pareja encontrada!',
    gameTryAgain: 'Prueba con otra tarjeta',
    gameSeqGood: '¡Muy bien! Sigue el orden',
    secGamesTitle: 'Juegos con Lúa',
    secGamesSub: 'Juegos de selección: memorama, imagen-palabra, sonidos iniciales, secuencias, clasificación, atención y pistas.',
    secGamesBadge: (n: number): string => `${n} juegos`,
    evalTargetReinforcement: '¡Excelente respuesta!',
    evalRecastModel: 'Modelado sugerido (sin castigo)',
    evalAdultGuidance: 'Guía clínica práctica',
    evalPlayAudio: 'Escuchar otra vez',
    evalNextQuestion: 'Siguiente ejercicio →',
    evalPrevQuestion: '← Anterior',
    evalFinishBand: 'Completar serie',
    evalBandCompletedTitle: '¡Serie completada!',
    evalBandCompletedSub: 'Has hecho todos los ejercicios de esta edad con Lúa.',
    evalBackToHub: 'Volver al módulo',
    evalTryAgain: 'Repetir serie',

    storyPages: (curr: number, total: number): string => `Página ${curr} de ${total}`,
    storyReadAloud: 'Leer en voz alta',
    storyVocabTitle: 'Vocabulario clave',
    storyQuestionsTitle: 'Preguntas de comprensión',
    storyDrawingPrompt: 'Dibuja con Lúa',
    storyOpenDrawing: 'Abrir lienzo de dibujo',

        // Recitado rítmico con metrónomo visual. La app no canta —ninguna voz
    // neuronal sabe—, así que recita a pulso, que es técnica clínica de verdad:
    // sincronía auditivo-motora, habla pautada y prosodia.
    rhythmTitle: 'Recitado rítmico',
    rhythmHint: 'La app no canta: recita la letra a un pulso constante. Seguid el punto que se enciende y decid un verso por compás. Sirve para marcar sílabas, bajar la velocidad del habla y practicar el acento.',
    rhythmStart: '▶ Recitar a pulso',
    rhythmStop: '■ Parar el pulso',
    rhythmTempo: (bpm: number): string => `${bpm} pulsos por minuto`,
    rhythmA11y: (bpm: number, beats: number): string =>
      `Metrónomo visual: ${bpm} pulsos por minuto, ${beats} pulsos por verso.`,

    songPlayTrack: 'Reproducir canción',
    songSingNote: 'Lúa no canta: la cantas tú. Es una canción tradicional que seguramente ya conoces; cántala a tu manera y a tu ritmo.',
    songMotorInstructions: 'Instrucciones de movimiento',
    songPraxiasTitle: 'Praxias y articulación',

    printableAges: (age: string): string => `Edad recomendada: ${age}`,
  },

  steam: {
    hubTileTitle: 'Construye con Lúa',
    hubTileDesc: 'Siete mundos STEAM con piezas y Lúa.',
    hubTileMeta: (n: number): string => `${n} mundos`,
    hubTileA11y: (n: number): string => `Construye con Lúa: ${n} mundos STEAM con piezas y Lúa`,
    hubTileHint: 'Abre los mundos, sus retos por edad y el perfil de adaptación.',
    worldsKicker: 'MUNDOS STEAM',
    worldsNote: 'Cada mundo tiene un fenómeno real y cinco retos, de 0 a 6 años.',
    worldMeta: (n: number): string => `${n} retos · 0–6 años`,
    worldA11y: (title: string): string => `Abrir el mundo ${title}. Lo abre la persona adulta.`,
    worldHint: 'Muestra el fenómeno, los cinco retos por edad y las prácticas enlazadas.',
    luaSoloTile: 'Solo Lúa',
    luaSoloTileMeta: (n: number): string => `${n} actividades · sin piezas, con la cámara`,
    luaSoloTileA11y: 'Abrir Solo Lúa: actividades con la cámara y sin piezas. Lo abre la persona adulta.',
    luaSoloNotLinked: 'Lúa no está enlazada: la actividad se juega igual, solo en la tableta.',
    luaSoloNote: 'Sin piezas en la mesa. La cámara frontal mira la cara del niño y las imágenes no se guardan.',
    luaSoloAges: (ages: string): string => `${ages} años`,
    luaSoloStart: 'Abrir la cámara',
    luaSoloStartA11y: (title: string): string => `Abrir la cámara para ${title}`,
    luaSoloLuaNote: 'La Lúa física cambia de cara al empezar y al terminar, no durante el gesto.',
    luaSoloUnavailable: 'Este aparato no puede abrir esta actividad con su nivel de cámara.',
    recommended: 'Recomendado',
    profileKicker: 'PERFIL DE ADAPTACIÓN',
    profileNone: 'Sin perfil',
    profileTitle: (name: string): string => `Perfil: ${name}`,
    profileHint: 'Lo elige la persona adulta con PIN. Ajusta los mundos; la app nunca lo deduce.',
    profileA11y: (name: string): string => `Perfil de adaptación: ${name}. Cambiarlo pide el PIN.`,
    profilePinSubtitle: 'Introduce el PIN para cambiar el perfil de adaptación.',
    profileSheetTitle: 'Perfil de adaptación',
    profileSheetBody: 'Cambia cómo se presentan los mundos: qué se recomienda primero, si Lúa reacciona sin luces y si se ofrece el Test de Ling. No abre ni cierra actividades.',
    profileOptionA11y: (name: string): string => `Elegir el perfil ${name}`,
    profiles: {
      hearing_ic: { name: 'Audífono o implante', note: 'Ofrece el Test de Ling antes de empezar. El pulso se ve, no se oye: usa el metrónomo de luz.' },
      autism_tea: { name: 'Anticipación y calma', note: 'Lee el microcuento antes de montar. Lúa reacciona sin luces ni vibración. Avisa antes de cada cambio.' },
      dyslexia: { name: 'Ritmo y sílabas', note: 'Busca el pulso silábico en el Set 2 y sigue en la mesa con el bloque de dislexia.' },
      speech_motricity: { name: 'Soplo y boca', note: 'El Set 4 trabaja el soplo con boquilla individual. Sin exigir sonidos: se juega con el aire.' },
    },
    back: 'Volver',
    backA11y: 'Volver a la pantalla anterior',
    phenomenonKicker: 'EL FENÓMENO',
    storyBefore: 'Antes de montar',
    storyAfter: 'Al recoger',
    challengesKicker: 'RETOS POR EDAD',
    challengeMeta: (age: string, stage: string, minutes: number): string => `${age} años · ${stage} · ${minutes} min`,
    challengeA11y: (title: string, age: string): string => `Abrir el reto ${title}, de ${age} años.`,
    warmupKicker: 'CALENTAMIENTO EN AVENTURAS CON LÚA',
    warmupStory: (title: string): string => `Cuento: ${title}`,
    warmupSong: (title: string): string => `Canción: ${title}`,
    warmupGame: (title: string): string => `Juego: ${title}`,
    warmupA11y: (title: string): string => `Abrir ${title} en Aventuras con Lúa`,
    tabletopKicker: 'PRÁCTICAS DE MESA ENLAZADAS',
    tabletopA11y: (title: string): string => `Abrir la práctica de mesa ${title}`,
    academyKicker: 'CÁPSULA PARA LA PERSONA ADULTA',
    academyOpen: 'Abrir en Academy',
    academyA11y: 'Abrir la cápsula de este mundo en Academy',
    profileNoteKicker: 'AJUSTE DEL PERFIL',
    lingFirst: 'Test de Ling antes de empezar',
    lingFirstA11y: 'Abrir el Test de Ling antes del reto',
    standKicker: 'Soporte de la tableta',
    stand: (cm: number, deg: number): string => `${cm} cm de alto · ${deg}° de inclinación. El niño mira la mesa, no la pantalla.`,
    cycleTitle: 'Ciclo en tres pasos',
    stepObserve: '1. Observa',
    stepTry: '2. Experimenta',
    stepBuild: '3. Construye',
    silenceStart: 'Empezar los 5 s de silencio',
    silenceStartA11y: 'Empieza el silencio de cinco segundos. No suena nada.',
    silenceAgain: 'Repetir el silencio',
    silenceLeft: (seconds: number): string => `Silencio: ${seconds}`,
    silenceDone: 'Ahora, la pregunta.',
    hintN1: 'Pista 1 · Pregunta',
    hintN2: 'Pista 2 · Modelo con las manos',
    hintA11y: (label: string): string => `${label}. Se abre o se cierra.`,
    eventsKicker: 'CONFIRMA LO QUE PASA EN LA MESA',
    eventsNote: 'Pulsa cuando el niño lo haga. Lúa reacciona después del fenómeno, nunca encima.',
    eventA11y: (title: string): string => `Confirmar: ${title}`,
    luaKicker: 'LÚA',
    luaLinked: 'Lúa enlazada: la cara sale hacia el aparato.',
    luaMirror: 'Lúa sin enlace: la cara se ve aquí, en la tableta.',
    vibrationLabel: 'Vibración del cubo',
    vibrationOff: 'Apagada',
    vibrationOn: 'Encendida, nivel mínimo',
    vibrationA11y: 'Vibración del cubo de Lúa. Pulsa para encenderla o apagarla',
    luaWaiting: 'Esperando a que acabe el sonido…',
    luaFace: (face: string): string => `Cara de Lúa: ${face}`,
    luaIdle: 'Lúa espera.',
    wordKicker: 'PALABRA PARA LA PERSONA ADULTA',
    tprKicker: 'Comando en inglés (TPR)',
    criterionKicker: 'SE CONSIGUE CUANDO',
    observationKicker: 'QUÉ ANOTAR (SIN PUNTUAR)',
    achieved: 'Reto conseguido',
    achievedA11y: 'La persona adulta marca el reto como conseguido. Lúa celebra.',
    achievedDone: 'Hecho. Lúa celebra. Parar a mitad también vale.',
    spatial: {
      dimensions: 'Grande y pequeño',
      shapes: 'Formas',
      position: 'Posición',
      orientation: 'Orientación',
      quantity: 'Cantidad',
      deictics: 'Aquí y allí',
      properties: 'Propiedades',
      pattern: 'Serie',
    },
    axes: {
      auditory_perception: 'Percepción auditiva',
      phonology_speech: 'Fonología y habla',
      lexicon_semantics: 'Léxico y semántica',
      morphosyntax_narrative: 'Frases y narración',
      interaction_pragmatics: 'Interacción',
      sensory_regulation: 'Regulación sensorial',
      graphomotor: 'Grafomotricidad',
    },
    faces: {
      neutra: 'neutra', atenta: 'atenta', animo: 'animando', fase_veredicto: 'pensando', lo_dijo: '¡lo dijo!',
      nivel: 'sube de nivel', impulso: 'impulso', calma: 'calma', no_coincide: 'otra vez', exito: 'éxito',
      alegria: 'alegría', amor: 'ternura', gratitud: 'gratitud', tranquilidad: 'tranquila', esperanza: 'esperanza',
      orgullo: 'orgullo', inspiracion: 'curiosa', diversion: 'divertida', dormida: 'dormida', mision: 'misión',
      antojo: 'antojo', ronroneo: 'ronroneo', comiendo: 'comiendo', celebrando: 'celebrando', serena: 'serena',
      ficha: 'ficha', insignia: 'insignia', accesorio: 'accesorio',
    } as Record<string, string>,
  },
  followUp: {
    kicker: 'entre consultas',
    title: 'Seguimiento',
    entryTitle: 'Seguimiento entre consultas',
    entrySub: 'Lo recomendado frente a lo hecho, semana a semana, y notas con el profesional',
    adminName: 'Administración',
    pinLocked: 'Demasiados intentos. Espera 30 segundos.',
    pinSubtitle: 'Cada profesional entra con su propio PIN de 4 dígitos. Lo que recomienda y escribe queda firmado con su nombre.',
    hiddenNotPlanned: (n: number) => `${n} actividad${n === 1 ? '' : 'es'} no recomendadas: solo las ve el profesional con su PIN.`,
    proActive: (name: string) => `Profesional: ${name}`,
    familyMode: 'Modo familia · solo lo recomendado',
    adherenceTitle: 'Realizado frente a recomendado',
    thisWeek: 'sesiones esta semana',
    pctOfPlan: (p: number) => `${p} % de lo recomendado`,
    weekOf: (d: string) => `Semana del ${d}`,
    doneOfPlanned: (d: number, p: number) => `${d} de ${p} sesiones`,
    noPlan: 'Todavía no hay frecuencia recomendada. La fija el profesional con su PIN.',
    legendDone: 'Realizado',
    legendPlanned: 'Recomendado',
    planTitle: 'Frecuencia recomendada',
    planSubPro: 'Sesiones por semana de cada área. Se guarda con tu nombre y la fecha.',
    planSubFamily: 'Lo que ha recomendado el profesional para casa.',
    perWeek: (n: number) => `${n} ${n === 1 ? 'vez' : 'veces'} por semana`,
    signedBy: (who: string, date: string) => `Recomendado por ${who} el ${date}`,
    savePlan: 'Guardar frecuencia',
    planSaved: 'Frecuencia guardada',
    less: (a: string) => `Una sesión menos de ${a}`,
    more: (a: string) => `Una sesión más de ${a}`,
    areas: { audicion: 'Audición', lenguaje: 'Lenguaje', tea: 'Comunicación (TEA)', dislexia: 'Lectoescritura', pares: 'Pares mínimos', expansion: 'Vocabulario', sensorial: 'Sensorial', escritura: 'Escritura', aventuras: 'Aventuras con Lúa', ra: 'Realidad Aumentada', tpr: 'Cápsulas TPR', steam: 'Retos STEAM' },
    notesTitle: 'Notas con el profesional',
    notesDisclaimer: 'Canal sin prisa: el profesional lo lee en la siguiente revisión. No es para urgencias ni da consejos automáticos. Si te preocupa algo hoy, llama a tu centro; en una urgencia, al 112.',
    noNotes: 'Aún no hay notas.',
    fromFamily: 'Familia',
    fromPro: 'Profesional',
    imported: 'recibida por código',
    reviewed: (who: string, date: string) => `Leída por ${who} el ${date}`,
    pendingBadge: (n: number) => `${n} sin leer`,
    familyNoteLabel: 'Tu duda u observación',
    familyNotePh: 'Por ejemplo: esta semana dice «ato» en vez de «gato» cuando está cansado.',
    saveFamilyNote: 'Guardar nota para el profesional',
    noteSaved: 'Nota guardada',
    importLabel: '¿Te han enviado indicaciones por mensaje?',
    importPh: 'Pega aquí VALERIA-NOTA2:…, VALERIA-VINCULO1:… o VALERIA-LEIDO2:…',
    importBtn: 'Importar código',
    importOk: 'Indicaciones añadidas',
    importBad: 'Ese código no es válido. Cópialo entero.',
    proNoteLabel: (name: string) => `Indicación de ${name} para la familia`,
    proNotePh: 'Indicación escrita para casa.',
    saveProNote: 'Guardar en este aparato',
    makeCode: 'Enviar como código',
    makeCodeHelp: 'Genera un código cifrado y firmado (o QR si cabe) para enviar por mensaje.',
    codeShareTitle: 'Seguimiento · Valeria+',
    codeShareIntro: 'Abre Valeria+ › Seguimiento y pega este código o toca el enlace valeria://:',
    markReviewed: (n: number) => `Marcar ${n} nota${n === 1 ? '' : 's'} de la familia como leída${n === 1 ? '' : 's'}`,
    shareTitle: 'Otros centros',
    shareSub: 'Si lo autorizas, cualquier profesional que siga al niño (logopeda, otorrino, atención temprana) puede leer este resumen: la frecuencia recomendada y lo realizado. No incluye la ficha clínica ni se conecta con ninguna historia clínica.',
    consentLabel: 'Autorizo compartir el resumen',
    consentOn: (date: string) => `Autorizado el ${date}. Puedes retirarlo cuando quieras.`,
    consentRevoked: (date: string) => `Autorización retirada el ${date}.`,
    consentOff: 'Sin autorización: el resumen no se puede compartir.',
    qrCaption: 'Resumen corto (frecuencia y últimas 4 semanas) · escanéalo con la cámara',
    shareBtn: 'Compartir resumen completo',
    revokeNote: 'Al retirar la autorización ya no se puede generar el resumen. Lo ya compartido con otros centros no se puede recuperar ni borrar desde aquí.',
    summaryHeader: 'Valeria+ · Resumen de estimulación en casa',
    summaryGenerated: 'Generado el',
    summaryFooter: 'Resumen compartido con autorización de la familia. No es un informe clínico.',
    prosTitle: 'Profesionales y PIN',
    prosSub: (n: number) => `${n} profesional${n === 1 ? '' : 'es'} con PIN propio en este aparato.`,
    prosNone: 'Aún no hay profesionales dados de alta. El primer desbloqueo pide crear el primer profesional con su propio PIN.',
    lockNow: 'Cerrar sesión profesional',
    roles: { logopeda: 'Logopeda', orl: 'Otorrino', atencion: 'Atención temprana', docente: 'Docente', otro: 'Otro' },
    removePro: (name: string) => `Quitar a ${name}`,
    addPro: 'Dar de alta a un profesional',
    namePh: 'Nombre y apellidos',
    centrePh: 'Centro',
    pinPh: 'PIN de 4 dígitos',
    addProBtn: 'Dar de alta',
    proAdded: 'Profesional dado de alta',
    errName: 'Falta el nombre.',
    errPinFormat: 'El PIN son 4 números.',
    errPinTaken: 'Ese PIN ya lo usa otra persona. Elige otro.',
    pin2Ph: "Repite el PIN",
    errPinMismatch: "Los dos PIN no coinciden. Escríbelos otra vez.",
    forgotPin: 'He olvidado el PIN',
    forgotConfirmTitle: '¿Borrar los profesionales?',
    forgotConfirmBody: 'Se borran los profesionales y sus PIN de este aparato. Las notas firmadas antes conservan su verificación y las siguientes quedarán marcadas «tras restablecer».',
    forgotConfirm: 'Borrar',
    resetNote: 'La familia ha borrado los profesionales de este aparato porque nadie recordaba el PIN.',
    noPatientTitle: 'Elige o registra un perfil',
    noPatientBody: 'Las pautas, sesiones y notas pertenecen a un perfil concreto. Selecciona una ficha para abrir su seguimiento.',
    choosePatientBtn: 'Elegir perfil',
    saveError: 'No se pudo guardar en el dispositivo. Tu texto se mantiene para reintentar.',
    verifiedSignedBy: (who: string, centre: string) => centre ? `Verificada: firmada por ${who} (${centre})` : `Verificada: firmada por ${who}`,
    notVerifiedReject: 'No verificada: no se puede importar',
    wrongPatientError: 'Esta nota es de otro perfil o falta vincular este aparato',
    legacyUnverifiedTag: 'formato antiguo, no verificada',
    postResetTag: 'tras restablecer',
    duplicateNote: 'Esta nota ya estaba importada.',
    sendToPro: 'Enviar al profesional',
    familySendHelp: 'Genera un código o QR cifrado con tu duda para que el profesional la importe.',
    codeReadyQr: 'Código cifrado listo · escanea el QR o compártelo',
    codeTooLongForQr: 'Código demasiado largo para QR · usa Compartir',
    shareCodeBtn: 'Compartir código',
    shareLinkBtn: 'Compartir enlace',
    scanQrBtn: 'Escanear QR',
    scanQrTitle: 'Escanear código QR',
    scanQrSub: 'Apunta al QR VALERIA-VINCULO1, VALERIA-NOTA2 o VALERIA-LEIDO2 del otro aparato.',
    scanQrNeedPerm: 'Necesitamos permiso de cámara para escanear el código QR.',
    scanQrGrantPerm: 'Permitir cámara',
    scanQrWebHint: 'En navegador web pega el código o usa un lector externo.',
    linkTitle: 'Vínculo entre aparatos',
    linkSub: 'En consulta, vincula el teléfono de la familia y el del profesional una sola vez con el QR del perfil.',
    showLinkQrBtn: 'Mostrar QR de vínculo',
    scanLinkBtn: 'Escanear vínculo',
    linkedDevices: (n: number) => `${n} vínculo${n === 1 ? '' : 's'} activo${n === 1 ? '' : 's'} para este perfil.`,
    linkOk: (who: string) => `Vínculo guardado (${who}).`,
    linkBad: 'Código de vínculo no válido.',
    linkQrCaption: 'QR VALERIA-VINCULO1 · escanéalo desde el otro aparato',
    receiptReadyTitle: 'Acuse de lectura firmado',
    receiptReadySub: 'Comparte o muestra este QR para que la familia vea que has leído sus notas.',
    receiptImported: (who: string, date: string, n: number) => `Acuse verificado: ${n} nota${n === 1 ? '' : 's'} leída${n === 1 ? '' : 's'} por ${who} (${date}).`,
    includeFamilyNotes: 'Incluir notas escritas por la familia',
    includeFamilyWarn: 'Por defecto solo van las indicaciones profesionales. Actívalo solo si confirmas compartir también las notas de la familia.',
    summaryFamilyTag: '[Familia]',
    summaryProTag: '[Profesional]',
    exportImportTitle: 'Copia cifrada del perfil (.valeria)',
    exportImportSub: 'Sin copias automáticas en la nube. Para cambiar de aparato, exporta el perfil con una frase secreta (no incluye las claves de los profesionales).',
    passphrasePh: 'Frase secreta (mín. 6 caracteres)',
    passphraseConfirmPh: 'Repite la frase secreta',
    exportPatientBtn: 'Exportar perfil (.valeria)',
    importPatientBtn: 'Importar perfil (.valeria)',
    exportPasteLabel: 'Pega el contenido del fichero .valeria',
    exportPastePh: 'VALERIA-EXPORT1:…',
    exportPickFileBtn: 'Elegir fichero .valeria',
    exportShortPass: 'La frase secreta necesita al menos 6 caracteres.',
    exportPassMismatch: 'Las dos frases secretas no coinciden.',
    exportReadyShare: 'Copia .valeria cifrada lista.',
    exportBadFile: 'No se pudo descifrar: fichero inválido o frase incorrecta.',
    exportImportOk: (name: string) => `Perfil importado: ${name}.`,
  },
  cartera: {
    welcomeBtn: `Soy profesional · Cartera`,
    welcomeBtnA11y: `Soy profesional. Abrir mi cartera de perfiles.`,
    kicker: `cartera`,
    title: `Mi cartera`,
    countNone: `Todavía sin perfiles`,
    count: (n: number) => `${n} ${n === 1 ? 'perfil' : 'perfiles'}`,
    pinSubtitle: `Entra con tu PIN profesional de 4 dígitos. La primera vez creas tu perfil: nombre, profesión y centro.`,
    lockBtn: `Cerrar sesión`,
    addTitle: `Añadir perfil`,
    addAliasPh: `Alias (no pongas el nombre completo)`,
    addEdadPh: `Edad (por ejemplo, 4 años)`,
    addHint: `La familia abre Seguimiento › «Vincular con mi profesional» y te enseña su QR. De cada perfil solo se guardan el alias y la edad.`,
    addScanBtn: `Escanear el QR de la familia`,
    addNoLinkBtn: `Añadir sin vincular`,
    scanReportBtn: `Escanear informe`,
    scanSub: `Apunta al QR de vínculo (VALERIA-VINCULO1) o al informe (VALERIA-INFORME1) de la familia.`,
    pasteLabel: `¿Te lo han enviado por mensaje?`,
    pastePh: `Pega aquí VALERIA-VINCULO1:… o VALERIA-INFORME1:…`,
    pasteBtn: `Importar código`,
    searchPh: `Buscar por alias`,
    empty: `Aún no hay perfiles en tu cartera.`,
    emptyHint: `Añade el primero escaneando el QR de su familia.`,
    noMatch: `Ningún alias coincide con la búsqueda.`,
    noAlias: (n: number) => `Perfil ${n}`,
    lastReport: (d: number) => d === 0 ? `Último informe: hoy` : d === 1 ? `Último informe: ayer` : `Último informe: hace ${d} días`,
    noReport: `Sin informe todavía`,
    weekPct: (p: number) => `${p} % la última semana`,
    noWeek: `Sin semana completa`,
    review: (d: string) => `Revisión: ${d}`,
    unlinked: `Sin vincular`,
    pendingLink: `Falta que la familia escanee tu QR`,
    patientAdded: (alias: string) => `${alias} añadido a tu cartera.`,
    patientDup: (alias: string) => `${alias} ya estaba en tu cartera: vínculo actualizado.`,
    linkBad: `Ese código no es un vínculo de Valeria+.`,
    notFamily: `Ese vínculo lo firma un profesional, no una familia. Pide a la familia que abra Seguimiento › «Vincular con mi profesional».`,
    reportOk: (alias: string) => `Informe de ${alias} guardado.`,
    reportDup: (alias: string) => `El informe de ${alias} ya estaba guardado.`,
    reportWrongPatient: `Ese informe es de un perfil que no está en tu cartera.`,
    reportUnverified: `No verificado: la firma o la clave no coinciden. No se guarda.`,
    badCode: `Ese código no es válido. Cópialo entero.`,
    saveError: `No se pudo guardar en el aparato.`,
    notFound: `Este perfil ya no está en la cartera.`,
    patientKicker: `perfil`,
    patientNoAge: `Sin edad indicada`,
    patientAge: (e: string) => `Edad: ${e}`,
    identityTitle: `Alias y edad`,
    aliasLabel: `Alias`,
    edadLabel: `Edad`,
    identityNote: `La cartera solo guarda el alias y la edad. Nada más del niño o de la niña.`,
    saveIdentity: `Guardar`,
    identitySaved: `Guardado`,
    planTitle: `Pauta para casa`,
    planSub: `Veces por semana de cada módulo. Con cero, el módulo no entra en la pauta.`,
    lessA11y: (a: string) => `Una vez menos de ${a}`,
    moreA11y: (a: string) => `Una vez más de ${a}`,
    reviewTitle: `Próxima revisión`,
    review1: `1 semana`,
    review2: `2 semanas`,
    review4: `4 semanas`,
    reviewFree: `Otra fecha`,
    reviewNone: `Sin fecha`,
    reviewDatePh: `AAAA-MM-DD`,
    reviewInvalid: `Escribe la fecha como AAAA-MM-DD.`,
    reviewOn: (d: string) => `Revisión el ${d}`,
    noteTitle: `Nota para la familia`,
    notePh: `Qué practicar y cómo, en pocas palabras.`,
    noteCount: (n: number, max: number) => `${n}/${max}`,
    genBtn: `Generar pase`,
    genTitle: `Pase de consulta`,
    genReady: `Pase listo. La familia lo escanea en Seguimiento › «Escanear pase» o lo recibe por mensaje.`,
    genTooLong: `El pase es demasiado largo para un QR. Usa «Compartir código».`,
    genNoLink: `Primero vincula a la familia.`,
    genEmpty: `Elige al menos un módulo para generar el pase.`,
    genNoPro: `Vuelve a entrar con tu PIN.`,
    shareBtn: `Compartir código`,
    shareLinkBtn: `Compartir enlace`,
    shareIntro: `Mi pase de consulta de Valeria+. Abre Valeria+ › Seguimiento y pega este código o toca el enlace:`,
    shareTitle: `Pase de consulta · Valeria+`,
    chartTitle: `Hecho frente a recomendado`,
    chartSub: `Por semana, según los informes de la familia.`,
    chartEmpty: `Todavía no hay informes. El gráfico aparece cuando la familia envíe el primero.`,
    legendDone: `Hecho`,
    legendPlanned: `Recomendado`,
    weekA11y: (d: string, done: number, planned: number) => `Semana del ${d}: ${done} de ${planned}`,
    familyNotesTitle: `Notas de la familia`,
    familyNotesNone: `Ningún informe trae notas.`,
    reportOn: (d: string) => `Informe del ${d}`,
    pasesTitle: `Pases enviados`,
    pasesNone: `Aún no has generado ningún pase.`,
    paseSeen: `la familia lo ha recibido`,
    linkTitle: `Vínculo con la familia`,
    linkNone: `Este perfil no está vinculado.`,
    linkPending: `Vínculo creado: falta que la familia lo escanee en Seguimiento › «Escanear QR».`,
    linkLinked: (d: string) => `Vinculado el ${d}.`,
    linkBtn: `Vincular: enseñar mi QR`,
    linkQrCaption: `La familia lo escanea en Seguimiento › «Escanear QR».`,
    removeBtn: `Quitar de la cartera`,
    removeAsk: (alias: string) => `¿Quitar a ${alias} de tu cartera? Se borran su pauta, sus informes y la clave del vínculo de este aparato. La familia conserva todo lo suyo.`,
    removeConfirm: `Sí, quitar`,
    familyLinkBtn: `Vincular con mi profesional`,
    familyLinkSub: `Enséñale este QR a tu profesional: él lo escanea y quedáis vinculados. No hace falta ningún PIN.`,
    scanPaseBtn: `Escanear pase`,
    signerAskTitle: `¿Aceptas a este profesional?`,
    signerAsk: (name: string, role: string, centre: string) => centre ? `¿Aceptas a ${name}, ${role}, ${centre}?` : `¿Aceptas a ${name}, ${role}?`,
    signerAskBody: `Si lo aceptas, su pauta y su nota se guardan en tu Seguimiento.`,
    signerAccept: `Sí, aceptar`,
    signerReject: `No`,
    signerRejected: `Pase no aceptado. No se ha guardado nada.`,
    paseImported: (who: string, n: number, review: string) => `Pase de ${who} guardado: ${n} ${n === 1 ? 'módulo recomendado' : 'módulos recomendados'}${review ? ` · revisión el ${review}` : ''}.`,
    paseDup: `Ese pase ya estaba guardado.`,
    reportTitle: `Enviar informe a mi profesional`,
    reportSub: `Lo hecho frente a lo recomendado cada semana, desde tu último pase. Va cifrado y firmado.`,
    reportNotePh: `Nota para tu profesional (opcional)`,
    reportBtn: `Enviar informe a mi profesional`,
    reportReady: `Informe listo · tu profesional lo escanea en su cartera, o compártelo por mensaje.`,
    reportNoPlan: `Todavía no tienes pauta. Escanea primero el pase de tu profesional.`,
    reportNoLink: `Primero vincula con tu profesional.`,
    reportShareIntro: `Mi informe de seguimiento de Valeria+. En tu cartera, escanea el QR o pega este código:`,
    reportShareTitle: `Informe de seguimiento · Valeria+`,
    thisWeekTitle: `Esta semana te toca`,
    thisWeekMore: (n: number) => `y ${n} más`,
    thisWeekReview: (d: string) => `Revisión: ${d}`,
    thisWeekA11y: `Abrir Seguimiento`,
    doneOf: (d: number, p: number) => `${d} de ${p}`,
    templatesTitle: `Plantillas rápidas`,
    templateNames: {
      audicion_ling: `Audición y Ling`,
      pares_fono: `Pares y articulación`,
      lenguaje_vocab: `Vocabulario y frases`,
      tea_anticipacion: `Calma y anticipación`,
      dislexia_lectura: `Lectura y trazos`,
    },
    templateNotes: {
      audicion_ling: `Detección tranquila sin apoyo visual al inicio; pausa entre estímulos.`,
      pares_fono: `Juega con pares que contrastan el sonido objetivo, sin corregir bruscamente.`,
      lenguaje_vocab: `Modela frases cortas ampliando en una palabra lo que diga el niño.`,
      tea_anticipacion: `Anticipa cada actividad y mantén pausas sensoriales breves.`,
      dislexia_lectura: `Alterna discriminación visual con trazos lentos en pizarra o papel.`,
    },
    saveTplBtn: `Guardar como plantilla`,
    saveTplPh: `Nombre de la plantilla`,
    saveTplOk: `Plantilla guardada.`,
    saveTplErr: `Escribe un nombre y elige al menos un módulo.`,
    tplApplied: (name: string) => `Plantilla aplicada: ${name}`,
    tplDeleteA11y: (name: string) => `Eliminar plantilla ${name}`,
    htmlBtn: `Informe HTML`,
    htmlTitle: (alias: string) => `Informe de seguimiento · ${alias}`,
    htmlSubtitle: `Apoyo educativo en casa · Valeria+`,
    htmlHighlightsTitle: `Bloques con más apoyo y Test de Ling`,
    htmlLingLabel: `Último Test de Ling`,
    htmlDisclaimer: `Resumen educativo local sin datos personales identificativos. Uso de apoyo complementario; no sustituye la valoración profesional.`,
    proNotesTitle: `Notas privadas de seguimiento`,
    proNotesSub: `Se guardan cifradas solo en este aparato; nunca viajan en el código QR.`,
    proNotesPh: `Observación breve de sesión o siguiente paso…`,
    proNotesAdd: `Añadir nota`,
    proNotesNone: `Sin notas privadas todavía.`,
    proNotesDelA11y: `Eliminar nota`,
    highlightsCardTitle: `Lo último recibido de casa`,
    lingLatestLabel: (s: string) => `Último control: ${s}`,
  },
  errorBoundary: {
    title: 'Algo no ha salido como esperábamos',
    body: 'Lúa ha guardado tu sitio. Puedes volver al inicio y seguir cuando quieras.',
    backHome: 'Volver al inicio',
  },
  adultGate: {
    kicker: 'acompañamiento adulto',
    title: 'Uso con persona adulta',
    body: 'Valeria+ la usa una persona adulta junto al niño o la niña. Pide a tu familia o a tu logopeda que la abra.',
    actionBtn: 'Soy la persona adulta',
    mathPrompt: (a: number, b: number) => `Para entrar, resuelve esta multiplicación: ${a} × ${b}`,
    mathPh: 'Resultado',
    mathVerify: 'Entrar',
    mathWrong: 'Comprueba la operación e inténtalo de nuevo.',
    backToNotice: 'Volver',
  },
  followUpP6: {
    sendPlanCode: 'Enviar frecuencia como código (VALERIA-PAUTA2)',
    planCodeReady: 'Código de frecuencia firmado listo',
    planImported: 'Frecuencia recomendada importada y verificada.',
    importHint: 'Pega VALERIA-NOTA2:…, VALERIA-PAUTA2:…, VALERIA-VINCULO1:… o VALERIA-LEIDO2:…',
    shareReportHtmlBtn: 'Compartir informe de consulta (HTML)',
    reportTitle: 'Valeria+ · Informe de consulta entre sesiones',
  },
  voiceAudit: {
    entryTitle: 'Auditoría del banco de voz',
    entrySub: 'Escucha y marca locuciones por idioma y estilo detrás del PIN profesional',
    kicker: 'auditoría · PIN profesional',
    title: 'Banco de voz',
    playBtn: 'Reproducir',
    markBtn: 'Marcar',
    unmarkBtn: 'Quitar marca',
    markedBadge: (n: number) => `${n} marcada${n === 1 ? '' : 's'}`,
    exportMarksBtn: 'Exportar marcas (.txt)',
    noMarks: 'Todavía no hay locuciones marcadas.',
    reasonTitle: 'Motivo de la marca',
    reasons: {
      pronunciation: 'Pronunciación',
      volume: 'Volumen',
      cut: 'Corte al final',
      tone: 'Tono o ritmo',
    },
  },
  caregiverVoice: {
    cardTitle: 'Voz de casa en el modelo',
    consentLabel: 'Autorizo grabar la voz del cuidador en este aparato',
    consentSub: 'Las grabaciones se guardan solo aquí, cifradas y se borran al retirar el permiso.',
    consentWithdrawWarn: 'Si retiras el permiso se eliminan todas las grabaciones guardadas.',
    sourceLabel: 'Fuente del modelo hablado',
    sourceApp: 'Voz de la app',
    sourceHome: 'Voz de casa',
    recordBtn: 'Grabar modelo',
    stopBtn: 'Detener grabación',
    playBtn: 'Oír voz de casa',
    deleteBtn: 'Borrar grabación',
    recordedBadge: 'Grabada en este aparato',
    noMicPerm: 'Hace falta permiso de micrófono para grabar.',
    recordingNow: 'Grabando muestra local…',
  },

  // Modo aula (P5–P6): entrada, PIN, Hub, alumnos y plan de sesión. Tono
  // profesional, para docentes de educación especial. Solo alias y apoyos
  // pedagógicos: ningún dato personal ni de salud del alumno.
  aula: {
    kicker: 'Modo aula',
    welcomeBtn: 'Soy docente · Modo aula',
    welcomeBtnA11y: 'Soy docente. Entrar al modo aula.',

    // PIN de docente
    pinCreateTitle: 'Crea tu PIN de docente',
    pinCreateSub: 'Entre 4 y 6 cifras.',
    pinCreateNote: 'Protege el aula y la salida del rincón autónomo. Se guarda cifrado en este aparato y no se puede recuperar: anótalo en un lugar seguro.',
    pinConfirmTitle: 'Repite el PIN',
    pinConfirmSub: 'Escríbelo otra vez para confirmar.',
    pinEnterTitle: 'PIN de docente',
    pinEnterSub: 'Introdúcelo para entrar al aula.',
    pinExitTitle: 'Salir del modo aula',
    pinExitSub: 'Pon tu PIN para volver al inicio.',
    pinMismatch: 'Los dos PIN no coinciden. Vuelve a empezar.',
    pinWrong: (left: number): string =>
      left === 1 ? 'PIN incorrecto. Te queda 1 intento.' : `PIN incorrecto. Te quedan ${left} intentos.`,
    pinLocked: (mmss: string): string => `Demasiados fallos. Espera ${mmss} para volver a intentarlo.`,
    pinSaveFail: 'No se pudo guardar el PIN. Inténtalo de nuevo.',
    pinDigits: (n: number, max = 4): string => `${n} de ${max} cifras escritas`,
    regTitle: "Registro de docente",
    regSub: "Tu nombre, el centro y un PIN de 4 cifras. El mismo PIN abre el aula y tu cartera.",
    regMigrateSub: "El PIN pasa a 4 cifras y va con tu nombre. Regístrate una vez; el antiguo deja de valer.",
    regNamePh: "Tu nombre",
    regCentrePh: "Centro (opcional)",
    regAulaPh: "Nombre del aula (opcional)",
    regPinPh: "PIN de 4 cifras",
    regPin2Ph: "Repite el PIN",
    regBtn: "Registrarme y entrar",
    regNote: "El PIN protege el aula y la salida del rincón autónomo. Se guarda cifrado en este aparato y no se puede recuperar: anótalo en un lugar seguro.",
    regErrName: "Escribe tu nombre.",
    regErrPin: "El PIN tiene que tener 4 cifras.",
    regErrPinTaken: "Ese PIN ya lo usa otro profesional en este aparato. Elige otro.",
    pinDelete: 'Borrar la última cifra',
    pinSetBtn: 'Crear PIN',
    pinEnterBtn: 'Entrar',
    pinExitBtn: 'Salir',

    // Hub del aula
    hubTitleDefault: 'Mi aula',
    studentsCount: (n: number): string =>
      n === 0 ? 'Sin alumnos todavía' : n === 1 ? '1 alumno' : `${n} alumnos`,
    renameBtn: 'Cambiar nombre',
    renameBtnA11y: 'Cambiar el nombre del aula',
    renameTitle: 'Nombre del aula',
    renameHint: 'Por ejemplo: Aula TEA, 2.º ciclo. No uses nombres de alumnos.',
    renamePh: 'Mi aula',
    todayKicker: 'Sesión de hoy',
    todayEmptyTitle: 'Prepara la sesión',
    todayEmptySub: 'Elige de 3 a 6 actividades y los alumnos que vienen hoy.',
    todayMeta: (pasos: number, alumnos: number, modo: string): string =>
      `${pasos} pasos · ${alumnos === 1 ? '1 alumno' : `${alumnos} alumnos`} · ${modo}`,
    todayStart: 'Empezar',
    todayPrepare: 'Preparar',
    firstKicker: 'Primeros pasos',
    firstTitle: 'Tu aula, lista en dos minutos',
    firstBody: 'El modo aula organiza una sesión para varios alumnos, con agenda visual y registro rápido de las ayudas.',
    firstBtn: 'Añadir el primer alumno',
    alumnosTitle: 'Alumnos',
    addAlumno: 'Añadir',
    addAlumnoA11y: 'Añadir un alumno',
    alumnoA11y: (alias: string, stale: boolean): string =>
      stale ? `${alias}. Más de 7 días sin registro.` : alias,
    staleLegend: 'Punto naranja: más de 7 días sin registro.',
    accesosTitle: 'Planificar y seguir',
    rutinasTitle: 'Rutinas',
    rutinasSub: (n: number): string =>
      n === 0 ? 'Planes de sesión que se repiten cada semana.' : n === 1 ? '1 rutina guardada' : `${n} rutinas guardadas`,
    seguimientoTitle: 'Seguimiento del grupo',
    seguimientoSub: 'Registros y curva de ayudas.',
    soon: 'Próximamente',
    formacionTitle: 'Formación',
    formacionSub: 'Cápsulas de TEA, dislexia, hipoacusia y signos.',
    exitBtn: 'Salir del modo aula',
    modos: {
      turnos: { label: 'Por turnos', desc: 'Una tableta para varios alumnos: Lúa anuncia a quién le toca.' },
      pizarra: { label: 'Pizarra', desc: 'Actividad de grupo proyectada, con letra grande.' },
      autonomo: { label: 'Rincón autónomo', desc: 'Un alumno trabaja solo; para salir hace falta tu PIN.' },
    },

    // Alta y edición de alumno
    alumnoNewTitle: 'Nuevo alumno',
    alumnoEditTitle: 'Editar alumno',
    aliasLabel: 'Alias',
    aliasPh: 'Un alias, p. ej. Sol',
    aliasHint: 'Un alias, no el nombre real.',
    aliasRequired: 'Escribe un alias para guardar.',
    avatarLabel: 'Avatar',
    avatarIcons: {
      cat: 'Gato', dog: 'Perro', bird: 'Pájaro', fish: 'Pez', rabbit: 'Conejo', turtle: 'Tortuga',
      squirrel: 'Ardilla', panda: 'Panda', snail: 'Caracol', rocket: 'Cohete', star: 'Estrella', flower: 'Flor',
    },
    avatarColors: ['Amarillo', 'Turquesa', 'Rosa', 'Lila', 'Verde', 'Naranja'],
    avatarA11y: (icono: string, color: string, on: boolean): string =>
      `${icono}, ${color}${on ? ', elegido' : ''}`,
    linguaLabel: 'Idioma de trabajo',
    apoyosTitle: 'Cómo le ayuda trabajar',
    apoyosSub: 'Opcional. Solo configura la sesión; no describe al alumno.',
    apoyos: {
      pictogramas: { label: 'Pictogramas', desc: 'Al empezar su turno, un recordatorio al docente: apoyar cada consigna con pictogramas.' },
      espera_larga: { label: 'Espera larga', desc: 'El temporizador entre pasos dura el doble.' },
      sin_ruido: { label: 'Sin ruido de fondo', desc: 'Se ocultan las actividades con ruido de fondo.' },
      respuesta_senalar: { label: 'Responde señalando', desc: 'Al empezar su turno, un recordatorio al docente: aceptar la respuesta por señalamiento.' },
      pantalla_simple: { label: 'Pantalla simple', desc: 'La sesión muestra un paso cada vez.' },
      acceso_motor: { label: 'Acceso motor', desc: 'Antirrebote al tocar y desbloqueo con un solo dedo.' },
    },
    dataNotice: 'No escribas nombres reales ni datos de salud. El centro es responsable de estos datos.',
    saveAlumno: 'Guardar alumno',
    saveFail: 'No se pudo guardar. Inténtalo de nuevo.',
    deleteAlumno: 'Eliminar alumno',
    deleteTitle: (alias: string): string => `¿Eliminar a ${alias}?`,
    deleteBody: 'Se borran también sus registros, su juego y su historial en este aparato. No se puede deshacer.',
    deleteConfirm: 'Eliminar',

    // Plan de sesión
    planTitle: 'Plan de sesión',
    planSub: 'Alumnos, pasos y modo.',
    tabNueva: 'Sesión',
    tabRutinas: (n: number): string => `Rutinas (${n})`,
    nameLabel: 'Título de la sesión',
    namePh: 'Lunes de lenguaje',
    nameDefault: 'Sesión del aula',
    alumnosLabel: 'Alumnos',
    alumnosAll: 'Todos',
    alumnosNone: 'Aún no hay alumnos. Añade el primero para asignarle la sesión.',
    alumnosAdd: 'Añadir alumno',
    apoyosGrupo: 'Apoyos de los alumnos elegidos',
    stepsLabel: 'Pasos',
    stepsCount: (n: number): string => `${n} de 6 · mínimo 3`,
    stepsEmpty: 'Todavía no hay pasos. Añade de 3 a 6 actividades.',
    stepsAdd: 'Añadir actividad',
    stepsFull: 'Máximo de 6 pasos alcanzado',
    stepUp: (t: string): string => `Subir ${t}`,
    stepDown: (t: string): string => `Bajar ${t}`,
    stepRemove: (t: string): string => `Quitar ${t}`,
    stepNoise: (names: string): string => `Con ruido de fondo: no apta para ${names}.`,
    pickTitle: 'Elegir actividad',
    pickSearch: 'Buscar por nombre o área',
    pickAll: 'Todas',
    pickDone: 'Listo',
    pickAdd: (t: string): string => `Añadir ${t}`,
    pickAdded: 'Añadida',
    pickEmpty: 'Ninguna actividad coincide con la búsqueda.',
    pickHidden: (n: number, names: string): string =>
      `Se ocultan ${n} actividades con ruido de fondo: ${names} tiene activado «Sin ruido de fondo».`,
    areas: {
      audicion: 'Audición', lenguaje: 'Lenguaje', tea: 'TEA', dislexia: 'Dislexia', pares: 'Pares de sonidos',
      vocabulario: 'Vocabulario', sensorial: 'Sensorial', escritura: 'Escritura', aventuras: 'Aventuras con Lúa', steam: 'STEAM',
    },
    modoLabel: 'Modo de sesión',
    rutinaLabel: 'Rutina semanal',
    rutinaSub: 'Opcional. La sesión de hoy se propone el día que elijas.',
    dayNone: 'Sin día',
    dayShort: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
    dayLong: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    errSteps: (n: number): string => `Añade entre 3 y 6 pasos (ahora hay ${n}).`,
    errAlumnos: 'Elige al menos un alumno.',
    saveRutina: 'Guardar como rutina',
    savedRutina: 'Rutina guardada',
    rutinasEmpty: 'Aún no hay rutinas. Prepara una sesión y guárdala para reutilizarla.',
    rutinaMeta: (dia: string, pasos: number, alumnos: number): string =>
      `${dia} · ${pasos} pasos · ${alumnos === 1 ? '1 alumno' : `${alumnos} alumnos`}`,
    rutinaSinDia: 'Sin día fijo',
    editRutina: (t: string): string => `Editar la rutina ${t}`,
    deleteRutina: 'Eliminar rutina',
    deleteRutinaTitle: (t: string): string => `¿Eliminar «${t}»?`,
    deleteRutinaBody: 'La rutina desaparece del plan. Los registros de los alumnos no se tocan.',
    newSession: 'Sesión nueva',

    // Plan: botón doble (P7 · revisión P5/P6)
    startNow: 'Empezar ahora',
    startNowA11y: 'Empezar ahora esta sesión sin guardarla como rutina',

    // PIN para salir del rincón autónomo
    pinUnlockTitle: 'Salir del rincón autónomo',
    pinUnlockSub: 'Pon tu PIN para que el docente retome la sesión.',
    pinUnlockBtn: 'Desbloquear',

    // Sesión en el aula (P7)
    sesMissing: 'No se encuentra la sesión. Vuelve al aula y prepárala de nuevo.',
    sesNoStudents: 'Esta sesión no tiene alumnos. Vuelve al plan y elige al menos uno.',
    sesBackPlan: 'Volver al aula',
    sesStepOf: (n: number, total: number): string => `Paso ${n} de ${total}`,
    agendaA11y: 'Agenda de la sesión, primero y después',
    agendaNow: 'Ahora',
    agendaNext: 'Después',
    agendaDone: 'Hecho',
    agendaSkipped: 'Saltado',
    agendaLater: 'Más tarde',
    agendaItemA11y: (i: number, titulo: string, estado: string): string => `Paso ${i}: ${titulo}. ${estado}.`,
    transKicker: 'Ahora toca',
    transHint: 'Respira. En un momento empezamos.',
    transSkip: 'Empezar ya',
    transTimerA11y: (s: number): string => (s === 1 ? 'Queda 1 segundo' : `Quedan ${s} segundos`),
    transLong: 'Espera larga: el doble de tiempo.',
    turnKicker: 'Turno',
    turnTitle: (alias: string): string => `Le toca a ${alias}`,
    turnProgress: (i: number, n: number): string => `Turno ${i} de ${n}`,
    turnStart: 'Empezar',
    turnStartA11y: (alias: string): string => `Empezar el turno de ${alias}`,
    turnRepeat: 'Repetir lo que dice Lúa',
    turnActivity: 'Actividad',
    remindLabel: 'Para el docente',
    remindPicto: 'Apoya cada consigna con pictogramas.',
    remindPoint: 'Acepta la respuesta por señalamiento.',
    launchFail: 'No se pudo abrir la actividad. Inténtalo de nuevo o salta este paso.',
    boardKicker: 'Actividad de grupo',
    boardTitle: 'Toda el aula',
    boardStars: (n: number): string => (n === 1 ? '1 estrella del aula' : `${n} estrellas del aula`),
    autoKicker: 'Rincón autónomo',
    autoHold: 'Mantén pulsado 2 segundos para salir',
    autoHoldA11y: 'Salir del rincón autónomo. Mantén pulsado 2 segundos y pon el PIN del docente.',
    autoHoldHint: 'Pide el PIN del docente.',
    autoLocked: 'El docente revisará el resultado al terminar.',
    teacherBtn: 'Docente',
    teacherBtnA11y: 'Abrir los controles del docente',
    teacherTitle: 'Controles del docente',
    teacherVoice: 'Voz de Lúa',
    teacherVoiceOn: 'Activada',
    teacherVoiceOff: 'Silenciada',
    teacherSkipTurn: 'Saltar este turno',
    teacherLeave: 'Salir de la sesión',
    teacherClose: 'Cerrar controles',
    planChangeTitle: 'Cambio de plan',
    planChangeHint: 'Salta o reordena los pasos que quedan. Lúa avisa al grupo.',
    planSkip: (t: string): string => `Saltar ${t}`,
    planSkipBtn: 'Saltar',
    planNoSteps: 'No quedan pasos por cambiar.',
    sayTurn: '¡Ahora te toca!',
    sayChange: 'Cambio de plan',
    sayAula: '¡Bien hecho, aula!',
    sheetTitle: (alias: string): string => `¿Cómo le ha ido a ${alias}?`,
    sheetActivity: (t: string): string => `Actividad: ${t}`,
    resLogrado: 'Logrado',
    resConAyuda: 'Con ayuda',
    resNoLogrado: 'No logrado',
    sheetHelpTitle: '¿Qué ayuda necesitó?',
    ayudas: { fisica: 'Física', modelado: 'Modelado', gestual: 'Gestual', verbal: 'Verbal', visual: 'Visual' },
    sheetNoteBtn: 'Añadir una nota',
    sheetNoteLabel: 'Nota (opcional)',
    sheetNotePh: 'Qué ayudó o qué pasó',
    sheetNoteHint: 'Sin nombres reales ni datos de salud.',
    sheetNextAlumno: 'Siguiente alumno',
    sheetNextStep: 'Siguiente paso',
    sheetFinish: 'Ver el resumen',
    sheetOmit: 'Omitir este registro',
    sheetSaveFail: 'No se pudo guardar el registro. Inténtalo de nuevo.',
    autoOneHint: 'El rincón autónomo es para un solo alumno.',
    autoKept: (alias: string): string => `Rincón autónomo: solo ${alias || 'el primer alumno'}. Se han desmarcado los demás.`,
    sheetPick: 'Elige un resultado para continuar.',
    finalTitle: '¡Bien hecho, aula!',
    finalSub: 'Resumen de la sesión',
    finalStat: (logrados: number, ayuda: number, no: number): string =>
      `${logrados} logrado${logrados === 1 ? '' : 's'} · ${ayuda} con ayuda · ${no} no logrado${no === 1 ? '' : 's'}`,
    finalNone: 'Sin registros en esta sesión.',
    finalStars: (n: number): string => (n === 1 ? '1 estrella del aula' : `${n} estrellas del aula`),
    finalSave: 'Guardar y volver al aula',
    finalLockedHint: 'Cuando el docente ponga su PIN, verá el resumen.',
    // Seguimiento, informe y nota para casa (P8)
    segTitle: 'Seguimiento',
    segSub: 'Lo que ha pasado en el aula, según los registros del docente.',
    segTabAlumno: 'Por alumno',
    segTabGrupo: 'Por grupo',
    segPickAlumno: 'Alumno',
    segStatSesiones: 'Sesiones',
    segStatActividades: 'Actividades',
    segStatLogrados: 'Logrados',
    segGameLine: (nivel: number, xp: number): string => `Lúa: nivel ${nivel} · ${xp} XP`,
    segCurveTitle: 'Curva de ayudas',
    segCurveSub: 'Registros por semana, últimas 8 semanas',
    segWeekA11y: (inicio: string, l: number, c: number, n: number): string =>
      `Semana del ${inicio}: logrado ${l}, con ayuda ${c}, no logrado ${n}.`,
    segHelpTitle: 'La ayuda que más se usa',
    segHelpNone: 'Todavía no hay registros con ayuda.',
    segHelpTop: (nombre: string, n: number): string => `${nombre} · ${n} ${n === 1 ? 'vez' : 'veces'}`,
    segTrendTitle: 'Comparado con el mes anterior',
    trendLess: 'Menos ayuda que el mes anterior',
    trendMore: 'Más ayuda que el mes anterior',
    trendSame: 'Una ayuda parecida a la del mes anterior',
    trendFew: 'Aún hay pocos registros para comparar con el mes anterior.',
    trendDetail: (r: string, p: string): string => `Con ayuda: ${r} de los registros de las últimas 4 semanas y ${p} de las 4 anteriores.`,
    trendNote: 'Es un cálculo con tus registros, no una evaluación.',
    segEmptyTitle: 'Todavía no hay registros',
    segEmptyBody: 'Los registros nacen al terminar cada actividad de una sesión: un toque en «Logrado», «Con ayuda» o «No logrado». Cuando haya algunos, aquí verás la curva de ayudas.',
    segEmptyBtn: 'Preparar una sesión',
    segNoStudents: 'Añade alumnos para ver su seguimiento.',
    segTopTitle: 'Actividades con más «Logrado»',
    segTopSub: 'Últimas 8 semanas, con todo el grupo.',
    segTopNone: 'Aún no hay ninguna actividad con «Logrado».',
    segTopCount: (n: number): string => (n === 1 ? '1 logrado' : `${n} logrados`),
    segStaleTitle: 'Sin registro en 7 días',
    segStaleNone: 'Todos los alumnos tienen algún registro de esta semana.',
    segStaleDays: (n: number): string => `Hace ${n} días`,
    segStaleNever: 'Sin registros todavía',
    segReportBtn: 'Informe del periodo',
    segReportBtnA11y: 'Preparar el informe del periodo para compartir',
    reportTitle: 'Informe del aula',
    reportSub: 'Resumen de los registros del periodo, sin datos clínicos.',
    reportScopeLabel: 'De quién',
    reportScopeAll: 'Todo el grupo',
    reportPeriodLabel: 'Periodo',
    reportPeriod: (n: number): string => `Últimas ${n} semanas`,
    reportPreviewTitle: 'Texto del informe',
    reportShare: 'Compartir el informe',
    reportShareFail: 'No se pudo abrir la hoja de compartir en este aparato.',
    reportShareTitle: 'Informe del aula · Valeria+',
    reportQrTitle: 'QR con el resumen corto',
    reportQrHint: 'Para pasar el resumen a otro aparato con la cámara. Solo alias y recuentos.',
    reportEmpty: 'No hay registros en este periodo.',
    reportHead: (aula: string, desde: string, hasta: string): string => `Valeria+ · Informe del aula «${aula}»\nPeriodo: ${desde} - ${hasta}`,
    reportAlumnoLine: (alias: string, ses: number, act: number, l: number, c: number, n: number): string =>
      `${alias}: ${ses} sesi${ses === 1 ? 'ón' : 'ones'}, ${act} actividad${act === 1 ? '' : 'es'} (${l} lograda${l === 1 ? '' : 's'}, ${c} con ayuda, ${n} no lograda${n === 1 ? '' : 's'})`,
    reportNoRegs: (alias: string): string => `${alias}: sin registros en este periodo`,
    reportAyudaLine: (nombre: string, n: number): string => `   Ayuda más usada: ${nombre} (${n})`,
    reportActsLine: (lista: string): string => `   Actividades: ${lista}`,
    reportFoot: 'Resumen de los registros del docente. Solo describe lo observado en el aula.',
    reportQrLegend: 'Orden: logrado / con ayuda / no logrado',
    reportQrLine: (alias: string, act: number, l: number, c: number, n: number): string => `${alias}: ${act} act. · ${l}/${c}/${n}`,
    reportQrMore: (n: number): string => `y ${n} más`,
    homeTitle: 'Nota para la familia',
    homeSub: 'Un resumen de lo trabajado esta semana, para enviarlo a la familia por el canal que use el centro.',
    homeNone: 'Aún no hay actividades registradas esta semana.',
    homeBtn: 'Compartir la nota',
    homeText: (alias: string, acts: string): string =>
      `Valeria+ · Nota del aula\nEsta semana, en el aula, ${alias} ha trabajado: ${acts}.\nEs un resumen de lo que hemos hecho, no una evaluación. Si queréis repetir alguna actividad en casa, hacedlo con calma y sin presión.`,
    groupLabel: 'Grupo o clase (opcional)',
    groupPh: 'Ej. Aula A · Mañana',
    templatesTitle: 'Plantillas de 1 toque',
    templatesSub: 'Rellenan título, pasos y modo al instante.',
    templateTitles: {
      lenguaje: 'Mañana de lenguaje',
      lectura: 'Lectura y trazos',
      calma_tea: 'Calma y anticipación',
      pizarra_steam: 'Grupo en pizarra',
    },
    groupFilterAll: 'Todos',
    presentTodayBtn: 'Presentes hoy',
    presentClearBtn: 'Limpiar selección',
    duplicateBtn: 'Duplicar a otro día',
    duplicatedHint: 'Copia lista: elige otro día y guarda la rutina.',
    reportHtmlBtn: 'Exportar informe HTML',
    reportHtmlTitle: 'Informe HTML del aula · Valeria+',
    reportHtmlHeading: (aula: string, desde: string, hasta: string): string => `Informe del aula «${aula}» (${desde} - ${hasta})`,
    reportHtmlColAlias: 'Alias',
    reportHtmlColSessions: 'Sesiones',
    reportHtmlColActivities: 'Actividades',
    reportHtmlColResults: 'Logrado / Ayuda / No',
    reportHtmlColHelp: 'Ayuda principal',
    reportHtmlColRecent: 'Actividades trabajadas',
    homeProposalBtn: 'Propuesta para casa',
    homeProposalTitle: 'Propuesta para casa · Valeria+',
    homeProposalText: (who: string, acts: string): string =>
      `Valeria+ · Propuesta para casa (${who})\nEsta semana practicamos en el aula: ${acts}.\nEn casa podéis repetir una actividad 5 minutos con calma y juego, sin presión.`,
    cedulasHubTitle: 'Cédulas de anticipación',
    cedulasHubSub: 'Secuencias Primero → Después e historias sociales visuales.',
    cedulasTitle: 'Cédulas visuales',
    cedulasSub: 'Anticipación paso a paso e historias sociales.',
    cedulasAll: 'Todas',
    cedulasCats: { transicion: 'Transición', aula: 'Aula', casa: 'Casa', sensorial: 'Calma' },
    cedulasNew: 'Crear cédula',
    cedulasCustomTag: 'Propia',
    cedulasStepsBadge: (n: number): string => `${n} pasos`,
    cedulasOrderLabels: ['Primero', 'Después', 'Siguiente', 'Luego', 'Final'],
    cedulasSpeakHint: 'Toca un paso para escucharlo y marcarlo.',
    cedulasDoneTitle: '¡Secuencia completada!',
    cedulasDoneReset: 'Empezar de nuevo',
    cedulasEditorTitle: 'Nueva cédula visual',
    cedulasNameLabel: 'Título',
    cedulasNamePh: 'Ej. Ir al recreo tranquilo',
    cedulasCatLabel: 'Categoría',
    cedulasStepsTitle: 'Pasos (mínimo 2, máximo 5)',
    cedulasStepPh: (n: number): string => `Paso ${n}`,
    cedulasSaveBtn: 'Guardar cédula',
    cedulasSaveErr: 'Escribe un título y al menos dos pasos.',
    cedulasDeleteBtn: 'Eliminar cédula',
    importPlanBtn: 'Importar código del logopeda',
    importPlanTitle: 'Importar código (PASE1 / PAUTA2)',
    importPlanBody: 'Pega el código del profesional. Se copian solo las áreas recomendadas a la sesión, sin nombres ni notas personales.',
    importPlanPh: 'VALERIA-PASE1:… o VALERIA-PAUTA2:…',
    importPlanConfirm: 'Aplicar áreas a la sesión',
    importPlanOk: (n: number): string => `${n} actividades cargadas desde el código.`,
    importPlanErrBad: 'Ese código no es un VALERIA-PASE1 ni VALERIA-PAUTA2 válido.',
    importPlanErrNoLink: 'Este aparato no tiene la clave de vínculo de ese código.',
    importPlanErrUnverified: 'No se pudo verificar la firma o el cifrado del código.',
    importPlanErrEmpty: 'El código no contiene áreas compatibles con estos apoyos.',
  },

  voiceErrors: {
    network:
      'El reconocimiento se está haciendo por internet y no hay conexión. Conecta el aparato a la red, o descarga el paquete de voz desde «Voz de la app» para que funcione sin conexión.',
    audioCapture: 'Otra aplicación está usando el micrófono. Ciérrala (o corta la llamada) y probad otra vez.',
    busy: 'El reconocedor de voz está ocupado con otra petición. Esperad un momento y probad otra vez.',
    client: 'El reconocedor de voz del sistema no pudo atender la petición. Probad otra vez; si sigue, reiniciad el aparato.',
    languageNotSupported:
      'El reconocedor del sistema no tiene esta lengua. Descarga su paquete de voz desde «Voz de la app», o cambia de variedad en esa misma tarjeta.',
    serviceNotAllowed: 'El sistema no permite a la app usar el reconocimiento de voz. Revisa los permisos en Ajustes.',
    unknown: (code: string): string => `No se pudo escuchar (${code || 'motivo desconocido'}).`,
    asrUnavailable: 'El reconocimiento de voz no está disponible en este dispositivo.',
    micPermissionNeeded: 'Concede el permiso de micrófono para jugar con la voz.',
    micPermissionError: 'No se pudo pedir el permiso de micrófono.',
  },

  homeRoutine: {
    kicker: 'práctica en casa',
    title: 'Rutina de hoy',
    subtitle: 'Pasos breves de 5–10 minutos, ideas sin pantalla y fichas A4.',
    tabs: { today: 'Hoy (5–10 min)', micro: 'Sin pantalla', print: 'Fichas A4' },
    todayPlanTitle: 'Según lo recomendado para esta semana',
    todayNoPlanTitle: 'Propuesta suave de 5–10 minutos',
    todayNoPlanSub: 'Sin pauta activa aún: elegimos 3 bloques tranquilos para practicar hoy.',
    todayStepsLead: '2 o 3 actividades breves con una pausa corporal de 30 s en medio:',
    startStepBtn: 'Empezar',
    tprPauseTitle: 'Pausa activa TPR (30 s)',
    tprPauseBody: 'Haced 3 respiraciones lentas, levantad los brazos como Lúa y volved sin prisa.',
    openMicroBtn: 'Ver micro-retos sin pantalla',
    microLead: 'Elige un momento del día (3 min reales en familia, sin pantalla).',
    microAll: 'Todos',
    microMoments: { bano: 'Baño', merienda: 'Merienda', paseo: 'Paseo', cuento: 'Cuento', juego: 'Juego libre' },
    microGoalLbl: 'Qué trabajáis:',
    microSayLbl: 'Qué decir:',
    microAvoidLbl: 'Qué evitar:',
    microMarkBtn: 'Hecho hoy',
    microDoneBtn: 'Hecho hoy ✓',
    microWeekCount: (n: number): string => `${n} ${n === 1 ? 'reto' : 'retos'} esta semana`,
    printLead: 'Hojas A4 listas para compartir o imprimir desde el móvil.',
    printMemTitle: 'Memorama recortable de Lúa',
    printMemSub: '16 tarjetas (8 parejas) con animales e instrumentos musicales.',
    printSeqTitle: 'Secuencias «Primero / Después / Final»',
    printSeqSub: 'Tiras de 4 viñetas para recortar, ordenar y contar en voz alta.',
    printMonTitle: 'Pautas Montessori b/d y p/q',
    printMonSub: 'Guías numeradas del 1 al 6 para repasar primero con el dedo.',
    printShareBtn: 'Compartir ficha A4 (HTML)',
    academyMicroTitle: 'Micro-retos cotidianos sin pantalla',
    academyMicroSub: '24 ideas de 3 minutos para el baño, la merienda, el paseo o el cuento.',
  },
};

// Tipo que debe cumplir CUALQUIER catálogo, derivado del castellano. Sin
// `as const` a propósito: los literales ensanchan a `string`, porque el inglés
// no dice lo mismo, dice lo equivalente. Lo que sí se hereda —y es el punto—
// son las CLAVES y las FIRMAS de las funciones.
export type UiStrings = typeof ES;
