// Nota de uma lista: o que se joga e ganha, as mudanças de dezembro, os números das unidades e o que combina com o quê.
import * as R from '../../docs/js/regras.js';
import { nm } from '../../docs/js/importar.js';
import { D, ix, ficha, torneios } from './base.mjs';
import { AJUSTES } from './ajustes.mjs';
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
// custos de outubro: só para medir a mudança. O CSV tinha ainda o livro antigo dos Seraphon.
const csv = readFile('dados/wahapedia-csv/Warscrolls.csv').split('\n').map(l => l.split('|')), cab = csv[0].map(x => x.replace(/^\uFEFF/, '')), ic = cab.indexOf('Cost');
export const ANTES = new Map(csv.slice(1).filter(l => +l[ic] > 0).map(l => [l[0], +l[ic]]));
export const mudou = u => { const a = ANTES.get(u.id); return a && a !== u.c && u.f !== 'SN' ? u.c - a : 0; };
const num = (k, f) => { const v = D.u.filter(u => u.c && !u.ar).map(f).sort((a, b) => a - b), m = v[Math.floor(v.length / 2)], d = v[Math.floor(v.length * .84)] - m; return x => lim((x - m) / (d || 1), -2, 2); };
const zc = num('cb', u => ficha(u).cb), zv = num('v', u => Math.log(ficha(u).vida)), zk = num('k', u => ficha(u).ctl);

export function modelo(T, f, opc = {}) {
  const l = T.filter(t => t.f === f), W = l.reduce((s, t) => s + t.peso, 0) || 1, palpite = opc.antes ? 0 : Math.max(0, 1 - 1.5 * l.filter(t => t.nova).reduce((s, t) => s + t.peso, 0) / W), /* as listas já feitas com os pontos novos substituem o palpite sobre as mudanças */ txf = l.reduce((s, t) => s + t.taxa, 0) / (l.length || 1) || .5;
  const uso = new Map(), re = new Map(), it = new Map(), fo = new Map(), par = new Map(), lo = {}, n = new Map(), tx = new Map(), ct = new Map(), terr = new Map(), ror = new Map(); let wr = 0;
  const soma = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  for (const t of l) {
    const c = new Map(), L = t.L; wr += t.peso;
    for (const { e } of R.entradas(L)) { soma(c, e.u, 1); if (e.r) soma(re, e.u, t.peso); soma(re, e.u + '#', t.peso); for (const m of e.m || []) { soma(it, m[1], t.peso); soma(it, e.u + '|' + m[1], t.peso); } }
    for (const [u, k] of c) { for (let i = 1; i <= k; i++) soma(uso, `${u}:${i}`, t.peso); soma(n, u, 1); soma(tx, u, t.taxa); }
    const us = [...c.keys()].sort(); for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) soma(par, us[i] + us[j], 1);
    soma(fo, L.aor ? 'a:' + L.aor : L.form || '-', t.peso); for (const k of ['mag', 'ora', 'man']) if (L[k]) soma(lo[k] ||= new Map(), L[k], t.peso); if (L.cartas.length === 2) soma(ct, L.cartas.join('|'), t.peso); if (L.terr) soma(terr, L.terr, t.peso); if (L.ror) soma(ror, L.ror, t.peso);
  }
  const aj = new Map((AJUSTES[f] || []).map(([k, v]) => [nm(k), v])), geral = aj.get('*') || 0;
  const P = (u, k = 1) => (uso.get(`${u}:${k}`) || 0) / W;
  /** Qualidade de uma unidade por ponto. k: qual das cópias. */
  const q = (u, k = 1, r = 0) => {
    const popular = lim(Math.log((P(u.id, k) + .02) / .16), -1.8, 1.7) * .42, a = mudou(u), preco = a ? lim(-3.2 * Math.log(u.c / (u.c - a)), -.45, .45) * palpite : 0;
    const x = ficha(u), num = (zc(Math.max(x.cb, x.ti * 1.25)) * .5 + zv(Math.log(x.vida)) * .3 + zk(x.ctl) * .2) * (u.ks.has('HERO') ? .07 : .16), nn = n.get(u.id) || 0, ganha = nn ? lim((tx.get(u.id) / nn - txf) * nn / (nn + 8) * 3.2, -.35, .35) : 0;
    const rr = re.get(u.id + '#') ? (re.get(u.id) || 0) / re.get(u.id + '#') : .4, ref = u.ref && u.t > 0 ? (r ? lim((rr - .45) * .35, -.15, .2) : lim((.55 - rr) * .25, -.12, .12)) : 0;
    return popular + preco + num + ganha + ref + ((aj.get(nm(u.n)) || 0) + geral) * palpite;
  };
  const nl = l.length, junto = (a, b) => { const na = n.get(a) || 0, nb = n.get(b) || 0; if (na < 2 || nb < 2) return 0; const c = par.get(a < b ? a + b : b + a) || 0; return lim(Math.log((c + .6) / (na * nb / nl + .6)), -1.2, 1) * Math.min(1, Math.min(na, nb) / 6); };
  const forma = k => lim(Math.log(((fo.get(k) || 0) / W + .04) / .25), -1.6, 1.2) * .25 + (aj.get(nm(k.replace(/^a:/, ''))) || 0) * palpite;
  /** Nota total. Só a composição: melhorias contam pouco. */
  const nota = L => {
    const es = R.entradas(L), c = new Map(); let s = 0, p = 0;
    for (const { e } of es) { const u = ix.u.get(e.u), k = (c.get(u.id) || 0) + 1; c.set(u.id, k); const w = R.custoUnidade(ix, e); s += q(u, k, e.r) * w; p += w; }
    const us = [...c.keys()]; let j = 0, m = 0; for (let i = 0; i < us.length; i++) for (let o = i + 1; o < us.length; o++) { j += junto(us[i], us[o]); m++; }
    const seg = es.filter(({ e }) => { const u = ix.u.get(e.u); return (parseInt(u.s[2]) || 0) * u.t * (e.r ? 2 : 1) >= 5; }).length;
    if (L.ror) { const r = ix.ror.get(L.ror), v = lim(Math.log(((ror.get(L.ror) || 0) / W + .02) / .16), -1.8, 1.2) * .42; s += v * r.c; p += r.c; }
    return s / Math.max(1, p) + (m ? j / m * .55 : 0) + forma(L.aor ? 'a:' + L.aor : L.form || '-') * .5 - Math.max(0, 5 - seg) * .06;
  };
  return { f, l, W, q, P, nota, junto, forma, it, lo, ct, terr, ror, fo, n, uso, txf, aj };
}
export const correl = (x, y) => { const n = x.length, a = x.reduce((s, v) => s + v, 0) / n, b = y.reduce((s, v) => s + v, 0) / n; let c = 0, d = 0, e = 0; x.forEach((v, i) => { c += (v - a) * (y[i] - b); d += (v - a) ** 2; e += (y[i] - b) ** 2; }); return c / Math.sqrt(d * e || 1); };
