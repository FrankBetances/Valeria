// ============================================================================
// Valeria+ · Academy — Metadatos de dominio y reglas de gamificación por silo
// Módulo PURO (sin estado ni efectos). Fuente única de verdad para:
//   · Identidad visual de cada dominio (acentos de alto contraste).
//   · Escala de niveles POR DOMINIO (nombres específicos, p. ej. "Experto en
//     Hipoacusia" / "Hearing Loss Expert").
//   · Catálogo de insignias (milestones genéricos, namespaced por dominio).
//   · Mapeo Ficha de Registro (`patologia`) → dominio principal activo, usado
//     por la migración silenciosa y por el Feed de Prioridad.
// ============================================================================
import type { BlockIconName } from '../ValeriaBlockIcons';
import type { UiLang } from '../valeriaUiLang';
import { AcademyBadge, AcademyDomain } from './academyTypes';

// Orden canónico de presentación en el hub.
export const ACADEMY_DOMAINS: AcademyDomain[] = [
  'lenguaje', 'mitos', 'hipoacusia', 'dislalias', 'dislexia', 'tea', 'signos',
];

export interface AcademyDomainMeta {
  id: AcademyDomain;
  label: string;        // etiqueta larga de la tarjeta
  short: string;        // etiqueta corta (chips, feed)
  icon: BlockIconName;  // icono del set propio (ValeriaBlockIcons)
  accentBg: string;     // fondo de acento (alto contraste con accentFg)
  accentFg: string;     // color de acento del dominio
  blurb: string;        // subtítulo de la tarjeta
  levelNames: string[]; // 5 peldaños; el último es el título "experto" del dominio
}

// 'mitos' va SEGUNDO a propósito: es la sección que responde a lo que la
// familia ya trae oído de casa ("ya hablará", "lo confunden dos idiomas", "eso
// es vagancia"). Dejarla al final la escondía bajo seis tarjetas justo para
// quien más falta le hace leerla antes de empezar nada.
// Acentos de alto contraste, uno por dominio, para distinguir los silos de un
// vistazo sin depender de imágenes de red.
export const DOMAIN_META_ES: Record<AcademyDomain, AcademyDomainMeta> = {
  lenguaje: {
    id: 'lenguaje',
    label: 'Lenguaje',
    short: 'Lenguaje',
    icon: 'language',
    accentBg: '#e0edff',
    accentFg: '#3b6fd4',
    blurb: 'Cómo aprenden a hablar, el porqué del TPR y qué vicios evitar.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en Lenguaje'],
  },
  mitos: {
    id: 'mitos',
    label: 'Mitos y verdades',
    short: 'Mitos',
    icon: 'zoom',
    accentBg: '#ffe9e4',
    accentFg: '#cf4b39',
    blurb: '¿Mito o realidad? Lo que se dice del habla, el autismo y la dislexia.',
    levelNames: ['Curioso', 'Preguntón', 'Detective', 'Cazamitos', 'Experto en Mitos'],
  },
  hipoacusia: {
    id: 'hipoacusia',
    label: 'Hipoacusia / Sordera',
    short: 'Hipoacusia',
    icon: 'hearing',
    accentBg: '#e5f0fb',
    accentFg: '#1f6fb2',
    blurb: 'Qué es la sordera, su abordaje y el manejo de los dispositivos.',
    levelNames: ['Novato', 'Iniciado', 'Práctico', 'Avanzado', 'Experto en Hipoacusia'],
  },
  dislalias: {
    id: 'dislalias',
    label: 'Dislalias',
    short: 'Dislalias',
    icon: 'mic',
    accentBg: '#fdeef2',
    accentFg: '#c2477e',
    blurb: 'Puntos de articulación y práctica de los sonidos difíciles.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en Dislalias'],
  },
  dislexia: {
    id: 'dislexia',
    label: 'Dislexia',
    short: 'Dislexia',
    icon: 'dyslexia',
    accentBg: '#fff1dc',
    accentFg: '#d98a1f',
    blurb: 'Conciencia fonológica y apoyo a la lectura emergente.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en Dislexia'],
  },
  tea: {
    id: 'tea',
    label: 'TEA',
    short: 'TEA',
    icon: 'autism',
    accentBg: '#e9f7ee',
    accentFg: '#2e9e5b',
    blurb: 'Comunicación, anticipación y regulación en el espectro autista.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en TEA'],
  },
  signos: {
    id: 'signos',
    label: 'Lengua de Signos Española (LSE)',
    short: 'LSE',
    icon: 'gesture',
    accentBg: '#efe9fd',
    accentFg: '#6d4ac2',
    blurb: 'Qué es la LSE, por qué no frena el habla y los primeros signos útiles.',
    levelNames: ['Novato', 'Iniciado', 'Practicante', 'Avanzado', 'Experto en LSE'],
  },
};

export const DOMAIN_META_EN: Record<AcademyDomain, AcademyDomainMeta> = {
  lenguaje: {
    id: 'lenguaje',
    label: 'Language',
    short: 'Language',
    icon: 'language',
    accentBg: '#e0edff',
    accentFg: '#3b6fd4',
    blurb: 'How children learn to talk, the role of TPR, and habits to avoid.',
    levelNames: ['Novice', 'Companion', 'Guide', 'Mentor', 'Language Expert'],
  },
  mitos: {
    id: 'mitos',
    label: 'Myths & facts',
    short: 'Myths',
    icon: 'zoom',
    accentBg: '#ffe9e4',
    accentFg: '#cf4b39',
    blurb: 'Myth or fact? Common beliefs about speech, autism, and dyslexia.',
    levelNames: ['Curious', 'Questioner', 'Detective', 'Mythbuster', 'Myths Expert'],
  },
  hipoacusia: {
    id: 'hipoacusia',
    label: 'Hearing loss / Deafness',
    short: 'Hearing',
    icon: 'hearing',
    accentBg: '#e5f0fb',
    accentFg: '#1f6fb2',
    blurb: 'Understanding hearing loss, intervention approaches, and managing devices.',
    levelNames: ['Novice', 'Initiate', 'Practitioner', 'Advanced', 'Hearing Loss Expert'],
  },
  dislalias: {
    id: 'dislalias',
    label: 'Articulation (speech sounds)',
    short: 'Speech',
    icon: 'mic',
    accentBg: '#fdeef2',
    accentFg: '#c2477e',
    blurb: 'Placement of articulation and practicing challenging speech sounds.',
    levelNames: ['Novice', 'Companion', 'Guide', 'Mentor', 'Articulation Expert'],
  },
  dislexia: {
    id: 'dislexia',
    label: 'Dyslexia',
    short: 'Dyslexia',
    icon: 'dyslexia',
    accentBg: '#fff1dc',
    accentFg: '#d98a1f',
    blurb: 'Phonological awareness and supporting emergent reading.',
    levelNames: ['Novice', 'Companion', 'Guide', 'Mentor', 'Dyslexia Expert'],
  },
  tea: {
    id: 'tea',
    label: 'Autism (ASD)',
    short: 'ASD',
    icon: 'autism',
    accentBg: '#e9f7ee',
    accentFg: '#2e9e5b',
    blurb: 'Communication, anticipation, and emotional regulation on the autism spectrum.',
    levelNames: ['Novice', 'Companion', 'Guide', 'Mentor', 'Autism Expert'],
  },
  signos: {
    id: 'signos',
    label: 'Sign language (ASL/LSE)',
    short: 'Signs',
    icon: 'gesture',
    accentBg: '#efe9fd',
    accentFg: '#6d4ac2',
    blurb: 'What sign language is, why it supports speech, and first useful signs.',
    levelNames: ['Novice', 'Initiate', 'Practitioner', 'Advanced', 'Signing Expert'],
  },
};

export const DOMAIN_META_CA: Record<AcademyDomain, AcademyDomainMeta> = {
  lenguaje: {
    id: 'lenguaje',
    label: 'Llenguatge',
    short: 'Llenguatge',
    icon: 'language',
    accentBg: '#e0edff',
    accentFg: '#3b6fd4',
    blurb: 'Com aprenen a parlar, el perquè del TPR i quins vicis cal evitar.',
    levelNames: ['Novell', 'Company', 'Guia', 'Mentor', 'Expert en llenguatge'],
  },
  mitos: {
    id: 'mitos',
    label: 'Mites i veritats',
    short: 'Mites',
    icon: 'zoom',
    accentBg: '#ffe9e4',
    accentFg: '#cf4b39',
    blurb: 'Mite o realitat? El que es diu de la parla, l\'autisme i la dislèxia.',
    levelNames: ['Curiós', 'Preguntaire', 'Detectiu', 'Caçamites', 'Expert en mites'],
  },
  hipoacusia: {
    id: 'hipoacusia',
    label: 'Hipoacúsia / Sordesa',
    short: 'Audició',
    icon: 'hearing',
    accentBg: '#e5f0fb',
    accentFg: '#1f6fb2',
    blurb: 'Què és la sordesa, com s\'aborda i com es gestionen els aparells.',
    levelNames: ['Novell', 'Iniciat', 'Practicant', 'Avançat', 'Expert en hipoacúsia'],
  },
  dislalias: {
    id: 'dislalias',
    label: 'Dislàlies (sons de la parla)',
    short: 'Parla',
    icon: 'mic',
    accentBg: '#fdeef2',
    accentFg: '#c2477e',
    blurb: 'On es col·loca cada so i com practicar els que costen més.',
    levelNames: ['Novell', 'Company', 'Guia', 'Mentor', 'Expert en dislàlies'],
  },
  dislexia: {
    id: 'dislexia',
    label: 'Dislèxia',
    short: 'Dislèxia',
    icon: 'dyslexia',
    accentBg: '#fff1dc',
    accentFg: '#d98a1f',
    blurb: 'Consciència fonològica i acompanyament de la lectura que comença.',
    levelNames: ['Novell', 'Company', 'Guia', 'Mentor', 'Expert en dislèxia'],
  },
  tea: {
    id: 'tea',
    label: 'Autisme (TEA)',
    short: 'TEA',
    icon: 'autism',
    accentBg: '#e9f7ee',
    accentFg: '#2e9e5b',
    blurb: 'Comunicació, anticipació i regulació emocional a l\'espectre autista.',
    levelNames: ['Novell', 'Company', 'Guia', 'Mentor', 'Expert en autisme'],
  },
  signos: {
    id: 'signos',
    label: 'Llengua de signes (LSC/LSE)',
    short: 'Signes',
    icon: 'gesture',
    accentBg: '#efe9fd',
    accentFg: '#6d4ac2',
    blurb: 'Què és la llengua de signes, per què ajuda a parlar i primers signes útils.',
    levelNames: ['Novell', 'Iniciat', 'Practicant', 'Avançat', 'Expert en signes'],
  },
};

// Galego (set/2026). Estas son las ETIQUETAS de los seis dominios, no las
// cápsulas: el temario sigue sirviéndose en castellano y la pantalla lo avisa
// (src/i18n/uiLangFallback). Traducir la etiqueta y no el temario es lo que ese
// registro existe para declarar; dejar la etiqueta en castellano sería el
// defecto contrario, la cabecera en una lengua y la lista en otra.
export const DOMAIN_META_GL: Record<AcademyDomain, AcademyDomainMeta> = {
  lenguaje: {
    id: 'lenguaje',
    label: 'Linguaxe',
    short: 'Linguaxe',
    icon: 'language',
    accentBg: '#e0edff',
    accentFg: '#3b6fd4',
    blurb: 'Como aprenden a falar, o porqué do TPR e que vicios evitar.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en Linguaxe'],
  },
  mitos: {
    id: 'mitos',
    label: 'Mitos e verdades',
    short: 'Mitos',
    icon: 'zoom',
    accentBg: '#ffe9e4',
    accentFg: '#cf4b39',
    blurb: 'Mito ou realidade? O que se di da fala, o autismo e a dislexia.',
    levelNames: ['Curioso', 'Preguntón', 'Detective', 'Cazamitos', 'Experto en Mitos'],
  },
  hipoacusia: {
    id: 'hipoacusia',
    label: 'Hipoacusia / Xordeira',
    short: 'Hipoacusia',
    icon: 'hearing',
    accentBg: '#e5f0fb',
    accentFg: '#1f6fb2',
    blurb: 'Que é a xordeira, o seu abordaxe e o manexo dos dispositivos.',
    levelNames: ['Novato', 'Iniciado', 'Práctico', 'Avanzado', 'Experto en Hipoacusia'],
  },
  dislalias: {
    id: 'dislalias',
    label: 'Dislalias',
    short: 'Dislalias',
    icon: 'mic',
    accentBg: '#fdeef2',
    accentFg: '#c2477e',
    blurb: 'Puntos de articulación e práctica dos sons difíciles.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en Dislalias'],
  },
  dislexia: {
    id: 'dislexia',
    label: 'Dislexia',
    short: 'Dislexia',
    icon: 'dyslexia',
    accentBg: '#fff1dc',
    accentFg: '#d98a1f',
    blurb: 'Conciencia fonolóxica e apoio á lectura emerxente.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en Dislexia'],
  },
  tea: {
    id: 'tea',
    label: 'TEA',
    short: 'TEA',
    icon: 'autism',
    accentBg: '#e9f7ee',
    accentFg: '#2e9e5b',
    blurb: 'Comunicación, anticipación e regulación no espectro autista.',
    levelNames: ['Novato', 'Acompañante', 'Guía', 'Mentor', 'Experto en TEA'],
  },
  signos: {
    id: 'signos',
    label: 'Lingua de Signos Española (LSE)',
    short: 'LSE',
    icon: 'gesture',
    accentBg: '#efe9fd',
    accentFg: '#6d4ac2',
    blurb: 'Que é a LSE, por que non frea a fala e os primeiros signos útiles.',
    levelNames: ['Novato', 'Iniciado', 'Practicante', 'Avanzado', 'Experto en LSE'],
  },
};

// Selector por TABLA (ver la nota de valeriaExerciseMeta): con cuatro idiomas
// de interfaz, un ternario `lang === 'en' ? EN : ES` devuelve castellano para
// el catalán o el galego sin que el typecheck se entere.
// ── Dominio «En el aula» (Modo aula, P8) ────────────────────────────────────
// VIRTUAL: no es un `AcademyDomain` ni tiene silo propio de XP. Solo reúne,
// ordenadas para quien enseña, las cápsulas que ya existen de TEA, dislexia,
// hipoacusia (sus guías de dispositivos, que abren la hoja de Hipoacusia) y
// signos. Sin contenido clínico nuevo: cada cápsula suma su XP en su dominio de
// siempre. Se abre desde el Hub del aula (`Academy { dominio: 'aula' }`); el
// hub de Academy de las familias no cambia.
export const AULA_DOMAINS: AcademyDomain[] = ['tea', 'dislexia', 'hipoacusia', 'signos'];

export interface AulaDomainMeta { label: string; blurb: string; icon: BlockIconName; accentBg: string; accentFg: string }
const AULA_ACCENT = { icon: 'tabAcademy' as BlockIconName, accentBg: '#fff1e6', accentFg: '#b4400a' };
export const AULA_DOMAIN_META: Record<UiLang, AulaDomainMeta> = {
  es: { ...AULA_ACCENT, label: 'En el aula', blurb: 'TEA, dislexia, hipoacusia y signos para quien enseña.' },
  gl: { ...AULA_ACCENT, label: 'Na aula', blurb: 'TEA, dislexia, hipoacusia e signos para quen ensina.' },
  en: { ...AULA_ACCENT, label: 'In the classroom', blurb: 'Autism, dyslexia, hearing loss and signs for teachers.' },
  ca: { ...AULA_ACCENT, label: 'A l\'aula', blurb: 'Autisme, dislèxia, hipoacúsia i signes per a qui ensenya.' },
};
export const aulaDomainMetaFor = (lang: UiLang = 'es'): AulaDomainMeta => AULA_DOMAIN_META[lang];

const byLang = <T,>(t: Record<UiLang, T>, lang: UiLang): T => t[lang];

export const domainMetaFor = (domain: AcademyDomain, lang: UiLang = 'es'): AcademyDomainMeta =>
  byLang({ es: DOMAIN_META_ES, en: DOMAIN_META_EN, ca: DOMAIN_META_CA, gl: DOMAIN_META_GL }, lang)[domain];

export const allDomainMetaFor = (lang: UiLang = 'es'): Record<AcademyDomain, AcademyDomainMeta> =>
  byLang({ es: DOMAIN_META_ES, en: DOMAIN_META_EN, ca: DOMAIN_META_CA, gl: DOMAIN_META_GL }, lang);

// Compatibilidad retroactiva: DOMAIN_META estático
export const DOMAIN_META: Record<AcademyDomain, AcademyDomainMeta> = DOMAIN_META_ES;

// --- Escala de niveles (idéntica pendiente en todos los silos) --------------
export const ACADEMY_XP_PER_LEVEL = 60;

export const domainLevelFor = (xp: number): number =>
  Math.floor(Math.max(0, xp) / ACADEMY_XP_PER_LEVEL) + 1;

export const domainLevelName = (domain: AcademyDomain, level: number, lang: UiLang = 'es'): string => {
  const meta = domainMetaFor(domain, lang);
  const names = meta.levelNames;
  return names[Math.min(Math.max(level - 1, 0), names.length - 1)];
};

// --- Catálogo de insignias (milestones genéricos por dominio) ---------------
export interface AcademyBadgeDef {
  key: 'primeraCapsula' | 'mitad' | 'graduado' | 'perfecto';
  icon: BlockIconName;
  name: string;
  desc: string;
}

export const DOMAIN_BADGE_DEFS_ES: AcademyBadgeDef[] = [
  { key: 'primeraCapsula', icon: 'check', name: 'Primer paso',   desc: 'Completa tu primera cápsula del dominio.' },
  { key: 'mitad',          icon: 'chart', name: 'A medio camino', desc: 'Completa la mitad del dominio.' },
  { key: 'graduado',       icon: 'tabAcademy', name: 'Dominio experto', desc: 'Completa todo el dominio.' },
  { key: 'perfecto',       icon: 'level', name: 'Sin fallos',     desc: 'Aprueba una cápsula sin ningún error.' },
];

export const DOMAIN_BADGE_DEFS_EN: AcademyBadgeDef[] = [
  { key: 'primeraCapsula', icon: 'check', name: 'First step',   desc: 'Complete your first capsule in this domain.' },
  { key: 'mitad',          icon: 'chart', name: 'Halfway there', desc: 'Complete half of this domain.' },
  { key: 'graduado',       icon: 'tabAcademy', name: 'Domain expert', desc: 'Complete all capsules in this domain.' },
  { key: 'perfecto',       icon: 'level', name: 'Flawless',     desc: 'Pass a capsule quiz with zero errors.' },
];

export const DOMAIN_BADGE_DEFS_CA: AcademyBadgeDef[] = [
  { key: 'primeraCapsula', icon: 'check', name: 'Primer pas',   desc: 'Completa la teva primera càpsula del domini.' },
  { key: 'mitad',          icon: 'chart', name: 'A mig camí',    desc: 'Completa la meitat del domini.' },
  { key: 'graduado',       icon: 'tabAcademy', name: 'Domini expert', desc: 'Completa tot el domini.' },
  { key: 'perfecto',       icon: 'level', name: 'Sense errades', desc: 'Aprova una càpsula sense cap error.' },
];

export const DOMAIN_BADGE_DEFS_GL: AcademyBadgeDef[] = [
  { key: 'primeraCapsula', icon: 'check', name: 'Primeiro paso',  desc: 'Completa a túa primeira cápsula do dominio.' },
  { key: 'mitad',          icon: 'chart', name: 'A medio camiño', desc: 'Completa a metade do dominio.' },
  { key: 'graduado',       icon: 'tabAcademy', name: 'Dominio experto', desc: 'Completa todo o dominio.' },
  { key: 'perfecto',       icon: 'level', name: 'Sen fallos',     desc: 'Aproba unha cápsula sen ningún erro.' },
];

export const badgeDefsFor = (lang: UiLang = 'es'): AcademyBadgeDef[] =>
  byLang({ es: DOMAIN_BADGE_DEFS_ES, en: DOMAIN_BADGE_DEFS_EN, ca: DOMAIN_BADGE_DEFS_CA, gl: DOMAIN_BADGE_DEFS_GL }, lang);

// Se namespacea con el id del dominio → "hipoacusia:graduado". Cada silo
// mantiene su propio array; nunca se comparten entre dominios.
export const DOMAIN_BADGE_DEFS: AcademyBadgeDef[] = DOMAIN_BADGE_DEFS_ES;

export const badgeId = (domain: AcademyDomain, key: AcademyBadgeDef['key']): string =>
  `${domain}:${key}`;

// Resuelve un id de insignia namespaced → descriptor completo para la UI.
export const badgeFromId = (id: string, lang: UiLang = 'es'): AcademyBadge | null => {
  const [domain, key] = id.split(':');
  const meta = domainMetaFor(domain as AcademyDomain, lang);
  const defs = badgeDefsFor(lang);
  const def = defs.find((b) => b.key === key);
  if (!meta || !def) return null;
  return { id, icon: def.icon, name: `${def.name} · ${meta.short}`, desc: def.desc };
};

// --- Mapeo Ficha de Registro → dominio principal activo ---------------------
// La Ficha guarda UN `patologia` de una lista cerrada. Lo traducimos al dominio
// silo correspondiente. Reutiliza el criterio de ValeriaBlockListScreen
// (regex de dispositivo auditivo). Por defecto: Lenguaje.
export const domainFromPatologia = (patologia?: string | null): AcademyDomain => {
  const p = (patologia ?? '').trim();
  if (!p) return 'lenguaje';
  // 'Trastorno Específico del Lenguaje', 'Retraso Simple del Lenguaje', 'Otros'…
  if (/hipoacusia|audífono|audifono|hearing|implant|implante coclear|sordera|coclear/i.test(p)) return 'hipoacusia';
  if (/tea|espectro autista|autis|asd/i.test(p)) return 'tea';
  if (/dislalia|speech|articulation/i.test(p)) return 'dislalias';
  if (/dislexia|dyslexia|lectura|reading/i.test(p)) return 'dislexia';
  return 'lenguaje';
};
