// ============================================================================
// Valeria+ · Cartera del profesional (1/12/2026)
//
// Un aparato, pacientes sin límite. De cada paciente la cartera guarda SOLO
// alias y edad (decisión de Frank): ni fecha de nacimiento, ni número de historia clínica, ni
// contacto, ni diagnóstico. Lo demás es del vínculo (clave compartida y clave
// pública de la familia), de la pauta que el profesional fija y de los
// informes que la familia le devuelve.
//
//   · Alta: el profesional ESCANEA el QR de vínculo de la familia (sin ficha
//     ni paciente activo en este aparato), o añade sin vínculo y vincula luego
//     enseñando su propio QR.
//   · Pase de consulta (`VALERIA-PASE1:`): un solo código con módulos, veces a
//     la semana, fecha de revisión y nota para la familia.
//   · Informe de la familia (`VALERIA-INFORME1:`): se busca el paciente por el
//     `pidHash` del código; no hay que elegirlo antes.
//
// La `linkKey` de cada paciente va en el almacén seguro (`LINK_SK_PREFIX`),
// igual que en el seguimiento de la familia. Todo cifrado en reposo.
// ============================================================================
import { STORAGE_KEYS } from './valeriaTheme';
import {
  randomBytes, randomHex, bytesToB64Url, b64UrlToBytes, getSecureItem, setSecureItem, deleteSecureItem,
} from './valeriaCrypto';
import {
  FOLLOW_AREAS, FollowArea, LINK_SK_PREFIX, MAX_QR_CHARS, NOTE_URL_PREFIX, currentPro, ensureProSigningKeys,
  finishLinkCode, parseLinkCode, readEnc, withLock, writeEnc,
} from './valeriaFollowUp';
import {
  InformeWeek, PASE_NOTE_MAX, buildPase, openInforme, parseEnvelope, verifyEnvelope, weekPercent,
} from './valeriaCarteraCodec';
import {
  AmbitoPractica, PortableSupports, encodeApoyosCode, hasPortableSupports, sanitizePortableSupports,
} from './valeriaApoyosCodec';
import type { AulaReturnPayload } from './valeriaAulaReturnCodec';

export { MAX_QR_CHARS };
export type { AmbitoPractica, PortableSupports, AulaReturnPayload };

export const CARTERA_KEY = STORAGE_KEYS.cartera;
export const CARTERA_PLANTILLAS_KEY = STORAGE_KEYS.carteraPlantillas;
export const CARTERA_NOTAS_KEY = STORAGE_KEYS.carteraNotas;
export const ALIAS_MAX = 40;
export const EDAD_MAX = 12;
const MAX_INFORMES = 26;
const MAX_PASES = 50;
const MAX_CUSTOM_PLANTILLAS = 15;
const MAX_CONSULTATION_NOTES = 30;
const CONSULTATION_NOTE_MAX = 400;

export interface CarteraPauta {
  /** Veces por semana de cada módulo (0-14). */
  c: Partial<Record<FollowArea, number>>;
  /** Ámbito opcional por módulo ('C' Casa, 'A' Aula; omitido = 'CA' ambos). */
  a?: Partial<Record<FollowArea, AmbitoPractica>>;
  /** Apoyos portables asociados opcionalmente al pase. */
  p?: PortableSupports;
  /** Próxima revisión AAAA-MM-DD, o ''. */
  r: string;
  /** Nota para la familia. */
  n: string;
  /** Cuándo se guardó (ISO). */
  t: string;
}

export interface InformeRecord {
  i: string;
  /** Cuándo lo firmó la familia (ISO). */
  t: string;
  since: string;
  weeks: InformeWeek[];
  /** Nota de la familia. */
  n: string;
  /** Ids de notas del profesional que la familia tiene. */
  l: string[];
  /** Hasta 3 bloques/contrastes con más apoyo necesario. */
  top?: string[];
  /** Resumen compacto del último Test de Ling. */
  ling?: string;
  /** Resumen compacto de aula adjuntado con permiso familiar (cero PII). */
  aula?: Omit<AulaReturnPayload, 'version'>;
}

/** Lo único que la cartera guarda de cada paciente. El gate `check-cartera.js (d)` impide añadir identidad. */
export interface CarteraEntry {
  id: string;
  alias: string;
  edad: string;
  /** '' mientras no hay vínculo. */
  pidHash: string;
  /** Clave pública de la familia; '' hasta que escanea nuestro QR y manda su primer informe. */
  familyPubKey: string;
  /** Cuándo se vinculó (ISO), o ''. */
  vinculado: string;
  pauta?: CarteraPauta;
  pases: Array<{ i: string; t: string }>;
  informes: InformeRecord[];
  creado: string;
}

export const CARTERA_ENTRY_FIELDS: readonly string[] = [
  'id', 'alias', 'edad', 'pidHash', 'familyPubKey', 'vinculado', 'pauta', 'pases', 'informes', 'creado',
];

const cleanAlias = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, ALIAS_MAX) : '');
const cleanEdad = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, EDAD_MAX) : '');

// ---- Almacén ----------------------------------------------------------------

export async function listCartera(): Promise<CarteraEntry[]> {
  const list = await readEnc<CarteraEntry[]>(CARTERA_KEY, []);
  return Array.isArray(list) ? list : [];
}

export async function getCarteraEntry(id: string): Promise<CarteraEntry | null> {
  return (await listCartera()).find((e) => e.id === id) ?? null;
}

async function mutate<R>(fn: (list: CarteraEntry[]) => { save: boolean; result: R }): Promise<{ saved: boolean; result: R }> {
  return withLock(CARTERA_KEY, async () => {
    const list = await listCartera();
    const out = fn(list);
    if (!out.save) return { saved: true, result: out.result };
    return { saved: await writeEnc(CARTERA_KEY, list), result: out.result };
  });
}

const newEntry = (alias: string, edad: string): CarteraEntry => ({
  id: randomHex(6),
  alias: cleanAlias(alias),
  edad: cleanEdad(edad),
  pidHash: '',
  familyPubKey: '',
  vinculado: '',
  pases: [],
  informes: [],
  creado: new Date().toISOString(),
});

// ---- Alta -------------------------------------------------------------------

/** Añade un paciente sin vínculo (se vincula después enseñando el QR del profesional). */
export async function addPatientUnlinked(d: { alias: string; edad: string }): Promise<{ ok: boolean; entry?: CarteraEntry }> {
  const entry = newEntry(d.alias, d.edad);
  const { saved } = await mutate((list) => { list.push(entry); return { save: true, result: null }; });
  return saved ? { ok: true, entry } : { ok: false };
}

/**
 * Alta por escaneo del QR de la familia (`VALERIA-VINCULO1:`). No hace falta
 * paciente activo ni ficha en este aparato. Si ese `pidHash` ya está en la
 * cartera no se duplica: se actualizan la clave y la clave pública.
 */
export async function addPatientFromLinkCode(raw: string, d: { alias: string; edad: string }): Promise<
  | { ok: true; entry: CarteraEntry; duplicate: boolean }
  | { ok: false; reason: 'bad_format' | 'not_family' | 'save_error' }
> {
  const link = parseLinkCode(raw);
  if (!link) return { ok: false, reason: 'bad_format' };
  // La cartera verifica los informes con la clave de la familia: un vínculo
  // firmado por otro profesional no sirve para esto.
  if (link.role !== 'family') return { ok: false, reason: 'not_family' };
  if (!(await setSecureItem(`${LINK_SK_PREFIX}${link.pidHash}`, link.linkKey))) return { ok: false, reason: 'save_error' };

  const { saved, result } = await mutate((list) => {
    const found = list.find((e) => e.pidHash === link.pidHash);
    if (found) {
      found.familyPubKey = link.pubKey;
      if (!found.vinculado) found.vinculado = new Date().toISOString();
      return { save: true, result: { entry: found, duplicate: true } };
    }
    const entry = newEntry(d.alias, d.edad);
    entry.pidHash = link.pidHash;
    entry.familyPubKey = link.pubKey;
    entry.vinculado = new Date().toISOString();
    list.push(entry);
    return { save: true, result: { entry, duplicate: false } };
  });
  return saved ? { ok: true, ...result } : { ok: false, reason: 'save_error' };
}

/**
 * QR de vínculo del profesional para un paciente que aún no está vinculado:
 * crea el `pidHash` y la clave compartida y devuelve un `VALERIA-VINCULO1:`
 * firmado con la identidad del profesional. La familia lo escanea desde su
 * Seguimiento. Si el paciente ya tenía vínculo, devuelve el mismo.
 */
export async function createProLinkCode(id: string): Promise<{
  ok: boolean; code?: string; qrOk?: boolean; reason?: 'no_pro' | 'not_found' | 'save_error';
}> {
  const pro = currentPro();
  if (!pro) return { ok: false, reason: 'no_pro' };
  const keys = await ensureProSigningKeys(pro);
  const pubKey = keys.pro.pubKey!;

  const { saved, result } = await mutate((list) => {
    const e = list.find((x) => x.id === id);
    if (!e) return { save: false, result: null as string | null };
    if (!e.pidHash) {
      e.pidHash = bytesToB64Url(randomBytes(16));
      e.vinculado = new Date().toISOString();
    }
    return { save: true, result: e.pidHash };
  });
  if (!result) return { ok: false, reason: 'not_found' };
  if (!saved) return { ok: false, reason: 'save_error' };

  let rawKey = await getSecureItem(`${LINK_SK_PREFIX}${result}`);
  if (!rawKey || b64UrlToBytes(rawKey).length !== 32) {
    rawKey = bytesToB64Url(randomBytes(32));
    if (!(await setSecureItem(`${LINK_SK_PREFIX}${result}`, rawKey))) return { ok: false, reason: 'save_error' };
  }
  const out = finishLinkCode({
    pidHash: result, linkKey: b64UrlToBytes(rawKey), pubKey, name: keys.pro.name, role: keys.pro.role, centre: keys.pro.centre,
  });
  return { ok: true, code: out.code, qrOk: out.qrOk };
}

// ---- Edición ----------------------------------------------------------------

export async function updatePatientIdentity(id: string, d: { alias: string; edad: string }): Promise<boolean> {
  const { saved, result } = await mutate((list) => {
    const e = list.find((x) => x.id === id);
    if (!e) return { save: false, result: false };
    e.alias = cleanAlias(d.alias);
    e.edad = cleanEdad(d.edad);
    return { save: true, result: true };
  });
  return saved && result;
}

export async function removeFromCartera(id: string): Promise<boolean> {
  const { saved, result } = await mutate((list) => {
    const idx = list.findIndex((x) => x.id === id);
    if (idx < 0) return { save: false, result: null as string | null };
    const [gone] = list.splice(idx, 1);
    return { save: true, result: gone.pidHash };
  });
  if (!saved) return false;
  if (result) await deleteSecureItem(`${LINK_SK_PREFIX}${result}`);
  await clearConsultationNotesForEntry(id);
  await withLock(STORAGE_KEYS.objetivosCartera, async () => {
    const mapa = await readEnc<Record<string, unknown>>(STORAGE_KEYS.objetivosCartera, {});
    if (!mapa || !(id in mapa)) return;
    const { [id]: _fuera, ...resto } = mapa;
    await writeEnc(STORAGE_KEYS.objetivosCartera, resto);
  });
  return true;
}

const cleanCounts = (c: Partial<Record<FollowArea, number>>): Partial<Record<FollowArea, number>> => {
  const out: Partial<Record<FollowArea, number>> = {};
  for (const a of FOLLOW_AREAS) {
    const v = Math.max(0, Math.min(14, Math.round(Number(c[a] ?? 0))));
    if (v > 0) out[a] = v;
  }
  return out;
};

const cleanAmbitos = (
  counts: Partial<Record<FollowArea, number>>,
  ambitos?: Partial<Record<FollowArea, AmbitoPractica>>,
): Partial<Record<FollowArea, AmbitoPractica>> => {
  const out: Partial<Record<FollowArea, AmbitoPractica>> = {};
  if (!ambitos) return out;
  for (const a of FOLLOW_AREAS) {
    if ((counts[a] ?? 0) <= 0) continue;
    const sc = ambitos[a];
    if (sc === 'C' || sc === 'A') out[a] = sc;
  }
  return out;
};

export async function savePauta(id: string, d: {
  c: Partial<Record<FollowArea, number>>;
  a?: Partial<Record<FollowArea, AmbitoPractica>>;
  p?: PortableSupports;
  r: string;
  n: string;
}): Promise<boolean> {
  const counts = cleanCounts(d.c);
  const ambitos = cleanAmbitos(counts, d.a);
  const apoyos = d.p ? sanitizePortableSupports(d.p) : null;
  const pauta: CarteraPauta = {
    c: counts,
    ...(Object.keys(ambitos).length ? { a: ambitos } : {}),
    ...(apoyos ? { p: apoyos } : {}),
    r: /^\d{4}-\d{2}-\d{2}$/.test(d.r) ? d.r : '',
    n: d.n.trim().slice(0, PASE_NOTE_MAX),
    t: new Date().toISOString(),
  };
  const { saved, result } = await mutate((list) => {
    const e = list.find((x) => x.id === id);
    if (!e) return { save: false, result: false };
    e.pauta = pauta;
    return { save: true, result: true };
  });
  return saved && result;
}

/** Genera un código independiente `VALERIA-APOYOS1:` (cero PII) desde la pauta del perfil. */
export function exportCarteraApoyosCode(supports: PortableSupports):
  | { ok: true; code: string; qrOk: boolean; url: string }
  | { ok: false; reason: 'empty' } {
  const clean = sanitizePortableSupports(supports);
  if (!clean) return { ok: false, reason: 'empty' };
  const enc = encodeApoyosCode(clean, { origin: 'profesional', maxChars: MAX_QR_CHARS });
  if (!enc.ok) return { ok: false, reason: 'empty' };
  return { ok: true, code: enc.code, qrOk: enc.qrOk, url: `${NOTE_URL_PREFIX}${encodeURIComponent(enc.code)}` };
}

// ---- Pase de consulta -------------------------------------------------------

/** Guarda la pauta y genera el pase (`VALERIA-PASE1:`) firmado por el profesional con su sesión abierta. */
export async function generatePase(id: string, d: {
  c: Partial<Record<FollowArea, number>>;
  a?: Partial<Record<FollowArea, AmbitoPractica>>;
  p?: PortableSupports;
  r: string;
  n: string;
}): Promise<{
  ok: boolean; code?: string; url?: string; qrOk?: boolean;
  reason?: 'no_pro' | 'not_found' | 'no_link' | 'empty_plan' | 'save_error';
}> {
  const pro = currentPro();
  if (!pro) return { ok: false, reason: 'no_pro' };
  const entry = await getCarteraEntry(id);
  if (!entry) return { ok: false, reason: 'not_found' };
  if (!entry.pidHash) return { ok: false, reason: 'no_link' };
  const counts = cleanCounts(d.c);
  if (!Object.keys(counts).length) return { ok: false, reason: 'empty_plan' };
  if (!(await savePauta(id, d))) return { ok: false, reason: 'save_error' };

  const ambitos = cleanAmbitos(counts, d.a);
  const apoyos = d.p ? sanitizePortableSupports(d.p) : null;

  const rawKey = await getSecureItem(`${LINK_SK_PREFIX}${entry.pidHash}`);
  if (!rawKey || b64UrlToBytes(rawKey).length !== 32) return { ok: false, reason: 'no_link' };
  const keys = await ensureProSigningKeys(pro);

  const { code, id: paseId } = buildPase({
    pidHash: entry.pidHash,
    linkKey: b64UrlToBytes(rawKey),
    skB64: keys.skB64,
    pubKey: keys.pro.pubKey!,
    counts,
    ...(Object.keys(ambitos).length ? { ambitos } : {}),
    ...(apoyos ? { apoyos } : {}),
    review: d.r,
    note: d.n,
    name: keys.pro.name,
    role: keys.pro.role,
    centre: keys.pro.centre,
  });
  const at = new Date().toISOString();
  const { saved } = await mutate((list) => {
    const e = list.find((x) => x.id === id);
    if (!e) return { save: false, result: null };
    e.pases = [...e.pases, { i: paseId, t: at }].slice(-MAX_PASES);
    return { save: true, result: null };
  });
  if (!saved) return { ok: false, reason: 'save_error' };
  return { ok: true, code, url: `${NOTE_URL_PREFIX}${encodeURIComponent(code)}`, qrOk: code.length <= MAX_QR_CHARS };
}

// ---- Informe de la familia --------------------------------------------------

/**
 * Importa un `VALERIA-INFORME1:`. Busca la entrada por el `pidHash` del propio
 * código (no hace falta elegir paciente antes), descifra con su `linkKey`,
 * verifica la firma con la clave de la familia guardada al vincular y añade el
 * informe sin duplicarlo. Si la familia aún no tenía clave guardada (el
 * vínculo lo empezó el profesional), la primera firma válida se adopta.
 */
export async function importInformeCode(raw: string): Promise<
  | { ok: true; entry: CarteraEntry; duplicate: boolean }
  | { ok: false; reason: 'bad_format' | 'wrong_patient' | 'unverified' | 'save_error' }
> {
  const env = parseEnvelope('INFORME1', raw);
  if (!env) return { ok: false, reason: 'bad_format' };
  const entry0 = (await listCartera()).find((e) => e.pidHash === env.pidHash);
  if (!entry0) return { ok: false, reason: 'wrong_patient' };
  const rawKey = await getSecureItem(`${LINK_SK_PREFIX}${env.pidHash}`);
  if (!rawKey) return { ok: false, reason: 'wrong_patient' };

  const inner = openInforme(env, b64UrlToBytes(rawKey));
  if (!inner || !verifyEnvelope('INFORME1', env, inner.pubKey)) return { ok: false, reason: 'unverified' };
  if (entry0.familyPubKey && inner.pubKey !== entry0.familyPubKey) return { ok: false, reason: 'unverified' };

  const { saved, result } = await mutate((list) => {
    const e = list.find((x) => x.pidHash === env.pidHash);
    if (!e) return { save: false, result: null as { entry: CarteraEntry; duplicate: boolean } | null };
    if (e.informes.some((x) => x.i === inner.id)) return { save: false, result: { entry: e, duplicate: true } };
    if (!e.familyPubKey) e.familyPubKey = inner.pubKey;
    e.informes = [...e.informes, {
      i: inner.id, t: inner.at, since: inner.since, weeks: inner.weeks, n: inner.note, l: inner.read,
      ...(inner.top?.length ? { top: inner.top } : {}),
      ...(inner.ling ? { ling: inner.ling } : {}),
      ...(inner.aula ? { aula: inner.aula } : {}),
    }].sort((a, b) => a.t.localeCompare(b.t)).slice(-MAX_INFORMES);
    return { save: true, result: { entry: e, duplicate: false } };
  });
  if (!result) return { ok: false, reason: 'wrong_patient' };
  return saved ? { ok: true, ...result } : { ok: false, reason: 'save_error' };
}

// ---- Lectura: semanas, porcentajes y orden ----------------------------------

const ymdLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const mondayYmd = (now: Date): string => {
  const r = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return ymdLocal(r);
};

/** Semanas de todos los informes, una por lunes (el informe más reciente manda), de más antigua a más nueva. */
export function mergedWeeks(entry: CarteraEntry): InformeWeek[] {
  const map = new Map<string, InformeWeek>();
  for (const inf of [...entry.informes].sort((a, b) => a.t.localeCompare(b.t))) {
    for (const w of inf.weeks) map.set(w.monday, w);
  }
  return [...map.values()].sort((a, b) => a.monday.localeCompare(b.monday));
}

/** Última semana ya terminada con pauta: su lunes y el porcentaje hecho. `null` sin datos. */
export function lastCompleteWeek(entry: CarteraEntry, now: Date = new Date()): { monday: string; pct: number } | null {
  const cur = mondayYmd(now);
  const weeks = mergedWeeks(entry).filter((w) => w.monday < cur);
  for (let i = weeks.length - 1; i >= 0; i--) {
    const pct = weekPercent(weeks[i].areas);
    if (pct !== null) return { monday: weeks[i].monday, pct };
  }
  return null;
}

/** Días desde el último informe, o `null` si no hay ninguno. */
export function daysSinceLastReport(entry: CarteraEntry, now: Date = new Date()): number | null {
  const last = entry.informes[entry.informes.length - 1];
  if (!last) return null;
  const ms = now.getTime() - Date.parse(last.t);
  return Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 86_400_000)) : null;
}

export type PctTone = 'good' | 'mid' | 'low' | 'none';
export const pctTone = (pct: number | null): PctTone =>
  pct === null ? 'none' : pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'low';

/** Orden de la lista: primero quien necesita atención (sin informe, o con el porcentaje más bajo). */
export function sortCartera(list: CarteraEntry[], now: Date = new Date()): CarteraEntry[] {
  const rank = (e: CarteraEntry) => {
    if (e.informes.length === 0) return -1;
    const w = lastCompleteWeek(e, now);
    return w ? w.pct : 100;
  };
  return [...list].sort((a, b) => rank(a) - rank(b) || a.alias.localeCompare(b.alias));
}

// ---- Plantillas de recomendaciones (P7 / L1) --------------------------------

export type BuiltInPautaTemplateId =
  | 'audicion_ling'
  | 'pares_fono'
  | 'lenguaje_vocab'
  | 'tea_anticipacion'
  | 'dislexia_lectura';

export interface BuiltInPautaTemplate {
  readonly id: BuiltInPautaTemplateId;
  readonly counts: Partial<Record<FollowArea, number>>;
}

export const BUILT_IN_PAUTA_TEMPLATES: readonly BuiltInPautaTemplate[] = [
  { id: 'audicion_ling', counts: { audicion: 3, pares: 2, sensorial: 1 } },
  { id: 'pares_fono', counts: { pares: 4, escritura: 1 } },
  { id: 'lenguaje_vocab', counts: { lenguaje: 3, expansion: 3, aventuras: 2 } },
  { id: 'tea_anticipacion', counts: { tea: 3, sensorial: 2, aventuras: 2 } },
  { id: 'dislexia_lectura', counts: { dislexia: 3, escritura: 3, pares: 2 } },
];

export type AtEduPautaTemplateId =
  | 'at_0_2_comunicacion'
  | 'transicion_2_3_ei'
  | 'infantil_3_6_al_pt'
  | 'hipoacusia_implante_aula'
  | 'tea_rutinas_visuales';

export interface AtEduPautaTemplate {
  readonly id: AtEduPautaTemplateId;
  readonly counts: Partial<Record<FollowArea, number>>;
  readonly ambitos: Partial<Record<FollowArea, AmbitoPractica>>;
  readonly apoyos?: PortableSupports;
}

export const AT_EDU_PAUTA_TEMPLATES: readonly AtEduPautaTemplate[] = [
  {
    id: 'at_0_2_comunicacion',
    counts: { audicion: 3, lenguaje: 3, sensorial: 2 },
    ambitos: { audicion: 'C', lenguaje: 'CA', sensorial: 'C' },
    apoyos: { apoyos: ['espera_larga', 'pantalla_simple'], andamiajePrioritario: ['visual', 'modelado'] },
  },
  {
    id: 'transicion_2_3_ei',
    counts: { lenguaje: 3, expansion: 2, aventuras: 2, sensorial: 2 },
    ambitos: { lenguaje: 'CA', expansion: 'A', aventuras: 'C', sensorial: 'A' },
    apoyos: { apoyos: ['pictogramas', 'espera_larga'], andamiajePrioritario: ['visual', 'gestual'], cedulasIds: ['cambio_actividad'] },
  },
  {
    id: 'infantil_3_6_al_pt',
    counts: { pares: 3, lenguaje: 3, escritura: 2 },
    ambitos: { pares: 'CA', lenguaje: 'A', escritura: 'A' },
    apoyos: { apoyos: ['pictogramas', 'respuesta_senalar'], andamiajePrioritario: ['visual', 'modelado'] },
  },
  {
    id: 'hipoacusia_implante_aula',
    counts: { audicion: 4, pares: 3, sensorial: 1 },
    ambitos: { audicion: 'CA', pares: 'A', sensorial: 'A' },
    apoyos: { apoyos: ['sin_ruido', 'espera_larga', 'respuesta_senalar'], andamiajePrioritario: ['visual', 'gestual'], calmaId: 'classroom_ambience' },
  },
  {
    id: 'tea_rutinas_visuales',
    counts: { tea: 3, sensorial: 2, aventuras: 2 },
    ambitos: { tea: 'CA', sensorial: 'A', aventuras: 'C' },
    apoyos: { apoyos: ['pictogramas', 'modo_calma', 'sin_ruido'], andamiajePrioritario: ['visual', 'modelado'], cedulasIds: ['cambio_actividad', 'pedir_ayuda'] },
  },
];

export interface PautaTemplate {
  id: string;
  name: string;
  counts: Partial<Record<FollowArea, number>>;
  note: string;
  createdAt: string;
}

const cleanTemplateName = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, ALIAS_MAX) : '');

export async function listCustomPautaTemplates(): Promise<PautaTemplate[]> {
  const list = await readEnc<PautaTemplate[]>(CARTERA_PLANTILLAS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export async function saveCustomPautaTemplate(d: {
  name: string;
  counts: Partial<Record<FollowArea, number>>;
  note?: string;
}): Promise<{ ok: boolean; list: PautaTemplate[] }> {
  const name = cleanTemplateName(d.name);
  const counts = cleanCounts(d.counts);
  if (!name || Object.keys(counts).length === 0) {
    return { ok: false, list: await listCustomPautaTemplates() };
  }
  const tpl: PautaTemplate = {
    id: randomHex(6),
    name,
    counts,
    note: typeof d.note === 'string' ? d.note.trim().slice(0, PASE_NOTE_MAX) : '',
    createdAt: new Date().toISOString(),
  };
  return withLock(CARTERA_PLANTILLAS_KEY, async () => {
    const cur = await listCustomPautaTemplates();
    const next = [tpl, ...cur.filter((x) => x.name.toLowerCase() !== name.toLowerCase())].slice(0, MAX_CUSTOM_PLANTILLAS);
    const ok = await writeEnc(CARTERA_PLANTILLAS_KEY, next);
    return { ok, list: ok ? next : cur };
  });
}

export async function deleteCustomPautaTemplate(templateId: string): Promise<boolean> {
  return withLock(CARTERA_PLANTILLAS_KEY, async () => {
    const cur = await listCustomPautaTemplates();
    const next = cur.filter((x) => x.id !== templateId);
    if (next.length === cur.length) return false;
    return writeEnc(CARTERA_PLANTILLAS_KEY, next);
  });
}

// ---- Notas privadas de seguimiento en la cartera (P7 / L3) ------------------

export interface CarteraNota {
  id: string;
  at: string;
  text: string;
}

type NotasMap = Record<string, CarteraNota[]>;

async function readAllNotasMap(): Promise<NotasMap> {
  const raw = await readEnc<NotasMap>(CARTERA_NOTAS_KEY, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

export async function listConsultationNotes(entryId: string): Promise<CarteraNota[]> {
  const map = await readAllNotasMap();
  const arr = map[entryId];
  return Array.isArray(arr) ? arr : [];
}

export async function addConsultationNote(entryId: string, rawText: string): Promise<{ ok: boolean; notes: CarteraNota[] }> {
  const text = typeof rawText === 'string' ? rawText.trim().slice(0, CONSULTATION_NOTE_MAX) : '';
  if (!entryId || !text) return { ok: false, notes: await listConsultationNotes(entryId) };
  const item: CarteraNota = { id: randomHex(6), at: new Date().toISOString(), text };
  return withLock(CARTERA_NOTAS_KEY, async () => {
    const map = await readAllNotasMap();
    const cur = Array.isArray(map[entryId]) ? map[entryId] : [];
    const next = [item, ...cur].slice(0, MAX_CONSULTATION_NOTES);
    map[entryId] = next;
    const ok = await writeEnc(CARTERA_NOTAS_KEY, map);
    return { ok, notes: ok ? next : cur };
  });
}

export async function deleteConsultationNote(entryId: string, noteId: string): Promise<boolean> {
  if (!entryId || !noteId) return false;
  return withLock(CARTERA_NOTAS_KEY, async () => {
    const map = await readAllNotasMap();
    const cur = Array.isArray(map[entryId]) ? map[entryId] : [];
    const next = cur.filter((n) => n.id !== noteId);
    if (next.length === cur.length) return false;
    if (next.length === 0) delete map[entryId];
    else map[entryId] = next;
    return writeEnc(CARTERA_NOTAS_KEY, map);
  });
}

export async function clearConsultationNotesForEntry(entryId: string): Promise<void> {
  if (!entryId) return;
  await withLock(CARTERA_NOTAS_KEY, async () => {
    const map = await readAllNotasMap();
    if (!(entryId in map)) return;
    delete map[entryId];
    await writeEnc(CARTERA_NOTAS_KEY, map);
  });
}

// ---- Informe HTML autocontenido (P7 / L2) -----------------------------------

const escHtml = (s: string): string => s
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export function buildCarteraPatientReportHtml(
  entry: CarteraEntry,
  notes: readonly CarteraNota[],
  opts: {
    title: string;
    subtitle: string;
    ageLabel: string;
    reviewLabel: string;
    planLabel: string;
    weeklyLabel: string;
    doneLabel: string;
    plannedLabel: string;
    highlightsLabel: string;
    lingLabel: string;
    familyNotesLabel: string;
    proNotesLabel: string;
    emptyText: string;
    disclaimer: string;
    areaLabels: Record<FollowArea, string>;
    weekShort: (ymd: string) => string;
    aulaLabels?: {
      title: string;
      summary: (a: Omit<AulaReturnPayload, 'version'>) => string;
      disclaimer: string;
    };
  },
): string {
  const weeks = mergedWeeks(entry).slice(-8);
  const latestInf = entry.informes[entry.informes.length - 1];
  const sums = weeks.map((w) => {
    let done = 0; let planned = 0;
    for (const x of Object.values(w.areas)) { if (x) { done += x[0]; planned += x[1]; } }
    const pct = weekPercent(w.areas) ?? 0;
    return { monday: w.monday, done, planned, pct };
  });

  const barW = 28;
  const stepX = 56;
  const svgW = Math.max(240, sums.length * stepX + 24);
  const svgBars = sums.map((s, idx) => {
    const h = Math.max(4, Math.round((s.pct / 100) * 90));
    const x = 14 + idx * stepX;
    const y = 104 - h;
    const fill = s.pct >= 80 ? '#0f766e' : s.pct >= 50 ? '#d97706' : '#dc2626';
    return `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="${fill}"/>`
      + `<text x="${x + barW / 2}" y="${Math.max(12, y - 4)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1f2937">${s.pct}%</text>`
      + `<text x="${x + barW / 2}" y="122" text-anchor="middle" font-size="11" fill="#4b5563">${escHtml(opts.weekShort(s.monday))}</text>`;
  }).join('');

  const planItems = FOLLOW_AREAS
    .filter((a) => (entry.pauta?.c[a] ?? 0) > 0)
    .map((a) => `<li><strong>${escHtml(opts.areaLabels[a])}</strong>: ${entry.pauta!.c[a]} / sem</li>`)
    .join('');

  const topItems = (latestInf?.top ?? []).map((t) => `<span class="chip">${escHtml(t)}</span>`).join('');
  const famNotes = [...entry.informes].reverse().filter((i) => i.n).slice(0, 6)
    .map((i) => `<li><span class="dt">${escHtml(i.t.slice(0, 10))}</span> ${escHtml(i.n)}</li>`).join('');
  const privNotes = notes.slice(0, 12)
    .map((n) => `<li><span class="dt">${escHtml(n.at.slice(0, 10))}</span> ${escHtml(n.text)}</li>`).join('');

  const weekRows = sums.map((s) =>
    `<tr><td>${escHtml(opts.weekShort(s.monday))}</td><td>${s.done}</td><td>${s.planned}</td><td>${s.pct}%</td></tr>`,
  ).join('');
  const aulaCardHtml = latestInf?.aula && opts.aulaLabels
    ? `<div class="card"><h2>${escHtml(opts.aulaLabels.title)}</h2><p>${escHtml(opts.aulaLabels.summary(latestInf.aula))}</p><p class="muted">${escHtml(opts.aulaLabels.disclaimer)}</p></div>`
    : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escHtml(opts.title)} · ${escHtml(entry.alias)}</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;background:#fff8ec;color:#1f2937;margin:0;padding:24px;line-height:1.5}
  .wrap{max-width:760px;margin:0 auto}
  .head{background:#00a39e;color:#fff;padding:20px 24px;border-radius:16px;margin-bottom:16px}
  .head h1{margin:0 0 4px;font-size:22px}.head p{margin:0;opacity:.92;font-size:14px}
  .card{background:#fff;border:1px solid #ece5d8;border-radius:14px;padding:16px 20px;margin-bottom:14px}
  .card h2{margin:0 0 8px;font-size:16px;color:#0f766e}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
  .chip{background:#e6f9f8;color:#005f5b;border:1px solid #9ed9d5;border-radius:999px;padding:4px 10px;font-size:13px;font-weight:700}
  table{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}
  th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ece5d8}
  th{color:#4b5563;font-weight:700}
  ul{margin:6px 0 0;padding-left:18px}li{margin-bottom:4px}
  .dt{color:#6b7280;font-size:12px;margin-right:6px}
  .muted{color:#4b5563;font-size:13px}
</style>
</head>
<body>
<div class="wrap">
  <div class="head">
    <h1>${escHtml(opts.title)} · ${escHtml(entry.alias)}</h1>
    <p>${escHtml(opts.subtitle)}${entry.edad ? ` · ${escHtml(opts.ageLabel)}` : ''}${entry.pauta?.r ? ` · ${escHtml(opts.reviewLabel)}` : ''}</p>
  </div>
  <div class="card">
    <h2>${escHtml(opts.planLabel)}</h2>
    ${planItems ? `<ul>${planItems}</ul>` : `<p class="muted">${escHtml(opts.emptyText)}</p>`}
  </div>
  <div class="card">
    <h2>${escHtml(opts.weeklyLabel)}</h2>
    ${sums.length ? `<svg width="${svgW}" height="132" viewBox="0 0 ${svgW} 132" role="img">${svgBars}</svg><table><thead><tr><th>#</th><th>${escHtml(opts.doneLabel)}</th><th>${escHtml(opts.plannedLabel)}</th><th>%</th></tr></thead><tbody>${weekRows}</tbody></table>` : `<p class="muted">${escHtml(opts.emptyText)}</p>`}
  </div>
  ${(latestInf?.top?.length || latestInf?.ling) ? `<div class="card"><h2>${escHtml(opts.highlightsLabel)}</h2>${latestInf?.ling ? `<p><strong>${escHtml(opts.lingLabel)}:</strong> ${escHtml(latestInf.ling)}</p>` : ''}${topItems ? `<div class="chips">${topItems}</div>` : ''}</div>` : ''}
  ${aulaCardHtml}
  <div class="card">
    <h2>${escHtml(opts.familyNotesLabel)}</h2>
    ${famNotes ? `<ul>${famNotes}</ul>` : `<p class="muted">${escHtml(opts.emptyText)}</p>`}
  </div>
  <div class="card">
    <h2>${escHtml(opts.proNotesLabel)}</h2>
    ${privNotes ? `<ul>${privNotes}</ul>` : `<p class="muted">${escHtml(opts.emptyText)}</p>`}
  </div>
  <p class="muted">${escHtml(opts.disclaimer)}</p>
</div>
</body>
</html>`;
}
