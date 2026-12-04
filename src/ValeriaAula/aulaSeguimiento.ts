// ============================================================================
// Valeria+ · Modo aula · Cálculos del seguimiento y del informe (P8)
//
// Módulo PURO: recibe los registros del docente y devuelve cifras. Sin
// pantallas ni almacenamiento. Todo sale de `Registro` (alias, actividad,
// resultado y ayuda): nada clínico.
//
// La tendencia es prudente a propósito: compara la proporción de registros
// «con ayuda» de las 4 últimas semanas con la de las 4 anteriores y solo habla
// de ayuda («menos ayuda que el mes anterior»), nunca de mejora ni de
// evaluación. Con menos de 3 registros en cualquiera de las dos ventanas no
// compara.
// ============================================================================
import { MAX_QR_CHARS } from '../valeriaFollowUp';
import type { UiStrings } from '../i18n';
import type { Ayuda, Registro } from './aulaTypes';

type AulaTextos = UiStrings['aula'];

export const SEMANAS = 8;
/** Registros mínimos por ventana de 4 semanas para poder comparar. */
export const MIN_COMPARAR = 3;
/** Diferencia mínima (en proporción) para hablar de «menos» o «más» ayuda. */
export const UMBRAL_TENDENCIA = 0.15;

const DIA = 24 * 60 * 60 * 1000;

/** Lunes 00:00 (hora local) de la semana de `ms`. */
export function inicioSemana(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** `ms` más `n` semanas (aritmética de calendario: aguanta el cambio de hora). */
export function masSemanas(ms: number, n: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + 7 * n);
  return d.getTime();
}

const diaKey = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const enRango = (r: Registro, desde: number, hasta: number): boolean => {
  const f = Date.parse(r.fecha);
  return Number.isFinite(f) && f >= desde && f < hasta;
};

export const delAlumno = (regs: Registro[], pid?: string): Registro[] => (pid ? regs.filter((r) => r.pid === pid) : regs);

// ── Curva de ayudas ─────────────────────────────────────────────────────────
export interface Semana { inicio: number; logrado: number; conAyuda: number; noLogrado: number; total: number }

/** Una entrada por semana, de la más antigua a la actual (`semanas` en total). */
export function curvaAyudas(regs: Registro[], pid: string | undefined, ahora = Date.now(), semanas = SEMANAS): Semana[] {
  const propios = delAlumno(regs, pid);
  const primera = masSemanas(inicioSemana(ahora), -(semanas - 1));
  const out: Semana[] = [];
  for (let i = 0; i < semanas; i++) {
    const inicio = masSemanas(primera, i);
    const fin = masSemanas(inicio, 1);
    const s: Semana = { inicio, logrado: 0, conAyuda: 0, noLogrado: 0, total: 0 };
    for (const r of propios) {
      if (!enRango(r, inicio, fin)) continue;
      s.total++;
      if (r.resultado === 'logrado') s.logrado++;
      else if (r.resultado === 'con_ayuda') s.conAyuda++;
      else s.noLogrado++;
    }
    out.push(s);
  }
  return out;
}

/** Ventana de la curva: desde el lunes de hace 7 semanas hasta ahora. */
export const desdeCurva = (ahora = Date.now(), semanas = SEMANAS): number =>
  masSemanas(inicioSemana(ahora), -(semanas - 1));

// ── Resumen de un periodo ───────────────────────────────────────────────────
export interface Resumen { sesiones: number; actividades: number; logrado: number; conAyuda: number; noLogrado: number }

/** Sesiones = días distintos con algún registro; actividades = registros. */
export function resumen(regs: Registro[], pid: string | undefined, desde: number, hasta: number): Resumen {
  const dias = new Set<string>();
  const r: Resumen = { sesiones: 0, actividades: 0, logrado: 0, conAyuda: 0, noLogrado: 0 };
  for (const x of delAlumno(regs, pid)) {
    if (!enRango(x, desde, hasta)) continue;
    dias.add(diaKey(Date.parse(x.fecha)));
    r.actividades++;
    if (x.resultado === 'logrado') r.logrado++;
    else if (x.resultado === 'con_ayuda') r.conAyuda++;
    else r.noLogrado++;
  }
  r.sesiones = dias.size;
  return r;
}

// ── Ayuda que más se usa y su tendencia ─────────────────────────────────────
export function ayudaPrincipal(regs: Registro[], pid: string | undefined, desde: number, hasta: number): { ayuda: Ayuda; n: number } | null {
  const cuenta = new Map<Ayuda, number>();
  for (const r of delAlumno(regs, pid)) {
    if (r.resultado !== 'con_ayuda' || !r.ayuda || !enRango(r, desde, hasta)) continue;
    cuenta.set(r.ayuda, (cuenta.get(r.ayuda) ?? 0) + 1);
  }
  let mejor: { ayuda: Ayuda; n: number } | null = null;
  for (const [ayuda, n] of cuenta) if (!mejor || n > mejor.n) mejor = { ayuda, n };
  return mejor;
}

export type Tendencia = 'menos' | 'mas' | 'igual' | 'pocos';
export interface TendenciaAyuda {
  tendencia: Tendencia;
  /** Proporción de registros con ayuda en las 4 últimas semanas / en las 4 anteriores (0..1). */
  reciente: number; previa: number; nReciente: number; nPrevia: number;
}

export function tendenciaAyuda(regs: Registro[], pid: string | undefined, ahora = Date.now()): TendenciaAyuda {
  const finReciente = masSemanas(inicioSemana(ahora), 1);
  const inicioReciente = masSemanas(finReciente, -4);
  const inicioPrevia = masSemanas(inicioReciente, -4);
  const a = resumen(regs, pid, inicioReciente, finReciente);
  const b = resumen(regs, pid, inicioPrevia, inicioReciente);
  const reciente = a.actividades ? a.conAyuda / a.actividades : 0;
  const previa = b.actividades ? b.conAyuda / b.actividades : 0;
  let tendencia: Tendencia = 'igual';
  if (a.actividades < MIN_COMPARAR || b.actividades < MIN_COMPARAR) tendencia = 'pocos';
  else if (reciente - previa <= -UMBRAL_TENDENCIA) tendencia = 'menos';
  else if (reciente - previa >= UMBRAL_TENDENCIA) tendencia = 'mas';
  return { tendencia, reciente, previa, nReciente: a.actividades, nPrevia: b.actividades };
}

export const porcentaje = (x: number): string => `${Math.round(x * 100)} %`;

// ── Grupo ───────────────────────────────────────────────────────────────────
/** Actividades con más «Logrado» (todo el grupo) en el periodo, de más a menos. */
export function actividadesTop(regs: Registro[], desde: number, hasta: number, max = 5): { actividadId: string; logrados: number }[] {
  const c = new Map<string, number>();
  for (const r of regs) {
    if (r.resultado !== 'logrado' || !enRango(r, desde, hasta)) continue;
    c.set(r.actividadId, (c.get(r.actividadId) ?? 0) + 1);
  }
  return [...c.entries()]
    .map(([actividadId, logrados]) => ({ actividadId, logrados }))
    .sort((x, y) => y.logrados - x.logrados || x.actividadId.localeCompare(y.actividadId))
    .slice(0, max);
}

/** Actividades distintas de un alumno (o del grupo) en el periodo, con cuántas veces. */
export function actividadesTrabajadas(regs: Registro[], pid: string | undefined, desde: number, hasta: number): { actividadId: string; veces: number }[] {
  const c = new Map<string, number>();
  for (const r of delAlumno(regs, pid)) {
    if (!enRango(r, desde, hasta)) continue;
    c.set(r.actividadId, (c.get(r.actividadId) ?? 0) + 1);
  }
  return [...c.entries()]
    .map(([actividadId, veces]) => ({ actividadId, veces }))
    .sort((x, y) => y.veces - x.veces || x.actividadId.localeCompare(y.actividadId));
}

/** Días enteros desde el último registro de un alumno (o desde su alta), o `null` si nunca ha tenido registro. */
export function diasSinRegistro(regs: Registro[], pid: string, ahora = Date.now()): number | null {
  let t = 0;
  for (const r of regs) {
    if (r.pid !== pid) continue;
    const f = Date.parse(r.fecha);
    if (Number.isFinite(f) && f > t) t = f;
  }
  return t ? Math.max(0, Math.floor((ahora - t) / DIA)) : null;
}

// ── Informe ─────────────────────────────────────────────────────────────────
export const fechaCorta = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getDate()}/${d.getMonth() + 1}`;
};
export const fechaLarga = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};

export interface InformeAlumno {
  alias: string;
  resumen: Resumen;
  ayuda: { nombre: string; n: number } | null;
  /** Títulos de las actividades trabajadas, de más a menos veces. */
  actividades: string[];
}
export interface InformeDatos { aula: string; desde: number; hasta: number; alumnos: InformeAlumno[] }

/** Texto completo para la hoja de compartir. Solo alias, actividades y recuentos. */
export function textoInforme(a: AulaTextos, d: InformeDatos): string {
  const out: string[] = [a.reportHead(d.aula, fechaLarga(d.desde), fechaLarga(d.hasta)), ''];
  for (const al of d.alumnos) {
    const r = al.resumen;
    if (r.actividades === 0) { out.push(a.reportNoRegs(al.alias)); continue; }
    out.push(a.reportAlumnoLine(al.alias, r.sesiones, r.actividades, r.logrado, r.conAyuda, r.noLogrado));
    if (al.ayuda) out.push(a.reportAyudaLine(al.ayuda.nombre, al.ayuda.n));
    if (al.actividades.length) out.push(a.reportActsLine(al.actividades.slice(0, 6).join(', ')));
  }
  out.push('', a.reportFoot);
  return out.join('\n');
}

/**
 * Resumen corto para el QR: nunca pasa de `MAX_QR_CHARS`. Si hay demasiados
 * alumnos, los últimos se sustituyen por «y N más».
 */
export function textoQr(a: AulaTextos, d: InformeDatos): string {
  const cab = `${a.reportHead(d.aula, fechaCorta(d.desde), fechaCorta(d.hasta))}\n${a.reportQrLegend}`;
  const lineas = d.alumnos.map((al) => (al.resumen.actividades === 0
    ? a.reportNoRegs(al.alias)
    : a.reportQrLine(al.alias, al.resumen.actividades, al.resumen.logrado, al.resumen.conAyuda, al.resumen.noLogrado)));
  let n = lineas.length;
  const armar = (k: number): string => {
    const cuerpo = lineas.slice(0, k);
    if (k < lineas.length) cuerpo.push(a.reportQrMore(lineas.length - k));
    return [cab, ...cuerpo].join('\n');
  };
  let txt = armar(n);
  while (txt.length > MAX_QR_CHARS && n > 0) { n--; txt = armar(n); }
  return txt.length > MAX_QR_CHARS ? txt.slice(0, MAX_QR_CHARS) : txt;
}

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Informe imprimible autónomo en HTML (sin red ni scripts externos).
 * Incluye únicamente alias, recuentos de sesión y apoyos observados.
 */
export function htmlInformeAula(a: AulaTextos, d: InformeDatos): string {
  const titulo = escapeHtml(a.reportHtmlHeading(d.aula, fechaLarga(d.desde), fechaLarga(d.hasta)));
  const rows = d.alumnos.map((al) => {
    const r = al.resumen;
    const ayuda = al.ayuda ? `${al.ayuda.nombre} (${al.ayuda.n})` : '—';
    const acts = al.actividades.length ? al.actividades.slice(0, 6).join(', ') : '—';
    return `<tr>
      <td><strong>${escapeHtml(al.alias)}</strong></td>
      <td>${r.sesiones}</td>
      <td>${r.actividades}</td>
      <td>${r.logrado} / ${r.conAyuda} / ${r.noLogrado}</td>
      <td>${escapeHtml(ayuda)}</td>
      <td>${escapeHtml(acts)}</td>
    </tr>`;
  }).join('\n');
  const body = d.alumnos.length
    ? `<table>
  <thead>
    <tr>
      <th>${escapeHtml(a.reportHtmlColAlias)}</th>
      <th>${escapeHtml(a.reportHtmlColSessions)}</th>
      <th>${escapeHtml(a.reportHtmlColActivities)}</th>
      <th>${escapeHtml(a.reportHtmlColResults)}</th>
      <th>${escapeHtml(a.reportHtmlColHelp)}</th>
      <th>${escapeHtml(a.reportHtmlColRecent)}</th>
    </tr>
  </thead>
  <tbody>
${rows}
  </tbody>
</table>`
    : `<p>${escapeHtml(a.reportEmpty)}</p>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${titulo}</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0b1220; background: #ffffff; margin: 0; padding: 24px; line-height: 1.45; }
  h1 { font-size: 20px; margin: 0 0 6px; color: #005f5b; }
  p.sub { font-size: 13px; color: #4b5563; margin: 0 0 18px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 13px; }
  th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #e6f9f8; color: #0b1220; font-weight: 700; }
  tr:nth-child(even) td { background: #f9fafb; }
  footer { font-size: 12px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 10px; }
</style>
</head>
<body>
  <h1>${titulo}</h1>
  <p class="sub">${escapeHtml(a.reportSub)}</p>
  ${body}
  <footer>${escapeHtml(a.reportFoot)}</footer>
</body>
</html>`;
}

/**
 * Texto corto y cordial con 2–3 actividades trabajadas para proponer práctica
 * tranquila en casa (libre de términos clínicos).
 */
export function textoPropuestaCasa(a: AulaTextos, d: InformeDatos): string {
  const vistas = new Set<string>();
  const top: string[] = [];
  for (const al of d.alumnos) {
    for (const act of al.actividades) {
      if (!vistas.has(act)) {
        vistas.add(act);
        top.push(act);
      }
      if (top.length >= 3) break;
    }
    if (top.length >= 3) break;
  }
  if (top.length === 0) return a.homeNone;
  const quien = d.alumnos.length === 1 ? d.alumnos[0].alias : d.aula;
  return a.homeProposalText(quien, top.join(', '));
}
