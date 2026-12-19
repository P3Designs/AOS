import * as R from './regras.js';
import * as T from './textos.js';
import * as B from './batalha.js';
import * as X from './dano.js';
import * as M from './matchup.js';
import * as P from './planos.js';
import * as J from './jogadas.js';
import * as G from './sugestoes.js';
import { importar } from './importar.js';
import * as H from './historico.js';
import * as C from './tacticas.js';
import { esc, ic, bIc, CORES, habilidade, warscroll, avisoTextos, formatar, caracteristicas, armas, ligaUnidade, WAHA } from './ui.js';

const $ = s => document.querySelector(s), app = $('#app'), folha = $('#folha'), AV = $('#aviso');
const CHAVE = 'muster.listas', CHAVE_B = 'muster.batalhas', CHAVE_D = 'muster.dano', CHAVE_A = 'muster.adversarios', CHAVE_H = 'muster.historico', ALIANCAS = ['Order', 'Chaos', 'Death', 'Destruction'];
let ix, listas = [], batalhas = {}, atual = null, jogo = null, anteriorL = null, dano = null, noDano = false, advs = [], mu = null, pl = null, sg = null, historico = [], hi = null, fim = null;

// ---------- guardar ----------
const lerJ = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
function escrever(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { aviso('Não consegui guardar. O armazenamento do browser está cheio ou bloqueado.'); } }
const guardar = () => escrever(CHAVE, listas);
const ler = () => { const x = lerJ(CHAVE, []); return Array.isArray(x) ? x.map(sanear).filter(Boolean) : []; };
/** Aceita só a forma esperada: as listas também chegam por link ou ficheiro. */
function sanear(l) {
  if (!l || typeof l !== 'object' || !ix.f.has(l.f)) return null;
  const t = x => typeof x === 'string' ? x.slice(0, 120) : null;
  const ent = e => e && typeof e.u === 'string' ? { u: e.u.slice(0, 20), ...(e.r ? { r: 1 } : {}),
    ...(Array.isArray(e.m) && e.m.length ? { m: e.m.filter(m => Array.isArray(m) && t(m[0]) && t(m[1])).slice(0, 12).map(m => [t(m[0]), t(m[1])]) } : {}) } : null;
  const ents = a => (Array.isArray(a) ? a : []).slice(0, 60).map(ent).filter(Boolean);
  const regs = (Array.isArray(l.regs) ? l.regs : []).slice(0, 20).map(g => ({ h: ent(g?.h), us: ents(g?.us) })).filter(g => g.h);
  const n = R.novaLista(l.f, [1000, 2000].includes(l.limite) ? l.limite : 2000);
  return { ...n, aor: ix.f.get(l.f).aor.some(a => a.id === l.aor) ? l.aor : null, id: t(l.id)?.replace(/\W/g, '') || n.id, nome: t(l.nome) || '', form: t(l.form), mag: t(l.mag), ora: t(l.ora), man: t(l.man), terr: t(l.terr), ror: t(l.ror),
    fases: (Array.isArray(l.fases) ? l.fases : []).filter(x => ix.f.get(l.f).fases?.includes(x)),
    cartas: (Array.isArray(l.cartas) ? l.cartas : []).filter(c => ix.D.cartas.some(x => x[0] === c)), regs, aux: ents(l.aux),
    geral: Number.isInteger(l.geral) && l.geral >= 0 && l.geral < Math.max(1, regs.length) ? l.geral : 0, mod: +l.mod || Date.now() };
}
function mudar(fn, txt) {
  anteriorL = JSON.stringify(atual); fn(atual); atual.mod = Date.now(); guardar(); editor(); folhaRender();
  if (txt) aviso(txt, 'anular');
}

// ---------- avisos e folhas ----------
let rel;
function aviso(txt, acao, rot = 'Anular') {
  (folha.open ? folha : document.body).append(AV);
  AV.innerHTML = `<div><span>${esc(txt)}</span>${acao ? `<button data-a="${acao}">${rot}</button>` : ''}</div>`;
  clearTimeout(rel); if (acao !== 'nova-versao') rel = setTimeout(() => { AV.innerHTML = ''; }, acao ? 5000 : 2400);
}
let pilha = [];
/** Cada folha é uma função que devolve {t, d, fil, c}. Assim pode voltar atrás e redesenhar-se. */
function abrir(fn) { AV.innerHTML = ''; if (pilha.length) pilha.at(-1).y = folha.querySelector('.fc')?.scrollTop; pilha.push({ fn }); folhaRender(true); if (!folha.open) folha.showModal(); if (AV.innerHTML) folha.append(AV); }
function voltarFolha() { pilha.pop(); if (!pilha.length) folha.close(); else { folhaRender(true); const c = folha.querySelector('.fc'); if (c) c.scrollTop = pilha.at(-1).y || 0; } }
function folhaRender(nova) {
  if (!pilha.length) return;
  const x = pilha.at(-1).fn(); if (!x) return voltarFolha();
  const y = nova ? 0 : folha.querySelector('.fc')?.scrollTop || 0, foco = !nova && document.activeElement?.dataset?.k;
  folha.style.setProperty('--f', x.cor || app.style.getPropertyValue('--f') || '');
  folha.innerHTML = `<div class="ft${pilha.length > 1 ? ' tr' : ''}">${pilha.length > 1 ? bIc('volta', 'Voltar', 'voltar-folha') : ''}<h2 id="folha-titulo">${esc(x.t)}</h2>${x.d || ''}${bIc('fechar', 'Fechar', 'fechar')}</div>${x.fil ? `<div class="fil">${x.fil}</div>` : ''}<div class="fc">${x.c}</div>`;
  folha.querySelector('.fc').scrollTop = y; if (AV.innerHTML) folha.append(AV);
  if (foco) folha.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
const fechar = () => folha.close();
folha.addEventListener('close', () => { if (!folha.open) { pilha = []; document.body.append(AV); folha.innerHTML = ''; } });
folha.addEventListener('cancel', e => { if (pilha.length > 1) { e.preventDefault(); voltarFolha(); } });
folha.addEventListener('click', e => { if (e.target === folha) fechar(); });

// ---------- início ----------
const dataPt = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }); };
const nErros = l => R.validar(ix, l).filter(m => m.t === 'erro').length, plErros = n => n === 1 ? '1 erro' : `${n} erros`;
function inicio() {
  atual = jogo = null; document.title = 'Muster: listas de Age of Sigmar'; app.style.setProperty('--f', '#b23a17');
  app.innerHTML = `<main class="col inicio"><header><h1 class="marca">Muster</h1>${bIc('menu', 'Opções', 'opcoes')}</header>
    ${listas.length ? `<ul class="listas">${[...listas].sort((a, b) => b.mod - a.mod).map(x => {
      const r = R.resumo(ix, x), e = nErros(x), b = batalhas[x.id];
      return `<li class="cartao" style="--f:${CORES[x.f]}"><button data-a="abrir" data-id="${esc(x.id)}"><h2>${esc(x.nome || 'Lista sem nome')}</h2><p>${esc(ix.f.get(x.f).n)}${x.aor ? `, ${esc(R.aorDe(ix, x)?.n || '')}` : ''}</p><div class="barra"><i style="width:${Math.min(100, r.total / x.limite * 100)}%"></i></div></button>
        <div class="pe"><span><b class="n">${r.total}</b> de ${x.limite}. ${e ? plErros(e) : 'Lista legal'}</span><button class="jogar" data-a="jogar" data-id="${esc(x.id)}">${ic('espadas')}${b ? `Ronda ${b.ronda}` : 'Jogar'}</button></div></li>`;
    }).join('')}</ul>` : '<div class="vazio"><h2>Cria a tua primeira lista</h2><p>Escolhe a fação e a app mostra só as unidades que cabem em cada regimento. Quando fores jogar, o modo de batalha dá-te as regras de cada fase.</p></div>'}
    <div class="grupo atalhos"><button class="linha" data-a="sugestoes"><span><b>Listas sugeridas</b><small>Por fação e estilo, com base no Worlds e nos pontos novos</small></span>${ic('seta')}</button><button class="linha" data-a="historico"><span><b>Partidas</b><small>${historico.length ? `${historico.length} ${historico.length === 1 ? 'guardada' : 'guardadas'}, com análise e estatísticas` : 'Guarda os teus jogos e vê onde ganhas e perdes pontos'}</small></span>${ic('seta')}</button><button class="linha" data-a="colar-lista"><span><b>Colar uma lista</b><small>Abre aqui uma lista feita noutra app</small></span>${ic('seta')}</button></div>
    <div class="rodape"><span>General's Handbook 2026-27. Pontos verificados a ${esc(dataPt(ix.D.versao.pontos))}. Inclui os Armies of Renown.</span>
    <span>Dados: <a href="${WAHA}" rel="noreferrer" target="_blank">powered by Wahapedia</a>. Projeto pessoal, sem ligação à Games Workshop.</span></div></main>
    <div class="flut"><div><button class="b" data-a="abrir-dano">Calcular dano</button><button class="b f l" data-a="nova">${ic('mais')}Nova lista</button></div></div>`;
}

// ---------- editor ----------
const SLOTS = {
  form: { n: 'Battle formation', l: F => F.form }, mag: { n: 'Spell lore', l: F => F.mag, k: 'WIZARD' }, ora: { n: 'Prayer lore', l: F => F.ora, k: 'PRIEST' },
  man: { n: 'Manifestation lore', l: F => [...F.man, ...ix.D.universais], k: 'WIZARD|PRIEST' }, terr: { n: 'Terreno de fação', l: F => F.terr },
};
const tem = (L, k) => R.entradas(L).some(x => { const s = ix.u.get(x.e.u)?.ks; return s && k.split('|').some(y => s.has(y)); });
function slot(L, F, c) {
  const s = SLOTS[c], l = s.l(F), v = L[c]; if (!l.length) return '';
  const p = l.find(x => x[0] === v)?.[1];
  return `<button class="linha${v ? '' : ' por'}" data-a="slot" data-c="${c}" data-k="s${c}"><span><small>${s.n}</small><b>${esc(v || 'Escolher')}</b></span>${p ? `<span class="n">${p}</span>` : ''}${ic('seta')}</button>`;
}
function linhaU(e, reg, j, maus, chefe) {
  const u = ix.u.get(e.u), o = `${reg}:${j ?? 'h'}`, mau = maus.has(o) ? ' erro' : '';
  if (!u) return `<button class="linha erro" data-a="unidade" data-o="${o}"><span><b>Unidade que já não existe</b></span></button>`;
  const n = u.t * (e.r ? 2 : 1), d = [n > 1 ? `${n} miniaturas${e.r ? ', reforçada' : ''}` : '', ...(e.m || []).map(m => m[1])].filter(Boolean);
  return `<button class="linha${chefe ? ' chefe' : ''}${mau}" data-a="unidade" data-o="${o}" data-k="u${o}"><span><b>${esc(u.n)}</b>${d.length ? `<small>${esc(d.join(', '))}</small>` : ''}</span><span class="n">${R.custoUnidade(ix, e)}</span>${ic('seta')}</button>`;
}
const sec = (t, x, c) => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;

function editor() {
  const L = atual, F = R.base(ix, L), r = R.resumo(ix, L), ms = R.validar(ix, L), er = ms.filter(m => m.t === 'erro'), av = ms.length - er.length;
  document.title = `${L.nome || 'Lista sem nome'} · Muster`; app.style.setProperty('--f', CORES[L.f]);
  const maus = new Set(er.filter(m => m.onde && (m.onde.e || m.onde.j !== undefined)).map(m => `${m.onde.reg}:${m.onde.heroi ? 'h' : m.onde.j}`));
  const foco = document.activeElement?.dataset?.k, rr = L.ror && ix.ror.get(L.ror);
  app.innerHTML = `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Voltar às listas', 'inicio')}<input class="nome" id="nome" data-k="nome" value="${esc(L.nome)}" placeholder="Nome da lista" aria-label="Nome da lista" maxlength="80">${bIc('partilhar', 'Partilhar lista', 'partilhar')}${bIc('menu', 'Opções da lista', 'menu')}</div>
    <div class="pontos"><b class="n">${r.total}</b><span>de ${L.limite} pts<br>${r.resto < 0 ? `${-r.resto} a mais` : `${r.resto} livres`}</span></div><div class="barra"><i style="width:${Math.min(100, r.total / L.limite * 100)}%"></i></div></div></header>
  <main class="col editor">
    ${sec('Exército', esc(F.n), `<div class="grupo">${F.aor.length ? `<button class="linha" data-a="aor" data-k="ar"><span><small>Army of Renown</small><b>${esc(F.A?.n || 'Nenhum, exército normal')}</b></span>${ic('seta')}</button>` : ''}<button class="linha" data-a="tracos" data-k="tr"><span><small>Battle traits</small><b>${F.h.length} regras ${F.A ? 'do Army of Renown' : 'da fação'}</b></span>${ic('seta')}</button>${F.fases ? `<button class="linha${L.fases.length ? '' : ' por'}" data-a="plano-mestre" data-k="gp"><span><small>Great Plan, ${L.fases.length} de 3</small><b>${esc(L.fases.join(', ') || 'Escolher')}</b></span>${ic('seta')}</button>` : ''}${slot(L, F, 'form')}
      <button class="linha${L.cartas.length ? '' : ' por'}" data-a="cartas" data-k="ct"><span><small>Battle tactics, ${L.cartas.length} de 2</small><b>${esc(L.cartas.join(' e ') || 'Escolher')}</b></span>${ic('seta')}</button></div>`)}
    ${sec('Regimentos', L.regs.length ? `${L.regs.length} de 5` : '', `${L.regs.map((g, i) => { const o = R.ocupados(ix, g), mx = R.maxUnidades(L, i), ha = R.lugares(F.A, ix.u.get(g.h.u)).length;
      return `<div class="grupo"><div class="cab"><span>${L.geral === i ? 'General' : `Regimento ${i + 1}`}</span>${L.geral === i ? '' : `<button data-a="general" data-i="${i}">Tornar general</button>`}<span class="n">${r.regs[i]} pts</span></div>${linhaU(g.h, i, undefined, maus, true)}${g.us.map((e, j) => linhaU(e, i, j, maus)).join('')}
        ${ha ? `<button class="mais" data-a="juntar" data-i="${i}" data-k="j${i}"${o >= mx ? ' disabled' : ''}>${o >= mx ? `Regimento cheio (${mx})` : `${ic('mais')}Juntar unidade<span class="mut">${o} de ${mx}</span>`}</button>` : ''}</div>`; }).join('')}
      ${L.regs.length < 5 ? `<button class="mais solta" data-a="novo-reg" data-k="nr">${ic('mais')}${L.regs.length ? 'Novo regimento' : 'Escolher o primeiro herói'}</button>` : ''}`)}
    ${sec('Unidades auxiliares', r.taxa ? `+${r.taxa} pts de sobretaxa` : '', `${L.aux.length ? `<div class="grupo">${L.aux.map((e, j) => linhaU(e, -1, j, maus)).join('')}</div>` : ''}<button class="mais solta" data-a="juntar" data-i="-1" data-k="j-1">${ic('mais')}Juntar auxiliar</button>`)}
    ${F.A && !F.A.ror && !L.ror ? '' : sec('Regiment of Renown', '', `<div class="grupo"><button class="linha${rr ? '' : ' por'}" data-a="ror" data-k="rr"><span><b>${esc(rr ? rr.n : 'Escolher')}</b>${rr ? `<small>${esc(compor(rr))}</small>` : ''}</span>${rr ? `<span class="n">${rr.c}</span>` : ''}${ic('seta')}</button></div>`)}
    ${F.terr.length || L.terr ? sec('Terreno', '', `<div class="grupo">${slot(L, F, 'terr')}</div>`) : ''}
    ${sec('Lores', '', `<div class="grupo">${['mag', 'ora', 'man'].map(c => slot(L, F, c)).join('')}</div>`)}
  </main>
  <div class="base"><div><button class="est" data-a="estado" data-k="es"><b class="n">${r.total} / ${L.limite}</b><small class="${er.length ? 'mau' : 'bom'}">${er.length ? plErros(er.length) : 'Lista legal'}</small><small class="mut">${av ? `, ${av} por ver` : ''}</small></button><button class="b" data-a="analisar">Analisar</button><button class="b f" data-a="jogar">${ic('espadas')}Batalha</button></div></div>`;
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
const compor = r => r.comp.map(c => (c[1] > 1 ? c[1] + '× ' : '') + c[0] + (c[3] > 1 ? ` (${c[3]})` : '')).join(', ');

// ---------- folhas do editor ----------
const regrasDe = (ids, liga) => ids?.length ? ids.map(i => habilidade(ix, i, { liga })).join('') : '';
const siteF = () => `${WAHA}factions/${ix.f.get(atual.f).slug}/`;
const opcao = (sim, a, d, n, sub, pts, ids, liga = siteF()) => `<div class="op${sim ? ' sim' : ''}"><button class="linha" data-a="${a}" ${d} aria-pressed="${sim}"><i class="radio"></i><span><b>${esc(n)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${pts ? `<span class="n">${pts} pts</span>` : ''}</button>${regrasDe(ids, liga)}</div>`;

function fSlot(c) {
  return () => { const s = SLOTS[c], L = atual, F = R.base(ix, L), v = L[c];
    const falta = s.k && !tem(L, s.k) ? `<div class="nota">Ainda não tens nenhum ${s.k.replace('|', ' ou ')} na lista para usar isto.</div>` : '';
    return { t: s.n, c: avisoTextos() + falta + s.l(F).map(x => opcao(v === x[0], 'definir', `data-c="${c}" data-v="${esc(x[0])}"`, x[0], c === 'terr' && x[2] ? 'Passa a Legends a 1 de junho de 2027' : '', x[1], c === 'terr' ? x[3] : x[2])).join('') + (v ? `<button class="b p" data-a="definir" data-c="${c}" data-v="">Tirar da lista</button>` : '') }; };
}
const fAor = () => { const L = atual, F = ix.f.get(L.f), v = L.aor; return { t: 'Army of Renown', c: avisoTextos() + '<p class="mut">Um Army of Renown troca as regras da tua fação pelas dele e limita as unidades que podes levar.</p>'
  + `<div class="op${v ? '' : ' sim'}"><button class="linha" data-a="por-aor" data-v="" aria-pressed="${!v}"><i class="radio"></i><span><b>Nenhum</b><small>Exército normal de ${esc(F.n)}</small></span></button></div>`
  + F.aor.map(a => opcao(v === a.id, 'por-aor', `data-v="${esc(a.id)}"`, a.n, resumoAor(a), 0, v === a.id ? a.h : [])).join('') }; };
const resumoAor = a => { const n = i => ix.u.get(i).n; return [a.geral ? `General: ${a.geral[0]}.` : '', a.req ? `Obrigatório: ${a.req.map(x => x[0]).join(' e ')}.` : '',
  a.u.length <= 8 ? `Unidades: ${a.u.map(n).join(', ')}.` : `${a.u.length} unidades possíveis.`, a.ror ? '' : 'Sem Regiments of Renown.', a.semTerr ? 'Sem terreno de fação.' : ''].filter(Boolean).join(' '); };
const fTracos = () => ({ t: 'Battle traits', c: avisoTextos() + (atual.aor ? '' : introF()) + `<div>${regrasDe(R.base(ix, atual).h, siteF())}</div>` });
const introF = () => { const t = T.intro(atual.f); return t ? `<div class="hab"><div class="co">${formatar(t)}</div></div>` : ''; };
const usL = () => M.deLista(ix, atual);
const fFases = () => { const us = usL(), r = us.length ? C.fases(ix, us, !!atual.terr) : [], tres = r.slice(0, 3).map(x => x.f), igual = tres.length && tres.every(x => atual.fases.includes(x));
  return { t: 'Great Plan', d: `<span class="n">${atual.fases.length} de 3</span>`, c: avisoTextos() + (r.length ? `<div class="grupo cruz"><b>Para esta lista</b><p>${esc(tres.slice(0, 2).join(', '))} e ${esc(tres[2])}.</p>${igual ? '<p class="bom">Já as tens escolhidas.</p>' : '<button class="usar" data-a="fases-sugeridas">Usar estas três</button>'}</div>` : '')
    + ix.f.get(atual.f).fases.map(n => { const s = atual.fases.includes(n), t = (T.intro(atual.f) || '').match(new RegExp(`\\*\\*${n}:?\\*\\*:?([^\\n]*)`)), x = r.find(y => y.f === n); return `<div class="op${s ? ' sim' : ''}"><button class="linha" data-a="fase-plano" data-v="${esc(n)}" data-k="f${esc(n)}" aria-pressed="${s}"><i class="radio"></i><span><b>${esc(n)}</b>${t ? `<small>${esc(t[1].replace(/\*\*/g, '').trim())}</small>` : ''}${x ? `<small class="rz">${esc(x.t)}</small>` : ''}</span></button></div>`; }).join('') }; };
const fCartas = () => { const us = usL(), r = us.length ? C.avaliar(ix, us, G.uso(atual.f)) : null, par = r?.slice(0, 2).map(x => x.c), igual = par?.every(c => atual.cartas.includes(c)), ENC = [['Não encaixa bem', 'mau'], ['Serve', ''], ['Encaixa bem', 'bom']];
  if (!G.tem()) G.carregar().then(() => folhaRender()).catch(() => {});
  return { t: 'Battle tactics', d: `<span class="n">${atual.cartas.length} de 2</span>`, c: avisoTextos() + (par ? `<div class="grupo cruz"><b>Para esta lista: ${esc(par.join(' e '))}</b>${r.slice(0, 2).map(x => `<p>${esc(x.c)}: ${x.v === 0 ? `não encaixa muito bem, mas é das melhores opções que tens. Atenção: ${esc(x.contra[0] || 'pede coisas que te faltam')}.` : x.favor.length ? `${esc(x.favor.slice(0, 2).join('; '))}.` : 'é das mais jogadas e não pede nada que te falte muito.'}</p>`).join('')}${R.resumo(ix, atual).total < atual.limite * .9 ? '<p class="mut">A lista ainda não está completa, por isso a sugestão pode mudar.</p>' : ''}${''}${igual ? '<p class="bom">Já as tens escolhidas.</p>' : '<button class="usar" data-a="cartas-sugeridas">Usar estas duas</button>'}<p class="mut">Junta o que a lista tem ao que se joga em torneio. Diz o que encaixa, não garante vitórias: no Worlds, quem levou o par que a app sugere ganhou o mesmo que os outros.</p></div>` : '<p class="mut">Junta unidades à lista e a app diz que cartas encaixam melhor.</p>')
    + (r || ix.D.cartas.map(([c]) => ({ c }))).map(x => { const n = x.c, p = ix.D.cartas.find(c => c[0] === n)[1], s = atual.cartas.includes(n); return `<div class="op${s ? ' sim' : ''}"><button class="linha" data-a="carta" data-v="${esc(n)}" data-k="c${esc(n)}" aria-pressed="${s}"${!s && atual.cartas.length > 1 ? ' aria-disabled="true"' : ''}><i class="radio"></i><span><b>${esc(n)}</b>${r ? `<small class="rz"><b class="${ENC[x.v][1]}">${ENC[x.v][0]}</b>${x.favor.length ? `A favor: ${esc(x.favor.join('; '))}. ` : ''}${x.contra.length ? `Contra: ${esc(x.contra.join('; '))}. ` : ''}${x.uso < .01 ? 'Quase ninguém a leva em torneio.' : `Aparece em ${Math.round(x.uso * 100)}% das listas de torneio.`}</small>` : ''}${p.map(([a, b], i) => `<small><b>${a}: ${esc(b)}</b>${esc(T.carta(n, i) || '')}</small>`).join('')}</span></button></div>`; }).join('') }; };
const fRor = () => { const v = atual.ror, l = ix.D.ror.filter(x => x.f.includes(atual.f) || x.id === v);
  return { t: 'Regiment of Renown', c: avisoTextos() + (v ? '<button class="b p" data-a="definir" data-c="ror" data-v="">Tirar da lista</button>' : '') + l.map(x => opcao(v === x.id, 'definir', `data-c="ror" data-v="${x.id}"`, x.n, compor(x) + (x.leg ? '. Legends em junho de 2027' : ''), x.c, v === x.id ? x.h : [], `${WAHA}factions/${x.lk}`)).join('') }; };
const fEstado = () => { const L = atual, r = R.resumo(ix, L), ms = R.validar(ix, L), er = ms.filter(m => m.t === 'erro'), av = ms.filter(m => m.t !== 'erro');
  const l = [['Regimentos', r.regs.reduce((a, b) => a + b, 0)], ['Auxiliares', r.aux], ['Sobretaxa de auxiliares', r.taxa], ['Regiment of Renown', r.ror], ['Melhorias', r.melhorias], ['Formação, lores e terreno', r.extra]].filter(x => x[1]);
  const ul = (x, c, t) => x.length ? `<div class="nota ${c}"><b>${t}</b><ul>${x.map(m => `<li>${esc(m.msg)}</li>`).join('')}</ul></div>` : '';
  return { t: er.length ? 'A lista tem erros' : 'Lista legal', c: ul(er, 'm', 'Para corrigir') + ul(av, '', 'Para veres') + (ms.length ? '' : '<p class="bom"><b>Está tudo escolhido e cumpre as regras de composição.</b></p>')
    + `<div class="grupo"><table class="mini"><tbody>${[...l, ['Total', `${r.total} de ${L.limite}`], ['Drops', r.drops]].map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</tbody></table></div>${r.pcExtra ? '<p class="mut">Com 50 pontos ou mais por gastar, ganhas 1 command point extra na primeira ronda.</p>' : ''}` }; };

// escolher unidade
let busca = { q: '', papel: '' };
function fEscolher(reg) {
  busca = { q: '', papel: '' };
  return () => { const h = reg >= 0 ? ix.u.get(atual.regs[reg]?.h.u) : null; if (reg >= 0 && !h) return null;
    const tipos = [...new Set(R.candidatos(ix, atual, reg).map(u => u.r))].sort();
    return { t: reg === 'heroi' ? 'Escolher herói' : reg < 0 ? 'Juntar auxiliar' : `Juntar a ${h.n}`, d: `<span class="n mut">${R.resumo(ix, atual).resto} livres</span>`,
      fil: `<input class="proc" id="q" type="search" value="${esc(busca.q)}" placeholder="Procurar nome ou keyword" aria-label="Procurar" autocomplete="off" data-1p-ignore data-lpignore="true">${tipos.length > 1 ? `<div class="tiras">${['', ...tipos].map(t => `<button class="tira" data-a="papel" data-p="${t}" aria-pressed="${t === busca.papel}">${t || 'Todas'}</button>`).join('')}</div>` : ''}`,
      c: `<div class="grupo" id="escolha" data-reg="${reg}">${candidatos(reg)}</div>` }; };
}
function candidatos(reg) {
  const resto = R.resumo(ix, atual).resto, nm = s => s.toLowerCase().replace(/’/g, "'"), t = nm(busca.q).trim();
  const l = R.candidatos(ix, atual, reg).filter(u => (!busca.papel || u.r === busca.papel) && (!t || nm(u.n).includes(t) || u.k.some(k => k.toLowerCase().includes(t))))
    .map(u => { let p = R.impedimento(ix, atual, reg === 'heroi' ? -1 : reg, u.id); if (reg === 'heroi' && p === 'Tem acompanhantes obrigatórios') p = null; return { u, p }; })
    .sort((a, b) => !!a.p - !!b.p || a.u.n.localeCompare(b.u.n));
  return l.map(({ u, p }) => { const n = reg >= 0 ? atual.regs[reg].us.filter(e => e.u === u.id).length : reg < 0 ? atual.aux.filter(e => e.u === u.id).length : 0, pq = p || (u.c > resto ? `Passa o limite em ${u.c - resto} pts` : '');
    return `<button class="linha" data-a="escolher" data-u="${u.id}" data-k="e${u.id}"${p ? ' aria-disabled="true"' : ''}><span><b>${esc(u.n)}${n ? ` <span class="bom">×${n}</span>` : ''}</b><small>${esc([u.r, u.t > 1 ? `${u.t} miniaturas` : '', u.leg ? 'Legends em junho de 2027' : ''].filter(Boolean).join(', '))}${pq ? `. <span class="pq">${esc(pq)}</span>` : ''}</small></span><span class="n">${u.c}</span></button>`; }).join('') || '<p class="linha mut">Nenhuma unidade com essa procura.</p>';
}

// unidade na lista
const achar = o => { const [r, j] = o.split(':'), g = r === '-1' ? null : atual.regs[+r]; return { r: +r, j: j === 'h' ? 'h' : +j, e: g ? (j === 'h' ? g.h : g.us[+j]) : r === '-1' ? atual.aux[+j] : null }; };
let onde = null;
const NT = { 'traço': 'Heroic trait', artefacto: 'Artefact of power' };
const extras = e => (e.m || []).flatMap(m => R.tabela(ix, atual, m[0])?.i.find(y => y[0] === m[1])?.[2] || []);
function fUnidade(o) {
  return () => { const x = achar(o), e = x.e; if (!e) return null; onde = o;
    const u = ix.u.get(e.u); if (!u) return { t: 'Unidade que já não existe', c: '<p>Esta unidade saiu dos dados mais recentes.</p><button class="b p" data-a="remover">Remover</button>' };
    const tipos = [...new Set(R.base(ix, atual).tab.filter(t => R.podeReceber(u, t)).map(t => t.t))], dup = !R.unico(u) && x.j !== 'h' && !R.impedimento(ix, atual, x.r, u.id);
    const op = (u.ref || e.r ? `<label class="troca"><span><b>Reforçar</b><small>${u.t * 2} miniaturas, ${u.c * 2} pts</small></span><input type="checkbox" data-reforco data-k="ref"${e.r ? ' checked' : ''}></label>` : '')
      + tipos.map(t => { const m = (e.m || []).find(y => y[0].startsWith(t + '|')); return `<button class="linha${m ? '' : ' por'}" data-a="melhoria" data-t="${esc(t)}" data-k="m${esc(t)}"><span><small>${esc(NT[t] || t)}</small><b>${esc(m ? m[1] : 'Escolher')}</b></span>${ic('seta')}</button>`; }).join('');
    return { t: u.n, d: `<span class="n">${R.custoUnidade(ix, e)}</span>`, c: (op ? `<div class="grupo">${op}</div>` : R.unico(u) ? '<p class="mut">As unidades UNIQUE não recebem melhorias.</p>' : '') + warscroll(ix, u, extras(e))
      + `<div class="acoes">${dup ? '<button class="b" data-a="duplicar">Juntar outra igual</button>' : ''}<button class="b" data-a="dano-de" data-u="${u.id}" data-r="${e.r || ''}" data-c="${o}">Calcular dano</button><a class="b" target="_blank" rel="noreferrer" href="${ligaUnidade(ix, u)}">Ver na Wahapedia</a><button class="b p" data-a="remover">${x.j === 'h' ? 'Remover regimento' : 'Remover'}</button></div>` }; };
}
function fMelhoria(o, t) {
  return () => { const e = achar(o).e, u = e && ix.u.get(e.u); if (!u) return null;
    const m = (e.m || []).find(y => y[0].startsWith(t + '|')), tabs = R.base(ix, atual).tab.filter(y => y.t === t && R.podeReceber(u, y)), varias = tabs.some(y => y.varias || y.max);
    const outra = varias ? null : R.entradas(atual).find(y => y.e !== e && (y.e.m || []).some(z => z[0].startsWith(t + '|')));
    return { t: NT[t] || t, c: avisoTextos() + (outra ? `<div class="nota">Já tens uma destas em ${esc(ix.u.get(outra.e.u)?.n)}. Se escolheres aqui, sai de lá.</div>` : '') + (m ? '<button class="b p" data-a="por-melhoria" data-v="">Tirar esta melhoria</button>' : '')
      + tabs.map(y => `<h3 class="sub">${esc(y.n)}${y.aq ? ' (Scourge of Aqshy)' : ''}</h3>${y.i.map(i => opcao(m && m[0] === R.chaveTab(y) && m[1] === i[0], 'por-melhoria', `data-t="${esc(t)}" data-v="${esc(JSON.stringify([R.chaveTab(y), i[0]]))}"`, i[0], '', i[1], i[2])).join('')}`).join('') }; };
}
const fVer = id => () => { const u = ix.u.get(id); return u ? { t: u.n, c: warscroll(ix, u, jogo ? B.grupos(ix, atual).find(g => g.u === id)?.extra : []) + `<div class="acoes"><button class="b" data-a="dano-de" data-u="${u.id}">Calcular dano</button></div>` } : null; };
const fMani = n => () => { const m = Object.values(ix.D.mani).find(x => x.n === n); return { t: n, c: caracteristicas(m.s, 'Banir') + armas(m.w) + avisoTextos() + `<div>${regrasDe(m.h, WAHA + m.lk)}</div><p class="mut">${esc(m.k.join(', '))}</p>` }; };

// partilha e opções
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const linkDe = L => `${location.origin}${location.pathname}#l=${b64(JSON.stringify(L))}`;
const fPartilhar = () => ({ t: 'Partilhar lista', c: `<div class="acoes"><button class="b f" data-a="copiar-texto">Copiar texto</button><button class="b" data-a="copiar-link">Copiar link</button></div><p class="mut">O link leva uma cópia da lista para outro dispositivo. As mudanças feitas depois não passam de um para o outro.</p><pre>${esc(R.texto(ix, atual))}</pre>` });
const fMenu = () => ({ t: 'Opções da lista', c: `<div><h3 class="sub" style="margin:0 2px 8px">Limite de pontos</h3><div class="acoes">${[2000, 1000].map(p => `<button class="tira" style="background:${atual.limite === p ? '' : 'var(--card)'}" data-a="limite" data-p="${p}" aria-pressed="${atual.limite === p}">${p}</button>`).join('')}</div></div><button class="b" data-a="duplicar-lista">Duplicar lista</button><button class="b p" data-a="apagar-lista">Apagar lista</button>` });
const fOpcoes = () => ({ t: 'Opções', c: `<div class="grupo"><div class="linha"><span><b>Textos das regras</b><small>${T.tem() ? `Guardados neste dispositivo. Versão de ${esc(dataPt(T.data()))}` : 'Ainda não estão neste dispositivo'}</small></span></div><button class="mais" data-a="carregar-regras">${T.tem() ? 'Carregar versão nova' : 'Carregar regras-muster.json'}</button></div>
  <div class="grupo"><button class="linha" data-a="backup"><span><b>Guardar cópia</b><small>Um ficheiro com listas, partidas e adversários</small></span>${ic('seta')}</button><button class="linha" data-a="importar"><span><b>Abrir uma cópia</b><small>Junta o que está no ficheiro ao que já tens</small></span>${ic('seta')}</button></div><p class="mut">As listas e as partidas ficam só neste dispositivo. Para passar uma a outro, abre-a e usa Partilhar.</p>` });
let limiteNovo = 2000;
const fNova = () => ({ t: 'Nova lista', fil: `<div class="tiras">${[2000, 1000].map(p => `<button class="tira" data-a="limite-novo" data-p="${p}" aria-pressed="${p === limiteNovo}">${p} pts</button>`).join('')}</div>`,
  c: ALIANCAS.map(a => `<h3 class="sub">${a}</h3><div class="faccoes">${ix.D.fac.filter(f => f.a === a).sort((x, y) => x.n.localeCompare(y.n)).map(f => `<button style="--f:${CORES[f.id]}" data-a="criar" data-f="${f.id}">${esc(f.n)}</button>`).join('')}</div>`).join('') });
async function copiar(t, msg) { try { await navigator.clipboard.writeText(t); aviso(msg); } catch { prompt('Copia daqui:', t); } }
const ficheiro = fn => { const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' }); i.onchange = () => i.files[0] && fn(i.files[0]); i.click(); };

// ---------- batalha ----------
function batalha(topo) {
  app.style.setProperty('--f', CORES[atual.f]); document.title = `Batalha: ${atual.nome || 'Lista'} · Muster`;
  const fx = app.querySelector('.fases')?.scrollLeft, y = scrollY, foco = document.activeElement?.closest?.('button'), sel = foco && app.contains(foco) ? Object.entries(foco.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('') : '';
  app.innerHTML = B.ecra(ix, atual, jogo, jogo.vista === 'jogadas' ? J.vista(ix, atual, jogo, advJ()) : '');
  const n = app.querySelector('.fases'), c = n?.querySelector('[aria-current]'); if (n) { n.scrollLeft = fx || 0; const a = c.offsetLeft - n.offsetLeft; if (a < n.scrollLeft + 16 || a + c.offsetWidth > n.scrollLeft + n.clientWidth - 16) n.scrollLeft = a - n.clientWidth / 2 + c.offsetWidth / 2; }
  if (topo) { const t = app.querySelector('.faixa').offsetHeight; scrollTo(0, Math.min(y, t)); } else scrollTo(0, y);
  if (sel) try { app.querySelector(sel)?.focus({ preventScroll: true }); } catch { /* sem foco */ }
}
function jogada(fn, topo) { fn(jogo); escrever(CHAVE_B, batalhas); batalha(topo); }
const advJ = () => advDe(lerJ('muster.mu', {})[atual.id] || null);
function marca(fn) { jogada(fn); folhaRender(); }
let procuraQ = '';
const fProcurar = () => ({ t: 'Procurar regra', fil: `<input class="proc" id="qr" type="search" value="${esc(procuraQ)}" placeholder="Nome, keyword ou palavra da regra" aria-label="Procurar regra" autocomplete="off" data-1p-ignore data-lpignore="true">`, c: `<div id="achadas">${B.procurar(ix, atual, jogo, procuraQ)}</div>` });
const fPlano = () => ({ t: 'Battleplan', c: avisoTextos() + ix.D.planos.map(([n, h], i) => opcao(jogo.plano === n, 'por-plano', `data-v="${esc(n)}"`, n, `Tabela ${i < 6 ? 1 : 2}, resultado ${i % 6 + 1}`, 0, jogo.plano === n ? h : [], WAHA + 'the-rules/general-s-handbook-2026-27/')).join('') });

// ---------- calculadora de dano ----------
function calculadora() {
  const C = dano, foco = document.activeElement?.dataset?.k, y = scrollY, tx = [...app.querySelectorAll('.acoes')].map(x => x.scrollLeft);
  document.title = 'Calculadora de dano · Muster'; app.style.setProperty('--f', X.cor(ix, C));
  app.innerHTML = X.ecra(ix, C, listas); scrollTo(0, y);
  app.querySelectorAll('.acoes').forEach((x, i) => { x.scrollLeft = tx[i] || 0; });
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
/** De que lista vem uma unidade: as regras em vigor e as melhorias que tem. */
function deOnde(L, u, c) { if (!L) return {}; const l = B.emJogo(ix, L), x = l.find(y => y.c === c && y.u.id === u) || l.find(y => y.u.id === u); return x ? { cx: B.contexto(ix, L), m: x.ms } : {}; }
function contaD(fn) { fn(dano); escrever(CHAVE_D, dano); if (noDano) calculadora(); }
let escD = { l: 'a', q: '', f: '' };
const fEscolherD = () => ({ t: escD.l === 'm' ? 'Juntar unidade' : escD.l === 'a' ? 'Quem ataca' : 'Quem leva', fil: `<input class="proc" id="qd" type="search" value="${esc(escD.q)}" placeholder="Procurar unidade" aria-label="Procurar unidade" autocomplete="off" data-1p-ignore data-lpignore="true"><div class="tiras">${X.filtros(ix, listas, escD.f)}</div>`, c: `<div class="grupo" id="escolhaD">${X.escolhas(ix, listas, escD.q, escD.f)}</div>` });

// ---------- match-up ----------
// advs: adversários guardados. Em cada um, "de" diz contra que listas minhas foi usado pela última vez.
const guardarA = () => escrever(CHAVE_A, advs);
const advDe = (v = mu.adv) => { if (!v) return null; if (v.startsWith('l:')) { const l = porId(v.slice(2)); return l ? { id: v, minha: 1, nome: l.nome, f: l.f, ids: M.contexto(ix, l)?.ids, us: M.deLista(ix, l) } : null; } return advs.find(a => a.id === v) || null; };
let muR = null;
function matchup() {
  const y = scrollY, gx = app.querySelector('.grelha')?.scrollLeft || 0, foco = document.activeElement?.dataset?.k, a = advDe(), m = M.deLista(ix, atual);
  document.title = `Match-up: ${atual.nome || 'Lista'} · Muster`; app.style.setProperty('--f', CORES[atual.f]);
  muR = a && m.length && a.us.length ? M.analisar(ix, m, a.us, M.contexto(ix, atual), M.contextoAdv(ix, a)) : null;
  app.innerHTML = M.ecra(ix, atual, a, muR, mu.vista); scrollTo(0, y); const g = app.querySelector('.grelha'); if (g) g.scrollLeft = gx;
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
function porAdv(id) { mu.adv = id; const o = lerJ('muster.mu', {}); escrever('muster.mu', { ...o, [atual.id]: id }); matchup(); }
// ---------- listas sugeridas ----------
function sugestoes(topo) {
  const y = topo ? 0 : scrollY, f = sg.f && ix.f.has(sg.f) ? sg.f : null; document.title = `${f ? ix.f.get(f).n : 'Listas sugeridas'} · Muster`; app.style.setProperty('--f', f ? CORES[f] : '#3a3d47');
  app.innerHTML = f && G.tem() ? G.facao(ix, f, sg.abertos) : G.inicio(ix); scrollTo(0, y);
  if (!G.tem()) G.carregar().then(() => sg && sugestoes(true)).catch(() => { if (sg) app.querySelector('main').innerHTML = '<p>Não consegui abrir as listas sugeridas. Verifica a ligação e tenta outra vez.</p><button class="b f" data-a="sg-tentar">Tentar outra vez</button>'; });
}
const fColar = () => ({ t: 'Colar uma lista', c: `<p class="mut">Cola o texto da app oficial, do New Recruit, do Listbot ou de outra app.</p><textarea id="colar-l" class="proc" rows="10" aria-label="Texto da lista"></textarea><button class="b f" data-a="colar-abrir">Abrir lista</button>` });

// ---------- histórico ----------
const guardarH = () => escrever(CHAVE_H, historico), partida = id => historico.find(p => p.id === id);
function verHistorico(topo) {
  const y = topo ? 0 : scrollY, p = hi.id && partida(hi.id); document.title = 'Partidas · Muster'; app.style.setProperty('--f', p ? CORES[p.eu.f] : '#3a3d47');
  app.innerHTML = p ? H.detalhe(ix, p) : H.inicio(ix, historico); scrollTo(0, y);
}
const fFim = () => fim ? H.formulario(ix, fim, listas) : null;

// ---------- battleplans ----------
function planos(topo) {
  const y = topo ? 0 : scrollY, foco = document.activeElement?.dataset?.k, us = M.deLista(ix, atual), adv = advDe(lerJ('muster.mu', {})[atual.id] || null), a = adv?.us.length ? adv : null, ref = a ? pl.ref : '';
  const av = us.length ? P.avaliar(ix, us, ref ? a.us : null) : null;
  document.title = `${pl.k === null ? 'Battleplans' : ix.D.planos[pl.k][0]} · Muster`; app.style.setProperty('--f', CORES[atual.f]);
  app.innerHTML = pl.k === null ? P.lista(ix, atual, av, ref, a) : P.detalhe(ix, atual, us, av, pl.k, pl.lado, ref); scrollTo(0, y);
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
const fAnalisar = () => ({ t: 'Analisar a lista', c: `<div class="grupo">${[['matchup', 'Match-up', 'Compara com a lista do adversário, unidade a unidade'], ['planos', 'Battleplans', 'Como a lista se sai nos 12 cenários e quem vai a cada objetivo'], ['abrir-dano', 'Calculadora de dano', 'O dano de uma unidade contra cada Save e Ward']].map(([a, t, d]) => `<button class="linha" data-a="${a}"><span><b>${t}</b><small>${d}</small></span>${ic('seta')}</button>`).join('')}</div>` });
let colado = '', falhasA = [];
const fAdv = () => { const os = listas.filter(l => l !== atual), li = (v, n, s, p) => `<button class="linha" data-a="mu-por" data-v="${esc(v)}"><span><b>${esc(n)}</b><small>${esc(s)}</small></span><span class="n">${p}</span></button>`;
  return { t: 'Adversário', c: `<h3 class="sub">Colar uma lista</h3><textarea id="colar" class="proc" rows="6" placeholder="Cola aqui o texto da lista, ou um link do Muster" aria-label="Texto da lista do adversário">${esc(colado)}</textarea><div class="acoes"><button class="b f" data-a="mu-ler">Ler lista</button><button class="b" data-a="mu-vazia">Escolher à mão</button></div>`
    + (advs.length ? `<h3 class="sub">Adversários guardados</h3><div class="grupo">${[...advs].reverse().map(a => li(a.id, a.nome || 'Sem nome', a.f ? ix.f.get(a.f).n : 'Fação por identificar', M.total(ix, a.us))).join('')}</div>` : '')
    + (os.length ? `<h3 class="sub">As tuas outras listas</h3><div class="grupo">${os.map(l => li('l:' + l.id, l.nome || 'Lista sem nome', ix.f.get(l.f).n, M.total(ix, M.deLista(ix, l)))).join('')}</div>` : '') }; };
const fAdvEd = () => { const a = advs.find(x => x.id === mu?.adv); return a ? { t: 'Lista do adversário', d: `<span class="n">${M.total(ix, a.us)}</span>`, c: M.folhaAdv(ix, a, falhasA) } : null; };
function novoAdv(x, falhas) { const a = { id: 'a' + R.novaLista('StD').id, nome: x.nome || (x.f ? ix.f.get(x.f).n : 'Adversário'), f: x.f || null, ...(x.ids ? { ids: x.ids } : {}), us: x.us }; advs.push(a); guardarA(); falhasA = falhas || []; colado = ''; porAdv(a.id); pilha = []; abrir(fAdvEd); }
function mudarAdv(fn) { const a = advs.find(x => x.id === mu.adv); if (!a) return; fn(a); guardarA(); matchup(); folhaRender(); }

// ---------- ações ----------
let apagada = null;
const porId = id => listas.find(l => l.id === id);
const ir = (h, e) => { history.pushState(e, '', h); rota(); scrollTo(0, 0); };
const recuar = h => history.state ? history.back() : (history.replaceState(null, '', h || location.pathname), rota());
const A = {
  inicio: () => recuar(), nova: () => { limiteNovo = 2000; abrir(fNova); }, 'limite-novo': b => { limiteNovo = +b.dataset.p; folhaRender(); },
  criar: b => { const l = R.novaLista(b.dataset.f, limiteNovo); l.nome = ix.f.get(l.f).n; listas.push(l); guardar(); fechar(); ir('#' + l.id, { l: 1 }); },
  abrir: b => ir('#' + b.dataset.id, { l: 1 }), fechar, 'voltar-folha': voltarFolha, opcoes: () => abrir(fOpcoes), menu: () => abrir(fMenu), partilhar: () => abrir(fPartilhar), estado: () => abrir(fEstado),
  jogar: b => ir(`#${b.dataset.id || atual.id}/batalha`, { b: 1 }), 'sair-batalha': () => recuar('#' + atual.id),
  tracos: () => abrir(fTracos), aor: () => abrir(fAor),
  'por-aor': b => { const v = b.dataset.v || null; if (v === atual.aor) return fechar(); fechar(); pilha = [];
    mudar(L => { L.aor = v; L.form = L.mag = L.ora = L.man = null; L.fases = [];
      const F = R.base(ix, L); if (!F.terr.some(t => t[0] === L.terr)) L.terr = null; if (F.A && !F.A.ror) L.ror = null;
      if (F.mag.length === 1 && F.A) L.mag = F.mag[0][0]; if (F.ora.length === 1 && F.A) L.ora = F.ora[0][0]; if (F.man.length === 1 && F.A) L.man = F.man[0][0];
      for (const x of R.entradas(L)) delete x.e.m; }, v ? `Agora é ${ix.f.get(atual.f).aor.find(a => a.id === v).n}` : 'Agora é um exército normal'); }, slot: b => abrir(fSlot(b.dataset.c)), cartas: () => abrir(fCartas), ror: () => abrir(fRor),
  definir: b => { const { c, v } = b.dataset; if (v && atual[c] !== v) pilha = []; mudar(L => { L[c] = v || null; }); if (v) fechar(); else folhaRender(); },
  carta: b => { const c = b.dataset.v, s = atual.cartas.includes(c); if (!s && atual.cartas.length > 1) return aviso('Já escolheste 2. Tira uma primeiro.'); mudar(L => { L.cartas = s ? L.cartas.filter(x => x !== c) : [...L.cartas, c]; }); },
  'cartas-sugeridas': () => { const c = C.recomendar(ix, usL(), G.uso(atual.f)); mudar(L => { L.cartas = c; }, 'Cartas escolhidas'); }, 'fases-sugeridas': () => { const f = C.fases(ix, usL(), !!atual.terr).slice(0, 3).map(x => x.f); mudar(L => { L.fases = f; }, 'Fases escolhidas'); },
  'plano-mestre': () => abrir(fFases), 'fase-plano': b => { const v = b.dataset.v, s = atual.fases.includes(v); if (!s && atual.fases.length > 2) return aviso('Já escolheste 3. Tira uma primeiro.'); mudar(L => { L.fases = s ? L.fases.filter(x => x !== v) : [...L.fases, v]; }); },
  'novo-reg': () => abrir(fEscolher('heroi')), juntar: b => abrir(fEscolher(+b.dataset.i)),
  papel: b => { busca.papel = b.dataset.p; folhaRender(); },
  escolher: b => {
    if (b.getAttribute('aria-disabled')) return;
    const u = ix.u.get(b.dataset.u), r = b.closest('[data-reg]').dataset.reg, heroi = r === 'heroi', reg = +r; if (heroi) pilha = [];
    mudar(L => {
      if (heroi) {
        L.regs.push({ h: { u: u.id }, us: R.obrigatorias(u).filter(l => l.u.length === 1).map(l => ({ u: l.u[0] })) });
        const Ar = R.aorDe(ix, L), g0 = ix.u.get(L.regs[L.geral]?.h.u), chefe = x => x && (R.eWarmaster(Ar, x) || Ar?.geral?.[1].includes(x.id) || Ar?.geralSe?.[1].includes(x.id));
        if (chefe(u) && !chefe(g0)) L.geral = L.regs.length - 1;
      } else (reg < 0 ? L.aux : L.regs[reg].us).push({ u: u.id });
    });
    if (heroi) fechar(); else if (reg >= 0 && R.ocupados(ix, atual.regs[reg]) >= R.maxUnidades(atual, reg)) { fechar(); aviso('Regimento completo', 'anular'); } else aviso(`${u.n} na lista`, 'anular');
  },
  unidade: b => abrir(fUnidade(b.dataset.o)), melhoria: b => abrir(fMelhoria(onde, b.dataset.t)),
  'por-melhoria': b => { const v = b.dataset.v ? JSON.parse(b.dataset.v) : null, o = onde, e = achar(o).e, t = v ? v[0].split('|')[0] : null, atualT = folha.querySelector('[data-t]')?.dataset.t;
    pilha.pop();
    mudar(L => { const tipo = t || atualT, varias = R.base(ix, L).tab.some(y => y.t === tipo && (y.varias || y.max));
      for (const y of R.entradas(L)) if (y.e === e || (v && !varias)) { if (y.e.m) { y.e.m = y.e.m.filter(m => !m[0].startsWith(tipo + '|')); if (!y.e.m.length) delete y.e.m; } }
      if (v) e.m = [...(e.m || []), v]; }); },
  remover: () => { const x = achar(onde), n = ix.u.get(x.e.u)?.n || 'Unidade'; fechar(); pilha = [];
    mudar(L => { if (x.r < 0) L.aux.splice(x.j, 1); else if (x.j !== 'h') L.regs[x.r].us.splice(x.j, 1);
      else { L.regs.splice(x.r, 1); if (L.geral === x.r) L.geral = Math.max(0, L.regs.findIndex(g => ix.u.get(g.h.u)?.ks.has('WARMASTER'))); else if (L.geral > x.r) L.geral--; } }, `${n} saiu da lista`); },
  duplicar: () => { const x = achar(onde), c = { u: x.e.u, ...(x.e.r ? { r: 1 } : {}) }; mudar(L => (x.r < 0 ? L.aux : L.regs[x.r].us).splice(x.j + 1, 0, c), `Mais uma: ${ix.u.get(c.u).n}`); },
  general: b => mudar(L => { L.geral = +b.dataset.i; }), limite: b => mudar(L => { L.limite = +b.dataset.p; }),
  'copiar-texto': () => copiar(R.texto(ix, atual), 'Texto copiado'), 'copiar-link': () => copiar(linkDe(atual), 'Link copiado'),
  'duplicar-lista': () => { const l = { ...structuredClone(atual), id: R.novaLista(atual.f).id, nome: (atual.nome || 'Lista').slice(0, 70) + ' (cópia)', mod: Date.now() }; listas.push(l); guardar(); fechar(); history.replaceState({ l: 1 }, '', '#' + l.id); rota(); aviso('Estás agora na cópia'); },
  'apagar-lista': () => { apagada = atual; listas = listas.filter(l => l !== atual); guardar(); fechar(); history.replaceState(null, '', location.pathname); rota(); aviso('Lista apagada', 'repor'); },
  repor: () => { if (apagada) { listas.push(apagada); apagada = null; guardar(); rota(); aviso('Lista reposta'); } },
  anular: () => { if (!anteriorL || !atual) return; const v = JSON.parse(anteriorL), i = listas.indexOf(atual); anteriorL = null; listas[i] = atual = v; guardar(); editor(); folhaRender(); aviso('Anulado'); },
  backup: () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify({ muster: 1, listas, historico, adversarios: advs }, null, 1)], { type: 'application/json' })), download: `muster-${new Date().toISOString().slice(0, 10)}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
  importar: () => ficheiro(async f => { try { const j = JSON.parse(await f.text()), junta = (velhos, novos) => { const ids = new Set(velhos.map(x => x.id)), n = novos.filter(x => !ids.has(x.id)); velhos.push(...n); return n.length; }, nl = junta(listas, j.listas.map(sanear).filter(Boolean)), np = junta(historico, H.sanear(ix, j.historico)); junta(advs, M.sanear(ix, j.adversarios));
    guardar(); guardarH(); guardarA(); fechar(); rota(); aviso(nl || np ? `Juntei ${[nl ? `${nl} ${nl === 1 ? 'lista' : 'listas'}` : '', np ? `${np} ${np === 1 ? 'partida' : 'partidas'}` : ''].filter(Boolean).join(' e ')}` : 'Já tinhas tudo o que está nesta cópia'); } catch { aviso('Esse ficheiro não é uma cópia do Muster.'); } }),
  'carregar-regras': () => ficheiro(async f => { try { await T.carregar(f); folhaRender(); redesenhar(); aviso('Regras guardadas neste dispositivo'); } catch { aviso('Esse ficheiro não é o regras-muster.json.'); } }),
  // dano
  'abrir-dano': () => ir('#dano', { d: 1 }), 'dano-sair': () => recuar(),
  'dano-de': b => { const { u, r, c } = b.dataset; contaD(C => { X.por(ix, C, 'a', u, r, 0, deOnde(atual, u, c)); if (atual) C.lista = atual.id; }); ir('#dano', { d: 1 }); },
  'dano-escolher': b => { const l = b.dataset.l, L = porId(dano.lista); escD = { l, q: '', f: l === 'a' ? (L || listas[0] ? 'l:' + (L || listas[0]).id : '') : ix.u.get(dano.d.u)?.f || '' }; abrir(fEscolherD); const t = folha.querySelector('.tiras'), s = t.querySelector('[aria-pressed=true]'); if (s) t.scrollLeft = s.offsetLeft - t.offsetLeft - 16; },
  'dano-filtro': b => { const p = b.dataset.p, t = folha.querySelector('.tiras').scrollLeft; escD.f = escD.f === p ? '' : p; folhaRender(); folha.querySelector('.tiras').scrollLeft = t; },
  'dano-por': b => { const { u, r, t, c } = b.dataset, dl = escD.f.startsWith('l:') ? escD.f.slice(2) : null, l = escD.l === 'a' ? dl : null; if (escD.l === 'm') { const a = advs.find(x => x.id === mu.adv); a.us.push({ u, ...(r ? { r: 1 } : {}), ...(+t ? { tot: +t } : {}) }); a.f ||= ix.u.get(u).f; guardarA(); matchup(); return voltarFolha(); } fechar(); contaD(C => { X.por(ix, C, escD.l, u, r, +t, deOnde(porId(dl), u, c)); if (l) C.lista = l; }); },
  'dano-usar': b => { contaD(C => X.por(ix, C, 'a', b.dataset.u, b.dataset.r, +b.dataset.t, deOnde(porId(C.lista), b.dataset.u, b.dataset.c))); scrollTo(0, 0); },
  'dano-trocar': () => contaD(C => X.trocar(ix, C)), 'dano-fase': b => contaD(C => { C.fase = b.dataset.v; }),
  'dano-wl': b => contaD(C => { C.wl = +b.dataset.v; }), 'dano-tirar': () => contaD(C => { C.d = { u: null }; }), 'dano-tipo': b => contaD(C => { C.tipo = b.dataset.v; }), 'dano-alt': b => contaD(C => { C.a.alt = +b.dataset.v; }), 'dano-crit': b => contaD(C => { C.a.crit = b.dataset.v; }),
  'dano-ward': b => contaD(C => { if (b.dataset.v === '') delete C.d.ward; else C.d.ward = +b.dataset.v; }), 'dano-lista': b => contaD(C => { C.lista = C.lista === b.dataset.v ? null : b.dataset.v; }),
  'dano-mais': b => contaD(C => { const { l, c, n } = b.dataset, x = C[l], u = ix.u.get(x.u), tot = x.tot || X.tamanho(u, x.r);
    if (c[0] === 'q') { const i = +c.slice(1), v = X.equipamento(u, { ...x, u })[i]; x.q = { ...x.q, [i]: Math.max(0, v + +n) }; }
    else if (c === 'n') { x.n = Math.min(tot, Math.max(1, (x.n ?? tot) + +n)); }
    else if (l === 'd' && c === 'dano') x.dano = Math.max(0, (x.dano || 0) + +n);
    else { const [a, z] = X.LIMITES[c]; x[c] = Math.min(z, Math.max(a, (x[c] || 0) + +n)); } }),
  // listas sugeridas
  sugestoes: () => ir('#sugestoes', { s: 1 }), 'sg-sair': () => recuar(), 'sg-volta': () => recuar('#sugestoes'), 'sg-tentar': () => sugestoes(true),
  'sg-fac': b => { sg.y = scrollY; ir(`#sugestoes/${b.dataset.f}`, { s: 2 }); }, 'sg-ir': b => { const e = document.getElementById('es-' + b.dataset.e); scrollTo({ top: e.offsetTop - 12, behavior: 'smooth' }); },
  'sg-usar': b => { const l = sanear(G.usar(ix, sg.f, +b.dataset.i)); l.id = R.novaLista(l.f).id; l.mod = Date.now(); listas.push(l); guardar(); ir('#' + l.id, { l: 1 }); aviso('Guardada nas tuas listas'); },
  'colar-lista': () => abrir(fColar),
  'colar-abrir': () => { const t = $('#colar-l').value; if (!t.trim()) return aviso('Cola primeiro o texto da lista.'); const r = importar(ix, t); if (!r) return aviso('Não encontrei unidades nesse texto.');
    const l = sanear(r.L); l.id = R.novaLista(l.f).id; l.nome ||= ix.f.get(l.f).n; l.mod = Date.now(); listas.push(l); guardar(); fechar(); ir('#' + l.id, { l: 1 });
    if (r.falhas.length) abrir(() => ({ t: 'Confirma estas linhas', c: `<div class="nota"><b>Não as consegui ler.</b><ul>${r.falhas.slice(0, 15).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><p class="mut">O resto da lista está pronto. Os pontos são os atuais, por isso o total pode ser outro.</p><button class="b f" data-a="fechar">Ver lista</button>` })); else aviso('Lista guardada'); },
  // histórico
  historico: () => ir('#partidas', { h: 1 }), 'hi-sair': () => recuar(), 'hi-volta': () => recuar('#partidas'), 'hi-ver': b => { hi.y = scrollY; ir(`#partidas/${b.dataset.id}`, { h: 2 }); },
  terminar: () => { fim = { modo: 'fim', p: H.registar(ix, atual, jogo, advJ()) }; abrir(fFim); },
  'hi-manual': () => { fim = H.manual(ix, listas); abrir(fFim); }, 'hi-editar': () => { fim = { modo: 'editar', p: structuredClone(partida(hi.id)) }; abrir(fFim); },
  'hi-guardar': () => { const { p, modo } = fim, i = historico.findIndex(x => x.id === p.id), novo = H.sanear(ix, [p])[0]; if (i < 0) historico.push(novo); else historico[i] = novo; guardarH(); fim = null; fechar();
    if (modo === 'editar') { verHistorico(); return aviso('Partida guardada'); }
    const id = atual?.id, velha = jogo; if (modo === 'fim') { delete batalhas[id]; escrever(CHAVE_B, batalhas); }
    if (modo === 'fim') { history.replaceState({ h: 2 }, '', `#partidas/${p.id}`); rota(); scrollTo(0, 0); } else ir(`#partidas/${p.id}`, { h: 2 });
    if (modo === 'fim') { A['voltar-batalha'] = () => { historico = historico.filter(x => x.id !== p.id); guardarH(); batalhas[id] = velha; escrever(CHAVE_B, batalhas); history.replaceState({ b: 1 }, '', `#${id}/batalha`); rota(); aviso('De volta à batalha'); }; aviso('Partida guardada', 'voltar-batalha', 'Voltar ao jogo'); } else aviso('Partida guardada'); },
  'hi-apagar': () => { const p = partida(hi.id), i = historico.indexOf(p); historico.splice(i, 1); guardarH(); history.replaceState({ h: 1 }, '', '#partidas'); rota(); A['repor-partida'] = () => { historico.splice(i, 0, p); guardarH(); if (hi) verHistorico(); aviso('Partida reposta'); }; aviso('Partida apagada', 'repor-partida'); },
  te: b => jogada(j => { j.te = Math.min(6, Math.max(0, (j.te || 0) + +b.dataset.n)); }), 'jg-pontos': b => { jogada(j => { j.pv[j.ronda - 1][0] = +b.dataset.n; }); aviso(`Ronda ${jogo.ronda}: ${b.dataset.n} pontos no Placar`); },
  // battleplans
  analisar: () => abrir(fAnalisar), planos: () => ir(`#${atual.id}/planos`, { p: 1 }), 'pl-sair': () => recuar('#' + atual.id), 'pl-volta': () => recuar(`#${atual.id}/planos`),
  'pl-ver': b => { pl.y = scrollY; ir(`#${atual.id}/planos/${b.dataset.v}`, { p: 2 }); }, 'pl-ref': b => { pl.ref = b.dataset.v; planos(); }, 'pl-lado': b => { pl.lado = b.dataset.v; planos(); },
  'ver-plano': () => ir(`#${atual.id}/planos/${ix.D.planos.findIndex(p => p[0] === jogo.plano)}`, { p: 2 }),
  // match-up
  matchup: () => ir(`#${atual.id}/matchup`, { m: 1 }), 'mu-sair': () => recuar('#' + atual.id), 'mu-escolher': () => abrir(fAdv), 'mu-por': b => { falhasA = []; fechar(); porAdv(b.dataset.v); },
  'mu-vista': b => { mu.vista = b.dataset.v; matchup(); }, 'mu-editar': () => abrir(fAdvEd), 'mu-vazia': () => novoAdv({ us: [] }),
  'mu-ler': () => { const t = $('#colar').value, k = t.match(/#l=([\w-]+)/); if (!t.trim()) return aviso('Cola primeiro o texto da lista.');
    if (k) { let l = null; try { l = sanear(JSON.parse(deb64(k[1]))); } catch { /* link estragado */ } return l ? novoAdv({ nome: l.nome, f: l.f, ids: M.contexto(ix, l)?.ids, us: M.deLista(ix, l) }) : aviso('Esse link não tem uma lista válida.'); }
    const r = M.ler(ix, t); if (!r.us.length) return aviso('Não encontrei unidades nesse texto.'); novoAdv(r, r.falhas); },
  'mu-reforcar': b => mudarAdv(a => { const x = a.us[+b.dataset.i]; if (x.r) delete x.r; else x.r = 1; delete x.pts; }), 'mu-tirar': b => mudarAdv(a => { a.us.splice(+b.dataset.i, 1); }),
  'mu-juntar': () => { const a = advDe(); escD = { l: 'm', q: '', f: a?.f || '' }; abrir(fEscolherD); },
  'mu-apagar': () => { const a = advs.find(x => x.id === mu.adv); advs = advs.filter(x => x !== a); guardarA(); fechar(); porAdv(null); A['repor-adv'] = () => { advs.push(a); guardarA(); if (mu) porAdv(a.id); aviso('Adversário reposto'); }; aviso('Adversário apagado', 'repor-adv'); },
  'mu-par': b => { const { i, j, l } = b.dataset, m = muR.M[+i], y = muR.E[+j], g = l === 'ele' ? muR.ele[+j][+i] : muR.eu[+i][+j], [a, d] = l === 'ele' ? [y, m] : [m, y];
    const eu = M.contexto(ix, atual), dele = M.contextoAdv(ix, advDe()), [ca, cd] = l === 'ele' ? [dele, eu] : [eu, dele];
    contaD(C => { C.fase = g.fase; X.por(ix, C, 'a', a.u.id, a.r, a.tot, { cx: ca, m: a.m }); X.por(ix, C, 'd', d.u.id, d.r, d.tot, { cx: cd, m: d.m }); if (g.fase === 'combate') { C.a.carga = 1; if (g.alt) C.a.alt = g.alt; } C.lista = l === 'ele' ? null : atual.id; });
    mu.y = scrollY; mu.x = app.querySelector('.grelha')?.scrollLeft; ir('#dano', { d: 1 }); },
  // batalha
  vista: b => jogada(j => { j.vista = b.dataset.p; }, true), fase: b => jogada(j => { j.fase = +b.dataset.i; }, true), seguinte: () => jogada(j => B.seguinte(j, R.resumo(ix, atual).pcExtra ? 5 : 4), true), anterior: () => jogada(j => B.anterior(j), true),
  lado: b => jogada(j => { j.meu = !!b.dataset.p; }), primeiro: b => jogada(j => { j.primeiro = b.dataset.p; }), passivas: () => jogada(j => { j.passivas = !j.passivas; }),
  usar: b => jogada(j => { const p = b.dataset.c.split('|'); B.marcar(j, b.dataset.c, p.at(-1), +b.dataset.m); }),
  dano: b => jogada(j => { const { c, u, n } = b.dataset, v = j.vida[c]?.u === u ? j.vida[c].d : 0; j.vida[c] = { u, d: Math.max(0, v + +n) }; }),
  pv: b => jogada(j => { const { r, i, n } = b.dataset; j.pv[r][i] = Math.max(0, j.pv[r][i] + +n); }),
  conta: b => jogada(j => { const { k, i, n } = b.dataset; if (k === 'dados') j.dados = Math.max(0, j.dados + +n); else j[k][i] = Math.min(k === 'furia' ? 7 : 99, Math.max(0, j[k][i] + +n)); }),
  tatica: b => jogada(j => { const { c, i } = b.dataset, f = j.tact[c] || 0, n = +i < f ? +i : +i + 1, t = [...(j.trs?.[c] || [])].slice(0, n); if (n > f) t[n - 1] = j.ronda; j.trs = { ...j.trs, [c]: t }; j.tact[c] = n; }),
  'fase-feita': b => jogada(j => { const v = b.dataset.v, g = j.gp || []; j.gp = g.includes(v) ? g.filter(x => x !== v) : [...g, v]; }),
  'jg-obj': b => marca(j => J.acoes.obj(j, b.dataset.i)), 'jg-dist': b => abrir(() => J.folhaDist(ix, atual, jogo, advJ(), b.dataset.c)), 'jg-por': b => marca(j => J.acoes.dist(j, b.dataset.c, b.dataset.e, +b.dataset.d)),
  'jg-feito': b => marca(j => J.acoes.feito(j, b.dataset.c)), 'jg-entrou': b => { marca(j => J.acoes.entrou(j, b.dataset.c, b.dataset.e)); aviso('Marcado para a fase de combate'); }, 'jg-refazer': () => marca(j => J.acoes.refazer(j)), 'jg-dano': b => marca(j => J.acoes.dano(j, b.dataset.c, +b.dataset.n)),
  'escolher-plano': () => abrir(fPlano), 'por-plano': b => { fechar(); jogada(j => { if (j.plano !== b.dataset.v) j.obj = {}; j.plano = b.dataset.v; }); },
  'ver-unidade': b => abrir(fVer(b.dataset.u)), 'ver-mani': b => abrir(fMani(b.dataset.m)), 'procurar-regra': () => { procuraQ = ''; abrir(fProcurar); folha.querySelector('#qr').focus(); },
  recomecar: () => { const v = structuredClone(jogo); batalhas[atual.id] = jogo = B.nova(atual); jogada(() => {}, true); A['repor-batalha'] = () => { batalhas[atual.id] = jogo = v; jogada(() => {}); aviso('Batalha reposta'); }; aviso('Batalha recomeçada', 'repor-batalha'); },
  'nova-versao': () => { esperando?.postMessage('mudar'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.h && fim) { H.preencher(ix, fim, t.dataset.h, t.value, listas); return; }
  if (t.id === 'q') { busca.q = t.value; const g = $('#escolha'), r = g.dataset.reg; g.innerHTML = candidatos(r === 'heroi' ? r : +r); folha.querySelector('.fc').scrollTop = 0; }
  if (t.id === 'qd') { escD.q = t.value; if (t.value.trim().length > 1 && escD.f && !X.escolhas(ix, listas, escD.q, escD.f).includes('data-u')) { escD.f = ''; folha.querySelectorAll('[data-a=dano-filtro]').forEach(x => x.setAttribute('aria-pressed', 'false')); } $('#escolhaD').innerHTML = X.escolhas(ix, listas, escD.q, escD.f); folha.querySelector('.fc').scrollTop = 0; }
  if (t.id === 'colar') colado = t.value;
  if (t.id === 'adv-nome') { const a = advs.find(x => x.id === mu.adv); if (a) { a.nome = t.value; guardarA(); matchup(); } }
  if (t.id === 'qr') { procuraQ = t.value; $('#achadas').innerHTML = B.procurar(ix, atual, jogo, procuraQ); }
  if (t.id === 'nome') { atual.nome = t.value; atual.mod = Date.now(); guardar(); document.title = `${atual.nome || 'Lista sem nome'} · Muster`; }
});
document.addEventListener('change', e => { if ('reforco' in e.target.dataset) { const v = e.target.checked; mudar(() => { const x = achar(onde).e; if (v) x.r = 1; else delete x.r; }); }
  if (e.target.dataset.jgcarga) { const t = e.target; marca(j => J.acoes.carga(j, t.dataset.jgcarga, t.checked)); }
  if (e.target.dataset.ef) { const { ef, i } = e.target.dataset, v = e.target.checked; contaD(C => X.ligar(ix, C[ef], ef, i, v)); }
  if (e.target.dataset.jgef) { const { jgef, i } = e.target.dataset, v = e.target.checked; marca(j => J.acoes.hab(j, jgef, i, v, v ? J.mesmas(ix, atual, jgef, i) : [])); }
  if (e.target.dataset.dano) { const [l, k] = e.target.dataset.dano.split('.'), v = e.target.checked; contaD(C => { const x = C[l]; if (k === 'r') { delete x.n; delete x.q; } if (v) x[k] = l === 'd' && (k === 'acerto' || k === 'ferir') ? -1 : 1; else delete x[k]; }); } });
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (d && sg) sg.abertos[d] = e.target.open; else if (d && noDano) { dano.abertos = { ...dano.abertos, [d]: e.target.open }; escrever(CHAVE_D, dano); } else if (d && jogo) { jogo.abertos = { ...jogo.abertos, [d]: e.target.open }; escrever(CHAVE_B, batalhas); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nome') e.target.blur(); });

// ---------- rotas ----------
const redesenhar = () => noDano ? calculadora() : hi ? verHistorico() : sg ? sugestoes() : pl ? planos() : mu ? matchup() : jogo ? batalha() : atual ? editor() : inicio();
function rota() {
  if (folha.open) fechar(); pilha = []; AV.innerHTML = '';
  const h = location.hash.slice(1);
  if (h.startsWith('l=')) {
    let l = null; try { l = sanear(JSON.parse(deb64(h.slice(2)))); } catch { /* link estragado */ }
    history.replaceState(null, '', location.pathname);
    if (!l) { inicio(); return aviso('Esse link não tem uma lista válida.'); }
    l.id = R.novaLista(l.f).id; l.mod = Date.now(); listas.push(l); guardar(); ir('#' + l.id, { l: 1 }); return aviso('Lista recebida e guardada aqui');
  }
  if (h === 'partidas' || h.startsWith('partidas/')) { const v = hi; mu = pl = sg = jogo = atual = null; noDano = false; hi = { id: h.split('/')[1] || null, y: v?.y }; if (hi.id && !partida(hi.id)) hi.id = null; verHistorico(true); if (!hi.id && v?.id && v.y) scrollTo(0, v.y); return; }
  hi = null;
  if (h === 'sugestoes' || h.startsWith('sugestoes/')) { const v = sg; mu = pl = jogo = atual = null; noDano = false; sg = { f: h.split('/')[1] || null, abertos: {}, y: v?.y }; sugestoes(true); if (!sg.f && v?.f && v.y) scrollTo(0, v.y); return; }
  sg = null;
  const [id, modo, arg] = h.split('/'), l = porId(id); anteriorL = null; jogo = null; atual = l || null; noDano = h === 'dano'; const mv = mu; if (!noDano) mu = null; const pv = pl; if (!noDano) pl = null;
  if (noDano) return calculadora();
  if (!l) return inicio();
  if (modo === 'planos') { const k = arg && ix.D.planos[+arg] ? +arg : null, v = pv?.id === id ? pv : null; pl = { id, k, lado: v?.lado || 'A', ref: v?.ref || '', y: v?.y }; planos(true); if (k === null && v && v.k !== null && v.y) scrollTo(0, v.y); return; }
  if (modo === 'matchup') { const volta = mv?.id === id && mv.y !== undefined; mu = { id, adv: lerJ('muster.mu', {})[id] || null, vista: volta ? mv.vista : 'eu' }; matchup(); if (volta) { scrollTo(0, mv.y); const g = app.querySelector('.grelha'); if (g) g.scrollLeft = mv.x || 0; } return; }
  if (modo !== 'batalha') return editor();
  jogo = batalhas[id] ||= B.nova(l); escrever(CHAVE_B, batalhas); batalha();
}
addEventListener('popstate', () => { rota(); });
addEventListener('hashchange', () => { if (location.hash.startsWith('#l=')) rota(); });
addEventListener('storage', e => { if (e.key === CHAVE) { listas = ler(); rota(); } });

// ---------- arranque ----------
let esperando = null;
function vigiarVersao(reg) {
  const ver = w => { if (w && navigator.serviceWorker.controller) { esperando = w; aviso('Há uma versão nova da app', 'nova-versao', 'Atualizar'); } };
  ver(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ver(w); }); });
  let uma; navigator.serviceWorker.addEventListener('controllerchange', () => { if (esperando && !uma) { uma = 1; location.reload(); } });
}
try {
  const [r] = await Promise.all([fetch('dados.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }), T.iniciar()]);
  ix = R.indexar(r); listas = ler(); batalhas = lerJ(CHAVE_B, {}) || {}; for (const k in batalhas) if (batalhas[k]?.v !== 1 || !porId(k)) delete batalhas[k];
  advs = M.sanear(ix, lerJ(CHAVE_A, [])); historico = H.sanear(ix, lerJ(CHAVE_H, [])); dano = X.sanear(ix, lerJ(CHAVE_D, null));
  rota();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(vigiarVersao).catch(() => {});
  navigator.storage?.persist?.();
} catch (e) { console.error(e); app.innerHTML = '<p class="espera">Não consegui carregar os dados. Verifica a ligação e volta a abrir a página.</p>'; }
