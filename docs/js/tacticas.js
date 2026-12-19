// Que battle tactics encaixam melhor numa lista. Junta o que cada carta pede, o que a lista tem e o que se joga em torneio.
import * as X from './dano.js';
import * as P from './planos.js';

const cacheD = new Map();
/** Parte do alvo que a unidade destrói, em pontos por cada 100: combate e tiro. */
function dano(ix, u) {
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
const NORMA = { n: [9.4, 2.13], rap: [2.99, 1.85], leves: [2.05, 1.74], ctl: [63.9, 19.6], vida: [220, 43.3], cb: [28.7, 7.14], ti: [5.38, 5], mag: [1.51, 1], her: [4.23, 2.2], chefe: [.73, .274], mv: [7.87, 1.65] };
// o que cada carta pede: [medida, peso, se a lista tem, se lhe falta]
const PEDE = {
  'Blazing Onslaught': [['ti', .35, 'tens tiro para fazer dano em várias fases do turno', 'tens pouco tiro, e a primeira pede dano em 3 fases'], ['mv', .2, 'chegas depressa ao hideout dele', 'demoras a chegar ao hideout dele'], ['cb', .12, 'tens dano para destruir 2 unidades num turno', 'falta-te dano para destruir 2 unidades num turno'], ['n', -.2, '', '']],
  'Siege of Ashes': [['vida', .35, 'aguentas no centro e nos objetivos', 'as tuas unidades aguentam pouco no centro'], ['ctl', .3, 'tens control para ficar com objetivos no território dele', 'tens pouco control para ficar com objetivos no território dele'], ['mv', -.2, 'não pede velocidade, que é o que te falta', ''], ['n', .15, 'tens unidades que cheguem para o centro', 'tens poucas unidades para o centro']],
  'Flanking Firestorm': [['rap', .35, 'tens unidades rápidas para os cantos da mesa', 'faltam-te unidades rápidas para os cantos da mesa'], ['mv', .25, 'a lista é rápida', 'a lista é lenta'], ['leves', .25, 'tens unidades baratas que podes afastar do combate', 'não tens unidades baratas para afastar do combate']],
  Smokescreen: [['ctl', .45, 'ganhas objetivos disputados, porque tens muito control', 'perdes objetivos disputados, porque tens pouco control'], ['cb', .25, 'tens dano para tomar o território dele', 'falta-te dano para tomar o território dele'], ['vida', .15, 'aguentas em objetivos disputados', ''], ['leves', .1, 'tens unidades baratas para perder', 'não tens unidades baratas para perder']],
  'Burning for Vengeance': [['rap', .3, 'tens unidades rápidas para os quatro quartos da mesa', 'tens poucas unidades rápidas para os quatro quartos da mesa'], ['leves', .3, 'tens unidades leves para espalhar', 'tens poucas unidades leves para espalhar'], ['n', .25, 'tens unidades que cheguem para cercar o fugitivo', 'tens poucas unidades para cercar o fugitivo'], ['chefe', .15, '', '']],
  'Legend of the Parch': [['vida', .4, 'os teus heróis e tropas aguentam perto do inimigo', 'a lista é frágil para pôr os heróis perto do inimigo'], ['chefe', .3, 'tens um herói capaz de tomar objetivos', 'falta-te um herói resistente e móvel'], ['cb', .25, 'destróis unidades com charges', 'falta-te dano para destruir unidades com um charge'], ['leves', -.2, '', '']],
  'Scorched Earth': [['n', .3, 'tens unidades que cheguem para incendiar a mesa', 'tens poucas unidades para incendiar a mesa'], ['leves', .3, 'tens unidades leves que podem ficar sem atacar', 'não tens unidades leves que possam ficar sem atacar'], ['rap', .25, 'chegas depressa aos terrenos', 'demoras a chegar aos terrenos'], ['her', .15, 'tens heróis para os Places of Power', 'tens poucos heróis para os Places of Power']],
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
  return [r('Destroy the Malefactor', .55 + lim((m.cb + m.ti - 34) / 40, -.2, .3), 'Basta destruir um HERO, o que acontece em quase todos os jogos.'),
    r('Awaken the Ley Lines', mag >= 4 ? .95 : mag === 3 ? .75 : mag === 2 ? .45 : .1, `Tens ${mag} ${mag === 1 ? 'unidade que lança' : 'unidades que lançam'} feitiços ou orações, para as 5 que são precisas no jogo todo.`),
    r('Protect the Realmshaper', terr ? .7 + lim((m.ctl - 64) / 200, -.1, .1) : 0, terr ? 'Levas o Realmshaper Engine. Só tens de manter inimigos longe dele da ronda 3 em diante.' : 'Precisa do Realmshaper Engine, que não levas.'),
    r('Scour the Corruption', .4 + lim((m.rap - 3) / 10, -.25, .25) + lim((m.ctl - 64) / 200, -.1, .1), 'Pede uma unidade a controlar um terreno no território dele: melhor com unidades rápidas.'),
    r('Restore the Astromatrix', .25 + lim((m.rap + m.leves - 5) / 12, -.2, .35), 'Pede uma unidade perto de cada canto da mesa: só com muitas unidades rápidas ou leves.')].sort((a, b) => b.v - a.v);
}
