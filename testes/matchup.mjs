import * as R from '../docs/js/regras.js';
import * as X from '../docs/js/dano.js';
import * as M from '../docs/js/matchup.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
let ok = 0, mau = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const sim = (n, v) => eq(n, !!v, true), id = (f, n) => D.u.find(u => u.f === f && u.n === n).id, nomes = r => r.us.map(x => ix.u.get(x.u).n + (x.r ? ' R' : ''));
const cw = id('StD', 'Chaos Warriors'), va = id('StD', 'Varanguard'), be = id('StD', 'Be’lakor, the Dark Master'), li = id('SE', 'Liberators');
const c = i => ix.u.get(i).c;
// leitura
let r = M.ler(ix, `Os maus 1500/2000 pts\nSlaves to Darkness\nBattle Formation: Despoilers\n\nGeneral's Regiment\nBe'lakor, the Dark Master (${c(be)})\nChaos Warriors (${c(cw) * 2})\n• Reinforced\nVaranguard (${c(va)})\n\nAuxiliary Units\n2x Varanguard (${c(va)})\nCoisa Que Não Existe (120)`);
eq('formato da app oficial', [r.f, nomes(r), r.falhas], ['StD', ['Be’lakor, the Dark Master', 'Chaos Warriors R', 'Varanguard', 'Varanguard', 'Varanguard'], ['Coisa Que Não Existe (120)']]);
eq('miniaturas não são unidades', nomes(M.ler(ix, 'Faction: Slaves to Darkness\n10 x Chaos Warriors - 200 pts\n20 Chaos Warriors\n- Varanguard [290 pts]')), ['Chaos Warriors', 'Chaos Warriors R', 'Varanguard']);
eq('sem fação escrita', M.ler(ix, 'Liberators (100)').f, 'SE'); eq('vazio', M.ler(ix, 'olá\nmundo').us, []);
// tudo o que a própria app escreve volta igual, em todas as fações e Regiments of Renown
for (const F of D.fac) {
  const us = D.u.filter(u => u.f === F.id && !u.ar && u.c), h = us.filter(R.heroi);
  for (let i = 0; i < us.length; i += 12) { const L = { ...R.novaLista(F.id), regs: [{ h: { u: h[0].id }, us: us.slice(i, i + 12).map(u => ({ u: u.id, ...(u.ref ? { r: 1 } : {}) })) }] };
    const a = M.deLista(ix, L), b = M.ler(ix, R.texto(ix, L)); eq('ida e volta ' + F.n, [b.f, b.us, b.falhas], [F.id, a, []]); } }
for (const q of D.ror.filter(q => q.comp.some(k => k[2]))) { const L = { ...R.novaLista(q.f[0]), ror: q.id, regs: [{ h: { u: D.u.find(u => u.f === q.f[0] && R.heroi(u)).id }, us: [] }] };
  const b = M.ler(ix, R.texto(ix, L)), a = M.deLista(ix, L); eq('RoR ' + q.n, b.us.map(x => x.u).sort(), a.map(x => x.u).sort()); const t = a.slice(1).reduce((s, x) => s + x.pts, 0); sim('custo do RoR ' + q.n, Math.abs(t - q.c) <= 4); }
// análise
const A = [{ u: be }, { u: cw, r: 1 }, { u: va }, { u: va }], E = [{ u: li }, { u: li, r: 1 }], a = M.analisar(ix, A, E), inv = M.analisar(ix, E, A);
eq('junta iguais', a.M.map(x => x.q).sort(), [1, 1, 2]);
sim('simétrico', Math.abs(a.rm - inv.re) < 1e-9 && Math.abs(a.razao * inv.razao - 1) < 1e-9);
const i = a.M.findIndex(x => x.u.id === va), j = a.E.findIndex(x => !x.r), k = X.calcular({ u: ix.u.get(va), carga: 1 }, { u: ix.u.get(li) }, 'combate');
sim('bate com a calculadora', Math.abs(a.eu[i][j].destroi - k.destroi) < 1e-9);
eq('contra si próprio é equilibrado', M.analisar(ix, A, A).nota, 1);
sim('contra si próprio dá 1', Math.abs(M.analisar(ix, A, A).razao - 1) < 1e-9);
sim('mais forte é favorável', M.analisar(ix, [{ u: va, pts: 50 }], E).nota === 2);
let n = 0; for (const F of D.fac) { const G = D.u.filter(u => u.f === F.id && u.c).slice(0, 14).map(u => ({ u: u.id })), q = M.analisar(ix, G, A);
  const todos = [...q.eu.flat(), ...q.ele.flat()]; sim('frações válidas ' + F.n, todos.every(g => g.frac >= 0 && g.frac <= 1 + 1e-9 && g.viva >= 0 && g.viva <= 1 + 1e-9 && g.destroi <= g.frac + 1e-9));
  const L = { ...R.novaLista(F.id), nome: '<b>' }, h = ['eu', 'ele'].map(v => M.ecra(ix, L, { nome: 'x', f: 'StD', us: A }, q, v)).join('') + M.folhaAdv(ix, { nome: 'a', us: G }, ['x']);
  eq('ecrã ' + F.n, h.match(/.{40}(undefined|NaN|Infinity|\[object).{20}/)?.[0] || null, null); }
eq('ecrã vazio', /undefined|NaN/.test(M.ecra(ix, R.novaLista('StD'), null, null)), false);
eq('sanear', M.sanear(ix, [{ id: 'a', us: [{ u: 'nada' }, { u: va, r: 1, x: 3 }] }, 3, null]), [{ id: 'a', nome: '', f: null, us: [{ u: va, r: 1 }] }]);
print(`${ok} testes de match-up passaram, ${mau} falharam`);
