// Armies of Renown: cada um tem de permitir uma lista legal e recusar o que não lhe pertence.
import * as R from '../docs/js/regras.js';
import * as B from '../docs/js/batalha.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D), N = i => ix.u.get(i).n;
let ok = 0, mau = 0; const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const erros = l => R.validar(ix, l).filter(x => x.t === 'erro').map(x => x.msg);
const reg = i => { const h = ix.u.get(i); return { h: { u: i }, us: R.obrigatorias(h).map(l => ({ u: l.u[0] })) }; };
const tem = (n, l, re) => { const m = erros(l); if (m.some(x => re.test(x))) ok++; else { mau++; print('FALHOU', n, JSON.stringify(m)); } };
const de = (f, n) => D.fac.find(x => x.id === f).aor.find(a => a.n === n), uid = (f, n) => D.u.find(u => u.f === f && u.n === n).id;
const lista = (f, n, regs, x = {}) => ({ ...R.novaLista(f, 4000), aor: de(f, n).id, regs, ...x });
eq('número de Armies of Renown', D.fac.reduce((s, f) => s + f.aor.length, 0), 63);

let pares = 0; const maus = [];
for (const F of D.fac) for (const a of F.aor) {
  const L = { ...R.novaLista(F.id, 4000), aor: a.id }, t = `${F.id} ${a.n}`;
  // lista mínima: general, obrigatórios e, se preciso, um herói qualquer
  const por = i => { if (R.entradas(L).some(x => x.e.u === i)) return; const u = ix.u.get(i); if ((R.heroi(u) || R.lidera(a, u)) && !u.so) L.regs.push(reg(i)); else L.aux.push({ u: i }); };
  if (a.geral) por(a.geral[1][0]);
  for (const [, ids] of a.req || []) por(ids[0]);
  if (a.par) { por(D.u.find(u => u.f === 'IJ' && R.heroi(u) && !R.unico(u) && a.u.includes(u.id)).id); por(D.u.find(u => u.f === 'KB' && R.heroi(u) && !R.unico(u) && a.u.includes(u.id)).id); }
  if (!L.regs.length) { const h = R.candidatos(ix, L, 'heroi').find(u => !R.impedimento(ix, L, -1, u.id) || R.obrigatorias(u).length); if (!h) { mau++; print('FALHOU sem herói', t); continue; } por(h.id); }
  const w = L.regs.findIndex(g => R.eWarmaster(a, ix.u.get(g.h.u))); if (w > 0 && !a.geral) L.geral = w;
  eq(`lista mínima ${t}`, erros(L), []);
  eq(`só unidades do rol ${t}`, R.candidatos(ix, L, -1).every(u => a.u.includes(u.id)), true);
  const alheia = D.u.find(u => u.f === F.id && !a.u.includes(u.id) && !R.heroi(u) && !u.so); if (alheia) tem(`alheia ${t}`, { ...L, aux: [...L.aux, { u: alheia.id }] }, /cannot be included in/);
  // o que a app oferece tem de ser aceite
  for (let i = 0; i < L.regs.length; i++) for (const c of R.candidatos(ix, L, i)) { if (R.impedimento(ix, L, i, c.id)) continue; pares++;
    const l2 = structuredClone0(L); l2.regs[i].us.push({ u: c.id }); const e = erros(l2).filter(x => !/WARMASTER|tem de levar|mesmo regimento|tem de ser o general/.test(x)); if (e.length) maus.push(`${t}: ${N(L.regs[i].h.u)} + ${c.n}: ${e[0]}`); }
  // melhorias: cada tabela tem quem a receba; ecrãs de batalha sem falhas
  for (const tb of a.tab) if (!a.u.some(i => R.podeReceber(ix.u.get(i), tb)) && !['The Baleful Lords'].includes(a.n)) maus.push(`${t}: ninguém recebe ${tb.n}`);
  if (a.man.length && !a.man[0][3].length) maus.push(`${t}: lore sem manifestações`);
  const l3 = { ...L, mag: a.mag[0]?.[0] || null, ora: a.ora[0]?.[0] || null, man: a.man[0]?.[0] || null }; eq(`lores próprias ${t}`, erros(l3), []);
  const j = B.nova(l3); for (let f = 0; f < 9; f++) { j.fase = f; const h = B.ecra(ix, l3, j); if (/undefined|NaN|\[object/.test(h)) { maus.push(`${t}: ecrã ${f}`); break; } }
  eq(`traços próprios ${t}`, B.grupos(ix, l3)[0].t, a.n);
}
function structuredClone0(x) { return JSON.parse(JSON.stringify(x)); }
eq(`candidatos coerentes (${pares} pares)`, maus, []);

const bel = uid('StD', 'Be’lakor, the Dark Master'), va = uid('StD', 'Varanguard'), arc = uid('StD', 'Archaon, the Everchosen'), T = de('StD', 'The Swords of Chaos').tab[0], tit = i => ({ m: [[R.chaveTab(T), T.i[i][0]]] });
tem('daemons fora da Legion', { ...R.novaLista('StD', 4000), regs: [{ h: { u: bel }, us: [{ u: uid('StD', 'Bloodletters') }] }] }, /can only be included in the Army of Renown Legion of the First Prince/);
eq('daemons na Legion', erros(lista('StD', 'Legion of the First Prince', [{ h: { u: bel }, us: [{ u: uid('StD', 'Bloodletters') }, { u: uid('StD', 'Plaguebearers') }] }])), []);
eq('3 First Circle Titles', erros(lista('StD', 'The Swords of Chaos', [{ h: { u: arc }, us: [0, 1, 2].map(i => ({ u: va, ...tit(i) })) }])), []);
tem('4 First Circle Titles', lista('StD', 'The Swords of Chaos', [{ h: { u: arc }, us: [0, 1, 2, 3].map(i => ({ u: va, ...tit(i) })) }]), /You can only choose 3/);
tem('título só em Varanguard', lista('StD', 'The Swords of Chaos', [{ h: { u: arc, ...tit(0) }, us: [] }]), /cannot be given/);
tem('sem RoR', lista('StD', 'The Swords of Chaos', [{ h: { u: arc }, us: [] }], { ror: D.ror.find(r => r.f.includes('StD')).id }), /cannot include Regiments of Renown/);
eq('RoR na Legion', erros(lista('StD', 'Legion of the First Prince', [{ h: { u: bel }, us: [] }], { ror: D.ror.find(r => r.f.includes('StD')).id })), []);
tem('general obrigatório', lista('OB', 'The Lance of Ossia', [reg(uid('OB', 'Liege-Kavalos on War Chariot'))]), /Arch-Kavalos Zandtos must be your general/);
const manc = uid('SoB', 'Mancrusher Gargant'), war = uid('SoB', 'Warstomper Mega-Gargant');
eq('Mancrusher lidera', erros(lista('SoB', 'Stomper Tribe', [{ h: { u: war }, us: [] }, { h: { u: manc }, us: [{ u: manc }] }])), []);
tem('Mancrusher não lidera em exército normal', { ...R.novaLista('SoB', 4000), regs: [{ h: { u: war }, us: [] }, { h: { u: manc }, us: [] }] }, /is not a HERO/);
const iron = uid('KO', 'Arkanaut Ironclad'), brokk = uid('KO', 'Brokk Grungsson, Lord-Magnate of Barak-Nar'), frig = uid('KO', 'Arkanaut Frigate');
eq('Ironclad general', erros(lista('KO', 'The Magnate’s Crew', [{ h: { u: iron }, us: [{ u: frig }] }])), []);
tem('Ironclad com Brokk', lista('KO', 'The Magnate’s Crew', [{ h: { u: iron }, us: [] }, { h: { u: brokk }, us: [] }]), /can only be the general if you do not include/);
tem('Big Waaagh! desequilibrado', lista('IJ', 'Big Waaagh!', [reg(uid('IJ', 'Megaboss'))]), /as many regiments/);
tem('1 duardin por sigmarite', lista('CoS', 'Allies of the Free Cities', [reg(uid('CoS', 'Freeguild Cavalier-Marshal'))], { aux: [0, 1].map(() => ({ u: uid('CoS', 'Allies of the Free Cities Auric Hearthguard') })) }), /1 DUARDIN for each/);
tem('formação proibida', lista('StD', 'Tribes of the Snow Peaks', [reg(uid('StD', 'Darkoath Warqueen'))], { form: 'Despoilers' }), /is not used in an Army of Renown/);
tem('sem terreno', lista('NT', 'The Clattering Procession', [reg(uid('NT', 'Knight of Shrouds on Ethereal Steed'))], { terr: 'Nexus of Grief' }), /terrain/);
eq('texto', /The Swords of Chaos \(Army of Renown\)/.test(R.texto(ix, lista('StD', 'The Swords of Chaos', [{ h: { u: arc }, us: [] }]))), true);
print(`${ok} testes de Armies of Renown passaram, ${mau} falharam`);
