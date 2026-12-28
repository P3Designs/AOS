import * as R from '../docs/js/regras.js';
import * as B from '../docs/js/batalha.js';
import * as H from '../docs/js/historico.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
let ok = 0, mau = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const tem = (n, t, x) => { if (t.some(y => y.includes(x))) ok++; else { mau++; print('FALHOU', n, JSON.stringify(t)); } }, id = (f, n) => D.u.find(u => u.f === f && u.n === n).id;
const cw = id('StD', 'Chaos Warriors'), va = id('StD', 'Varanguard'), be = id('StD', 'Be’lakor, the Dark Master'), li = id('SE', 'Liberators');
const c1 = D.cartas[0][0], c2 = D.cartas[1][0], L = { ...R.novaLista('StD'), nome: 'Teste', cartas: [c1, c2], regs: [{ h: { u: be }, us: [{ u: cw }, { u: va }] }] }, adv = { id: 'a1', nome: 'Rui', f: 'SE', us: [{ u: li }, { u: li, r: 1 }] };
const j = B.nova(L); for (let i = 0; i < 3; i++) B.seguinte(j); eq('guarda quem jogou primeiro', j.prims, ['eu']);
j.ronda = 5; j.plano = 'Into the Fire'; j.pv = [[10, 3], [6, 7], [0, 10], [6, 10], [10, 7]]; j.tact = { [c1]: 2, [c2]: 0 }; j.trs = { [c1]: [1, 3] }; j.te = 5; j.prims = ['eu', 'eu', 'ele', 'ele', 'eu'];
j.inim = { [`0|${li}`]: 10 }; j.vida = { '0:0': { u: cw, d: 5 } };
eq('pontos', H.pontosDe(j), { obj: [32, 37], tac: [10, 25], tot: [42, 62] });
const p = H.registar(ix, L, j, adv), r = H.resultado(p); eq('resultado', [r.dif, r.v, r.nome], [-20, -1, 'Major loss']); eq('adversário', [p.ele.nome, p.ele.f, p.ele.us.length], ['Rui', 'SE', 2]);
const lv = ix.u.get(li), cv = ix.u.get(cw); eq('dano em pontos', p.dano, [Math.round(lv.c), Math.round(cv.c * 5 / (cv.s[3] * cv.t))]); eq('previsão guardada', [[0, 1, 2].includes(p.prev.mu), p.prev.pl], [true, null]);
j.pv[0][0] = 99; eq('não muda com a batalha', p.pv[0][0], 10); j.pv[0][0] = 10;
const mk = (a, b, ta, tb, x = {}) => ({ ...p, pv: [[a, b], [0, 0], [0, 0], [0, 0], [0, 0]], tact: { [c1]: ta }, te: tb, ...x }), nm = q => H.resultado(q).nome;
eq('nomes', [nm(mk(10, 5, 0, 0)), nm(mk(10, 6, 0, 0)), nm(mk(5, 10, 0, 0)), nm(mk(6, 10, 0, 0)), nm(mk(5, 5, 1, 1))], ['Major victory', 'Minor victory', 'Major loss', 'Minor loss', 'Draw']);
eq('desempate por battle tactics', [nm(mk(5, 10, 2, 1)), H.resultado(mk(10, 5, 0, 1)).v], ['Minor victory', -1]); eq('desistência', nm(mk(5, 10, 0, 0, { res: 1 })), 'Win'); eq('marcado igual aos pontos', nm(mk(10, 0, 0, 0, { res: 1 })), 'Major victory');
{ const q = { pv: [[5, 3], [0, 0], [0, 0], [0, 0], [0, 0]], tact: { A: 2 }, trs: { A: [1, 0] }, te: 3, tos: { 2: [1, 1, 0] } }, pr = H.porRonda(q); eq('battle tactics por ronda', [pr.rs[0].tot, pr.rs[1].tot, pr.sem], [[10, 3], [0, 10], [5, 5]]); }
{ const q = { pv: [[8, 10], [0, 0], [0, 0], [0, 0], [0, 0]], tact: {}, trs: {}, te: 1, rondas: 1 }, f = { modo: 'editar', p: q }; H.preencher(ix, f, 'bt.0.1', '1', []); eq('corrigir a ronda das battle tactics', [H.porRonda(q).rs[0].tot, H.pontosDe(q).tot], [[8, 15], [8, 15]]); eq('guardado com bt', H.sanear(ix, [{ ...p, bt: [[5, 10], [0, 0], [0, 0], [0, 0], [0, 0]] }])[0].bt[0], [5, 10]); }
eq('rondas pelos pontos', H.registar(ix, L, { ...j, ronda: 1 }, null).rondas, 5);
eq('turnos duplos', H.turnosDuplos(p), [{ r: 3, quem: 'ele' }, { r: 5, quem: 'eu' }]);
const a = H.analisar(ix, p).map(x => x[1]); tem('de onde veio', a, 'mostly from battle tactics (−15, and −5 on objectives)'); tem('pior ronda, com battle tactics', a, 'Worst round: round 3, 5 to 10. The opponent took two turns in a row there.'); tem('melhor ronda, com battle tactics', a, 'Best round: round 1, 15 to 3.'); tem('battle tactics no resumo', a, 'Battle tactics: you completed 2 for 10 points, the opponent 5 for 25.'); tem('objetivos', a, 'You scored 32 of 50'); tem('carta presa', a, `On ${c1} you stopped at`); tem('carta vazia', a, `no battle tactics from ${c2}`); tem('dano', a, 'you destroyed'); tem('previsão', a, 'The app predicted');
tem('troca entre fontes', H.analisar(ix, { ...p, pv: [[10, 0], [10, 0], [0, 0], [0, 0], [0, 0]], tact: {}, te: 3 }).map(x => x[1]), 'You gained 20 points on objectives and gave away 15');
const h = [1, 2, 3, 4, 5].map(i => ({ ...p, id: 'p' + i })), w = { ...mk(10, 0, 1, 0), id: 'w', ele: { nome: '', f: 'SY', us: [] }, plano: null }, m = H.manual(ix, [L]); H.preencher(ix, m, 't0', '50'); H.preencher(ix, m, 't1', '30'); H.preencher(ix, m, 'fac', 'SY');
const e = H.estatisticas([...h, w, m.p]); eq('totais', [e.n, e.w, e.d, e.l, e.completas], [7, 2, 0, 5, 6]); eq('por fação', e.facoes.map(x => [x.k, x.n, x.w, x.l]), [['SE', 5, 0, 5], ['SY', 2, 2, 0]]); eq('primeiro na ronda 1', e.prim.eu, [1, 6]); eq('antiga não conta nas rondas', e.ronda[0].n, 6);
const pd = H.padroes(ix, h); tem('padrão de ronda', pd, 'You tend to fall behind in round 3'); tem('padrão de fação', pd, 'Against Stormcast Eternals you won 0 of 5'); eq('poucas partidas não dão padrões', H.padroes(ix, h.slice(0, 3)), []);
eq('guardar e ler dá igual', H.sanear(ix, JSON.parse(JSON.stringify([p, m.p]))), [p, m.p].map(x => H.sanear(ix, [x])[0])); eq('não perde nada ao limpar', JSON.stringify(H.sanear(ix, [p])[0].pv) + H.sanear(ix, [p])[0].plano, JSON.stringify(p.pv) + p.plano);
eq('lixo não entra', H.sanear(ix, [null, 3, {}, { v: 1, id: 'x', eu: { f: 'nada' } }]), []); eq('valores maus corrigidos', (x => [x.pv[0], x.te, x.res, x.d.length, x.plano])(H.sanear(ix, [{ v: 1, id: 'x', eu: { f: 'SE' }, pv: [[-3, 'a']], te: 99, res: 7, d: '<b>', plano: 'nada' }])[0]), [[0, 0], 6, null, 10, null]);
const mal = { ...p, eu: { ...p.eu, nome: '<img src=x onerror=1>' }, ele: { ...p.ele, nome: '<b>x' }, nota: '<script>', ev: '<i>' };
for (const [n, t] of [['início vazio', H.inicio(ix, [])], ['início', H.inicio(ix, [...h, w, m.p, mal])], ['detalhe', H.detalhe(ix, mal)], ['detalhe antigo', H.detalhe(ix, m.p)], ...['fim', 'editar'].map(x => [x, H.formulario(ix, { modo: x, p: mal }, [L]).c]), ['manual', H.formulario(ix, m, [L]).c]]) { eq('ecrã ' + n, t.match(/.{40}(undefined|NaN|Infinity|\[object|null).{20}/)?.[0] || null, null); eq('texto escapado ' + n, /<img|<script|<b>x|<i>(?!<\/i>)/.test(t.replace(/<i><\/i>/g, '')), false); }
eq('placar soma as tactics', /data-t="eu"[^>]*>42<.*data-t="ele"[^>]*>62</s.test(B.ecra(ix, L, { ...j, vista: 'placar' })), true);
print(`${ok} testes de histórico passaram, ${mau} falharam`);
