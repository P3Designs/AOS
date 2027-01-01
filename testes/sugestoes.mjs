import * as R from '../docs/js/regras.js';
import * as B from '../docs/js/batalha.js';
import { importar, partir } from '../docs/js/importar.js';
const D = JSON.parse(readFile('docs/dados.json')), S = JSON.parse(readFile('docs/sugestoes.json')), ix = R.indexar(D);
globalThis.fetch = async () => ({ ok: true, json: async () => S });
const G = await import('../docs/js/sugestoes.js'); await G.carregar();
let ok = 0, mau = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
eq('mesmos pontos que a app', S.pontos, D.versao.pontos); eq('todas as fações têm previsão', D.fac.filter(f => !S.meta[f.id] || !(S.fac[f.id]?.length)).map(f => f.n), []);
for (const f of D.fac) {
  S.fac[f.id].forEach((x, i) => { const L = G.usar(ix, f.id, i), n = `${f.n} ${x.e} ${x.L.aor || ''}`; eq('legal: ' + n, R.validar(ix, L).filter(m => m.t === 'erro').map(m => m.msg), []);
    const t = R.resumo(ix, L).total; eq('pontos: ' + n, [t, t <= 2000 && t >= 1900], [x.pts, true]); eq('sem unidades repetidas do mesmo herói único: ' + n, L.regs.every(g => R.lugares(R.aorDe(ix, L), ix.u.get(g.h.u)) !== null), true);
    const b = importar(ix, R.texto(ix, L)).L, c = l => JSON.stringify([l.f, l.aor, l.form, l.ror, l.man, l.terr, l.regs.map(g => [g.h, ...g.us].map(e => e.u + (e.r || '') + (e.m || []).map(m => m[1]).sort())).sort()]); eq('copiar e colar dá a mesma lista: ' + n, c(b), c(L)); });
  const h = G.facao(ix, f.id); eq('ecrã ' + f.n, h.match(/.{40}(undefined|NaN|Infinity|\[object).{20}/)?.[0] || null, null);
}
eq('ecrã inicial', /undefined|NaN/.test(G.inicio(ix)), false); eq('sem nomes de jogadores', Object.keys(S.fac.BoK[0].real).sort(), ['dia', 'ev', 'pos', 'r']); eq('todas têm análise completa', Object.values(S.fac).flat().filter(x => !(x.an?.title && x.an.win && x.an.strengths.length >= 3 && x.an.tactics.length === 2 && x.an.weak.length >= 2&& !(x.an.fit === 'poor' && x.real.r[2]))).length, 0);
// leitor, com os formatos que apareceram em listas reais
const n = (t, f) => { const r = importar(ix, t, f); return r && [r.L.f, r.L.aor || r.L.form, r.L.regs.map(g => [g.h, ...g.us].map(e => ix.u.get(e.u).n + (e.r ? ' R' : '') + (e.m ? '+' + e.m.map(m => m[1]) : ''))), r.falhas]; };
eq('linha com pontos', partir('• Veterans of Amberstone Watch - (10) Points').t, 'Veterans of Amberstone Watch');
const esp = ['NT', 'Death Stalkers', [['Reikenor the Grimhailer', 'Scourge of Aqshy Spirit Hosts', 'Pyregheists R']], []];
eq('formato New Recruit', n("Nome 2000/2000 pts\nNighthaunt\nDeath Stalkers\nGeneral's Handbook 2026-27\nDrops: 5\nGeneral's Regiment\nReikenor the Grimhailer (180)\n• General\nScourge of Aqshy: Spirit Hosts (100)\nPyregheists (360)\n• Reinforced"), esp);
eq('formato da app oficial', n("Nome 2000/2000 pts\n-----\nGrand Alliance Death | Nighthaunt | Death Stalkers (20 Points)\n-----\nGeneral's Regiment\nReikenor the Grimhailer (180)\nSpirit Hosts (Scourge of Aqshy) (100)\nPyregheists (360)\n• Reinforced"), esp);
eq('tudo numa linha', n("Nighthaunt\nDeath Stalkers\nGeneral's Regiment\nReikenor the Grimhailer (180) • General\nSoA Spirit Hosts (100)\nPyregheists (360) • Reinforced"), esp);
eq('com traços e cardinal', n('Faction: Nighthaunt\nFormation: Death Stalkers\n--- Regiment #1 ---\nReikenor the Grimhailer (180 pts)\n  ~ General\nScourge of Aqshy Spirit Hosts (100 pts)\nPyregheists (360 pts)\n  ~ Reinforced'), esp);
for (const f of D.fac) { const cs = S.fac[f.id].map((_, i) => G.detalhe(ix, f.id, i)); eq('abre em cada separador: ' + f.n, S.fac[f.id].every((_, i) => G.ABAS.every(([k]) => !/undefined|NaN|\[object/.test(G.detalhe(ix, f.id, i, k)))), true); cs.forEach(c => { // cada cartão mostra pontos que somam o total da lista
  const x = S.fac[f.id].find(y => c.includes(`data-i="${S.fac[f.id].indexOf(y)}"`)), p = c.split('>Where it comes from<')[0].replace(/<tr><td class="mut">Battle tactics.*/s, ''), soma = [...p.slice(p.indexOf('class="reg')).matchAll(/\((\d+)\)/g)].reduce((t, m) => t + +m[1], 0), n = f.n + ' ' + x.an.title;
  eq('parcelas somam o total: ' + n, soma, x.pts); eq('reinforced: ' + n, p.split('>Reinforced<').length - 1, R.entradas(x.L).filter(y => y.e.r).length);
  if (x.L.ror) eq('nome do regimento: ' + n, p.includes('<small>Regiment of Renown</small><b>'), true); }); }
eq('texto sem lista', importar(ix, 'olá mundo'), null);
{ const r = importar(ix, 'Stormcast Eternals\nBattle Formation: Sentinels of the Bleak Citadel\nGeneral\'s Regiment\nKnight-Questor (100)'); eq('formação no singular', r && r.L.form, 'Sentinels of the Bleak Citadels'); eq('sem aviso de formação', r && r.falhas.includes('Battle formation not recognised'), false); }
{ const f = t => importar(ix, t)?.L.form; eq('formação com espaço a mais', f("Scarificator 2000/2000 pts\n\nBlades of Khorne\nMurder host\nGeneral's Regiment\nBloodthirster of Insensate Rage (300)"), 'Murderhost'); eq('formação no meio da linha', f("Lista 2000/2000 pts\nStormcast Eternals Thunderhead Host General's Handbook 2026-27 Drops: 5\nGeneral's Regiment\nKnight-Questor (100)"), 'Thunderhead Host'); }
print(`${ok} testes de listas sugeridas passaram, ${mau} falharam`);
