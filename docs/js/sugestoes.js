// Listas sugeridas: previsão do meta por fação e listas por estilo. Os dados vêm de sugestoes.json, feito por ferramentas/meta.
import * as R from './regras.js';
import { esc, ic, bIc, CORES } from './ui.js';

let S = null;
export async function carregar() { if (S) return S; const r = await fetch('sugestoes.json'); if (!r.ok) throw Error(r.status); return S = await r.json(); }
export const tem = () => !!S;
/** Que battle tactics se levam em torneio, no geral e nesta fação. */
export const uso = f => S?.cartas && { geral: S.cartas.geral, fac: S.cartas.fac[f]?.c || null, n: S.cartas.fac[f]?.n || 0 };
export const lista = (f, i) => S?.fac[f]?.[i];
const ESTILO = { monstros: ['Monster mash', 'Few models, big and strong'], herois: ['Hero hammer', 'Almost only heroes on the table'], mista: ['Mixed', 'A bit of everything'], infantaria: ['Massed infantry', 'Many bodies to cover the battlefield'], cavalaria: ['Cavalry', 'Fast, with strong charges'], tiro: ['Shooting and artillery', 'Damage at range'] };
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const topo = (t, a) => `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Back', a)}<h1 class="tit">${esc(t)}</h1></div></div></header>`;
const dia = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
const vai = m => m.ef >= 1 ? ['Up', 'bom'] : m.ef <= -1 ? ['Down', 'mau'] : ['Same', ''];
const FONTES = `<p>Sources: <a href="https://www.thegeneralshub.com/en/age-of-sigmar-2026-world-championships-lists/" target="_blank" rel="noreferrer">The Generals Hub</a> (lists and results) and <a href="https://woehammer.com/2026/12/16/december-2026-age-of-sigmar-battlescroll-review/" target="_blank" rel="noreferrer">Woehammer</a> (win rates by faction).</p>`;

export function inicio(ix) {
  if (!S) return `${topo('Suggested lists', 'sg-sair')}<main class="col editor"><p class="mut">Opening the lists…</p></main>`;
  const l = ix.D.fac.map(f => ({ f, m: S.meta[f.id], n: S.fac[f.id]?.length || 0 })).filter(x => x.n).sort((a, b) => b.m.v - a.m.v);
  return `${topo('Suggested lists', 'sg-sair')}<main class="col editor">
    <p class="mut">Real tournament lists adjusted to the points of ${esc(dia(S.pontos))}, chosen from ${S.listas} lists, ${S.mundial} of them from Worlds 2026. Choose a faction.</p>
    ${sec('State of the meta', `<div class="grupo">${l.map(({ f, m, n }) => { const v = vai(m); return `<button class="linha fac" style="--f:${CORES[f.id]}" data-a="sg-fac" data-f="${f.id}" data-k="sg${f.id}"><i></i><span><b>${esc(f.n)}</b><small>${n} ${n === 1 ? 'list' : 'lists'}</small></span><span class="n">${Math.round(m.v)}%<small class="${v[1]}">${v[0]}</small></span>${ic('seta')}</button>`; }).join('')}</div><p class="mut nt">Expected tournament win rate. "Up" and "Down" compare with September to December. It is an estimate: a gap of 2 or 3 points between two factions is not reliable.</p>`)}
    ${sec('How this is made', `<div class="grupo cruz"><p>Every list here was played at a real tournament and finished with at least as many wins as losses. Lists that no longer fit the December points were changed as little as possible, and each card says what changed.</p><p>The results are from before the new points. The analysis is written for each list from its warscrolls, enhancements and battle tactics.</p>${FONTES}</div>`)}</main>`;
}
/** Nome, número de modelos, tamanho (normal ou reinforced), pontos e melhorias. */
const linhaU = (ix, L, e) => { const u = ix.u.get(e.u), n = u.t * (e.r ? 2 : 1), c = m => { const p = R.ptsDe(R.tabela(ix, L, m[0])?.i, m[1]); return `${esc(m[1])}${p ? ` (${p})` : ''}`; };
  return `${esc(u.n)}${n > 1 ? ` ×${n}` : ''} <i class="pt">(${R.custoUnidade(ix, e)})</i>${e.r ? ' <small class="rf">Reinforced</small>' : u.ref ? ' <small class="mut">Normal size</small>' : ''}${e.m ? ` <small class="mut">${e.m.map(c).join(', ')}</small>` : ''}`; };
/** O Regiment of Renown: nome, custo do conjunto (as unidades não têm pontos próprios) e composição. */
const blocoRor = r => `<p class="reg ror"><small>Regiment of Renown</small><b>${esc(r.n)} <i class="pt">(${r.c})</i></b>${r.comp.map(c => `<span>${c[1] > 1 ? `${c[1]}× ` : ''}${esc(c[0])}${c[3] > 1 ? ` ×${c[3]}` : ''}</span>`).join('')}</p>`;
const ordinal = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
const FACIL = { good: ['Good fit', 'bom'], ok: ['Doable', ''], hard: ['Hard', 'mau'] }, itens = l => l.map(z => `<p><b>${esc(z.t)}.</b> ${esc(z.x)}</p>`).join('');
const jogos = ([w, d, l]) => `${w} ${w === 1 ? 'win' : 'wins'}, ${l} ${l === 1 ? 'loss' : 'losses'}${d ? `, ${d} ${d === 1 ? 'draw' : 'draws'}` : ''}`;

/** Uma lista real: o plano, as unidades, a análise e de onde veio. */
function cartao(ix, x, i, aberta) {
  const L = x.L, F = R.base(ix, L), taxa = R.resumo(ix, L).taxa, cp = (l, n) => { const p = R.ptsDe(l, n); return `${esc(n)}${p ? ` (${p})` : ''}`; }, a = x.an, A = L.aor && ix.f.get(L.f).aor.find(y => y.id === L.aor), ror = L.ror && ix.ror.get(L.ror), o = L.regs.map((_, k) => k).sort((p, q) => (q === L.geral) - (p === L.geral)), q = x.real, lin = (t, v) => v ? `<p><b>${t}:</b> ${v}</p>` : '';
  return `<article class="grupo sug"><div class="cruz"><b>${esc(a.title)}</b><p class="selos"><span class="c2">${ordinal(q.pos)} place, ${q.r[0]}-${q.r[2]}${q.r[1] ? `-${q.r[1]}` : ''}</span>${x.eq ? '<span>Better for team events</span>' : ''}</p><p>${esc(a.win)}</p></div>
    <div class="cruz">${o.map(k => `<p class="reg"><b>${linhaU(ix, L, L.regs[k].h)}</b>${k === L.geral ? ' <small class="mut">general</small>' : ''}${L.regs[k].us.map(e => `<span>${linhaU(ix, L, e)}</span>`).join('')}</p>`).join('')}${L.aux.length ? `<p class="reg"><b>Auxiliary units</b>${taxa ? ` <small class="mut">surcharge (${taxa})</small>` : ''}${L.aux.map(e => `<span>${linhaU(ix, L, e)}</span>`).join('')}</p>` : ''}${ror ? blocoRor(ror) : ''}</div>
    <div class="cruz dados">${lin(A ? 'Army of Renown' : 'Battle formation', A ? esc(A.n) : cp(F.form, L.form))}${lin('Lores', [[F.mag, L.mag], [F.ora, L.ora], [R.manifestacoes(ix, L), L.man]].filter(y => y[1]).map(y => cp(...y)).join(', '))}${lin('Terrain', L.terr ? cp(F.terr, L.terr) : '')}${lin('Battle tactics', L.cartas.map(esc).join(', '))}${lin('Total', `${x.pts} pts, ${L.regs.length + L.aux.length + (ror ? 1 : 0)} drops`)}</div>
    <details data-d="sg${i}"${aberta ? ' open' : ''}><summary><span>Tactical analysis</span>${ic('seta')}</summary><div class="cruz ana-t">
      <h3>Why it wins</h3>${itens(a.strengths)}
      <h3>How to play it</h3><p><b>Rounds 1-2.</b> ${esc(a.turns.early)}</p><p><b>Rounds 2-3.</b> ${esc(a.turns.mid)}</p><p><b>Rounds 4-5.</b> ${esc(a.turns.late)}</p>
      <h3>Battle tactics</h3>${a.tactics.map(z => `<p><b>${esc(z.c)}</b> <small class="${FACIL[z.v][1]}">${FACIL[z.v][0]}</small><br>${esc(z.x)}</p>`).join('')}
      <h3>Weaknesses</h3>${itens(a.weak)}
      <h3>Match-ups</h3><p><b>Likes to face.</b> ${esc(a.good)}</p><p><b>Struggles into.</b> ${esc(a.bad)}</p>
      <h3>Synergy</h3><p>${esc(a.fitx)}</p></div></details>
    <div class="cruz"><p class="mut">Real tournament list: ${jogos(q.r)} at ${esc(q.ev)}, ${ordinal(q.pos)} place. ${x.muda.length ? `Changed to fit the new points (it was ${x.antes}): ${x.muda.map(([s, t]) => `${s === '+' ? 'added' : 'removed'} ${esc(t)}`).join(', ')}.` : 'Unchanged, and legal with the new points.'}${x.nova ? ' Played with the current points.' : ' Played before the current points.'}${x.tipo ? ` ${x.tipo} tournament lists share at least 70% of their points with this one.` : ''}${x.visto[0] > 1 ? ` ${x.visto[0]} lists of this style found, with a ${x.visto[1]}% win rate.` : ''}</p><button class="b f l" data-a="sg-usar" data-i="${i}">Open in my lists</button></div></article>`;
}

export function facao(ix, f, abertos = {}) {
  const F = ix.f.get(f), l = S?.fac[f]; if (!l) return inicio(ix); const m = S.meta[f], v = vai(m), est = Object.keys(ESTILO).map(e => [e, l.map((x, i) => [x, i]).filter(([x]) => x.e === e)]).filter(x => x[1].length).sort((a, b) => a[1][0][1] - b[1][0][1]); for (const [, xs] of est) xs.sort(([a], [b]) => (b.tipo || 0) - (a.tipo || 0)); // primeiro as que mais se repetem
  return `${topo(F.n, 'sg-volta')}<main class="col editor">
    <div class="grupo cruz"><p class="nota-mu ${v[1]}">About ${Math.round(m.v)}% win rate. ${v[0]}.</p><p>${m.dif < 0 ? `Typical lists became ${-m.dif} pts cheaper in December.` : m.dif > 0 ? `Typical lists became ${m.dif} pts more expensive in December.` : f === 'SN' ? 'It has a new battletome, so old results say little.' : 'Typical lists cost the same as in October.'} ${m.n < 12 ? `Only ${m.n} lists found for this faction, so there is less to choose from.` : `Based on ${m.n} lists of this faction.`}</p></div>
    ${est.length > 2 ? `<nav class="acoes" aria-label="Styles">${est.map(([e]) => `<button class="tira" style="background:var(--card)" data-a="sg-ir" data-e="${e}">${ESTILO[e][0]}</button>`).join('')}</nav>` : ''}
    ${est.map(([e, xs]) => `<div id="es-${e}">${sec(ESTILO[e][0], xs.map(([x, i]) => cartao(ix, x, i, abertos[`sg${i}`])).join(''), ESTILO[e][1])}</div>`).join('')}
    <div class="rodape">${FONTES}</div></main>`;
}
/** Lista pronta a guardar nas do jogador. */
export function usar(ix, f, i) { const x = lista(f, i), L = { ...R.novaLista(f), ...JSON.parse(JSON.stringify(x.L)) }; L.nome = x.an.title; return L; }
