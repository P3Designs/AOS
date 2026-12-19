import * as R from '../docs/js/regras.js';
import * as B from '../docs/js/batalha.js';
import * as X from '../docs/js/dano.js';
import * as P from '../docs/js/planos.js';
import * as J from '../docs/js/jogadas.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
let ok = 0, mau = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const sim = (n, v, x) => { if (v) ok++; else { mau++; print('FALHOU', n, x ?? ''); } }, id = (f, n) => D.u.find(u => u.f === f && u.n === n).id;
const be = id('StD', 'Be’lakor, the Dark Master'), cw = id('StD', 'Chaos Warriors'), va = id('StD', 'Varanguard'), li = id('SE', 'Liberators'), sd = id('SE', 'Stormdrake Guard');
const L = { ...R.novaLista('StD'), cartas: [D.cartas[0][0], D.cartas[1][0]], regs: [{ h: { u: be }, us: [{ u: cw }, { u: va }, { u: va }] }] }, adv = { us: [{ u: li }, { u: sd }, { u: li, r: 1 }] };
const F = n => B.FASES.findIndex(f => f[0] === n), novo = (f, meu = true) => ({ ...B.nova(L), fase: F(f), meu });
let j = novo('combate'); const [kb, kc, k1, k2] = B.emJogo(ix, L).map(x => `${x.c}|${x.u.id}`), e0 = `0|${li}`, e1 = `1|${sd}`, e2 = `2|${li}`;
eq('2D6', [J.p2d6(2), J.p2d6(7), J.p2d6(12)], [1, 21 / 36, 1 / 36]); eq('charge a 9"', J.precisa(9), 9); eq('charge a 3,5"', J.precisa(3.5), 3);
let S = J.mesa(ix, L, j, adv); eq('nomes repetidos', S.ele.map(x => x.nome), ['Liberators 1', 'Stormdrake Guard', 'Liberators 2']); eq('sem distâncias não há combates', J.ordemCombate(S), []);
J.acoes.dist(j, k1, e0, 0); J.acoes.carga(j, k1, 1); S = J.mesa(ix, L, j, adv);
{ const o = J.ordemCombate(S), c = X.calcular({ u: ix.u.get(va), carga: 1 }, { u: ix.u.get(li) }, 'combate'); eq('um combate', o.length, 1); sim('igual à calculadora', Math.abs(o[0].g.destroi - c.destroi) < 1e-9); eq('a ameaça é de volta', J.ameacas(S, 'combate').map(x => [x.a.c, x.d.c]), [[e0, k1]]); }
J.acoes.dano(j, e0, 8); S = J.mesa(ix, L, j, adv); eq('dano marcado', [S.ele[0].n, S.ele[0].rest], [1, 2]); sim('quase morta morre quase sempre', J.ordemCombate(S)[0].g.destroi > .95);
J.acoes.dano(j, e0, 2); S = J.mesa(ix, L, j, adv); eq('morta sai', S.ele.length, 2); eq('e deixa de prender', S.eu.some(x => x.preso), false);
// o charge só conta no turno em que foi marcado
j.metade = 1; eq('charge de outro turno', J.mesa(ix, L, j, adv).eu.some(x => x.carga), false); j.metade = 0;
// tiro
{ const L2 = { ...R.novaLista('SE'), regs: [{ h: { u: D.u.find(u => u.f === 'SE' && R.heroi(u)).id }, us: [{ u: sd }, { u: sd }] }] }, a2 = { us: [{ u: cw }, { u: va }] }, t = { ...B.nova(L2), fase: F('tiro') }, ks = B.emJogo(ix, L2).map(x => `${x.c}|${x.u.id}`), q0 = `0|${cw}`, q1 = `1|${va}`, rep = () => { const s = J.mesa(ix, L2, t, a2); return J.repartir(s.eu, s.ele, 'tiro', s.dist); };
  J.acoes.dist(t, ks[1], q0, 24); eq('fora de alcance', rep().length, 0); J.acoes.dist(t, ks[1], q0, 9); eq('ao alcance', rep().length, 1);
  J.acoes.dist(t, ks[1], q1, 0); const pode = ix.u.get(sd).w.some(w => w[1] && /Shoot in Combat/.test(w[7])); eq('em combate só dispara em quem está com ela', rep().map(x => x.d.c), pode ? [q1] : []); }
// charges e avanços
j = novo('investida'); J.acoes.dist(j, k1, e0, 6); J.acoes.dist(j, k2, e0, 18); S = J.mesa(ix, L, j, adv); eq('só quem está a 12"', J.charges(S).map(x => x.a.c), [k1]); eq('avanço usa o movimento', J.avancos(S).find(x => x.a.c === k2).x, 8);
J.acoes.feito(j, k1); eq('já fiz', J.charges(J.mesa(ix, L, j, adv)).length, 0); J.acoes.refazer(j); eq('refazer', J.charges(J.mesa(ix, L, j, adv)).length, 1);
J.acoes.entrou(j, k1, e0); j.fase = F('combate'); S = J.mesa(ix, L, j, adv); eq('entrou em combate', [S.eu.find(x => x.c === k1).carga, J.ordemCombate(S).map(x => x.a.c)], [true, [k1]]);
// pontuação
const pt = (n, o, r = 2) => J.pontos(n, o, r).v;
for (const n of Object.keys(P.PLANOS)) { const t = Object.fromEntries(P.PLANOS[n].obj.map((_, i) => [i, 'eu'])); for (const r of [1, 2]) { eq(`máximo de 10 ${n} ${r}`, J.pontos(n, t, r).r.reduce((s, x) => s + x.v, 0), 10); eq(`sem nada ${n}`, pt(n, {}, r), 0); } eq('ronda 1 com tudo ' + n, pt(n, t, 1), 10); }
eq('um', pt('Into the Fire', { 0: 'eu', 1: 'ele' }), 3); eq('um contra zero', pt('Into the Fire', { 0: 'eu' }), 7); eq('par', pt('Caverns of Slaughter', { 0: 'eu', 3: 'eu' }), 10); eq('dois sem par', pt('Caverns of Slaughter', { 0: 'eu', 1: 'eu' }), 6);
eq('par da ronda', [pt("What's Yours Is Ours", { 1: 'eu', 3: 'eu' }, 1), pt("What's Yours Is Ours", { 1: 'eu', 3: 'eu' }, 2)], [10, 7]); eq('fora de jogo não conta', pt('Into the Fire', { 0: 'eu', 1: 'x' }), 7);
eq('que objetivo vale mais', J.trocasObj('Curse of the Gnaw', { 0: 'eu', 1: 'ele' }, 2).ganhar[0], { i: 3, v: 7 });
{ const o = J.trocasObj('Into the Fire', { 0: 'eu', 1: 'eu', 2: 'ele' }, 2); eq('já no máximo', o.ganhar, []); eq('custa perder', o.perder[0].v, 7); }
eq('dicas para todas as battle tactics', D.cartas.flatMap(c => c[1].map(x => x[1])).filter(n => !J.dicaDe(n)), []);
eq('ciclo do objetivo', [1, 2, 3, 4].map(() => { J.acoes.obj(j, 0); return j.obj[0] || null; }), ['eu', 'ele', 'x', null]);
// ecrã, em todas as fases e fações
for (const f of D.fac) { const g = D.u.filter(u => u.f === f.id && u.c && !u.ar), a = { us: g.slice(0, 8).map(u => ({ u: u.id })) };
  for (let i = 0; i < 9; i++) for (const meu of [true, false]) { const s = { ...B.nova(L), fase: i, meu, plano: D.planos[i][0] }; a.us.forEach((x, n) => [kb, kc, k1, k2].forEach((k, m) => { if ((n + m) % 3 < 2) J.acoes.dist(s, k, `${n}|${x.u}`, J.DIST[(n + m + i) % 6][0]); })); s.vida[k2.split('|')[0]] = { u: va, d: 3 };
    const h = J.vista(ix, L, s, a) + J.vista(ix, L, s, null) + J.folhaDist(ix, L, s, a, k1).c; if (/undefined|NaN|Infinity|\[object|null/.test(h)) { mau++; print('FALHOU ecrã', f.n, i, h.match(/.{50}(undefined|NaN|Infinity|\[object|null).{30}/)?.[0]); } else ok++; } }
print(`${ok} testes de jogadas passaram, ${mau} falharam`);
