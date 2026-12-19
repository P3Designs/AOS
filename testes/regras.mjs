// Corre com:  ./testes/correr.sh
import * as R from '../docs/js/regras.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
let ok = 0, mau = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const uid = (f, n) => { const u = D.u.find(x => x.f === f && x.n === n); if (!u) throw Error('sem ' + n); return u.id; };
const e = (f, n, x = {}) => ({ u: uid(f, n), ...x });
const L = (f, regs, x = {}) => ({ ...R.novaLista(f), regs: regs.map(([h, ...us]) => ({ h, us })), ...x });
const erros = l => R.validar(ix, l).filter(x => x.t === 'erro').map(x => x.msg);
const tem = (n, l, re) => { const m = erros(l); if (m.some(x => re.test(x))) ok++; else { mau++; print('FALHOU', n, JSON.stringify(m)); } };
const limpa = (n, l) => eq(n, erros(l), []);

// dados
eq('25 fações', D.fac.length, 25);
eq('todas com formações', D.fac.filter(f => f.form.length < 4).map(f => f.n), []);
eq('todas com traços e artefactos', D.fac.filter(f => !['traço', 'artefacto'].every(t => f.tab.some(x => x.t === t))).map(f => f.n), []);
eq('ids únicos', new Set(D.u.map(u => u.id)).size, D.u.length);
eq('sem textos de regras', D.u.some(u => 'desc' in u), false);
eq('todas as opções apontam para unidades da mesma fação', D.u.filter(u => (u.o || []).some(l => l.u.some(i => ix.u.get(i)?.f !== u.f))).map(u => u.n), []);
eq('custos são múltiplos de 10', D.u.filter(u => u.c % 10).map(u => u.n), []);
eq('HERO sem opções', D.u.filter(u => R.heroi(u) && !u.o && !u.so && !R.unico(u)).map(u => u.f + ' ' + u.n), []);

// conferidos com os Battle Profiles de dezembro de 2026
for (const [f, n, c] of [['StD', 'Archaon, the Everchosen', 760], ['StD', 'Be’lakor, the Dark Master', 450], ['CoS', 'Erasmus Zonn, the Enlightened One', 150], ['SN', 'Lord Kroak', 330], ['SN', 'Blessed Tetaxi, Prophet of Tepok', 220], ['SE', 'Knight-Judicator with Gryph Hounds', 130]]) eq('pontos ' + n, ix.u.get(uid(f, n)).c, c);
eq('RoR dezembro', ['Cogfort Raiders', 'The Horns of Quetzl', 'The Beacon of Zhanuax'].map(n => D.ror.find(r => r.n === n)?.c), [390, 380, 260]);
eq('sem Legends', D.u.filter(u => /^(Viceleader|Bladebringer, Herald on (Hell|Seeker))|^Knight-Incantor$|^Saurus Oldblood$/.test(u.n)).map(u => u.n), []);

// regimentos (Blades of Khorne)
const K = 'BoK', heroiK = e(K, 'Mighty Lord of Khorne'), bl = () => e(K, 'Blood Warriors');
limpa('lista simples', L(K, [[heroiK, bl(), bl()]]));
eq('regimento normal leva 3, general leva 4', [R.maxUnidades({ geral: 0 }, 0), R.maxUnidades({ geral: 0 }, 1)], [4, 3]);
limpa('general com 4', L(K, [[heroiK, bl(), bl(), bl(), bl()]]));
tem('5 é demais', L(K, [[heroiK, bl(), bl(), bl(), bl(), bl()]]), /maximum is 4/);
tem('4 fora do general é demais', L(K, [[heroiK], [heroiK, bl(), bl(), bl(), bl()]]), /maximum is 3/);
tem('lista vazia', L(K, []), /At least one regiment/);
tem('6 regimentos', L(K, Array(6).fill([heroiK])), /maximum is 5/);
tem('daemon com herói mortal', L(K, [[e(K, 'Slaughterpriest'), e(K, 'Bloodletters')]]), /not in the regiment options/);
tem('UNIQUE repetido', L(K, [[e(K, 'Skarbrand')], [e(K, 'Skarbrand')]]), /UNIQUE/);
tem('versões misturadas', L(K, [[heroiK, bl(), e(K, 'Scourge of Aqshy Blood Warriors')]]), /same version/);
tem('limite', { ...L(K, [[heroiK, bl()]]), limite: 100 }, /Over the limit/);
tem('metade dos pontos', { ...L(K, [[e(K, 'Skarbrand')]]), limite: 800 }, /half/);
tem('reforço proibido', L(K, [[{ ...heroiK, r: 1 }]]), /cannot be reinforced/);

// emparelhamento: dois papéis de 0-1 não podem ser ocupados pela mesma opção
for (const h of D.u.filter(u => R.heroi(u) && u.o)) for (const l of h.o) if (l.m === 1 && l.u.length && !h.ks.has('x')) {
  const so = l.u.find(i => h.o.every(m => m === l || !m.u.includes(i)));
  if (so) { const g = { h: { u: h.id }, us: [{ u: so }, { u: so }] }; if (R.semLugar(ix, g).length !== 1) { mau++; print('FALHOU 0-1', h.n, l.n); } else ok++; }
}

// obrigatórios e presos
tem('Morathi sem a Shadow Queen', L('DoK', [[e('DoK', 'Morathi-Khaine')]]), /must include/);
limpa('Morathi com a Shadow Queen', L('DoK', [[e('DoK', 'Morathi-Khaine'), e('DoK', 'The Shadow Queen')]]));
tem('Morathi auxiliar', L('DoK', [[e('DoK', 'Hag Queen')]], { aux: [e('DoK', 'Morathi-Khaine')] }), /cannot be an auxiliary/);
tem('Shadow Queen sozinha', L('DoK', [[e('DoK', 'Hag Queen')]], { aux: [e('DoK', 'The Shadow Queen')] }), /can only be in the regiment/);
const adj = e('CoS', 'Freeguild Command Corps Adjutants'), aux = e('CoS', 'Freeguild Command Corps Auxiliaries'), wb = e('CoS', 'Freeguild Command Corps Whisperblade');
limpa('Command Corps não gasta lugares', L('CoS', [[e('CoS', 'Freeguild Cavalier-Marshal'), adj, aux, wb]]));
tem('Auxiliaries sem Adjutants', L('CoS', [[e('CoS', 'Freeguild Cavalier-Marshal'), aux]]), /can only be in the regiment/);
tem('porCada', L('FE', [[e('FE', 'Abhorrant Archregent'), e('FE', 'Crypt Horrors (2 models)')]]), /1 for each/);

tem('Seraphon sem Great Plan', L('SN', [[e('SN', 'Saurus Scar-Veteran')]]), /3 phases of the Great Plan/);
limpa('Seraphon com Great Plan', L('SN', [[e('SN', 'Saurus Scar-Veteran')]], { fases: D.fac.find(f => f.id === 'SN').fases.slice(0, 3) }));
// auxiliares
eq('sobretaxa', [0, 1, 2, 3, 4].map(R.sobretaxa), [0, 0, 20, 60, 120]);
const A = L(K, [[heroiK]], { aux: [bl(), bl(), bl()] });
eq('drops', R.resumo(ix, A).drops, 4);
eq('total com sobretaxa', R.resumo(ix, A).total, ix.u.get(heroiK.u).c + 3 * ix.u.get(bl().u).c + 60);

// general e warmaster
tem('warmaster tem de ser general', L('StD', [[e('StD', 'Chaos Lord')], [e('StD', 'Archaon, the Everchosen')]]), /WARMASTER/);
limpa('warmaster general', L('StD', [[e('StD', 'Chaos Lord')], [e('StD', 'Archaon, the Everchosen')]], { geral: 1 }));

// melhorias
const tab = (f, t, aq) => D.fac.find(x => x.id === f).tab.find(x => x.t === t && !!x.aq === !!aq);
const m = (f, t, i, aq) => { const x = tab(f, t, aq); return [R.chaveTab(x), x.i[i][0]]; };
limpa('traço e artefacto', L(K, [[{ ...heroiK, m: [m(K, 'traço', 0), m(K, 'artefacto', 0)] }]]));
tem('dois artefactos', L(K, [[{ ...heroiK, m: [m(K, 'artefacto', 0)] }], [{ ...e(K, 'Slaughterpriest'), m: [m(K, 'artefacto', 0, true)] }]]), /1 enhancement of this type/);
tem('UNIQUE com melhoria', L(K, [[{ ...e(K, 'Skarbrand'), m: [m(K, 'traço', 0)] }]]), /cannot be given/);
tem('mutação num HERO', L(K, [[{ ...heroiK, m: [m(K, 'Brazen Mutations', 0, true)] }]]), /cannot be given/);
eq('custo da mutação', R.resumo(ix, L(K, [[heroiK, { ...bl(), m: [m(K, 'Brazen Mutations', 0, true)] }]])).melhorias, 20);
eq('cada tabela especial tem quem a receba', D.fac.flatMap(f => f.tab.filter(t => !D.u.some(u => u.f === f.id && R.podeReceber(u, t))).map(t => f.n + ': ' + t.n)), []);
const gg = D.u.filter(u => u.f === 'SoB' && u.ks.has('BIG') && !R.unico(u)), rs = tab('SoB', 'Realm-Shaking Rampages');
eq('Rampages podem ir a várias unidades', erros(L('SoB', [0, 1].map(i => [{ u: gg[i].id, m: [[R.chaveTab(rs), rs.i[i][0]]] }]))).filter(x => /melhoria/.test(x)), []);

// candidatos: tudo o que é oferecido e não impedido tem de ser aceite pelo validador
let n = 0, maus = [];
for (const h of D.u.filter(u => R.heroi(u) && !u.so && !u.ar)) {
  const l = L(h.f, [[{ u: h.id }]]);
  for (const c of R.candidatos(ix, l, 0)) {
    if (R.impedimento(ix, l, 0, c.id)) continue;
    const l2 = L(h.f, [[{ u: h.id }, { u: c.id }]], { limite: 4000 }); n++;
    const x = erros(l2).filter(z => !/must include|WARMASTER|Great Plan/.test(z));
    if (x.length) maus.push(h.n + ' + ' + c.n + ': ' + x[0]);
  }
}
eq(`candidatos coerentes (${n} pares)`, maus.slice(0, 5), []);
limpa('texto não rebenta', L(K, [[heroiK]]));
eq('texto', R.texto(ix, { ...A, nome: 'Teste' }).includes('Auxiliary Units (surcharge +60)'), true);
eq('RoR', D.ror.filter(r => !r.c || !r.comp.length).map(r => r.n), []);
print(`${ok} testes passaram, ${mau} falharam`);
