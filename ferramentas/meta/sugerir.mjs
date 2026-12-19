// Previsão por fação e uso das battle tactics. As listas vêm de reais.mjs e as análises de analises/. Uso: ver correr.sh
import * as R from '../../docs/js/regras.js';
import { torneios, D, ix } from './base.mjs';
import { modelo, mudou } from './modelo.mjs';
import { AJUSTES } from './ajustes.mjs';
import { nm } from '../../docs/js/importar.js';
const T = torneios(), facs = D.fac.map(f => f.id), lim = (v, a, b) => Math.min(b, Math.max(a, v)), arr = (v, n = 0) => Math.round(v * 10 ** n) / 10 ** n;
// percentagem de vitórias em GTs na época de setembro a dezembro, publicada pela Woehammer a 16 de dezembro de 2026
const WOE = { SY: [55.9, 1139], NT: [55.7, 414], DoK: [54.9, 488], DoT: [54.7, 490], ID: [54, 365], KH: [53.1, 178], KO: [52.8, 338], BoK: [52.6, 543], LRL: [52.5, 487], SG: [52, 763], OM: [51.2, 888], HoH: [50.9, 424], StD: [49.6, 787], ST: [49.5, 765], MoN: [48.8, 558], SN: [48.5, 687], SE: [47.9, 807], KB: [47.7, 392], IJ: [46.9, 541], CoS: [46.8, 631], FE: [46.7, 350], OB: [45, 402], GG: [43.9, 505], HS: [43.2, 222], SoB: [33.5, 264] };
const mods = Object.fromEntries(facs.map(f => [f, modelo(T, f)]));
// uso das battle tactics: parte das listas de torneio que leva cada carta, e vitórias no Worlds puxadas para 50% quando há poucos jogos
const usoDe = l => Object.fromEntries(D.cartas.map(([c]) => [c, arr(l.filter(t => t.L.cartas.includes(c)).length / (l.length || 1), 3)])), comCartas = T.filter(t => t.L.cartas.length === 2), ug = usoDe(comCartas);
const CARTAS = { geral: Object.fromEntries(D.cartas.map(([c]) => { const l = comCartas.filter(t => t.mundial && t.L.cartas.includes(c)), j = l.reduce((s, t) => s + t.n, 0), w = l.reduce((s, t) => s + t.w + t.d / 2, 0); return [c, [ug[c], arr((w + 120) / (j + 240) * 100, 1)]]; })), fac: Object.fromEntries(facs.map(f => { const l = comCartas.filter(t => t.f === f); return [f, { n: l.length, c: usoDe(l) }]; })) };

/** Previsão: resultados recentes, mais o que as listas típicas poupam em pontos e as mudanças de regras. */
function prever(f) {
  const m = mods[f], w = T.filter(t => t.f === f && t.mundial), g = w.reduce((s, t) => s + t.w + t.d / 2, 0), n = w.reduce((s, t) => s + t.n, 0), [a, na] = WOE[f], base = (a * na + (n ? g / n * 100 : 50) * n * 1.3 + 50 * 250) / (na + n * 1.3 + 250);
  const dif = m.l.map(t => R.entradas(t.L).reduce((s, x) => s + mudou(ix.u.get(x.e.u)) * (x.e.r ? 2 : 1), 0) * t.peso).reduce((s, v) => s + v, 0) / m.W;
  const reg = (AJUSTES[f] || []).reduce((s, [k, v]) => { const u = D.u.find(x => x.f === f && nm(x.n) === nm(k)), uso = k === '*' ? 1 : u ? Math.max(.12, m.P(u.id)) : Math.max(.15, (m.it.get(k) || m.fo.get(k) || 0) / m.W); return s + v * uso; }, 0);
  const ef = lim(-dif / 20 * .55, -2.5, 4) + lim(reg * 3, -2.5, 3) + (f === 'SN' ? 0 : 0);
  return { base: arr(base, 1), dif: Math.round(dif), v: arr(base + ef, 1), ef: arr(ef, 1), n: m.l.length, w: w.length };
}
const meta = Object.fromEntries(facs.map(f => [f, prever(f)]));
const datas = T.map(t => t.dia).sort();
print(JSON.stringify({ v: 1, data: globalThis.HOJE || '', pontos: D.versao.pontos, listas: T.length, mundial: T.filter(t => t.mundial).length, ate: datas.at(-1), cartas: CARTAS, meta }));
