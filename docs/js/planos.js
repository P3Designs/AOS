// Análise de battleplans: posições dos mapas do General's Handbook 2026-27, em polegadas, e o que a lista lá consegue.
import * as R from './regras.js';
import * as T from './textos.js';
import * as M from './matchup.js';
import { esc, ic, bIc, habilidade, formatar, avisoTextos, WAHA } from './ui.js';

const NOMES = { GL: 'Golden Lions', SS: 'Sun Seekers', SC: 'Scions of the Comet', HH: 'Heldenhain' };
/*
 * terr: a mesa de 60" × 44" em 4 × 4 quadrados de 15" × 11", do norte para o sul. A atacante, D defensor, . neutro.
 * obj: [tipo, x, y]. pop: Places of Power. peso: quanto contam presença, control, resistência e alcance neste plano.
 */
export const PLANOS = {
  'Into the Fire': { terr: 'A...AADDAADD...D', obj: [['SS', 30, 5.5], ['GL', 15, 22], ['SC', 30, 22], ['GL', 45, 22], ['HH', 30, 38.5]], pop: [[52.5, 15], [7.5, 29]], peso: [.2, .3, .35, .15],
    dicas: ['Cada lado tem um objetivo dentro do seu território e os outros três ficam na linha do meio. Quem segurar dois desses três fica em maioria.', 'Controla o Place of Power do teu território: dá Rend extra contra quem fizer charge a unidades tuas que estejam num objetivo teu.', 'O underdog soma 3 ao control score fora do território inimigo. Se fores à frente, leva mais control do que parece preciso.'] },
  'Bloodstained Coasts': { terr: '.AAA.AAA.DDD.DDD', obj: [['GL', 45, 11], ['SS', 30, 16.5], ['SC', 15, 22], ['HH', 45, 22], ['SS', 30, 27.5], ['GL', 45, 33]], pop: [[6, 22], [22.5, 22]], peso: [.25, .25, .15, .35],
    dicas: ['Da ronda 2 em diante, os 4 pontos vêm de tirares um objetivo que era do adversário no início do turno. Ter a maioria já não chega.', 'Guarda uma unidade rápida e forte para roubar um objetivo todos os turnos.', 'Não ponhas tudo a defender um objetivo só: se ele to tirar, pontua.'] },
  'Avalanche of Ash': { terr: 'AA..AADDAADD..DD', obj: [['GL', 15, 11], ['HH', 30, 11], ['SS', 45, 11], ['SS', 15, 33], ['SC', 30, 33], ['GL', 45, 33]], pop: [[37.5, 5], [22.5, 39]], peso: [.35, .2, .15, .3],
    dicas: ['Quando há underdog, os objetivos podem desaparecer no início da ronda. Quantas mais unidades estiverem num, maior é o risco.', 'Segura cada objetivo com uma unidade só, forte, em vez de três fracas.', 'No fim podem contar os terrenos. Ao contrário dos objetivos, só são teus enquanto lá tiveres uma unidade, por isso precisas de muitas vivas.'] },
  'Caverns of Slaughter': { terr: '....AADDAADD....', obj: [['GL', 15, 11], ['SS', 30, 11], ['SC', 30, 22], ['GL', 30, 33], ['SS', 45, 33]], pop: [[37.5, 5], [22.5, 39]], peso: [.35, .2, .2, .25],
    dicas: ['Os 4 pontos vêm de controlares os dois objetivos do mesmo tipo. Escolhe um par logo no início e concentra-te nele.', 'Para travares o adversário chega tirares-lhe um objetivo de cada par.', 'Dois terrenos com passagem deixam uma unidade saltar de um para o outro. Vigia os que estão perto dos teus objetivos.'] },
  "What's Yours Is Ours": { terr: 'AA.AAA..DD..DD.D', obj: [['SS', 45, 11], ['GL', 15, 22], ['SC', 30, 22], ['GL', 45, 22], ['SS', 45, 33]], pop: [[22.5, 22], [53, 22]], peso: [.3, .2, .15, .35],
    dicas: ['O par que dá 3 pontos muda: Golden Lions nas rondas ímpares, Sun Seekers nas pares. O underdog pode trocá-lo.', 'O Golden Lions oeste fica longe dos outros. Deixa lá uma unidade que se aguente sozinha.', 'O lado este tem três objetivos juntos. É aí que a maioria se decide.'] },
  'Hidden Under Ash-Clouds': { terr: 'AAAAA..AD..DDDDD', obj: [['GL', 37.5, 11], ['SS', 15, 22], ['SC', 30, 22], ['SS', 45, 22], ['GL', 22.5, 33]], pop: [[7.5, 11], [52.5, 33]], bloq: [2], peso: [.2, .35, .3, .15],
    dicas: ['Na ronda 1 não há underdog, por isso as nuvens estão baixas: ninguém entra na zona neutra e o Scions of the Comet fica fora de alcance.', 'Com nuvens baixas quase não se dispara através do centro. Não dependas do tiro.', 'Os dois Sun Seekers estão na fronteira dos territórios. Contam desde o primeiro turno e vão ser disputados corpo a corpo.'] },
  'Warped Ruins': { terr: 'AAAAAAAADDDDDDDD', obj: [['SS', 22.5, 11], ['GL', 37.5, 11], ['HH', 15, 22], ['SC', 45, 22], ['GL', 22.5, 33], ['SS', 37.5, 33]], pop: [[38, 22], [53.5, 22]], peso: [.25, .2, .3, .25],
    dicas: ['Cada lado começa com um objetivo de cada par. Para fechares um par tens de ir buscar o segundo ao território inimigo.', 'O fogo espalha-se de terreno em terreno e faz dano mortal a quem estiver por perto. Afasta as unidades de pouco Health e os heróis dos terrenos a arder.', 'O Ward vale muito aqui, porque o save não conta contra dano mortal.'] },
  'Curse of the Gnaw': { terr: '.DDDA.DDAA.DAAA.', obj: [['GL', 15, 11], ['HH', 22.5, 22], ['SC', 37.5, 22], ['SS', 45, 33]], pop: [[7.5, 16.5], [52.5, 27.5]], peso: [.1, .35, .35, .2],
    dicas: ['Só há 4 objetivos, e o Golden Lions e o Sun Seekers valem 3 pontos cada um. Estão em cantos opostos.', 'Precisas de 3 objetivos para teres mais do que ele: 2 contra 2 não dá os 4 pontos.', 'Cada uso de um Place of Power aumenta o dano mortal que o underdog pode fazer num objetivo. Não o ativem por hábito se fores tu a segurar.'] },
  'Seize the Embers': { terr: 'ADDDADDDAAADAAAD', obj: [['SS', 15, 11], ['GL', 45, 11], ['HH', 30, 22], ['GL', 15, 33], ['SS', 45, 33]], pop: [[12, 22], [48, 22]], peso: [.3, .2, .15, .35],
    dicas: ['Da ronda 2 em diante, 3 pontos vêm de levares uma emberstone de um Sun Seekers até um Golden Lions. O mais próximo fica a 22".', 'Precisas de unidades rápidas que aguentem um turno sozinhas com a emberstone. Começa a apanhá-las na ronda 1.', 'Mata quem levar a emberstone do adversário: perde os pontos e tem de recomeçar.'] },
  'Treacherous Ground': { terr: 'AAAA.AA..DD.DDDD', obj: [['SS', 15, 11], ['SS', 45, 11], ['SC', 7.5, 22], ['HH', 52.5, 22], ['GL', 15, 33], ['GL', 45, 33]], pop: [[22.5, 22], [37.5, 22]], estaveis: 4, peso: [.3, .2, .2, .3],
    dicas: ['Antes da ronda 1 cada jogador desliga um objetivo do seu território. Ficam 4 a contar, por isso precisas de 3.', 'Desliga aquele que te custa mais a segurar e que é mais fácil para o adversário.', 'Da ronda 2 em diante, o underdog pode trocar qual dos objetivos de um par conta. Se fores à frente, deixa alguém perto do que está desligado.'] },
  'Escape from the Coast': { terr: 'AAAAAA..DD..DDDD', obj: [['GL', 7.5, 11], ['SS', 45, 11], ['SC', 22.5, 22], ['HH', 45, 22], ['GL', 7.5, 33], ['SS', 45, 33]], pop: [[5, 22], [55, 22]], peso: [.3, .2, .2, .3],
    dicas: ['O underdog pode tirar do jogo o Heldenhain ou um Sun Seekers por ronda. Os do lado este vão desaparecendo.', 'Os Golden Lions e o Scions of the Comet nunca saem. No fim, o jogo decide-se a oeste.', 'Se fores à frente, conta com perderes o objetivo que tens mais seguro a este.'] },
  'Power of the Realms': { terr: 'AAAAAAAADDDDDDDD', obj: [['GL', 30, 11], ['SC', 15, 22], ['SS', 30, 22], ['HH', 45, 22], ['GL', 30, 33]], pop: [[4.5, 22], [55.5, 22]], peso: [.15, .35, .35, .15],
    dicas: ['O Sun Seekers, ao centro, começa como objetivo principal e vale 3 pontos sozinho. Põe lá a tua unidade mais resistente.', 'Quem for underdog e controlar um Place of Power pode mudar qual é o principal. Os dois ficam nas pontas, por isso vale a pena ter alguém perto.', 'Ganhas com o centro e mais dois à volta. Não te espalhes pelos cinco.'] },
};

// ---------- geometria ----------
export const nObj = p => p.estaveis || p.obj.length;
export const maioria = p => Math.floor(nObj(p) / 2) + 1;
const celas = (p, l) => [...p.terr].flatMap((c, i) => c === l ? [[i % 4 * 15, Math.floor(i / 4) * 11]] : []);
const aRet = (x, y, [a, b]) => Math.hypot(Math.max(a - x, 0, x - a - 15), Math.max(b - y, 0, y - b - 11));
const cache = new Map();
/** Distância da zona de deploy de um lado até poder disputar cada objetivo. O deploy é dentro do território e a mais de 9" do inimigo. */
export function distancias(nome, l) {
  const k = nome + l; if (cache.has(k)) return cache.get(k);
  const p = PLANOS[nome], meu = celas(p, l), dele = celas(p, l === 'A' ? 'D' : 'A'), r = p.obj.map(() => 99);
  for (let x = 0; x <= 60; x += .5) for (let y = 0; y <= 44; y += .5) if (meu.some(c => aRet(x, y, c) === 0) && dele.every(c => aRet(x, y, c) > 9))
    p.obj.forEach((o, i) => { r[i] = Math.min(r[i], Math.hypot(x - o[1], y - o[2]) - 3.75); }); // 3" de combat range mais o raio do marcador
  const d = r.map(v => Math.max(0, v)); cache.set(k, d); return d;
}
/** De quem é o sítio do objetivo: 'meu', 'dele' ou 'meio'. */
export function sitio(p, o, l) {
  const cs = [...p.terr].filter((_, i) => aRet(o[1], o[2], [i % 4 * 15, Math.floor(i / 4) * 11]) === 0);
  return cs.every(c => c === l) ? 'meu' : cs.every(c => c !== l && c !== '.') ? 'dele' : 'meio';
}
export function nomeObj(p, i) {
  const [t, x, y] = p.obj[i], par = p.obj.findIndex((o, j) => j !== i && o[0] === t); if (par < 0) return NOMES[t];
  const [, a, b] = p.obj[par]; return `${NOMES[t]} ${y !== b ? y < b ? 'norte' : 'sul' : x < a ? 'oeste' : 'este'}`;
}
export const mover = s => { const m = String(s || '').match(/^(?:(\d*)D(\d+))?\+?(\d+)?"/); return m ? (m[2] ? (+m[1] || 1) * (+m[2] + 1) / 2 : 0) + (+m[3] || 0) : 0; };
/** Resultado mínimo do dado de run para lá chegar. 0: chega sem correr. null: não chega. */
export const corrida = (mv, d) => { const f = Math.ceil(d - mv - 1e-9); return f <= 0 ? 0 : f <= 6 ? f : null; };
const prob = c => c === null ? 0 : c === 0 ? 1 : (7 - c) / 6;

// ---------- medidas ----------
/** Control, vida efetiva contra Rend 1 e movimento de uma unidade. */
export function medir(u, r, tot) {
  const n = tot || u.t * (r ? 2 : 1), sv = parseInt(u.s[1]) || 7, w = parseInt(u.s[4]) || 7, falha = Math.max(1, Math.min(6, sv)) / 6;
  return { n, ctl: (parseInt(u.s[2]) || 0) * n + (u.k.some(k => /^STANDARD BEARER/.test(k)) ? 1 : 0), vida: (parseInt(u.s[3]) || 1) * n / falha / (w > 6 ? 1 : (w - 1) / 6), mv: mover(u.s[0]) };
}
const SEGURA = 5; // control score a partir do qual uma unidade segura um objetivo sozinha
/** Resumo de uma lista [{u, r, tot, pts}]. */
export function medidas(ix, us) {
  const g = M.agrupar(ix, us).map(x => ({ ...x, ...medir(x.u, x.r, x.tot) })), pts = g.reduce((s, x) => s + x.pts * x.q, 0) || 1, soma = f => g.reduce((s, x) => s + f(x) * x.q, 0);
  return { g, pts, n: soma(() => 1), seg: soma(x => x.ctl >= SEGURA ? 1 : 0), ctl: soma(x => x.ctl), vida: soma(x => x.vida), porPts: [soma(x => x.ctl >= SEGURA ? 1 : 0), soma(x => x.ctl), soma(x => x.vida)].map(v => v / pts * 2000) };
}
const alcance = (g, nome) => { const t = g.reduce((s, x) => s + x.pts * x.q, 0) || 1, p = PLANOS[nome]; let s = 0, n = 0;
  for (const l of ['A', 'D']) distancias(nome, l).forEach((d, i) => { if (p.bloq?.includes(i) || sitio(p, p.obj[i], l) === 'meu') return; n++; s += g.reduce((z, x) => z + x.pts * x.q * prob(corrida(x.mv, d)), 0) / t; }); return s / n; };
let med = null;
/** A unidade média do jogo, para comparar quando não há adversário. */
export function media(ix) { return med ||= medidas(ix, ix.D.u.filter(u => u.c && !u.ar).map(u => ({ u: u.id }))); }
const entre = v => Math.min(1.6, Math.max(.5, v));
export const DIM = ['Presença', 'Control', 'Resistência', 'Alcance'];
/** Compara a lista com outra (ou com a média) em cada plano. 1 é igual. */
export function avaliar(ix, us, contra) {
  const a = medidas(ix, us), b = contra ? medidas(ix, contra) : media(ix), fixo = a.porPts.map((v, i) => entre(contra ? [a.seg, a.ctl, a.vida][i] / ([b.seg, b.ctl, b.vida][i] || 1) : v / b.porPts[i]));
  return { a, b, fixo, planos: Object.keys(PLANOS).map(nome => { const d = [...fixo, entre((alcance(a.g, nome) + .05) / (alcance(b.g, nome) + .05))], nota = d.reduce((s, v, i) => s + v * PLANOS[nome].peso[i], 0); return { nome, d, nota, v: nota >= 1.12 ? 2 : nota > .9 ? 1 : 0 }; }) };
}

/** Quem vai a cada objetivo no primeiro turno. */
export function primeiroTurno(ix, us, nome, l) {
  const p = PLANOS[nome], d = distancias(nome, l), livres = medidas(ix, us).g.flatMap(x => Array(x.q).fill(0).map(() => ({ ...x })));
  const linhas = p.obj.map((o, i) => ({ i, d: d[i], s: sitio(p, o, l), bloq: !!p.bloq?.includes(i), quem: null, chegam: livres.filter(x => corrida(x.mv, d[i]) !== null).length }));
  // primeiro os mais difíceis de alcançar, para as unidades rápidas irem para longe
  for (const z of linhas.filter(z => !z.bloq && z.s !== 'dele').sort((a, b) => b.d - a.d)) {
    // em casa fica a unidade mais barata que segure o objetivo; fora vai a que tem mais control e aguenta mais
    const heroi = x => x.u.ks.has('HERO') && x.ctl < SEGURA ? .35 : 1;
    const bom = x => z.d <= 0 ? Math.min(x.ctl, SEGURA) * heroi(x) / Math.sqrt(x.pts + 50) : prob(corrida(x.mv, z.d)) * Math.sqrt(x.ctl * Math.sqrt(x.vida)) * heroi(x);
    const c = livres.filter(x => prob(corrida(x.mv, z.d)) >= .5 && x.ctl).sort((a, b) => bom(b) - bom(a))[0];
    if (c) { z.quem = c; z.run = corrida(c.mv, z.d); livres.splice(livres.indexOf(c), 1); }
  }
  return { linhas, livres, n: linhas.filter(z => z.quem).length, res: livres.concat(linhas.map(z => z.quem).filter(Boolean)).filter(x => x.u.res) };
}

// ---------- ecrã ----------
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
export const VER = [['Difícil', 'mau'], ['Equilibrado', ''], ['Favorável', 'bom']];
const px = v => v.toLocaleString('pt-PT', { maximumFractionDigits: 1 }), dif = v => { const k = Math.round((v - 1) * 100); return Math.abs(k) < 5 ? 'igual' : `${k > 0 ? '+' : '−'}${Math.abs(k)}%`; };
const barras = (d, ref) => d.map((v, i) => `<div class="prob duo"><span>${DIM[i]}</span><i><u class="${v < .9 ? 'fr' : ''}" style="width:${v / 1.6 * 100}%"></u><s></s></i><b>${dif(v)}</b></div>`).join('') + `<p class="mut nt">O traço marca ${ref}.</p>`;
const faixa = (t, a) => `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Voltar', a)}<h1 class="tit">${esc(t)}</h1></div></div></header>`;

export function mapa(nome, l) {
  const p = PLANOS[nome];
  return `<svg class="mapa" viewBox="0 0 60 44" role="img" aria-label="Mapa de ${esc(nome)}: ${esc(p.obj.map((_, i) => nomeObj(p, i)).join(', '))}">${[...p.terr].map((c, i) => `<rect x="${i % 4 * 15}" y="${Math.floor(i / 4) * 11}" width="15.05" height="11.05" class="${c === '.' ? 'ne' : c === l ? 'eu' : 'el'}"/>`).join('')}<path d="M30 0V44M0 22H60"/>${p.pop.map(([x, y]) => `<rect class="pp" x="${x - 1.3}" y="${y - 1.3}" width="2.6" height="2.6" transform="rotate(45 ${x} ${y})"/>`).join('')}${p.obj.map(([t, x, y]) => `<circle class="za" cx="${x}" cy="${y}" r="3.75"/><circle class="ob" cx="${x}" cy="${y}" r="2.1"/><text x="${x}" y="${y + .75}">${t}</text>`).join('')}</svg>`;
}

export function lista(ix, L, av, ref, adv) {
  if (!av) return `${faixa('Battleplans', 'pl-sair')}<main class="col editor"><p class="mut">Junta unidades à lista para veres como se sai em cada battleplan.</p></main>`;
  const o = [...av.planos].sort((a, b) => b.nota - a.nota), i = ix.D.planos.map(p => p[0]);
  const f = av.fixo, fr = [f[0] < .85 ? 'Tens poucas unidades capazes de segurar um objetivo sozinhas.' : f[0] > 1.2 ? 'Tens unidades para cobrir muitos objetivos.' : '', f[1] < .85 ? 'O teu control é baixo: num objetivo disputado, ele fica com ele.' : f[1] > 1.2 ? 'Tens muito control: ganhas a maioria dos objetivos disputados.' : '', f[2] < .85 ? 'A lista aguenta pouco castigo. Evita trocas longas no centro.' : f[2] > 1.2 ? 'A lista aguenta bem: podes plantar-te nos objetivos.' : ''].filter(Boolean);
  return `${faixa('Battleplans', 'pl-sair')}<main class="col editor">
    ${adv ? `<div class="duplo claro" role="group" aria-label="Comparar com">${[['', 'Média do jogo'], ['a', `Contra ${adv.nome || 'adversário'}`]].map(([v, n]) => `<button data-a="pl-ref" data-v="${v}" data-k="pr${v}" aria-pressed="${ref === v}">${esc(n)}</button>`).join('')}</div>` : ''}
    ${sec('A tua lista', `<div class="grupo probs">${barras(f, ref ? 'a lista do adversário' : 'a média das unidades do jogo, para os mesmos pontos')}</div>${fr.length ? `<div class="grupo cruz">${fr.map(x => `<p>${x}</p>`).join('')}</div>` : ''}<p class="mut nt">${av.a.seg} ${av.a.seg === 1 ? 'unidade segura' : 'unidades seguram'} um objetivo sozinhas (control ${SEGURA} ou mais), com ${av.a.ctl} de control ao todo.</p>`.replace('1 unidade segura um objetivo sozinhas', '1 unidade segura um objetivo sozinha'))}
    ${sec('Do melhor para o pior', `<div class="grupo">${o.map(p => `<button class="linha" data-a="pl-ver" data-v="${i.indexOf(p.nome)}" data-k="pl${i.indexOf(p.nome)}"><span><b>${esc(p.nome)}</b><small>${esc(razao(p))}</small></span><span class="n ${VER[p.v][1]}">${VER[p.v][0]}</span>${ic('seta')}</button>`).join('')}</div><p class="mut nt">Cada battleplan dá pesos diferentes a presença, control, resistência e alcance. Os pesos são uma estimativa minha, não uma regra do jogo. O dano e as habilidades das unidades não entram.</p>`)}</main>`;
}
/** O que distingue este plano dos outros, para esta lista. */
export function razao(p) {
  const w = PLANOS[p.nome].peso, m = p.d.reduce((a, b) => a + b, 0) / 4, x = p.d.map((v, i) => [(v - m) * (w[i] - .25), i]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0], i = x[1];
  return Math.abs(x[0]) < .003 ? 'Nada pesa muito para um lado' : `Conta ${w[i] > .25 ? 'muito' : 'pouco'} ${['a presença', 'o control', 'a resistência', 'o alcance'][i]}, o teu ponto ${p.d[i] > m ? 'forte' : 'fraco'}`;
}

export function detalhe(ix, L, us, av, k, l, ref) {
  const [nome, hs] = ix.D.planos[k], p = PLANOS[nome], a = av?.planos.find(x => x.nome === nome), t = us.length ? primeiroTurno(ix, us, nome, l) : null, m = maioria(p), txt = T.plano(nome);
  const chega = z => z.run === 0 ? 'chega sem correr' : `precisa de ${z.run === 1 ? 'correr' : `${z.run}+ no run`}`;
  return `${faixa(nome, 'pl-volta')}<main class="col editor">
    <div><div class="duplo claro" role="group" aria-label="O meu lado">${[['A', 'Sou o atacante'], ['D', 'Sou o defensor']].map(([v, n]) => `<button data-a="pl-lado" data-v="${v}" data-k="ld${v}" aria-pressed="${l === v}">${n}</button>`).join('')}</div>
      ${mapa(nome, l)}<p class="mut nt"><span class="leg eu"></span>O teu território <span class="leg el"></span>O dele <span class="leg pp"></span>Place of Power. Norte em cima, mesa de 60" × 44".</p></div>
    ${a ? sec('A tua lista aqui', `<div class="grupo probs"><p class="nota-mu ${VER[a.v][1]}">${VER[a.v][0]}</p>${barras(a.d, ref ? 'a lista do adversário' : 'a média do jogo')}</div>`) : ''}
    ${sec('Como jogar', `<div class="grupo cruz"><p><b>${m} objetivos</b> dão-te mais do que o adversário, em ${nObj(p)}${p.estaveis ? ' que contam' : ''}.</p>${p.dicas.map(x => `<p>${esc(x)}</p>`).join('')}</div>`)}
    ${t ? sec('Primeiro turno', `<div class="grupo">${t.linhas.map(z => `<div class="cruz"><b>${esc(nomeObj(p, z.i))}</b><p>${z.bloq ? 'Fora de alcance na ronda 1.' : z.s === 'dele' ? `No território dele, a ${px(z.d)}". Deixa-o para mais tarde.` : `${z.d <= 0 ? 'Podes disputá-lo desde o deploy.' : `A ${px(z.d)}" da tua zona de deploy.`} ${z.quem ? `<button class="par" data-a="ver-unidade" data-u="${z.quem.u.id}">${esc(z.quem.u.n)}</button>${z.d <= 0 ? ' fica aqui' : ` ${chega(z)}`}, com ${z.quem.ctl} de control.` : z.chegam ? 'As unidades que lá chegam fazem mais falta noutro objetivo.' : 'Nenhuma unidade tua lá chega no primeiro turno.'}`}</p></div>`).join('')}</div>
      <p class="mut nt">${t.n >= m ? `Com esta distribuição disputas ${t.n}, o suficiente para a maioria.` : `Disputas ${t.n} no primeiro turno, e para a maioria precisas de ${m}.`}${t.livres.length ? ` ${t.livres.length === 1 ? 'Sobra 1 unidade' : `Sobram ${t.livres.length} unidades`} para apoiar ou atacar.` : ''}${t.res.length ? ` Podem começar em reserva: ${esc([...new Set(t.res.map(x => x.u.n))].join(', '))}.` : ''} A distância conta da ponta da zona de deploy mais próxima, sem terreno nem inimigos pelo meio, e o control é com a unidade inteira.</p>`) : ''}
    ${sec('Pontuação e regras especiais', `${txt ? `<div class="hab"><div class="co">${formatar(txt)}</div></div>` : avisoTextos()}<div class="rq">${hs.map(i => habilidade(ix, i, { liga: WAHA + 'the-rules/general-s-handbook-2026-27/' })).join('')}</div>`)}
  </main>`;
}
