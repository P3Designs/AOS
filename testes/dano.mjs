import * as R from '../docs/js/regras.js';
import * as X from '../docs/js/dano.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
let ok = 0, mau = 0;
const perto = (n, a, b, e = 1e-9) => { if (Math.abs(a - b) <= e) ok++; else { mau++; print('FALHOU', n, 'tem', a, 'esperado', b); } };
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { mau++; print('FALHOU', n, '\n   tem', JSON.stringify(a), '\n   esperado', JSON.stringify(b)); } };
const w = (x = {}) => ['Arma', '', x.a || '1', x.h || '3+', x.w || '3+', x.r || '-', x.d || '1', x.k || ''], t = (x = {}) => ({ save: '4+', ks: new Set(), ...x });
const m = (arma, a = {}, d = {}) => X.media(X.ataque(w(arma), a, t(d)));
perto('D3', X.media(X.dados('D3')), 2); perto('2D6', X.media(X.dados('2D6')), 7); perto('3D6+3', X.media(X.dados('3D6+3')), 13.5); perto('D3+2', X.media(X.dados('D3+2')), 4); perto('fixo', X.media(X.dados('4')), 4);
// feito à mão: 4/6 acerta, 4/6 fere, 3/6 falha o save de 4+
perto('simples', m(), 4 / 6 * 4 / 6 * 3 / 6);
perto('rend 1', m({ r: '1' }), 4 / 6 * 4 / 6 * 4 / 6);
perto('rend 5 nunca passa de sempre falhar', m({ r: '5' }), 4 / 6 * 4 / 6);
perto('save de 1 falha sempre', m({}, {}, { save: '2+', aod: 1 }), 4 / 6 * 4 / 6 / 6);
perto('save no máximo +1', m({}, {}, { salvar: 2, aod: 1 }), 4 / 6 * 4 / 6 * 2 / 6);
perto('bónus de save paga o rend', m({ r: '1' }, {}, { salvar: 1, aod: 1 }), 4 / 6 * 4 / 6 * 2 / 6);
perto('ignora rend', m({ r: '2' }, {}, { semRend: 1 }), m());
perto('dano D3', m({ d: 'D3' }), 2 * m());
perto('ward 5+', m({ d: '2' }, {}, { ward: 5 }), m({ d: '2' }) * 4 / 6);
perto('acerto limitado a +1', m({}, { acerto: 1, aoa: 1 }), 5 / 6 * 4 / 6 * 3 / 6);
perto('anulam-se', m({}, { aoa: 1 }, { acerto: -1 }), m());
perto('1 falha sempre', m({ h: '2+' }, { aoa: 1 }), 5 / 6 * 4 / 6 / 2);
perto('mortal', m({ k: 'Crit (Mortal)', d: '2' }), 2 * (1 / 6 + 3 / 6 * 4 / 6 * 3 / 6));
perto('auto-wound', m({ k: 'Crit (Auto-wound)' }), 1 / 6 * 1 / 2 + 3 / 6 * 4 / 6 * 1 / 2);
perto('2 hits', m({ k: 'Crit (2 Hits)' }), 5 / 6 * 4 / 6 * 1 / 2);
perto('crítico com 5+', m({ k: 'Crit (Mortal)' }, { crit5: 1 }), 2 / 6 + 2 / 6 * 4 / 6 * 1 / 2);
perto('crítico de 6 que não acerta: só conta o mortal', m({ h: '6+', k: 'Crit (Mortal)' }, {}, { acerto: -1 }), 1 / 6);
perto('o mesmo com 2 hits não faz nada', m({ h: '6+', k: 'Crit (2 Hits)' }, {}, { acerto: -1 }), 0);
perto('dar crítico escolhe o melhor', m({ k: 'Crit (Auto-wound)' }, { crit: 'Crit (Mortal)' }), m({ k: 'Crit (Mortal)' }));
perto('dano mortal por acerto, sem wound nem save', X.media(X.ataque(['Arma', '20"', '2D6', '4+', '*', '-', '1', ''], {}, t({ save: '2+' }))), .5); eq('ward do perfil igual ao das keywords', D.u.filter(u => (u.k.join().match(/WARD \((\d\+)\)/)?.[1] || '') !== u.s[4]).map(u => u.n), []); perto('charge', m({ k: 'Charge (+1 Damage)' }, { carga: 1 }), 2 * m()); perto('sem charge', m({ k: 'Charge (+1 Damage)' }), m());
perto('anti', m({ k: 'Anti-INFANTRY (+1 Rend)' }, {}, { ks: new Set(['INFANTRY']) }), m({ r: '1' })); perto('anti que não bate', m({ k: 'Anti-HERO (+1 Rend)' }), m());
perto('anti-charge', m({ k: 'Anti-charge (+1 Rend)' }, {}, { carga: 1 }), m({ r: '1' }));
perto('Companion não ganha bónus', m({ k: 'Companion' }, { acerto: 1, ferir: 1, rend: 1, dano: 1, crit: 'Crit (Mortal)', crit5: 1 }), m());
perto('Companion ganha All-out Attack', m({ k: 'Companion' }, { aoa: 1 }), m({}, { aoa: 1 })); perto('Companion leva negativos', m({ k: 'Companion' }, { acerto: -1 }), m({}, { acerto: -1 }));

const uid = (f, n) => D.u.find(u => u.f === f && u.n === n), c = (a, d, f = 'combate') => X.calcular(a, d, f);
const cw = uid('StD', 'Chaos Warriors'), lib = uid('SE', 'Liberators'), gnt = D.u.find(u => u.n === 'Gatebreaker Mega-Gargant'), bel = uid('StD', 'Be’lakor, the Dark Master'), var_ = uid('StD', 'Varanguard');
eq('Liberators', X.equipamento(lib, { u: lib }), [4, 1]); eq('reforçados', X.equipamento(lib, { u: lib, r: 1 }), [8, 2]); eq('baixas saem das normais', X.equipamento(lib, { u: lib, n: 3 }), [2, 1]);
const x = c({ u: lib }, { u: cw }); eq('champion na arma normal', x.armas.map(y => y.atq), [lib.w[0][2] * 4 + 1, +lib.w[1][2]]);
const g = c({ u: gnt }, { u: cw }), g2 = c({ u: gnt, alt: 1, ferida: 1 }, { u: cw }); eq('só um perfil do Gargant', [g.armas.map(y => y.atq), g2.armas.map(y => y.atq)], [[16, 3], [4, 3]]);
perto('a soma das armas é a média', g.armas.reduce((s, y) => s + y.dano, 0), g.media);
// simulação, para apanhar erros na soma das distribuições
let sem = 12345; const rnd = () => (sem = (sem * 1103515245 + 12345) % 2147483648) / 2147483648, dz = f => 1 + Math.floor(rnd() * f);
{ const r = c({ u: var_, carga: 1 }, { u: cw }), N = 60000, hp = +cw.s[3], mx = hp * cw.t, S = parseInt(cw.s[1]), W = parseInt(cw.s[4]) || 7; let dest = 0, mort = 0;
  for (let i = 0; i < N; i++) { let p = 0;
    for (const a of var_.w) for (let k = 0; k < var_.t * a[2]; k++) { const h = dz(6), dm = +a[6] + (/Charge/.test(a[7]) ? 1 : 0); let e = 0;
      if (h === 6 && /Mortal/.test(a[7])) e = dm; else if (h > 1 && h >= parseInt(a[3])) { const f = dz(6); if (f > 1 && f >= parseInt(a[4])) { const s = dz(6); if (s === 1 || s - (+a[5] || 0) < S) e = dm; } }
      for (let z = 0; z < e; z++) if (dz(6) < W) p++; }
    p = Math.min(p, mx); if (p === mx) dest++; mort += Math.floor(p / hp); }
  perto('simulação: destruir', r.destroi, dest / N, .01); perto('simulação: mortes', r.mortes, mort / N, .05); }
let n = 0; const alvos = [cw, bel, gnt];
for (const u of D.u) for (const f of ['combate', 'tiro']) for (const d of alvos) {
  const r = c({ u, carga: 1, r: u.ref, ferida: 1 }, { u: d }, f), s = r.pmf.reduce((a, b) => a + b, 0); n++;
  if (Math.abs(s - 1) > 1e-6 || !(r.media >= 0) || r.mortes > r.n + 1e-9 || (r.armas.length && !r.media)) { mau++; print('FALHOU', u.n, f, d.n, s, r.media); } else ok++;
}
eq('habilidades de arma conhecidas', [...new Set(D.u.flatMap(u => u.w.flatMap(X.habilidadesArma)))].filter(h => !/^(Companion|Shoot in Combat|Blood-hungry|Charge \(\+1 Damage\)|Crit \((2 Hits|Auto-wound|Mortal)\)|Anti-.+ \(\+1 Rend\))$/.test(h)), []);
eq('Anti-X aponta para keywords que existem', [...new Set(D.u.flatMap(u => u.w.flatMap(X.habilidadesArma)).map(h => h.match(/^Anti-(.+) \(/)?.[1]).filter(Boolean))].filter(k => !/charge|MANIFESTATION|FACTION TERRAIN/.test(k) && !D.u.some(u => u.ks.has(k.toUpperCase()))), []);
// ecrã
const L = { ...R.novaLista('StD'), id: 'x', nome: 'Teste', regs: [{ h: { u: bel.id }, us: [{ u: cw.id, r: 1 }, { u: var_.id }] }] };
const C = X.novo(); for (const passo of [() => {}, () => X.por(ix, C, 'a', var_.id), () => X.por(ix, C, 'd', cw.id, 1), () => { C.lista = 'x'; }, () => { C.a.aoa = 1; X.trocar(ix, C); }, () => X.por(ix, C, 'a', gnt.id), () => { C.fase = 'tiro'; }, () => X.por(ix, C, 'a', lib.id), () => X.por(ix, C, 'd', bel.id)]) {
  passo(); const h = X.ecra(ix, C, [L]); if (/undefined|NaN|\[object/.test(h)) { mau++; print('FALHOU ecrã', h.match(/.{60}(undefined|NaN|\[object).{40}/)?.[0]); } else ok++; }
eq('muda para combate se não houver tiro', C.fase, 'combate');
eq('compara a lista toda', X.comparar(ix, L, { ...C, fase: 'combate' }).length, 3);
print(`${ok} testes de dano passaram, ${mau} falharam`);
