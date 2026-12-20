// Modo de batalha: que regras interessam agora. A parte de cima são funções puras, com testes.
import * as R from './regras.js';
import * as E from './efeitos.js';
import { esc, ic, bIc, habilidade, avisoTextos, ligaUnidade, WAHA, formatar, textoHab, tabelaArmas, COR as CORH } from './ui.js';
import * as T from './textos.js';

export const FASES = [['deploy', 'Deployment'], ['ronda', 'Round'], ['turno', 'Turn'], ['heroi', 'Hero'], ['movimento', 'Movement'], ['tiro', 'Shooting'], ['investida', 'Charge'], ['combate', 'Combat'], ['fim', 'End']];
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

export const carimbo = B => `${B.ronda}.${B.metade}.${FASES[B.fase][0]}`;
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

/** O que o botão Next faz. O início do turno não é um passo: as regras dele aparecem no topo da Hero phase. */
export function avancar(B, pc) { const r = seguinte(B, pc); if (FASES[B.fase][0] === 'turno') B.fase++; return r; }
export function recuar(B) { const r = anterior(B); if (FASES[B.fase][0] === 'turno') anterior(B); return r; }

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
/** A manifestation que este feitiço invoca, se for uma da lista. */
export const invoca = (ix, L, id) => { const n = ix.D.hab[id]?.[0].match(/^Summon (.+)/)?.[1]; return n && grupos(ix, L).find(g => g.mani?.n === n)?.mani.n; };
export const chaveUso = (g, id) => `${g.u || g.t}|${id}`;

const CURTO = { heroi: 'Hero', movimento: 'Move', tiro: 'Shoot', investida: 'Charge', combate: 'Combat', fim: 'End' };
const ICF = { heroi: 'coroa', movimento: 'mover', tiro: 'arco', investida: 'raio', combate: 'espadas', fim: 'bandeira' };
const FEZ = { movimento: 'Moved', tiro: 'Shot', investida: 'Charged', combate: 'Fought' };
const faseDe = B => FASES[B.fase][0];
/** Quando se usa, sem repetir a fase em que já estamos. */
const quando = t => /Reaction/.test(t) ? t : t.replace(/,?\s*(Your|Any|Enemy) (Hero|Movement|Shooting|Charge|Combat) Phase( or)?/g, '').replace(/,?\s*(Start|End) of (Any|Your|Enemy|Battle) ?(Turn|Round)?/g, '').replace(/^,\s*|,\s*$/g, '').trim();

/** Uma habilidade numa linha: abre o texto oficial com um toque e marca-se como usada sem abrir. */
function linhaHab(ix, B, g, i, o = {}) {
  const h = ix.D.hab[i], q = quandoSeUsa(h), max = q.exercito ? 1 : g.n, c = `${chaveUso(g, i)}|${q.vezes}`, cmd = g.t === 'Commands', custo = cmd && parseInt(h[3]) || 0;
  const n = q.vezes ? gastas(B, c, q.vezes) : 0, usada = !cmd && q.vezes && n >= max, ab = !!B.ab?.[`${g.t}|${i}`], sub = [o.de, quando(h[1])].filter(Boolean).join(' · ');
  const btn = cmd ? `<button class="gasta" data-a="comando" data-c="${esc(c)}" data-n="${custo}" data-h="${esc(h[0])}"${B.pc[0] < custo ? ' disabled' : ''}>${n ? `${ic('certo')}` : ''}${custo} CP</button>`
    : !q.vezes || g.comum === 2 ? '' : `<button class="feito" data-a="usar" data-c="${esc(c)}" data-m="${max}" aria-pressed="${!!usada}" aria-label="${esc(h[0])}: ${usada ? 'used' : 'mark as used'}">${max > 1 && n && !usada ? `<b>${n}/${max}</b>` : ic('certo')}</button>`;
  return `<div class="lh${usada ? ' usada' : ''}${q.passiva ? ' pas' : ''}" style="--p:var(--${CORH.has(h[2]) ? h[2] : 'geral'})"><div class="lt"><i class="pto"></i><button class="ab" data-a="abrir-hab" data-v="${esc(`${g.t}|${i}`)}" aria-expanded="${ab}"><b>${esc(h[0])}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>${!cmd && h[3] ? `<span class="val" aria-label="Value ${esc(h[3])}">${esc(h[3])}</span>` : ''}${btn}</div>${ab ? `<div class="lx">${textoHab(ix, i, g.liga)}</div>` : ''}</div>`;
}
const daFase = (ix, B, ids) => { const l = ids.filter(i => serveAgora(ix.D.hab[i], B)), p = i => quandoSeUsa(ix.D.hab[i]).passiva; return [...l.filter(i => !p(i)), ...l.filter(p)]; };

/** Vida que resta numa unidade, por extenso. */
function estado(B, x) {
  const mx = vidaMax(x), hp = vidaMini(x), d = Math.min(mx, B.vida[x.c]?.u === x.u.id ? B.vida[x.c].d : 0), resta = mx - d, tot = mx / hp, n = Math.ceil(resta / hp), ferida = resta % hp ? hp - resta % hp : 0;
  return { mx, hp, d, resta, tot, n, ferida, morta: !resta, txt: !resta ? 'Destroyed' : tot > 1 ? `${n} of ${tot} models${ferida ? `, ${ferida} damage` : ''}` : `${resta} of ${mx} Health`, curto: tot > 1 ? `${n}/${tot}` : `${resta}/${mx}` };
}
const chipVida = (B, x) => { const e = estado(B, x); return `<button class="hp${e.resta <= e.mx / 2 ? ' meia' : ''}" data-a="vida" data-c="${esc(x.c)}" aria-label="${esc(x.u.n)}: ${e.txt}. Tap to change"><i style="width:${e.resta / e.mx * 100}%"></i><b>${e.curto}</b><small>${e.tot > 1 ? 'models' : 'Health'}</small></button>`; };

/** Cartão de uma unidade nesta fase: estado, armas e habilidades juntos. */
function cartaoU(ix, B, g, xs) {
  const f = faseDe(B), u = xs[0].u, ids = daFase(ix, B, g.ids), minha = B.meu || f === 'combate', tique = minha && FEZ[f];
  const ws = f === 'tiro' && B.meu ? u.w.filter(w => w[1]) : f === 'combate' ? u.w.filter(w => !w[1]) : [];
  const mag = u.k.filter(k => /^(WIZARD|PRIEST)/.test(k)).map(k => k.replace('WIZARD', 'Wizard').replace('PRIEST', 'Priest')).join(', ');
  const serve = f === 'deploy' || f === 'ronda' ? ids.length : f === 'heroi' ? ids.length || B.meu && mag : f === 'movimento' || f === 'investida' ? B.meu || ids.length : f === 'tiro' || f === 'combate' ? ws.length || ids.length : ids.length;
  if (!serve) return '';
  const info = f === 'heroi' ? mag : f === 'movimento' || f === 'investida' ? `Move ${u.s[0] || '-'}${u.ks.has('FLY') ? ', Fly' : ''}` : f === 'tiro' || f === 'combate' ? `Save ${u.s[1] || '-'}${u.s[4] && u.s[4] !== '-' ? `, Ward ${u.s[4]}` : ''}` : '';
  const fez = x => tique && gastas(B, `feito:${x.c}|fase`, 'fase') > 0, todos = tique && xs.every(fez);
  return `<article class="cu${todos ? ' pronta' : ''}">${xs.map(x => `<div class="ch">${tique ? `<button class="feito" data-a="fez" data-c="${esc(x.c)}" aria-pressed="${fez(x)}" aria-label="${esc(u.n)}: ${FEZ[f].toLowerCase()}">${ic('certo')}</button>` : ''}<button class="cn" data-a="ver-unidade" data-u="${u.id}"><b>${esc(u.n)}</b><small>${esc([fez(x) ? FEZ[f] : info, x.ror ? 'Regiment of Renown' : ''].filter(Boolean).join(' · '))}</small></button>${chipVida(B, x)}</div>`).join('')}
    ${todos ? '' : (ws.length ? tabelaArmas(ws) : '') + ids.map(i => linhaHab(ix, B, g, i, { de: g.extra?.includes(i) ? 'Enhancement' : '' })).join('')}</article>`;
}

/** Linhas de pontuação do battleplan, com o texto oficial, as que valem nesta ronda. */
export const linhasPlano = (B, r) => (B.plano && T.plano(B.plano) || '').split('\n').map(t => t.match(/^• (.*?score (\d+) victory points?.*)$/i)).filter(Boolean).map((m, l) => ({ l, t: m[1].replace(/ {2,}/g, ' '), v: +m[2] })).filter(x => r > 1 ? !/^In the first battle round/i.test(x.t) : !/^From the second battle round/i.test(x.t));
/** Marca ou desmarca uma linha e acerta os pontos dessa ronda. */
export function pontuarLinha(B, r, i, l, v) { const k = `${r}.${i}`, a = B.mk?.[k] || [], tem = a.includes(l); B.mk = { ...B.mk, [k]: tem ? a.filter(x => x !== l) : [...a, l] }; B.pv[r][i] = Math.max(0, B.pv[r][i] + (tem ? -v : v)); }
const linhaP = (B, x, r, i) => { const s = !!B.mk?.[`${r}.${i}`]?.includes(x.l); return [s, `data-a="pl-linha" data-r="${r}" data-i="${i}" data-l="${x.l}" data-v="${x.v}" aria-pressed="${s}"`]; };
/** Pontuar sem sair da fase: aparece no fim de cada turno. */
function pontuar(ix, L, B) {
  const i = B.meu ? 0 : 1, r = B.ronda - 1;
  const tac = B.meu ? L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), q = B.tact[c] || 0, ja = q > 0 && B.trs?.[c]?.[q - 1] === B.ronda, n = ja ? q - 1 : q; return n > 2 ? '' : `<button class="tq" data-a="tatica" data-c="${esc(c)}" data-i="${n}" aria-pressed="${ja}"><span class="cx">${ic('certo')}</span><span><b>${esc(k[1][n][1])}</b><small>${esc(c)}</small>${T.carta(c, n) && !ja ? `<small class="tx">${esc(T.carta(c, n))}</small>` : ''}</span><em>+5</em></button>`; }).join('') : `<div class="lin"><span><b>Battle tactics</b><small>Completed so far, 5 points each</small></span>${passo('te', B.te || 0, 'opponent’s battle tactics')}</div>`;
  return `<section><h2>Score ${B.meu ? 'your' : 'the opponent’s'} turn</h2><div class="grupo">${linhasPlano(B, B.ronda).map(x => { const [, at] = linhaP(B, x, r, i); return `<button class="tq" ${at}><span class="cx">${ic('certo')}</span><span><b>${esc(x.t)}</b></span><em>+${x.v}</em></button>`; }).join('')}<div class="lin"><span><b>Objective points</b><small>${B.plano && T.tem() ? 'Adjust by hand if needed' : 'Choose the battleplan to score with taps'}</small></span>${passo('pv', B.pv[r][i], `round ${B.ronda} objective points`, `data-r="${r}" data-i="${i}"`)}</div>${tac}</div></section>`;
}

function vistaFases(ix, L, B) {
  const f = faseDe(B), gs = grupos(ix, L, B).filter(g => !g.mani || B.mani?.[g.mani.n]), vivas = emJogo(ix, L).filter(x => !estaMorta(B, x)), fora = [], us = [];
  const inicio = f === 'heroi' ? gs.filter(g => g.comum !== 2 || g.t !== 'Commands').flatMap(g => daFase(ix, { ...B, fase: 2 }, g.ids).map(i => linhaHab(ix, B, g, i, { de: g.t }))) : [];
  for (const g of gs) {
    if (g.u) { us.push(cartaoU(ix, B, g, vivas.filter(x => x.u.id === g.u))); continue; }
    if (g.comum === 2) continue;
    const ids = daFase(ix, B, g.ids); if (ids.length) fora.push([g, ids]);
  }
  for (const x of new Map(vivas.filter(x => !x.u.h?.length && !gs.some(g => g.u === x.u.id)).map(x => [x.u.id, x])).values()) us.push(cartaoU(ix, B, { t: x.u.n, u: x.u.id, n: 1, ids: [] }, vivas.filter(y => y.u.id === x.u.id)));
  const exe = fora.flatMap(([g, ids]) => [`<div class="fnt">${esc(g.t)}</div>`, ...ids.map(i => linhaHab(ix, B, g, i))]);
  const cm = gs.find(g => g.t === 'Commands'), bs = gs.find(g => g.t === 'Basic abilities'), ci = daFase(ix, B, cm.ids), bi = daFase(ix, B, bs.ids);
  const sempre = gs.flatMap(g => g.comum === 2 ? [] : g.ids.filter(i => quandoSeUsa(ix.D.hab[i]).fases[0] === 'sempre').map(i => linhaHab(ix, B, g, i, { de: g.t })));
  const dob = (k, t, l) => l.length ? `<details${B.abertos?.[k] ? ' open' : ''} data-d="${k}"><summary><span>${t} <small class="mut">${l.length}</small></span>${ic('seta')}</summary><div><div class="grupo lista">${l.join('')}</div></div></details>` : '';
  const quem = f === 'ronda' ? `<section class="inicio-r"><h2>Who takes the first turn?</h2><div class="dois">${[['eu', 'Me'], ['ele', 'Opponent']].map(([k, n]) => `<button data-a="primeiro" data-p="${k}" aria-pressed="${B.primeiro === k}">${n}</button>`).join('')}</div></section>` : '';
  const ul = us.filter(Boolean);
  return `<main class="col campo">${avisoTextos()}${quem}${f === 'fim' ? pontuar(ix, L, B) : ''}${f === 'deploy' ? `<section><h2>This game</h2><div class="grupo"><button class="linha${B.plano ? '' : ' por'}" data-a="escolher-plano"><span><small>Battleplan</small><b>${esc(B.plano || 'Choose')}</b></span>${ic('seta')}</button>${B.plano ? '<button class="linha" data-a="ver-plano"><span><b>Map and analysis</b><small>Objectives, scoring and where your units go</small></span>' + ic('seta') + '</button>' : ''}</div></section>` : ''}
    ${inicio.length ? `<section><h2>Start of turn</h2><div class="grupo lista">${inicio.join('')}</div></section>` : ''}
    ${[exe.length ? `<section><h2>Army</h2><div class="grupo lista">${exe.join('')}</div></section>` : '', ul.length ? `<section><h2>Units</h2><div class="cus">${ul.join('')}</div></section>` : ''][['movimento', 'tiro', 'investida', 'combate'].includes(f) ? 'reverse' : 'slice']().join('')}
    ${ci.length ? `<section><h2>Commands <small>${B.pc[0]} CP left</small></h2><div class="grupo lista">${ci.map(i => linhaHab(ix, B, cm, i)).join('')}</div></section>` : ''}
    ${!quem && f !== 'fim' && !inicio.length && !exe.length && !ul.length && !ci.length ? '<p class="mut vz">Your list has nothing to use here.</p>' : ''}
    <section class="dobras">${dob('base', 'Basic abilities', bi.map(i => linhaHab(ix, B, bs, i)))}${dob('sempre', 'Always active', sempre)}</section></main>`;
}

function vistaUnidades(ix, L, B) {
  const es = emJogo(ix, L), man = [...new Map(grupos(ix, L, B).filter(g => g.mani).map(g => [g.mani.n, g.mani])).values()], lin = x => { const e = estado(B, x);
    return `<div class="vida${e.morta ? ' morta' : ''}"><button class="vn" data-a="ver-unidade" data-u="${x.u.id}"><b>${esc(x.u.n)}</b><small>${e.txt}${x.ror ? ' · Regiment of Renown' : ''}</small><span class="m"><i style="width:${e.resta / e.mx * 100}%"></i></span></button><button class="rd" data-a="dano" data-c="${x.c}" data-u="${x.u.id}" data-n="1" aria-label="1 damage point on ${esc(x.u.n)}"${e.morta ? ' disabled' : ''}>−1</button><button class="rd" data-a="vida" data-c="${esc(x.c)}" aria-label="More damage options for ${esc(x.u.n)}">${ic('menu')}</button></div>`; };
  const vv = es.filter(x => !estaMorta(B, x)), mm = es.filter(x => estaMorta(B, x));
  return `<main class="col campo"><section><h2>In play <small>${vv.length} of ${es.length}</small></h2><div class="grupo">${vv.map(lin).join('') || '<p class="cruz mut">No units left.</p>'}</div></section>
  ${mm.length ? `<section><h2>Destroyed</h2><div class="grupo">${mm.map(lin).join('')}</div></section>` : ''}
  ${man.length ? `<section><h2>Manifestations</h2><div class="grupo">${man.map(m => `<div class="lin"><button class="vn" data-a="ver-mani" data-m="${esc(m.n)}"><b>${esc(m.n)}</b><small>Move ${esc(m.s[0])}, Health ${esc(m.s[3])}, banishment ${esc(m.s[2] || '-')}</small></button><button class="tira" data-a="mani" data-v="${esc(m.n)}" aria-pressed="${!!B.mani?.[m.n]}">${B.mani?.[m.n] ? 'In play' : 'Not in play'}</button></div>`).join('')}</div><p class="mut nt">Their abilities show up in each phase while they are in play.</p></section>` : ''}</main>`;
}
/** Folha para mudar a vida de uma unidade sem sair da fase. */
export function folhaVida(ix, L, B, c) {
  const x = emJogo(ix, L).find(y => y.c === c); if (!x) return null; const e = estado(B, x), b = (n, t, dis) => `<button data-a="dano" data-c="${esc(c)}" data-u="${x.u.id}" data-n="${n}" data-k="v${n}"${dis ? ' disabled' : ''}>${t}</button>`;
  return { t: x.u.n, c: `<div class="vg"><b>${e.curto}</b><span>${e.tot > 1 ? e.txt : e.morta ? 'Destroyed' : e.d ? `${e.d} damage points` : 'No damage'}</span><div class="m"><i style="width:${e.resta / e.mx * 100}%"></i></div></div>
    <h3 class="sub">Damage</h3><div class="teclas">${[1, 2, 3, 4, 5, 6].map(n => b(n, n, e.morta)).join('')}</div>${e.tot > 1 ? `<div class="teclas t2">${b(e.hp - e.ferida, e.ferida ? 'Finish wounded model' : 'Slay 1 model', e.morta)}${b(9999, 'Destroyed', e.morta)}</div>` : `<div class="teclas t1">${b(9999, 'Destroyed', e.morta)}</div>`}
    <h3 class="sub">Heal</h3><div class="teclas">${[1, 2, 3, 4, 5, 6].map(n => b(-n, n, !e.d)).join('')}</div>${e.tot > 1 ? `<div class="teclas t1">${b(-e.hp, 'Return 1 model', !e.d)}</div>` : ''}
    <button class="b" data-a="ver-unidade" data-u="${x.u.id}">Warscroll</button>` };
}

const passo = (a, v, rot, x = '') => `<div class="passo"><button data-a="${a}" data-n="-1" ${x} data-k="${a}-${x.replace(/\W/g, '')}m" aria-label="Minus 1, ${rot}"${v <= 0 ? ' disabled' : ''}>−</button><b>${v}</b><button data-a="${a}" data-n="1" ${x} data-k="${a}-${x.replace(/\W/g, '')}p" aria-label="Plus 1, ${rot}">+</button></div>`;
/** Totais: objetivos mais battle tactics. */
export const total = B => [0, 1].map(i => B.pv.reduce((s, p) => s + p[i], 0) + (i ? B.te || 0 : Object.values(B.tact).reduce((a, b) => a + b, 0)) * 5);
const recursos = B => `<div class="grupo">${[['Command points', 'pc'], ['Fury level', 'furia']].map(([n, k]) => `<div class="par-r"><b>${n}</b>${[0, 1].map(i => `<div><small>${i ? 'Opponent' : 'Me'}</small>${passo('conta', B[k][i], `${i ? 'opponent’s' : 'my'} ${n.toLowerCase()}`, `data-k2="${k}" data-i="${i}"`)}</div>`).join('')}</div>`).join('')}<div class="par-r"><b>Rage dice</b><div><small>Me</small>${passo('conta', B.dados, 'my rage dice', 'data-k2="dados" data-i="0"')}</div></div></div>`;
export const folhaRecursos = B => ({ t: 'Resources', c: recursos(B) + '<p class="mut">Command points go back to 4 at the start of each round. Using a command in the phase view takes its cost from here.</p>' });
export const folhaTurno = (L, B) => ({ t: B.fase ? `Round ${B.ronda}` : 'Deployment', c: `${B.fase > 1 ? `<div class="duplo claro" role="group" aria-label="Whose turn it is"><button data-a="lado" data-p="1" aria-pressed="${B.meu}">My turn</button><button data-a="lado" data-p="" aria-pressed="${!B.meu}">Opponent’s turn</button></div>` : ''}
  <div class="grupo">${[['anterior', 'Go back one step', 'If you moved on too soon', !B.fase], ['escolher-plano', 'Battleplan', B.plano || 'Not chosen yet'], ['procurar-regra', 'Search rules', 'Everything in your list and the core rules'], ['terminar', 'Finish and save game', 'Goes to Games, with analysis'], ['recomecar', 'Restart battle', 'Clears damage, score and used abilities']].map(([a, t, d, x]) => `<button class="linha" data-a="${a}"${x ? ' disabled' : ''}><span><b>${t}</b><small>${esc(d)}</small></span>${ic('seta')}</button>`).join('')}</div>` });

function vistaPlacar(ix, L, B) {
  const t = total(B), tac = Object.values(B.tact).reduce((a, b) => a + b, 0), pl = B.plano && T.plano(B.plano), rv = Math.min(5, Math.max(1, B.rv?.[0] === B.ronda ? B.rv[1] : B.ronda)), ls = linhasPlano(B, rv);
  return `<main class="col campo"><section class="marcador"><div><span>Me</span><b data-t="eu"${t[0] > t[1] ? ' class="frente"' : ''}>${t[0]}</b></div><i>:</i><div><span>Opponent</span><b data-t="ele"${t[1] > t[0] ? ' class="frente"' : ''}>${t[1]}</b></div></section>
  <section><h2>Objective points</h2><div class="rds" role="tablist">${B.pv.map((p, r) => `<button role="tab" data-a="ronda-pv" data-r="${r + 1}" aria-selected="${rv === r + 1}"${r + 1 > B.ronda ? ' class="fut"' : ''}><small>Round ${r + 1}</small><b>${p[0]}:${p[1]}</b></button>`).join('')}</div><div class="grupo">${ls.length ? `<div class="pl cb"><span>End of turn, round ${rv}</span><b>Me</b><b>Opp.</b></div>${ls.map(x => `<div class="pl"><span>${esc(x.t)}</span>${[0, 1].map(i => `<button ${linhaP(B, x, rv - 1, i)[1]} aria-label="${i ? 'Opponent' : 'Me'}: ${esc(x.t)}"><span class="cx">${ic('certo')}</span></button>`).join('')}</div>`).join('')}` : ''}<div class="par-r"${ls.length ? ' style="border-top:1px solid var(--line)"' : ''}><b>${ls.length ? 'Adjust by hand' : `Round ${rv}`}</b>${[0, 1].map(i => `<div><small>${i ? 'Opponent' : 'Me'}</small>${passo('pv', B.pv[rv - 1][i], `round ${rv}, ${i ? 'opponent' : 'me'}`, `data-r="${rv - 1}" data-i="${i}"`)}</div>`).join('')}</div></div></section>
  <section><h2>Battle tactics <small>${tac * 5} points</small></h2>${L.cartas.length ? L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), f = B.tact[c] || 0; return `<div class="grupo"><div class="cab"><span>${esc(c)}</span><span class="n">${f * 5} pts</span></div><div class="passos">${k[1].map(([t, n], i) => `<button data-a="tatica" data-c="${esc(c)}" data-i="${i}" aria-pressed="${i < f}"${i > f ? ' disabled' : ''}><span class="cx">${ic('certo')}</span><span><b>${t}: ${esc(n)}</b>${i === f ? `<small>${esc(T.carta(c, i) || '')}</small>` : ''}</span></button>`).join('')}</div></div>`; }).join('') : '<p class="mut">This list has no cards selected.</p>'}
  <div class="grupo"><div class="lin"><span><b>Opponent’s battle tactics</b><small>Completed, 5 points each</small></span>${passo('te', B.te || 0, 'opponent’s battle tactics')}</div></div></section>
  ${L.fases?.length ? `<section><h2>Great Plan</h2><div class="grupo passos">${L.fases.map(n => { const t = (T.intro(L.f) || '').match(new RegExp(`\\*\\*${n}:?\\*\\*:?([^\\n]*)`)); return `<button data-a="fase-feita" data-v="${esc(n)}" aria-pressed="${!!B.gp?.includes(n)}"><span class="cx">${ic('certo')}</span><span><b>${esc(n)}</b>${t ? `<small>${esc(t[1].replace(/\*\*/g, '').trim())}</small>` : ''}</span></button>`; }).join('')}</div></section>` : ''}
  <section><h2>Resources</h2>${recursos(B)}</section>
  <section><h2>Battleplan</h2><div class="grupo"><button class="linha" data-a="escolher-plano"><span><small>Battleplan for this game</small><b>${esc(B.plano || 'Choose')}</b></span>${ic('seta')}</button>${B.plano ? '<button class="mais" data-a="ver-plano">Map and analysis of this battleplan</button>' : ''}</div>${pl ? `<div class="hab" style="margin-top:10px"><div class="co">${formatar(pl)}</div></div>` : B.plano ? avisoTextos() : ''}</section>
  <button class="b f" data-a="terminar">Finish and save game</button></main>`;
}

const ABAS = [['fases', 'Phase', 'camadas'], ['unidades', 'Units', 'escudo'], ['placar', 'Score', 'taca'], ['jogadas', 'Plays', 'alvo']];
export function ecra(ix, L, B, jogadas = '') {
  const f = faseDe(B), fim = B.fase === 8 && B.metade === 1 && B.ronda === 5, prep = !B.fase, t = total(B), prox = { ...B, pc: [...B.pc], prims: [...B.prims || []] }; avancar(prox);
  const pf = faseDe(prox), rot = fim ? ['End of game', 'Finish'] : f === 'ronda' || f === 'fim' && pf === 'heroi' ? ['Next turn', prox.meu ? 'My turn' : 'Opponent'] : pf === 'ronda' ? ['Next', `Round ${prox.ronda}`] : ['Next phase', FASES[prox.fase][1]];
  const faixa = ['fases', 'jogadas'].includes(B.vista) && B.fase > 1;
  return `<div class="jogo${B.fase > 1 && !B.meu ? ' dele' : ''}"><header class="bt"><div class="col"><div class="bl">${bIc('volta', 'Leave battle mode', 'sair-batalha')}<button class="vez" data-a="turno"><small>${prep ? esc(L.nome || 'Battle') : `Round ${B.ronda} of 5`}</small><b>${prep ? 'Deployment' : f === 'ronda' ? 'New round' : B.meu ? 'My turn' : 'Opponent'}${ic('baixo')}</b></button>
    <button class="chip" data-a="recursos" aria-label="${B.pc[0]} command points. Open resources"><b>${B.pc[0]}</b><small>CP</small></button><button class="chip" data-a="vista" data-p="placar" aria-label="Score ${t[0]} to ${t[1]}"><b>${t[0]}:${t[1]}</b><small>VP</small></button></div>
    ${faixa ? `<nav class="seg" aria-label="Phases">${Object.entries(CURTO).map(([k, n]) => { const i = FASES.findIndex(x => x[0] === k); return `<button data-a="fase" data-i="${i}" style="--p:var(--${k})"${i === B.fase ? ' aria-current="step"' : i < B.fase ? ' class="ja"' : ''}>${ic(ICF[k])}${n}</button>`; }).join('')}</nav>` : ''}</div></header>
    ${B.vista === 'jogadas' ? jogadas : B.vista === 'unidades' ? vistaUnidades(ix, L, B) : B.vista === 'placar' ? vistaPlacar(ix, L, B) : vistaFases(ix, L, B)}
    <div class="bb"><div class="col">${ABAS.map(([k, n, i]) => `<button class="bn" data-a="vista" data-p="${k}"${B.vista === k ? ' aria-current="page"' : ''}>${ic(i)}<span>${n}</span></button>`).join('')}<button class="nx" data-a="${fim ? 'terminar' : 'seguinte'}"><span><small>${rot[0]}</small><b>${rot[1]}</b></span>${ic('seta')}</button></div></div></div>`;
}

export function procurar(ix, L, B, q) {
  const t = q.toLowerCase().replace(/’/g, "'").trim(), n = s => (s || '').toLowerCase().replace(/’/g, "'");
  if (t.length < 2) return '<p class="mut">Type at least 2 letters. Searches names and text.</p>';
  const r = grupos(ix, L, B).flatMap(g => g.ids.filter(i => n(ix.D.hab[i][0]).includes(t) || n(g.t).includes(t) || n(T.texto(i)).includes(t)).map(i => [n(ix.D.hab[i][0]).includes(t) ? 0 : 1, habilidade(ix, i, { liga: g.liga, de: g.t })]));
  return r.length ? `<div>${r.sort((a, b) => a[0] - b[0]).slice(0, 40).map(x => x[1]).join('')}</div>` : '<p class="mut">Nothing in your list matches that search.</p>';
}
