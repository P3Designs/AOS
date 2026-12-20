import * as R from '../docs/js/regras.js';
const D = JSON.parse(readFile('docs/dados.json')), S = JSON.parse(readFile('docs/jogadores.json')), ix = R.indexar(D);
globalThis.fetch = async () => ({ ok: true, json: async () => S });
const Q = await import('../docs/js/jogadores.js'); await Q.carregar();
let ok = 0, mau = 0; const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } }, limpo = h => h.match(/.{40}(undefined|NaN|Infinity|\[object).{20}/)?.[0] || null;
const w = S.j.map(j => j.r.find(r => r.e === S.mundial)?.p).filter(Boolean); eq('classificação por ordem', w.every((p, i) => !i || p >= w[i - 1]), true); eq('uma posição por jogador e todos jogaram', [new Set(w).size, S.j.every(j => j.r.every(r => r.e !== S.mundial || r.s[0] + r.s[1] + r.s[2] > 0))], [w.length, true]); eq('quase todos os do Worlds', w.length >= 315, true);
eq('só campos de competição', [...new Set(S.j.flatMap(Object.keys))].sort(), ['n', 'r']); eq('sem nomes repetidos', new Set(S.j.map(j => j.n.toLowerCase())).size, S.j.length);
// cada jogo aparece dos dois lados com o resultado trocado
let t = 0, bate = 0; S.j.forEach((j, k) => j.r.forEach(r => (r.g || []).forEach(([rd, o, , res, a, b]) => { if (typeof o !== 'number') return; const x = S.j[o].r.find(y => y.e === r.e)?.g?.find(y => y[0] === rd && y[1] === k); if (!x) return; t++; if (x[3] === 2 - res && x[4] === b && x[5] === a) bate++; }))); eq('jogos iguais dos dois lados', [t > 2300, bate / t > .98], [true, true]);
S.j.forEach((j, k) => { eq('jogador ' + j.n, limpo(Q.jogador(ix, k).h), null); j.r.forEach((r, i) => { if (r.l !== undefined) { const v = Q.verLista(ix, k, i); eq('lista ' + j.n, limpo(v.h), null); eq('fação ' + j.n, Q.usar(ix, k, i).f, r.f); } }); });
eq('procura por nome', Q.procurar(ix, 'mucha').length, 1); eq('procura por unidade', Q.procurar(ix, 'Prince Vhordrai').length > 5, true); eq('filtro', Q.procurar(ix, '', 'SoB').every(x => x.j.r.some(r => r.f === 'SoB')), true); eq('nada', /No players/.test(Q.resultados(ix, { q: 'zzzzzz', f: '' })), true);
for (const f of D.fac) eq('fação ' + f.n, limpo(Q.daFacao(ix, f.id)), null); eq('ecrã', limpo(Q.inicio(ix, { q: '', f: '' })), null);
print(`${ok} testes de jogadores passaram, ${mau} falharam`);
