import * as R from '../docs/js/regras.js';
import * as M from '../docs/js/matchup.js';
import * as A from '../docs/js/plano.js';
const D = JSON.parse(readFile('docs/dados.json')), S = JSON.parse(readFile('docs/sugestoes.json')), ix = R.indexar(D);
let ok = 0, mau = 0; const sim = (n, v) => { if (v) ok++; else { mau++; print('FALHOU', n); } };
const NOMES = { monstros: 'Monster mash', herois: 'Hero hammer', mista: 'Mixed', infantaria: 'Massed infantry', cavalaria: 'Cavalry', tiro: 'Shooting and artillery' };
let iguais = 0, n = 0; const amostra = [];
for (const [f, ls] of Object.entries(S.fac)) for (const x of ls) {
  const L = { ...R.novaLista(f), ...x.L }, us = M.deLista(ix, L), a = A.analisar(ix, L, us), t = A.textos(a); n++;
  if (A.estilo(ix, L) === NOMES[x.e]) iguais++;
  sim(`${f} percentis`, Object.values(a.pc).every(v => v >= 0 && v <= 100));
  sim(`${f} textos`, [t.resumo, t.rondas.early, t.rondas.mid, t.rondas.late, t.gosta, t.sofre, ...t.forcas.map(z => z.x), ...t.fraquezas.map(z => z.x)].every(s => typeof s === 'string' && s.length > 10 && !/undefined|NaN|null/.test(s)));
  sim(`${f} cartas`, a.cartas.length === 2);
  if (amostra.length < 2) amostra.push([x.an.title, t]);
}
sim('lista vazia', A.analisar(ix, R.novaLista('SCE'), []) === null);
sim(`estilo igual ao das sugestões em ${iguais} de ${n}`, iguais / n >= .8);
if (/-v/.test(globalThis.arguments?.join(' ') || '')) for (const [nome, t] of amostra) print(`\n--- ${nome}\n${t.resumo}\n${t.forcas.map(z => `* ${z.t}: ${z.x}`).join('\n')}\nR1-2 ${t.rondas.early}\nR2-3 ${t.rondas.mid}\nR4-5 ${t.rondas.late}\n${t.fraquezas.map(z => `- ${z.t}: ${z.x}`).join('\n')}\n${t.gosta} ${t.sofre}`);
print(`\nestilo igual em ${iguais} de ${n}`);
print(`${ok} testes do plano passaram, ${mau} falharam`);
