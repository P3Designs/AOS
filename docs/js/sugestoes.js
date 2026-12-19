// Listas sugeridas: previsão do meta por fação e listas por estilo. Os dados vêm de sugestoes.json, feito por ferramentas/meta.
import * as R from './regras.js';
import { esc, ic, bIc, CORES } from './ui.js';

let S = null;
export async function carregar() { if (S) return S; const r = await fetch('sugestoes.json'); if (!r.ok) throw Error(r.status); return S = await r.json(); }
export const tem = () => !!S;
/** Que battle tactics se levam em torneio, no geral e nesta fação. */
export const uso = f => S?.cartas && { geral: S.cartas.geral, fac: S.cartas.fac[f]?.c || null, n: S.cartas.fac[f]?.n || 0 };
export const lista = (f, i) => S?.fac[f]?.[i];
const ESTILO = { monstros: ['Monster mash', 'Few models, big and strong'], herois: ['Hero hammer', 'Many heroes working together'], mista: ['Mixed', 'A bit of everything'], infantaria: ['Massed infantry', 'Many bodies to cover the battlefield'], cavalaria: ['Cavalry', 'Fast, with strong charges'], tiro: ['Shooting and artillery', 'Damage at range'] };
const CONF = [['Gamble', 'Almost nobody has played it. This is the app’s reading of the numbers.'], ['Some evidence', 'Seen at tournaments, but rarely.'], ['Proven', 'Style played by several people at tournaments.']];
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const topo = (t, a) => `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Back', a)}<h1 class="tit">${esc(t)}</h1></div></div></header>`;
const dia = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
const vai = m => m.ef >= 1 ? ['Up', 'bom'] : m.ef <= -1 ? ['Down', 'mau'] : ['Same', ''];
const FONTES = `<p>Sources: <a href="https://www.thegeneralshub.com/en/age-of-sigmar-2026-world-championships-lists/" target="_blank" rel="noreferrer">The Generals Hub</a> (lists and results) and <a href="https://woehammer.com/2026/12/16/december-2026-age-of-sigmar-battlescroll-review/" target="_blank" rel="noreferrer">Woehammer</a> (win rates by faction).</p>`;

export function inicio(ix) {
  if (!S) return `${topo('Suggested lists', 'sg-sair')}<main class="col editor"><p class="mut">Opening the lists…</p></main>`;
  const l = ix.D.fac.map(f => ({ f, m: S.meta[f.id], n: S.fac[f.id]?.length || 0 })).filter(x => x.n).sort((a, b) => b.m.v - a.m.v);
  return `${topo('Suggested lists', 'sg-sair')}<main class="col editor">
    <p class="mut">Forecast for January, with the points of ${esc(dia(S.pontos))}. Based on ${S.listas} tournament lists, ${S.mundial} of them from Worlds 2026. Choose a faction.</p>
    ${sec('State of the meta', `<div class="grupo">${l.map(({ f, m, n }) => { const v = vai(m); return `<button class="linha fac" style="--f:${CORES[f.id]}" data-a="sg-fac" data-f="${f.id}" data-k="sg${f.id}"><i></i><span><b>${esc(f.n)}</b><small>${n} ${n === 1 ? 'list' : 'lists'}</small></span><span class="n">${Math.round(m.v)}%<small class="${v[1]}">${v[0]}</small></span>${ic('seta')}</button>`; }).join('')}</div><p class="mut nt">Expected tournament win rate. "Up" e "Down" compare with September to December. It is an estimate: a gap of 2 or 3 points between two factions is not reliable.</p>`)}
    ${sec('How this is made', `<div class="grupo cruz"><p>Each unit is rated on what players take and win with, what changed in points and rules in December, and its warscroll numbers. The app then searches for legal lists with a good rating in each style, without copying any real list.</p><p>The rating was tested on Worlds lists it had not seen. The top quarter won about 3 percentage points more than their faction average and the bottom quarter about 3 less. It helps, but the player matters far more than the list.</p>${FONTES}</div>`)}</main>`;
}
const linhaU = (ix, e) => { const u = ix.u.get(e.u); return `${esc(u.n)}${u.t * (e.r ? 2 : 1) > 1 ? ` <small class="mut">×${u.t * (e.r ? 2 : 1)}</small>` : ''}${e.m ? ` <small class="mut">${e.m.map(m => esc(m[1])).join(', ')}</small>` : ''}`; };
const nomeF = (ix, f) => esc(ix.f.get(f)?.n || f);

function cartao(ix, x, i, aberta) {
  const L = x.L, A = L.aor && ix.f.get(L.f).aor.find(a => a.id === L.aor), c = CONF[x.conf], ror = L.ror && ix.ror.get(L.ror), lores = [L.mag, L.ora, L.man].filter(Boolean), o = L.regs.map((_, k) => k).sort((a, b) => (b === L.geral) - (a === L.geral));
  return `<article class="grupo sug"><div class="cruz"><b>${esc(A ? A.n : L.form || 'List')}</b><p class="mut">${A ? 'Army of Renown' : 'Battle formation'}, ${x.pts} pts, ${L.regs.length + L.aux.length + (ror ? 1 : 0)} drops</p><p class="selos"><span class="c${x.conf}" title="${c[1]}">${c[0]}</span>${x.eq ? '<span>Better for team events</span>' : ''}</p></div>
    <div class="cruz">${o.map(k => `<p class="reg"><b>${linhaU(ix, L.regs[k].h)}</b>${k === L.geral ? ' <small class="mut">general</small>' : ''}${L.regs[k].us.map(e => `<span>${linhaU(ix, e)}</span>`).join('')}</p>`).join('')}${ror ? `<p class="reg"><b>${esc(ror.n)}</b> <small class="mut">Regiment of Renown</small></p>` : ''}</div>
    <details data-d="sg${i}"${aberta ? ' open' : ''}><summary><span>Why this list</span>${ic('seta')}</summary><div class="cruz">
      ${x.p.map(p => `<p>${esc(p)}</p>`).join('')}<p>${x.papeis.map(esc).join(' ')}</p>
      <p>On damage, it does better than the others against ${x.forte.map(f => nomeF(ix, f)).join(' and ')}, and worse against ${x.fraco.map(f => nomeF(ix, f)).join(' and ')}.</p>
      <p>Best battleplan: ${esc(x.plano[0])}. Worst: ${esc(x.plano[1])}.</p>
      ${x.visto ? `<p>${x.visto[0] === 1 ? '1 list' : `${x.visto[0]} lists`} of this style found, with a ${x.visto[1]}% win rate${x.visto[2] ? `. The best at Worlds placed ${x.visto[2]}` : ''}.</p>` : '<p>No lists of this style found in the tournaments available.</p>'}
      ${x.par && x.par.c >= 40 ? `<p>The closest real list shares ${x.par.c}% of the points and went ${x.par.r[0]}-${x.par.r[2]}${x.par.r[1] ? ` with ${x.par.r[1]} ${x.par.r[1] === 1 ? 'draw' : 'draws'}` : ''} at ${esc(x.par.ev)}, place ${x.par.pos}.</p>` : ''}
      ${x.eq ? '<p>A list of extremes: very strong against some, weak against others. It pays off more in team events, where you choose the pairing.</p>' : ''}
      <p class="mut">${[lores.length ? `Lores: ${lores.map(esc).join(', ')}.` : '', L.terr ? `Terrain: ${esc(L.terr)}.` : '', L.cartas.length ? `Cards: ${L.cartas.map(esc).join(' and ')}.` : ''].filter(Boolean).join(' ')}</p></div></details>
    <div class="cruz"><button class="b f l" data-a="sg-usar" data-i="${i}">Open in my lists</button></div></article>`;
}

export function facao(ix, f, abertos = {}) {
  const F = ix.f.get(f), l = S?.fac[f]; if (!l) return inicio(ix); const m = S.meta[f], v = vai(m), est = Object.keys(ESTILO).map(e => [e, l.map((x, i) => [x, i]).filter(([x]) => x.e === e)]).filter(x => x[1].length).sort((a, b) => Math.max(...b[1].map(y => y[0].conf * 10 + y[0].nota)) - Math.max(...a[1].map(y => y[0].conf * 10 + y[0].nota)));
  return `${topo(F.n, 'sg-volta')}<main class="col editor">
    <div class="grupo cruz"><p class="nota-mu ${v[1]}">About ${Math.round(m.v)}% win rate. ${v[0]}.</p><p>${m.dif < 0 ? `Typical lists became ${-m.dif} pts cheaper in December.` : m.dif > 0 ? `Typical lists became ${m.dif} pts more expensive in December.` : f === 'SN' ? 'It has a new battletome, so old results say little.' : 'Typical lists cost the same as in October.'} ${m.n < 12 ? `Only ${m.n} lists found for this faction, so trust these suggestions less.` : `Based on ${m.n} lists of this faction.`}</p></div>
    ${est.length > 2 ? `<nav class="acoes" aria-label="Styles">${est.map(([e]) => `<button class="tira" style="background:var(--card)" data-a="sg-ir" data-e="${e}">${ESTILO[e][0]}</button>`).join('')}</nav>` : ''}
    ${est.map(([e, xs]) => `<div id="es-${e}">${sec(ESTILO[e][0], xs.sort((a, b) => b[0].conf - a[0].conf || b[0].nota - a[0].nota).map(([x, i]) => cartao(ix, x, i, abertos[`sg${i}`])).join(''), ESTILO[e][1])}</div>`).join('')}
    <div class="rodape"><p><b>Proven:</b> ${CONF[2][1].toLowerCase()} <b>Some evidence:</b> ${CONF[1][1].toLowerCase()} <b>Gamble:</b> ${CONF[0][1].toLowerCase()}</p>${FONTES}</div></main>`;
}
/** Lista pronta a guardar nas do jogador. */
export function usar(ix, f, i) { const x = lista(f, i), L = { ...R.novaLista(f), ...JSON.parse(JSON.stringify(x.L)) }, A = L.aor && ix.f.get(f).aor.find(a => a.id === L.aor); L.nome = `${A ? A.n : ESTILO[x.e][0]} (suggested)`; return L; }
