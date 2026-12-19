// Sugestões de jogadas no modo de batalha. O jogador diz as distâncias; a app faz as contas.
import * as X from './dano.js';
import * as B from './batalha.js';
import * as M from './matchup.js';
import * as P from './planos.js';
import * as E from './efeitos.js';
import * as T from './textos.js';
import { esc, ic } from './ui.js';

export const DIST = [[0, 'Em combate'], [6, '6"'], [9, '9"'], [12, '12"'], [18, '18"'], [24, '24"']];
const fase = j => B.FASES[j.fase][0], carimbo = j => `${j.ronda}.${j.metade}`;

// ---------- estado da mesa ----------
/** As unidades dos dois lados com o dano que já levaram. */
export function mesa(ix, L, j, adv) {
  const pts = M.deLista(ix, L), cm = M.contexto(ix, L), ce = adv?.us.length ? M.contextoAdv(ix, adv) : null, um = (c, x, d, lado) => {
    const u = ix.u.get(x.u), ctx = lado === 'eu' ? cm : ce, o = { ctx, m: x.m, esc: j.ef?.[c] }, fx = ['a', 'd'].flatMap(s => E.ligados(ix, u, s, o)), tot = x.tot || X.tamanho(u, x.r), hp = (parseInt(u.s[3]) || 1) + E.vida(ix, u, x.m), max = hp * tot, rest = Math.max(0, max - d), n = Math.ceil(rest / hp), p = x.pts ?? u.c * (x.r ? 2 : 1);
    return { c, u, fx, o, r: x.r, tot, hp, max, d, rest, n, dano: n * hp - rest, pts: p, vale: p * rest / max, viva: rest > 0, lado, ferida: u.bd && d >= u.bd[0] ? 1 : 0 };
  };
  const eu = B.emJogo(ix, L).map((x, i) => um(`${x.c}|${x.u.id}`, pts[i], j.vida[x.c]?.u === x.u.id ? j.vida[x.c].d : 0, 'eu'));
  const ele = (adv?.us || []).map((x, i) => um(`${i}|${x.u}`, x, j.inim?.[`${i}|${x.u}`] || 0, 'ele'));
  for (const l of [eu, ele]) { const q = {}; for (const x of l) q[x.u.n] = (q[x.u.n] || 0) + 1; const v = {}; for (const x of l) { v[x.u.n] = (v[x.u.n] || 0) + 1; x.nome = q[x.u.n] > 1 ? `${x.u.n} ${v[x.u.n]}` : x.u.n; } }
  const dist = (a, b) => j.dist?.[a.lado === 'eu' ? a.c : b.c]?.[a.lado === 'eu' ? b.c : a.c] ?? null;
  const S = { eu: eu.filter(x => x.viva), ele: ele.filter(x => x.viva), todos: { eu, ele }, dist };
  for (const x of [...S.eu, ...S.ele]) x.preso = S[x.lado === 'eu' ? 'ele' : 'eu'].some(y => dist(x, y) === 0);
  for (const x of eu) x.carga = j.carga?.[x.c] === carimbo(j); // fez charge neste turno
  for (const x of ele) x.carga = j.carga?.[x.c] === carimbo(j);
  for (const x of eu) x.feito = !!j.feito?.[`${carimbo(j)}.${fase(j)}`]?.includes(x.c);
  return S;
}

// ---------- contas ----------
/** Resultado de a atacar d nesta fase, ou null se não pode. */
export function golpe(a, d, f, dist, o = {}) {
  if (dist === null || !a.viva || !d.viva) return null;
  const serve = w => f === 'combate' ? !w[1] : !!w[1] && (dist === 0 ? X.habilidadesArma(w).includes('Shoot in Combat') : parseInt(w[1]) >= dist);
  if (f === 'tiro' && a.preso && dist !== 0) return null; // em combate só ataca quem está em combate com ela
  if (f === 'combate' && dist !== 0) return null;
  if (!a.u.w.some(serve)) return null;
  const q = {}; a.u.w.forEach((w, i) => { if (!serve(w)) q[i] = 0; });
  let m = null;
  for (let alt = 0; alt < (a.u.alt?.length || 1); alt++) {
    const r = X.calcular({ u: a.u, r: a.r, tot: a.tot, n: a.n, alt, q, carga: f === 'combate' && (o.carga ?? a.carga), aoa: o.aoa, acerto: o.acerto, ferida: a.ferida, fx: a.fx, sofrido: a.d, jaEntrou: f === 'combate' && a.carga && o.carga === undefined }, { u: d.u, r: d.r, tot: d.tot, n: d.n, dano: d.dano, aod: o.aod, carga: d.carga, fx: d.fx }, f);
    if (!m || r.media > m.media) m = r;
  }
  const esp = m.pmf.reduce((s, p, i) => s + p * i, 0);
  return { frac: esp / d.rest, esp, destroi: m.destroi, mortes: m.mortes, media: m.media, pts: d.vale * esp / d.rest };
}
/** Probabilidade de 2D6 fazer n ou mais. */
export const p2d6 = n => { let s = 0; for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) if (a + b >= n) s++; return s / 36; };
/** O charge tem de acabar a 1/2" ou menos. */
export const precisa = d => Math.max(2, Math.ceil(d - .5));
export const pCharge = d => p2d6(precisa(d));
/** Pontos ganhos menos pontos perdidos se a fizer charge a d e o d responder com o que sobrar. */
export function troca(a, d) {
  const g = golpe({ ...a, preso: true }, d, 'combate', 0, { carga: 1 }); if (!g) return null;
  const v = golpe({ ...d, preso: true }, { ...a, carga: true }, 'combate', 0, { carga: 0 }), perde = v ? v.pts * (1 - g.frac) : 0;
  return { g, perde, saldo: g.pts - perde };
}
const fere = (d, esp, destroi) => { const x = destroi >= .5 ? d.rest : Math.floor(esp), rest = d.rest - x, n = Math.ceil(rest / d.hp); return { ...d, d: d.d + x, rest, n, dano: n * d.hp - rest, viva: rest > 0, vale: d.pts * rest / d.max }; };
/** Reparte os ataques: escolhe sempre o próximo que rende mais, já contando com o dano dos anteriores. */
export function repartir(A, D, f, dist, o = {}) {
  const alvos = new Map(D.map(d => [d.c, d])), livres = [...A], r = [];
  while (livres.length) {
    let m = null;
    for (const a of livres) for (const d of alvos.values()) { const g = golpe(a, d, f, dist(a, d), o); if (!g) continue; const v = g.pts + g.destroi * d.vale * .5; if (!m || v > m.v) m = { a, d, g, v }; }
    if (!m || m.g.pts < 1) break;
    r.push(m); livres.splice(livres.indexOf(m.a), 1); alvos.set(m.d.c, fere(m.d, m.g.esp, m.g.destroi));
  }
  return r;
}
/** Ordem para lutar: o que mata mais cedo e poupa mais dano às minhas unidades. */
export function ordemCombate(S) {
  return S.eu.filter(a => !a.feito).map(a => S.ele.map(d => { const g = golpe(a, d, 'combate', S.dist(a, d)); if (!g) return null;
    const poupa = Math.max(0, ...S.eu.map(x => golpe(d, x, 'combate', S.dist(d, x))?.pts || 0)) * g.frac; return { a, d, g, poupa, v: g.pts + poupa }; }).filter(Boolean).sort((x, y) => y.v - x.v)[0]).filter(Boolean).sort((x, y) => y.v - x.v);
}
/** O pior que cada unidade dele pode fazer nesta fase. */
export function ameacas(S, f) {
  return S.ele.map(a => S.eu.map(d => { const dd = S.dist(a, d); if (dd === null) return null;
    if (f === 'investida') { if (a.preso || dd === 0 || dd > 12) return null; const p = pCharge(dd), g = golpe({ ...a, preso: true }, d, 'combate', 0, { carga: 1 }); return g && { a, d, g, p, v: p * g.pts }; }
    const g = golpe(a, d, f, dd); return g && { a, d, g, p: 1, v: g.pts }; }).filter(Boolean).sort((x, y) => y.v - x.v)[0]).filter(x => x && x.v >= 1).sort((x, y) => y.v - x.v);
}
export function charges(S) {
  return S.eu.filter(a => !a.feito && !a.preso).map(a => S.ele.map(d => { const dd = S.dist(a, d); if (dd === null || dd === 0 || dd > 12) return null; const t = troca(a, d); return t && { a, d, ...t, p: pCharge(dd), n: precisa(dd), v: pCharge(dd) * t.saldo }; }).filter(Boolean).sort((x, y) => y.v - x.v)[0]).filter(Boolean).sort((x, y) => y.v - x.v);
}
/** Depois de um movimento normal, o charge que mais compensa. */
export function avancos(S) {
  return S.eu.filter(a => !a.feito && !a.preso).map(a => S.ele.map(d => { const dd = S.dist(a, d); if (!dd) return null; const x = Math.max(3.5, dd - P.mover(a.u.s[0])), t = troca(a, d); return t && x <= 12 && { a, d, ...t, x, p: pCharge(x), n: precisa(x), v: pCharge(x) * t.saldo }; }).filter(Boolean).sort((x, y) => y.v - x.v)[0]).filter(x => x && x.v > 1).sort((x, y) => y.v - x.v);
}
/** Onde um comando de +1 rende mais: [jogada, com o comando]. */
function melhorComando(l, com) { return l.map(x => { const g = com(x); return g && { x, g, d: g.pts - x.g.pts }; }).filter(Boolean).sort((a, b) => b.d - a.d)[0]; }

// ---------- pontuação ----------
/** O que pontuas no fim do teu turno com os objetivos como estão. ok null: a app não consegue saber. */
export function pontos(nome, obj, ronda) {
  const p = P.PLANOS[nome], l = p.obj.map((o, i) => ({ t: o[0], s: obj?.[i] })).filter(o => o.s !== 'x'), eu = l.filter(o => o.s === 'eu'), ele = l.filter(o => o.s === 'ele').length, n = eu.length;
  const tem = t => eu.filter(o => o.t === t).length, par = t => tem(t) === 2, r = [], add = (t, v, ok) => r.push({ t, v, ok }), um = () => add('1 objetivo', 3, n >= 1), dois = () => add('2 objetivos', 3, n >= 2), mais = () => add('Mais objetivos do que ele', 4, n > ele);
  if (nome === 'Bloodstained Coasts') { um(); dois(); if (ronda === 1) mais(); else add('Um objetivo que era dele no início do turno', 4, n ? null : false); }
  else if (nome === 'Caverns of Slaughter') { um(); dois(); add('Os dois objetivos de um par', 4, par('GL') || par('SS')); }
  else if (nome === "What's Yours Is Ours") { um(); const c = ronda % 2 ? 'GL' : 'SS'; add(`O par ${c === 'GL' ? 'Golden Lions' : 'Sun Seekers'}, se o underdog não o trocou`, 3, par(c)); mais(); }
  else if (nome === 'Warped Ruins') { um(); add('Os dois objetivos de um par', 3, par('GL') || par('SS')); mais(); }
  else if (nome === 'Curse of the Gnaw') { add('O Golden Lions', 3, tem('GL') > 0); add('O Sun Seekers', 3, tem('SS') > 0); mais(); }
  else if (nome === 'Seize the Embers') { um(); if (ronda === 1) dois(); else add('Entregar uma emberstone neste turno', 3, tem('GL') ? null : false); mais(); }
  else if (nome === 'Power of the Realms') { add('O objetivo principal (o Sun Seekers, se ninguém o mudou)', 3, tem('SS') > 0); add('2 objetivos secundários', 3, n - tem('SS') >= 2); mais(); }
  else { um(); dois(); mais(); }
  return { r, v: r.reduce((s, x) => s + (x.ok ? x.v : 0), 0) };
}
/** Que objetivo mudar para ganhar mais, e qual te custa mais perder. */
export function trocasObj(nome, obj, ronda) {
  const p = P.PLANOS[nome], base = pontos(nome, obj, ronda).v, muda = (i, s) => pontos(nome, { ...obj, [i]: s }, ronda).v - base, idx = p.obj.map((_, i) => i);
  const ganhar = idx.filter(i => !['eu', 'x'].includes(obj?.[i])).map(i => ({ i, v: muda(i, 'eu') })).filter(x => x.v > 0).sort((a, b) => b.v - a.v || (obj?.[b.i] === 'ele') - (obj?.[a.i] === 'ele'));
  const perder = idx.filter(i => obj?.[i] === 'eu').map(i => ({ i, v: -muda(i, 'ele') })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
  let dupla = null; // quando um só não chega
  if (!ganhar.length && base < 10) for (const a of idx) for (const b of idx) if (a < b && ![obj?.[a], obj?.[b]].some(s => s === 'eu' || s === 'x')) { const v = pontos(nome, { ...obj, [a]: 'eu', [b]: 'eu' }, ronda).v - base; if (v > 0 && (!dupla || v > dupla.v)) dupla = { i: [a, b], v }; }
  return { ganhar, perder, dupla };
}

const DICAS = {
  'Master of Arms': 'Precisa de dano na mesma unidade em 3 fases: por exemplo feitiço, tiro e combate. Escolhe já um alvo que aguente até ao fim.',
  'Break Their Defences': 'Tens de controlar o terreno que ele escolheu como hideout. Guarda uma unidade com control para lá.',
  'No Survivors': 'Pede 2 unidades destruídas no turno e o hideout. Deixa alvos quase mortos para este turno.',
  'Form a Wall': 'Duas unidades tuas logo à frente do teu território e juntas. Costuma dar na ronda 1, só com movimento.',
  'Outpost Resupply': 'Uma unidade que não se mexa num objetivo no território dele, e outra que faça charge para lá.',
  'Repel the Attackers': 'Três unidades no centro da mesa, fora de combate. Não as metas a lutar.',
  'Ambuscade': 'Dois objetivos ou terrenos longe do teu território, cada um com a sua unidade. Chega com unidades rápidas.',
  'Surround the Enemy': 'Duas unidades perto de cantos diferentes, fora do teu território. Boa tarefa para unidades baratas e rápidas.',
  'Claim What’s Yours': 'Mais unidades tuas do que dele no território dele, com um HERO. É para quando ele já perdeu muito.',
  'Keep the Enemy Close': 'Um objetivo teu que ele também esteja a disputar. Faz charge a quem esteja num objetivo e ganha em control.',
  'Feign Weakness': 'Precisas de perder mais unidades do que ele neste turno. Só vale a pena com uma unidade barata já condenada.',
  'Execute the Plan': 'Todos os objetivos no território dele. Vê no mapa quantos são antes de contares com isto.',
  'Search Every Inch': 'Uma unidade em cada quarto da mesa, longe do centro. Precisas de 4 unidades espalhadas.',
  'Quick Pursuit': 'Três unidades a 12" do fugitivo e fora de combate, ou o fugitivo já morto.',
  'Bring Them in': 'Três unidades em combate com o fugitivo. Se ele já morreu, três no mesmo objetivo fora do teu território.',
  'Daring Rescue': 'Destrói com um charge uma unidade que já estava em combate no início do turno. Procura uma quase morta.',
  'Command from the Front': 'Todos os teus HEROES perto de inimigos e nenhum morto. Com poucos heróis é mais fácil.',
  'Hero of Legend': 'Um HERO num objetivo que conquistes neste turno, fora do teu território.',
  'Smoulder': 'Três objetivos ou terrenos incendiados, dois deles fora do teu território. Começa na ronda 1.',
  'Ignite': 'Controla todos os Places of Power e ativa um. Leva um HERO até lá.',
  'Incinerate': 'Tudo o que está fora do teu território tem de estar incendiado. Planeia desde o primeiro turno.',
};
export const dicaDe = n => DICAS[Object.keys(DICAS).find(k => k.toLowerCase().replace(/’/g, "'") === n.toLowerCase().replace(/’/g, "'"))];

// ---------- ecrã ----------
const pct = X.pct, num = X.num, sec = (t, c) => `<section><h2>${t}</h2>${c}</section>`;
const card = (t, l, x = {}) => `<div class="cruz jog${x.forte ? ' forte' : ''}"><b>${t}</b>${l.filter(Boolean).map(y => `<p>${y}</p>`).join('')}${x.entra ? `<button class="usar" data-a="jg-entrou" data-c="${esc(x.feito)}" data-e="${esc(x.entra)}">${ic('espadas')}Entrou em combate</button> ` : ''}${x.feito ? `<button class="usar" data-a="jg-feito" data-c="${esc(x.feito)}">${x.entra ? 'Não entrou' : `${ic('certo')}Já fiz`}</button>` : ''}</div>`;
const grupo = l => `<div class="grupo">${l.join('')}</div>`;
const efeito = g => `${num(g.esp)} de dano (${pct(g.frac)} do Health que resta)${g.destroi >= .01 ? ` e destrói ${pct(g.destroi)} das vezes` : ''}`;
const nomeSeta = (a, d) => `${esc(a.nome)} → ${esc(d.nome)}`;
const pcs = (j, n, t) => j.pc[0] >= n ? t : null;

function sugestoes(S, j) {
  const f = fase(j), o = [], livres = S.eu.filter(x => !x.feito), gasto = n => pcs(j, n, true);
  if (f === 'heroi') {
    const l = S.eu.filter(x => !x.preso && x.d > 0).map(x => ({ x, v: Math.min(3, x.d) / x.max * x.pts })).sort((a, b) => b.v - a.v)[0];
    if (l && gasto(1)) o.push(card(`Rally em ${esc(l.x.nome)}`, [`Recuperas 3 de Health em média, que aqui valem cerca de ${Math.round(l.v)} pts da unidade. Custa 1 command point.`]));
    if (!j.meu && S.eu.some(x => x.u.ks.has('WIZARD') || x.u.ks.has('PRIEST')) && gasto(1)) o.push(card('Magical Intervention', ['Podes usar um feitiço, uma oração ou banir uma manifestação no turno dele, com −1 no dado.']));
    if (j.meu) o.push(card('Lança primeiro o que ajuda o resto', ['Usa os bónus antes de decidires os alvos. Depois liga-os na calculadora para veres a conta certa.']));
  }
  if (f === 'movimento' && j.meu) {
    for (const x of avancos(S).slice(0, 5)) o.push(card(`${esc(x.a.nome)}: aproxima-te de ${esc(x.d.nome)}`, [`Com o movimento normal ficas a cerca de ${num(x.x)}" e fazes charge com ${x.n}+ (${pct(x.p)}).`, `Se entrares, destróis ${Math.round(x.g.pts)} pts dele e perdes ${Math.round(x.perde)} pts na resposta. Não corras, porque quem corre não faz charge nem dispara.`], { feito: x.a.c }));
    for (const a of livres.filter(a => a.preso)) { const pior = S.ele.map(d => golpe(d, a, 'combate', S.dist(d, a))).filter(Boolean), perde = Math.min(1, pior.reduce((s, g) => s + g.frac, 0)), faz = Math.max(0, ...S.ele.map(d => golpe(a, d, 'combate', S.dist(a, d))?.pts || 0));
      if (perde > .6 && faz < a.vale * perde * .5) o.push(card(`Pondera retirar ${esc(a.nome)}`, [`Se ficar, perde em média ${pct(perde)} do Health e só destrói ${Math.round(faz)} pts. Retirar custa D3 de dano mortal, e já não dispara nem faz charge.`], { feito: a.c })); }
  }
  if (f === 'movimento' && !j.meu) {
    // ele ainda se vai mexer antes de fazer charge
    const l = ameacas({ ...S, dist: (a, b) => { const d = S.dist(a, b); return d ? Math.max(3.5, d - P.mover((a.lado === 'ele' ? a : b).u.s[0])) : d; } }, 'investida')[0]; if (l && gasto(1) && !l.d.preso) o.push(card(`Guarda o Redeploy para ${esc(l.d.nome)}`, [`É quem mais arrisca: ${esc(l.a.nome)} pode andar, fazer-lhe charge com ${precisa(Math.max(3.5, S.dist(l.a, l.d) - P.mover(l.a.u.s[0])))}+ e destruir ${Math.round(l.g.pts)} pts teus. Um D6" atrás pode chegar.`]));
  }
  if (f === 'tiro' && j.meu) {
    const r = repartir(livres, S.ele, 'tiro', S.dist); for (const x of r) o.push(card(nomeSeta(x.a, x.d), [`Em média ${efeito(x.g)}.`], { feito: x.a.c, forte: x.g.destroi >= .5 }));
    comandoAtaque(r, j, S, 'tiro', o);
  }
  if (f === 'investida' && j.meu) {
    const r = charges(S); for (const x of r) o.push(x.v > 0 ? card(nomeSeta(x.a, x.d), [`Precisas de ${x.n}+ em 2D6 (${pct(x.p)}${gasto(1) ? `, ou ${pct(1 - (1 - x.p) ** 2)} com Forward to Victory` : ''}).`, `Se entrares, em média ${efeito(x.g)}. Destróis ${Math.round(x.g.pts)} pts e perdes ${Math.round(x.perde)} pts na resposta.`], { feito: x.a.c, entra: x.d.c, forte: x.p >= .5 && x.g.destroi >= .5 }) : card(`${esc(x.a.nome)}: não compensa`, [`O melhor alvo é ${esc(x.d.nome)}, mas destróis ${Math.round(x.g.pts)} pts e perdes ${Math.round(x.perde)} pts. Só vale a pena por um objetivo ou uma battle tactic.`], { feito: x.a.c, entra: x.d.c }));
  }
  if (f === 'combate') {
    const r = ordemCombate(S); r.forEach((x, i) => o.push(card(`${i + 1}. ${nomeSeta(x.a, x.d)}`, [`Em média ${efeito(x.g)}.`, x.poupa >= 10 ? `Poupa-te cerca de ${Math.round(x.poupa)} pts na resposta.` : ''], { feito: x.a.c, forte: !i })));
    if (r.length > 1) o.push('<p class="mut nt">Lutam à vez com as dele, por isso começa por cima. Quem tem STRIKE-FIRST ou STRIKE-LAST muda a ordem.</p>');
    comandoAtaque(r, j, S, 'combate', o);
  }
  if (f === 'fim') { const l = S.eu.filter(x => x.carga && x.preso); if (l.length && gasto(1)) o.push(card('Power Through', [`${l.map(x => esc(x.nome)).join(', ')}: ${l.length > 1 ? 'podem' : 'pode'} fazer D3 de dano mortal a um inimigo com menos Health por miniatura e seguir até outro objetivo.`])); }
  return o;
}
function comandoAtaque(r, j, S, f, o) {
  const m = j.pc[0] > 0 && melhorComando(r, x => golpe(x.a, x.d, f, S.dist(x.a, x.d), { aoa: 1 })); if (!m || m.d < 5) return;
  o.push(card(`All-out Attack: melhor em ${esc(m.x.a.nome)}`, [`Contra ${esc(m.x.d.nome)}, o dano médio passa de ${num(m.x.g.esp)} para ${num(m.g.esp)}${m.g.destroi >= .05 ? ` e a hipótese de destruir de ${pct(m.x.g.destroi)} para ${pct(m.g.destroi)}` : ''}. Ficas com −1 nos saves até ao fim do turno.`]));
}
function perigos(S, j) {
  const f = fase(j); if (f !== 'combate' && (j.meu || !['tiro', 'investida'].includes(f))) return [];
  const l = ameacas(S, f), o = l.slice(0, 5).map(x => card(nomeSeta(x.a, x.d), [f === 'investida' ? `Entra ${pct(x.p)} das vezes. Se entrar, em média ${efeito(x.g)}.` : `Em média ${efeito(x.g)}.`]));
  if (f !== 'investida') { const m = j.pc[0] > 0 && l.map(x => { const g = golpe(x.a, x.d, f, S.dist(x.a, x.d), { aod: 1 }); return { x, g, d: x.g.pts - g.pts }; }).sort((a, b) => b.d - a.d)[0];
    if (m && m.d >= 5) o.push(card(`All-out Defence: melhor em ${esc(m.x.d.nome)}`, [`Quando ${esc(m.x.a.nome)} atacar, poupas cerca de ${Math.round(m.d)} pts${m.x.g.destroi >= .05 ? ` e a hipótese de a perderes passa de ${pct(m.x.g.destroi)} para ${pct(m.g.destroi)}` : ''}.`])); }
  if (f === 'tiro' && j.pc[0] > 0) { const c = S.eu.filter(a => !a.preso).map(a => { const p = S.ele.filter(d => S.dist(a, d)).sort((x, y) => S.dist(a, x) - S.dist(a, y))[0], g = p && golpe(a, p, 'tiro', S.dist(a, p), { acerto: -1 }); return g && { a, p, g }; }).filter(Boolean).sort((x, y) => y.g.pts - x.g.pts)[0]; if (c && c.g.pts >= 5) o.push(card(`Covering Fire: ${nomeSeta(c.a, c.p)}`, [`Em média ${efeito(c.g)}. Só podes disparar no inimigo mais próximo, e com −1 para acertar.`])); }
  if (f === 'investida' && j.pc[0] > 1) { const c = charges({ ...S, eu: S.eu.map(x => ({ ...x, feito: false })) })[0]; if (c && c.v > 5) o.push(card(`Counter-charge: ${nomeSeta(c.a, c.d)}`, [`Custa 2 command points. Precisas de ${c.n}+ (${pct(c.p)}); se entrares, destróis ${Math.round(c.g.pts)} pts e perdes ${Math.round(c.perde)} pts.`])); }
  return o;
}

const EST = { eu: 'Meu', ele: 'Dele', x: 'Fora de jogo' };
function objetivos(j) {
  const p = P.PLANOS[j.plano]; if (!p) return sec('Objetivos', `<div class="grupo"><button class="linha por" data-a="escolher-plano"><span><small>Battleplan deste jogo</small><b>Escolher</b></span>${ic('seta')}</button></div><p class="mut nt">Com o battleplan escolhido, a app diz quantos pontos tens e que objetivo vale mais.</p>`);
  const q = pontos(j.plano, j.obj, j.ronda), t = trocasObj(j.plano, j.obj, j.ronda), nm = i => `<b>${esc(P.nomeObj(p, i))}</b>`;
  const fr = [...t.ganhar.slice(0, 2).map(x => `Controlar ${nm(x.i)} dá-te mais ${x.v} pontos.`), t.dupla ? `Um objetivo só não chega. ${nm(t.dupla.i[0])} e ${nm(t.dupla.i[1])} dão-te mais ${t.dupla.v} pontos.` : '', ...t.perder.slice(0, 1).map(x => `O que mais te custa perder é ${nm(x.i)}: ${x.v} pontos.`)].filter(Boolean);
  return sec(`Objetivos <small>${q.v} pontos de vitória no teu turno</small>`, `<div class="objs">${p.obj.map((_, i) => `<button data-a="jg-obj" data-i="${i}" class="${j.obj?.[i] || ''}" aria-label="${esc(P.nomeObj(p, i))}: ${EST[j.obj?.[i]] || 'De ninguém'}. Toca para mudar"><b>${esc(P.nomeObj(p, i))}</b><span>${EST[j.obj?.[i]] || 'De ninguém'}</span></button>`).join('')}</div>
    <div class="grupo cruz lista-pt">${q.r.map(x => `<p class="${x.ok ? 'bom' : 'mut'}"><span>${x.ok ? ic('certo') : ''}</span>${esc(x.t)}<b>${x.ok === null ? `${x.v}?` : x.v}</b></p>`).join('')}</div>${fr.length ? `<div class="grupo cruz">${fr.map(x => `<p>${x}</p>`).join('')}</div>` : ''}${fase(j) === 'fim' && j.meu ? `<button class="mais solta" data-a="jg-pontos" data-n="${q.v}">${ic('certo')}Pôr ${q.v} pontos na ronda ${j.ronda}</button>` : ''}<p class="mut nt">Toca num objetivo para mudares de quem é.${q.r.some(x => x.ok === null) ? ' O que tem ponto de interrogação tens de ser tu a confirmar.' : ''}${j.plano === 'Avalanche of Ash' ? ' Quando sobrar 1 objetivo ou nenhum, os terrenos também dão pontos, que não estão nesta conta.' : ''}</p>`);
}
const rotDist = d => DIST.find(x => x[0] === d)?.[1];
function posicoes(S) {
  return sec('Distâncias', `<div class="grupo">${S.eu.map(x => { const c = S.ele.filter(y => S.dist(x, y) === 0), p = S.ele.filter(y => S.dist(x, y)).sort((a, b) => S.dist(x, a) - S.dist(x, b));
    return `<button class="linha" data-a="jg-dist" data-c="${esc(x.c)}" data-k="d${esc(x.c)}"><span><b>${esc(x.nome)}</b><small>${[c.length ? `Em combate com ${c.map(y => esc(y.nome)).join(', ')}` : '', p.length ? p.map(y => `${esc(y.nome)} a ${rotDist(S.dist(x, y))}`).join(', ') : ''].filter(Boolean).join('. ') || 'Ninguém por perto'}</small></span>${ic('seta')}</button>`; }).join('') || '<p class="linha mut">Já não tens unidades em jogo.</p>'}</div>`);
}
export function inimigos(S) {
  return `<section><h2>Adversário</h2><div class="grupo">${S.todos.ele.map(x => `<div class="vida${x.viva ? '' : ' morta'}"><div class="t"><button data-a="ver-unidade" data-u="${x.u.id}">${esc(x.nome)}</button></div><div class="m"><i style="width:${x.rest / x.max * 100}%"></i></div><div class="passo"><span>${!x.viva ? 'Destruída' : x.tot > 1 ? `${x.n} de ${x.tot} miniaturas${x.dano ? `, ${x.dano} de dano` : ''}` : `${x.rest} de ${x.max} de Health`}</span><button data-a="jg-dano" data-c="${esc(x.c)}" data-n="-1" aria-label="Curar 1 em ${esc(x.nome)}"${x.d ? '' : ' disabled'}>−</button><b aria-label="Dano">${x.d}</b><button data-a="jg-dano" data-c="${esc(x.c)}" data-n="1" aria-label="1 de dano em ${esc(x.nome)}"${x.viva ? '' : ' disabled'}>+</button></div></div>`).join('')}</div></section>`;
}
function taticas(L, j, ix) {
  if (!j.meu || !L.cartas.length) return '';
  const l = L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), i = j.tact[c] || 0; return i > 2 ? null : card(`${esc(k[1][i][1])} <small class="mut">${esc(c)}</small>`, [esc(dicaDe(k[1][i][1]) || ''), T.carta(c, i) ? `<span class="mut">${esc(T.carta(c, i))}</span>` : '']); }).filter(Boolean);
  return l.length ? sec('Battle tactics a seguir', grupo(l)) : '';
}

export function vista(ix, L, j, adv) {
  if (!adv?.us.length) return `<main class="col campo">${objetivos(j)}<section><h2>Sugestões</h2><div class="grupo"><button class="linha por" data-a="matchup"><span><small>Adversário</small><b>Escolher lista do adversário</b></span>${ic('seta')}</button></div><p class="mut nt">Sem a lista dele não consigo sugerir alvos. Escolhe-a no Match-up e volta aqui.</p></section>${taticas(L, j, ix)}</main>`;
  const S = mesa(ix, L, j, adv), f = fase(j), s = sugestoes(S, j), p = perigos(S, j), sabe = S.eu.some(x => S.ele.some(y => S.dist(x, y) !== null)), feitos = S.eu.filter(x => x.feito);
  const pede = ['movimento', 'tiro', 'investida', 'combate'].includes(f);
  const vazio = !pede ? '' : !sabe ? 'Diz primeiro quem está perto de quem, em Distâncias.' : f === 'combate' ? 'Nenhuma unidade tua em combate por lutar.' : j.meu ? 'Nada que compense nesta fase, com estas distâncias.' : 'Com estas distâncias ele não te ameaça nesta fase.';
  return `<main class="col campo"><section><h2>${B.FASES[j.fase][1]}, ${j.fase > 1 ? (j.meu ? 'meu turno' : 'turno dele') : 'preparação da ronda'}</h2>${s.length ? grupo(s.filter(x => x.startsWith('<div'))) + s.filter(x => !x.startsWith('<div')).join('') : vazio ? `<p class="mut">${vazio}</p>` : p.length ? '' : '<p class="mut">Nesta fase não tenho sugestões de ataque. Vê os objetivos e as battle tactics.</p>'}
    ${feitos.length ? `<button class="mais" data-a="jg-refazer">Voltar a mostrar ${feitos.length === 1 ? esc(feitos[0].nome) : `${feitos.length} unidades já usadas`}</button>` : ''}</section>
    ${p.length ? sec('O que ele te pode fazer', grupo(p)) : ''}${posicoes(S)}${objetivos(j)}${taticas(L, j, ix)}${inimigos(S)}
    <p class="mut nt">Os pts são o custo das unidades, não pontos de vitória. As contas usam os perfis, o dano marcado e as distâncias que disseste. ${[L.f, adv.f].every(f => f && E.tem(ix, f)) ? 'Contam as habilidades sempre ativas; as que dependem de uma escolha ligam-se tocando na unidade, em Distâncias.' : 'As habilidades das unidades só contam nas fações já tratadas.'} Não contam terreno nem linha de visão.</p></main>`;
}
/** Folha para dizer as distâncias de uma unidade minha. */
/** As outras do mesmo grupo: só uma Pledge de cada vez. */
export function mesmas(ix, L, c, id) {
  const x = B.emJogo(ix, L).find(y => `${y.c}|${y.u.id}` === c), p = x ? ['a', 'd'].flatMap(l => E.possiveis(ix, x.u, l, { ctx: B.contexto(ix, L), m: x.ms })) : [], g = p.find(y => y.id === id)?.g;
  return g ? p.filter(y => y.g === g && y.id !== id).map(y => y.id) : [];
}
/** Habilidades desta unidade que dependem de uma escolha: o jogador liga-as quando as usa. */
function habsDe(ix, x) {
  const v = new Map(); for (const l of ['a', 'd']) for (const y of E.possiveis(ix, x.u, l, x.o)) if (!y.pad) v.set(y.id, v.has(y.id) ? { ...v.get(y.id), r: [...new Set([v.get(y.id).r, E.resumo(y)])].join('; ') } : { ...y, r: E.resumo(y) });
  return v.size ? `<details><summary><span>Habilidades a usar <small class="mut">${[...v.values()].filter(y => y.on).length || v.size}${[...v.values()].some(y => y.on) ? ' ligadas' : ''}</small></span>${ic('seta')}</summary><div><div class="grupo">${[...v.values()].map(y => `<label class="troca"><span><b>${esc(y.n)}</b><small>${esc(y.r)}</small>${y.nota ? `<small class="onde">${esc(y.nota)}</small>` : ''}</span><input type="checkbox" data-jgef="${esc(x.c)}" data-i="${y.id}" data-k="ef${y.id}"${y.on ? ' checked' : ''}></label>`).join('')}</div><p class="mut nt">Ficam ligadas até as desligares.</p></div></details>` : '';
}
export function folhaDist(ix, L, j, adv, c) {
  const S = mesa(ix, L, j, adv), x = S.eu.find(y => y.c === c); if (!x) return null;
  return { t: x.nome, c: `<div class="grupo"><label class="troca"><span><b>Fez charge neste turno</b></span><input type="checkbox" data-jgcarga="${esc(c)}" data-k="cg"${x.carga ? ' checked' : ''}></label></div>${habsDe(ix, x)}<p class="mut">Distância a cada inimigo, arredondada para cima. Deixa em branco quem está longe.</p>${S.ele.map(y => `<div class="grupo"><div class="troca alta"><span><b>${esc(y.nome)}</b></span><div class="acoes">${DIST.map(([d, n]) => `<button class="tira" data-a="jg-por" data-c="${esc(c)}" data-e="${esc(y.c)}" data-d="${d}" data-k="${esc(y.c)}.${d}" aria-pressed="${S.dist(x, y) === d}">${n}</button>`).join('')}</div>${S.dist(x, y) === 0 ? `<label class="troca" style="padding:0"><span><small>${esc(y.nome)} fez charge neste turno</small></span><input type="checkbox" data-jgcarga="${esc(y.c)}" data-k="ce${esc(y.c)}"${y.carga ? ' checked' : ''}></label>` : ''}</div></div>`).join('')}<button class="b f" data-a="fechar">Pronto</button>` };
}
/** Muda o que o jogador marca. Tudo fica dentro da batalha. */
export const acoes = {
  obj(j, i) { const o = [undefined, 'eu', 'ele', 'x'], k = o[(o.indexOf(j.obj?.[i]) + 1) % 4]; j.obj = { ...j.obj }; if (k) j.obj[i] = k; else delete j.obj[i]; },
  dist(j, c, e, d) { j.dist = { ...j.dist, [c]: { ...j.dist?.[c] } }; if (j.dist[c][e] === d) delete j.dist[c][e]; else j.dist[c][e] = d; },
  hab(j, c, i, v, tira = []) { const e = { ...j.ef?.[c] }; for (const t of tira) delete e[t]; if (v) e[i] = 1; else delete e[i]; j.ef = { ...j.ef, [c]: e }; },
  feito(j, c) { const k = `${carimbo(j)}.${fase(j)}`; j.feito = { [k]: [...(j.feito?.[k] || []), c] }; },
  entrou(j, c, e) { j.dist = { ...j.dist, [c]: { ...j.dist?.[c], [e]: 0 } }; acoes.carga(j, c, true); },
  refazer(j) { j.feito = {}; }, carga(j, c, v) { j.carga = { ...j.carga }; if (v) j.carga[c] = carimbo(j); else delete j.carga[c]; },
  dano(j, c, n) { j.inim = { ...j.inim, [c]: Math.max(0, (j.inim?.[c] || 0) + n) }; },
};
