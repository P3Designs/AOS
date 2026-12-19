// Match-ups: cruza as unidades de duas listas com a calculadora de dano.
// Só mede dano e resistência. Objetivos, alcance, feitiços e habilidades ficam de fora.
import * as R from './regras.js';
import * as B from './batalha.js';
import * as X from './dano.js';
import { esc, ic, bIc } from './ui.js';

// ---------- forças ----------
/** Reparte o custo de um Regiment of Renown pelas unidades dele. */
function reparte(ix, r) {
  const l = r.comp.flatMap(([, q, id, m]) => ix.u.has(id) ? Array(q).fill({ u: id, m }) : []), peso = x => ix.u.get(x.u).c || 100, t = l.reduce((s, x) => s + peso(x), 0);
  return l.map(x => ({ u: x.u, ...(x.m !== ix.u.get(x.u).t ? { tot: x.m } : {}), pts: Math.round(r.c * peso(x) / t), ror: r.id }));
}
/** Unidades de uma lista do jogador, na forma simples {u, r, tot, pts}. */
export function deLista(ix, L) {
  const r = L.ror && ix.ror.get(L.ror);
  return [...R.entradas(L).filter(x => ix.u.has(x.e.u)).map(x => ({ u: x.e.u, ...(x.e.r ? { r: 1 } : {}) })), ...(r ? reparte(ix, r) : [])];
}
const custo = (ix, x) => x.pts ?? ix.u.get(x.u).c * (x.r ? 2 : 1);
export const total = (ix, us) => us.reduce((s, x) => s + custo(ix, x), 0);
/** Junta as unidades iguais. */
export function agrupar(ix, us) {
  const m = new Map();
  for (const x of us) { const k = `${x.u}|${x.r || ''}|${x.tot || ''}`; if (!m.has(k)) m.set(k, { k, u: ix.u.get(x.u), r: x.r, tot: x.tot, pts: custo(ix, x), q: 0 }); m.get(k).q++; }
  return [...m.values()].sort((a, b) => b.pts - a.pts || a.u.n.localeCompare(b.u.n));
}

// ---------- ler uma lista colada ----------
const nm = s => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[‑–—]/g, '-').replace(/\s+/g, ' ').trim();
/** Lê texto de outra app. Devolve {f, us, falhas}. */
export function ler(ix, texto) {
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean), nomes = new Map();
  for (const u of ix.D.u) { const k = nm(u.n); if (!nomes.has(k)) nomes.set(k, []); nomes.get(k).push(u); }
  const rors = new Map(ix.D.ror.map(r => [nm(r.n), r])), facs = ix.D.fac.map(f => [nm(f.n), f.id]);
  const limpa = l => { const pts = +(l.match(/[([]\s*(\d+)\s*(?:pts|points|pontos)?\s*[)\]]/i)?.[1] || l.match(/[-:,]\s*(\d+)\s*(?:pts|points|pontos)/i)?.[1] || 0);
    let t = nm(l).replace(/^[•*·▪◦+>-]+\s*/, '').replace(/\s*[([][^)\]]*[)\]]/g, m => /\(\d models?\)/.test(m) ? m : '').replace(/\s*[-:,]?\s*\d+\s*(pts|points|pontos)\b.*$/, '').trim();
    const a = t.match(/^(\d+)\s*x?\s+(.+)$/), b = t.match(/^(.+?)\s*[x×]\s*(\d+)$/); return { pts, t, n: a ? +a[1] : b ? +b[2] : 0, s: a ? a[2] : b ? b[1] : t }; };
  const L = linhas.map(l => ({ l, ...limpa(l) })), topo = nm(linhas.slice(0, 12).join(' \n '));
  const ach = x => nomes.get(x.t) || nomes.get(x.s) || nomes.get(x.s.replace(/s$/, '')) || null;
  // a fação: a que aparece no texto, ou a que tem mais unidades
  let f = facs.find(([n]) => L.some(x => x.t === n || x.t.startsWith(n + ',') || x.t.endsWith(': ' + n)))?.[1] || facs.find(([n]) => topo.includes(n))?.[1];
  if (!f) { const c = {}; for (const x of L) for (const u of ach(x) || []) c[u.f] = (c[u.f] || 0) + 1; f = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || null; }
  const us = [], falhas = []; let ult = null, rr = null;
  const fimRor = () => { if (rr && !rr.tem) us.push(...reparte(ix, rr.r)); else if (rr) { const t = rr.us.reduce((s, x) => s + (ix.u.get(x.u).c || 100), 0); for (const x of rr.us) x.pts = Math.round(rr.r.c * (ix.u.get(x.u).c || 100) / t); } rr = null; };
  for (const x of L) {
    const chave = x.t.replace(/^regiments? of renown\s*:?\s*/, ''), r = rors.get(chave);
    if (r && (!ach(x) || x.pts === r.c)) { fimRor(); rr = { r, us: [], tem: 0 }; ult = null; continue; }
    if (/^(general'?s regiment|regiment \d|auxiliary|faction terrain|regiment of renown)/.test(x.t) && !/^regiment of renown/.test(x.t)) { fimRor(); ult = null; continue; }
    if (/\breinforced\b|\breforçada\b/i.test(x.l) && !ach(x)) { if (ult && ix.u.get(ult.u).ref) ult.r = 1; continue; }
    const c = ach(x);
    if (!c) { if (x.pts && !/\/|\btotal\b|lore|formation|terrain|regiment|manifestation|drops|^[•*·-]/i.test(x.l) && !facs.some(([n]) => x.t.includes(n)) && x.pts < 1000) falhas.push(x.l.slice(0, 80)); continue; }
    const doRor = rr && rr.r.comp.some(k => c.some(u => u.id === k[2])), u = (doRor && c.find(u => rr.r.comp.some(k => k[2] === u.id))) || c.find(u => u.f === f) || c[0];
    let q = 1, re = /\breinforced\b|\breforçada\b/i.test(x.l) || (u.ref && u.c && x.pts === u.c * 2);
    if (x.n) { if (u.ref && x.n === u.t * 2 && (re || u.t > 1)) re = true; else if (x.n !== u.t) q = Math.min(10, x.n); }
    for (let i = 0; i < q; i++) { ult = { u: u.id, ...(re && u.ref ? { r: 1 } : {}) }; if (doRor) { rr.us.push(ult); rr.tem = 1; } us.push(ult); }
  }
  fimRor();
  return { f, us: us.slice(0, 60), falhas: [...new Set(falhas)].slice(0, 12) };
}
/** Aceita só a forma esperada: vem do armazenamento do browser. */
export const sanear = (ix, l) => (Array.isArray(l) ? l : []).filter(a => a && typeof a.id === 'string' && Array.isArray(a.us)).slice(0, 60)
  .map(a => ({ id: a.id, nome: String(a.nome || '').slice(0, 80), f: ix.f.has(a.f) ? a.f : null, us: a.us.filter(x => x && ix.u.has(x.u)).slice(0, 60).map(x => ({ u: x.u, ...(x.r ? { r: 1 } : {}), ...(x.tot > 0 ? { tot: +x.tot } : {}), ...(x.pts >= 0 ? { pts: +x.pts } : {}), ...(ix.ror.has(x.ror) ? { ror: x.ror } : {}) })) }));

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
export function analisar(ix, meus, deles) {
  const M = agrupar(ix, meus), E = agrupar(ix, deles);
  const eu = M.map(x => E.map(y => turno(x, y))), ele = E.map(y => M.map(x => turno(y, x)));
  const troca = (x, y, g, G) => { const volta = golpe(y, x, 'combate', 0); return G.frac * y.pts - fracao(volta.pmf, volta.max) * G.viva * x.pts; };
  const saldo = M.map((x, i) => E.map((y, j) => troca(x, y, null, eu[i][j])));
  const ptsE = E.reduce((s, y) => s + y.pts * y.q, 0), ptsM = M.reduce((s, x) => s + x.pts * x.q, 0);
  // pontos destruídos por cada 100 que atacam, contra um alvo médio da outra lista
  const ritmo = (A, D, G, pA, pD) => pA && pD ? A.reduce((s, x, i) => s + x.q * D.reduce((z, y, j) => z + G[i][j].frac * y.pts * (y.pts * y.q / pD), 0), 0) / pA * 100 : 0;
  const rm = ritmo(M, E, eu, ptsM, ptsE), re = ritmo(E, M, ele, ptsE, ptsM), razao = re ? rm / re : rm ? 9 : 1;
  const melhor = (l, v) => l.map((_, i) => i).sort((a, b) => v(b) - v(a));
  const ameacas = E.map((y, j) => ({ j, perigo: M.reduce((s, x, i) => s + x.q * ele[j][i].frac * x.pts, 0) / M.reduce((s, x) => s + x.q, 0),
    resposta: melhor(M, i => saldo[i][j])[0], vitima: melhor(M, i => ele[j][i].frac)[0] })).sort((a, b) => b.perigo - a.perigo);
  const minhas = M.map((x, i) => { const o = melhor(E, j => saldo[i][j]); return { i, alvos: o.slice(0, 2).filter((j, k) => !k || saldo[i][j] > 0), foge: melhor(E, j => ele[j][i].frac)[0] }; });
  return { M, E, eu, ele, saldo, rm, re, razao, ameacas, minhas, ptsM, ptsE, nota: razao >= 1.25 ? 2 : razao > .8 ? 1 : 0 };
}

// ---------- ecrã ----------
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const NOTA = [['Desfavorável no dano', 'mau'], ['Equilibrado no dano', ''], ['Favorável no dano', 'bom']];
const nomeDe = x => `${x.q > 1 ? `${x.q}× ` : ''}${x.u.n}`;
const par = (i, j, lado, txt) => `<button class="par" data-a="mu-par" data-i="${i}" data-j="${j}" data-l="${lado}">${txt}</button>`;

export function ecra(ix, L, adv, r, vista) {
  const topo = `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Voltar à lista', 'mu-sair')}<h1 class="tit">Match-up</h1></div></div></header>`;
  const quem = `<div class="grupo"><div class="linha"><span><small>A tua lista</small><b>${esc(L.nome || 'Lista sem nome')}</b></span><span class="n">${total(ix, deLista(ix, L))}</span></div><button class="linha${adv ? '' : ' por'}" data-a="mu-escolher" data-k="adv"><span><small>Adversário${adv?.f ? `, ${esc(ix.f.get(adv.f).n)}` : ''}</small><b>${esc(adv ? adv.nome || 'Sem nome' : 'Escolher lista')}</b></span>${adv ? `<span class="n">${total(ix, adv.us)}</span>` : ''}${ic('seta')}</button>${adv && !adv.minha ? `<button class="mais" data-a="mu-editar">Ver e corrigir unidades do adversário</button>` : ''}</div>`;
  if (!r) return `${topo}<main class="col editor">${quem}<p class="mut">${adv ? 'Uma das listas ainda não tem unidades.' : 'Escolhe uma das tuas listas ou cola o texto da lista do adversário. A app cruza as unidades todas e mostra ameaças, bons alvos e trocas a evitar.'}</p></main>`;
  const n = NOTA[r.nota], p = x => X.pct(x), v = vista === 'ele', mx = Math.max(r.rm, r.re, 1);
  return `${topo}<main class="col editor">${quem}
    ${sec('Resumo', `<div class="grupo probs"><p class="nota-mu ${n[1]}">${n[0]}</p>${[['A tua lista', r.rm], ['Adversário', r.re]].map(([t, x]) => `<div class="prob"><span>${t}</span><i><u style="width:${x / mx * 100}%"></u></i><b>${Math.round(x)}</b></div>`).join('')}</div><p class="mut nt">Pontos destruídos, em média, por cada 100 pontos que atacam. Cada unidade dispara, faz charge e luta, com todas as miniaturas. Não conta objetivos, alcance, movimento, feitiços nem habilidades das unidades.</p>`)}
    ${sec('Maiores ameaças', `<div class="grupo">${r.ameacas.slice(0, 5).map(a => { const y = r.E[a.j], s = r.saldo[a.resposta][a.j], G = r.eu[a.resposta][a.j]; return `<div class="cruz"><b>${esc(nomeDe(y))}</b><p>Quem mais arrisca: ${par(a.vitima, a.j, 'ele', esc(r.M[a.vitima].u.n))}, que perde ${p(r.ele[a.j][a.vitima].frac)} do Health${r.ele[a.j][a.vitima].destroi >= .05 ? ` e morre ${p(r.ele[a.j][a.vitima].destroi)} das vezes` : ''}.</p><p>${s > 0 ? 'Melhor resposta' : 'Resposta menos má'}: ${par(a.resposta, a.j, 'eu', esc(r.M[a.resposta].u.n))}, que tira ${p(G.frac)} do Health${G.destroi >= .05 ? ` e destrói ${p(G.destroi)} das vezes` : ''}.</p></div>`; }).join('')}</div>`)}
    ${sec('As tuas unidades', `<div class="grupo">${r.minhas.map(m => `<div class="cruz"><b>${esc(nomeDe(r.M[m.i]))}</b><p>${r.saldo[m.i][m.alvos[0]] > 0 ? 'Ataca' : 'Sem trocas boas. A menos má é'} ${m.alvos.map(j => `${par(m.i, j, 'eu', esc(r.E[j].u.n))} (${p(r.eu[m.i][j].frac)})`).join(' ou ')}.</p><p>${r.ele[m.foge][m.i].frac >= .1 ? `Cuidado com ${par(m.i, m.foge, 'ele', esc(r.E[m.foge].u.n))} (${p(r.ele[m.foge][m.i].frac)}).` : 'Nenhuma unidade deles a ameaça a sério sozinha.'}</p></div>`).join('')}</div><p class="mut nt">Os alvos têm em conta os pontos que destróis e os que perdes na resposta. A percentagem é a parte do Health que se perde em média.</p>`)}
    ${sec('Todos contra todos', `<div class="duplo claro" role="group" aria-label="Quem ataca">${[['eu', 'Eu ataco'], ['ele', 'Ele ataca']].map(([k, t]) => `<button data-a="mu-vista" data-v="${k}" data-k="mv${k}" aria-pressed="${(vista || 'eu') === k}">${t}</button>`).join('')}</div>
      <div class="grelha" tabindex="0" role="region" aria-label="Tabela de todas as unidades"><table><thead><tr><th>${v ? 'Quem leva' : 'Quem ataca'}</th>${r.E.map(y => `<th scope="col">${esc(nomeDe(y))}</th>`).join('')}</tr></thead><tbody>${r.M.map((x, i) => `<tr><th scope="row">${esc(nomeDe(x))}</th>${r.E.map((y, j) => { const g = v ? r.ele[j][i] : r.eu[i][j]; return `<td style="--q:${Math.round(g.frac * 60)}%;--t:var(--${v ? 'mau' : 'bom'})"><button data-a="mu-par" data-i="${i}" data-j="${j}" data-l="${v ? 'ele' : 'eu'}">${p(g.frac)}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="mut nt">Parte do Health do alvo que se perde num turno. Toca num valor para o abrires na calculadora.</p>`)}
  </main>`;
}

/** Conteúdo da folha que mostra o que foi lido. */
export function folhaAdv(ix, a, falhas = []) {
  return `<input class="proc" id="adv-nome" style="background:var(--card)" value="${esc(a.nome)}" placeholder="Nome do adversário" aria-label="Nome do adversário" maxlength="80">
    ${falhas.length ? `<div class="nota"><b>Não reconheci estas linhas. Junta as unidades à mão se fizerem falta.</b><ul>${falhas.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <div class="grupo">${a.us.map((x, i) => { const u = ix.u.get(x.u); return `<div class="troca"><span><b>${esc(u.n)}</b><small>${custo(ix, x)} pts${x.r ? `, reforçada (${u.t * 2})` : ''}${x.ror ? ', Regiment of Renown' : ''}</small></span>${u.ref && !x.ror && !x.tot ? `<button class="tira" data-a="mu-reforcar" data-i="${i}" data-k="rf${i}" aria-pressed="${!!x.r}">Reforçada</button>` : ''}${bIc('fechar', `Tirar ${u.n}`, 'mu-tirar', `data-i="${i}"`)}</div>`; }).join('') || '<p class="linha mut">Ainda sem unidades.</p>'}<button class="mais" data-a="mu-juntar">${ic('mais')}Juntar unidade</button></div>
    <div class="acoes"><button class="b f" data-a="fechar">Ver match-up</button><button class="b p" data-a="mu-apagar">Apagar adversário</button></div>`;
}
