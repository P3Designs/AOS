// Histórico de partidas: guardar, analisar uma partida e somar estatísticas. As funções de cima são puras, com testes.
import * as R from './regras.js';
import * as M from './matchup.js';
import * as P from './planos.js';
import * as J from './jogadas.js';
import { esc, ic, bIc, CORES } from './ui.js';

const PT = 5; // pontos de cada battle tactic
export const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const soma = l => l.reduce((a, b) => a + b, 0), lim = (v, a, b) => Math.min(b, Math.max(a, v));

/** Pontos de uma batalha a decorrer, com as battle tactics. */
export function pontosDe(j) { const tac = [soma(Object.values(j.tact || {})) * PT, (j.te || 0) * PT], obj = [0, 1].map(i => soma(j.pv.map(p => p[i]))); return { obj, tac, tot: [obj[0] + tac[0], obj[1] + tac[1]] }; }
/** Fotografia da batalha, para guardar mesmo que a lista mude depois. */
export function registar(ix, L, j, adv) {
  const us = M.deLista(ix, L), S = adv?.us.length ? J.mesa(ix, L, j, adv) : null, perda = l => Math.round(soma(l.map(x => x.pts * (x.max - x.rest) / x.max))), tocou = Object.values(j.vida).some(v => v?.d) || Object.values(j.inim || {}).some(Boolean);
  const mu = S && us.length ? M.analisar(ix, us, adv.us) : null, pl = j.plano && us.length ? P.avaliar(ix, us, S ? adv.us : null).planos.find(p => p.nome === j.plano) : null;
  return { v: 1, id: 'p' + R.novaLista(L.f).id, d: hoje(), eu: { nome: L.nome || ix.f.get(L.f).n, f: L.f, aor: L.aor || null, pts: R.resumo(ix, L).total, us, cartas: [...L.cartas], lid: L.id }, ele: { nome: adv && !adv.minha ? adv.nome || '' : '', f: adv?.f || null, us: adv?.us || [] },
    plano: j.plano, rondas: Math.max(j.ronda, ...j.pv.map((p, i) => p[0] || p[1] ? i + 1 : 0)), // há quem marque pontos sem avançar a ronda
    pv: j.pv.map(p => [...p]), tact: { ...j.tact }, trs: JSON.parse(JSON.stringify(j.trs || {})), te: j.te || 0, prims: [...(j.prims || [])], dano: S && tocou ? [perda(S.todos.ele), perda(S.todos.eu)] : null, prev: { mu: mu ? mu.nota : null, pl: pl ? pl.v : null }, res: null, nota: '', ev: '' };
}
export function resultado(p) {
  const t = p.tot ? { tot: p.tot, obj: null, tac: null } : pontosDe(p), dif = t.tot[0] - t.tot[1], auto = Math.sign(dif) || (t.tac ? Math.sign(t.tac[0] - t.tac[1]) : 0), fixo = p.res !== null && p.res !== undefined, v = fixo ? p.res : auto; // com pontos iguais ganha quem fez mais battle tactics
  const nome = fixo && p.res !== auto ? ['Derrota', 'Empate', 'Vitória'][v + 1] : !v ? 'Empate' : `${Math.abs(dif) >= 5 ? 'Major' : 'Minor'} ${v > 0 ? 'victory' : 'loss'}`;
  return { ...t, dif, v, nome };
}
/** Rondas em que alguém jogou dois turnos seguidos: foi segundo numa e primeiro na seguinte. */
export const turnosDuplos = p => (p.prims || []).flatMap((x, i) => i && x && p.prims[i - 1] && x !== p.prims[i - 1] ? [{ r: i + 1, quem: x }] : []);

const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`, sinal = n => n > 0 ? `+${n}` : `${n}`.replace('-', '−');
/** O que explica o resultado de uma partida: [tom, frase]. */
export function analisar(ix, p) {
  const r = resultado(p), o = [], mais = (t, s) => o.push([t, s]); if (p.tot) return o;
  const n = Math.max(1, p.rondas || 5), rs = p.pv.slice(0, n).map((x, i) => ({ r: i + 1, d: x[0] - x[1], eu: x[0], ele: x[1] })), dObj = r.obj[0] - r.obj[1], dTac = r.tac[0] - r.tac[1];
  if (dObj || dTac) mais(Math.sign(dObj + dTac), dObj && dTac && Math.sign(dObj) !== Math.sign(dTac) ? `${dObj > 0 ? 'Ganhaste' : 'Perdeste'} ${Math.abs(dObj)} pontos nos objetivos e ${dTac > 0 ? 'recuperaste' : 'deixaste fugir'} ${Math.abs(dTac)} nas battle tactics.` : `A diferença veio ${Math.abs(dObj) >= Math.abs(dTac) ? `sobretudo dos objetivos (${sinal(dObj)}${dTac ? `, e ${sinal(dTac)} nas battle tactics` : ''})` : `sobretudo das battle tactics (${sinal(dTac)}${dObj ? `, e ${sinal(dObj)} nos objetivos` : ''})`}.`);
  const pior = [...rs].sort((a, b) => a.d - b.d)[0], melhor = [...rs].sort((a, b) => b.d - a.d)[0];
  if (pior.d <= -3) { const dp = turnosDuplos(p).find(x => x.r === pior.r && x.quem === 'ele'); mais(-1, `A pior ronda foi a ${pior.r}: ${pior.eu} contra ${pior.ele}.${dp ? ' Ele jogou aí dois turnos seguidos.' : ''}`); }
  if (melhor.d >= 3) { const dp = turnosDuplos(p).find(x => x.r === melhor.r && x.quem === 'eu'); mais(1, `A melhor ronda foi a ${melhor.r}: ${melhor.eu} contra ${melhor.ele}.${dp ? ' Jogaste aí dois turnos seguidos.' : ''}`); }
  const falta = n * 10 - r.obj[0]; if (falta >= 15) { const z = [...rs].sort((a, b) => a.eu - b.eu).filter(x => x.eu <= 4).slice(0, 2).map(x => x.r).sort(); mais(0, `Fizeste ${r.obj[0]} dos ${n * 10} pontos de objetivos possíveis.${z.length ? ` Faltaram mais na${z.length > 1 ? 's rondas' : ' ronda'} ${z.join(' e ')}.` : ''}`); } else if (n === 5) mais(1, `Fizeste ${r.obj[0]} dos 50 pontos de objetivos possíveis, o que é muito bom.`);
  for (const c of p.eu.cartas || []) { const k = ix.D.cartas.find(x => x[0] === c), f = p.tact?.[c] || 0; if (k && f < 3 && n >= 4) mais(0, f ? `Na carta ${c} ficaste por ${k[1][f][1]} (${k[1][f][0]}). Perdeste aí ${(3 - f) * PT} pontos.` : `Não fizeste nenhuma battle tactic da carta ${c}: ficaram ${3 * PT} pontos por fazer.`); }
  if (p.dano && p.dano[0] + p.dano[1] > 0) mais(Math.sign(p.dano[0] - p.dano[1]), `No dano marcado, destruíste ${p.dano[0]} pts e perdeste ${p.dano[1]} pts.${r.v < 0 && p.dano[0] > p.dano[1] + 200 ? ' Ganhaste as lutas e perdeste os objetivos: no próximo jogo, guarda unidades para pontuar.' : r.v > 0 && p.dano[1] > p.dano[0] + 200 ? ' Perdeste mais miniaturas, mas jogaste melhor os objetivos.' : ''}`);
  const V = ['desfavorável', 'equilibrado', 'favorável'], pm = p.prev?.mu, pb = p.prev?.pl;
  if (pm !== null && pm !== undefined || pb !== null && pb !== undefined) { const s = [pm !== null && pm !== undefined ? `o match-up ${V[pm]} no dano` : '', pb !== null && pb !== undefined ? `o battleplan ${V[pb]}` : ''].filter(Boolean).join(' e '), e = [pm, pb].filter(x => x !== null && x !== undefined).map(x => x - 1), md = soma(e) / e.length; mais(0, `A app previa ${s}.${md < 0 && r.v > 0 ? ' Contrariaste a previsão.' : md > 0 && r.v < 0 ? ' Correu pior do que se esperava.' : ''}`); }
  return o;
}

/** Somas por lista, fação adversária, battleplan e ronda. */
export function estatisticas(H) {
  const grupo = f => { const m = new Map(); for (const p of H) { const k = f(p); if (!k) continue; if (!m.has(k)) m.set(k, { k, n: 0, w: 0, d: 0, l: 0, dif: 0 }); const g = m.get(k), r = resultado(p); g.n++; g[r.v > 0 ? 'w' : r.v ? 'l' : 'd']++; g.dif += r.dif; } return [...m.values()].map(g => ({ ...g, dif: g.dif / g.n })).sort((a, b) => b.n - a.n || b.w - a.w); };
  const c = H.filter(p => !p.tot), ronda = [0, 1, 2, 3, 4].map(i => { const l = c.filter(p => (p.rondas || 5) > i); return { r: i + 1, n: l.length, eu: l.length ? soma(l.map(p => p.pv[i][0])) / l.length : 0, ele: l.length ? soma(l.map(p => p.pv[i][1])) / l.length : 0 }; });
  const cartas = {}; for (const p of c) for (const k of p.eu.cartas || []) { const x = cartas[k] ||= { k, n: 0, f: 0 }; x.n++; x.f += p.tact?.[k] || 0; }
  const prim = { eu: [0, 0], ele: [0, 0] }; for (const p of c) { const x = p.prims?.[0]; if (prim[x]) { prim[x][1]++; if (resultado(p).v > 0) prim[x][0]++; } }
  const t = H.map(resultado); return { n: H.length, w: t.filter(x => x.v > 0).length, d: t.filter(x => !x.v).length, l: t.filter(x => x.v < 0).length, dif: H.length ? soma(t.map(x => x.dif)) / H.length : 0, tac: c.length ? soma(c.map(p => pontosDe(p).tac[0])) / c.length / PT : null, completas: c.length,
    listas: grupo(p => p.eu.nome), facoes: grupo(p => p.ele.f), planos: grupo(p => p.plano), ronda, cartas: Object.values(cartas).map(x => ({ ...x, f: x.f / x.n })).sort((a, b) => b.n - a.n), prim };
}
const MIN = 4; // com menos partidas não se tira conclusões
export function padroes(ix, H) {
  const e = estatisticas(H), o = [], dec = v => Math.abs(v).toLocaleString('pt-PT', { maximumFractionDigits: 1 }); if (e.completas >= MIN) {
    const rs = e.ronda.filter(x => x.n >= MIN).map(x => ({ ...x, d: x.eu - x.ele })).sort((a, b) => a.d - b.d); if (rs[0]?.d <= -1.5) o.push(`Costumas perder terreno na ronda ${rs[0].r}: em média, menos ${dec(rs[0].d)} pontos do que o adversário.`); const m = rs.at(-1); if (m?.d >= 1.5) o.push(`A tua ronda mais forte é a ${m.r}, com mais ${dec(m.d)} pontos do que o adversário em média.`);
    const c = e.cartas.filter(x => x.n >= MIN).sort((a, b) => a.f - b.f); if (c.length > 1 && c.at(-1).f - c[0].f >= .7) o.push(`Com ${c.at(-1).k} fazes ${dec(c.at(-1).f)} battle tactics por jogo, e com ${c[0].k} só ${dec(c[0].f)}.`);
    if (e.prim.eu[1] >= MIN && e.prim.ele[1] >= MIN) { const a = e.prim.eu[0] / e.prim.eu[1], b = e.prim.ele[0] / e.prim.ele[1]; if (Math.abs(a - b) >= .25) o.push(`Ganhas mais quando jogas ${a > b ? 'primeiro' : 'segundo'} na ronda 1: ${Math.round(Math.max(a, b) * 100)}% contra ${Math.round(Math.min(a, b) * 100)}%.`); } }
  const ruim = e.facoes.filter(x => x.n >= MIN && x.w / x.n <= .34)[0]; if (ruim) o.push(`Contra ${ix.f.get(ruim.k)?.n || ruim.k} ganhaste ${ruim.w} de ${ruim.n}. Vale a pena preparar esse match-up.`);
  return o;
}
/** Aceita só a forma esperada: vem do browser ou de um ficheiro. */
export function sanear(ix, l) {
  const tx = (x, n = 80) => typeof x === 'string' ? x.slice(0, n) : '', num = (x, a = 0, b = 999) => Number.isFinite(+x) ? lim(Math.round(+x), a, b) : 0, fac = x => ix.f.has(x) ? x : null, us = l => M.sanear(ix, [{ id: 'x', us: Array.isArray(l) ? l : [] }])[0].us, par = x => Array.isArray(x) && x.length === 2 ? [num(x[0]), num(x[1])] : null, v3 = x => [0, 1, 2].includes(x) ? x : null;
  return (Array.isArray(l) ? l : []).filter(p => p?.v === 1 && typeof p.id === 'string' && p.eu && fac(p.eu.f)).slice(0, 1000).map(p => { const cartas = (Array.isArray(p.eu.cartas) ? p.eu.cartas : []).filter(c => ix.D.cartas.some(x => x[0] === c)).slice(0, 2);
    return { v: 1, id: p.id.slice(0, 40), d: /^\d{4}-\d\d-\d\d$/.test(p.d) ? p.d : hoje(), eu: { nome: tx(p.eu.nome), f: p.eu.f, aor: ix.f.get(p.eu.f).aor.some(a => a.id === p.eu.aor) ? p.eu.aor : null, pts: num(p.eu.pts, 0, 9999), us: us(p.eu.us), cartas, lid: tx(p.eu.lid, 40) }, ele: { nome: tx(p.ele?.nome), f: fac(p.ele?.f), us: us(p.ele?.us) },
      plano: ix.D.planos.some(x => x[0] === p.plano) ? p.plano : null, ...(par(p.tot) ? { tot: par(p.tot) } : {}), rondas: num(p.rondas, 1, 5) || 5, pv: Array.from({ length: 5 }, (_, i) => par(p.pv?.[i]) || [0, 0]), tact: Object.fromEntries(cartas.map(c => [c, num(p.tact?.[c], 0, 3)])), trs: Object.fromEntries(cartas.map(c => [c, (Array.isArray(p.trs?.[c]) ? p.trs[c] : []).slice(0, 3).map(x => num(x, 0, 5))])), te: num(p.te, 0, 6),
      prims: (Array.isArray(p.prims) ? p.prims : []).slice(0, 5).map(x => x === 'eu' || x === 'ele' ? x : null), dano: par(p.dano?.map?.(x => x)) ? p.dano.map(x => num(x, 0, 9999)) : null, prev: { mu: v3(p.prev?.mu), pl: v3(p.prev?.pl) }, res: [-1, 0, 1].includes(p.res) ? p.res : null, nota: tx(p.nota, 2000), ev: tx(p.ev) }; });
}

// ---------- ecrã ----------
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const topo = (t, a) => `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Voltar', a)}<h1 class="tit">${esc(t)}</h1></div></div></header>`;
const dia = (s, a) => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', ...(a ? { year: 'numeric' } : {}) }); }, TOM = { '-1': 'mau', 0: '', 1: 'bom' };
const nomeAdv = (ix, p) => p.ele.nome || (p.ele.f ? ix.f.get(p.ele.f).n : 'Adversário'), med = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}`;
const tab = (t, l, nome) => l.length ? sec(t, `<div class="grupo"><table class="mini"><thead><tr><th></th><th>Jogos</th><th>V-E-D</th><th>Diferença</th></tr></thead><tbody>${l.map(x => `<tr><td><b>${esc(nome(x.k))}</b></td><td>${x.n}</td><td>${x.w}-${x.d}-${x.l}</td><td class="${TOM[Math.sign(Math.round(x.dif))]}">${med(x.dif)}</td></tr>`).join('')}</tbody></table></div>`) : '';

export function inicio(ix, H) {
  const l = [...H].sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id)), e = estatisticas(H), pd = padroes(ix, H), bt = `<button class="mais solta" data-a="hi-manual">${ic('mais')}Juntar uma partida antiga</button>`;
  if (!H.length) return `${topo('Partidas', 'hi-sair')}<main class="col editor"><div class="vazio"><h2>Ainda não guardaste partidas</h2><p>No fim de uma batalha, abre o Placar e escolhe Terminar e guardar. A app mostra onde ganhaste e perdeste pontos, e vai juntando as tuas estatísticas.</p></div>${bt}</main>`;
  return `${topo('Partidas', 'hi-sair')}<main class="col editor">
    <div class="grupo res placar"><span><b class="n">${e.w}-${e.d}-${e.l}</b><small>V-E-D</small></span><span><b class="n">${Math.round(e.w / e.n * 100)}%</b><small>vitórias</small></span><span><b class="n">${med(e.dif)}</b><small>diferença média</small></span></div>
    ${pd.length ? sec('O que se repete', `<div class="grupo cruz">${pd.map(x => `<p>${esc(x)}</p>`).join('')}</div>`) : H.length < MIN ? `<p class="mut">A partir de ${MIN} partidas, a app começa a apontar o que se repete nos teus jogos.</p>` : ''}
    ${sec('Partidas', `<div class="grupo">${l.map(p => { const r = resultado(p); return `<button class="linha fac" style="--f:${CORES[p.eu.f]}" data-a="hi-ver" data-id="${esc(p.id)}" data-k="${esc(p.id)}"><i></i><span><b>${esc(nomeAdv(ix, p))}</b><small>${esc([dia(p.d), p.eu.nome, p.plano].filter(Boolean).join(', '))}</small></span><span class="n">${r.tot[0]}–${r.tot[1]}<small class="${TOM[r.v]}">${r.nome}</small></span>${ic('seta')}</button>`; }).join('')}</div>${bt}`)}
    ${e.completas ? sec('Média por ronda', `<div class="grupo"><table class="mini"><thead><tr><th>Ronda</th><th>Eu</th><th>Adversário</th><th>Diferença</th></tr></thead><tbody>${e.ronda.filter(x => x.n).map(x => `<tr><td><b>${x.r}</b></td><td>${x.eu.toLocaleString('pt-PT', { maximumFractionDigits: 1 })}</td><td>${x.ele.toLocaleString('pt-PT', { maximumFractionDigits: 1 })}</td><td class="${TOM[Math.sign(Math.round(x.eu - x.ele))]}">${med(x.eu - x.ele)}</td></tr>`).join('')}</tbody></table></div><p class="mut nt">Só pontos de objetivos. Em battle tactics fazes ${e.tac.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} por jogo, de 6.</p>`) : ''}
    ${tab('Por lista', e.listas, k => k)}${tab('Contra cada fação', e.facoes, k => ix.f.get(k)?.n || k)}${tab('Por battleplan', e.planos, k => k)}
    ${e.cartas.length ? sec('Battle tactics', `<div class="grupo"><table class="mini"><thead><tr><th>Carta</th><th>Jogos</th><th>Feitas, de 3</th></tr></thead><tbody>${e.cartas.map(x => `<tr><td><b>${esc(x.k)}</b></td><td>${x.n}</td><td>${x.f.toLocaleString('pt-PT', { maximumFractionDigits: 1 })}</td></tr>`).join('')}</tbody></table></div>`) : ''}
    <p class="mut nt">As partidas ficam só neste dispositivo. Para as guardares noutro lado, usa Guardar cópia em Opções.</p></main>`;
}
export function detalhe(ix, p) {
  const r = resultado(p), a = analisar(ix, p), A = p.eu.aor && ix.f.get(p.eu.f).aor.find(x => x.id === p.eu.aor), lista = us => M.agrupar(ix, us).map(x => `${x.q > 1 ? `${x.q}× ` : ''}${x.u.n}${x.r ? ' (reforçada)' : ''}`).join(', ');
  return `${topo(nomeAdv(ix, p), 'hi-volta')}<main class="col editor">
    <div class="grupo"><div class="res placar"><span><b class="n">${r.tot[0]}</b><small>eu</small></span><span><b class="nota-mu ${TOM[r.v]}">${r.nome}</b><small>${esc(dia(p.d, 1))}</small></span><span><b class="n">${r.tot[1]}</b><small>adversário</small></span></div>
      <div class="cruz"><p><b>${esc(p.eu.nome)}</b> (${esc(ix.f.get(p.eu.f).n)}${A ? `, ${esc(A.n)}` : ''})${p.ele.f ? ` contra ${esc(ix.f.get(p.ele.f).n)}` : ''}.${p.plano ? ` ${esc(p.plano)}.` : ''}${p.ev ? ` ${esc(p.ev)}.` : ''}</p></div></div>
    ${a.length ? sec('Análise', `<div class="grupo cruz ana">${a.map(([t, x]) => `<p class="${TOM[t]}">${esc(x)}</p>`).join('')}</div>`) : p.tot ? '<p class="mut">Esta partida só tem o resultado final, por isso não há análise por ronda.</p>' : ''}
    ${p.tot ? '' : sec('Pontos', `<div class="grupo"><table class="mini"><thead><tr><th>Ronda</th><th>Eu</th><th>Adversário</th><th>Primeiro</th></tr></thead><tbody>${p.pv.slice(0, p.rondas).map((x, i) => `<tr><td><b>${i + 1}</b></td><td>${x[0]}</td><td>${x[1]}</td><td>${{ eu: 'Eu', ele: 'Adversário' }[p.prims[i]] || '-'}</td></tr>`).join('')}<tr><td><b>Battle tactics</b></td><td>${r.tac[0]}</td><td>${r.tac[1]}</td><td></td></tr><tr><td><b>Total</b></td><td><b>${r.tot[0]}</b></td><td><b>${r.tot[1]}</b></td><td></td></tr></tbody></table></div>`)}
    ${!p.tot && p.eu.cartas.length ? sec('As minhas battle tactics', `<div class="grupo cruz">${p.eu.cartas.map(c => { const k = ix.D.cartas.find(x => x[0] === c), f = p.tact[c] || 0; return `<p><b>${esc(c)}:</b> ${f ? k[1].slice(0, f).map((x, i) => `${esc(x[1])}${p.trs[c]?.[i] ? ` (ronda ${p.trs[c][i]})` : ''}`).join(', ') : 'nenhuma'}.</p>`; }).join('')}</div>`) : ''}
    ${p.nota ? sec('Notas', `<div class="grupo cruz"><p style="white-space:pre-wrap">${esc(p.nota)}</p></div>`) : ''}
    ${p.eu.us.length || p.ele.us.length ? sec('Listas', `<div class="grupo cruz">${p.eu.us.length ? `<p><b>Eu:</b> ${esc(lista(p.eu.us))}.</p>` : ''}${p.ele.us.length ? `<p><b>Adversário:</b> ${esc(lista(p.ele.us))}.</p>` : ''}</div>`) : ''}
    <div class="acoes"><button class="b" data-a="hi-editar">Editar</button><button class="b p" data-a="hi-apagar">Apagar partida</button></div></main>`;
}
/** Formulário de fim de jogo, de edição e de partida antiga. fim: {modo, p}. */
export function formulario(ix, fim, listas) {
  const p = fim.p, m = fim.modo, r = resultado(p), campo = (k, t, c) => `<label class="campo-h"><span>${t}</span>${c}</label>`, opt = (v, t, s) => `<option value="${esc(v)}"${String(v) === String(s ?? '') ? ' selected' : ''}>${esc(t)}</option>`, sel = (k, l, s) => `<select class="proc" data-h="${k}">${l.map(([v, t]) => opt(v, t, s)).join('')}</select>`, ent = (k, v, x = '') => `<input class="proc" data-h="${k}" value="${esc(v ?? '')}" ${x}>`;
  return { t: m === 'fim' ? 'Terminar partida' : m === 'manual' ? 'Partida antiga' : 'Editar partida', c: `${p.tot ? '' : `<div class="grupo res placar"><span><b class="n">${r.tot[0]}</b><small>eu</small></span><span><b class="nota-mu ${TOM[r.v]}">${r.nome}</b><small>pelos pontos</small></span><span><b class="n">${r.tot[1]}</b><small>adversário</small></span></div>${m === 'fim' ? '<p class="mut">Se os pontos não estiverem certos, fecha e corrige no Placar antes de guardar.</p>' : ''}`}
    ${m === 'manual' ? campo('lista', 'A minha lista', sel('lista', [...listas.map(l => ['l:' + l.id, l.nome || 'Lista sem nome']), ...ix.D.fac.map(f => ['f:' + f.id, `Outra de ${f.n}`])], fim.lista)) : ''}
    ${p.tot ? `<div class="duas">${campo('t0', 'Os meus pontos', ent('t0', p.tot[0], 'type="number" inputmode="numeric" min="0" max="80"'))}${campo('t1', 'Os do adversário', ent('t1', p.tot[1], 'type="number" inputmode="numeric" min="0" max="80"'))}</div>` : ''}
    ${campo('nome', 'Adversário', ent('nome', p.ele.nome, 'placeholder="Nome" maxlength="80" autocomplete="off" data-1p-ignore data-lpignore="true"'))}${campo('fac', 'Fação do adversário', sel('fac', [['', 'Por dizer'], ...ix.D.fac.map(f => [f.id, f.n])], p.ele.f))}
    ${campo('plano', 'Battleplan', sel('plano', [['', 'Por dizer'], ...ix.D.planos.map(x => [x[0], x[0]])], p.plano))}
    <div class="duas">${campo('d', 'Data', ent('d', p.d, 'type="date"'))}${campo('res', 'Resultado', sel('res', [['', 'Pelos pontos'], ['1', 'Vitória'], ['0', 'Empate'], ['-1', 'Derrota']], p.res))}</div>
    ${campo('ev', 'Torneio ou local', ent('ev', p.ev, 'placeholder="Opcional" maxlength="80"'))}${campo('nota', 'Notas', `<textarea class="proc" data-h="nota" rows="4" placeholder="O que correu bem, o que farias de outra forma">${esc(p.nota)}</textarea>`)}
    <button class="b f" data-a="hi-guardar">Guardar partida</button>` };
}
/** Aplica um campo do formulário à partida. */
export function preencher(ix, fim, k, v, listas) {
  const p = fim.p; if (k === 'nome') p.ele.nome = v; else if (k === 'fac') { if (v !== p.ele.f) { p.ele.f = v || null; if (p.ele.us.length && !p.ele.us.some(x => ix.u.get(x.u)?.f === v)) p.ele.us = []; } } else if (k === 'plano') p.plano = v || null; else if (k === 'd') p.d = v || hoje(); else if (k === 'res') p.res = v === '' ? null : +v; else if (k === 'ev' || k === 'nota') p[k] = v; else if (k === 't0' || k === 't1') p.tot[+k[1]] = lim(parseInt(v) || 0, 0, 999);
  else if (k === 'lista') { fim.lista = v; const l = v.startsWith('l:') && listas.find(x => x.id === v.slice(2)), f = l ? l.f : v.slice(2); p.eu = { nome: l ? l.nome || ix.f.get(f).n : ix.f.get(f).n, f, aor: l?.aor || null, pts: l ? R.resumo(ix, l).total : 0, us: l ? M.deLista(ix, l) : [], cartas: [], lid: l?.id || '' }; }
}
export function manual(ix, listas) { const l = listas[0], fim = { modo: 'manual', p: { v: 1, id: 'p' + R.novaLista('StD').id, d: hoje(), eu: null, ele: { nome: '', f: null, us: [] }, plano: null, tot: [0, 0], rondas: 5, pv: Array.from({ length: 5 }, () => [0, 0]), tact: {}, trs: {}, te: 0, prims: [], dano: null, prev: { mu: null, pl: null }, res: null, nota: '', ev: '' } }; preencher(ix, fim, 'lista', l ? 'l:' + l.id : 'f:' + ix.D.fac[0].id, listas); return fim; }
