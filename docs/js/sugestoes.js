// Listas sugeridas: previsão do meta por fação e listas por estilo. Os dados vêm de sugestoes.json, feito por ferramentas/meta.
import * as R from './regras.js';
import { esc, ic, CORES, emb, topo, raizTopo } from './ui.js';

let S = null;
export async function carregar() { if (S) return S; const r = await fetch('sugestoes.json'); if (!r.ok) throw Error(r.status); return S = await r.json(); }
export const tem = () => !!S;
/** Que battle tactics se levam em torneio, no geral e nesta fação. */
export const uso = f => S?.cartas && { geral: S.cartas.geral, fac: S.cartas.fac[f]?.c || null, n: S.cartas.fac[f]?.n || 0 };
export const lista = (f, i) => S?.fac[f]?.[i];
const ESTILO = { monstros: ['Monster mash', 'Few models, big and strong'], herois: ['Hero hammer', 'Almost only heroes on the table'], mista: ['Mixed', 'A bit of everything'], infantaria: ['Massed infantry', 'Many bodies to cover the battlefield'], cavalaria: ['Cavalry', 'Fast, with strong charges'], tiro: ['Shooting and artillery', 'Damage at range'] };
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const dia = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
const vai = m => m.ef >= 1 ? ['Up', 'bom'] : m.ef <= -1 ? ['Down', 'mau'] : ['Same', ''];
const FONTES = `<p>Sources: <a href="https://www.thegeneralshub.com/en/age-of-sigmar-2026-world-championships-lists/" target="_blank" rel="noreferrer">The Generals Hub</a> (lists and results) and <a href="https://woehammer.com/2026/12/16/december-2026-age-of-sigmar-battlescroll-review/" target="_blank" rel="noreferrer">Woehammer</a> (win rates by faction).</p>`;

export function inicio(ix, modos = '') {
  const cab = raizTopo('Suggested lists') + modos;
  if (!S) return `<main class="col editor raizm">${cab}<p class="mut">Opening the lists…</p></main>`;
  const l = ix.D.fac.map(f => ({ f, m: S.meta[f.id], n: S.fac[f.id]?.length || 0 })).filter(x => x.n).sort((a, b) => b.m.v - a.m.v);
  return `<main class="col editor raizm"><div>${cab}<p class="mut">Real tournament lists, adjusted to the points of ${esc(dia(S.pontos))}. The number is each faction's expected win rate.</p></div>
    <div class="fxs">${l.map(({ f, m, n }) => `<button class="fx" style="--f:${CORES[f.id]}" data-a="sg-fac" data-f="${f.id}" data-k="sg${f.id}">${emb(f.id)}<span class="wr">${Math.round(m.v)}%${m.ef >= 1 ? '<i>▲</i>' : m.ef <= -1 ? '<i>▼</i>' : ''}</span><b>${esc(f.n)}</b><small>${n} ${n === 1 ? 'list' : 'lists'}</small></button>`).join('')}</div>
    <details><summary><span>How this is made</span>${ic('seta')}</summary><div><div class="grupo cruz"><p>Chosen from ${S.listas} lists, ${S.mundial} of them from Worlds 2026. Every list here finished its tournament with at least as many wins as losses. Lists that no longer fit the December points were changed as little as possible, and each one says what changed.</p><p>▲ and ▼ compare the expected win rate with September to December. It is an estimate: a gap of 2 or 3 points between two factions is not reliable.</p>${FONTES}</div></div></details></main>`;
}
/** Nome, número de modelos, tamanho (normal ou reinforced), pontos e melhorias. */
const linhaU = (ix, L, e) => { const u = ix.u.get(e.u), n = u.t * (e.r ? 2 : 1), c = m => { const p = R.ptsDe(R.tabela(ix, L, m[0])?.i, m[1]); return `${esc(m[1])}${p ? ` (${p})` : ''}`; };
  return `${esc(u.n)}${n > 1 ? ` ×${n}` : ''} <i class="pt">(${R.custoUnidade(ix, e)})</i>${e.r ? ' <small class="rf">Reinforced</small>' : u.ref ? ' <small class="mut">Normal size</small>' : ''}${e.m ? ` <small class="mut">${e.m.map(c).join(', ')}</small>` : ''}`; };
/** O Regiment of Renown: nome, custo do conjunto (as unidades não têm pontos próprios) e composição. */
const blocoRor = r => `<p class="reg ror"><small>Regiment of Renown</small><b>${esc(r.n)} <i class="pt">(${r.c})</i></b>${r.comp.map(c => `<span>${c[1] > 1 ? `${c[1]}× ` : ''}${esc(c[0])}${c[3] > 1 ? ` ×${c[3]}` : ''}</span>`).join('')}</p>`;
const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
const FACIL = { good: ['Good fit', 'bom'], ok: ['Doable', ''], hard: ['Hard', 'mau'] }, itens = l => l.map(z => `<p><b>${esc(z.t)}.</b> ${esc(z.x)}</p>`).join('');
const jogos = ([w, d, l]) => `${w} ${w === 1 ? 'win' : 'wins'}, ${l} ${l === 1 ? 'loss' : 'losses'}${d ? `, ${d} ${d === 1 ? 'draw' : 'draws'}` : ''}`;

const selos = (x, est = 1) => { const q = x.real; return `<div class="tags"><span class="rec">${ordinal(q.pos)} place, ${q.r[0]}-${q.r[2]}${q.r[1] ? `-${q.r[1]}` : ''}</span>${est ? `<span>${ESTILO[x.e][0]}</span>` : ''}${x.tipo ? `<span>${x.tipo} similar lists</span>` : ''}${x.eq ? '<span>Better for team events</span>' : ''}</div>`; };
/** Cartão curto: o plano numa frase e as unidades principais. */
function cartao(ix, x, i) {
  const us = R.entradas(x.L).map(y => ({ n: ix.u.get(y.e.u)?.n, p: R.custoUnidade(ix, y.e) })).sort((a, b) => b.p - a.p), ror = x.L.ror && ix.ror.get(x.L.ror), nomes = [...new Set(us.map(y => y.n))].slice(0, 4);
  return `<button class="sgc" data-a="sg-ver" data-i="${i}"><b class="tt">${esc(x.an.title)}</b>${selos(x, 0)}<p>${esc(nomes.join(', '))}${ror ? `, with ${esc(ror.n)}` : ''}</p><span class="vm">List and game plan ${ic('seta')}</span></button>`;
}
export function facao(ix, f, extra = '') {
  const F = ix.f.get(f), l = S?.fac[f]; if (!l) return inicio(ix); const m = S.meta[f], v = vai(m), est = Object.keys(ESTILO).map(e => [e, l.map((x, i) => [x, i]).filter(([x]) => x.e === e)]).filter(x => x[1].length).sort((a, b) => a[1][0][1] - b[1][0][1]); for (const [, xs] of est) xs.sort(([a], [b]) => (b.tipo || 0) - (a.tipo || 0)); // primeiro as que mais se repetem
  return `${topo(F.n, 'sg-volta', { f, gr: 1, sub: `About ${Math.round(m.v)}% win rate${m.ef >= 1 ? ', going up' : m.ef <= -1 ? ', going down' : ''}` })}<main class="col editor">
    <p class="mut">${m.dif < 0 ? `Typical lists became ${-m.dif} pts cheaper in December.` : m.dif > 0 ? `Typical lists became ${m.dif} pts more expensive in December.` : f === 'SN' ? 'It has a new battletome, so old results say little.' : 'Typical lists cost the same as in October.'} ${m.n < 12 ? `Only ${m.n} lists found for this faction, so there is less to choose from.` : `Based on ${m.n} lists of this faction.`}</p>
    ${est.map(([e, xs]) => sec(ESTILO[e][0], `<div class="sgs">${xs.map(([x, i]) => cartao(ix, x, i)).join('')}</div>`, ESTILO[e][1])).join('')}${extra}</main>`;
}
/** Unidades e escolhas de uma lista, com os pontos entre parênteses. */
export function corpoLista(ix, L) {
  const F = R.base(ix, L), taxa = R.resumo(ix, L).taxa, cp = (l, n) => { const p = R.ptsDe(l, n); return `${esc(n)}${p ? ` (${p})` : ''}`; }, A = L.aor && ix.f.get(L.f).aor.find(y => y.id === L.aor), ror = L.ror && ix.ror.get(L.ror), o = L.regs.map((_, k) => k).sort((p, q) => (q === L.geral) - (p === L.geral)), lin = (t, v) => v ? `<tr><td class="mut">${t}</td><td>${v}</td></tr>` : '';
  return `${sec('Units', `<div class="grupo unids">${o.map(k => `<p class="reg"><b>${linhaU(ix, L, L.regs[k].h)}</b>${k === L.geral ? ' <small class="mut">general</small>' : ''}${L.regs[k].us.map(e => `<span>${linhaU(ix, L, e)}</span>`).join('')}</p>`).join('')}${L.aux.length ? `<p class="reg"><b>Auxiliary units</b>${taxa ? ` <small class="mut">surcharge (${taxa})</small>` : ''}${L.aux.map(e => `<span>${linhaU(ix, L, e)}</span>`).join('')}</p>` : ''}${ror ? blocoRor(ror) : ''}</div>`, `${R.resumo(ix, L).total} pts, ${L.regs.length + L.aux.length + (ror ? 1 : 0)} drops`)}
      ${sec('Army', `<div class="grupo"><table class="mini esq"><tbody>${lin(A ? 'Army of Renown' : 'Battle formation', A ? esc(A.n) : L.form ? cp(F.form, L.form) : '')}${lin('Lores', [[F.mag, L.mag], [F.ora, L.ora], [R.manifestacoes(ix, L), L.man]].filter(y => y[1]).map(y => cp(...y)).join('<br>'))}${lin('Terrain', L.terr ? cp(F.terr, L.terr) : '')}${lin('Battle tactics', L.cartas.map(esc).join('<br>'))}</tbody></table></div>`)}`;
}
export const ABAS = [['lista', 'List'], ['plano', 'Game plan'], ['contra', 'Match-ups']];
/** Uma lista por inteiro: unidades, plano de jogo e match-ups em três separadores. */
export function detalhe(ix, f, i, aba = 'lista') {
  const x = lista(f, i); if (!x) return facao(ix, f);
  const L = x.L, a = x.an, q = x.real;
  const c = { lista: () => `${corpoLista(ix, L)}
      ${sec('Where it comes from', `<div class="grupo cruz"><p>${jogos(q.r)} at ${esc(q.ev)}, ${ordinal(q.pos)} place. ${x.nova ? 'Played with the current points.' : 'Played before the current points.'}</p><p>${x.muda.length ? `Changed to fit the new points (it was ${x.antes}): ${x.muda.map(([s, t]) => `${s === '+' ? 'added' : 'removed'} ${esc(t)}`).join(', ')}.` : 'Unchanged, and legal with the new points.'}</p>${x.tipo ? `<p>${x.tipo} tournament lists share at least 70% of their points with this one.</p>` : ''}${x.visto[0] > 1 ? `<p>${x.visto[0]} lists of this style found, with a ${x.visto[1]}% win rate.</p>` : ''}${FONTES}</div>`)}`,
    plano: () => secPlano(a),
    contra: () => secContra(a) };
  return `${topo(a.title, 'sg-volta2', { f, gr: 1, sub: esc(ix.f.get(f).n) })}<main class="col editor">${selos(x)}<p>${esc(a.win)}</p>
    <div class="duplo claro" role="tablist">${ABAS.map(([k, n]) => `<button role="tab" data-a="sg-aba" data-v="${k}" aria-selected="${aba === k}">${n}</button>`).join('')}</div>${(c[aba] || c.lista)()}</main>
    <div class="base"><div><button class="b f" data-a="sg-usar" data-i="${i}">${ic('mais')}Add to my lists</button></div></div>`;
}
const secPlano = (a, cartas) => `${sec('Why it wins', `<div class="grupo cruz ana-t">${itens(a.strengths)}</div>`)}
      ${sec('How to play it', `<div class="grupo pas2">${[['1-2', a.turns.early], ['2-3', a.turns.mid], ['4-5', a.turns.late]].map(([r, t]) => `<div><i>${r}</i><span><b>Rounds ${r}</b><p>${esc(t)}</p></span></div>`).join('')}</div>`)}
      ${cartas ?? sec('Battle tactics', `<div class="grupo">${a.tactics.map(z => `<div class="cruz"><b>${esc(z.c)}</b> <small class="${FACIL[z.v][1]}">${FACIL[z.v][0]}</small><p>${esc(z.x)}</p></div>`).join('')}</div>`)}
      ${sec('Synergy', `<div class="grupo cruz"><p>${esc(a.fitx)}</p></div>`)}`;
const secContra = a => `${sec('Likes to face', `<div class="grupo cruz"><p>${esc(a.good)}</p></div>`)}${sec('Struggles into', `<div class="grupo cruz"><p>${esc(a.bad)}</p></div>`)}${sec('Weaknesses', `<div class="grupo cruz ana-t">${itens(a.weak)}</div>`)}`;

// ---------- plano guardado na lista do jogador ----------
/** As unidades da lista, por ordem, para saber se mudou desde que veio das sugestões. */
export const assinatura = L => [...(L.regs || []).flatMap(g => [g.h, ...g.us]), ...(L.aux || [])].filter(Boolean).map(e => e.u + (e.r ? 'r' : '')).sort().join(',') + '|' + (L.ror || '');
/** Cópia do plano de jogo para a lista guardada: assim fica mesmo quando as sugestões mudarem de semana. */
const planoDe = x => ({ an: x.an, real: x.real, u: assinatura(x.L) });
const tx = (x, n = 4000) => typeof x === 'string' ? x.slice(0, n) : '', pares = (l, a, b) => (Array.isArray(l) ? l : []).slice(0, 12).map(z => ({ [a]: tx(z?.[a], 200), [b]: tx(z?.[b]) })).filter(z => z[a] && z[b]);
/** Aceita só a forma esperada (as listas também chegam por sincronização, link ou ficheiro). */
export function sanearPlano(p) {
  const a = p?.an; if (!a || typeof a !== 'object' || !tx(a.title) || !tx(a.win)) return null;
  const q = p.real || {}, n = x => Number.isFinite(+x) ? Math.max(0, Math.min(999, Math.round(+x))) : 0;
  return { an: { title: tx(a.title, 120), win: tx(a.win), strengths: pares(a.strengths, 't', 'x'), weak: pares(a.weak, 't', 'x'),
      turns: { early: tx(a.turns?.early), mid: tx(a.turns?.mid), late: tx(a.turns?.late) },
      tactics: (Array.isArray(a.tactics) ? a.tactics : []).slice(0, 6).map(z => ({ c: tx(z?.c, 120), v: FACIL[z?.v] ? z.v : 'ok', x: tx(z?.x) })).filter(z => z.c),
      fitx: tx(a.fitx), good: tx(a.good), bad: tx(a.bad) },
    real: { ev: tx(q.ev, 200), dia: tx(q.dia, 10), pos: n(q.pos), r: [0, 1, 2].map(i => n(q.r?.[i])) }, u: tx(p.u, 4000) };
}
/** O plano no separador Analysis da lista do jogador, com um aviso se a lista já não é a original. */
/** cartas: a secção de battle tactics feita com as cartas que a lista tem agora (as do plano eram as da lista original). */
export function planoGuardado(L, cartas) {
  const p = L.plano; if (!p) return '';
  const q = p.real, mudou = assinatura(L) !== p.u;
  return `${sec('Game plan', `<div class="grupo cruz"><p><b>${esc(p.an.title)}.</b> ${esc(p.an.win)}</p><p class="mut">Written for the list that went ${jogos(q.r)} at ${esc(q.ev)}${q.pos ? `, ${ordinal(q.pos)} place` : ''}.${mudou ? ' <b>You have changed the units since, so parts of this plan may no longer apply.</b>' : ''}</p></div>`)}
    ${secPlano(p.an, cartas)}${secContra(p.an)}`;
}
/** Lista pronta a guardar nas do jogador. */
export function usar(ix, f, i) { const x = lista(f, i), L = { ...R.novaLista(f), ...JSON.parse(JSON.stringify(x.L)) }; L.nome = x.an.title; L.plano = JSON.parse(JSON.stringify(planoDe(x))); return L; }
