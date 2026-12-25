// Histórico de partidas: guardar, analisar uma partida e somar estatísticas. As funções de cima são puras, com testes.
import * as R from './regras.js';
import * as M from './matchup.js';
import * as J from './jogadas.js';
import { esc, ic, bIc, CORES, topo, raizTopo, tile } from './ui.js';

const PT = 5; // pontos de cada battle tactic
export const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const soma = l => l.reduce((a, b) => a + b, 0), lim = (v, a, b) => Math.min(b, Math.max(a, v));

/** Pontos de uma batalha a decorrer, com as battle tactics. */
export function pontosDe(j) { const tac = j.bt ? [0, 1].map(i => soma(j.bt.map(x => x[i]))) : [soma(Object.values(j.tact || {})) * PT, (j.te || 0) * PT], obj = [0, 1].map(i => soma(j.pv.map(p => p[i]))); return { obj, tac, tot: [obj[0] + tac[0], obj[1] + tac[1]] }; }
/** Pontos de cada ronda, com as battle tactics (pedido do utilizador: a análise e a tabela tinham só os objetivos). As minhas vão para a ronda guardada em trs, as do oponente para os ticks em tos; as que não têm ronda (partidas antigas) ficam em sem. */
export function porRonda(p) {
  if (p.bt) return { rs: p.pv.map((o, i) => ({ r: i + 1, obj: [...o], bt: [...p.bt[i]], tot: [o[0] + p.bt[i][0], o[1] + p.bt[i][1]] })), sem: [0, 0] };
  const bt = Array.from({ length: 5 }, () => [0, 0]), sem = [0, 0];
  for (const [c, f] of Object.entries(p.tact || {})) for (let i = 0; i < f; i++) { const r = p.trs?.[c]?.[i]; if (r >= 1 && r <= 5) bt[r - 1][0] += PT; else sem[0] += PT; }
  let ticks = 0; for (const [r, a] of Object.entries(p.tos || {})) for (const t of a || []) if (t && r >= 1 && r <= 5) { bt[r - 1][1] += PT; ticks++; }
  sem[1] = Math.max(0, (p.te || 0) - ticks) * PT;
  return { rs: p.pv.map((o, i) => ({ r: i + 1, obj: [...o], bt: bt[i], tot: [o[0] + bt[i][0], o[1] + bt[i][1]] })), sem };
}
/** Fotografia da batalha, para guardar mesmo que a lista mude depois. */
export function registar(ix, L, j, adv) {
  const pr = porRonda(j), bt = pr.sem[0] + pr.sem[1] ? null : pr.rs.map(x => [...x.bt]);
  const us = M.deLista(ix, L), S = adv?.us.length ? J.mesa(ix, L, j, adv) : null, perda = l => Math.round(soma(l.map(x => x.pts * (x.max - x.rest) / x.max))), tocou = Object.values(j.vida).some(v => v?.d) || Object.values(j.inim || {}).some(Boolean);
  const mu = S && us.length ? M.analisar(ix, us, adv.us) : null;
  return { v: 1, id: 'p' + R.novaLista(L.f).id, d: hoje(), eu: { nome: L.nome || ix.f.get(L.f).n, f: L.f, aor: L.aor || null, pts: R.resumo(ix, L).total, us, cartas: [...L.cartas], lid: L.id }, ele: { nome: adv && !adv.minha ? adv.nome || '' : '', f: adv?.f || null, us: adv?.us || [] },
    plano: j.plano, rondas: Math.max(j.ronda, ...j.pv.map((p, i) => p[0] || p[1] ? i + 1 : 0), ...Object.values(j.trs || {}).flat().filter(Number), ...Object.keys(j.tos || {}).filter(r => j.tos[r].some(Boolean)).map(Number)), // há quem marque pontos sem avançar a ronda
    pv: j.pv.map(p => [...p]), tact: { ...j.tact }, trs: JSON.parse(JSON.stringify(j.trs || {})), te: j.te || 0, tos: JSON.parse(JSON.stringify(j.tos || {})), ...(bt ? { bt } : {}), prims: [...(j.prims || [])], dano: S && tocou ? [perda(S.todos.ele), perda(S.todos.eu)] : null, prev: { mu: mu ? mu.nota : null, pl: null }, res: null, nota: '', ev: '' };
}
export function resultado(p) {
  const t = p.tot ? { tot: p.tot, obj: null, tac: null } : pontosDe(p), dif = t.tot[0] - t.tot[1], auto = Math.sign(dif) || (t.tac ? Math.sign(t.tac[0] - t.tac[1]) : 0), fixo = p.res !== null && p.res !== undefined, v = fixo ? p.res : auto; // com pontos iguais ganha quem fez mais battle tactics
  const nome = fixo && p.res !== auto ? ['Loss', 'Draw', 'Win'][v + 1] : !v ? 'Draw' : `${Math.abs(dif) >= 5 ? 'Major' : 'Minor'} ${v > 0 ? 'victory' : 'loss'}`;
  return { ...t, dif, v, nome };
}
/** Rondas em que alguém jogou dois turnos seguidos: foi segundo numa e primeiro na seguinte. */
export const turnosDuplos = p => (p.prims || []).flatMap((x, i) => i && x && p.prims[i - 1] && x !== p.prims[i - 1] ? [{ r: i + 1, quem: x }] : []);

const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`, sinal = n => n > 0 ? `+${n}` : `${n}`.replace('-', '−');
/** O que explica o resultado de uma partida: [tom, frase]. */
export function analisar(ix, p) {
  const r = resultado(p), o = [], mais = (t, s) => o.push([t, s]); if (p.tot) return o;
  const n = Math.max(1, p.rondas || 5), rs = porRonda(p).rs.slice(0, n).map(x => ({ r: x.r, d: x.tot[0] - x.tot[1], eu: x.tot[0], ele: x.tot[1] })), dObj = r.obj[0] - r.obj[1], dTac = r.tac[0] - r.tac[1];
  if (dObj || dTac) mais(Math.sign(dObj + dTac), dObj && dTac && Math.sign(dObj) !== Math.sign(dTac) ? `${dObj > 0 ? 'You gained' : 'You lost'} ${Math.abs(dObj)} points on objectives and ${dTac > 0 ? 'recovered' : 'gave away'} ${Math.abs(dTac)} on battle tactics.` : `The difference came ${Math.abs(dObj) >= Math.abs(dTac) ? `mostly from objectives (${sinal(dObj)}${dTac ? `, and ${sinal(dTac)} on battle tactics` : ''})` : `mostly from battle tactics (${sinal(dTac)}${dObj ? `, and ${sinal(dObj)} on objectives` : ''})`}.`);
  const pior = [...rs].sort((a, b) => a.d - b.d)[0], melhor = [...rs].sort((a, b) => b.d - a.d)[0];
  if (pior.d <= -3) { const dp = turnosDuplos(p).find(x => x.r === pior.r && x.quem === 'ele'); mais(-1, `Worst round: round ${pior.r}, ${pior.eu} to ${pior.ele}.${dp ? ' The opponent took two turns in a row there.' : ''}`); }
  if (melhor.d >= 3) { const dp = turnosDuplos(p).find(x => x.r === melhor.r && x.quem === 'eu'); mais(1, `Best round: round ${melhor.r}, ${melhor.eu} to ${melhor.ele}.${dp ? ' You took two turns in a row there.' : ''}`); }
  const falta = n * 10 - r.obj[0]; if (falta >= 15) { const z = [...rs].sort((a, b) => a.eu - b.eu).filter(x => x.eu <= 4).slice(0, 2).map(x => x.r).sort(); mais(0, `You scored ${r.obj[0]} of ${n * 10} possible objective points.${z.length ? ` Most were missed in${z.length > 1 ? ' rounds' : ' round'} ${z.join(' and ')}.` : ''}`); } else if (n === 5) mais(1, `You scored ${r.obj[0]} of 50 possible objective points, which is very good.`);
  mais(Math.sign(r.tac[0] - r.tac[1]), `Battle tactics: you completed ${r.tac[0] / PT} for ${r.tac[0]} points, the opponent ${r.tac[1] / PT} for ${r.tac[1]}.`);
  for (const c of p.eu.cartas || []) { const k = ix.D.cartas.find(x => x[0] === c), f = p.tact?.[c] || 0; if (k && f < 3 && n >= 4) mais(0, f ? `On ${c} you stopped at ${k[1][f][1]} (${k[1][f][0]}). That cost ${(3 - f) * PT} points.` : `You completed no battle tactics from ${c}: ${3 * PT} points left unscored.`); }
  if (p.dano && p.dano[0] + p.dano[1] > 0) mais(Math.sign(p.dano[0] - p.dano[1]), `By the damage recorded, you destroyed ${p.dano[0]} pts and lost ${p.dano[1]} pts.${r.v < 0 && p.dano[0] > p.dano[1] + 200 ? ' You won the fights and lost the objectives: next game, keep units back to score.' : r.v > 0 && p.dano[1] > p.dano[0] + 200 ? ' You lost more models but played the objectives better.' : ''}`);
  const V = ['unfavourable', 'even', 'favourable'], pm = p.prev?.mu, pb = null; // a nota por battleplan saiu: não previa nada
  if (pm !== null && pm !== undefined || pb !== null && pb !== undefined) { const s = [pm !== null && pm !== undefined ? `a damage match-up that was ${V[pm]}` : '', pb !== null && pb !== undefined ? `a battleplan that was ${V[pb]}` : ''].filter(Boolean).join(' and '), e = [pm, pb].filter(x => x !== null && x !== undefined).map(x => x - 1), md = soma(e) / e.length; mais(0, `The app predicted ${s}.${md < 0 && r.v > 0 ? ' You beat the prediction.' : md > 0 && r.v < 0 ? ' It went worse than expected.' : ''}`); }
  return o;
}

/** Somas por lista, fação adversária, battleplan e ronda. */
export function estatisticas(H) {
  const grupo = f => { const m = new Map(); for (const p of H) { const k = f(p); if (!k) continue; if (!m.has(k)) m.set(k, { k, n: 0, w: 0, d: 0, l: 0, dif: 0 }); const g = m.get(k), r = resultado(p); g.n++; g[r.v > 0 ? 'w' : r.v ? 'l' : 'd']++; g.dif += r.dif; } return [...m.values()].map(g => ({ ...g, dif: g.dif / g.n })).sort((a, b) => b.n - a.n || b.w - a.w); };
  const c = H.filter(p => !p.tot), ronda = [0, 1, 2, 3, 4].map(i => { const l = c.filter(p => (p.rondas || 5) > i).map(p => porRonda(p).rs[i].tot); return { r: i + 1, n: l.length, eu: l.length ? soma(l.map(x => x[0])) / l.length : 0, ele: l.length ? soma(l.map(x => x[1])) / l.length : 0 }; });
  const cartas = {}; for (const p of c) for (const k of p.eu.cartas || []) { const x = cartas[k] ||= { k, n: 0, f: 0 }; x.n++; x.f += p.tact?.[k] || 0; }
  const prim = { eu: [0, 0], ele: [0, 0] }; for (const p of c) { const x = p.prims?.[0]; if (prim[x]) { prim[x][1]++; if (resultado(p).v > 0) prim[x][0]++; } }
  const t = H.map(resultado), semRonda = c.filter(p => { const x = porRonda(p).sem; return x[0] + x[1] > 0; }).length; return { semRonda, n: H.length, w: t.filter(x => x.v > 0).length, d: t.filter(x => !x.v).length, l: t.filter(x => x.v < 0).length, dif: H.length ? soma(t.map(x => x.dif)) / H.length : 0, tac: c.length ? soma(c.map(p => pontosDe(p).tac[0])) / c.length / PT : null, completas: c.length,
    listas: grupo(p => p.eu.nome), facoes: grupo(p => p.ele.f), planos: grupo(p => p.plano), ronda, cartas: Object.values(cartas).map(x => ({ ...x, f: x.f / x.n })).sort((a, b) => b.n - a.n), prim };
}
const MIN = 4; // com menos partidas não se tira conclusões
export function padroes(ix, H) {
  const e = estatisticas(H), o = [], dec = v => Math.abs(v).toLocaleString('en-GB', { maximumFractionDigits: 1 }); if (e.completas >= MIN) {
    const rs = e.ronda.filter(x => x.n >= MIN).map(x => ({ ...x, d: x.eu - x.ele })).sort((a, b) => a.d - b.d); if (rs[0]?.d <= -1.5) o.push(`You tend to fall behind in round ${rs[0].r}: on average, ${dec(rs[0].d)} points fewer than the opponent.`); const m = rs.at(-1); if (m?.d >= 1.5) o.push(`Your strongest round is round ${m.r}, with ${dec(m.d)} points more than the opponent on average.`);
    const c = e.cartas.filter(x => x.n >= MIN).sort((a, b) => a.f - b.f); if (c.length > 1 && c.at(-1).f - c[0].f >= .7) o.push(`With ${c.at(-1).k} you complete ${dec(c.at(-1).f)} battle tactics per game, and only ${dec(c[0].f)} with ${c[0].k}.`);
    if (e.prim.eu[1] >= MIN && e.prim.ele[1] >= MIN) { const a = e.prim.eu[0] / e.prim.eu[1], b = e.prim.ele[0] / e.prim.ele[1]; if (Math.abs(a - b) >= .25) o.push(`You win more when you go ${a > b ? 'first' : 'second'} in round 1: ${Math.round(Math.max(a, b) * 100)}% against ${Math.round(Math.min(a, b) * 100)}%.`); } }
  const ruim = e.facoes.filter(x => x.n >= MIN && x.w / x.n <= .34)[0]; if (ruim) o.push(`Against ${ix.f.get(ruim.k)?.n || ruim.k} you won ${ruim.w} of ${ruim.n}. That match-up is worth practising.`);
  return o;
}
/** Aceita só a forma esperada: vem do browser ou de um ficheiro. */
export function sanear(ix, l) {
  const tx = (x, n = 80) => typeof x === 'string' ? x.slice(0, n) : '', num = (x, a = 0, b = 999) => Number.isFinite(+x) ? lim(Math.round(+x), a, b) : 0, fac = x => ix.f.has(x) ? x : null, us = l => M.sanear(ix, [{ id: 'x', us: Array.isArray(l) ? l : [] }])[0].us, par = x => Array.isArray(x) && x.length === 2 ? [num(x[0]), num(x[1])] : null, v3 = x => [0, 1, 2].includes(x) ? x : null;
  return (Array.isArray(l) ? l : []).filter(p => p?.v === 1 && typeof p.id === 'string' && p.eu && fac(p.eu.f)).slice(0, 1000).map(p => { const cartas = (Array.isArray(p.eu.cartas) ? p.eu.cartas : []).filter(c => ix.D.cartas.some(x => x[0] === c)).slice(0, 2);
    return { v: 1, id: p.id.slice(0, 40), d: /^\d{4}-\d\d-\d\d$/.test(p.d) ? p.d : hoje(), eu: { nome: tx(p.eu.nome), f: p.eu.f, aor: ix.f.get(p.eu.f).aor.some(a => a.id === p.eu.aor) ? p.eu.aor : null, pts: num(p.eu.pts, 0, 9999), us: us(p.eu.us), cartas, lid: tx(p.eu.lid, 40) }, ele: { nome: tx(p.ele?.nome), f: fac(p.ele?.f), us: us(p.ele?.us) },
      plano: ix.D.planos.some(x => x[0] === p.plano) ? p.plano : null, ...(par(p.tot) ? { tot: par(p.tot) } : {}), rondas: num(p.rondas, 1, 5) || 5, pv: Array.from({ length: 5 }, (_, i) => par(p.pv?.[i]) || [0, 0]), tact: Object.fromEntries(cartas.map(c => [c, num(p.tact?.[c], 0, 3)])), trs: Object.fromEntries(cartas.map(c => [c, (Array.isArray(p.trs?.[c]) ? p.trs[c] : []).slice(0, 3).map(x => num(x, 0, 5))])), te: num(p.te, 0, 6), ...(Array.isArray(p.bt) ? { bt: Array.from({ length: 5 }, (_, i) => [0, 1].map(k => Math.round(num(p.bt[i]?.[k], 0, 10) / PT) * PT)) } : {}), tos: Object.fromEntries(Object.entries(p.tos && typeof p.tos === 'object' ? p.tos : {}).filter(([r]) => /^[1-5]$/.test(r)).map(([r, a]) => [r, [0, 1, 2].map(i => Array.isArray(a) && a[i] ? 1 : 0)])),
      prims: (Array.isArray(p.prims) ? p.prims : []).slice(0, 5).map(x => x === 'eu' || x === 'ele' ? x : null), dano: par(p.dano?.map?.(x => x)) ? p.dano.map(x => num(x, 0, 9999)) : null, prev: { mu: v3(p.prev?.mu), pl: v3(p.prev?.pl) }, res: [-1, 0, 1].includes(p.res) ? p.res : null, nota: tx(p.nota, 2000), ev: tx(p.ev) }; });
}

// ---------- ecrã ----------
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const dia = (s, a) => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(a ? { year: 'numeric' } : {}) }); }, TOM = { '-1': 'mau', 0: '', 1: 'bom' };
const nomeAdv = (ix, p) => p.ele.nome || (p.ele.f ? ix.f.get(p.ele.f).n : 'Opponent'), med = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('en-GB', { maximumFractionDigits: 1 })}`;
const tab = (t, l, nome) => l.length ? sec(t, `<div class="grupo"><table class="mini"><thead><tr><th></th><th>Games</th><th>W-D-L</th><th>Difference</th></tr></thead><tbody>${l.map(x => `<tr><td><b>${esc(nome(x.k))}</b></td><td>${x.n}</td><td>${x.w}-${x.d}-${x.l}</td><td class="${TOM[Math.sign(Math.round(x.dif))]}">${med(x.dif)}</td></tr>`).join('')}</tbody></table></div>`) : '';

export function inicio(ix, H) {
  const l = [...H].sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id)), e = estatisticas(H), pd = padroes(ix, H), bt = `<button class="mais solta" data-a="hi-manual">${ic('mais')}Add a past game</button>`;
  if (!H.length) return `<main class="col editor raizm">${raizTopo('Games', bIc('mais', 'Add a past game', 'hi-manual'))}<div class="vazio"><h2>No games saved yet</h2><p>At the end of a battle, tap Finish and save the game. The app shows where you won and lost points and builds up your stats.</p></div>${bt}</main>`;
  return `<main class="col editor raizm">${raizTopo('Games', bIc('mais', 'Add a past game', 'hi-manual'))}
    <div class="grupo res placar"><span><b class="n">${e.w}-${e.d}-${e.l}</b><small>won-drawn-lost</small></span><span><b class="n">${Math.round(e.w / e.n * 100)}%</b><small>wins</small></span><span><b class="n">${med(e.dif)}</b><small>average difference</small></span></div>
    ${pd.length ? sec('Patterns', `<div class="grupo cruz">${pd.map(x => `<p>${esc(x)}</p>`).join('')}</div>`) : H.length < MIN ? `<p class="mut">From ${MIN} games onwards, the app points out patterns in your games.</p>` : ''}
    ${sec('Games', `<div class="grupo">${l.map(p => { const r = resultado(p); return `<button class="linha fac" style="--f:${CORES[p.eu.f]}" data-a="hi-ver" data-id="${esc(p.id)}" data-k="${esc(p.id)}">${tile(p.eu.f)}<span><b>${esc(nomeAdv(ix, p))}</b><small>${esc([dia(p.d), p.eu.nome, p.plano].filter(Boolean).join(', '))}</small></span><span class="n">${r.tot[0]}–${r.tot[1]}<small class="${TOM[r.v]}">${r.nome}</small></span>${ic('seta')}</button>`; }).join('')}</div>${bt}`)}
    ${e.completas ? sec('Average per round', `<div class="grupo"><table class="mini"><thead><tr><th>Round</th><th>Me</th><th>Opponent</th><th>Difference</th></tr></thead><tbody>${e.ronda.filter(x => x.n).map(x => `<tr><td><b>${x.r}</b></td><td>${x.eu.toLocaleString('en-GB', { maximumFractionDigits: 1 })}</td><td>${x.ele.toLocaleString('en-GB', { maximumFractionDigits: 1 })}</td><td class="${TOM[Math.sign(Math.round(x.eu - x.ele))]}">${med(x.eu - x.ele)}</td></tr>`).join('')}</tbody></table></div><p class="mut nt">Objective points plus the battle tactics recorded in each round. On battle tactics you complete ${e.tac.toLocaleString('en-GB', { maximumFractionDigits: 1 })} per game, of 6.${e.semRonda ? ` ${pl(e.semRonda, 'game has', 'games have')} battle tactics with no round: open ${e.semRonda === 1 ? 'it' : 'them'} and tap Edit to place them.` : ''}</p>`) : ''}
    ${tab('By list', e.listas, k => k)}${tab('Against each faction', e.facoes, k => ix.f.get(k)?.n || k)}${tab('By battleplan', e.planos, k => k)}
    ${e.cartas.length ? sec('Battle tactics', `<div class="grupo"><table class="mini"><thead><tr><th>Card</th><th>Games</th><th>Completed, of 3</th></tr></thead><tbody>${e.cartas.map(x => `<tr><td><b>${esc(x.k)}</b></td><td>${x.n}</td><td>${x.f.toLocaleString('en-GB', { maximumFractionDigits: 1 })}</td></tr>`).join('')}</tbody></table></div>`) : ''}
    <p class="mut nt">Games stay on this device only. To keep them elsewhere, use Save backup in Options.</p></main>`;
}
export function detalhe(ix, p) {
  const r = resultado(p), a = analisar(ix, p), A = p.eu.aor && ix.f.get(p.eu.f).aor.find(x => x.id === p.eu.aor), lista = us => M.agrupar(ix, us).map(x => `${x.q > 1 ? `${x.q}× ` : ''}${x.u.n}${x.r ? ' (reinforced)' : ''}`).join(', ');
  return `${topo(`vs ${nomeAdv(ix, p)}`, 'hi-volta', { f: p.eu.f })}<main class="col editor">
    <div class="grupo"><div class="res placar"><span><b class="n">${r.tot[0]}</b><small>me</small></span><span><b class="nota-mu ${TOM[r.v]}">${r.nome}</b><small>${esc(dia(p.d, 1))}</small></span><span><b class="n">${r.tot[1]}</b><small>opponent</small></span></div>
      <div class="cruz"><p><b>${esc(p.eu.nome)}</b> (${esc(ix.f.get(p.eu.f).n)}${A ? `, ${esc(A.n)}` : ''})${p.ele.f ? ` against ${esc(ix.f.get(p.ele.f).n)}` : ''}.${p.plano ? ` ${esc(p.plano)}.` : ''}${p.ev ? ` ${esc(p.ev)}.` : ''}</p></div></div>
    ${a.length ? sec('Analysis', `<div class="grupo cruz ana">${a.map(([t, x]) => `<p class="${TOM[t]}">${esc(x)}</p>`).join('')}</div>`) : p.tot ? '<p class="mut">This game only has the final result, so there is no round-by-round analysis.</p>' : ''}
    ${p.tot ? '' : (() => { const pr = porRonda(p), cel = (o, b) => `<b>${o + b}</b><small class="mut">${o} obj.${b ? ` + ${b} BT` : ''}</small>`; return sec('Points', `<div class="grupo"><table class="mini pts"><thead><tr><th>Round</th><th>Me</th><th>Opponent</th></tr></thead><tbody>${pr.rs.slice(0, p.rondas).map((x, i) => `<tr><td><b>${i + 1}</b>${p.prims[i] ? `<small class="mut">${p.prims[i] === 'eu' ? 'You' : 'Opp.'} first</small>` : ''}</td><td>${cel(x.obj[0], x.bt[0])}</td><td>${cel(x.obj[1], x.bt[1])}</td></tr>`).join('')}${pr.sem[0] || pr.sem[1] ? `<tr><td><b>Battle tactics</b><small class="mut">round not recorded</small></td><td>${pr.sem[0]}</td><td>${pr.sem[1]}</td></tr>` : ''}<tr><td><b>Objectives</b></td><td>${r.obj[0]}</td><td>${r.obj[1]}</td></tr><tr><td><b>Battle tactics</b></td><td>${r.tac[0]}</td><td>${r.tac[1]}</td></tr><tr><td><b>Total</b></td><td><b>${r.tot[0]}</b></td><td><b>${r.tot[1]}</b></td></tr></tbody></table></div><p class="mut nt">Each round: objective points plus battle tactics (BT, 5 points each).</p>`); })()}
    ${!p.tot && p.eu.cartas.length ? sec('My battle tactics', `<div class="grupo cruz">${p.eu.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), f = p.tact[c] || 0; return `<p><b>${esc(c)}:</b> ${f ? k[1].slice(0, f).map((x, i) => `${esc(x[1])}${p.trs[c]?.[i] ? ` (round ${p.trs[c][i]})` : ''}`).join(', ') : 'none completed'}.</p>`; }).join('')}</div>`) : ''}
    ${p.nota ? sec('Notes', `<div class="grupo cruz"><p style="white-space:pre-wrap">${esc(p.nota)}</p></div>`) : ''}
    ${p.eu.us.length || p.ele.us.length ? sec('Lists', `<div class="grupo cruz">${p.eu.us.length ? `<p><b>Me:</b> ${esc(lista(p.eu.us))}.</p>` : ''}${p.ele.us.length ? `<p><b>Opponent:</b> ${esc(lista(p.ele.us))}.</p>` : ''}</div>`) : ''}
    <div class="acoes"><button class="b" data-a="hi-editar">Edit</button><button class="b p" data-a="hi-apagar">Delete game</button></div></main>`;
}
/** Pontos de cada ronda, para corrigir antes de guardar ou depois: objetivos e battle tactics (número delas) de cada lado. */
function tabelaRondas(p) {
  const pr = porRonda(p), n = (k, v, mx) => `<input class="proc num" data-h="${k}" value="${v}" type="number" inputmode="numeric" min="0" max="${mx}" aria-label="${k}">`;
  const falta = pr.sem[0] + pr.sem[1];
  return `<div class="grupo"><table class="mini edita"><thead><tr><th>Round</th><th>Me</th><th>BT</th><th>Opp.</th><th>BT</th></tr></thead><tbody>${pr.rs.map((x, r) => `<tr><td><b>${r + 1}</b></td><td>${n(`pv.${r}.0`, x.obj[0], 40)}</td><td>${n(`bt.${r}.0`, x.bt[0] / PT, 2)}</td><td>${n(`pv.${r}.1`, x.obj[1], 40)}</td><td>${n(`bt.${r}.1`, x.bt[1] / PT, 2)}</td></tr>`).join('')}</tbody></table></div><p class="mut nt">Objective points and battle tactics completed (BT, 5 points each) in each round.${falta ? ` ${pr.sem[1] ? `${pr.sem[1] / PT} of the opponent’s` : ''}${pr.sem[0] && pr.sem[1] ? ' and ' : ''}${pr.sem[0] ? `${pr.sem[0] / PT} of yours` : ''} have no round yet: put them in the round they were scored.` : ''}</p>`;
}
/** Formulário de fim de jogo, de edição e de partida antiga. fim: {modo, p}. */
export function formulario(ix, fim, listas) {
  const p = fim.p, m = fim.modo, r = resultado(p), campo = (k, t, c) => `<label class="campo-h"><span>${t}</span>${c}</label>`, opt = (v, t, s) => `<option value="${esc(v)}"${String(v) === String(s ?? '') ? ' selected' : ''}>${esc(t)}</option>`, sel = (k, l, s) => `<select class="proc" data-h="${k}">${l.map(([v, t]) => opt(v, t, s)).join('')}</select>`, ent = (k, v, x = '') => `<input class="proc" data-h="${k}" value="${esc(v ?? '')}" ${x}>`;
  return { t: m === 'fim' ? 'Finish game' : m === 'manual' ? 'Past game' : 'Edit game', c: `${p.tot ? '' : `<div class="grupo res placar"><span><b class="n">${r.tot[0]}</b><small>me</small></span><span><b class="nota-mu ${TOM[r.v]}">${r.nome}</b><small>by points</small></span><span><b class="n">${r.tot[1]}</b><small>opponent</small></span></div>${m === 'fim' ? '<p class="mut">If the points are wrong, close this and fix them in Score before saving.</p>' : ''}`}
    ${p.tot ? '' : tabelaRondas(p)}
    ${m === 'manual' ? campo('lista', 'My list', sel('lista', [...listas.map(l => ['l:' + l.id, l.nome || 'Unnamed list']), ...ix.D.fac.map(f => ['f:' + f.id, `Another ${f.n} list`])], fim.lista)) : ''}
    ${p.tot ? `<div class="duas">${campo('t0', 'My points', ent('t0', p.tot[0], 'type="number" inputmode="numeric" min="0" max="80"'))}${campo('t1', 'Opponent’s points', ent('t1', p.tot[1], 'type="number" inputmode="numeric" min="0" max="80"'))}</div>` : ''}
    ${campo('nome', 'Opponent', ent('nome', p.ele.nome, 'placeholder="Name" maxlength="80" autocomplete="off" data-1p-ignore data-lpignore="true"'))}${campo('fac', 'Opponent’s faction', sel('fac', [['', 'Not set'], ...ix.D.fac.map(f => [f.id, f.n])], p.ele.f))}
    ${campo('plano', 'Battleplan', sel('plano', [['', 'Not set'], ...ix.D.planos.map(x => [x[0], x[0]])], p.plano))}
    <div class="duas">${campo('d', 'Date', ent('d', p.d, 'type="date"'))}${campo('res', 'Result', sel('res', [['', 'By points'], ['1', 'Win'], ['0', 'Draw'], ['-1', 'Loss']], p.res))}</div>
    ${campo('ev', 'Event or place', ent('ev', p.ev, 'placeholder="Optional" maxlength="80"'))}${campo('nota', 'Notes', `<textarea class="proc" data-h="nota" rows="4" placeholder="What went well, what you would do differently">${esc(p.nota)}</textarea>`)}
    <button class="b f" data-a="hi-guardar">Save game</button>` };
}
/** Aplica um campo do formulário à partida. */
export function preencher(ix, fim, k, v, listas) {
  const p = fim.p; if (k === 'nome') p.ele.nome = v; else if (k === 'fac') { if (v !== p.ele.f) { p.ele.f = v || null; if (p.ele.us.length && !p.ele.us.some(x => ix.u.get(x.u)?.f === v)) p.ele.us = []; } } else if (k === 'plano') p.plano = v || null; else if (k === 'd') p.d = v || hoje(); else if (k === 'res') p.res = v === '' ? null : +v; else if (k === 'ev' || k === 'nota') p[k] = v; else if (k === 't0' || k === 't1') p.tot[+k[1]] = lim(parseInt(v) || 0, 0, 999);
  else if (/^(pv|bt)\.[0-4]\.[01]$/.test(k)) { const [c, r, i] = k.split('.'); if (c === 'pv') p.pv[r][i] = lim(parseInt(v) || 0, 0, 99); else { if (!p.bt) p.bt = porRonda(p).rs.map(x => [...x.bt]); p.bt[r][i] = lim(parseInt(v) || 0, 0, 2) * PT; } p.rondas = Math.max(p.rondas || 1, ...p.pv.map((x, j) => x[0] || x[1] || p.bt?.[j][0] || p.bt?.[j][1] ? j + 1 : 0)); }
  else if (k === 'lista') { fim.lista = v; const l = v.startsWith('l:') && listas.find(x => x.id === v.slice(2)), f = l ? l.f : v.slice(2); p.eu = { nome: l ? l.nome || ix.f.get(f).n : ix.f.get(f).n, f, aor: l?.aor || null, pts: l ? R.resumo(ix, l).total : 0, us: l ? M.deLista(ix, l) : [], cartas: [], lid: l?.id || '' }; }
}
export function manual(ix, listas) { const l = listas[0], fim = { modo: 'manual', p: { v: 1, id: 'p' + R.novaLista('StD').id, d: hoje(), eu: null, ele: { nome: '', f: null, us: [] }, plano: null, tot: [0, 0], rondas: 5, pv: Array.from({ length: 5 }, () => [0, 0]), tact: {}, trs: {}, te: 0, prims: [], dano: null, prev: { mu: null, pl: null }, res: null, nota: '', ev: '' } }; preencher(ix, fim, 'lista', l ? 'l:' + l.id : 'f:' + ix.D.fac[0].id, listas); return fim; }
