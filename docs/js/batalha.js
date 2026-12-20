// Modo de batalha: que regras interessam agora. A parte de cima são funções puras, com testes.
import * as R from './regras.js';
import * as E from './efeitos.js';
import { esc, ic, bIc, habilidade, avisoTextos, ligaUnidade, WAHA, formatar } from './ui.js';
import * as T from './textos.js';

export const FASES = [['deploy', 'Deployment'], ['ronda', 'Round'], ['turno', 'Turn'], ['heroi', 'Hero'], ['movimento', 'Movement'], ['tiro', 'Shooting'], ['investida', 'Charge'], ['combate', 'Combat'], ['fim', 'End']];
const COR = { deploy: 'geral', ronda: 'geral', turno: 'geral' };
const ING = { Hero: 'heroi', Movement: 'movimento', Shooting: 'tiro', Charge: 'investida', Combat: 'combate' };

export const nova = L => ({ v: 1, ronda: 1, fase: 0, metade: 0, meu: true, primeiro: 'eu', usados: {}, vida: {}, pv: Array.from({ length: 5 }, () => [0, 0]), pc: [4, 4], furia: [1, 1], dados: 0, plano: null, tact: {}, vista: 'fases', passivas: true });

/** Em que fases aparece uma habilidade e de quem é o turno. */
export function quandoSeUsa(h) {
  const q = h[1], m = [...q.matchAll(/(Hero|Movement|Shooting|Charge|Combat) Phase/g)], reacao = /Reaction/.test(q);
  let fases;
  if (/Deployment Phase/.test(q)) fases = ['deploy'];
  else if (/Start of (First )?Battle Round/i.test(q)) fases = ['ronda'];
  else if (/Start of \w+ Turn/i.test(q)) fases = ['turno'];
  else if (m.length) fases = [...new Set(m.map(x => ING[x[1]]))];
  else if (/End of/i.test(q)) fases = ['fim'];
  else if (h[2] === 'defesa') fases = ['tiro', 'combate'];
  else if (h[0] === 'All-Out Attack') fases = ['tiro', 'combate'];
  else fases = h[2] === 'geral' ? ['sempre'] : [h[2]];
  const lado = reacao ? null : /\bYour (Hero|Movement|Shooting|Charge|Combat|Turn)/i.test(q) ? 'eu' : /\bEnemy (Hero|Movement|Shooting|Charge|Combat|Turn)/i.test(q) ? 'ele' : null;
  const passiva = /^Passive/.test(q);
  const vezes = passiva ? null : /Once Per Battle Round/i.test(q) ? 'ronda' : /Once Per Battle/i.test(q) ? 'batalha' : /Once Per Turn/i.test(q) ? 'turno' : 'fase';
  return { fases, lado, passiva, vezes, exercito: /\(Army/i.test(q) };
}
export function serveAgora(h, B) {
  const q = quandoSeUsa(h), f = FASES[B.fase][0];
  return q.fases.includes(f) && (!q.lado || (q.lado === 'eu') === B.meu);
}

const carimbo = B => `${B.ronda}.${B.metade}.${FASES[B.fase][0]}`;
export function gastas(B, chave, vezes) {
  const [r, m, f] = carimbo(B).split('.');
  return (B.usados[chave] || []).filter(c => { const [a, b, d] = c.split('.'); return vezes === 'batalha' || a === r && (vezes === 'ronda' || b === m && (vezes === 'turno' || d === f)); }).length;
}
export function marcar(B, chave, vezes, max) {
  const n = gastas(B, chave, vezes), l = B.usados[chave] || [];
  if (n < max) B.usados[chave] = [...l, carimbo(B)];
  else { const B1 = { ...B, usados: {} }; B.usados[chave] = l.filter(c => { B1.usados = { x: [c] }; return !gastas(B1, 'x', vezes); }); }
}

export function seguinte(B, pcInicial = 4) {
  const f = FASES[B.fase][0];
  if (f === 'ronda') { (B.prims ||= [])[B.ronda - 1] = B.primeiro; B.fase++; B.metade = 0; B.meu = B.primeiro === 'eu'; }
  else if (f !== 'fim') B.fase++;
  else if (!B.metade) { B.metade = 1; B.meu = !B.meu; B.fase = 2; }
  else if (B.ronda < 5) { B.ronda++; B.fase = 1; B.metade = 0; B.pc = [4, 4]; }
  else return false;
  if (f === 'deploy') B.pc = [pcInicial, 4];
  return true;
}
export function anterior(B) {
  const f = FASES[B.fase][0];
  if (f === 'deploy') return false;
  if (f === 'turno' && B.metade) { B.metade = 0; B.meu = !B.meu; B.fase = 8; }
  else if (f === 'ronda' && B.ronda > 1) { B.ronda--; B.metade = 1; B.fase = 8; B.meu = !B.meu; }
  else B.fase--;
  return true;
}

/** Unidades em jogo, com chave própria para dano e baixas. */
export function emJogo(ix, L) {
  const r = R.entradas(L).map(x => ({ c: `${x.reg}:${x.heroi ? 'h' : x.j}`, u: ix.u.get(x.e.u), e: x.e })).filter(x => x.u);
  for (const x of r) if (x.e.m?.length) { x.ms = E.melhorias(ix, L, x.e); x.hv = E.vida(ix, x.u, x.ms); }
  const ror = L.ror && ix.ror.get(L.ror);
  if (ror) ror.comp.forEach(([, q, id, m], i) => { const u = ix.u.get(id); for (let k = 0; u && k < q; k++) { const ms = (ror.h || []).filter(i => ix.D.ef?.[u.f]?.h[i]); r.push({ c: `r:${i}.${k}`, u, e: { u: u.id }, ror: 1, m, ms, hv: E.vida(ix, u, ms) }); } });
  return r;
}
export const contexto = (ix, L) => E.contexto(ix, L, emJogo(ix, L).map(x => ({ u: x.u.id, ror: x.ror, m: x.ms })));
export const vidaMini = x => (parseInt(x.u.s[3]) || 1) + (x.hv || 0);
export const vidaMax = x => vidaMini(x) * (x.ror ? x.m : x.u.t * (x.e.r ? 2 : 1));
export const estaMorta = (B, x) => { const v = B.vida[x.c]; return v?.u === x.u.id && v.d >= vidaMax(x); };


/** Todas as regras da lista, por grupo. */
export function grupos(ix, L, B) {
  const F = R.base(ix, L), g = [], de = (l, n) => l?.find(x => x[0] === n)?.[2] || [];
  const add = (t, ids, x = {}) => ids?.length && g.push({ t, ids, n: 1, ...x });
  const site = `${WAHA}factions/${F.slug}/`;
  add(F.A?.n || F.n, F.h, { sub: 'Battle traits', liga: site });
  add(L.form, de(F.form, L.form), { sub: 'Battle formation', liga: site });
  const us = new Map();
  for (const x of emJogo(ix, L)) {
    if (B && estaMorta(B, x)) continue;
    const k = x.u.id; if (!us.has(k)) us.set(k, { t: x.u.n, u: x.u.id, n: 0, ids: [...(x.u.h || [])], liga: ligaUnidade(ix, x.u), extra: [] });
    const a = us.get(k); a.n++;
    for (const m of x.e.m || []) for (const i of R.tabela(ix, L, m[0])?.i.find(y => y[0] === m[1])?.[2] || []) { a.ids.push(i); a.extra.push(i); }
  }
  g.push(...[...us.values()].filter(x => x.ids.length));
  add(L.mag, de(F.mag, L.mag), { sub: 'Spell lore', liga: site });
  add(L.ora, de(F.ora, L.ora), { sub: 'Prayer lore', liga: site });
  const lm = R.manifestacoes(ix, L).find(x => x[0] === L.man), man = lm?.[2] || [];
  add(L.man, man, { sub: 'Manifestation lore', liga: site });
  for (const k of lm?.[3] || []) { const m = ix.D.mani[k]; if (m) add(m.n, m.h, { sub: 'Manifestation', liga: WAHA + m.lk, mani: m }); }
  add(L.terr, F.terr.find(x => x[0] === L.terr)?.[3], { sub: 'Faction terrain', liga: site });
  const r = L.ror && ix.ror.get(L.ror); if (r) add(r.n, r.h, { sub: 'Regiment of Renown', liga: `${WAHA}factions/${r.lk}` });
  if (B?.plano) add(B.plano, ix.D.planos.find(p => p[0] === B.plano)?.[1], { sub: 'Battleplan', comum: 1 });
  add('2026-27 season', ix.D.core.epoca, { sub: 'Season rules', comum: 1 });
  add('Commands', ix.D.core.comandos, { comum: 2, sub: '' });
  add('Basic abilities', ix.D.core.base, { comum: 2 });
  return g;
}
export const chaveUso = (g, id) => `${g.u || g.t}|${id}`;

function cartoes(ix, B, g, ids) {
  return ids.map(i => {
    const h = ix.D.hab[i], q = quandoSeUsa(h), max = q.exercito ? 1 : g.n, c = chaveUso(g, i);
    return habilidade(ix, i, { liga: g.liga, de: g.extra?.includes(i) ? 'This unit’s enhancement' : '', usar: !q.vezes || g.comum === 2 ? null : { chave: `${c}|${q.vezes}`, n: gastas(B, `${c}|${q.vezes}`, q.vezes), max } });
  }).join('');
}

function resumoFase(ix, L, B, f) {
  const us = [...new Map(emJogo(ix, L).filter(x => !estaMorta(B, x)).map(x => [x.u.id, x.u])).values()];
  const tab = (cab, lin) => lin ? `<section><h2>Quick reference</h2><div class="grupo"><table class="mini"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${lin}</tbody></table></div></section>` : '';
  const nome = u => `<button data-a="ver-unidade" data-u="${u.id}"><b>${esc(u.n)}</b></button>`;
  if (f === 'heroi') return tab(['Unit', 'Power level'], us.filter(u => u.k.some(k => /^(WIZARD|PRIEST)/.test(k))).map(u => `<tr><td>${nome(u)}</td><td>${esc(u.k.filter(k => /^(WIZARD|PRIEST)/.test(k)).map(k => k.replace('WIZARD', 'Wizard').replace('PRIEST', 'Priest')).join(', '))}</td></tr>`).join(''));
  if (f === 'movimento') return tab(['Unit', 'Move'], us.map(u => `<tr><td>${nome(u)}${u.ks.has('FLY') ? '<small>FLY</small>' : ''}</td><td>${esc(u.s[0] || '-')}</td></tr>`).join(''));
  if (f !== 'tiro' && f !== 'combate') return '';
  return tab(['Weapon', ...(f === 'tiro' ? ['Rng'] : []), 'Atk', 'Hit', 'Wnd', 'Rnd', 'Dmg'], us.flatMap(u => u.w.filter(w => !!w[1] === (f === 'tiro')).map((w, i) => `<tr><td>${i ? '' : nome(u)}<small>${esc(w[0])}${w[7] ? `. ${esc(w[7])}` : ''}</small></td>${(f === 'tiro' ? w.slice(1, 7) : w.slice(2, 7)).map(v => `<td>${esc(v || '-')}</td>`).join('')}</tr>`)).join(''));
}

function vistaFases(ix, L, B) {
  const f = FASES[B.fase][0], gs = grupos(ix, L, B), partes = [], comuns = [];
  for (const g of gs) {
    const ag = g.ids.filter(i => serveAgora(ix.D.hab[i], B)), at = ag.filter(i => !quandoSeUsa(ix.D.hab[i]).passiva), pa = B.passivas ? ag.filter(i => quandoSeUsa(ix.D.hab[i]).passiva) : [];
    const ids = [...at, ...pa]; if (!ids.length) continue;
    if (g.comum === 2) comuns.push(`<details${B.abertos?.[g.t] ? ' open' : ''} data-d="${esc(g.t)}"><summary><span>${esc(g.t)} <small class="mut">${ids.length}</small></span>${ic('seta')}</summary><div>${cartoes(ix, B, g, ids)}</div></details>`);
    else partes.push(`<section><h2>${g.u ? `<button data-a="ver-unidade" data-u="${g.u}">${esc(g.t)}</button>` : g.mani ? `<button data-a="ver-mani" data-m="${esc(g.mani.n)}">${esc(g.t)}</button>` : esc(g.t)}${g.n > 1 ? `<small>×${g.n}</small>` : g.sub ? `<small>${esc(g.sub)}</small>` : ''}</h2>${cartoes(ix, B, g, ids)}</section>`);
  }
  const sempre = B.passivas ? gs.flatMap(g => g.comum === 2 ? [] : g.ids.filter(i => quandoSeUsa(ix.D.hab[i]).fases[0] === 'sempre').map(i => habilidade(ix, i, { liga: g.liga, de: g.t }))) : [];
  if (sempre.length) comuns.unshift(`<details${B.abertos?.sempre ? ' open' : ''} data-d="sempre"><summary><span>Passive abilities <small class="mut">${sempre.length}</small></span>${ic('seta')}</summary><div>${sempre.join('')}</div></details>`);
  return `<main class="col campo">${avisoTextos()}
    <div class="acoes"><button class="tira" data-a="passivas" aria-pressed="${B.passivas}">Show passives</button><button class="tira" data-a="procurar-regra">Search rules</button></div>
    ${f === 'ronda' ? `<section><h2>Who takes the first turn this round?</h2><div class="acoes">${[['eu', 'Me'], ['ele', 'Opponent']].map(([k, n]) => `<button class="tira" data-a="primeiro" data-p="${k}" aria-pressed="${B.primeiro === k}">${n}</button>`).join('')}</div></section>` : ''}
    ${resumoFase(ix, L, B, f)}${partes.join('') || '<p class="mut">No rules specific to your list in this phase.</p>'}<section style="display:grid;gap:10px">${comuns.join('')}</section></main>`;
}

function vistaUnidades(ix, L, B) {
  const es = emJogo(ix, L), man = [...new Map(grupos(ix, L, B).filter(g => g.mani).map(g => [g.mani.n, g.mani])).values()];
  return `<main class="col campo"><section><h2>In play</h2><div class="grupo">${es.map(x => {
    const mx = vidaMax(x), d = Math.min(mx, B.vida[x.c]?.u === x.u.id ? B.vida[x.c].d : 0), hp = vidaMini(x), n = Math.ceil((mx - d) / hp), tot = mx / hp, rest = (mx - d) % hp;
    return `<div class="vida${d >= mx ? ' morta' : ''}"><div class="t"><button data-a="ver-unidade" data-u="${x.u.id}">${esc(x.u.n)}</button></div><div class="m"><i style="width:${(mx - d) / mx * 100}%"></i></div>
      <div class="passo"><span>${d >= mx ? 'Destroyed' : tot > 1 ? `${n} of ${tot} models${rest ? `, ${hp - rest} damage points` : ''}` : `${mx - d} of ${mx} Health`}</span><button data-a="dano" data-c="${x.c}" data-u="${x.u.id}" data-n="-1" aria-label="Heal 1 on ${esc(x.u.n)}"${d ? '' : ' disabled'}>−</button><b aria-label="Damage">${d}</b><button data-a="dano" data-c="${x.c}" data-u="${x.u.id}" data-n="1" aria-label="1 damage point on ${esc(x.u.n)}"${d >= mx ? ' disabled' : ''}>+</button></div></div>`;
  }).join('')}</div></section>
  ${man.length ? `<section><h2>Manifestations</h2><div class="grupo">${man.map(m => `<button class="linha" data-a="ver-mani" data-m="${esc(m.n)}"><span><b>${esc(m.n)}</b><small>Move ${esc(m.s[0])}, Health ${esc(m.s[3])}, banishment ${esc(m.s[2] || '-')}</small></span>${ic('seta')}</button>`).join('')}</div></section>` : ''}</main>`;
}

const passo = (a, v, rot, x = '') => `<div class="passo"><button data-a="${a}" data-n="-1" ${x} aria-label="Minus 1, ${rot}"${v <= 0 ? ' disabled' : ''}>−</button><b>${v}</b><button data-a="${a}" data-n="1" ${x} aria-label="Plus 1, ${rot}">+</button></div>`;
function vistaPlacar(ix, L, B) {
  const tac = [Object.values(B.tact).reduce((a, b) => a + b, 0) * 5, (B.te || 0) * 5], tot = i => B.pv.reduce((s, p) => s + p[i], 0) + tac[i], pl = B.plano && T.plano(B.plano);
  return `<main class="col campo"><section><h2>Victory points</h2><div class="grupo"><table class="mini pv"><thead><tr><th>Round</th><th>Eu</th><th>Opponent</th></tr></thead><tbody>${B.pv.map((p, r) => `<tr><td><b>${r + 1}</b></td>${[0, 1].map(i => `<td>${passo('pv', p[i], `round ${r + 1}, ${i ? 'opponent' : 'me'}`, `data-r="${r}" data-i="${i}"`)}</td>`).join('')}</tr>`).join('')}<tr><td><b>Tactics</b></td><td><b>${tac[0]}</b></td><td>${passo('te', B.te || 0, 'opponent’s battle tactics')}</td></tr></tbody><tfoot><tr><td>Total</td><td>${tot(0)}</td><td>${tot(1)}</td></tr></tfoot></table></div><p class="mut nt">In each round, enter only objective points. Your battle tactics are added when you mark them below. The opponent's are counted here, at 5 points each.</p></section>
  <section><h2>Resources</h2><div class="contas">${[['My command points', 'pc', 0, B.pc[0]], ['Opponent’s command points', 'pc', 1, B.pc[1]], ['My fury level', 'furia', 0, B.furia[0]], ['Opponent’s fury level', 'furia', 1, B.furia[1]], ['My rage dice', 'dados', 0, B.dados]].map(([n, a, i, v]) => `<div><span>${n}</span>${passo('conta', v, n, `data-k="${a}" data-i="${i}"`)}</div>`).join('')}</div></section>
  ${L.fases?.length ? `<section><h2>Great Plan</h2><div class="grupo passos">${L.fases.map(n => { const t = (T.intro(L.f) || '').match(new RegExp(`\\*\\*${n}:?\\*\\*:?([^\\n]*)`)); return `<button data-a="fase-feita" data-v="${esc(n)}" aria-pressed="${!!B.gp?.includes(n)}"><span class="cx">${ic('certo')}</span><span><b>${esc(n)}</b>${t ? `<small>${esc(t[1].replace(/\*\*/g, '').trim())}</small>` : ''}</span></button>`; }).join('')}</div></section>` : ''}
  <section><h2>Battle tactics</h2>${L.cartas.length ? L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), f = B.tact[c] || 0; return `<div class="grupo"><div class="cab"><span>${esc(c)}</span><span class="n">${f * 5} PV</span></div><div class="passos">${k[1].map(([t, n], i) => `<button data-a="tatica" data-c="${esc(c)}" data-i="${i}" aria-pressed="${i < f}"${i > f ? ' disabled' : ''}><span class="cx">${ic('certo')}</span><span><b>${t}: ${esc(n)}</b><small>${esc(T.carta(c, i) || '')}</small></span></button>`).join('')}</div></div>`; }).join('') : '<p class="mut">This list has no cards selected.</p>'}</section>
  <section><h2>Battleplan</h2><div class="grupo"><button class="linha" data-a="escolher-plano"><span><small>Battleplan for this game</small><b>${esc(B.plano || 'Choose')}</b></span>${ic('seta')}</button>${B.plano ? '<button class="mais" data-a="ver-plano">Map and analysis of this battleplan</button>' : ''}</div>${pl ? `<div class="hab" style="margin-top:10px"><div class="co">${formatar(pl)}</div></div>` : B.plano ? avisoTextos() : ''}</section>
  <button class="b f" data-a="terminar">Finish and save game</button><button class="b p" data-a="recomecar">Restart battle</button></main>`;
}

export function ecra(ix, L, B, jogadas = '') {
  const f = FASES[B.fase], fim = B.fase === 8 && B.metade === 1 && B.ronda === 5, prep = B.fase === 0;
  const prox = { ...B, pc: [...B.pc] }; seguinte(prox); const np = FASES[prox.fase][1];
  const rot = f[0] === 'fim' ? (B.metade ? `Round ${B.ronda + 1}` : prox.meu ? 'My turn' : 'Opponent’s turn') : np;
  return `<div class="jogo"><header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Leave battle mode', 'sair-batalha')}<h1>${esc(L.nome || 'Unnamed list')}</h1>${bIc('lupa', 'Search rules', 'procurar-regra')}</div>
    <div class="ronda"><b>${prep ? 'Deployment' : `Round ${B.ronda}`}</b>${B.fase > 1 ? `<div class="duplo" role="group" aria-label="Whose turn it is"><button data-a="lado" data-p="1" aria-pressed="${B.meu}">My turn</button><button data-a="lado" data-p="" aria-pressed="${!B.meu}">Opponent</button></div>` : ''}</div></div></header>
    <div class="cola"><div class="abas col" role="tablist">${[['fases', 'Phases'], ['jogadas', 'Plays'], ['unidades', 'Units'], ['placar', 'Score']].map(([k, n]) => `<button role="tab" data-a="vista" data-p="${k}" aria-selected="${B.vista === k}">${n}</button>`).join('')}</div>
    ${['fases', 'jogadas'].includes(B.vista) ? `<nav class="fases" aria-label="Phases">${FASES.map(([k, n], i) => `<button data-a="fase" data-i="${i}" style="--p:var(--${COR[k] || k})"${i === B.fase ? ' aria-current="step"' : ''}>${n}</button>`).join('')}</nav>` : ''}</div>
    ${B.vista === 'jogadas' ? jogadas : B.vista === 'unidades' ? vistaUnidades(ix, L, B) : B.vista === 'placar' ? vistaPlacar(ix, L, B) : vistaFases(ix, L, B)}
    ${['fases', 'jogadas'].includes(B.vista) ? `<div class="base"><div><button class="b" data-a="anterior" aria-label="Previous phase"${prep ? ' disabled' : ''}>${ic('volta')}</button><button class="b f l" data-a="${fim ? 'terminar' : 'seguinte'}">${fim ? 'Finish and save' : `Next: ${rot}`}</button></div></div>` : ''}</div>`;
}

export function procurar(ix, L, B, q) {
  const t = q.toLowerCase().replace(/’/g, "'").trim(), n = s => (s || '').toLowerCase().replace(/’/g, "'");
  if (t.length < 2) return '<p class="mut">Type at least 2 letters. Searches names and text.</p>';
  const r = grupos(ix, L, B).flatMap(g => g.ids.filter(i => n(ix.D.hab[i][0]).includes(t) || n(g.t).includes(t) || n(T.texto(i)).includes(t)).map(i => [n(ix.D.hab[i][0]).includes(t) ? 0 : 1, habilidade(ix, i, { liga: g.liga, de: g.t })]));
  return r.length ? `<div>${r.sort((a, b) => a[0] - b[0]).slice(0, 40).map(x => x[1]).join('')}</div>` : '<p class="mut">Nothing in your list matches that search.</p>';
}
