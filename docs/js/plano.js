// Plano de jogo feito pela app para as listas do jogador, só com contas: compara a lista com 604 listas de torneio (NORMA em tacticas.js)
// e diz quem faz o quê. Não descreve regras: os textos oficiais ficam nos warscrolls.
import * as P from './planos.js';
import * as C from './tacticas.js';
import * as R from './regras.js';
import { esc } from './ui.js';

/** Parte das listas de torneio que fica abaixo deste valor (curva normal). */
const fi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
export const DIMS = [['cb', 'Melee damage'], ['ti', 'Shooting'], ['vida', 'Durability'], ['ctl', 'Control'], ['mv', 'Speed'], ['n', 'Units']];
const lista = (l, e = 'and') => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${e} ${l.at(-1)}`;
const unico = l => [...new Set(l)];

/** Estilo como nas listas sugeridas (ferramentas/meta/base.mjs), pela parte dos pontos. */
export function estilo(ix, L) {
  const es = R.entradas(L).map(x => ({ u: ix.u.get(x.e.u), c: R.custoUnidade(ix, x.e) })).filter(x => x.u), t = es.reduce((s, x) => s + x.c, 0) || 1, p = f => es.reduce((s, x) => s + (f(x.u) ? x.c : 0), 0) / t, k = (u, n) => u.ks.has(n);
  const mon = p(u => k(u, 'MONSTER')), her = p(u => k(u, 'HERO')), nh = es.filter(x => k(x.u, 'HERO')).length, d = u => C.dano(ix, u);
  if (mon >= .5) return 'Monster mash';
  if (her >= .8 && nh >= 5) return 'Hero hammer';
  if (p(u => d(u).ti > d(u).cb * .8 && d(u).ti > 0) + p(u => k(u, 'WAR MACHINE')) * .5 >= .4) return 'Shooting and artillery';
  if (p(u => k(u, 'CAVALRY')) >= .5) return 'Cavalry';
  if (p(u => k(u, 'INFANTRY') && !k(u, 'HERO')) >= .62 && mon < .3) return 'Massed infantry';
  return 'Mixed';
}

/** Tudo o que o plano precisa, sem HTML: para testar e para o ecrã. us: M.deLista(ix, L). */
export function analisar(ix, L, us, uso) {
  if (!us.length) return null;
  const m = C.medir(ix, us), g = P.medidas(ix, us).g, N = C.NORMA;
  const pc = Object.fromEntries(DIMS.map(([k]) => [k, Math.round(fi((m[k] - N[k][0]) / N[k][1]) * 100)]));
  const fortes = DIMS.filter(([k]) => pc[k] >= 70).sort((a, b) => pc[b[0]] - pc[a[0]]), fracos = DIMS.filter(([k]) => pc[k] <= 30).sort((a, b) => pc[a[0]] - pc[b[0]]);
  // quem faz o dano: pontos destruídos contra alvos típicos, por unidade da lista
  const dan = g.map(x => { const d = C.dano(ix, x.u); return { n: x.u.n, q: x.q, cb: d.cb * x.pts / 100, ti: d.ti * x.pts / 100, ctl: x.ctl, mv: x.mv, vida: x.vida, heroi: x.u.ks.has('HERO') }; });
  const tot = dan.reduce((s, x) => s + (x.cb + x.ti) * x.q, 0) || 1;
  const golpe = [...dan].sort((a, b) => (b.cb + b.ti) * b.q - (a.cb + a.ti) * a.q).filter(x => x.cb + x.ti > 0).slice(0, 3).map(x => ({ n: x.n, parte: Math.round((x.cb + x.ti) * x.q / tot * 100), tiro: x.ti > x.cb }));
  const seguram = [...dan].filter(x => !x.heroi || x.ctl >= 5).sort((a, b) => b.ctl - a.ctl).slice(0, 2).map(x => x.n);
  const rapidas = unico(dan.filter(x => x.mv >= 10).sort((a, b) => b.mv - a.mv).map(x => x.n)).slice(0, 3);
  // nos 12 battleplans, a atacar e a defender: parte dos objetivos fora do território que cada unidade disputa na ronda 1 (correndo, com a
  // probabilidade do dado), em média pela lista
  const pr = c => c === null ? 0 : c === 0 ? 1 : (7 - c) / 6, nq = g.reduce((s, x) => s + x.q, 0) || 1;
  const ds = Object.keys(P.PLANOS).flatMap(nome => ['A', 'D'].flatMap(l => { const p = P.PLANOS[nome]; return P.distancias(nome, l).filter((_, i) => !p.bloq?.includes(i) && P.sitio(p, p.obj[i], l) !== 'meu'); }));
  const alcance = g.reduce((s, x) => s + x.q * ds.reduce((t, d) => t + pr(P.corrida(x.mv, d)), 0) / (ds.length || 1), 0) / nq;
  const cartas = C.avaliar(ix, us, uso).slice(0, 2);
  return { estilo: estilo(ix, L), m, pc, fortes, fracos, golpe, seguram, rapidas, alcance: Math.round(alcance * 100), cartas, unidades: Math.round(m.n) };
}

/** Frases do plano. Só números da lista e comparações com listas de torneio. */
export function textos(a) {
  const pc = a.pc, f = k => a.fortes.some(x => x[0] === k), fr = k => a.fracos.some(x => x[0] === k), nome = k => ({ cb: 'melee damage', ti: 'shooting', vida: 'durability', ctl: 'Control', mv: 'speed', n: 'number of units' })[k];
  const resumo = `${a.estilo} list with ${a.unidades} units.${a.fortes.length ? ` Its ${lista(a.fortes.slice(0, 2).map(([k]) => nome(k)))} ${a.fortes.length > 1 ? 'are' : 'is'} above most tournament lists` : ' Close to the average tournament list in everything'}${a.fracos.length ? `${a.fortes.length ? ', and its' : '. Its'} ${lista(a.fracos.slice(0, 2).map(([k]) => nome(k)))} ${a.fracos.length > 1 ? 'are' : 'is'} below most.` : '.'}`;
  const forcas = [];
  if (a.golpe.length) forcas.push({ t: 'Who does the damage', x: `${lista(a.golpe.map(x => `${x.n} (${x.parte}%)`))} ${a.golpe.length > 1 ? 'do' : 'does'} most of the list's damage${a.golpe.some(x => x.tiro) ? `, ${lista(a.golpe.filter(x => x.tiro).map(x => x.n))} at range` : ''}. Keep ${a.golpe.length > 1 ? 'them' : 'it'} alive until they reach the right target.` });
  if (f('ctl') || a.seguram.length) forcas.push({ t: f('ctl') ? 'Holds objectives well' : 'Objective holders', x: `Control is higher than ${pc.ctl}% of tournament lists. ${lista(a.seguram)} ${a.seguram.length > 1 ? 'have' : 'has'} the most Control.` });
  if (f('vida')) forcas.push({ t: 'Hard to remove', x: `Durability is higher than ${pc.vida}% of tournament lists, so trades in the middle of the board favour you.` });
  if (f('mv') || a.rapidas.length) forcas.push({ t: f('mv') ? 'Fast' : 'Fast units', x: `${a.rapidas.length ? `${lista(a.rapidas)} move 10" or more. ` : ''}Across the 12 battleplans, a unit of this list can contest ${a.alcance}% of the objectives outside its territory in round 1.` });
  const rondas = {
    // em 77 listas de torneio o alcance vai de 57% a 78%, com metade entre 68% e 72%
    early: `On average a unit reaches ${a.alcance}% of the contested objectives in round 1, ${a.alcance >= 72 ? 'more than most' : a.alcance <= 66 ? 'less than most' : 'like most'} tournament lists. ` + ((a.alcance >= 72 || f('mv')) && !fr('mv')
      ? `Push ${a.rapidas.length ? lista(a.rapidas.slice(0, 2)) : 'the fastest units'} forward to take them early and make the opponent come to you.`
      : a.alcance <= 66 || fr('mv') ? `${fr('mv') ? `The list is slower than ${100 - pc.mv}% of tournament lists: take` : 'Take'} your own objectives first and move up together, so nothing arrives alone${a.rapidas.length ? `; ${lista(a.rapidas.slice(0, 2))} can go ahead` : ''}.`
      : `Take the objectives you reach safely and keep ${a.golpe[0]?.n || 'your main damage'} ready to answer what the opponent sends.`),
    mid: a.golpe.length ? `${a.golpe[0].tiro ? 'Shoot' : 'Strike'} with ${lista(a.golpe.slice(0, 2).map(x => x.n))} where it removes the most Control from the objectives you need. ${f('vida') ? 'Your durability lets you trade in the middle.' : fr('vida') ? 'The list is fragile: pick fights where you strike first or the target cannot hit back.' : ''}`.trim() : 'Trade units for objectives, not for kills.',
    late: f('ctl') || f('n') ? `With ${f('n') ? 'many units' : 'high Control'}, spread out in the last rounds to hold more objectives than the opponent can contest.` : pc.ctl < 50 ? `Control is lower than ${100 - pc.ctl}% of tournament lists, so in the last rounds keep units together on the objectives that score most and use the damage to clear the others.` : 'Control is close to the average tournament list: in the last rounds, count what each objective is worth and commit only where you can win it.',
  };
  const fraquezas = [];
  if (fr('vida')) fraquezas.push({ t: 'Fragile', x: `Durability is lower than ${100 - pc.vida}% of tournament lists. Lists with a lot of damage can remove key units in one turn.` });
  if (fr('ctl')) fraquezas.push({ t: 'Low Control', x: `Control is lower than ${100 - pc.ctl}% of tournament lists. Lists with many bodies can outnumber you on objectives.` });
  if (fr('n')) fraquezas.push({ t: 'Few units', x: `${a.unidades} units is fewer than ${100 - pc.n}% of tournament lists. Each loss weighs more and it is harder to cover several objectives.` });
  if (fr('mv')) fraquezas.push({ t: 'Slow', x: `Slower than ${100 - pc.mv}% of tournament lists. Fast opponents can take the far objectives first.` });
  if (fr('cb') && fr('ti')) fraquezas.push({ t: 'Little damage', x: `Damage is lower than most tournament lists, in melee and at range. It wins by holding objectives, not by removing units.` });
  if (!fraquezas.length) fraquezas.push({ t: 'No clear weakness', x: 'No number is far below the average tournament list.' });
  const gosta = [f('ti') && 'slow lists that have to cross the board', f('vida') && 'lists that rely on small, elite units', f('ctl') && 'lists with few bodies', f('mv') && 'slow lists that cannot reach the far objectives'].filter(Boolean);
  const sofre = [fr('vida') && 'lists with a lot of damage', fr('ctl') && 'lists with many bodies on objectives', fr('mv') && 'fast lists that take objectives early', fr('ti') && fr('mv') && 'shooting lists that keep their distance'].filter(Boolean);
  return { resumo, forcas, rondas, fraquezas, gosta: gosta.length ? `It does well against ${lista(gosta, 'or')}.` : 'No clear favourable match-up from the numbers.', sofre: sofre.length ? `It has a harder time against ${lista(sofre, 'or')}.` : 'No clear unfavourable match-up from the numbers.' };
}

// ---------- ecrã ----------
const sec = (t, x, c) => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const itens = l => l.map(z => `<p><b>${esc(z.t)}.</b> ${esc(z.x)}</p>`).join('');
const FACIL = [['Poor fit', 'mau'], ['Fits', ''], ['Good fit', 'bom']];
const motivo = z => z.favor.length ? `For: ${z.favor.slice(0, 3).join(', ')}.` : z.contra.length ? `Watch out: ${z.contra[0]}.` : 'One of the most played, with no major weakness for this list.';
/** Todas as battle tactics, da que mais encaixa para a que menos; as escolhidas na lista ficam em cima. notas = texto escrito à mão por carta. */
export function secCartas(ix, L, us, uso, notas = {}) {
  const todas = us.length ? C.avaliar(ix, us, uso) : []; if (!todas.length) return '';
  const minhas = new Set(L.cartas || []), l = [...todas].sort((a, b) => minhas.has(b.c) - minhas.has(a.c) || b.v - a.v); // estável: dentro da mesma nota fica a ordem de avaliar
  return sec('Battle tactics', minhas.size ? `${minhas.size} of 2 chosen` : 'None chosen yet', `<div class="grupo">${l.map(z => `<div class="cruz${minhas.has(z.c) ? ' minha' : ''}"><b>${esc(z.c)}</b> <small class="${FACIL[z.v][1]}">${minhas.has(z.c) ? 'Your card · ' : ''}${FACIL[z.v][0]}</small><p>${esc(notas[z.c] || motivo(z))}</p></div>`).join('')}</div><p class="mut" style="margin-top:8px">Every card, from the best fit for this list to the worst, with yours on top. It does not promise wins: at Worlds, players with the suggested pair won as often as everyone else.</p>`);
}
/** O plano feito pela app, no separador Analysis de uma lista sem plano escrito à mão. */
export function html(ix, L, us, uso) {
  const a = analisar(ix, L, us, uso); if (!a) return '';
  const t = textos(a);
  return `${sec('Game plan', 'from the numbers', `<div class="grupo cruz"><p>${esc(t.resumo)}</p><div class="pcts">${DIMS.map(([k, n]) => `<div><span>${n}</span><i><b style="width:${a.pc[k]}%" class="${a.pc[k] >= 70 ? 'bom' : a.pc[k] <= 30 ? 'mau' : ''}"></b></i><small>${a.pc[k] >= 50 ? `Beats ${a.pc[k]}%` : `Behind ${100 - a.pc[k]}%`}</small></div>`).join('')}</div><p class="mut">Compared with 604 tournament lists from the end of 2026. Worked out by the app from the list's numbers, so it is shorter than the plans of the suggested lists.</p></div>`)}
    ${t.forcas.length ? sec('Why it can win', '', `<div class="grupo cruz ana-t">${itens(t.forcas)}</div>`) : ''}
    ${sec('How to play it', '', `<div class="grupo pas2">${[['1-2', t.rondas.early], ['2-3', t.rondas.mid], ['4-5', t.rondas.late]].map(([r, x]) => `<div><i>${r}</i><span><b>Rounds ${r}</b><p>${esc(x)}</p></span></div>`).join('')}</div>`)}
    ${secCartas(ix, L, us, uso)}
    ${sec('Match-ups', '', `<div class="grupo cruz"><p>${esc(t.gosta)}</p><p>${esc(t.sofre)}</p></div>`)}
    ${sec('Weaknesses', '', `<div class="grupo cruz ana-t">${itens(t.fraquezas)}</div>`)}`;
}
