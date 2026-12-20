import * as R from '../docs/js/regras.js';
import * as P from '../docs/js/planos.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
let ok = 0, mau = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const sim = (n, v, x) => { if (v) ok++; else { mau++; print('FALHOU', n, x ?? ''); } }, id = (f, n) => D.u.find(u => u.f === f && u.n === n).id;
eq('os 12 planos', Object.keys(P.PLANOS).sort(), D.planos.map(p => p[0]).sort());
for (const [n, p] of Object.entries(P.PLANOS)) {
  eq('16 quadrados ' + n, /^[AD.]{16}$/.test(p.terr), true); eq('territórios iguais ' + n, p.terr.split('A').length, p.terr.split('D').length);
  sim('dentro da mesa ' + n, [...p.obj.map(o => o.slice(1)), ...p.pop].every(([x, y]) => x > 0 && x < 60 && y > 0 && y < 44));
  // os mapas são justos: as distâncias são as mesmas dos dois lados
  const a = P.distancias(n, 'A'), d = P.distancias(n, 'D'), o = v => [...v].sort((x, y) => x - y).map(x => +x.toFixed(2)); eq('simétrico ' + n, o(a), o(d));
  sim('todos se alcançam ' + n, a.every(x => x < 40), a); eq('nomes diferentes ' + n, new Set(p.obj.map((_, i) => P.nomeObj(p, i))).size, p.obj.length);
  sim('tantos meus como dele ' + n, p.obj.filter(x => P.sitio(p, x, 'A') === 'meu').length === p.obj.filter(x => P.sitio(p, x, 'A') === 'dele').length);
}
// Power of the Realms: o deploy acaba a 9" do território inimigo, logo a y = 13; o centro fica a 9 - 3,75
const pr = P.distancias('Power of the Realms', 'A'); sim('distância feita à mão', Math.abs(pr[2] - 5.25) <= .51, pr[2]); eq('objetivo meu', pr[0], 0);
eq('run', [P.corrida(6, 5.25), P.corrida(5, 5.25), P.corrida(4, 9), P.corrida(4, 10), P.corrida(4, 10.1)], [0, 1, 5, 6, null]);
eq('move', ['6"', '2D6"', 'D6+8"', '-'].map(P.mover), [6, 7, 11.5, 0]);
const cw = ix.u.get(id('StD', 'Chaos Warriors')), m = P.medir(cw); eq('control', m.ctl, cw.s[2] * cw.t + 1); sim('reforçar dobra a vida', Math.abs(P.medir(cw, 1).vida - 2 * m.vida) < 1e-9);
const be = id('StD', 'Be’lakor, the Dark Master'), va = id('StD', 'Varanguard'), us = [{ u: be }, { u: cw.id }, { u: cw.id }, { u: va }, { u: va }];
eq('contra si próprio é 1', P.avaliar(ix, us, us).fixo.every(v => Math.abs(v - 1) < 1e-9), true);
eq('a média do jogo é neutra', P.avaliar(ix, D.u.filter(u => u.c && !u.ar).map(u => ({ u: u.id }))).fixo.every(v => Math.abs(v - 1) < 1e-9), true);
const pt = P.primeiroTurno(ix, us, 'Hidden Under Ash-Clouds', 'A'); eq('nuvens baixas', pt.linhas[2].quem, null);
for (const F of D.fac) { const g = D.u.filter(u => u.f === F.id && u.c && !u.ar).slice(0, 12).map(u => ({ u: u.id })), av = P.avaliar(ix, g), L = { ...R.novaLista(F.id), nome: '<b>' };
  let h = P.lista(ix, L, av, '', null, g) + P.lista(ix, L, P.avaliar(ix, g, us), 'a', { nome: 'x' }, g);
  D.planos.forEach(([n], k) => { for (const l of 'AD') { const t = P.primeiroTurno(ix, g, n, l), q = t.linhas.map(z => z.quem).filter(Boolean); sim('cada unidade só vai a um sítio', q.length + t.livres.length === g.length); sim('não promete o que não chega', t.linhas.every(z => !z.quem || P.corrida(z.quem.mv, z.d) !== null)); h += P.detalhe(ix, L, g, k, l); } });
  eq('ecrã ' + F.n, h.match(/.{40}(undefined|NaN|Infinity|\[object).{20}/)?.[0] || null, null); }
eq('lista vazia', /undefined|NaN/.test(P.detalhe(ix, R.novaLista('StD'), [], 0, 'A') + P.lista(ix, R.novaLista('StD'), null)), false);
const dis = D.fac.map(F => { const v = P.avaliar(ix, D.u.filter(u => u.f === F.id && u.c && !u.ar).map(u => ({ u: u.id }))); return F.id + ' ' + v.fixo.map(x => x.toFixed(2)).join('/'); });
if (typeof arguments !== 'undefined' && arguments[0] === 'ver') print(dis.join('\n'), '\n', Object.keys(P.PLANOS).map(n => n + ' ' + P.distancias(n, 'A').map(x => x.toFixed(1)).join(' ')).join('\n'));
{ const q = P.chegam(ix, us, 'Power of the Realms', 'A'); eq('contam-se todas', [q.n + q.lentas.reduce((t, x) => t + x.q, 0), q.tot], [5, 5]); const imovel = D.u.find(u => u.c && !P.mover(u.s[0])); if (imovel) eq('quem não anda não chega', P.chegam(ix, [{ u: imovel.id }], 'Power of the Realms', 'A').n, 0); }
print(`${ok} testes de battleplans passaram, ${mau} falharam`);
