// Listas por jogador: classificação do Worlds e torneios recentes. Os dados vêm de jogadores.json, feito por ferramentas/meta/jogadores.mjs.
import * as R from './regras.js';
import * as G from './sugestoes.js';
import { esc, ic, topo, raizTopo, tile, CORES } from './ui.js';

let J = null;
export async function carregar() { if (J) return J; const r = await fetch('jogadores.json'); if (!r.ok) throw Error(r.status); return J = await r.json(); }
export const tem = () => !!J;
const nm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/’/g, "'"), sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const ord = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`, rec = s => s ? `${s[0]}-${s[2]}${s[1] ? `-${s[1]}` : ''}` : '', mes = s => new Date(s + 'T12:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const mundial = j => j.r.find(r => r.e === J.mundial), fonte = '<a href="https://www.thegeneralshub.com/en/age-of-sigmar-2026-world-championships-lists/" target="_blank" rel="noreferrer">The Generals Hub</a>';
export const lista = (k, i) => { const r = J?.j[k]?.r[i]; return r?.l === undefined ? null : J.ls[r.l]; };
export const nome = k => J?.j[k]?.n;

/** Os dois modos do separador Suggested. */
export const modos = v => `<div class="duplo claro" role="tablist" style="margin-bottom:16px">${[['sugestoes', 'By faction'], ['jogadores', 'By player']].map(([k, n]) => `<button role="tab" data-a="sg-modo" data-v="${k}" aria-selected="${v === k}">${n}</button>`).join('')}</div>`;

/** Jogadores que batem com a procura: pelo nome, pela fação ou por uma unidade da lista. A ordem é a do Worlds. */
export function procurar(ix, q, f) {
  const t = nm(q).trim(); let us = null; if (t.length > 2) us = new Set(ix.D.u.filter(u => nm(u.n).includes(t)).map(u => u.id));
  const comU = r => us?.size && r.l !== undefined && R.entradas({ regs: [], aux: [], ...J.ls[r.l][0] }).some(x => us.has(x.e.u));
  return J.j.map((j, k) => ({ j, k })).filter(({ j }) => (!f || j.r.some(r => r.f === f)) && (!t || nm(j.n).includes(t) || j.r.some(r => nm(ix.f.get(r.f).n).includes(t) || comU(r))));
}
const linha = (ix, { j, k }, f) => { const w = mundial(j), m = f && !(w?.f === f) ? j.r.find(r => r.f === f) : w || j.r[0], e = J.ev[m.e];
  return `<button class="linha" data-a="jo-ver" data-k="${k}">${tile(m.f)}<span><b>${esc(j.n)}</b><small>${esc(ix.f.get(m.f).n)}${m === w ? '' : `, ${esc(e[0])}`}</small></span><span class="n rk">${m.p ? (m === w ? `#${m.p}` : ord(m.p)) : ''}<small>${rec(m.s)}</small></span></button>`; };
export function resultados(ix, o) {
  const l = procurar(ix, o.q, o.f), a = l.filter(x => mundial(x.j) && (!o.f || mundial(x.j).f === o.f)), b = l.filter(x => !a.includes(x)), mx = o.mx || 40; if (!l.length) return '<p class="mut">No players match that search.</p>';
  const A = a.slice(0, mx), B = b.slice(0, Math.max(0, mx - A.length));
  return `${A.length ? sec('Worlds 2026 ranking', `<div class="grupo">${A.map(x => linha(ix, x, o.f)).join('')}</div>`, `${a.length} ${a.length === 1 ? 'player' : 'players'}`) : ''}${B.length ? sec('Other tournaments', `<div class="grupo">${B.map(x => linha(ix, x, o.f)).join('')}</div>`, `${b.length} ${b.length === 1 ? 'player' : 'players'}`) : ''}${A.length + B.length < l.length ? '<button class="mais solta" style="margin:0" data-a="jo-mais">Show more</button>' : ''}`;
}
export function inicio(ix, o) {
  const cab = `<div>${raizTopo('Suggested lists')}${modos('jogadores')}`;
  if (!J) return `<main class="col editor raizm">${cab}<p class="mut">Opening the players…</p></div></main>`;
  return `<main class="col editor raizm">${cab}<label class="lup">${ic('lupa')}<input class="proc" id="qj" type="search" value="${esc(o.q)}" placeholder="Player, faction or unit" aria-label="Search players" autocomplete="off" data-1p-ignore data-lpignore="true"></label>
    <div class="tiras" style="margin-top:10px">${[['', 'All'], ...ix.D.fac.map(f => [f.id, f.n]).sort((a, b) => a[1].localeCompare(b[1]))].map(([f, n]) => `<button class="tira" data-a="jo-fac" data-f="${f}" aria-pressed="${(o.f || '') === f}">${esc(n)}</button>`).join('')}</div></div>
    <div id="jo-l" class="editor" style="padding:0">${resultados(ix, o)}</div>
    <details><summary><span>About this ranking</span>${ic('seta')}</summary><div><div class="grupo cruz"><p>It is the final standing of the Age of Sigmar World Championships 2026, with every list played there, plus the lists published from tournaments between October and ${esc(mes(J.ate))}. Source: ${fonte}.</p><p>It is not a year-round ranking. Those are on <a href="https://www.bestcoastpairings.com/organization/leaderboards/OlkMrRfxrN" target="_blank" rel="noreferrer">Best Coast Pairings (Warhammer Global Rankings)</a> and <a href="https://woehammer-stats.pages.dev/" target="_blank" rel="noreferrer">Woehammer</a>, which do not allow their data to be copied into other apps.</p></div></div></details></main>`;
}
const resumoL = (ix, L) => [...new Set(R.entradas({ regs: [], aux: [], ...L }).map(x => [ix.u.get(x.e.u)?.n, R.custoUnidade(ix, x.e)]).sort((a, b) => b[1] - a[1]).map(x => x[0]))].filter(Boolean).slice(0, 4).join(', ');
const RES = [['Loss', 'mau'], ['Draw', ''], ['Win', 'bom']];
export function jogador(ix, k) {
  const j = J.j[k]; if (!j) return null; const w = mundial(j), f = (w || j.r[0]).f;
  return { f, h: `${topo(j.n, 'jo-volta', { f, gr: 1, sub: w ? `${ord(w.p)} of ${J.ev[J.mundial][2]} at Worlds 2026` : esc(ix.f.get(f).n) })}<main class="col editor">
    ${sec('Tournaments', j.r.map((r, i) => { const e = J.ev[r.e], x = r.l !== undefined && J.ls[r.l]; return `<button class="sgc" data-a="jo-lista" data-k="${k}" data-i="${i}"${x ? '' : ' disabled'}><b class="tt">${esc(e[0])}</b><div class="tags">${r.p ? `<span class="rec">${ord(r.p)}${e[2] ? ` of ${e[2]}` : ''}</span>` : ''}${r.s ? `<span>${rec(r.s)}</span>` : ''}<span>${esc(ix.f.get(r.f).n)}</span>${e[3] ? '<span>Teams</span>' : ''}</div>${x ? `<p>${esc(resumoL(ix, x[0]))}</p><span class="vm">See the list ${ic('seta')}</span>` : '<p>The list could not be read.</p>'}</button>`; }).join(''))}
    ${w?.g ? sec('Games at Worlds', `<div class="grupo">${w.g.map(([rd, o, of, res, a, b]) => { const n = typeof o === 'number', x = `${of ? tile(of) : ''}<span><b>${esc(n ? J.j[o].n : o)}</b><small>${esc([/^R\d/.test(rd) ? `Round ${rd.slice(1)}` : rd, of ? ix.f.get(of).n : ''].filter(Boolean).join(', '))}</small></span><span class="n rk">${a || b ? `${a}–${b}` : ''}<small class="${RES[res][1]}">${RES[res][0]}</small></span>`; return n ? `<button class="linha" data-a="jo-ver" data-k="${o}">${x}</button>` : `<div class="linha">${x}</div>`; }).join('')}</div>`, rec(w.s)) : ''}</main>` };
}
/** A lista como foi jogada, com os pontos de hoje. */
export function verLista(ix, k, i) {
  const j = J.j[k], r = j?.r[i], x = lista(k, i); if (!x) return null; const e = J.ev[r.e], L = { ...R.novaLista(r.f), ...JSON.parse(JSON.stringify(x[0])) }, t = R.resumo(ix, L), er = R.validar(ix, L).filter(m => m.t === 'erro');
  return { f: r.f, h: `${topo(j.n, 'jo-volta2', { f: r.f, gr: 1, sub: `${esc(ix.f.get(r.f).n)}, ${esc(e[0])}` })}<main class="col editor"><div class="tags">${r.p ? `<span class="rec">${ord(r.p)}${e[2] ? ` of ${e[2]}` : ''}</span>` : ''}${r.s ? `<span>${rec(r.s)}</span>` : ''}</div>
    ${er.length || x[1] ? `<div class="nota"><b>${er.length ? 'Not legal with the current points and rules' : 'Check this list'}</b><ul>${er.slice(0, 5).map(m => `<li>${esc(m.msg)}</li>`).join('')}${x[1] ? '<li>Some lines of the original text could not be read.</li>' : ''}</ul></div>` : ''}
    ${G.corpoLista(ix, L)}<p class="mut nt">Shown with the points of ${esc(new Date(ix.D.versao.pontos + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }))}. Source: ${fonte}.</p></main>
    <div class="base"><div><button class="b f" data-a="jo-usar" data-k="${k}" data-i="${i}">${ic('mais')}Add to my lists</button></div></div>` };
}
export function usar(ix, k, i) { const r = J.j[k].r[i], L = { ...R.novaLista(r.f), ...JSON.parse(JSON.stringify(lista(k, i)[0])) }; L.nome = `${J.j[k].n}, ${J.ev[r.e][0]}`.slice(0, 80); return L; }

/** Resultados de uma fação: GTs da época, Worlds e contra quem ganha ou perde. */
export function daFacao(ix, f) {
  const x = J?.fac[f]; if (!x) return ''; const [g, n, d] = x.gt, w = x.w, tot = w[0] + w[1] + w[2], pc = v => Math.round((v[0] + v[1] / 2) / (v[0] + v[1] + v[2]) * 100);
  return `${sec('Results', `<div class="kpi"><div><b>${g}%</b><span>GT wins, ${n.toLocaleString('en-GB')} games</span></div><div><b class="${d >= 1 ? 'bom' : d <= -1 ? 'mau' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</b><span>points vs expected</span></div><div><b>${tot ? pc(w) + '%' : '-'}</b><span>Worlds, ${rec(w)}</span></div></div><p class="mut nt">GT results from September to December, by <a href="https://woehammer.com/2026/12/16/december-2026-age-of-sigmar-battlescroll-review/" target="_blank" rel="noreferrer">Woehammer</a>. "Expected" accounts for how strong the players are: a positive number means the faction did better than its players usually do. All of it is from before the December points.</p>`)}
    ${x.mu.length ? sec('Against each faction', `<div class="grupo"><table class="mini"><thead><tr><th>Opponent</th><th>Won-lost-drawn</th><th>Wins</th></tr></thead><tbody>${x.mu.map(([o, ...v]) => `<tr><td><b>${esc(ix.f.get(o).n)}</b></td><td>${rec(v)}</td><td class="${pc(v) >= 60 ? 'bom' : pc(v) <= 40 ? 'mau' : ''}">${pc(v)}%</td></tr>`).join('')}</tbody></table></div><p class="mut nt">Worlds 2026 games only, with 8 or more games per pair. These are few games: read them as a hint.</p>`) : ''}
    <button class="ac" data-a="jo-desta" data-f="${f}"><i class="qi">${ic('pessoas')}</i><span><b>Players of this faction</b><small>Their results and full lists</small></span>${ic('seta')}</button>`;
}
