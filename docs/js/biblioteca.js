// Regras: consultar qualquer fação, unidade ou regra sem precisar de uma lista. Só texto oficial.
import * as T from './textos.js';
import { esc, ic, CORES, emb, tile, topo, raizTopo, habilidade, avisoTextos, formatar, mini, papel as papelDe, WAHA } from './ui.js';
import { mapa } from './planos.js';

const ALIANCAS = ['Order', 'Chaos', 'Death', 'Destruction'], PAPEIS = ['Hero', 'Infantry', 'Cavalry', 'Beast', 'Monster', 'War Machine'];
const PLURAL = { Hero: 'Heroes', Infantry: 'Infantry', Cavalry: 'Cavalry', Beast: 'Beasts', Monster: 'Monsters', 'War Machine': 'War Machines' };
const nm = s => String(s || '').toLowerCase().replace(/’/g, "'"), sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
export const PAGINAS = { core: 'Core rules', planos: 'Battleplans', cartas: 'Battle tactics', ror: 'Regiments of Renown', mani: 'Manifestations' };

const linhaU = (ix, u, fac) => `<div class="un"><button data-a="ver-unidade" data-u="${u.id}"><b class="nm">${esc(u.n)}</b>${fac ? `<small class="mut">${esc(ix.f.get(u.f).n)}</small>` : ''}${mini(u)}</button><span class="n pts">${u.c || ''}</span></div>`;
const dobra = (t, sub, c, aberta) => `<details${aberta ? ' open' : ''}><summary><span>${esc(t)}${sub ? ` <small class="mut">${sub}</small>` : ''}</span>${ic('seta')}</summary><div>${c}</div></details>`;
const regras = (ix, ids, liga) => `<div>${(ids || []).map(i => habilidade(ix, i, { liga })).join('')}</div>`;

export function procurar(ix, q) {
  const t = nm(q).trim(); if (t.length < 2) return '';
  const us = ix.D.u.filter(u => nm(u.n).includes(t)).sort((a, b) => nm(b.n).startsWith(t) - nm(a.n).startsWith(t) || a.n.localeCompare(b.n)), fs = ix.D.fac.filter(f => nm(f.n).includes(t)), rs = ix.D.ror.filter(r => nm(r.n).includes(t));
  const vistas = new Set(), hs = Object.entries(ix.D.hab).map(([i, h]) => [i, nm(h[0]).includes(t) ? 0 : nm(T.texto(i)).includes(t) ? 1 : 2]).filter(([i, p]) => { const k = ix.D.hab[i][0] + (T.texto(i) || ''); return p < 2 && !vistas.has(k) && vistas.add(k); }).sort((a, b) => a[1] - b[1]);
  if (!us.length && !fs.length && !rs.length && !hs.length) return '<p class="mut">Nothing found. Try a shorter word.</p>';
  return `${fs.length ? `<div class="fxs">${fs.map(f => azulejo(f)).join('')}</div>` : ''}${us.length ? sec('Warscrolls', `<div class="grupo">${us.slice(0, 25).map(u => linhaU(ix, u, 1)).join('')}</div>`, us.length > 25 ? `First 25 of ${us.length}` : us.length) : ''}
    ${rs.length ? sec('Regiments of Renown', rs.map(r => regimento(ix, r)).join('')) : ''}${hs.length ? sec('Abilities', `<div>${hs.slice(0, 20).map(([i]) => habilidade(ix, i)).join('')}</div>`, hs.length > 20 ? `First 20 of ${hs.length}` : hs.length) : ''}`;
}
const azulejo = (f, x = '') => `<button class="fx" style="--f:${CORES[f.id]}" data-a="rg-ir" data-v="${f.id}">${emb(f.id)}<b>${esc(f.n)}</b>${x}</button>`;
const compor = r => r.comp.map(c => `${c[1] > 1 ? `${c[1]}× ` : ''}${c[0]}${c[3] > 1 ? ` ×${c[3]}` : ''}`).join(', ');
const regimento = (ix, r) => dobra(r.n, `${r.c} pts`, `<p class="mut nt">${esc(compor(r))}.<br>For ${esc(r.f.map(f => ix.f.get(f).n).join(', '))}.${r.leg ? ' Legends in June 2027.' : ''}</p><div class="acoes" style="margin-bottom:10px">${[...new Set(r.comp.map(c => c[2]).filter(Boolean))].map(i => `<button class="tira" data-a="ver-unidade" data-u="${i}">${esc(ix.u.get(i)?.n || 'Warscroll')}</button>`).join('')}</div>${regras(ix, r.h, `${WAHA}factions/${r.lk}`)}`);

export function inicio(ix, q = '') {
  return `<main class="col editor raizm"><div>${raizTopo('Rules')}<label class="lup">${ic('lupa')}<input class="proc" id="qg" type="search" value="${esc(q)}" placeholder="Search any unit, ability or rule" aria-label="Search all rules" autocomplete="off" data-1p-ignore data-lpignore="true"></label></div>
    <div id="rg-a" class="editor" style="padding:0"${q.trim().length > 1 ? '' : ' hidden'}>${procurar(ix, q)}</div>
    <div id="rg-b" class="editor" style="padding:0"${q.trim().length > 1 ? ' hidden' : ''}>${avisoTextos()}<div class="rap">${[['core', 'pergaminho', 'Commands, basic abilities and season'], ['planos', 'mapa', 'Maps, scoring and twists'], ['cartas', 'certo', 'All cards and their three steps'], ['ror', 'pessoas', 'Units, points and abilities'], ['mani', 'chama', 'Characteristics and abilities']].map(([k, i, d]) => `<button class="ac" data-a="rg-ir" data-v="${k}" title="${d}"><i class="qi">${ic(i)}</i><b>${PAGINAS[k]}</b></button>`).join('')}</div>
    ${ALIANCAS.map(a => sec(a, `<div class="fxs">${ix.D.fac.filter(f => f.a === a).sort((x, y) => x.n.localeCompare(y.n)).map(f => azulejo(f)).join('')}</div>`)).join('')}</div></main>`;
}
export function facao(ix, f, tab, papel = '') {
  const F = ix.f.get(f), us = ix.D.u.filter(u => u.f === f && u.c && !u.ar).sort((a, b) => a.n.localeCompare(b.n)), liga = `${WAHA}factions/${F.slug}/`, ps = PAPEIS.filter(p => us.some(u => papelDe(u) === p));
  const tabs = `<div class="duplo claro" role="tablist">${[['u', 'Warscrolls'], ['r', 'Army rules']].map(([k, n]) => `<button role="tab" data-a="rg-tab" data-v="${k}" aria-selected="${tab === k}">${n}</button>`).join('')}</div>`;
  const melh = F.tab.map(t => dobra(`${{ 'traço': 'Heroic traits', artefacto: 'Artefacts of power' }[t.t] || t.t}: ${t.n}`, '', t.i.map(i => `${i[1] ? `<p class="mut nt">${esc(i[0])}, ${i[1]} pts</p>` : ''}${regras(ix, i[2], liga)}`).join('<div style="height:10px"></div>'))).join('');
  const bloco = (t, l, k = 2) => l?.length ? sec(t, l.map(x => dobra(x[0], x[1] ? `${x[1]} pts` : '', regras(ix, x[k], liga))).join('')) : '';
  return `${topo(F.n, 'rg-volta', { f, gr: 1, sub: `${F.a}, ${us.length} warscrolls` })}<main class="col editor">${tabs}${tab === 'u' ? `${ps.length > 1 ? `<div class="tiras">${['', ...ps].map(p => `<button class="tira" data-a="rg-papel" data-p="${p}" aria-pressed="${p === papel}">${p ? PLURAL[p] : 'All'}</button>`).join('')}</div>` : ''}${ps.filter(p => !papel || p === papel).map(p => { const l = us.filter(u => papelDe(u) === p); return sec(PLURAL[p], `<div class="grupo">${l.map(u => linhaU(ix, u)).join('')}</div>`, l.length); }).join('')}`
    : `${avisoTextos()}${sec('Battle traits', `${T.intro(f) ? `<div class="hab"><div class="co">${formatar(T.intro(f))}</div></div><div style="height:10px"></div>` : ''}${regras(ix, F.h, liga)}`)}${bloco('Battle formations', F.form)}${melh ? sec('Enhancements', melh) : ''}${bloco('Spell lores', F.mag)}${bloco('Prayer lores', F.ora)}${bloco('Manifestation lores', F.man)}${bloco('Faction terrain', F.terr, 3)}${F.aor.length ? sec('Armies of Renown', F.aor.map(a => dobra(a.n, '', regras(ix, a.h, liga))).join('')) : ''}`}</main>`;
}
export function pagina(ix, k) {
  const D = ix.D, c = k === 'core' ? sec('Commands', regras(ix, D.core.comandos)) + sec('2026-27 season', regras(ix, D.core.epoca)) + sec('Basic abilities', regras(ix, D.core.base))
    : k === 'planos' ? `<div>${D.planos.map(([n, h]) => dobra(n, '', `${mapa(n, 'A')}<p class="mut nt"><span class="leg eu"></span>Attacker <span class="leg el"></span>Defender <span class="leg pp"></span>Place of Power</p>${T.plano(n) ? `<div class="hab"><div class="co">${formatar(T.plano(n))}</div></div><div style="height:10px"></div>` : ''}${regras(ix, h)}`)).join('')}</div>`
    : k === 'cartas' ? D.cartas.map(([n, ps]) => sec(esc(n), `${T.cartaAntes(n) ? `<div class="grupo cruz" style="margin-bottom:10px">${formatar(T.cartaAntes(n))}</div>` : ''}<div class="grupo pas2">${ps.map(([t, x], i) => `<div><i>${i + 1}</i><span><b>${t}: ${esc(x)}</b>${T.carta(n, i) ? `<p style="white-space:pre-line">${esc(T.carta(n, i))}</p>` : ''}</span></div>`).join('')}</div>`)).join('')
    : k === 'ror' ? `<div>${[...D.ror].sort((a, b) => a.n.localeCompare(b.n)).map(r => regimento(ix, r)).join('')}</div>`
    : [...new Map(Object.entries(D.mani).map(([c, m]) => [m.n, [c.split('|')[0], m]])).values()].reduce((g, [f, m]) => { const x = g.find(y => y[0] === f); if (x) x[1].push(m); else g.push([f, [m]]); return g; }, []).map(([f, l]) => sec(esc(ix.f.get(f)?.n || 'Universal'), `<div class="grupo">${l.map(m => `<button class="linha" data-a="ver-mani" data-m="${esc(m.n)}"><span><b>${esc(m.n)}</b>${mini({ s: [m.s[0], m.s[1], '', m.s[3], m.s[4]] })}</span>${ic('seta')}</button>`).join('')}</div>`)).join('');
  return `${topo(PAGINAS[k], 'rg-volta')}<main class="col editor">${avisoTextos()}${c}</main>`;
}
