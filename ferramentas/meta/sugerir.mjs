// Escreve docs/sugestoes.json. Uso: ver ferramentas/meta/correr.sh
import * as R from '../../docs/js/regras.js';
import * as M from '../../docs/js/matchup.js';
import * as P from '../../docs/js/planos.js';
import { torneios, D, ix, ESTILOS, estilosDe, perfil, ficha } from './base.mjs';
import { modelo, mudou, ANTES } from './modelo.mjs';
import { procurar, comum, semente } from './gerar.mjs';
import { AJUSTES } from './ajustes.mjs';
import { nm } from '../../docs/js/importar.js';
const so = globalThis.FACOES || null, VOLTAS = globalThis.VOLTAS || 3500, T = torneios(), facs = D.fac.map(f => f.id), lim = (v, a, b) => Math.min(b, Math.max(a, v)), arr = (v, n = 0) => Math.round(v * 10 ** n) / 10 ** n;
// percentagem de vitórias em GTs na época de setembro a dezembro, publicada pela Woehammer a 16 de dezembro de 2026
const WOE = { SY: [55.9, 1139], NT: [55.7, 414], DoK: [54.9, 488], DoT: [54.7, 490], ID: [54, 365], KH: [53.1, 178], KO: [52.8, 338], BoK: [52.6, 543], LRL: [52.5, 487], SG: [52, 763], OM: [51.2, 888], HoH: [50.9, 424], StD: [49.6, 787], ST: [49.5, 765], MoN: [48.8, 558], SN: [48.5, 687], SE: [47.9, 807], KB: [47.7, 392], IJ: [46.9, 541], CoS: [46.8, 631], FE: [46.7, 350], OB: [45, 402], GG: [43.9, 505], HS: [43.2, 222], SoB: [33.5, 264] };
const mods = Object.fromEntries(facs.map(f => [f, modelo(T, f)]));
// uso das battle tactics: parte das listas de torneio que leva cada carta, e vitórias no Worlds puxadas para 50% quando há poucos jogos
const usoDe = l => Object.fromEntries(D.cartas.map(([c]) => [c, arr(l.filter(t => t.L.cartas.includes(c)).length / (l.length || 1), 3)])), comCartas = T.filter(t => t.L.cartas.length === 2), ug = usoDe(comCartas);
const CARTAS = { geral: Object.fromEntries(D.cartas.map(([c]) => { const l = comCartas.filter(t => t.mundial && t.L.cartas.includes(c)), j = l.reduce((s, t) => s + t.n, 0), w = l.reduce((s, t) => s + t.w + t.d / 2, 0); return [c, [ug[c], arr((w + 120) / (j + 240) * 100, 1)]]; })), fac: Object.fromEntries(facs.map(f => { const l = comCartas.filter(t => t.f === f); return [f, { n: l.length, c: usoDe(l) }]; })) };
for (const f of facs) mods[f].usoCartas = { geral: CARTAS.geral, fac: CARTAS.fac[f].c, n: CARTAS.fac[f].n };

/** Previsão: resultados recentes, mais o que as listas típicas poupam em pontos e as mudanças de regras. */
function prever(f) {
  const m = mods[f], w = T.filter(t => t.f === f && t.mundial), g = w.reduce((s, t) => s + t.w + t.d / 2, 0), n = w.reduce((s, t) => s + t.n, 0), [a, na] = WOE[f], base = (a * na + (n ? g / n * 100 : 50) * n * 1.3 + 50 * 250) / (na + n * 1.3 + 250);
  const dif = m.l.map(t => R.entradas(t.L).reduce((s, x) => s + mudou(ix.u.get(x.e.u)) * (x.e.r ? 2 : 1), 0) * t.peso).reduce((s, v) => s + v, 0) / m.W;
  const reg = (AJUSTES[f] || []).reduce((s, [k, v]) => { const u = D.u.find(x => x.f === f && nm(x.n) === nm(k)), uso = k === '*' ? 1 : u ? Math.max(.12, m.P(u.id)) : Math.max(.15, (m.it.get(k) || m.fo.get(k) || 0) / m.W); return s + v * uso; }, 0);
  const ef = lim(-dif / 20 * .55, -2.5, 4) + lim(reg * 3, -2.5, 3) + (f === 'SN' ? 0 : 0);
  return { base: arr(base, 1), dif: Math.round(dif), v: arr(base + ef, 1), ef: arr(ef, 1), n: m.l.length, w: w.length };
}
const meta = Object.fromEntries(facs.map(f => [f, prever(f)]));
/** Adversários prováveis: uma lista forte de cada uma das fações que mais se devem ver. */
const provas = facs.map(f => [f, meta[f].v * Math.sqrt(T.filter(t => t.f === f && t.mundial).length + 3)]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([f]) => ({ f, L: [...mods[f].l].sort((a, b) => (b.mundial - a.mundial) || b.taxa - a.taxa)[0].L })).map(x => ({ f: x.f, us: M.deLista(ix, x.L) }));

const nomes = (l, n = 3) => { const x = [...new Set(l)].slice(0, n); return x.length > 1 ? `${x.slice(0, -1).join(', ')} e ${x.at(-1)}` : x[0]; }, curto = u => u.n.replace(/^Scourge of Aqshy /, '').split(',')[0];
function explicar(m, x, estilo) {
  const L = x.L, es = R.entradas(L).map(y => ({ u: ix.u.get(y.e.u), e: y.e, c: R.custoUnidade(ix, y.e) })), us = M.deLista(ix, L), p = [];
  const muda = new Map(); for (const y of es) { const d = mudou(y.u) * (y.e.r ? 2 : 1); if (d) muda.set(curto(y.u), (muda.get(curto(y.u)) || 0) + d); }
  const desce = [...muda].filter(v => v[1] < 0).sort((a, b) => a[1] - b[1]), sobe = [...muda].filter(v => v[1] > 0).sort((a, b) => b[1] - a[1]), tot = [...muda.values()].reduce((s, v) => s + v, 0);
  if (desce.length && tot < 0) p.push(`Custa menos ${-tot} pts do que em outubro: ${nomes(desce.map(v => `${v[0]} (−${-v[1]})`), 4)}${sobe.length ? `. Sobe ${nomes(sobe.map(v => `${v[0]} (+${v[1]})`), 2)}` : ''}.`);
  else if (sobe.length) p.push(`Custa mais ${tot} pts do que em outubro, por causa de ${nomes(sobe.map(v => `${v[0]} (+${v[1]})`), 3)}.`);
  const itens = new Set([...es.map(y => nm(y.u.n)), ...es.flatMap(y => (y.e.m || []).map(z => nm(z[1]))), nm(L.form || '')]); for (const t of new Set((AJUSTES[m.f] || []).filter(([k, , t]) => t && (k === '*' || itens.has(nm(k)))).map(z => z[2]))) p.push(t + '.');
  const dn = u => Math.max(ficha(u).cb, ficha(u).ti), mart = [...es].sort((a, b) => dn(b.u) * b.c - dn(a.u) * a.c).filter(y => dn(y.u) > 22), seg = es.filter(y => !y.u.ks.has('HERO')).map(y => ({ y, k: P.medir(y.u, y.e.r) })).filter(z => z.k.ctl >= 8).sort((a, b) => b.k.ctl * Math.sqrt(b.k.vida) - a.k.ctl * Math.sqrt(a.k.vida)), rap = es.filter(y => ficha(y.u).mv >= 10 && !y.u.ks.has('HERO'));
  const papeis = [mart.length ? `Quem bate: ${nomes(mart.map(y => curto(y.u)))}.` : '', seg.length ? `Quem segura objetivos: ${nomes(seg.map(z => curto(z.y.u)), 2)}.` : es.some(y => P.medir(y.u, y.e.r).ctl >= 5) ? 'Sem tropas para segurar objetivos: são os heróis e os monstros que os disputam.' : 'Falta-lhe quem segure objetivos: usa o dano para os limpar.', rap.length ? `Quem chega longe: ${nomes(rap.map(y => curto(y.u)), 2)}.` : ''].filter(Boolean);
  const av = P.avaliar(ix, us), or = [...av.planos].sort((a, b) => b.nota - a.nota), mu = provas.filter(z => z.f !== m.f).map(z => ({ f: z.f, r: M.analisar(ix, us, z.us).razao })).sort((a, b) => b.r - a.r), md = Math.exp(mu.reduce((s, z) => s + Math.log(z.r), 0) / mu.length);
  return { p, papeis, plano: [or[0].nome, or.at(-1).nome], mu: Object.fromEntries(mu.map(z => [z.f, Math.log(z.r)])), dano: arr(md, 2), fixo: av.fixo.map(v => arr(v, 2)) };
}
const magra = L => ({ f: L.f, aor: L.aor, form: L.form, mag: L.mag, ora: L.ora, man: L.man, terr: L.terr, fases: L.fases, cartas: L.cartas, regs: L.regs, aux: L.aux, ror: L.ror, geral: L.geral });
function parecida(m, L) { const c = m.l.map(t => ({ t, c: comum(L, t.L) })).sort((a, b) => b.c - a.c), x = c[0]; return x && { c: Math.round(x.c * 100), ev: x.t.ev, pos: x.t.pos, r: [x.t.w, x.t.d, x.t.l] }; }

const saida = {};
for (const f of facs) {
  if (so && !so.includes(f)) continue; const m = mods[f], l = [];
  const visto = {}; for (const t of m.l) for (const e0 of estilosDe(t.L)) { const e = e0 + (t.L.aor || ''); (visto[e] ||= { n: 0, w: 0, j: 0, pos: 0, eq: 0 }); visto[e].n++; visto[e].eq += t.eq ? 1 : 0; visto[e].w += t.w + t.d / 2; visto[e].j += t.n; if (t.mundial && (!visto[e].pos || t.pos < visto[e].pos)) visto[e].pos = t.pos; }
  for (const e in ESTILOS) for (const a of [null, ...ix.f.get(f).aor.map(x => x.id)]) {
    semente(f.length * 31 + e.length * 7 + (a ? a.length : 0) + 11); let r = procurar(m, e, a, { voltas: VOLTAS, sementes: a ? 2 : 4 }); if (!r.length && visto[e + (a || '')]) r = procurar(m, e, a, { voltas: VOLTAS, sementes: 5, livre: 1 }); if (!r.length) continue;
    // das três melhores fica a que também se sai bem contra o meta
    const x = r.slice(0, 3).map(y => ({ ...y, ex: explicar(m, y, e) })).map(y => ({ ...y, tot: y.v + lim(Math.log(y.ex.dano) * .12, -.12, .12) })).sort((p, q) => q.tot - p.tot)[0];
    l.push({ e, a, ...x, jogado: a ? Math.round((m.fo.get('a:' + a) || 0) / m.W * 100) : null });
  }
  const ha = e => visto[e]?.n || 0, normais = l.filter(x => !x.a).filter(x => ha(x.e) ? x.v > -.25 : x.e !== 'tiro' && x.v > .2).sort((p, q) => (ha(q.e) > 0) - (ha(p.e) > 0) || q.tot - p.tot).filter((x, i, t) => ha(x.e) || t.slice(0, i).filter(y => !ha(y.e)).length < 1), ren = l.filter(x => x.a).sort((p, q) => q.jogado - p.jogado || q.tot - p.tot), ficam = [...normais], usados = new Set();
  // Armies of Renown: no máximo 3, um estilo de cada, e só se não forem muito piores
  for (const x of ren) { if (usados.has(x.a) || usados.size >= 3) continue; const par = normais.find(y => y.e === x.e); if (x.jogado < 2 && x.v < -.55) continue; if (par && comum(par.L, x.L) > .85) continue; usados.add(x.a); ficam.push(x); }
  const dif = []; for (const x of ficam.sort((p, q) => q.tot - p.tot)) if (!dif.some(y => comum(y.L, x.L) > .88)) dif.push(x);
  saida[f] = dif.map(x => { const pr = parecida(m, x.L), v = visto[x.e + (x.a || '')], conf = pr && pr.c >= 60 && v?.n >= 3 ? 2 : pr && pr.c >= 40 && v ? 1 : 0; return { e: x.e, conf, nota: arr(x.tot, 2), L: magra(x.L), pts: R.resumo(ix, x.L).total, visto: v ? [v.n, Math.round(v.w / v.j * 100), v.pos, v.eq] : null, mon: perfil(x.L).mon, par: pr, ...x.ex }; }).sort((p, q) => q.conf - p.conf || q.nota - p.nota);
}
// match-ups: comparados com o que as outras listas sugeridas fazem contra o mesmo adversário
const todas = Object.values(saida).flat(), md0 = {}; for (const z of provas) { const v = todas.map(x => x.mu[z.f]).filter(v => v !== undefined); md0[z.f] = v.reduce((s, y) => s + y, 0) / (v.length || 1); }
for (const x of todas) { const g = Object.values(x.mu).reduce((s, v) => s + v, 0) / Object.values(x.mu).length, r = Object.entries(x.mu).map(([f, v]) => [f, v - md0[f]]).sort((a, b) => b[1] - a[1]); x.forte = r.slice(0, 2).map(z => z[0]); x.fraco = r.slice(-2).reverse().map(z => z[0]); const a = r.reduce((s, z) => s + z[1], 0) / r.length; x.esp = Math.sqrt(r.reduce((s, z) => s + (z[1] - a) ** 2, 0) / r.length); delete x.mu; }
const corte = todas.map(x => x.esp).sort((a, b) => b - a)[Math.floor(todas.length * .15)] || 9;
for (const x of todas) { if (x.L.f !== 'SoB' && (x.mon >= .85 || x.esp >= corte || (x.visto && x.visto[0] >= 3 && x.visto[3] / x.visto[0] >= .6))) x.eq = 1; x.esp = arr(x.esp, 2); delete x.mon; }
const datas = T.map(t => t.dia).sort();
print(JSON.stringify({ v: 1, data: globalThis.HOJE || '', pontos: D.versao.pontos, listas: T.length, mundial: T.filter(t => t.mundial).length, ate: datas.at(-1), provas: provas.map(x => x.f), cartas: CARTAS, meta, fac: saida }));
