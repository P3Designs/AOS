// Números de cada lista escolhida, comparados com todas as listas de torneio. Serve de base às análises.
import * as R from '../../docs/js/regras.js';
import * as X from '../../docs/js/dano.js';
import * as E from '../../docs/js/efeitos.js';
import * as B from '../../docs/js/batalha.js';
import * as P from '../../docs/js/planos.js';
import * as M from '../../docs/js/matchup.js';
import { torneios, D, ix } from './base.mjs';
const man = { s: ['', '4+', '1', '1', ''], t: 10, ks: new Set(), w: [], k: [] }, men = { s: ['', '', '', '', ''], t: 10, k: [], ks: new Set(), alt: null, w: [['x', '', '3', '3+', '3+', '1', '1', '']] };
const melhor = (u, o, f) => Math.max(0, ...(u.alt || [0]).map((_, alt) => X.calcular({ u, alt, ...o }, { u: man, ward: 0 }, f).media));
export function medir(L) {
  const ctx = B.contexto(ix, L), us = B.emJogo(ix, L).map(x => { const u = x.u, tot = x.ror ? x.m : u.t * (x.e.r ? 2 : 1), fa = E.ligados(ix, u, 'a', { ctx, m: x.ms }), fd = E.ligados(ix, u, 'd', { ctx, m: x.ms });
    const alvo = { ...u, t: tot }, leva = X.calcular({ u: men, n: 10 }, { u: alvo, tot, fx: fd }, 'combate'), bruto = X.media(X.ataque(men.w[0], {}, { save: '7+', ks: new Set() })) * 30;
    return { u, r: x.e.r, ror: x.ror, n: tot, ms: x.ms, cb: melhor(u, { r: x.e.r, tot, carga: 1, fx: fa }, 'combate'), ti: X.temFase(u, 'tiro') ? melhor(u, { r: x.e.r, tot, fx: fa }, 'tiro') : 0, alc: Math.max(0, ...u.w.map(w => parseInt(w[1]) || 0)), hp: B.vidaMax(x), ef: B.vidaMax(x) * bruto / Math.max(.01, leva.media), ctl: (parseInt(u.s[2]) || 0) * tot, mv: P.mover(u.s[0]), her: u.ks.has('HERO') }; });
  const s = f => us.reduce((z, x) => z + f(x), 0), cons = u => { const m = u.k.join().match(/(?:WIZARD|PRIEST) \((\d)\)/); return m ? +m[1] : u.ks.has('WIZARD') || u.ks.has('PRIEST') ? 1 : 0; };
  return { us, t: { ef: s(x => x.ef), hp: s(x => x.hp), ctl: s(x => x.ctl), cb: s(x => x.cb), ti: s(x => x.ti), rapido: s(x => x.mv >= 10 ? 1 : 0), reserva: s(x => x.u.res ? 1 : 0), magia: s(x => cons(x.u)), unidades: us.length, pesado: s(x => x.cb >= 14 ? 1 : 0), alcance: s(x => x.cb * (x.mv + 7)) / Math.max(1, s(x => x.cb)), drops: R.resumo(ix, L).drops } };
}
const A = JSON.parse(readFile(globalThis.ENTRADA)), todas = torneios().map(t => medir(t.L).t), ch = Object.keys(todas[0]), ord = Object.fromEntries(ch.map(k => [k, todas.map(x => x[k]).sort((a, b) => a - b)])), pc = (k, v) => Math.round(ord[k].filter(x => x < v).length / ord[k].length * 100);
const r1 = v => Math.round(v * 10) / 10, out = {};
for (const f in A) out[f] = A[f].map(x => { const m = medir(x.L), av = P.avaliar(ix, M.deLista(ix, x.L)), o = [...av.planos].sort((a, b) => b.nota - a.nota); return { tot: Object.fromEntries(ch.map(k => [k, [r1(m.t[k]), pc(k, m.t[k])]])), us: m.us.map(y => ({ id: y.u.id, n: y.u.n, r: y.r, ror: y.ror, mini: y.n, cb: r1(y.cb), ti: r1(y.ti), alc: y.alc, hp: y.hp, ef: r1(y.ef), ctl: y.ctl, mv: y.u.s[0], sv: y.u.s[1], wd: y.u.s[4], ms: (y.ms || []).map(i => D.hab[i][0]) })), planos: [o.slice(0, 3).map(p => p.nome), o.slice(-3).map(p => p.nome)] }; });
print(JSON.stringify(out));
