// Valeria+ · Objetivos compartidos · Hoja A4 para casa, con su código y sin nombres.
import QRCode from 'qrcode';
import { CATALOGUES } from '../i18n/catalog';
import type { UiLang } from '../valeriaUiLang';
import { getMicroRetos } from '../valeriaHomeMicroChallenges';
import { objetivoPorId, puertaColor, textoObjetivo, type ObjetivoActivo } from './index';

const esc = (x: string): string => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** QR dibujado como SVG: se imprime nítido a cualquier tamaño. */
export function qrSvg(valor: string): string {
  const { size, data } = QRCode.create(valor, { errorCorrectionLevel: 'M' }).modules;
  let d = '';
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (data[y * size + x]) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  const n = size + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

export function hojaObjetivoHtml(a: ObjetivoActivo, url: string, lang: UiLang): string {
  const o = CATALOGUES[lang].objetivos;
  const x = textoObjetivo(a.objetivoId, lang);
  const spec = objetivoPorId(a.objetivoId);
  if (!x || !spec) return '';
  const reto = getMicroRetos(lang).find((m) => spec.casa.includes(m.id));
  const gesto = (r: string, txt: string) => `<div class="g"><b>${esc(r)}</b><p>${esc(txt)}</p></div>`;
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(x.titulo)}</title>
<style>
@page{size:A4;margin:13mm}*{box-sizing:border-box}
body{font-family:Nunito,system-ui,sans-serif;color:#0b1220;margin:0;font-size:14pt;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
header{background:${puertaColor(spec.familia)};border-radius:18px;padding:16px 20px;margin-bottom:14px}
.k{font-size:11pt;font-weight:700}h1{font-size:26pt;line-height:1.1;margin:2px 0 4px}p{margin:0}
.idea{background:#fff3c4;border-radius:16px;padding:14px 18px;font-size:17pt;font-weight:700;margin-bottom:12px}
.g{border:2px solid #e3dccf;border-radius:14px;padding:10px 16px;margin-bottom:8px}.g b{color:#005f5b;font-size:15pt}
.dias{display:flex;gap:8px;margin:6px 0 14px}.dias div{flex:1;text-align:center;font-weight:700}.dias i{display:block;width:64px;height:64px;border:2.5px solid #00756f;border-radius:50%;margin:4px auto 0}
.pie{display:flex;gap:18px;align-items:center;border-top:2px solid #e3dccf;padding-top:12px}.pie svg{width:42mm;height:42mm;flex:none}
small{font-size:11pt;color:#4b5563;display:block;margin-top:8px}
</style></head><body>
<header><div class="k">${esc(o.hojaTitle)}</div><h1>${esc(x.titulo)}</h1><p>${esc(x.paraQue)}</p></header>
<div class="idea">${esc(x.enCasa)}</div>
${gesto(o.muestro, x.muestro)}${gesto(o.espero, x.espero)}${gesto(o.amplio, x.amplio)}
${reto ? `<div class="g"><b>${esc(o.ideasTitle)}</b><p>${esc(`${reto.titulo}. ${reto.queDecir}`)}</p></div>` : ''}
<p><b>${esc(o.hojaMarcad)}</b></p><div class="dias">${o.hojaDias.map((x2) => `<div>${esc(x2)}<i></i></div>`).join('')}</div>
<div class="pie">${qrSvg(url)}<div><p>${esc(o.hojaQr)}</p><small>${esc(o.hojaPie)}</small></div></div>
</body></html>`;
}
