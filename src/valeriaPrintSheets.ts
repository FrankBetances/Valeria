// ============================================================================
// Valeria+ · Fichas imprimibles A4 para trabajo en mesa sin pantalla (P8 / C4)
//
// Genera documentos HTML autocontenidos listos para imprimir o guardar como PDF
// desde el selector del sistema (`Share.share`), con cero dependencias nuevas:
//   1. Memorama recortable de Aventuras con Lúa
//   2. Secuencias «Primero / Después / Al final» para recortar y ordenar
//   3. Pautas Montessori de trazado direccional (b/d y p/q)
// ============================================================================
import { LUA_GAMES_CATALOG } from './AventurasLua/Catalog/LuaGamesCatalog';
import { WRITING_EXERCISES } from './valeriaWritingBank';
import type { UiLang } from './valeriaUiLang';

const esc = (s: string): string => s
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const HEAD_LABELS: Record<UiLang, {
  memTitle: string;
  memSub: string;
  memTip: string;
  seqTitle: string;
  seqSub: string;
  seqTip: string;
  monTitle: string;
  monSub: string;
  monTip: string;
  stepLabels: readonly string[];
  cutNote: string;
}> = {
  es: {
    memTitle: 'Valeria+ · Memorama recortable de Lúa',
    memSub: 'Imprime dos copias o recorta las 16 tarjetas (8 parejas) para jugar boca abajo.',
    memTip: 'Cada vez que levanten una tarjeta, nombren la palabra con calma y busquen su pareja.',
    seqTitle: 'Valeria+ · Secuencias visuales para ordenar',
    seqSub: 'Recorta cada tira y pide al niño que ordene los pasos del 1 al 4 diciendo qué ocurre.',
    seqTip: 'Usa las palabras clave: «Primero…, después…, luego…, al final…».',
    monTitle: 'Valeria+ · Pautas Montessori b/d y p/q',
    monSub: 'Sigue con el dedo los números 1 → 6 antes de pasar el lápiz grueso.',
    monTip: 'b: palo baja y barriga a la derecha · d: barriga primero y palo a la derecha · p/q espejo.',
    stepLabels: ['Primero', 'Después', 'Luego', 'Final'],
    cutNote: 'Recortar por la línea discontinua · A4',
  },
  en: {
    memTitle: 'Valeria+ · Cut-out Memory Cards',
    memSub: 'Print and cut along dashed lines (16 cards · 8 pairs) to play face-down on a table.',
    memTip: 'Say each word calmly aloud when turning a card over to find its pair.',
    seqTitle: 'Valeria+ · Visual Story Sequences',
    seqSub: 'Cut out the steps and arrange them 1 to 4 while talking about what happens.',
    seqTip: 'Model the sequence words: “First…, next…, then…, finish…”.',
    monTitle: 'Valeria+ · Montessori Guides b/d & p/q',
    monSub: 'Trace numbered steps 1 → 6 with one finger before using a thick pencil.',
    monTip: 'b: tall stick down then belly right · d: round belly first then tall stick right.',
    stepLabels: ['First', 'Next', 'Then', 'Finish'],
    cutNote: 'Cut along dashed lines · A4',
  },
  ca: {
    memTitle: 'Valeria+ · Memòria retallable de la Lúa',
    memSub: 'Retalla les 16 targetes (8 parelles) per jugar cap per avall damunt la taula.',
    memTip: 'Cada vegada que gireu una targeta, anomeneu la paraula amb calma.',
    seqTitle: 'Valeria+ · Seqüències visuals per ordenar',
    seqSub: 'Retalla cada tira i ordena els passos de l’1 al 4 explicant què passa.',
    seqTip: 'Fes servir les paraules clau: «Primer…, després…, tot seguit…, final…».',
    monTitle: 'Valeria+ · Pautes Montessori b/d i p/q',
    monSub: 'Segueix amb el dit els números 1 → 6 abans de fer servir el llapis.',
    monTip: 'b: pal avall i panxa a la dreta · d: panxa primer i pal a la dreta · p/q mirall.',
    stepLabels: ['Primer', 'Després', 'Tot seguit', 'Final'],
    cutNote: 'Retalla per la línia discontínua · A4',
  },
  gl: {
    memTitle: 'Valeria+ · Memoria recortable de Lúa',
    memSub: 'Recorta as 16 tarxetas (8 parellas) para xogar boca abaixo na mesa.',
    memTip: 'Cada vez que destapedes unha tarxeta, nomeade a palabra con calma.',
    seqTitle: 'Valeria+ · Secuencias visuais para ordenar',
    seqSub: 'Recorta cada tira e ordena os pasos do 1 ao 4 contando o que pasa.',
    seqTip: 'Usa as palabras clave: «Primeiro…, despois…, logo…, final…».',
    monTitle: 'Valeria+ · Pautas Montessori b/d e p/q',
    monSub: 'Segue co dedo os números 1 → 6 antes de usar o lapis groso.',
    monTip: 'b: pau abaixo e barriga á dereita · d: barriga primeiro e pau á dereita · p/q espello.',
    stepLabels: ['Primeiro', 'Despois', 'Logo', 'Final'],
    cutNote: 'Recortar pola liña discontinua · A4',
  },
};

function wrapA4Html(title: string, sub: string, tip: string, body: string, lang: UiLang): string {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, sans-serif; color: #1f2937; margin: 0; padding: 16px; background: #fff; }
  header { border-bottom: 2px solid #00a39e; padding-bottom: 10px; margin-bottom: 14px; }
  h1 { margin: 0 0 4px; font-size: 20px; color: #005f5b; }
  p { margin: 0; font-size: 13px; color: #4b5563; line-height: 1.45; }
  .tip { margin-top: 8px; padding: 8px 12px; background: #f0fdf9; border-left: 4px solid #00a39e; font-size: 12.5px; color: #0f172a; }
  .grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 12px; }
  .card { border: 2px dashed #94a3b8; border-radius: 12px; padding: 12px 8px; min-height: 120px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; page-break-inside: avoid; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #e6f9f8; color: #005f5b; font-size: 11px; font-weight: 700; margin-bottom: 6px; }
  .word { font-size: 16px; font-weight: 800; color: #111827; margin-top: 4px; }
  .sym { font-size: 30px; font-weight: 800; color: #00756f; }
  .seq-block { margin-top: 16px; page-break-inside: avoid; }
  .seq-title { font-size: 15px; font-weight: 800; color: #111827; margin-bottom: 8px; }
  .letter-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-top: 12px; }
  .letter-card { border: 1.5px solid #cbd5e1; border-radius: 14px; padding: 12px; page-break-inside: avoid; }
  .letter-card h2 { margin: 0 0 4px; font-size: 17px; color: #005f5b; }
  .letter-card svg { width: 100%; height: 220px; background: #fffcf5; border: 1px dashed #d6cfc0; border-radius: 10px; margin-top: 8px; }
  footer { margin-top: 14px; font-size: 11px; color: #6b7280; text-align: right; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
<header>
  <h1>${esc(title)}</h1>
  <p>${esc(sub)}</p>
  <div class="tip">${esc(tip)}</div>
</header>
${body}
<footer>${esc(HEAD_LABELS[lang].cutNote)}</footer>
</body>
</html>`;
}

export function buildMemoramaPrintHtml(lang: UiLang = 'es'): string {
  const h = HEAD_LABELS[lang] ?? HEAD_LABELS.es;
  const memGames = LUA_GAMES_CATALOG.filter((g) => g.kind === 'memory').slice(0, 2);
  const basePairs = memGames.flatMap((g) => g.items).slice(0, 8);
  const cards = basePairs.flatMap((item, idx) => [
    { key: `${idx}a`, label: item.label, num: idx + 1 },
    { key: `${idx}b`, label: item.label, num: idx + 1 },
  ]);
  const cells = cards.map((c) => `
    <div class="card">
      <span class="badge">#${c.num}</span>
      <div class="sym">${esc(c.label.slice(0, 1).toUpperCase())}</div>
      <div class="word">${esc(c.label)}</div>
    </div>`).join('');
  return wrapA4Html(h.memTitle, h.memSub, h.memTip, `<div class="grid4">${cells}</div>`, lang);
}

export function buildSequencesPrintHtml(lang: UiLang = 'es'): string {
  const h = HEAD_LABELS[lang] ?? HEAD_LABELS.es;
  const seqGames = LUA_GAMES_CATALOG.filter((g) => g.kind === 'sequence').slice(0, 3);
  const fallbackStrips: Array<{ title: string; steps: string[] }> = [
    { title: '1 · Higiene', steps: ['Abrir el grifo', 'Enjabonar manos', 'Aclarar con agua', 'Secar con toalla'] },
    { title: '2 · Lectura', steps: ['Elegir cuento', 'Mirar dibujos', 'Contar qué pasa', 'Guardar el cuento'] },
  ];
  const strips = seqGames.length
    ? seqGames.map((g) => ({ title: g.title, steps: g.items.slice(0, 4).map((it) => it.label) }))
    : fallbackStrips;

  const html = strips.map((strip) => `
    <div class="seq-block">
      <div class="seq-title">${esc(strip.title)}</div>
      <div class="grid4">
        ${strip.steps.map((step, i) => `
          <div class="card">
            <span class="badge">${i + 1} · ${esc(h.stepLabels[i] ?? String(i + 1))}</span>
            <div class="word">${esc(step)}</div>
          </div>`).join('')}
      </div>
    </div>`).join('');
  return wrapA4Html(h.seqTitle, h.seqSub, h.seqTip, html, lang);
}

export function buildMontessoriLettersPrintHtml(lang: UiLang = 'es'): string {
  const h = HEAD_LABELS[lang] ?? HEAD_LABELS.es;
  const targetIds = new Set(['crit-b', 'crit-d', 'crit-p', 'crit-q']);
  const items = WRITING_EXERCISES.filter((w) => targetIds.has(w.id));
  const cards = items.map((item) => {
    const dots = item.guide.waypoints.map((wp) => `
      <circle cx="${wp.x}" cy="${wp.y}" r="12" fill="#e6f9f8" stroke="#00756f" stroke-width="2" />
      <text x="${wp.x}" y="${wp.y + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#005f5b">${esc(wp.label ?? String(wp.order))}</text>`).join('');
    return `
      <div class="letter-card">
        <h2>${esc(item.title)} (${esc(item.guide.label)})</h2>
        <p>${esc(item.prompt)}</p>
        <svg viewBox="60 40 230 260" role="img" aria-label="${esc(item.title)}">
          <line x1="70" y1="150" x2="280" y2="150" stroke="#e2e8f0" stroke-dasharray="4 4" />
          <line x1="70" y1="230" x2="280" y2="230" stroke="#cbd5e1" stroke-width="1.5" />
          <path d="${esc(item.guide.svgPath)}" fill="none" stroke="#94a3b8" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity="0.45" />
          ${dots}
        </svg>
      </div>`;
  }).join('');
  return wrapA4Html(h.monTitle, h.monSub, h.monTip, `<div class="letter-grid">${cards}</div>`, lang);
}
