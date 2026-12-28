import * as R from '../docs/js/regras.js';
import * as B from '../docs/js/batalha.js';
const D = JSON.parse(readFile('docs/dados.json')), P = JSON.parse(readFile('regras-muster.json')), ix = R.indexar(D);
let ok = 0, mau = 0; const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const q = (t, cor = 'geral', n = 'x') => { const r = B.quandoSeUsa([n, t, cor]); return [r.fases.join(), r.lado, r.vezes, r.exercito]; };
eq('herói meu', q('Once Per Turn (Army), Your Hero Phase'), ['heroi', 'eu', 'turno', true]);
eq('combate dele', q('Once Per Turn (Army), Enemy Combat Phase'), ['combate', 'ele', 'turno', true]);
eq('qualquer', q('Any Combat Phase'), ['combate', null, 'fase', false]);
eq('batalha', q('Once Per Battle, Enemy Hero Phase'), ['heroi', 'ele', 'batalha', false]);
eq('ronda', q('Once Per Battle Round, Start of Battle Round'), ['ronda', null, 'ronda', false]);
eq('fim do meu', q('End of Your Turn', 'fim'), ['fim', 'eu', 'fase', false]);
eq('passiva de defesa', q('Passive', 'defesa'), ['tiro,combate', null, null, false]);
eq('reação', q('Reaction: You declared a CHARGE ability', 'investida'), ['investida', null, 'fase', false]);
eq('duas fases', q('Once Per Turn (Army), Any Shooting Phase or Any Combat Phase, Reaction: You declared an ATTACK ability', 'combate'), ['tiro,combate', null, 'turno', true]);
eq('preparação', q('Deployment Phase'), ['deploy', null, 'fase', false]);
const F = new Set([...B.FASES.map(f => f[0]), 'sempre']);
eq('todas as habilidades têm fase', Object.values(D.hab).filter(h => !B.quandoSeUsa(h).fases.every(f => F.has(f))), []);
eq('"sempre" só para passivas e reações', Object.values(D.hab).filter(h => B.quandoSeUsa(h).fases[0] === 'sempre' && !/Passive|Reaction/.test(h[1])).map(h => h[1]), []);
eq('todas têm texto', Object.keys(D.hab).filter(i => !P.t[i]), []);
eq('o ficheiro público não traz textos', Object.values(D.hab).some(h => h.some(x => /\b(Declare|Effect):/.test(x))), false);
eq('unidades sem habilidades', D.u.filter(u => !u.h?.length).map(u => u.n), []);
eq('manifestações ligadas', D.fac.flatMap(f => [...f.man, ...D.universais].flatMap(m => { const L = { ...R.novaLista(f.id), man: m[0] }; return B.grupos(ix, L).filter(g => g.mani).length === m[2].length ? [] : [f.n + ' ' + m[0]]; })).filter((x, i, a) => a.indexOf(x) === i), []);
const uid = (f, n) => D.u.find(u => u.f === f && u.n === n).id;
const L = { ...R.novaLista('StD'), form: 'Despoilers', mag: 'Lore of the Damned', man: 'Manifestations of Malevolence', terr: 'Nexus Chaotica', regs: [{ h: { u: uid('StD', 'Be’lakor, the Dark Master') }, us: [{ u: uid('StD', 'Chaos Warriors') }, { u: uid('StD', 'Chaos Warriors'), r: 1 }] }] };
const j = B.nova(L), nomes = () => B.grupos(ix, L, j).flatMap(g => g.comum ? [] : g.ids.filter(i => B.serveAgora(D.hab[i], j)).map(i => D.hab[i][0]));
eq('junta iguais', B.grupos(ix, L).find(g => g.t === 'Chaos Warriors').n, 2);
B.seguinte(j); eq('ronda 1', [j.ronda, B.FASES[j.fase][0]], [1, 'ronda']); B.seguinte(j); B.seguinte(j);
eq('no meu herói', [nomes().includes('Enfeeble Foe'), nomes().includes('The Dark Master')], [true, false]);
B.marcar(j, 'a|turno', 'turno', 1); B.marcar(j, 'b|batalha', 'batalha', 1); B.marcar(j, 'c|fase', 'fase', 2);
eq('marcadas', [B.gastas(j, 'a|turno', 'turno'), B.gastas(j, 'b|batalha', 'batalha'), B.gastas(j, 'c|fase', 'fase')], [1, 1, 1]);
B.seguinte(j); eq('muda de fase', [B.gastas(j, 'a|turno', 'turno'), B.gastas(j, 'c|fase', 'fase')], [1, 0]);
while (!j.metade) B.seguinte(j); eq('turno dele', [j.meu, B.FASES[j.fase][0], B.gastas(j, 'a|turno', 'turno'), B.gastas(j, 'b|batalha', 'batalha')], [false, 'turno', 0, 1]);
B.seguinte(j); eq('no herói dele', [nomes().includes('Enfeeble Foe'), nomes().includes('The Dark Master')], [false, true]);
B.marcar(j, 'b|batalha', 'batalha', 1); eq('desmarcar', B.gastas(j, 'b|batalha', 'batalha'), 0);
const a = JSON.stringify([j.ronda, j.fase, j.metade, j.meu]); for (let i = 0; i < 9; i++) B.seguinte(j); for (let i = 0; i < 9; i++) B.anterior(j); eq('avançar e recuar', JSON.stringify([j.ronda, j.fase, j.metade, j.meu]), a);
let n = 0; while (B.seguinte(j) && n++ < 200); eq('acaba na ronda 5', [j.ronda, j.metade, B.FASES[j.fase][0]], [5, 1, 'fim']);
const x = B.emJogo(ix, L)[0]; j.vida[x.c] = { u: x.u.id, d: 14 }; eq('a vida não se marca: nenhuma unidade sai das regras', [B.estaMorta(j, x), B.grupos(ix, L, j).some(g => g.t.startsWith('Be’lakor'))], [false, true]);
for (const v of ['fases', 'unidades', 'placar']) for (let f = 0; f < 9; f++) { const h = B.ecra(ix, L, { ...B.nova(L), vista: v, fase: f }); if (/undefined|NaN|\[object/.test(h)) { mau++; print('FALHOU ecrã', v, f, h.match(/.{60}(undefined|NaN|\[object).{40}/)?.[0]); } else ok++; }
{ const b = B.nova(L), v = []; do v.push(B.FASES[b.fase][0] + b.ronda + +b.meu); while (B.seguinte(b) && v.length < 99); eq('76 passos, com início de ronda e de turno', [v.length, v.filter(x => x.startsWith('turno')).length, v.filter(x => x.startsWith('ronda')).length], [76, 10, 5]);
  const w = [v.at(-1)]; while (B.anterior(b)) w.push(B.FASES[b.fase][0] + b.ronda + +b.meu); eq('recuar faz o mesmo caminho', w.reverse().filter(x => !/ronda|deploy/.test(x)).join(), v.filter(x => !/ronda|deploy/.test(x)).join()); }
{ const b = { ...B.nova(L), fase: 3 }, h = f => B.ecra(ix, L, { ...b, ...f }), man = B.grupos(ix, L).find(g => g.mani).mani.n, hm = B.grupos(ix, L).find(g => g.mani).ids.map(i => D.hab[i][0])[0], todas = f => [3, 4, 5, 6, 7, 8].map(x => h({ ...f, fase: x })).join('');
  eq('manifestation aparece sempre, sem a marcar', todas({}).includes('>' + hm + '<') || !B.quandoSeUsa(Object.values(D.hab).find(x => x[0] === hm)).fases.some(x => x !== 'sempre'), true); void man; }
{ const b = B.nova(L); eq('jogo por acabar', B.acabou(b), false); b.pv[4][0] = 3; eq('pontos da ronda 5 sem passar os turnos acabam o jogo', B.acabou(b), true); b.ronda = 5; eq('na ronda 5 a jogar, só com os dois', B.acabou(b), false); b.pv[4][1] = 2; eq('na ronda 5, com os dois', B.acabou(b), true); }
eq('unidades dos RoR ligadas', D.ror.flatMap(r => r.comp.filter(c => !c[2]).map(c => r.n + ': ' + c[0])).filter(x => !/Sigil Conv|Accursed Refl|Coven of Thryx|Gnarlmaw|Mask of the Deceiver/.test(x)), []);
print(`${ok} testes de batalha passaram, ${mau} falharam`);
