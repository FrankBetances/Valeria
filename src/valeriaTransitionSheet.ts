// ============================================================================
// Valeria+ · Hoja imprimible A4 «Transición y Apoyos (Casa ↔ Escuela)»
//
// Documento HTML autocontenido con estilos `@media print` en 1–2 páginas A4,
// protegido estrictamente por el consentimiento explícito de «Otros centros»
// (`consent.granted`) y sin fugar notas familiares salvo opción expresa.
// ============================================================================
import { readActivePatient, readLingHistory, PatientRecord } from './valeriaPatients';
import {
  AulaReturnRecord,
  FollowArea,
  FollowNote,
  FOLLOW_AREAS,
  FrequencyPlan,
  loadConsent,
  loadLatestAulaReturn,
  loadNotes,
  loadPlan,
  loadProfileSupports,
  loadStimulation,
  weeklySummary,
} from './valeriaFollowUp';
import {
  AndamiajeTipo,
  ApoyoFlag,
  PortableSupports,
  bitmaskToApoyos,
} from './valeriaApoyosCodec';
import { builtInCedulas, CedulaVisual } from './ValeriaAula/aulaCedulas';
import { SENSORY_TRIGGERS } from './ValeriaSensory/sensoryCatalog';
import type { UiLang } from './valeriaUiLang';

const esc = (v: unknown): string =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export interface TransitionSheetLabels {
  title: string;
  issuedLabel: string;
  disclaimer: string;
  profileLabel: string;
  sectionLangTitle: string;
  homeLangLabel: string;
  schoolLangLabel: string;
  sameLangFallback: string;
  lingReminderTitle: string;
  lingReminderText: string;
  sectionSupportsTitle: string;
  supportsActiveLabel: string;
  noSupportsLabel: string;
  scaffoldingLabel: string;
  calmStrategyLabel: string;
  sectionPracticeTitle: string;
  homePracticeLabel: string;
  aulaPracticeLabel: string;
  aulaDetails: (a: Pick<AulaReturnRecord, 'cutoff' | 'period' | 'sesiones' | 'actividades' | 'logrado' | 'conAyuda' | 'noLogrado' | 'ayuda' | 'tendencia'>) => string;
  noDataLabel: string;
  familyNotesTitle: string;
  cutoutTitle: string;
  cutoutHint: string;
  cutoutLine: string;
  languageNames: Record<string, string>;
  apoyoLabels: Record<ApoyoFlag, string>;
  andamiajeLabels: Record<AndamiajeTipo, string>;
  areasLabels: Record<FollowArea, string>;
}

export interface TransitionSheetData {
  lang: UiLang;
  issuedDate: string;
  patient: Pick<PatientRecord, 'nombre' | 'nhc' | 'lingua' | 'lenguaAula'>;
  plan: FrequencyPlan;
  homeDoneRecent: number;
  homePlannedRecent: number;
  lingCount: number;
  lastLingText?: string;
  supports: PortableSupports;
  latestAula: AulaReturnRecord | null;
  includeFamilyNotes: boolean;
  familyNotes: readonly FollowNote[];
  cedula: CedulaVisual;
}

const sensoryLoc = (s: { es: string; 'en-US'?: string; ca?: string; gl?: string } | undefined, lang: UiLang): string => {
  if (!s) return '';
  if (lang === 'en') return s['en-US'] ?? s.es;
  if (lang === 'ca') return s.ca ?? s.es;
  if (lang === 'gl') return s.gl ?? s.es;
  return s.es;
};

export function renderTransitionSupportsHtml(
  data: TransitionSheetData,
  labels: TransitionSheetLabels,
): string {
  const profileDisplay = data.patient.nombre?.trim() || data.patient.nhc?.trim() || labels.profileLabel;
  const homeCode = data.patient.lingua || 'es';
  const homeLang = labels.languageNames[homeCode] ?? homeCode;
  const schoolCode = data.patient.lenguaAula;
  const schoolLang = schoolCode
    ? (labels.languageNames[schoolCode] ?? schoolCode)
    : labels.sameLangFallback;

  const needsLingReminder = Boolean(data.plan.audicion?.perWeek || data.lingCount > 0);

  const mergedMaskSupports = new Set<ApoyoFlag>(data.supports.apoyos);
  if (data.latestAula?.apoyosMask) {
    for (const f of bitmaskToApoyos(data.latestAula.apoyosMask)) mergedMaskSupports.add(f);
  }
  const activeSupportsList = [...mergedMaskSupports];
  const supportsHtml = activeSupportsList.length
    ? activeSupportsList.map((f) => `<span class="pill">${esc(labels.apoyoLabels[f] ?? f)}</span>`).join('')
    : `<span class="muted">${esc(labels.noSupportsLabel)}</span>`;

  const andamiajeList = data.supports.andamiajePrioritario ?? [];
  const andamiajeHtml = andamiajeList.length
    ? andamiajeList.map((a, idx) => `${idx + 1}. ${esc(labels.andamiajeLabels[a] ?? a)}`).join(' → ')
    : '';

  const trigger = data.supports.calmaId
    ? SENSORY_TRIGGERS[data.supports.calmaId]
    : undefined;
  const calmTitle = trigger ? sensoryLoc(trigger.label, data.lang) : '';
  const calmTip = trigger ? sensoryLoc(trigger.calmStrategyTpr, data.lang) : '';

  const activeAreas = FOLLOW_AREAS
    .filter((a) => (data.plan[a]?.perWeek ?? 0) > 0)
    .map((a) => `${labels.areasLabels[a] ?? a} (${data.plan[a]!.perWeek}/sem)`)
    .join(' · ');

  const visibleFamilyNotes = data.includeFamilyNotes
    ? data.familyNotes.filter((n) => n.from === 'family').slice(-5)
    : [];
  const notesSectionHtml = visibleFamilyNotes.length > 0
    ? `<section class="card">
        <h2>${esc(labels.familyNotesTitle)}</h2>
        <ul>${visibleFamilyNotes.map((n) => `<li><span class="dt">${esc(String(n.at).slice(0, 10))}</span> ${esc(n.text)}</li>`).join('')}</ul>
      </section>`
    : '';

  const stepsHtml = data.cedula.pasos
    .map((p, idx) => `<div class="step"><div class="step-num">${idx + 1}</div><div class="step-txt">${esc(p.texto)}</div></div>`)
    .join('<div class="arrow">→</div>');

  return `<!doctype html>
<html lang="${esc(data.lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(labels.title)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body {
    font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
    color: #16302f;
    background: #fff;
    max-width: 780px;
    margin: 0 auto;
    padding: 16px;
    line-height: 1.45;
    font-size: 13px;
  }
  .banner {
    background: #0f766e;
    color: #fff;
    border-radius: 12px;
    padding: 14px 18px;
    margin-bottom: 12px;
  }
  .banner h1 { margin: 0 0 4px; font-size: 18px; }
  .banner .meta { font-size: 12px; opacity: 0.92; }
  .notice {
    background: #fff7ed;
    border: 1px solid #fdba74;
    color: #7c2d12;
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 12px;
    margin-bottom: 12px;
  }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .card {
    border: 1px solid #d6eceb;
    border-radius: 10px;
    padding: 12px 14px;
    margin-bottom: 10px;
    page-break-inside: avoid;
  }
  .card h2 {
    margin: 0 0 8px;
    font-size: 14px;
    color: #0f766e;
    border-bottom: 1px solid #e6f4f3;
    padding-bottom: 4px;
  }
  .pill {
    display: inline-block;
    background: #e6f9f8;
    border: 1px solid #9ed9d5;
    color: #005f5b;
    border-radius: 999px;
    padding: 3px 9px;
    font-size: 12px;
    font-weight: 700;
    margin: 2px 4px 2px 0;
  }
  .kv { margin: 4px 0; }
  .muted { color: #5b7574; font-size: 12px; }
  .dt { color: #5b7574; font-size: 11px; margin-right: 6px; }
  ul { margin: 6px 0 0; padding-left: 18px; }
  li { margin-bottom: 3px; }
  .cutout {
    border: 2px dashed #0f766e;
    border-radius: 12px;
    padding: 14px;
    margin-top: 12px;
    background: #f9fffe;
    page-break-inside: avoid;
  }
  .cut-head { font-size: 11px; color: #0f766e; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 6px; }
  .cut-title { font-size: 15px; font-weight: 700; color: #16302f; margin-bottom: 10px; }
  .steps { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
  .step { flex: 1; border: 1.5px solid #9ed9d5; border-radius: 10px; background: #fff; padding: 10px 8px; text-align: center; }
  .step-num { width: 22px; height: 22px; border-radius: 999px; background: #0f766e; color: #fff; font-weight: 700; font-size: 12px; line-height: 22px; margin: 0 auto 6px; }
  .step-txt { font-size: 13px; font-weight: 600; color: #16302f; }
  .arrow { font-size: 18px; color: #0f766e; font-weight: 700; }
  @media print {
    body { padding: 0; }
    .banner { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .cutout { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <header class="banner">
    <h1>${esc(labels.title)}</h1>
    <div class="meta">${esc(profileDisplay)} · ${esc(labels.issuedLabel)} ${esc(data.issuedDate)}</div>
  </header>

  <div class="notice">${esc(labels.disclaimer)}</div>

  <div class="grid">
    <section class="card">
      <h2>${esc(labels.sectionLangTitle)}</h2>
      <p class="kv"><strong>${esc(labels.homeLangLabel)}:</strong> ${esc(homeLang)}</p>
      <p class="kv"><strong>${esc(labels.schoolLangLabel)}:</strong> ${esc(schoolLang)}</p>
      ${needsLingReminder ? `<p class="kv"><strong>${esc(labels.lingReminderTitle)}:</strong> ${esc(labels.lingReminderText)}${data.lastLingText ? ` (${esc(data.lastLingText)})` : ''}</p>` : ''}
    </section>

    <section class="card">
      <h2>${esc(labels.sectionPracticeTitle)}</h2>
      <p class="kv"><strong>${esc(labels.homePracticeLabel)}:</strong> ${Number(data.homeDoneRecent) || 0}/${Number(data.homePlannedRecent) || 0}${activeAreas ? ` · ${esc(activeAreas)}` : ''}</p>
      <p class="kv"><strong>${esc(labels.aulaPracticeLabel)}:</strong> ${data.latestAula ? esc(labels.aulaDetails(data.latestAula)) : `<span class="muted">${esc(labels.noDataLabel)}</span>`}</p>
    </section>
  </div>

  <section class="card">
    <h2>${esc(labels.sectionSupportsTitle)}</h2>
    <div class="kv"><strong>${esc(labels.supportsActiveLabel)}:</strong><div>${supportsHtml}</div></div>
    ${andamiajeHtml ? `<p class="kv"><strong>${esc(labels.scaffoldingLabel)}:</strong> ${andamiajeHtml}</p>` : ''}
    ${calmTip ? `<p class="kv"><strong>${esc(labels.calmStrategyLabel)}:</strong> ${esc(calmTitle)} — ${esc(calmTip)}</p>` : ''}
  </section>

  ${notesSectionHtml}

  <section class="cutout">
    <div class="cut-head">${esc(labels.cutoutLine)} · ${esc(labels.cutoutTitle)}</div>
    <div class="cut-title">${esc(data.cedula.titulo)}</div>
    <div class="steps">${stepsHtml}</div>
    <p class="muted" style="margin:8px 0 0">${esc(labels.cutoutHint)}</p>
  </section>
</body>
</html>`;
}

export async function buildTransitionSupportsHtml(
  labels: TransitionSheetLabels,
  includeFamilyNotes = false,
  lang: UiLang = 'es',
): Promise<{ ok: boolean; html?: string; reason?: 'no_patient' | 'no_consent' }> {
  const [patient, consent] = await Promise.all([readActivePatient(), loadConsent()]);
  if (!patient?.pid) return { ok: false, reason: 'no_patient' };
  if (!consent.granted) return { ok: false, reason: 'no_consent' };

  const [plan, events, notes, lingRaw, supports, latestAula] = await Promise.all([
    loadPlan(),
    loadStimulation(),
    includeFamilyNotes ? loadNotes() : Promise.resolve<FollowNote[]>([]),
    readLingHistory<{ pid?: string; date?: string; identificados?: number }>(),
    loadProfileSupports(),
    loadLatestAulaReturn(),
  ]);

  const rows = weeklySummary(events, plan, 4);
  const homeDoneRecent = rows.reduce((s, r) => s + r.done, 0);
  const homePlannedRecent = rows.reduce((s, r) => s + r.planned, 0);

  const lingForPatient = Array.isArray(lingRaw)
    ? lingRaw.filter((l) => !l?.pid || l.pid === patient.pid)
    : [];
  const lastLing = lingForPatient[lingForPatient.length - 1];
  const lastLingText = lastLing && typeof lastLing.identificados === 'number'
    ? `Ling ${lastLing.identificados}/6${lastLing.date ? ` · ${lastLing.date}` : ''}`
    : undefined;

  const builtIn = builtInCedulas(lang);
  const preferredCedulaId = supports.cedulasIds?.[0] ?? 'cambio_actividad';
  const cedula = builtIn.find((c) => c.id === preferredCedulaId) ?? builtIn[0];

  const html = renderTransitionSupportsHtml(
    {
      lang,
      issuedDate: new Date().toISOString().slice(0, 10),
      patient: {
        nombre: patient.nombre,
        nhc: patient.nhc,
        lingua: patient.lingua,
        lenguaAula: patient.lenguaAula,
      },
      plan,
      homeDoneRecent,
      homePlannedRecent,
      lingCount: lingForPatient.length,
      lastLingText,
      supports,
      latestAula,
      includeFamilyNotes,
      familyNotes: includeFamilyNotes ? notes : [],
      cedula,
    },
    labels,
  );

  return { ok: true, html };
}
