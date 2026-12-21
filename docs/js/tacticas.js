// Que battle tactics encaixam melhor numa lista. Junta o que cada carta pede, o que a lista tem e o que se joga em torneio.
import * as X from './dano.js';
import * as P from './planos.js';

const cacheD = new Map();
/** Parte do alvo que a unidade destrói, em pontos por cada 100: combate e tiro. */
export function dano(ix, u) {
  if (cacheD.has(u.id)) return cacheD.get(u.id); const alvos = ['Chaos Warriors', 'Liberators', 'Gluttons'].map(n => ix.D.u.find(x => x.n === n)), c = Math.max(40, u.c || 100);
  const f = (ph, carga) => !X.temFase(u, ph) ? 0 : alvos.reduce((s, a) => s + Math.max(...(u.alt || [0]).map((_, alt) => { const r = X.calcular({ u, alt, carga }, { u: a }, ph); return r.pmf.reduce((t, p, i) => t + p * i, 0) / r.max * a.c; })), 0) / alvos.length;
  const r = { cb: f('combate', 1) / c * 100, ti: f('tiro', 0) / c * 100 }; cacheD.set(u.id, r); return r;
}
/** O que interessa às cartas, numa lista [{u, r, tot, pts}]. */
export function medir(ix, us) {
  const m = P.medidas(ix, us), g = m.g, conta = f => g.reduce((s, x) => s + (f(x) ? x.q : 0), 0), parte = f => g.reduce((s, x) => s + f(x) * x.pts * x.q, 0) / m.pts, h = x => x.u.ks.has('HERO');
  return { n: m.n, rap: conta(x => x.mv >= 10 || x.u.res), leves: conta(x => !h(x) && x.pts <= 140), ctl: m.porPts[1], vida: m.porPts[2], cb: parte(x => dano(ix, x.u).cb), ti: parte(x => dano(ix, x.u).ti), mag: conta(x => [...x.u.ks].some(k => k === 'WIZARD')), her: conta(h), chefe: Math.max(0, ...g.filter(h).map(x => (x.mv >= 9 ? 1 : .5) * Math.min(1, x.vida / 30))), mv: parte(x => Math.min(14, x.mv)) };
}

// média e desvio-padrão em 604 listas de torneio do fim de 2026
export const NORMA = { n: [9.4, 2.13], rap: [2.99, 1.85], leves: [2.05, 1.74], ctl: [63.9, 19.6], vida: [220, 43.3], cb: [28.7, 7.14], ti: [5.38, 5], mag: [1.51, 1], her: [4.23, 2.2], chefe: [.73, .274], mv: [7.87, 1.65] };
// o que cada carta pede: [medida, peso, se a lista tem, se lhe falta]
const PEDE = {
  'Blazing Onslaught': [['ti', .35, 'strong shooting', 'little shooting'], ['mv', .2, 'a fast list', 'a slow list'], ['cb', .12, 'high damage', 'low damage'], ['n', -.2, '', '']],
  'Siege of Ashes': [['vida', .35, 'durable units', 'fragile units'], ['ctl', .3, 'high Control', 'low Control'], ['mv', -.2, 'a slow list', ''], ['n', .15, 'many units', 'few units']],
  'Flanking Firestorm': [['rap', .35, 'fast units', 'few fast units'], ['mv', .25, 'a fast list', 'a slow list'], ['leves', .25, 'cheap units', 'few cheap units']],
  Smokescreen: [['ctl', .45, 'high Control', 'low Control'], ['cb', .25, 'high damage', 'low damage'], ['vida', .15, 'durable units', ''], ['leves', .1, 'cheap units', 'few cheap units']],
  'Burning for Vengeance': [['rap', .3, 'fast units', 'few fast units'], ['leves', .3, 'cheap units', 'few cheap units'], ['n', .25, 'many units', 'few units'], ['chefe', .15, '', '']],
  'Legend of the Parch': [['vida', .4, 'durable units', 'fragile units'], ['chefe', .3, 'a strong HERO', 'no strong, mobile HERO'], ['cb', .25, 'high damage', 'low damage'], ['leves', -.2, '', '']],
  'Scorched Earth': [['n', .3, 'many units', 'few units'], ['leves', .3, 'cheap units', 'few cheap units'], ['rap', .25, 'fast units', 'few fast units'], ['her', .15, 'many HEROES', 'few HEROES']],
};
// parte das listas que leva a carta e vitórias no Worlds, para quando não há números mais recentes
export const USO = { 'Blazing Onslaught': [.45, 50], 'Siege of Ashes': [.67, 50], 'Flanking Firestorm': [.17, 52], Smokescreen: [.07, 47], 'Burning for Vengeance': [.56, 50], 'Legend of the Parch': [.08, 46], 'Scorched Earth': [.005, 50] };
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), log = p => Math.log(lim(p, .01, .97) / (1 - lim(p, .01, .97)));
/** Avalia as 7 cartas. uso: {geral: {carta: [parte, vitórias]}, fac: {carta: parte}, n: listas da fação}. */
export function avaliar(ix, us, uso) {
  const m = medir(ix, us), z = Object.fromEntries(Object.keys(NORMA).map(k => [k, lim((m[k] - NORMA[k][0]) / NORMA[k][1], -2, 2)])), g = uso?.geral || USO;
  return ix.D.cartas.map(([c]) => { const p = PEDE[c] || [], cabe = p.reduce((s, [k, w]) => s + w * z[k], 0), [parte, vit] = g[c] || USO[c], f = uso?.fac ? (uso.fac[c] || 0) * uso.n : 0, pf = uso?.fac ? (f + parte * 8) / (uso.n + 8) : parte;
    const x = p.map(([k, w, sim, nao]) => ({ v: w * z[k], t: w * z[k] > 0 ? sim : nao })).filter(y => y.t && Math.abs(y.v) >= .06).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
    return { c, cabe, nota: cabe + .6 * log(pf) + lim((vit - 50) / 8, -.5, .4), uso: parte, favor: x.filter(y => y.v > 0).map(y => y.t), contra: x.filter(y => y.v < 0).map(y => y.t), v: cabe >= .25 ? 2 : cabe > -.25 ? 1 : 0 }; }).sort((a, b) => b.nota - a.nota);
}
export const recomendar = (ix, us, uso) => avaliar(ix, us, uso).slice(0, 2).map(x => x.c);

/** Great Plan dos Seraphon: as 5 fases da melhor para a pior, com a razão. terr: leva o Realmshaper Engine. */
export function fases(ix, us, terr) {
  const m = medir(ix, us), mag = us.filter(x => { const k = ix.u.get(x.u).ks; return k.has('WIZARD') || k.has('PRIEST'); }).length, r = (f, v, t) => ({ f, v, t });
  return [r('Destroy the Malefactor', .55 + lim((m.cb + m.ti - 34) / 40, -.2, .3), `Damage: ${Math.round(m.cb + m.ti)} points destroyed per 100.`),
    r('Awaken the Ley Lines', mag >= 4 ? .95 : mag === 3 ? .75 : mag === 2 ? .45 : .1, `${mag} WIZARD or PRIEST units in the list.`),
    r('Protect the Realmshaper', terr ? .7 + lim((m.ctl - 64) / 200, -.1, .1) : 0, terr ? 'The list has a Realmshaper Engine.' : 'The list has no Realmshaper Engine.'),
    r('Scour the Corruption', .4 + lim((m.rap - 3) / 10, -.25, .25) + lim((m.ctl - 64) / 200, -.1, .1), `${m.rap} fast units in the list.`),
    r('Restore the Astromatrix', .25 + lim((m.rap + m.leves - 5) / 12, -.2, .35), `${m.rap} fast and ${m.leves} cheap units in the list.`)].sort((a, b) => b.v - a.v);
}
