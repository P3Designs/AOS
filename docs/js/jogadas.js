// Sugestões de jogadas no modo de batalha. O jogador diz as distâncias; a app faz as contas.
import * as X from './dano.js';
import * as B from './batalha.js';
import * as M from './matchup.js';
import * as P from './planos.js';
import * as E from './efeitos.js';
import * as T from './textos.js';
import { esc, ic, ligarHab, ligaUnidade, oficial } from './ui.js';

export const DIST = [[0, 'In combat'], [6, '6"'], [9, '9"'], [12, '12"'], [18, '18"'], [24, '24"']];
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
  const S = { ix, eu: eu.filter(x => x.viva), ele: ele.filter(x => x.viva), todos: { eu, ele }, dist };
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
/** Linha i da pontuação, como está no battleplan. */
export const linhaPontos = (nome, i) => (T.plano(nome) || '').split('\n').filter(x => x.startsWith('• Score') || /^• .*score \d victory/.test(x))[i]?.slice(2).replace(/ {2,}/g, ' ');
export function pontos(nome, obj, ronda) {
  const p = P.PLANOS[nome], l = p.obj.map((o, i) => ({ t: o[0], s: obj?.[i] })).filter(o => o.s !== 'x'), eu = l.filter(o => o.s === 'eu'), ele = l.filter(o => o.s === 'ele').length, n = eu.length;
  const tem = t => eu.filter(o => o.t === t).length, par = t => tem(t) === 2, r = [], add = (i, v, ok) => r.push({ i, v, ok }), um = () => add(0, 3, n >= 1), dois = () => add(1, 3, n >= 2), mais = (i = 2) => add(i, 4, n > ele); // i: linha da pontuação no texto oficial
  if (nome === 'Bloodstained Coasts') { um(); dois(); if (ronda === 1) mais(); else add(3, 4, n ? null : false); }
  else if (nome === 'Caverns of Slaughter') { um(); dois(); add(2, 4, par('GL') || par('SS')); }
  else if (nome === "What's Yours Is Ours") { um(); add(1, 3, par(ronda % 2 ? 'GL' : 'SS')); mais(); }
  else if (nome === 'Warped Ruins') { um(); add(1, 3, par('GL') || par('SS')); mais(); }
  else if (nome === 'Curse of the Gnaw') { add(0, 3, tem('GL') > 0); add(1, 3, tem('SS') > 0); mais(); }
  else if (nome === 'Seize the Embers') { um(); if (ronda === 1) dois(); else add(2, 3, tem('GL') ? null : false); mais(3); }
  else if (nome === 'Power of the Realms') { add(0, 3, tem('SS') > 0); add(1, 3, n - tem('SS') >= 2); mais(); }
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

// ---------- ecrã ----------
const pct = X.pct, num = X.num, sec = (t, c) => `<section><h2>${t}</h2>${c}</section>`;
const card = (t, l, x = {}) => `<div class="cruz jog${x.forte ? ' forte' : ''}"><b>${t}</b>${l.filter(Boolean).map(y => y.startsWith('<div') ? y : `<p>${y}</p>`).join('')}${x.entra ? `<button class="usar" data-a="jg-entrou" data-c="${esc(x.feito)}" data-e="${esc(x.entra)}">${ic('espadas')}In combat now</button> ` : ''}${x.feito ? `<button class="usar" data-a="jg-feito" data-c="${esc(x.feito)}">${x.entra ? 'Failed the charge' : `${ic('certo')}Done`}</button>` : ''}</div>`;
const grupo = l => `<div class="grupo">${l.join('')}</div>`;
const efeito = g => `${num(g.esp)} damage (${pct(g.frac)} of the remaining Health)${g.destroi >= .01 ? ` and destroys it ${pct(g.destroi)} of the time` : ''}`;
const nomeSeta = (a, d) => `${esc(a.nome)} → ${esc(d.nome)}`;
const pcs = (j, n, t) => j.pc[0] >= n ? t : null;

function sugestoes(S, j) {
  const f = fase(j), o = [], livres = S.eu.filter(x => !x.feito), gasto = n => pcs(j, n, true);
  if (f === 'heroi') {
    const l = S.eu.filter(x => !x.preso && x.d > 0).map(x => ({ x, v: Math.min(3, x.d) / x.max * x.pts })).sort((a, b) => b.v - a.v)[0];
    if (l && gasto(1)) o.push(card(`Rally: ${esc(l.x.nome)}`, [`Worth about ${Math.round(l.v)} pts of the unit on average.`, oficial(S.ix, 'Rally')]));
    if (!j.meu && S.eu.some(x => x.u.ks.has('WIZARD') || x.u.ks.has('PRIEST')) && gasto(1)) o.push(card('Magical Intervention', [oficial(S.ix, 'Magical Intervention')]));
    if (j.meu) o.push(card('Use your buffs first', ['Turn them on under Distances before choosing targets, so the numbers include them.']));
  }
  if (f === 'movimento' && j.meu) {
    for (const x of avancos(S).slice(0, 5)) o.push(card(`${esc(x.a.nome)}: move towards ${esc(x.d.nome)}`, [`With a normal move you end about ${num(x.x)}" away and charge on ${x.n}+ (${pct(x.p)}).`, `If you make it, you destroy ${Math.round(x.g.pts)} pts and lose ${Math.round(x.perde)} pts in return.`], { feito: x.a.c }));
    for (const a of livres.filter(a => a.preso)) { const pior = S.ele.map(d => golpe(d, a, 'combate', S.dist(d, a))).filter(Boolean), perde = Math.min(1, pior.reduce((s, g) => s + g.frac, 0)), faz = Math.max(0, ...S.ele.map(d => golpe(a, d, 'combate', S.dist(a, d))?.pts || 0));
      if (perde > .6 && faz < a.vale * perde * .5) o.push(card(`Consider Retreat: ${esc(a.nome)}`, [`If it stays, it loses ${pct(perde)} of its Health on average and destroys only ${Math.round(faz)} pts.`], { feito: a.c })); }
  }
  if (f === 'movimento' && !j.meu) {
    // ele ainda se vai mexer antes de fazer charge
    const l = ameacas({ ...S, dist: (a, b) => { const d = S.dist(a, b); return d ? Math.max(3.5, d - P.mover((a.lado === 'ele' ? a : b).u.s[0])) : d; } }, 'investida')[0]; if (l && gasto(1) && !l.d.preso) o.push(card(`Save Redeploy for ${esc(l.d.nome)}`, [`Most at risk: ${esc(l.a.nome)} can move, charge it on ${precisa(Math.max(3.5, S.dist(l.a, l.d) - P.mover(l.a.u.s[0])))}+ and destroy ${Math.round(l.g.pts)} pts.`]));
  }
  if (f === 'tiro' && j.meu) {
    const r = repartir(livres, S.ele, 'tiro', S.dist); for (const x of r) o.push(card(nomeSeta(x.a, x.d), [`On average ${efeito(x.g)}.`], { feito: x.a.c, forte: x.g.destroi >= .5 }));
    comandoAtaque(r, j, S, 'tiro', o);
  }
  if (f === 'investida' && j.meu) {
    const r = charges(S); for (const x of r) o.push(x.v > 0 ? card(nomeSeta(x.a, x.d), [`Needs ${x.n}+ on 2D6 (${pct(x.p)}${gasto(1) ? `, or ${pct(1 - (1 - x.p) ** 2)} with Forward to Victory` : ''}).`, `If you make it, on average ${efeito(x.g)}. You destroy ${Math.round(x.g.pts)} pts and lose ${Math.round(x.perde)} pts in return.`], { feito: x.a.c, entra: x.d.c, forte: x.p >= .5 && x.g.destroi >= .5 }) : card(`${esc(x.a.nome)}: not worth it`, [`The best target is ${esc(x.d.nome)}, but you destroy ${Math.round(x.g.pts)} pts and lose ${Math.round(x.perde)} pts. Only worth it for an objective or a battle tactic.`], { feito: x.a.c, entra: x.d.c }));
  }
  if (f === 'combate') {
    const r = ordemCombate(S); r.forEach((x, i) => o.push(card(`${i + 1}. ${nomeSeta(x.a, x.d)}`, [`On average ${efeito(x.g)}.`, x.poupa >= 10 ? `Saves you about ${Math.round(x.poupa)} pts in return.` : ''], { feito: x.a.c, forte: !i })));
    if (r.length > 1) o.push('<p class="mut nt">Fight in this order, from the top. STRIKE-FIRST and STRIKE-LAST are not included.</p>');
    comandoAtaque(r, j, S, 'combate', o);
  }
  if (f === 'fim') { const l = S.eu.filter(x => x.carga && x.preso); if (l.length && gasto(1)) o.push(card('Power Through', [`${l.map(x => esc(x.nome)).join(', ')}`, oficial(S.ix, 'Power Through')])); }
  return o;
}
function comandoAtaque(r, j, S, f, o) {
  const m = j.pc[0] > 0 && melhorComando(r, x => golpe(x.a, x.d, f, S.dist(x.a, x.d), { aoa: 1 })); if (!m || m.d < 5) return;
  o.push(card(`All-out Attack: best on ${esc(m.x.a.nome)}`, [`Against ${esc(m.x.d.nome)}, average damage goes from ${num(m.x.g.esp)} to ${num(m.g.esp)}${m.g.destroi >= .05 ? ` and the chance to destroy it from ${pct(m.x.g.destroi)} to ${pct(m.g.destroi)}` : ''}.`]));
}
function perigos(S, j) {
  const f = fase(j); if (f !== 'combate' && (j.meu || !['tiro', 'investida'].includes(f))) return [];
  const l = ameacas(S, f), o = l.slice(0, 5).map(x => card(nomeSeta(x.a, x.d), [f === 'investida' ? `Makes the charge ${pct(x.p)} of the time. If so, on average ${efeito(x.g)}.` : `On average ${efeito(x.g)}.`]));
  if (f !== 'investida') { const m = j.pc[0] > 0 && l.map(x => { const g = golpe(x.a, x.d, f, S.dist(x.a, x.d), { aod: 1 }); return { x, g, d: x.g.pts - g.pts }; }).sort((a, b) => b.d - a.d)[0];
    if (m && m.d >= 5) o.push(card(`All-out Defence: best on ${esc(m.x.d.nome)}`, [`When ${esc(m.x.a.nome)} attacks, you save about ${Math.round(m.d)} pts${m.x.g.destroi >= .05 ? ` and the chance of losing it goes from ${pct(m.x.g.destroi)} to ${pct(m.g.destroi)}` : ''}.`])); }
  if (f === 'tiro' && j.pc[0] > 0) { const c = S.eu.filter(a => !a.preso).map(a => { const p = S.ele.filter(d => S.dist(a, d)).sort((x, y) => S.dist(a, x) - S.dist(a, y))[0], g = p && golpe(a, p, 'tiro', S.dist(a, p), { acerto: -1 }); return g && { a, p, g }; }).filter(Boolean).sort((x, y) => y.g.pts - x.g.pts)[0]; if (c && c.g.pts >= 5) o.push(card(`Covering Fire: ${nomeSeta(c.a, c.p)}`, [`On average ${efeito(c.g)}.`, oficial(S.ix, 'Covering Fire')])); }
  if (f === 'investida' && j.pc[0] > 1) { const c = charges({ ...S, eu: S.eu.map(x => ({ ...x, feito: false })) })[0]; if (c && c.v > 5) o.push(card(`Counter-charge: ${nomeSeta(c.a, c.d)}`, [`Needs ${c.n}+ (${pct(c.p)}). If you make it, you destroy ${Math.round(c.g.pts)} pts and lose ${Math.round(c.perde)} pts.`])); }
  return o;
}

const EST = { eu: 'Mine', ele: 'Theirs', x: 'Out of play' };
function objetivos(j) {
  const p = P.PLANOS[j.plano]; if (!p) return sec('Objectives', `<div class="grupo"><button class="linha por" data-a="escolher-plano"><span><small>Battleplan for this game</small><b>Choose</b></span>${ic('seta')}</button></div><p class="mut nt">With a battleplan selected, the app shows how many points you have and which objective is worth most.</p>`);
  const q = pontos(j.plano, j.obj, j.ronda), t = trocasObj(j.plano, j.obj, j.ronda), nm = i => `<b>${esc(P.nomeObj(p, i))}</b>`;
  const fr = [...t.ganhar.slice(0, 2).map(x => `Controlling ${nm(x.i)} gives you ${x.v} more points.`), t.dupla ? `One objective is not enough. ${nm(t.dupla.i[0])} and ${nm(t.dupla.i[1])} give you ${t.dupla.v} more points.` : '', ...t.perder.slice(0, 1).map(x => `The most costly to lose is ${nm(x.i)}: ${x.v} points.`)].filter(Boolean);
  return sec(`Objectives <small>${q.v} victory points in your turn</small>`, `<div class="objs">${p.obj.map((_, i) => `<button data-a="jg-obj" data-i="${i}" class="${j.obj?.[i] || ''}" aria-label="${esc(P.nomeObj(p, i))}: ${EST[j.obj?.[i]] || 'Nobody’s'}. Tap to change"><b>${esc(P.nomeObj(p, i))}</b><span>${EST[j.obj?.[i]] || 'Nobody’s'}</span></button>`).join('')}</div>
    <div class="grupo cruz lista-pt">${q.r.map(x => `<p class="${x.ok ? 'bom' : 'mut'}"><span>${x.ok ? ic('certo') : ''}</span>${esc(linhaPontos(j.plano, x.i) || `Score ${x.v} victory points`)}<b>${x.ok === null ? `${x.v}?` : x.v}</b></p>`).join('')}</div>${fr.length ? `<div class="grupo cruz">${fr.map(x => `<p>${x}</p>`).join('')}</div>` : ''}${fase(j) === 'fim' && j.meu ? `<button class="mais solta" data-a="jg-pontos" data-n="${q.v}">${ic('certo')}Add ${q.v} points to round ${j.ronda}</button>` : ''}<p class="mut nt">Tap an objective to change who controls it.${q.r.some(x => x.ok === null) ? ' Confirm anything with a question mark yourself.' : ''}${j.plano === 'Avalanche of Ash' ? ' Points from terrain features are not included here.' : ''}</p>`);
}
const rotDist = d => DIST.find(x => x[0] === d)?.[1];
function posicoes(S) {
  return sec('Distances', `<div class="grupo">${S.eu.map(x => { const c = S.ele.filter(y => S.dist(x, y) === 0), p = S.ele.filter(y => S.dist(x, y)).sort((a, b) => S.dist(x, a) - S.dist(x, b));
    return `<button class="linha" data-a="jg-dist" data-c="${esc(x.c)}" data-k="d${esc(x.c)}"><span><b>${esc(x.nome)}</b><small>${[c.length ? `In combat with ${c.map(y => esc(y.nome)).join(', ')}` : '', p.length ? p.map(y => `${esc(y.nome)} at ${rotDist(S.dist(x, y))}`).join(', ') : ''].filter(Boolean).join('. ') || 'Nobody nearby'}</small></span>${ic('seta')}</button>`; }).join('') || '<p class="linha mut">You have no units left in play.</p>'}</div>`);
}
export function inimigos(S) {
  return `<section><h2>Opponent</h2><div class="grupo">${S.todos.ele.map(x => `<div class="vida${x.viva ? '' : ' morta'}"><div class="t"><button data-a="ver-unidade" data-u="${x.u.id}">${esc(x.nome)}</button></div><div class="m"><i style="width:${x.rest / x.max * 100}%"></i></div><div class="passo"><span>${!x.viva ? 'Destroyed' : x.tot > 1 ? `${x.n} of ${x.tot} models${x.dano ? `, ${x.dano} damage points` : ''}` : `${x.rest} of ${x.max} Health`}</span><button data-a="jg-dano" data-c="${esc(x.c)}" data-n="-1" aria-label="Heal 1 on ${esc(x.nome)}"${x.d ? '' : ' disabled'}>−</button><b aria-label="Damage">${x.d}</b><button data-a="jg-dano" data-c="${esc(x.c)}" data-n="1" aria-label="1 damage point on ${esc(x.nome)}"${x.viva ? '' : ' disabled'}>+</button></div></div>`).join('')}</div></section>`;
}
function taticas(L, j, ix) {
  if (!j.meu || !L.cartas.length) return '';
  const l = L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), i = j.tact[c] || 0; return i > 2 ? null : card(`${esc(k[1][i][1])} <small class="mut">${esc(c)}</small>`, [T.carta(c, i) ? esc(T.carta(c, i)) : 'Rules text not loaded.']); }).filter(Boolean);
  return l.length ? sec('Next battle tactics', grupo(l)) : '';
}

export function vista(ix, L, j, adv) {
  if (!adv?.us.length) return `<main class="col campo">${objetivos(j)}<section><h2>Suggestions</h2><div class="grupo"><button class="linha por" data-a="matchup"><span><small>Opponent</small><b>Choose the opponent's list</b></span>${ic('seta')}</button></div><p class="mut nt">Targets need the opponent's list. Choose it in Match-up and come back here.</p></section>${taticas(L, j, ix)}</main>`;
  const S = mesa(ix, L, j, adv), f = fase(j), s = sugestoes(S, j), p = perigos(S, j), sabe = S.eu.some(x => S.ele.some(y => S.dist(x, y) !== null)), feitos = S.eu.filter(x => x.feito);
  const pede = ['movimento', 'tiro', 'investida', 'combate'].includes(f);
  const vazio = !pede ? '' : !sabe ? 'First set who is close to whom, under Distances.' : f === 'combate' ? 'None of your units in combat still have to fight.' : j.meu ? 'Nothing worthwhile in this phase at these distances.' : 'At these distances the opponent does not threaten you in this phase.';
  return `<main class="col campo"><section><h2>${B.FASES[j.fase][1]}, ${j.fase > 1 ? (j.meu ? 'my turn' : 'opponent’s turn') : 'start of round'}</h2>${s.length ? grupo(s.filter(x => x.startsWith('<div'))) + s.filter(x => !x.startsWith('<div')).join('') : vazio ? `<p class="mut">${vazio}</p>` : p.length ? '' : '<p class="mut">No attack suggestions in this phase. Check the objectives and battle tactics.</p>'}
    ${feitos.length ? `<button class="mais" data-a="jg-refazer">Show again: ${feitos.length === 1 ? esc(feitos[0].nome) : `${feitos.length} units already used`}</button>` : ''}</section>
    ${p.length ? sec('What the opponent can do to you', grupo(p)) : ''}${posicoes(S)}${objetivos(j)}${taticas(L, j, ix)}${inimigos(S)}
    <p class="mut nt">Pts are unit costs, not victory points. The numbers use the warscrolls, the damage recorded and the distances you set. ${[L.f, adv.f].every(f => f && E.tem(ix, f)) ? 'Abilities that are always active are included; turn the others on by tapping the unit under Distances.' : 'Unit abilities need the opponent’s faction to be identified.'} Terrain and visibility are not included.</p></main>`;
}
/** Folha para dizer as distâncias de uma unidade minha. */
/** As outras do mesmo grupo: só uma Pledge de cada vez. */
export function mesmas(ix, L, c, id) {
  const x = B.emJogo(ix, L).find(y => `${y.c}|${y.u.id}` === c), p = x ? ['a', 'd'].flatMap(l => E.possiveis(ix, x.u, l, { ctx: B.contexto(ix, L), m: x.ms })) : [], g = p.find(y => y.id === id)?.g;
  return g ? p.filter(y => y.g === g && y.id !== id).map(y => y.id) : [];
}
/** Habilidades desta unidade que dependem de uma escolha: o jogador liga-as quando as usa. */
function habsDe(ix, x) {
  const v = new Map(); for (const l of ['a', 'd']) for (const y of E.possiveis(ix, x.u, l, x.o)) if (!y.pad) v.set(y.id, v.get(y.id) || { ...y, valor: E.valor(y) });
  const t = [...v.values()], n = t.filter(y => y.on).length;
  return t.length ? `<details><summary><span>Abilities in use <small class="mut">${n} / ${t.length}</small></span>${ic('seta')}</summary><div><div class="grupo">${t.map(y => ligarHab(ix, y, `data-jgef="${esc(x.c)}" data-k="ef${y.id}"`, ligaUnidade(ix, x.u))).join('')}</div><p class="mut nt">They stay on until you turn them off.</p></div></details>` : '';
}
export function folhaDist(ix, L, j, adv, c) {
  const S = mesa(ix, L, j, adv), x = S.eu.find(y => y.c === c); if (!x) return null;
  return { t: x.nome, c: `<div class="grupo"><label class="troca"><span><b>Charged this turn</b></span><input type="checkbox" data-jgcarga="${esc(c)}" data-k="cg"${x.carga ? ' checked' : ''}></label></div>${habsDe(ix, x)}<p class="mut">Distance to each enemy unit, rounded up. Leave far units blank.</p>${S.ele.map(y => `<div class="grupo"><div class="troca alta"><span><b>${esc(y.nome)}</b></span><div class="acoes">${DIST.map(([d, n]) => `<button class="tira" data-a="jg-por" data-c="${esc(c)}" data-e="${esc(y.c)}" data-d="${d}" data-k="${esc(y.c)}.${d}" aria-pressed="${S.dist(x, y) === d}">${n}</button>`).join('')}</div>${S.dist(x, y) === 0 ? `<label class="troca" style="padding:0"><span><small>${esc(y.nome)} charged this turn</small></span><input type="checkbox" data-jgcarga="${esc(y.c)}" data-k="ce${esc(y.c)}"${y.carga ? ' checked' : ''}></label>` : ''}</div></div>`).join('')}<button class="b f" data-a="fechar">Done</button>` };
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
