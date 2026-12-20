// Match-ups: cruza as unidades de duas listas com a calculadora de dano.
// Só mede dano e resistência. Objetivos, alcance, feitiços e habilidades ficam de fora.
import * as R from './regras.js';
import * as B from './batalha.js';
import * as X from './dano.js';
import * as E from './efeitos.js';
import { importar } from './importar.js';
import { esc, ic, bIc } from './ui.js';

// ---------- forças ----------
const doRor = (ix, r, u) => (r.h || []).filter(i => ix.D.ef?.[ix.u.get(u).f]?.h[i]);
/** Reparte o custo de um Regiment of Renown pelas unidades dele. */
function reparte(ix, r) {
  const l = r.comp.flatMap(([, q, id, m]) => ix.u.has(id) ? Array(q).fill({ u: id, m }) : []), peso = x => ix.u.get(x.u).c || 100, t = l.reduce((s, x) => s + peso(x), 0);
  return l.map(x => ({ u: x.u, ...(x.m !== ix.u.get(x.u).t ? { tot: x.m } : {}), ...(doRor(ix, r, x.u).length ? { m: doRor(ix, r, x.u) } : {}), pts: Math.round(r.c * peso(x) / t), ror: r.id }));
}
const melhor = (ix, L, e) => { const H = ix.D.ef?.[ix.u.get(e.u).f]?.h, m = H ? E.melhorias(ix, L, e).filter(i => H[i]) : []; return m.length ? { m } : {}; };
/** Unidades de uma lista do jogador, na forma simples {u, r, tot, pts, m: melhorias que contam}. */
export function deLista(ix, L) {
  const r = L.ror && ix.ror.get(L.ror);
  return [...R.entradas(L).filter(x => ix.u.has(x.e.u)).map(x => ({ u: x.e.u, ...(x.e.r ? { r: 1 } : {}), ...melhor(ix, L, x.e) })), ...(r ? reparte(ix, r) : [])];
}
const custo = (ix, x) => x.pts ?? ix.u.get(x.u).c * (x.r ? 2 : 1);
export const total = (ix, us) => us.reduce((s, x) => s + custo(ix, x), 0);
/** Junta as unidades iguais. */
export function agrupar(ix, us) {
  const m = new Map();
  for (const x of us) { const k = `${x.u}|${x.r || ''}|${x.tot || ''}|${x.m || ''}`; if (!m.has(k)) m.set(k, { k, u: ix.u.get(x.u), r: x.r, tot: x.tot, m: x.m, pts: custo(ix, x), q: 0 }); m.get(k).q++; }
  const l = [...m.values()].sort((a, b) => b.pts - a.pts || a.u.n.localeCompare(b.u.n));
  // a mesma unidade em grupos diferentes: o nome diz o que muda
  for (const x of l) { const d = l.some(y => y !== x && y.u === x.u) ? [x.r ? 'reinforced' : '', ...(x.m || []).map(i => ix.D.hab[i][0])].filter(Boolean) : []; x.n = x.u.n + (d.length ? ` (${d.join(', ')})` : ''); }
  return l;
}

// ---------- ler uma lista colada ----------
/** Lê texto de outra app. Devolve {f, us, falhas}. */
export function ler(ix, texto) {
  const r = importar(ix, texto); return r ? { f: r.L.f, ids: contexto(ix, r.L)?.ids, nome: r.L.nome, us: deLista(ix, r.L).slice(0, 60), falhas: r.falhas.filter(x => !/lore:|Battle formation/.test(x)).slice(0, 12) } : { f: null, us: [], falhas: [] };
}
/** Regras de uma lista que contam nas contas. Um adversário feito à mão tem só as da fação. */
export const contexto = (ix, L) => E.contexto(ix, L, deLista(ix, L));
export const contextoAdv = (ix, a) => { const c = a.f ? E.contexto(ix, { f: a.f }, a.us) : null; return c && a.ids ? { ...c, ids: a.ids } : c; };
/** Aceita só a forma esperada: vem do armazenamento do browser. */
export const sanear = (ix, l) => (Array.isArray(l) ? l : []).filter(a => a && typeof a.id === 'string' && Array.isArray(a.us)).slice(0, 60)
  .map(a => ({ id: a.id, nome: String(a.nome || '').slice(0, 80), f: ix.f.has(a.f) ? a.f : null, ...(Array.isArray(a.ids) ? { ids: a.ids.filter(i => ix.D.ef?.[a.f]?.h[i]) } : {}), us: a.us.filter(x => x && ix.u.has(x.u)).slice(0, 60).map(x => ({ u: x.u, ...(x.r ? { r: 1 } : {}), ...(x.tot > 0 ? { tot: +x.tot } : {}), ...(x.pts >= 0 ? { pts: +x.pts } : {}), ...(ix.ror.has(x.ror) ? { ror: x.ror } : {}), ...(Array.isArray(x.m) ? { m: x.m.filter(i => ix.D.ef?.[ix.u.get(x.u).f]?.h[i]) } : {}) })) }));

// ---------- análise ----------
const fracao = (p, max) => p.reduce((s, x, i) => s + x * i, 0) / max;
/** O que x faz a y: dispara, faz charge e luta. Nas armas com perfis à escolha usa o melhor. */
function golpe(x, y, fase, carga) {
  let m = null;
  for (let alt = 0; alt < (x.u.alt?.length || 1); alt++) { const r = X.calcular({ ...x, n: undefined, alt, carga }, { ...y, n: undefined }, fase); if (!m || r.media > m.media) m = { ...r, alt }; }
  return m;
}
function turno(x, y) {
  const c = golpe(x, y, 'combate', 1), t = X.temFase(x.u, 'tiro') ? golpe(x, y, 'tiro', 0) : null, p = t ? X.soma(t.pmf, c.pmf, c.max) : c.pmf;
  const viva = p.reduce((s, v, i) => s + v * (c.max - i < 1 ? 0 : Math.ceil((c.max - i) / c.hp)), 0) / c.n; // parte das miniaturas que ainda pode responder
  return { frac: fracao(p, c.max), destroi: p[c.max] || 0, viva, fase: t && t.media > c.media ? 'tiro' : 'combate', alt: c.alt };
}
/** cm, ce: contextos das duas listas. Sem eles só contam os perfis. */
export function analisar(ix, meus, deles, cm, ce) {
  const fx = (l, ctx) => { if (ctx !== undefined) for (const x of l) x.fx = ['a', 'd'].flatMap(s => E.ligados(ix, x.u, s, { ctx, m: x.m })); return l; };
  const M = fx(agrupar(ix, meus), cm), Ad = fx(agrupar(ix, deles), ce);
  const eu = M.map(x => Ad.map(y => turno(x, y))), ele = Ad.map(y => M.map(x => turno(y, x)));
  const troca = (x, y, g, G) => { const volta = golpe(y, { ...x, carga: 1 }, 'combate', 0); return G.frac * y.pts - fracao(volta.pmf, volta.max) * G.viva * x.pts; };
  const saldo = M.map((x, i) => Ad.map((y, j) => troca(x, y, null, eu[i][j])));
  const ptsE = Ad.reduce((s, y) => s + y.pts * y.q, 0), ptsM = M.reduce((s, x) => s + x.pts * x.q, 0);
  // pontos destruídos por cada 100 que atacam, contra um alvo médio da outra lista
  const ritmo = (Q, D, G, pA, pD) => pA && pD ? Q.reduce((s, x, i) => s + x.q * D.reduce((z, y, j) => z + G[i][j].frac * y.pts * (y.pts * y.q / pD), 0), 0) / pA * 100 : 0;
  const rm = ritmo(M, Ad, eu, ptsM, ptsE), re = ritmo(Ad, M, ele, ptsE, ptsM), razao = re ? rm / re : rm ? 9 : 1;
  const melhor = (l, v) => l.map((_, i) => i).sort((a, b) => v(b) - v(a));
  const ameacas = Ad.map((y, j) => ({ j, perigo: M.reduce((s, x, i) => s + x.q * ele[j][i].frac * x.pts, 0) / M.reduce((s, x) => s + x.q, 0),
    resposta: melhor(M, i => saldo[i][j])[0], vitima: melhor(M, i => ele[j][i].frac)[0] })).sort((a, b) => b.perigo - a.perigo);
  const minhas = M.map((x, i) => { const o = melhor(Ad, j => saldo[i][j]); return { i, alvos: o.slice(0, 2).filter((j, k) => !k || saldo[i][j] > 0), foge: melhor(Ad, j => ele[j][i].frac)[0] }; });
  return { M, E: Ad, eu, ele, saldo, rm, re, razao, ameacas, minhas, ptsM, ptsE, nota: razao >= 1.25 ? 2 : razao > .8 ? 1 : 0 };
}

// ---------- ecrã ----------
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const NOTA = [['Unfavourable on damage', 'mau'], ['Even on damage', ''], ['Favourable on damage', 'bom']];
/** Que habilidades entraram na conta. */
const nota = (ix, fs) => { const s = [...new Set(fs.filter(Boolean))], sem = s.filter(f => !E.tem(ix, f)).map(f => ix.f.get(f).n); return `${sem.length < s.length || !s.length ? 'Includes abilities that are always active and assumes auras are in range. Turn on the others in the calculator. ' : ''}${sem.length ? `The abilities of ${esc(sem.join(' and '))} are not included. ` : ''}Objectives, range and movement are not included.`; };
const nomeDe = x => `${x.q > 1 ? `${x.q}× ` : ''}${x.n}`;
const par = (i, j, lado, txt) => `<button class="par" data-a="mu-par" data-i="${i}" data-j="${j}" data-l="${lado}">${txt}</button>`;

export function ecra(ix, L, adv, r, vista) {
  const topo = `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Back to the list', 'mu-sair')}<h1 class="tit">Match-up</h1></div></div></header>`;
  const quem = `<div class="grupo"><div class="linha"><span><small>Your list</small><b>${esc(L.nome || 'Unnamed list')}</b></span><span class="n">${total(ix, deLista(ix, L))}</span></div><button class="linha${adv ? '' : ' por'}" data-a="mu-escolher" data-k="adv"><span><small>Opponent${adv?.f ? `, ${esc(ix.f.get(adv.f).n)}` : ''}</small><b>${esc(adv ? adv.nome || 'Unnamed' : 'Choose list')}</b></span>${adv ? `<span class="n">${total(ix, adv.us)}</span>` : ''}${ic('seta')}</button>${adv && !adv.minha ? `<button class="mais" data-a="mu-editar">View and edit the opponent's units</button>` : ''}</div>`;
  if (!r) return `${topo}<main class="col editor">${quem}<p class="mut">${adv ? 'One of the lists has no units yet.' : 'Choose one of your lists or paste the opponent’s list text. The app compares every unit and shows threats, good targets and trades to avoid.'}</p></main>`;
  const n = NOTA[r.nota], p = x => X.pct(x), v = vista === 'ele', mx = Math.max(r.rm, r.re, 1);
  return `${topo}<main class="col editor">${quem}
    ${sec('Summary', `<div class="grupo probs"><p class="nota-mu ${n[1]}">${n[0]}</p>${[['Your list', r.rm], ['Opponent', r.re]].map(([t, x]) => `<div class="prob"><span>${t}</span><i><u style="width:${x / mx * 100}%"></u></i><b>${Math.round(x)}</b></div>`).join('')}</div><p class="mut nt">Points destroyed on average for every 100 points attacking. Each unit shoots, charges and fights with all its models. ${nota(ix, [L.f, adv.f])}</p>`)}
    ${sec('Biggest threats', `<div class="grupo">${r.ameacas.slice(0, 5).map(a => { const y = r.E[a.j], s = r.saldo[a.resposta][a.j], G = r.eu[a.resposta][a.j]; return `<div class="cruz"><b>${esc(nomeDe(y))}</b><p>Most at risk: ${par(a.vitima, a.j, 'ele', esc(r.M[a.vitima].n))}, losing ${p(r.ele[a.j][a.vitima].frac)} of its Health${r.ele[a.j][a.vitima].destroi >= .05 ? ` and destroyed ${p(r.ele[a.j][a.vitima].destroi)} of the time` : ''}.</p><p>${s > 0 ? 'Best answer' : 'Least bad answer'}: ${par(a.resposta, a.j, 'eu', esc(r.M[a.resposta].n))}, removing ${p(G.frac)} of its Health${G.destroi >= .05 ? ` and destroying it ${p(G.destroi)} of the time` : ''}.</p></div>`; }).join('')}</div>`)}
    ${sec('Your units', `<div class="grupo">${r.minhas.map(m => `<div class="cruz"><b>${esc(nomeDe(r.M[m.i]))}</b><p>${r.saldo[m.i][m.alvos[0]] > 0 ? 'Attack' : 'No good trades. The least bad is'} ${m.alvos.map(j => `${par(m.i, j, 'eu', esc(r.E[j].n))} (${p(r.eu[m.i][j].frac)})`).join(' or ')}.</p><p>${r.ele[m.foge][m.i].frac >= .1 ? `Beware of ${par(m.i, m.foge, 'ele', esc(r.E[m.foge].n))} (${p(r.ele[m.foge][m.i].frac)}).` : 'No single enemy unit seriously threatens it.'}</p></div>`).join('')}</div><p class="mut nt">Targets weigh the points you destroy against those you lose in return. The percentage is the share of Health lost on average.</p>`)}
    ${sec('Every unit against every unit', `<div class="duplo claro" role="group" aria-label="Attacker">${[['eu', 'I attack'], ['ele', 'Opponent attacks']].map(([k, t]) => `<button data-a="mu-vista" data-v="${k}" data-k="mv${k}" aria-pressed="${(vista || 'eu') === k}">${t}</button>`).join('')}</div>
      <div class="grelha" tabindex="0" role="region" aria-label="Table of all units"><table><thead><tr><th>${v ? 'Target' : 'Attacker'}</th>${r.E.map(y => `<th scope="col">${esc(nomeDe(y))}</th>`).join('')}</tr></thead><tbody>${r.M.map((x, i) => `<tr><th scope="row">${esc(nomeDe(x))}</th>${r.E.map((y, j) => { const g = v ? r.ele[j][i] : r.eu[i][j]; return `<td style="--q:${Math.round(g.frac * 60)}%;--t:var(--${v ? 'mau' : 'bom'})"><button data-a="mu-par" data-i="${i}" data-j="${j}" data-l="${v ? 'ele' : 'eu'}">${p(g.frac)}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="mut nt">Share of the target's Health lost in one turn. Tap a value to open it in the calculator.</p>`)}
  </main>`;
}

/** Conteúdo da folha que mostra o que foi lido. */
export function folhaAdv(ix, a, falhas = []) {
  return `<input class="proc" id="adv-nome" style="background:var(--card)" value="${esc(a.nome)}" placeholder="Opponent's name" aria-label="Opponent's name" maxlength="80">
    ${falhas.length ? `<div class="nota"><b>These lines were not recognised. Add the units by hand if needed.</b><ul>${falhas.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="grupo">${a.us.map((x, i) => { const u = ix.u.get(x.u); return `<div class="troca"><span><b>${esc(u.n)}</b><small>${custo(ix, x)} pts${x.r ? `, reinforced (${u.t * 2})` : ''}${x.ror ? ', Regiment of Renown' : ''}</small></span>${u.ref && !x.ror && !x.tot ? `<button class="tira" data-a="mu-reforcar" data-i="${i}" data-k="rf${i}" aria-pressed="${!!x.r}">Reinforced</button>` : ''}${bIc('fechar', `Remove ${u.n}`, 'mu-tirar', `data-i="${i}"`)}</div>`; }).join('') || '<p class="linha mut">No units yet.</p>'}<button class="mais" data-a="mu-juntar">${ic('mais')}Add unit</button></div>
    <div class="acoes"><button class="b f" data-a="fechar">View match-up</button><button class="b p" data-a="mu-apagar">Delete opponent</button></div>`;
}
