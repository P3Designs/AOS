import * as R from '../docs/js/regras.js';
import * as X from '../docs/js/dano.js';
import * as E from '../docs/js/efeitos.js';
import * as M from '../docs/js/matchup.js';
import * as B from '../docs/js/batalha.js';
import * as J from '../docs/js/jogadas.js';
const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
let ok = 0, mau = 0;
const perto = (n, a, b, e = 1e-9) => { if (Math.abs(a - b) <= e) ok++; else { mau++; print('FALHOU', n, 'tem', a, 'esperado', b); } };
const sim = (n, c) => { if (c) ok++; else { mau++; print('FALHOU', n); } };
const U = (f, n) => { const u = D.u.find(x => x.f === f && x.n === n); if (!u) throw n; return u; };
const lib = U('SE', 'Liberators'); // Save 3+, Health 2, INFANTRY
// esc: nomes das habilidades a ligar. Conta feita com perfis alterados à mão, sem passar pelos efeitos.
const ids = (f, ns) => Object.fromEntries(ns.map(n => [Object.keys(D.ef[f].h).find(i => D.hab[i][0] === n), 1]));
const com = (u, v, o = {}, d = {}, f = 'combate') => X.calcular({ u, ...o, fx: E.ligados(ix, u, 'a', { ctx: o.ctx ?? null, m: o.m, esc: o.esc }) }, { u: v, ...d, fx: E.ligados(ix, v, 'd', { ctx: d.ctx ?? null, m: d.m, esc: d.esc }) }, f).media;
const ses = (u, v, o = {}, d = {}, f = 'combate') => X.calcular({ u, ...o }, { u: v, ...d }, f).media;
const S = (f, n) => U(f, n);
{ // Khorne
  const br = S('BoK', 'Bloodreavers'), bw = S('BoK', 'Blood Warriors'), sb = S('BoK', 'Skarbrand'), ir = S('BoK', 'Bloodthirster of Insensate Rage'), wk = S('BoK', 'Wrath of Khorne Bloodthirster'), sk = S('BoK', 'Mighty Skullcrushers'), bl = S('BoK', 'Bloodletters');
  perto('Bloodreavers sem charge', com(br, lib), ses(br, lib)); perto('Bloodreavers com charge: +1 Rend', com(br, lib, { carga: 1 }), ses(br, lib, { carga: 1, rend: 1 }));
  perto('Skullcrushers: D3 com 2+', com(sk, lib, { carga: 1 }) - ses(sk, lib, { carga: 1 }), 5 / 3); perto('sem charge nada', com(sk, lib), ses(sk, lib));
  perto('Insensate Rage contra INFANTRY: mais 3', E.ligados(ix, ir, 'a', {}).filter(x => x.e.mortal && x.se.alvo).reduce((s, x) => s + X.media(x.e.mortal), 0), 11 / 3, 1e-3);
  perto('Wrath: 8 dados a 4+ contra HERO', com(wk, sb, {}, { esc: ids('BoK', []) }) - com(wk, sb, { esc: { [Object.keys(ids('BoK', ['Vengeance of Khorne']))[0]]: 0 } }), 4 * 4 / 6); // ele tem ward 5+
  perto('mas não contra quem não é', com(wk, lib), ses(wk, lib));
  perto('No Respite', com(br, bw, {}, { esc: ids('BoK', ['No Respite']) }), ses(br, bw, {}, { ward: 5 }));
  perto('Cleave Wide', com(bl, lib, { esc: ids('BoK', ['Cleave Wide the Grin of Khorne']) }), ses(bl, lib, { acerto: 1 }));
  perto('Blood-Drenched num DAEMON: +1 Rend', com(bl, lib, { esc: ids('BoK', ['Blood-Drenched']) }), ses(bl, lib, { rend: 1 }));
  perto('Blood-Drenched num BLOODBOUND: Crit (Mortal)', com(bw, lib, { esc: ids('BoK', ['Blood-Drenched']) }), ses(bw, lib, { crit: 'Crit (Mortal)' }));
  const semBloodletters = E.possiveis(ix, bw, 'a', {}).map(x => x.n); sim('Blood Must Flow só para Bloodletters', !semBloodletters.includes('The Blood Must Flow')); sim('mas aparece neles', E.possiveis(ix, bl, 'a', {}).some(x => x.n === 'The Blood Must Flow' && !x.on));
  const sg = S('BoK', 'Skullgrinder'); sim('Skullgrinder não se escolhe a si', !E.possiveis(ix, sg, 'a', {}).some(x => x.n === 'Tempered by Fury'));
  const b0 = { f: 'BoK', ids: [], us: [bw.id] }, b1 = { ...b0, us: [bw.id, S('BoK', 'Mighty Lord of Khorne').id] };
  perto('aura sem a fonte na lista', com(bw, lib, { ctx: b0 }), ses(bw, lib)); perto('aura com a fonte', com(bw, lib, { ctx: b1 }), ses(bw, lib, { ferir: 1 }));
  sim('sem lista a aura fica desligada', !E.possiveis(ix, bw, 'a', {}).find(x => x.n === 'Lord of the Bloodbound').on);
  const roar = E.ligados(ix, sb, 'a', {}).filter(x => x.nome === 'Roar of Total Rage'), r = s => X.calcular({ u: sb, fx: roar, sofrido: s }, { u: lib }, 'combate').media; perto('Roar com 0 de dano: 3 dados', r(0) - ses(sb, lib), 1.5); perto('Roar com 12 de dano', r(12) - ses(sb, lib), 6);
  const sa = S('BoK', 'Scourge of Aqshy Blood Warriors'), t = sa.t; if (t > 8) perto('Only the Worthy com 8 mortos', com(sa, lib, { n: t - 8 }), ses(sa, lib, { n: t - 8, acerto: 1, ferir: 1 })); else perto('Only the Worthy com 4 mortos', com(sa, lib, { n: t - 4 }), ses(sa, lib, { n: t - 4, acerto: 1 }));
  perto('ward da Gorechosen conta no mortal', X.calcular({ u: sk, carga: 1, fx: E.ligados(ix, sk, 'a', {}) }, { u: bw, ward: 4 }, 'combate').armas.find(x => x.i < 0).dano, 5 / 6, 1e-3);
}
{ const ir = S('BoK', 'Bloodthirster of Insensate Rage'); perto('Outrageous Carnage: 2 por cada ataque crítico', com(ir, lib) - ses(ir, lib), X.media(X.dados(ir.w[0][2])) / 6 * 2); }
{ // Slaves to Darkness
  const kn = S('StD', 'Chaos Knights'), cw = S('StD', 'Chaos Warriors'), be = S('StD', 'Be’lakor, the Dark Master'), va = S('StD', 'Varanguard'), sl = S('StD', 'Slaughterbrute'), ra = S('StD', 'Raptoryx'), gu = S('StD', 'Gunnar Brand'), pl = S('StD', 'Plaguebearers'), si = S('StD', 'Singri Brand'), tz = S('StD', 'Flamers of Tzeentch');
  const lan = { ...kn, w: kn.w.map(w => w[0] === 'Cursed Lance' ? w.map((v, i) => i === 5 ? String((parseInt(v) || 0) + 1) : v) : w) };
  perto('Chaos Knights: só as lanças ganham Rend', com(kn, lib, { carga: 1 }), ses(lan, lib, { carga: 1 })); sim('e muda', com(kn, lib, { carga: 1 }) > ses(kn, lib, { carga: 1 }));
  perto('Pledged to Khorne', com(cw, lib, { esc: ids('StD', ['Pledged to Khorne']) }), ses(cw, lib, { ataques: 1 }));
  perto('Varanguard lutam 2 vezes', com(va, lib, { esc: ids('StD', ['Relentless Killers']) }), 2 * ses(va, lib));
  perto('Shadow Form: Rend e All-out Defence não contam', com(va, be, {}, { aod: 1, salvar: -1 }), ses(va, be, {}, { semRend: 1 }));
  const rap = { ...ra, w: ra.w.map(w => w.map((v, i) => i === 2 ? (/D/.test(v) ? v + '+1' : String(+v + 1)) : v)) }; perto('Raptoryx: conta em Companion', com(ra, lib, { carga: 1 }), ses(rap, lib, { carga: 1 }));
  perto('Slaughterbrute sem dono: a Pledge não chega às Companion', com(sl, lib), ses(sl, lib)); sim('com dono chega', com(sl, lib, { esc: ids('StD', ['Sigils of Domination']) }) > ses(sl, lib));
  perto('Gunnar só luta 2 vezes contra HERO', com(gu, lib), ses(gu, lib)); perto('contra HERO luta 2', com(gu, gu), 2 * ses(gu, gu));
  const arc = D.u.find(u => X.temFase(u, 'tiro') && u.f === 'SE' && u.t > 1); perto('Plaguebearers ao tiro', com(arc, pl, {}, {}, 'tiro'), ses(arc, pl, {}, { acerto: -1 }, 'tiro')); perto('mas não em combate', com(va, pl), ses(va, pl));
  const so6 = { ...arc, w: arc.w.map(w => w.map((v, i) => i === 3 ? '6+' : v)) }; perto('Singri: só críticos', com(arc, si, {}, {}, 'tiro'), ses(so6, si, {}, {}, 'tiro'));
  perto('Pledged to Nurgle dá 6+', com(va, cw, {}, { esc: ids('StD', ['Pledged to Nurgle']) }), ses(va, cw, {}, { ward: 6 })); perto('e 5+ com a Oracular 6+… já tem 5+', com(va, cw, {}, { esc: ids('StD', ['Pledged to Nurgle', 'Oracular Visions']) }), ses(va, cw, {}, { ward: 5 }));
  // Pledges e bandeiras
  const C = { v: 1, fase: 'combate', a: { u: cw.id }, d: { u: lib.id } }, [k] = Object.keys(ids('StD', ['Pledged to Khorne'])), [g] = Object.keys(ids('StD', ['Pledged to Nurgle']));
  X.ligar(ix, C.a, 'a', k, true); X.ligar(ix, C.a, 'd', g, true); sim('só uma Pledge', C.a.ef[g] === 1 && C.a.ef[k] === undefined);
  const rage = Object.keys(D.ef.StD.h).find(i => D.hab[i][0] === 'The Banner of Rage'), pend = Object.keys(D.ef.StD.h).find(i => D.hab[i][0] === 'Darkflame Pendant');
  perto('Banner of Rage', com(cw, lib, { m: [rage] }), ses(cw, lib, { ataques: 1, ferir: 1 })); sim('com bandeira não há Pledge', !E.possiveis(ix, cw, 'a', { m: [rage] }).some(x => x.n === 'Pledged to Khorne'));
  const hero = S('StD', 'Chaos Lord'), menos = { ...va, w: va.w.map(w => w.map((v, i) => i === 6 && +v > 1 ? String(+v - 1) : v)) }; perto('Darkflame Pendant', com(va, hero, {}, { m: [pend] }), ses(menos, hero));
  const rune = Object.keys(D.ef.StD.h).find(i => D.hab[i][0] === 'Rune of Murder'), q = { ...hero, w: hero.w.map(w => w.map((v, i) => i === 2 ? String(2 * +v) : v)) }; perto('Rune of Murder dobra a arma', com(hero, lib, { m: [rune], esc: { [rune]: 1 } }), ses(q, lib));
}
// todas as habilidades: alguém as usa, dizem o que fazem, e nunca baralham as probabilidades
for (const f of Object.keys(D.ef)) { const vistas = new Set();
  for (const u of D.u.filter(x => x.f === f)) for (const l of ['a', 'd']) for (const p of E.possiveis(ix, u, l, { m: Object.keys(D.ef[f].h).filter(i => R.base(ix, { f }).tab.some(t => t.i.some(x => x[2].includes(i)) && R.podeReceber(u, t))) })) {
    vistas.add(p.id.split('~')[0] + l); const t = E.valor(p); if (/undefined|NaN/.test(t + p.n + p.quando + p.nota)) { mau++; print('FALHOU rótulo', p.n, t); } else ok++;
    const tiro = p.l.every(x => x.f === 'tiro'), fx = p.l, arq = S('SE', 'Vigilors') || lib, a = l === 'a' ? { u, fx, carga: 1 } : { u: tiro ? arq : U('SE', 'Liberators') }, d = l === 'd' ? { u, fx } : { u: lib };
    if (l === 'a' && tiro && !X.temFase(u, 'tiro')) continue; const r = X.calcular(a, d, tiro ? 'tiro' : 'combate'); perto('soma 1 ' + u.n + p.n, r.pmf.reduce((s, x) => s + x, 0), 1, 1e-6);
  }
  for (const [i, l] of Object.entries(D.ef[f].h)) for (const x of l) if (!vistas.has(i + x.l)) { const so = D.fac.find(y => y.id === f).aor.some(A => A.tab.some(t => t.i.some(z => z[2].includes(i)))); if (!so) { mau++; print('FALHOU sem uso', f, D.hab[i][0], x.l); } }
}
{ // numa lista, e igual à calculadora
  const L = R.novaLista('StD'), F = ix.f.get('StD'); L.form = F.form[0][0]; const hero = S('StD', 'Chaos Lord'), cw = S('StD', 'Chaos Warriors'), va = S('StD', 'Varanguard');
  L.regs = [{ h: { u: hero.id }, us: [{ u: cw.id }, { u: va.id }] }]; L.aux = [];
  const us = M.deLista(ix, L), cx = M.contexto(ix, L), a = M.analisar(ix, us, us, cx, cx), s = M.analisar(ix, us, us); perto('espelho dá 1', a.razao, 1); sim('sem contexto não há efeitos', s.M.every(x => !x.fx));
  sim('a unidade em batalha recebe as escolhas', (() => { const j = { fase: 5, meu: true, ronda: 1, metade: 1, pc: [4, 4], vida: {}, dist: {} }, c = B.emJogo(ix, L).filter(x => x.u.id === va.id).map(x => `${x.c}|${x.u.id}`)[0], [k] = Object.keys(ids('StD', ['Relentless Killers'])), adv = { f: 'SE', us: [{ u: lib.id }] };
    const antes = J.mesa(ix, L, j, adv).eu.find(x => x.c === c); J.acoes.hab(j, c, k, true); const dep = J.mesa(ix, L, j, adv), x = dep.eu.find(y => y.c === c), y = dep.ele[0], g0 = J.golpe({ ...antes, preso: true }, y, 'combate', 0), g1 = J.golpe({ ...x, preso: true }, y, 'combate', 0); return Math.abs(g1.media - 2 * g0.media) < 1e-9 && J.folhaDist(ix, L, j, adv, c).c.includes('Relentless Killers'); })());
}
{ const L = R.novaLista('StD'), cw = S('StD', 'Chaos Warriors'), n = i => D.hab[i][0]; L.regs = [{ h: { u: S('StD', 'Chaos Lord').id }, us: [{ u: cw.id }] }]; L.aux = []; const [k] = Object.keys(ids('StD', ['Pledged to Khorne'])); sim('outras Pledges saem em batalha', J.mesmas(ix, L, `0:0|${cw.id}`, k).map(n).join() === 'Pledged to Nurgle'); }
{ // formatos novos, com efeitos inventados
  const va = S('StD', 'Varanguard'), c = (a, d, D = {}) => X.calcular({ u: va, fx: a.map(x => ({ l: 'a', ...x })) }, { u: lib, r: 1, ...D, fx: d.map(x => ({ l: 'd', ...x })) }, 'combate').media, base = c([], []);
  perto('desward 5+ passa a 6+', c([{ e: { desward: 1 } }], [{ e: { ward: 5 } }]), c([], [{ e: { ward: 6 } }])); perto('desward 6+ acaba', c([{ e: { desward: 1 } }], [{ e: { ward: 6 } }]), base);
  perto('ignora o primeiro ponto', base - c([], [{ e: { ignorauns: 1 } }]), 1, .02); perto('debuff só às Companion e às outras, somados', (base - c([], [{ e: { ferir: -1 }, w: 'comp' }])) + (base - c([], [{ e: { ferir: -1 }, w: 'Daemonforged Blades' }])), base - c([], [{ e: { ferir: -1 } }]));
  { const l1 = { ...va, w: va.w.map(w => w.map((v, i) => i === 3 ? '4+' : i === 7 ? '' : v)) }, r = (D, e) => X.calcular({ u: l1, fx: [] }, { u: lib, fx: e ? [{ l: 'd', e }] : [] }, 'combate').media; perto('hit 4+ com 1-3 a falhar não muda', r(0, { minhit: 3 }), r()); perto('1-4 a falhar tira um terço', r(0, { minhit: 4 }), r() * 2 / 3); }
  perto('semneg', c([{ e: { semneg: 1 } }], [{ e: { ferir: -1, acerto: -1 } }]), base); perto('dobra o dano', c([{ e: { x2dano: 1 }, w: 'tudo' }], []) > base ? 1 : 0, 1);
  perto('desalva contra save', c([{ e: { desalva: 1 } }], []), c([], [], { salvar: -1 })); perto('1 dado por miniatura a 4+', c([{ e: { mdmini: [1, 4] } }], []) - base, va.t / 2); perto('ataques D3', c([{ e: { ataquesd: 'D3' } }], []), c([{ e: { ataques: 2 } }], []));
}
{ // tabela por save
  const C = { v: 1, fase: 'combate', a: { u: S('StD', 'Chaos Knights').id, carga: 1 }, d: { u: null } }, m = X.porSave(ix, C);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { if (i) sim('pior save, mais dano', m[i][k] >= m[i - 1][k] - 1e-9); if (k) perto('ward corta a fração certa', m[i][k] / m[i][0], [1, 5 / 6, 4 / 6, 3 / 6, 2 / 6][k], 1e-9); }
  const r = X.resultado(ix, { ...C, d: { u: lib.id } }).media; perto('igual ao alvo real com o mesmo save', m[1][0], r);
  const bt = S('BoK', 'Bloodthirster of Insensate Rage'), q = t => X.porSave(ix, { v: 1, fase: 'combate', tipo: t, a: { u: bt.id }, d: { u: null } })[2][0]; sim('Anti-INFANTRY conta', q('INFANTRY') > q('MONSTER'));
}
{ // Regiments of Renown: as habilidades próprias só contam nas unidades do regimento
  sim('quase todos têm habilidades', D.ror.filter(r => !r.h.length).map(r => r.n).join() === 'Gotrek Gurnisson'); sim('sem repetidas', D.ror.every(r => new Set(r.h.map(i => D.hab[i][0])).size === r.h.length));
  const r = D.ror.find(x => x.n === 'The Summerking’s Entourage'), L = { ...R.novaLista('SG'), ror: r.id, regs: [{ h: { u: S('SG', 'Wight King').id }, us: [] }], aux: [] }, us = M.deLista(ix, L), cx = M.contexto(ix, L), gr = M.analisar(ix, us, us, cx, cx).M, un = x => gr.find(y => y.u.n.startsWith(x));
  sim('aura dentro do regimento', un('Morbheg').fx.some(x => x.nome === 'Maddening Radiance')); sim('e não fora', !un('Wight King').fx.some(x => x.nome === 'Maddening Radiance'));
  const mk = U('FE', 'Morbheg Knights'), fx = un('Morbheg').fx.filter(x => x.nome === 'Maddening Radiance'); perto('+1 Attacks', X.calcular({ u: mk, fx }, { u: lib }, 'combate').media, ses(mk, lib, { ataques: 1 }));
  const dr = D.ror.find(x => x.n === 'Drekki’s Privateers'), L2 = { ...L, f: 'KO', ror: dr.id, regs: [] }, fr = B.emJogo(ix, L2).find(x => x.u.n === 'Arkanaut Frigate'); perto('Aelsling com 17 de Health', B.vidaMax(fr), 17);
  sim('na calculadora sem lista, aparece desligada', E.possiveis(ix, mk, 'a', {}).some(x => x.n === 'Maddening Radiance' && !x.on && x.extra)); sim('nunca se duplica sem regimento', !E.possiveis(ix, mk, 'a', { ctx: { f: 'FE', ids: [], us: [mk.id] } }).some(x => x.n === 'Maddening Radiance'));
}
print(ok, 'testes de habilidades passaram,', mau, 'falharam');
if (mau) throw new Error('falhou');
