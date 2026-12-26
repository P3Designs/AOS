// Modo de batalha: que regras interessam agora. A parte de cima são funções puras, com testes.
import * as R from './regras.js';
import * as E from './efeitos.js';
import { esc, ic, bIc, habilidade, avisoTextos, ligaUnidade, WAHA, formatar, textoHab, tabelaArmas, COR as CORH } from './ui.js';
import * as T from './textos.js';

export const FASES = [['deploy', 'Deployment'], ['ronda', 'Round'], ['turno', 'Turn'], ['heroi', 'Hero'], ['movimento', 'Movement'], ['tiro', 'Shooting'], ['investida', 'Charge'], ['combate', 'Combat'], ['fim', 'End']];
const ING = { Hero: 'heroi', Movement: 'movimento', Shooting: 'tiro', Charge: 'investida', Combat: 'combate' };

export const nova = L => ({ v: 1, ronda: 1, fase: 0, metade: 0, meu: true, primeiro: 'eu', usados: {}, vida: {}, pv: Array.from({ length: 5 }, () => [0, 0]), pc: [4, 4], plano: null, tact: {}, vista: 'fases', passivas: true });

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

/** Salta para um passo da tira de cima. Ao sair do início da ronda fica escolhido quem joga primeiro. */
export function saltar(B, i) { if (B.fase < 2 && i > 1) { (B.prims ||= [])[B.ronda - 1] = B.primeiro; B.metade = 0; B.meu = B.primeiro === 'eu'; } B.fase = i; }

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
/** A vida deixou de se marcar (pedido do utilizador, 21 de dezembro de 2026): nenhuma unidade sai de jogo, nem nas batalhas antigas. */
export const estaMorta = () => false;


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
    for (const m of [...x.e.m || [], ...(B?.dep || []).filter(d => d.c === x.c).map(d => [d.k, d.o])]) for (const i of R.tabela(ix, L, m[0])?.i.find(y => y[0] === m[1])?.[2] || []) { a.ids.push(i); a.extra.push(i); }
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

const CURTO = { deploy: 'Deploy', ronda: 'Round', turno: 'Start', heroi: 'Hero', movimento: 'Move', tiro: 'Shoot', investida: 'Charge', combate: 'Combat', fim: 'End' };
const ICF = { deploy: 'mapa', ronda: 'troca', turno: 'chama', heroi: 'coroa', movimento: 'mover', tiro: 'arco', investida: 'raio', combate: 'espadas', fim: 'bandeira' };
const LONGO = { deploy: 'Deployment', ronda: 'Start of battle round', turno: 'Start of turn', fim: 'End of turn' };
const faseDe = B => FASES[B.fase][0];
/** Quando se usa, sem repetir a fase em que já estamos. */
const quando = t => /Reaction/.test(t) ? t : t.replace(/,?\s*(Your|Any|Enemy) (Hero|Movement|Shooting|Charge|Combat) Phase( or)?/g, '').replace(/,?\s*(Start|End) of (Any|Your|Enemy|Battle) ?(Turn|Round)?/g, '').replace(/^,\s*|,\s*$/g, '').trim();

/** Uma habilidade numa linha: um toque abre o texto oficial. Não se marca nada, para não atrasar o jogo. */
function linhaHab(ix, B, g, i, o = {}) {
  const h = ix.D.hab[i], q = quandoSeUsa(h), k = `${g.pre || ''}${g.t}|${i}`, ab = !!B.ab?.[k], sub = [o.de, quando(h[1])].filter(Boolean).join(' · '), m = /^Summon /.test(h[0]) && invoca(ix, o.L, i);
  return `<div class="lh${q.passiva ? ' pas' : ''}" style="--p:var(--${CORH.has(h[2]) ? h[2] : 'geral'})"><div class="lt"><i class="pto"></i><button class="ab" data-a="abrir-hab" data-v="${esc(k)}" aria-expanded="${ab}"><b>${esc(h[0])}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>${h[3] ? `<span class="val" aria-label="Value ${esc(h[3])}">${esc(h[3])}</span>` : ''}</div>${ab ? `<div class="lx">${textoHab(ix, i, g.liga)}${m ? `<button class="mais" data-a="ver-mani" data-m="${esc(m)}">See the ${esc(m)} warscroll</button>` : ''}</div>` : ''}</div>`;
}
const daFase = (ix, B, ids) => { const l = ids.filter(i => serveAgora(ix.D.hab[i], B)), p = i => quandoSeUsa(ix.D.hab[i]).passiva; return [...l.filter(i => !p(i)), ...l.filter(p)]; };

/** Vida que resta numa unidade, por extenso. */
function estado(B, x) {
  const mx = vidaMax(x), hp = vidaMini(x), d = Math.min(mx, B.vida[x.c]?.u === x.u.id ? B.vida[x.c].d : 0), resta = mx - d, tot = mx / hp, n = Math.ceil(resta / hp), ferida = resta % hp ? hp - resta % hp : 0;
  return { mx, hp, d, resta, tot, n, ferida, morta: !resta, txt: !resta ? 'Destroyed' : tot > 1 ? `${n} of ${tot} models${ferida ? `, ${ferida} damage` : ''}` : `${resta} of ${mx} Health`, curto: tot > 1 ? `${n}/${tot}` : `${resta}/${mx}` };
}
const activa = (ix, i) => !quandoSeUsa(ix.D.hab[i]).passiva;
/** Cartão de uma unidade nesta fase: só perfis e habilidades. Sem perfil nem habilidade para usar, não aparece; as passivas dela vão para a dobra. */
function cartaoU(ix, L, B, g, xs) {
  const f = faseDe(B), u = xs[0].u, ids = daFase(ix, B, g.ids), ws = f === 'tiro' && B.meu ? u.w.filter(w => w[1]) : f === 'combate' ? u.w.filter(w => !w[1]) : [];
  if (!ws.length && !ids.some(i => activa(ix, i))) return { pas: ids };
  return { c: `<article class="cu"><div class="ch"><button class="cn" data-a="ver-unidade" data-u="${u.id}"><b>${esc(u.n)}${xs.length > 1 ? ` <span class="mut">${xs.length} units</span>` : ''}</b></button></div>${ws.length ? tabelaArmas(ws) : ''}${ids.filter(i => ws.length || activa(ix, i)).map(i => linhaHab(ix, B, g, i, { de: g.extra?.includes(i) ? 'Enhancement' : '', L })).join('')}</article>`, pas: ws.length ? [] : ids.filter(i => !activa(ix, i)) };
}

/** Linhas de pontuação do battleplan, com o texto oficial, as que valem nesta ronda. */
export const linhasPlano = (B, r) => (B.plano && T.plano(B.plano) || '').split('\n').map(t => t.match(/^• (.*?score (\d+) victory points?.*)$/i)).filter(Boolean).map((m, l) => ({ l, t: m[1].replace(/ {2,}/g, ' '), v: +m[2] })).filter(x => r > 1 ? !/^In the first battle round/i.test(x.t) : !/^From the second battle round/i.test(x.t));
/** Marca ou desmarca uma linha e acerta os pontos dessa ronda. */
export function pontuarLinha(B, r, i, l, v) { const k = `${r}.${i}`, a = B.mk?.[k] || [], tem = a.includes(l); B.mk = { ...B.mk, [k]: tem ? a.filter(x => x !== l) : [...a, l] }; B.pv[r][i] = Math.max(0, B.pv[r][i] + (tem ? -v : v)); }
const linhaP = (B, x, r, i) => { const s = !!B.mk?.[`${r}.${i}`]?.includes(x.l); return [s, `data-a="pl-linha" data-r="${r}" data-i="${i}" data-l="${x.l}" data-v="${x.v}" aria-pressed="${s}"`]; };
/** Regra própria de uma carta neste momento: hideout e fugitive antes do primeiro turno, Set Ablaze no fim do teu turno. */
function pedidos(ix, L, B, quando) {
  // no deployment aparecem as duas cartas da lista, mesmo a que não tem nada para fazer ali (o utilizador via só uma e pensava que faltava)
  const tem = c => ix.D.cartas.find(x => x[0] === c)?.[2] === quando, l = quando === 'deploy' ? L.cartas : L.cartas.filter(tem); if (!l.length) return '';
  return `<section><h2>Battle tactics</h2>${l.map(c => !tem(c) ? `<div class="grupo cruz"><b>${esc(c)}</b><p class="mut">Nothing to do before the battle. You score it at the end of your turn.</p></div>` : `<div class="grupo cruz"><b>${esc(c)}</b>${T.cartaAntes(c) ? formatar(T.cartaAntes(c)) : `<p class="mut">This card has a rule for this step. ${T.tem() ? 'Your rules file is older and does not have it: load the new one in Options.' : 'Load the rules file to read it.'}</p>`}${quando === 'deploy' ? `<input class="proc" style="margin-top:12px" data-pick="${esc(c)}" value="${esc(B.pick?.[c] || '')}" maxlength="80" placeholder="${c === 'Blazing Onslaught' ? 'Opponent’s hideout (optional note)' : 'Enemy fugitive (optional note)'}" aria-label="Pick for ${esc(c)}" autocomplete="off">` : ''}</div>`).join('<div style="height:10px"></div>')}</section>`;
}
/** Habilidades que dão uma melhoria no deployment (os nomes das tabelas são da GW; o texto oficial lê-se ao tocar). */
const DAR = { 'The Flagship': { q: 1, tipo: 'Great Endrinworks', alvo: 'SKYVESSEL' }, 'Special Procurement': { q: 1, tabs: ['Inventions of the Sky-Ports', 'Ingenious Innovations'] }, 'Rewards of Valour': { q: 1, tipo: 'artefacto' }, 'Murder-Won Trophies': { q: 1, tipo: 'artefacto' }, 'Gifts to the Petty Kingdoms': { q: 2, tipo: 'artefacto' }, 'Da Loonking’s Court': { q: 3 }, 'Notorious Bosses': { q: 2, tipo: 'traço' } };
const darDe = (ix, L, B) => [...new Set(grupos(ix, L).filter(g => !g.u && !g.comum).flatMap(g => g.ids))].filter(i => DAR[ix.D.hab[i]?.[0]]);
/** Tabelas e unidades que servem a uma destas habilidades. */
export function opcoesDar(ix, L, h) {
  const d = DAR[ix.D.hab[h][0]], tab = R.base(ix, L).tab.filter(t => t.n !== 'Sparks of Aqshy' && (d.tabs ? d.tabs.some(n => n.toLowerCase() === t.n.toLowerCase()) : d.tipo ? t.t === d.tipo : true));
  const us = emJogo(ix, L).filter(x => !x.ror && (d.alvo ? x.u.k.includes(d.alvo) : x.u.k.includes('HERO') && !x.u.k.includes('UNIQUE')));
  return { d, tab, us };
}
function darDeploy(ix, L, B) {
  const hs = darDe(ix, L, B); if (!hs.length) return '';
  return `<section><h2>Given in deployment</h2>${hs.map(h => { const { d } = opcoesDar(ix, L, h), ja = (B.dep || []).filter(x => x.h === h);
    return `<div class="grupo"><div class="cab"><span>${esc(ix.D.hab[h][0])}</span><span class="n">${ja.length} of ${d.q}</span></div>${ja.map(x => `<div class="lin"><span><b>${esc(x.o)}</b><small>${esc(emJogo(ix, L).find(y => y.c === x.c)?.u.n || '')}</small></span><button class="tira" data-a="dar-x" data-h="${h}" data-c="${esc(x.c)}" data-o="${esc(x.o)}">Remove</button></div>`).join('')}${ja.length < d.q ? `<button class="mais" data-a="dar" data-h="${h}">${ic('mais')}Choose</button>` : ''}</div>`; }).join('<div style="height:10px"></div>')}<p class="mut nt">Their abilities then show with the unit in each phase.</p></section>`;
}
/** Folha para escolher a unidade e a melhoria. */
export function folhaDar(ix, L, B, h) {
  const { tab, us } = opcoesDar(ix, L, h), u = us.find(x => x.c === B.darU) || us[0];
  if (!us.length) return { t: ix.D.hab[h][0], c: '<p class="mut">No unit in this list can be picked.</p>' };
  return { t: ix.D.hab[h][0], c: `<h3 class="sub">Unit</h3><div class="grupo">${us.map(x => `<button class="linha" data-a="dar-u" data-c="${esc(x.c)}" aria-pressed="${x === u}"><span><b>${esc(x.u.n)}</b></span>${x === u ? ic('certo') : ''}</button>`).join('')}</div>
    ${tab.map(t => `<h3 class="sub">${esc(t.n)}</h3><div class="grupo">${t.i.map(o => `<button class="linha" data-a="por-dar" data-h="${h}" data-c="${esc(u.c)}" data-k="${esc(R.chaveTab(t))}" data-o="${esc(o[0])}"><span><b>${esc(o[0])}</b></span>${ic('mais')}</button>`).join('')}</div>`).join('')}` };
}
/** Pontuar sem sair da fase: aparece no fim de cada turno. */
function pontuar(ix, L, B) {
  const i = B.meu ? 0 : 1, r = B.ronda - 1;
  const tac = B.meu ? L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), q = B.tact[c] || 0, ja = q > 0 && B.trs?.[c]?.[q - 1] === B.ronda, n = ja ? q - 1 : q; return n > 2 ? '' : `<button class="tq" data-a="tatica" data-c="${esc(c)}" data-i="${n}" aria-pressed="${ja}"><span class="cx">${ic('certo')}</span><span><b>${esc(k[1][n][1])}</b><small>${esc([c, B.pick?.[c]].filter(Boolean).join(': '))}</small>${T.carta(c, n) && !ja ? `<small class="tx">${esc(T.carta(c, n))}</small>` : ''}</span><em>+5</em></button>`; }).join('') : NIVEIS.map((n, t) => { const s = !!B.tos?.[B.ronda]?.[t]; return `<button class="tq" data-a="te-t" data-r="${B.ronda}" data-t="${t}" aria-pressed="${s}"><span class="cx">${ic('certo')}</span><span><b>${n}</b><small>Opponent’s battle tactic</small></span><em>+5</em></button>`; }).join('');
  return `<section><h2>Score ${B.meu ? 'your' : 'the opponent’s'} turn</h2><div class="grupo">${linhasPlano(B, B.ronda).map(x => { const [, at] = linhaP(B, x, r, i); return `<button class="tq" ${at}><span class="cx">${ic('certo')}</span><span><b>${esc(x.t)}</b></span><em>+${x.v}</em></button>`; }).join('')}<div class="lin"><span><b>Objective points</b><small>${B.plano && T.tem() ? 'Adjust by hand if needed' : 'Choose the battleplan to score with taps'}</small></span>${passo('pv', B.pv[r][i], `round ${B.ronda} objective points`, `data-r="${r}" data-i="${i}"`)}</div>${tac}</div></section>`;
}

/** As duas cartas da lista em todos os passos (pedido do utilizador): o passo que falta e o texto dele. */
const cartasAgora = (ix, L, B) => `<div class="grupo">${L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), q = Math.min(3, B.tact[c] || 0), p = k?.[1][q];
  return `<div class="cruz"><b>${esc(c)}</b> <small class="mut">${q} of 3 done</small>${p ? `<p><b>Next: ${esc(p[0])}</b> ${esc(p[1])}</p>${T.carta(c, q) ? `<p class="mut">${esc(T.carta(c, q))}</p>` : ''}` : '<p class="bom">All three steps done.</p>'}</div>`; }).join('')}</div>`;
/** Cabeçalho de um grupo de habilidades: o nome de uma unidade ou manifestation abre o perfil. */
const fonte = g => g.u ? `<button class="fnt fb" data-a="ver-unidade" data-u="${g.u}">${esc(g.t)}${ic('seta')}</button>` : g.mani ? `<button class="fnt fb" data-a="ver-mani" data-m="${esc(g.mani.n)}">${esc(g.t)}${ic('seta')}</button>` : `<div class="fnt">${esc(g.t === 'Basic abilities' ? 'Core rules' : g.t)}</div>`;
const blocos = (ix, B, L, l) => `<div class="grupo lista">${l.flatMap(([g, ids]) => [fonte(g), ...ids.map(i => linhaHab(ix, B, g, i, { L }))]).join('')}</div>`;
const sempre = (ix, i) => quandoSeUsa(ix.D.hab[i]).fases[0] === 'sempre';
const passiva = (ix, i) => quandoSeUsa(ix.D.hab[i]).passiva;
const nomeFase = B => `${LONGO[faseDe(B)] || FASES[B.fase][1] + ' phase'}${B.fase > 1 ? `, ${B.meu ? 'your' : 'their'} turn` : ''}`;
/** Passivas que não são deste passo nem estão sempre ativas, com a fase delas: todas as passivas têm de se encontrar a qualquer momento (pedido do utilizador: não encontrou as do Cursed Sepulchre fora da fase delas). Bv é o passo visto do lado de quem as usa. */
function outrosPassos(ix, L, B, Bv, gs) {
  const qd = i => FASES.filter(f => quandoSeUsa(ix.D.hab[i]).fases.includes(f[0])).map(f => CURTO[f[0]]).join(', ');
  const l = gs.map(g => [g, [...new Set(g.ids)].filter(i => passiva(ix, i) && !sempre(ix, i) && !serveAgora(ix.D.hab[i], Bv))]).filter(x => x[1].length);
  return l.length ? `<section><h2>Other steps</h2><div class="grupo lista">${l.flatMap(([g, ids]) => [fonte(g), ...ids.map(i => linhaHab(ix, B, g, i, { L, de: qd(i) }))]).join('')}</div></section>` : '';
}
/** Painel das passivas (pedido do utilizador): as deste passo e as que estão sempre ativas. */
function painelPassivas(ix, L, B) {
  const gs = grupos(ix, L, B).filter(g => g.comum !== 2), agora = [], todas = [];
  for (const g of gs) { const p = [...new Set(g.ids.filter(i => passiva(ix, i)))], a = p.filter(i => serveAgora(ix.D.hab[i], B)), s = p.filter(i => sempre(ix, i)); if (a.length) agora.push([g, a]); if (s.length) todas.push([g, s]); }
  const resto = outrosPassos(ix, L, B, B, gs);
  return `<section><h2>This step <small>${esc(nomeFase(B))}</small></h2>${agora.length ? blocos(ix, B, L, agora) : '<p class="mut">No passive abilities for this step.</p>'}</section><section><h2>Always on</h2>${todas.length ? blocos(ix, B, L, todas) : '<p class="mut">None.</p>'}</section>${resto}`;
}
/** Painel do oponente: a lista dele, com as habilidades que servem a ele neste passo (o turno visto do lado dele). */
function painelOponente(ix, L, B, adv, dicas = '') {
  if (!adv?.us?.length) return `<p class="mut">Add the opponent’s list to see their units and the abilities they can use in each step.</p><button class="b f" data-a="matchup">Choose the opponent’s list</button><p class="mut nt">Paste it from any app in Match-up, then come back to the battle.</p>`;
  const Bo = { ...B, meu: !B.meu }, F = adv.f && ix.f.get(adv.f), us = new Map();
  for (const x of adv.us) { const u = ix.u.get(x.u); if (!u) continue; if (!us.has(u.id)) us.set(u.id, { u, n: 0, m: 0 }); const a = us.get(u.id); a.n++; a.m += x.m || u.t * (x.r ? 2 : 1); }
  const gs = [...(F?.h?.length ? [{ t: F.n, ids: F.h, liga: `${WAHA}factions/${F.slug}/`, pre: 'o:' }] : []), ...[...us.values()].map(a => ({ t: a.u.n, u: a.u.id, ids: [...new Set(a.u.h || [])], liga: ligaUnidade(ix, a.u), pre: 'o:' }))];
  const agora = gs.map(g => [g, daFase(ix, Bo, g.ids)]).filter(x => x[1].length), todas = gs.map(g => [g, g.ids.filter(i => passiva(ix, i) && sempre(ix, i))]).filter(x => x[1].length);
  const lin = ({ u, n, m }) => `<button class="linha" data-a="ver-unidade" data-u="${u.id}"><span><b>${esc(u.n)}${n > 1 ? ` <small class="mut">${n} units, ${m} models</small>` : m > 1 ? ` <small class="mut">×${m}</small>` : ''}</b><small>Move ${esc(u.s[0] || '-')} · Save ${esc(u.s[1] || '-')} · Health ${esc(u.s[3] || '-')} · Control ${esc(u.s[2] || '-')}</small></span>${ic('seta')}</button>`;
  return `<div class="grupo"><div class="lin"><span><b>${esc(adv.nome || 'Opponent')}</b><small>${esc(F?.n || '')}</small></span><button class="tira" data-a="matchup">Change</button></div></div>
    <section><h2>This step <small>${esc(nomeFase(B))}</small></h2>${agora.length ? blocos(ix, B, L, agora) : '<p class="mut">Nothing in their list is used in this step.</p>'}</section>
    <section><h2>Units <small>${adv.us.length}</small></h2><div class="grupo">${[...us.values()].map(lin).join('')}</div><p class="mut nt">Tap a unit to see its warscroll. Lores and enhancements are not in a pasted list.</p></section>${dicas}
    ${todas.length ? `<section><h2>Always on</h2>${blocos(ix, B, L, todas)}</section>` : ''}${outrosPassos(ix, L, B, Bo, gs)}`;
}
/** Manifestation em jogo: perfil de armas na fase certa e as habilidades deste passo e as que estão sempre ativas. */
function cartaoM(ix, L, B, g) {
  const f = faseDe(B), m = g.mani, w = m.w || [], ws = f === 'tiro' && B.meu ? w.filter(x => x[1]) : f === 'combate' ? w.filter(x => !x[1]) : [], ids = [...new Set(g.ids)].filter(i => serveAgora(ix.D.hab[i], B) || sempre(ix, i));
  return ws.length || ids.length ? `<article class="cu"><div class="ch"><button class="cn" data-a="ver-mani" data-m="${esc(m.n)}"><b>${esc(m.n)}</b></button></div>${ws.length ? tabelaArmas(ws) : ''}${ids.map(i => linhaHab(ix, B, g, i, { L })).join('')}</article>` : '';
}
function vistaFases(ix, L, B) {
  const f = faseDe(B), gs = grupos(ix, L, B), vivas = emJogo(ix, L).filter(x => !estaMorta(B, x)), fora = [], us = [], pas = [];
  const guarda = (g, ids) => { for (const i of ids) pas.push(linhaHab(ix, B, g, i, { de: g.t, L })); };
  const mans = gs.filter(g => g.mani).map(g => cartaoM(ix, L, B, g)).filter(Boolean);
  // os spells e prayers no turno do oponente, para unbind ou para os que se usam ali (pedido do utilizador)
  const mag = !B.meu && f === 'heroi' ? gs.filter(g => !g.comum && !g.mani).flatMap(g => [...new Set(g.ids)].filter(i => /\b(SPELL|PRAYER)\b/.test(ix.D.hab[i][4] || '') && !serveAgora(ix.D.hab[i], B)).map(i => [g, i])) : [];
  for (const g of gs) {
    if (g.mani) continue;
    if (g.comum !== 2) guarda(g, g.ids.filter(i => quandoSeUsa(ix.D.hab[i]).fases[0] === 'sempre'));
    if (g.u) { const c = cartaoU(ix, L, B, g, vivas.filter(x => x.u.id === g.u)); if (c.c) us.push(c.c); guarda(g, c.pas); continue; }
    if (g.t === 'Commands') continue;
    const ids = daFase(ix, B, g.ids), a = ids.filter(i => activa(ix, i) && (g.comum !== 2 || f === 'turno')); // das ações base só interessa o Place of Power
    if (a.length) fora.push([g, a]); if (g.comum !== 2) guarda(g, ids.filter(i => !activa(ix, i)));
  }
  for (const x of new Map(vivas.filter(x => !gs.some(g => g.u === x.u.id)).map(x => [x.u.id, x])).values()) { const c = cartaoU(ix, L, B, { t: x.u.n, u: x.u.id, n: 1, ids: [] }, vivas.filter(y => y.u.id === x.u.id)); if (c.c) us.push(c.c); }
  const epoca = fora.filter(([g]) => g.sub === 'Season rules'), resto = fora.filter(([g]) => g.sub !== 'Season rules'), ord = f === 'fim' || f === 'ronda' ? [...epoca, ...resto] : [...resto, ...epoca];
  const exe = ord.flatMap(([g, ids]) => [fonte(g), ...ids.map(i => linhaHab(ix, B, g, i, { L }))]);
  const cm = gs.find(g => g.t === 'Commands'), ci = f === 'deploy' || f === 'ronda' ? [] : daFase(ix, B, cm.ids);
  const dob = (k, t, n, c) => n ? `<details${B.abertos?.[k] ?? k === 'cartas' ? ' open' : ''} data-d="${k}"><summary><span>${t} <small class="mut">${n}</small></span>${ic('seta')}</summary><div>${c}</div></details>` : '', lista = l => `<div class="grupo lista">${l.join('')}</div>`;
  const quem = f === 'ronda' ? `<section class="inicio-r"><h2>Who takes the first turn?</h2><div class="dois">${[['eu', 'Me'], ['ele', 'Opponent']].map(([k, n]) => `<button data-a="primeiro" data-p="${k}" aria-pressed="${B.primeiro === k}">${n}</button>`).join('')}</div></section>` : '';
  const ar = exe.length ? `<section><h2>${us.length ? 'Army' : 'Abilities'}</h2>${lista(exe)}</section>` : '', un = (us.length ? `<section><h2>Units</h2><div class="cus">${us.join('')}</div></section>` : '') + (mans.length ? `<section><h2>Manifestations</h2><div class="cus">${mans.join('')}</div></section>` : '');
  const corpo = f === 'fim' ? [...new Map(vivas.map(x => [x.u.id, x.u])).values()].filter(u => u.w.some(w => !w[1])) : [];
  const sp = mag.length ? `<section><h2>Your spells and prayers <small>${mag.length}</small></h2>${lista(mag.map(([g, i]) => linhaHab(ix, B, g, i, { de: g.u ? g.t : '', L })))}</section>` : '';
  return `<main class="col campo">${avisoTextos()}${sp}${f === 'deploy' ? `<section><h2>This game</h2><div class="grupo"><button class="linha${B.plano ? '' : ' por'}" data-a="escolher-plano"><span><small>Battleplan</small><b>${esc(B.plano || 'Choose')}</b></span>${ic('seta')}</button>${B.plano ? '<button class="linha" data-a="ver-plano"><span><b>Map and analysis</b><small>Objectives, scoring and where your units go</small></span>' + ic('seta') + '</button>' : ''}</div></section>` : ''}
    ${['movimento', 'tiro', 'investida', 'combate'].includes(f) ? un + ar : ar + un}${f === 'deploy' ? darDeploy(ix, L, B) + pedidos(ix, L, B, 'deploy') : ''}${quem}${f === 'fim' && B.meu ? pedidos(ix, L, B, 'fim') : ''}${f === 'fim' ? pontuar(ix, L, B) : ''}
    ${!quem && !ar && !un && !sp && !['fim', 'deploy'].includes(f) ? '<p class="mut vz">Nothing in your list is used in this step.</p>' : ''}
    <section class="dobras">${f === 'deploy' || f === 'fim' && B.meu ? '' : dob('cartas', 'Battle tactics', L.cartas.length, cartasAgora(ix, L, B))}${dob('corpo', 'Melee weapons', corpo.length, corpo.map(u => `<article class="cu" style="margin-bottom:10px"><div class="ch"><button class="cn" data-a="ver-unidade" data-u="${u.id}"><b>${esc(u.n)}</b></button></div>${tabelaArmas(u.w.filter(w => !w[1]))}</article>`).join(''))}${dob('cmd', 'Commands', ci.length, lista(ci.map(i => linhaHab(ix, B, cm, i, { L }))))}</section>
    ${pas.length ? `<button class="mais" data-a="gav" data-p="pas">${ic('livro')}See passive abilities<span class="mut">${pas.length}</span></button>` : ''}</main>`;
}

function vistaUnidades(ix, L, B) {
  const es = emJogo(ix, L), man = [...new Map(grupos(ix, L, B).filter(g => g.mani).map(g => [g.mani.n, g.mani])).values()];
  const lin = x => { const s = x.u.s, n = x.ror ? x.m : x.u.t * (x.e.r ? 2 : 1); return `<button class="linha" data-a="ver-unidade" data-u="${x.u.id}"><span><b>${esc(x.u.n)}${n > 1 ? ` <small class="mut">×${n}</small>` : ''}</b><small>Move ${esc(s[0] || '-')} · Save ${esc(s[1] || '-')} · Health ${esc(s[3] || '-')} · Control ${esc(s[2] || '-')}${x.ror ? ' · Regiment of Renown' : ''}</small></span>${ic('seta')}</button>`; };
  return `<main class="col campo"><section><h2>Units <small>${es.length}</small></h2><div class="grupo">${es.map(lin).join('')}</div><p class="mut nt">Tap a unit to see its warscroll.</p></section>
  ${man.length ? `<section><h2>Manifestations</h2><div class="grupo">${man.map(m => `<button class="linha" data-a="ver-mani" data-m="${esc(m.n)}"><span><b>${esc(m.n)}</b><small>Move ${esc(m.s[0])} · Health ${esc(m.s[3])} · Banishment ${esc(m.s[2] || '-')}</small></span>${ic('seta')}</button>`).join('')}</div><p class="mut nt">Their profiles and abilities show in each phase.</p></section>` : ''}</main>`;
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
/** Os três passos de cada carta; do oponente não se sabem as cartas, marcam-se só pelo passo (pedido do utilizador). */
const NIVEIS = ['Affray', 'Strike', 'Domination'];
/** Battle tactics feitas numa ronda: as minhas pelas rondas guardadas em trs, as do oponente pelos ticks. */
const tacR = (B, r) => [Object.values(B.trs || {}).reduce((a, t) => a + t.filter(x => x === r).length, 0), (B.tos?.[r] || []).filter(Boolean).length];
/** Totais: objetivos mais battle tactics. */
export const total = B => [0, 1].map(i => B.pv.reduce((s, p) => s + p[i], 0) + (i ? B.te || 0 : Object.values(B.tact).reduce((a, b) => a + b, 0)) * 5);
export const folhaTurno = (L, B) => ({ t: B.fase ? `Round ${B.ronda}` : 'Battle', c: `${B.fase > 1 ? `<div class="duplo claro" role="group" aria-label="Whose turn it is"><button data-a="lado" data-p="1" aria-pressed="${B.meu}">My turn</button><button data-a="lado" data-p="" aria-pressed="${!B.meu}">Opponent’s turn</button></div>` : ''}
  <div class="grupo">${[['anterior', 'Go back one step', 'If you moved on too soon', !B.fase], ['escolher-plano', 'Battleplan', B.plano || 'Not chosen yet'], ['procurar-regra', 'Search rules', 'Everything in your list and the core rules'], ['terminar', 'Finish and save game', 'Goes to Games, with analysis'], ['recomecar', 'Restart battle', 'Clears the score']].map(([a, t, d, x]) => `<button class="linha" data-a="${a}"${x ? ' disabled' : ''}><span><b>${t}</b><small>${esc(d)}</small></span>${ic('seta')}</button>`).join('')}</div>` });

function vistaPlacar(ix, L, B) {
  const t = total(B), pl = B.plano && T.plano(B.plano), rv = Math.min(5, Math.max(1, B.rv?.[0] === B.ronda ? B.rv[1] : B.ronda)), ls = linhasPlano(B, rv);
  return `<main class="col campo"><button class="mais volta-f" data-a="vista" data-p="fases">${ic('volta')}Back to ${esc(nomeFase(B).replace(/, (your|their) turn$/, ''))}</button><section class="marcador"><div><span>Me</span><b data-t="eu"${t[0] > t[1] ? ' class="frente"' : ''}>${t[0]}</b></div><i>:</i><div><span>Opponent</span><b data-t="ele"${t[1] > t[0] ? ' class="frente"' : ''}>${t[1]}</b></div></section>
  <section><h2>Score by round</h2><div class="rds" role="tablist">${B.pv.map((p, r) => `<button role="tab" data-a="ronda-pv" data-r="${r + 1}" aria-selected="${rv === r + 1}"${r + 1 > B.ronda ? ' class="fut"' : ''}><small>Round ${r + 1}</small><b>${p[0] + 5 * tacR(B, r + 1)[0]}:${p[1] + 5 * tacR(B, r + 1)[1]}</b></button>`).join('')}</div>
  <div class="grupo"><div class="pl cb"><span>Round ${rv}</span><b>Me</b><b>Opp.</b></div>${ls.map(x => `<div class="pl"><span>${esc(x.t)}</span>${[0, 1].map(i => `<button ${linhaP(B, x, rv - 1, i)[1]} aria-label="${i ? 'Opponent' : 'Me'}: ${esc(x.t)}"><span class="cx">${ic('certo')}</span></button>`).join('')}</div>`).join('')}
  <div class="par-r"><b>${ls.length ? 'Objective points, by hand' : 'Objective points'}</b>${[0, 1].map(i => `<div><small>${i ? 'Opponent' : 'Me'}</small>${passo('pv', B.pv[rv - 1][i], `round ${rv}, ${i ? 'opponent' : 'me'}`, `data-r="${rv - 1}" data-i="${i}"`)}</div>`).join('')}</div>
  <div class="pl cb sep"><span>Battle tactics, 5 points each</span><b>Me</b><b>Opp.</b></div>
  ${L.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), tr = B.trs?.[c] || [], j = tr.indexOf(rv), n = j >= 0 ? j : B.tact[c] || 0; return n > 2 ? `<div class="pl"><span><b>${esc(c)}</b><small>All three done</small></span><i></i><i></i></div>` : `<div class="pl"><span><b>${esc(k[1][n][0])}: ${esc(k[1][n][1])}</b><small>${esc(c)}</small></span><button data-a="tatica" data-c="${esc(c)}" data-i="${n}" data-r="${rv}" aria-pressed="${j >= 0}" aria-label="Me: ${esc(k[1][n][1])}"><span class="cx">${ic('certo')}</span></button><i></i></div>`; }).join('')}
  ${NIVEIS.map((n, t) => `<div class="pl"><span><b>${n}</b><small>Opponent’s battle tactic</small></span><i></i><button data-a="te-t" data-r="${rv}" data-t="${t}" aria-pressed="${!!B.tos?.[rv]?.[t]}" aria-label="Opponent: ${n}"><span class="cx">${ic('certo')}</span></button></div>`).join('')}</div></section>
  ${L.fases?.length ? `<section><h2>Great Plan</h2><div class="grupo passos">${L.fases.map(n => { const t = (T.intro(L.f) || '').match(new RegExp(`\\*\\*${n}:?\\*\\*:?([^\\n]*)`)); return `<button data-a="fase-feita" data-v="${esc(n)}" aria-pressed="${!!B.gp?.includes(n)}"><span class="cx">${ic('certo')}</span><span><b>${esc(n)}</b>${t ? `<small>${esc(t[1].replace(/\*\*/g, '').trim())}</small>` : ''}</span></button>`; }).join('')}</div></section>` : ''}
  <section><h2>Battleplan</h2><div class="grupo"><button class="linha" data-a="escolher-plano"><span><small>Battleplan for this game</small><b>${esc(B.plano || 'Choose')}</b></span>${ic('seta')}</button>${B.plano ? '<button class="mais" data-a="ver-plano">Map and analysis of this battleplan</button>' : ''}</div>${pl ? `<div class="hab" style="margin-top:10px"><div class="co">${formatar(pl)}</div></div>` : B.plano ? avisoTextos() : ''}</section>
  <button class="b f" data-a="terminar">Finish and save game</button></main>`;
}

/** Pontos da ronda 5 já marcados: quem os vai pondo sem passar os turnos chega ao fim (pedido do utilizador). Na ronda 5 a jogar, só quando os dois já têm pontos. */
export function acabou(B) {
  const t = tacR(B, 5), r5 = [0, 1].map(i => B.pv[4][i] > 0 || !!B.mk?.[`4.${i}`]?.length || t[i] > 0);
  return B.ronda < 5 ? r5[0] || r5[1] : r5[0] && r5[1];
}
const ABAS = [['fases', 'Phase', 'camadas'], ['unidades', 'Units', 'escudo'], ['placar', 'Score', 'taca']];
export function ecra(ix, L, B, jogadas = '', adv = null, dicas = '') {
  const f = faseDe(B), fim = B.fase === 8 && B.metade === 1 && B.ronda === 5 || acabou(B), prep = !B.fase, t = total(B), prox = { ...B, pc: [...B.pc], prims: [...B.prims || []] }; seguinte(prox);
  const pf = faseDe(prox), rot = fim ? ['End of game', 'Finish game'] : pf === 'turno' ? ['Next turn', prox.meu ? 'My turn' : 'Opponent'] : pf === 'ronda' ? ['Next', `Round ${prox.ronda}`] : ['Next', FASES[prox.fase][1]];
  const faixa = !['unidades', 'placar'].includes(B.vista), passos = Object.keys(CURTO).filter(k => k === 'deploy' ? B.ronda === 1 && !B.metade : k !== 'ronda' || !B.metade);
  const gav = B.gav === 'pas' ? ['Passive abilities', painelPassivas(ix, L, B)] : B.gav === 'adv' ? ['Opponent', painelOponente(ix, L, B, adv, dicas)] : null;
  return `<div class="jogo${B.fase > 1 && !B.meu ? ' dele' : ''}${gav ? ` gv gv-${B.gav}` : ''}"><header class="bt"><div class="col"><div class="bl">${bIc('volta', 'Leave battle mode', 'sair-batalha')}<button class="vez" data-a="turno"><small>${prep ? esc(L.nome || 'Battle') : `Round ${B.ronda} of 5${LONGO[f] && f !== 'ronda' ? `, ${LONGO[f].toLowerCase()}` : ''}`}</small><b>${prep ? 'Deployment' : f === 'ronda' ? 'New round' : B.meu ? 'My turn' : 'Opponent'}${ic('baixo')}</b></button>
    <button class="gb" data-a="gav" data-p="adv" aria-label="Opponent’s list" aria-pressed="${B.gav === 'adv'}">${ic('alvo')}<span>Opp.</span></button><button class="gb" data-a="gav" data-p="pas" aria-pressed="${B.gav === 'pas'}">${ic('livro')}<span>Passive</span></button>
    <button class="chip" data-a="vista" data-p="${B.vista === 'placar' ? 'fases' : 'placar'}" aria-label="Score ${t[0]} to ${t[1]}${B.vista === 'placar' ? '. Back to the phase' : ''}"><b>${t[0]}:${t[1]}</b><small>VP</small></button></div>
    ${faixa ? `<nav class="seg" aria-label="Phases">${passos.map(k => { const n = CURTO[k], i = FASES.findIndex(x => x[0] === k); return `<button data-a="fase" data-i="${i}" style="--p:var(--${CORH.has(k) ? k : 'geral'})"${i === B.fase ? ' aria-current="step"' : i < B.fase ? ' class="ja"' : ''}>${ic(ICF[k])}${n}</button>`; }).join('')}</nav>` : ''}</div></header>
    ${B.vista === 'unidades' ? vistaUnidades(ix, L, B) : B.vista === 'placar' ? vistaPlacar(ix, L, B) : vistaFases(ix, L, B)}
    <div class="bb"><div class="col">${ABAS.map(([k, n, i]) => `<button class="bn" data-a="vista" data-p="${k}"${B.vista === k ? ' aria-current="page"' : ''}>${ic(i)}<span>${n}</span></button>`).join('')}<button class="nx" data-a="${fim ? 'terminar' : 'seguinte'}"><span><small>${rot[0]}</small><b>${rot[1]}</b></span>${ic('seta')}</button></div></div>
    ${gav ? `<div class="veu" data-a="gav" data-p=""></div><aside class="gav" aria-label="${gav[0]}"><header><h2>${gav[0]}</h2>${bIc('fechar', 'Close', 'gav', 'data-p=""')}</header><div class="gc">${gav[1]}</div></aside>` : ''}</div>`;
}

export function procurar(ix, L, B, q) {
  const t = q.toLowerCase().replace(/’/g, "'").trim(), n = s => (s || '').toLowerCase().replace(/’/g, "'");
  if (t.length < 2) return '<p class="mut">Type at least 2 letters. Searches names and text.</p>';
  const r = grupos(ix, L, B).flatMap(g => g.ids.filter(i => n(ix.D.hab[i][0]).includes(t) || n(g.t).includes(t) || n(T.texto(i)).includes(t)).map(i => [n(ix.D.hab[i][0]).includes(t) ? 0 : 1, habilidade(ix, i, { liga: g.liga, de: g.t })]));
  return r.length ? `<div>${r.sort((a, b) => a[0] - b[0]).slice(0, 40).map(x => x[1]).join('')}</div>` : '<p class="mut">Nothing in your list matches that search.</p>';
}
