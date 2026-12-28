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
import * as K from './biblioteca.js';
import * as Q from './jogadores.js';
import { ANTIGOS } from './nomes.js';
import * as S from './sync.js';
import * as PJ from './plano.js';
import * as E from './equipa.js';
import { esc, ic, bIc, CORES, habilidade, warscroll, avisoTextos, formatar, caracteristicas, armas, ligaUnidade, WAHA, navegar, emb, marca as logo, mini, papel as papelDe } from './ui.js';

const $ = s => document.querySelector(s), app = $('#app'), folha = $('#folha'), AV = $('#aviso');
const CHAVE = 'muster.listas', CHAVE_B = 'muster.batalhas', CHAVE_D = 'muster.dano', CHAVE_A = 'muster.adversarios', CHAVE_H = 'muster.historico', ALIANCAS = ['Order', 'Chaos', 'Death', 'Destruction'];
let ix, listas = [], batalhas = {}, atual = null, jogo = null, anteriorL = null, dano = null, noDano = false, advs = [], mu = null, pl = null, sg = null, historico = [], hi = null, fim = null, rg = null, jo = null, abaE = 'u', ultimaL = null;

// ---------- guardar ----------
const lerJ = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
function escrever(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { aviso('Could not save. The browser storage is full or blocked.'); } if (SINC_K.includes(k)) agendarSync(); }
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
    geral: Number.isInteger(l.geral) && l.geral >= 0 && l.geral < Math.max(1, regs.length) ? l.geral : 0, mod: +l.mod || Date.now(), ...(G.sanearPlano(l.plano) ? { plano: G.sanearPlano(l.plano) } : {}) };
}
function mudar(fn, txt) {
  anteriorL = JSON.stringify(atual); fn(atual); atual.mod = Date.now(); guardar(); editor(); folhaRender();
  if (txt) aviso(txt, 'anular');
}

// ---------- sincronização ----------
const SINC_K = ['muster.listas', 'muster.historico', 'muster.adversarios'];
/** Cada aparelho tem um código desde a primeira abertura (sem nada para ligar); juntar outro aparelho é escrever lá esse código. */
let sinc = lerJ('muster.sync', null), aSincronizar = false, depois = false, tSync = 0;
const EU = (() => { let x = localStorage.getItem('muster.aparelho'); if (!/^[a-z0-9]{6,24}$/.test(x || '')) { x = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('muster.aparelho', x); } return x; })();
const gravarSinc = () => localStorage.setItem('muster.sync', JSON.stringify(sinc));
if (!sinc && S.CHAVE_PUBLICA) { sinc = { c: S.novoCodigo(), base: null, t0: Date.now(), auto: 1 }; gravarSinc(); }
const sincLigada = () => !!(sinc?.c && S.CHAVE_PUBLICA);
const outros = () => Object.keys(sinc?.base?.ap || {}).filter(k => k !== EU).length, vazio = () => !listas.length && !historico.length && !advs.length;
const limparSync = d => ({ ap: S.juntarAp(d.ap), listas: (Array.isArray(d.listas) ? d.listas : []).map(sanear).filter(Boolean), historico: H.sanear(ix, d.historico), adversarios: M.sanear(ix, d.adversarios) });
function agendarSync(ms = 2500) { if (!sincLigada()) return; if (aSincronizar) { depois = true; return; } clearTimeout(tSync); tSync = setTimeout(sincronizarJa, ms); }
/** Lê o que está no servidor, junta com o que está aqui e grava os dois lados. Só redesenha se veio algo de fora e ninguém está a escrever. */
async function sincronizarJa() {
  if (!sincLigada() || !ix || aSincronizar || !navigator.onLine) return;
  if (sinc.auto && !sinc.v && vazio()) return; // aparelho novo e sem nada: não cria linha no servidor
  aSincronizar = true; depois = false;
  const agora = () => JSON.stringify({ listas, historico, adversarios: advs }), txt = agora();
  const antes = { listas, historico, adversarios: advs, ap: S.juntarAp(sinc.base?.ap, { [EU]: sinc.t0 || Date.now() }) };
  try {
    const { junto, versao } = await S.sincronizar(sinc.c, sinc.base, antes, limparSync, sinc.v);
    if (agora() !== txt) { depois = true; return; } // mexeu-se entretanto: volta a juntar
    const veio = JSON.stringify({ listas: junto.listas, historico: junto.historico, adversarios: junto.adversarios }) !== txt, antesOutros = outros();
    sinc = { ...sinc, v: versao, base: structuredClone(junto), ult: Date.now(), erro: 0 }; gravarSinc(); // base é cópia: as listas abertas mudam no lugar
    if (!antesOutros && outros() && !veio && !location.hash && !folha.open) inicio(); // juntou-se outro aparelho: tira o aviso
    if (veio) {
      listas = junto.listas; historico = junto.historico; advs = junto.adversarios;
      for (const [k, v] of [['muster.listas', listas], ['muster.historico', historico], ['muster.adversarios', advs]]) localStorage.setItem(k, JSON.stringify(v));
      if (atual) { const n = porId(atual.id); if (n !== atual) { atual = n; if (!n) { history.replaceState(null, '', location.pathname); rota(); } } }
      const t = document.activeElement?.tagName; if (t !== 'INPUT' && t !== 'TEXTAREA' && !folha.open) redesenhar();
    }
  } catch (e) { console.warn(e); sinc = { ...sinc, erro: Date.now() }; gravarSinc(); }
  finally { aSincronizar = false; if (folha.open && pilha.at(-1)?.fn === fOpcoes) folhaRender(); if (depois) agendarSync(1000); }
}
async function ligarSync(c, junta) {
  sinc = { c, base: null, t0: Date.now() }; gravarSinc(); folhaRender();
  await sincronizarJa(); if (sinc.erro) return aviso('Could not reach the sync server. It will try again.');
  redesenhar(); folhaRender(); aviso(junta ? 'Joined. Both devices now have the same lists.' : 'Sync is on on this device');
}
/** Aviso no início enquanto este aparelho está sozinho: mostra o código e deixa escrever o do outro. */
const pedirJuntar = () => !sincLigada() || outros() || Date.now() - (sinc.so || 0) < 14 * 864e5 ? ''
  : vazio() ? `<div class="nota"><span><b>Already use Muster on another device?</b> Type its code here to bring your lists.</span><button class="b f" data-a="sync-codigo">Enter code</button></div>`
  : `<div class="nota sync"><span><b>Use Muster on your phone or computer too?</b> On the other device, open Options and type this code: <b class="codigo">${esc(sinc.c)}</b></span><div class="acoes"><button class="b f" data-a="sync-copiar">Copy code</button><button class="b" data-a="sync-codigo">Enter a code</button><button class="b" data-a="sync-depois">Not now</button></div></div>`;
const horaPt = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const fSync = () => sincLigada() ? `<div class="grupo"><div class="linha"><span><b>Your devices</b><small>${aSincronizar ? 'Syncing…' : sinc.erro && sinc.erro > (sinc.ult || 0) ? 'Could not reach the server. It tries again by itself.' : outros() ? `Synced with ${outros() === 1 ? 'another device' : `${outros()} other devices`}${sinc.ult ? `, last at ${horaPt(sinc.ult)}` : ''}` : sinc.v ? 'Only this device so far' : 'Saved on this device only until you add a list'}</small></span></div>
  <div class="linha"><span><b class="codigo">${esc(sinc.c)}</b><small>Type this code on your other devices</small></span></div>
  <button class="mais" data-a="sync-copiar">Copy code</button><button class="mais" data-a="sync-codigo">Use a code from another device</button><button class="mais" data-a="sync-ja">Sync now</button><button class="mais" data-a="sync-sair">Stop syncing on this device</button></div>
  <p class="mut">Lists, games and opponents are the same on every device with this code. Anyone who has the code can see and change them, so keep it to yourself.</p>`
  : `<div class="grupo"><div class="linha"><span><b>Sync between devices</b><small>Have the same lists and games on your phone and computer</small></span></div><button class="mais" data-a="sync-novo">Turn on sync</button><button class="mais" data-a="sync-codigo">I already have a code</button></div>`;
const fCodigo = () => ({ t: 'Sync code', c: `<p class="mut">Type the code shown on your other device, in Options. What is here joins what is there, and from then on both stay the same.</p><input class="proc" id="codigo-sync" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" aria-label="Sync code" autocomplete="off" autocapitalize="characters" spellcheck="false" data-1p-ignore data-lpignore="true"><button class="b f" data-a="sync-entrar">Sync with this code</button>` });

// ---------- regras da equipa ----------
/** Os textos das regras vêm do servidor com o código de equipa (o link de convite traz-no). Só descarrega quando a versão muda. */
let equipa = localStorage.getItem('muster.equipa') || '', aBuscar = false, ultRegras = 0;
// notas da equipa: a que se está a escrever, as que a pessoa enviou e, para o administrador, o que espera revisão
let notaNova = null, notasMinhas = null, admDados = null, admPend = 0, admAvisado = false;
async function lerAdmin() { const k = E.chaveAdmin(); if (!k) return; try { admDados = await E.adminLer(k); admPend = admDados.pendentes?.length || 0; if (folha.open) folhaRender(); } catch { if (folha.open) folhaRender(); } }
/** Notas aprovadas e, para o administrador, quantas esperam (um aviso por sessão). */
async function notasEquipa() {
  if (!equipa) return; try { if (await E.carregar(equipa) && !folha.open) redesenhar(); } catch {}
  if (E.chaveAdmin()) { await lerAdmin(); if (admPend && !admAvisado) { admAvisado = true; aviso(`${admPend} team ${admPend === 1 ? 'note is' : 'notes are'} waiting for your review, in Options`); } }
}
const limparEquipa = t => { const s = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 16 ? s.match(/.{4}/g).join('-') : null; };
async function regrasEquipa(forcar) {
  if (!equipa || aBuscar || !navigator.onLine || !forcar && Date.now() - ultRegras < 6e5) return;
  aBuscar = true; ultRegras = Date.now();
  try {
    const v = await S.rpc('muster_regras_versao', { p_equipa: equipa });
    if (!v) { if (forcar) aviso('That team code is not right.'); if (forcar || !T.tem()) { equipa = ''; localStorage.removeItem('muster.equipa'); } return false; }
    if (v === localStorage.getItem('muster.regras.v') && T.tem()) return true;
    const r = await S.rpc('muster_regras_ler', { p_equipa: equipa });
    await T.guardar(r.dados); localStorage.setItem('muster.regras.v', r.versao);
    if (!folha.open) redesenhar(); else folhaRender();
    aviso('Rules text updated'); return true;
  } catch (e) { console.warn(e); if (forcar) aviso('Could not reach the server. Try again with a connection.'); }
  finally { aBuscar = false; }
}
const fEquipa = () => ({ t: 'Team code', c: `<p class="mut">The team code comes in the invite link. With it, the rules text downloads by itself and stays up to date.</p><input class="proc" id="codigo-equipa" placeholder="XXXX-XXXX-XXXX-XXXX" aria-label="Team code" autocomplete="off" autocapitalize="characters" spellcheck="false" data-1p-ignore data-lpignore="true"><button class="b f" data-a="equipa-entrar">Get the rules</button>` });

// ---------- avisos e folhas ----------
let rel;
function aviso(txt, acao, rot = 'Undo') {
  (folha.open ? folha : document.body).append(AV);
  AV.innerHTML = `<div><span>${esc(txt)}</span>${acao ? `<button data-a="${acao}">${rot}</button>` : ''}</div>`;
  clearTimeout(rel); if (acao !== 'nova-versao') rel = setTimeout(() => { AV.innerHTML = ''; if (esperando) aviso('New version ready', 'nova-versao', 'Update'); }, acao ? 5000 : 2400);
}
let pilha = [];
/** Cada folha é uma função que devolve {t, d, fil, c}. Assim pode voltar atrás e redesenhar-se. */
/** O que se pode enviar à equipa a partir do ecrã aberto: os botões de notas que lá estão, uma lista e uma nota sobre o ecrã. */
function notasAqui() {
  const r = [], vistos = new Set();
  for (const b of app.querySelectorAll('[data-a="nota-nova"]')) { const d = b.dataset, k = `${d.t}|${d.alvo}`; if (vistos.has(k)) continue; vistos.add(k); r.push({ a: 'nota-nova', t: d.t, alvo: d.alvo, ctx: d.ctx, tit: d.tit, nome: b.textContent.trim() || d.tit, sub: d.ctx }); }
  const l = app.querySelector('[data-a="nota-lista"]');
  if (l || listas.length) r.push({ a: 'nota-lista', id: l?.dataset.id || atual?.id || '', nome: 'Send a list to the team', sub: 'One of your lists, with how it went' });
  const tit = document.title.replace(/ · Muster$|^Muster: .*/, '').trim().slice(0, 80) || 'Home';
  r.push({ a: 'nota-nova', t: 'corr', alvo: `app:${location.hash || '#'}`.slice(0, 120), ctx: `Screen: ${tit}${location.hash ? ` (${location.hash.slice(0, 60)})` : ''}`, tit: 'About this screen', nome: 'Something about this screen', sub: 'A mistake, a missing rule or an idea' });
  return r;
}
/** Botão fixo das notas, em todos os ecrãs, por cima das barras de baixo. */
const fab = Object.assign(document.createElement('button'), { id: 'fab-nota', className: 'fab', innerHTML: `${ic('balao')}<span>Note</span>` });
fab.dataset.a = 'equipa-notas'; fab.setAttribute('aria-label', 'Team notes'); fab.hidden = true; document.body.append(fab);
function posFab() {
  fab.hidden = !equipa || !app.firstElementChild || !!app.querySelector('.espera'); if (fab.hidden) return;
  const h = innerHeight; let topo = h;
  for (const e of document.querySelectorAll('.bb, .base')) { const r = e.getBoundingClientRect(); if (r.height && r.bottom >= h - 2) topo = Math.min(topo, r.top); }
  fab.style.bottom = topo < h ? `${h - topo + 12}px` : '';
}
new MutationObserver(posFab).observe(app, { childList: true }); addEventListener('resize', posFab);
function abrir(fn) { AV.innerHTML = ''; if (pilha.length) pilha.at(-1).y = folha.querySelector('.fc')?.scrollTop; pilha.push({ fn }); folhaRender(true); if (!folha.open) folha.showModal(); if (AV.innerHTML) folha.append(AV); }
function voltarFolha() { pilha.pop(); if (!pilha.length) folha.close(); else { folhaRender(true); const c = folha.querySelector('.fc'); if (c) c.scrollTop = pilha.at(-1).y || 0; } }
function folhaRender(nova) {
  if (!pilha.length) return;
  const x = pilha.at(-1).fn(); if (!x) return voltarFolha();
  const y = nova ? 0 : folha.querySelector('.fc')?.scrollTop || 0, foco = !nova && document.activeElement?.dataset?.k;
  folha.style.setProperty('--f', x.cor || app.style.getPropertyValue('--f') || '');
  folha.innerHTML = `<div class="ft${pilha.length > 1 ? ' tr' : ''}">${pilha.length > 1 ? bIc('volta', 'Back', 'voltar-folha') : ''}<h2 id="folha-titulo">${esc(x.t)}</h2>${x.d || ''}${bIc('fechar', 'Close', 'fechar')}</div>${x.fil ? `<div class="fil">${x.fil}</div>` : ''}<div class="fc">${x.c}</div>${x.p ? `<div class="fp">${x.p}</div>` : ''}`;
  folha.querySelector('.fc').scrollTop = y; if (AV.innerHTML) folha.append(AV);
  if (foco) folha.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
const fechar = () => folha.close();
folha.addEventListener('close', () => { if (!folha.open) { pilha = []; document.body.append(AV); folha.innerHTML = ''; } });
folha.addEventListener('cancel', e => { if (pilha.length > 1) { e.preventDefault(); voltarFolha(); } });
folha.addEventListener('click', e => { if (e.target === folha) fechar(); });

// ---------- início ----------
const dataPt = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
const nErros = l => R.validar(ix, l).filter(m => m.t === 'erro').length, plErros = n => n === 1 ? '1 error' : `${n} errors`;
const emCurso = id => batalhas[id] && (batalhas[id].fase > 0 || batalhas[id].ronda > 1) ? batalhas[id] : null;
const PRIMEIROS = [['nova', 'mais', 'Build a list', 'Pick a faction and the app shows only what fits'], ['sugestoes', 'estrela', 'Start from a tournament list', 'Real lists with results and a game plan'], ['colar-lista', 'colar', 'Paste a list', 'From the official app, New Recruit or another app']];
const atalhos = l => `<div class="acs">${l.map(([a, i, t, d]) => `<button class="ac" data-a="${a}"><i class="qi">${ic(i)}</i><span><b>${t}</b><small>${d}</small></span>${ic('seta')}</button>`).join('')}</div>`;
function cartaoL(x) {
  const r = R.resumo(ix, x), e = nErros(x), A = R.aorDe(ix, x), us = [...new Set(R.entradas(x).map(y => [ix.u.get(y.e.u)?.n, R.custoUnidade(ix, y.e)]).sort((p, q) => q[1] - p[1]).map(y => y[0]))].filter(Boolean);
  return `<li class="lc" style="--f:${CORES[x.f]}">${emb(x.f)}<button class="ab1" data-a="abrir" data-id="${esc(x.id)}"><h2 class="tt">${esc(x.nome || 'Unnamed list')}</h2><p>${esc(ix.f.get(x.f).n)}${A ? `, ${esc(A.n)}` : ''}</p>${us.length ? `<p class="quem">${esc(us.slice(0, 3).join(', '))}${us.length > 3 ? ` +${us.length - 3}` : ''}</p>` : ''}
    <span class="pe"><span><b class="n">${r.total}</b> / ${x.limite} pts</span><small>${ic(e ? 'aviso' : 'certo')}${e ? plErros(e) : 'Legal list'}</small></span></button>${bIc('menu', 'List options', 'lista-menu', `data-id="${esc(x.id)}"`)}
    <div class="lcp"><button class="jogar" data-a="jogar" data-id="${esc(x.id)}">${ic('espadas')}${emCurso(x.id) ? `Continue battle · round ${emCurso(x.id).ronda}` : 'Play'}</button></div></li>`;
}
function inicio() {
  atual = jogo = null; document.title = 'Muster: Age of Sigmar lists'; app.style.setProperty('--f', '#6b5426');
  const l = [...listas].sort((a, b) => b.mod - a.mod);
  app.innerHTML = `<main class="col inicio"><header class="raiz-t">${logo()}<h1>Muster</h1>${l.length ? bIc('mais', 'New list', 'nova') : ''}${bIc('opcoes', 'Options', 'opcoes')}</header>
    ${novaVersao()}${pedirJuntar()}${l.length ? `${avisoTextos()}<ul class="listas">${l.map(cartaoL).join('')}</ul><button class="mais solta" data-a="nova">${ic('mais')}New list</button>`
    : `<div class="ola">${logo()}<h2 class="tt">Muster your army</h2><p>Build a legal 2000-point list, or start from one that did well at a tournament.</p></div>${atalhos(PRIMEIROS)}<div style="height:16px"></div>${avisoTextos()}`}
    <div class="rodape"><span>General's Handbook 2026-27. Points of ${esc(dataPt(ix.D.versao.pontos))}.</span>
    <span>Data <a href="${WAHA}" rel="noreferrer" target="_blank">powered by Wahapedia</a>. Personal project, not affiliated with Games Workshop.</span></div></main>
    ${navegar('listas')}`;
}

// ---------- editor ----------
const SLOTS = {
  form: { n: 'Battle formation', l: F => F.form }, mag: { n: 'Spell lore', l: F => F.mag, k: 'WIZARD' }, ora: { n: 'Prayer lore', l: F => F.ora, k: 'PRIEST' },
  man: { n: 'Manifestation lore', l: F => [...F.man, ...ix.D.universais], k: 'WIZARD|PRIEST' }, terr: { n: 'Faction terrain', l: F => F.terr },
};
const tem = (L, k) => R.entradas(L).some(x => { const s = ix.u.get(x.e.u)?.ks; return s && k.split('|').some(y => s.has(y)); });
function slot(L, F, c) {
  const s = SLOTS[c], l = s.l(F), v = L[c]; if (!l.length) return '';
  const p = l.find(x => x[0] === v)?.[1];
  return `<button class="linha${v || s.k && !tem(L, s.k) ? '' : ' por'}" data-a="slot" data-c="${c}" data-k="s${c}"><span><small>${s.n}</small><b>${esc(v || (s.k && !tem(L, s.k) ? `Needs a ${s.k.replace('|', ' or ').toLowerCase()}` : 'Choose'))}</b></span>${p ? `<span class="n">${p}</span>` : ''}${ic('seta')}</button>`;
}
function linhaU(e, reg, j, maus, chefe) {
  const u = ix.u.get(e.u), o = `${reg}:${j ?? 'h'}`, mau = maus.has(o) ? ' erro' : '';
  if (!u) return `<button class="linha erro" data-a="unidade" data-o="${o}"><span><b>Unit no longer in the data</b></span></button>`;
  const n = u.t * (e.r ? 2 : 1), l = j === undefined ? null : reg < 0 ? atual.aux : atual.regs[reg].us;
  return `<div class="un${chefe ? ' chefe' : ''}${mau}"${l ? ` data-ord="${reg}" data-i="${j}"` : ''}>${l?.length > 1 ? pega(u.n, reg, j) : ''}<button data-a="unidade" data-o="${o}" data-k="u${o}"><b class="nm">${esc(u.n)}${n > 1 ? ` <span class="mut">×${n}</span>` : ''}</b>${mini(u)}${e.m?.length ? `<span class="enh">${esc(e.m.map(m => m[1]).join(', '))}</span>` : ''}</button>${u.ref || e.r ? `<button class="rfc" data-a="reforcar" data-o="${o}" data-k="r${o}" aria-pressed="${!!e.r}" aria-label="${esc(u.n)}: ${e.r ? 'reinforced' : 'normal size'}. Tap to change">${e.r ? 'Reinforced' : 'Reinforce'}</button>` : ''}<span class="n pts">${R.custoUnidade(ix, e)}</span></div>`;
}
const pega = (n, k, i) => `<button class="pega" data-pega data-k="p${k}:${i}" aria-label="Move ${esc(n)}. Drag it, or use the up and down arrow keys">${ic('pega')}</button>`;
const sec = (t, x, c) => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
/** O que falta escolher no separador Army. */
const faltas = (L, F) => Object.keys(SLOTS).filter(c => !L[c] && SLOTS[c].l(F).length && (!SLOTS[c].k || tem(L, SLOTS[c].k))).length + (L.cartas.length < 2) + (F.fases && L.fases.length < 3 ? 1 : 0);
const TIPOS = { Hero: ['Heroes', '#d9a93f'], Infantry: ['Infantry', '#5e93c9'], Cavalry: ['Cavalry', '#5fae86'], Beast: ['Beasts', '#a98355'], Monster: ['Monsters', '#c65a4e'], 'War Machine': ['War Machines', '#8f83b8'] };
function sepAnalise(L, r) {
  const es = B.emJogo(ix, L); if (!es.length) return '<div class="vazio"><h2>Nothing to analyse yet</h2><p>Add units first. This tab then shows how the list is built, how it does in each battleplan and how it trades with an opponent.</p></div>';
  const mod = x => x.ror ? x.m : x.u.t * (x.e.r ? 2 : 1), n = es.reduce((s, x) => s + mod(x), 0), hp = es.reduce((s, x) => s + B.vidaMax(x), 0), ct = es.reduce((s, x) => s + P.medir(x.u, x.e.r, x.ror ? x.m : 0).ctl, 0), niv = k => es.reduce((s, x) => { const m = x.u.k.find(y => y.startsWith(k)); return s + (m ? +(m.match(/\((\d+)/)?.[1] || 1) : 0); }, 0);
  const pt = {}; let hm = 0; for (const { e } of R.entradas(L)) { const u = ix.u.get(e.u); const k = u && (u.ks.has('MONSTER') ? 'Monster' : papelDe(u)); if (u) pt[k] = (pt[k] || 0) + R.custoUnidade(ix, e); if (u?.ks.has('MONSTER') && u.ks.has('HERO')) hm += R.custoUnidade(ix, e); } const tt = Object.values(pt).reduce((a, b) => a + b, 0) || 1, ks = Object.keys(TIPOS).filter(k => pt[k]);
  return `${sec('At a glance', '', `<div class="kpi">${[[es.length, 'units'], [n, 'models'], [hp, 'total Health'], [ct, 'total Control'], [r.drops, 'drops'], [`${niv('WIZARD')} / ${niv('PRIEST')}`, 'wizard / priest']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('')}</div><div class="grupo comp" style="margin-top:10px"><div aria-hidden="true">${ks.map(k => `<i style="--c:${TIPOS[k][1]};flex:${pt[k]}"></i>`).join('')}</div><ul>${ks.map(k => `<li style="--c:${TIPOS[k][1]}">${TIPOS[k][0]} <b>${Math.round(pt[k] / tt * 100)}%</b></li>`).join('')}</ul>${hm ? `<p class="mut" style="margin:8px 0 0">Share of points. Heroes that are monsters count as Monsters (${Math.round(hm / tt * 100)}% of the list).</p>` : ''}</div>`)}
    ${L.plano ? G.planoGuardado(L, PJ.secCartas(ix, L, M.deLista(ix, L), G.uso(L.f), Object.fromEntries((L.plano.an.tactics || []).map(z => [z.c, z.x])))) : PJ.html(ix, L, M.deLista(ix, L), G.uso(L.f))}
    ${sec('Go deeper', '', atalhos([['planos', 'mapa', 'Battleplans', 'What the list reaches in round 1 on each map, and who goes where'], ['matchup', 'espadas', 'Match-up', 'Threats, targets and trades against one opponent’s list'], ['abrir-dano', 'dado', 'Damage', 'Average damage of each unit by Save and Ward']]))}
    ${equipa ? sec('Something wrong here?', '', `<div class="grupo">${E.botaoCorrecao(`analise:${L.f}`, `Analysis of “${L.nome || 'Unnamed list'}” (${ix.f.get(L.f).n})\n${R.texto(ix, L)}`, 'Suggest a correction to this analysis')}</div>`) : ''}
    ${sec('At the table', '', atalhos([['jogar', 'espadas', emCurso(L.id) ? 'Continue battle' : 'Battle mode', emCurso(L.id) ? `Round ${emCurso(L.id).ronda} of 5` : 'Your rules phase by phase, with damage and score']]))}`;
}
function editor() {
  const L = atual, F = R.base(ix, L), r = R.resumo(ix, L), ms = R.validar(ix, L), er = ms.filter(m => m.t === 'erro'), fa = faltas(L, F);
  document.title = `${L.nome || 'Unnamed list'} · Muster`; app.style.setProperty('--f', CORES[L.f]);
  const maus = new Set(er.filter(m => m.onde && (m.onde.e || m.onde.j !== undefined)).map(m => `${m.onde.reg}:${m.onde.heroi ? 'h' : m.onde.j}`));
  const foco = document.activeElement?.dataset?.k, rr = L.ror && ix.ror.get(L.ror);
  const c = { u: () => `${L.regs.length ? '' : '<p class="mut">Every regiment starts with a hero. Choose the first one and the app shows which units can follow it.</p>'}${sec('Regiments', L.regs.length ? `${L.regs.length} of 5` : '', `${L.regs.map((g, i) => { const o = R.ocupados(ix, g), mx = R.maxUnidades(L, i), ha = R.lugares(F.A, ix.u.get(g.h.u)).length;
      return `<div class="grupo" data-ord="regs" data-i="${i}"><div class="cab">${L.regs.length > 1 ? pega(`regiment ${i + 1}`, 'regs', i) : ''}<span>${L.geral === i ? `${ic('coroa')}General's regiment` : `Regiment ${i + 1}`}</span>${L.geral === i ? '' : `<button data-a="general" data-i="${i}">Make general</button>`}<span class="n">${r.regs[i]} pts</span></div>${linhaU(g.h, i, undefined, maus, true)}${g.us.map((e, j) => linhaU(e, i, j, maus)).join('')}
        ${ha ? `<button class="mais" data-a="juntar" data-i="${i}" data-k="j${i}"${o >= mx ? ' disabled' : ''}>${o >= mx ? `Regiment full (${mx} of ${mx})` : `${ic('mais')}Add unit<span class="mut">${o} of ${mx}</span>`}</button>` : ''}</div>`; }).join('')}
      ${L.regs.length < 5 ? `<button class="mais solta" data-a="novo-reg" data-k="nr">${ic('mais')}${L.regs.length ? 'New regiment' : 'Choose the first hero'}</button>` : ''}`)}
    ${F.A && !F.A.ror && !L.ror ? '' : sec('Regiment of Renown', '', rr ? `<div class="grupo"><button class="linha" data-a="ror" data-k="rr"><span><b>${esc(rr.n)}</b><small>${esc(compor(rr))}</small></span><span class="n">${rr.c}</span></button></div>` : `<button class="mais solta" style="margin:0" data-a="ror" data-k="rr">${ic('mais')}Add a Regiment of Renown</button>`)}
    ${sec('Auxiliary units', r.taxa ? `+${r.taxa} pts surcharge` : '', `${L.aux.length ? `<div class="grupo">${L.aux.map((e, j) => linhaU(e, -1, j, maus)).join('')}</div>` : ''}<button class="mais solta"${L.aux.length ? '' : ' style="margin:0"'} data-a="juntar" data-i="-1" data-k="j-1">${ic('mais')}Add auxiliary unit</button>`)}`,
  e: () => `${sec('Army', '', `<div class="grupo">${F.aor.length ? `<button class="linha" data-a="aor" data-k="ar"><span><small>Army of Renown</small><b>${esc(F.A?.n || 'None, standard army')}</b></span>${ic('seta')}</button>` : ''}<button class="linha" data-a="tracos" data-k="tr"><span><small>Battle traits</small><b>${esc((ns => ns.slice(0, 3).join(', ') + (ns.length > 3 ? ` +${ns.length - 3}` : ''))(F.h.map(i => ix.D.hab[i]?.[0]).filter(Boolean)))}</b></span>${ic('seta')}</button>${slot(L, F, 'form')}${F.fases ? `<button class="linha${L.fases.length > 2 ? '' : ' por'}" data-a="plano-mestre" data-k="gp"><span><small>Great Plan, ${L.fases.length} of 3</small><b>${esc(L.fases.join(', ') || 'Choose')}</b></span>${ic('seta')}</button>` : ''}${slot(L, F, 'terr')}</div>`)}
    ${sec('Battle tactics', `${L.cartas.length} of 2`, `<div class="grupo">${[0, 1].map(i => `<button class="linha${L.cartas[i] ? '' : ' por'}" data-a="cartas" data-k="ct${i}"><span><small>Battle tactic ${i + 1}</small><b>${L.cartas[i] ? esc(L.cartas[i]) : 'Choose'}</b></span>${ic('seta')}</button>`).join('')}</div>`)}
    ${sec('Lores', '', `<div class="grupo">${['mag', 'ora', 'man'].map(x => slot(L, F, x)).join('')}</div>`)}`, a: () => sepAnalise(L, r) };
  app.innerHTML = `<header class="faixa">${emb(L.f)}<div class="col"><div class="topo">${bIc('volta', 'Back to lists', 'inicio')}<input class="nome" id="nome" data-k="nome" value="${esc(L.nome)}" placeholder="List name" aria-label="List name" maxlength="80">${bIc('partilhar', 'Share list', 'partilhar')}${bIc('menu', 'List options', 'menu')}</div>
    <p class="sb">${esc(F.A?.n || ix.f.get(L.f).n)}</p><div class="pontos"><b class="n">${r.total}</b><span>of ${L.limite} pts<br>${r.resto < 0 ? `${-r.resto} over` : `${r.resto} left`}</span><button class="estado${er.length ? ' er' : ' ok'}" data-a="estado" data-k="es">${ic(er.length ? 'aviso' : 'certo')}${er.length ? plErros(er.length) : 'Legal'}</button><button class="jogar-e" data-a="jogar">${ic('espadas')}${emCurso(L.id) ? 'Continue' : 'Play'}</button></div><div class="barra${r.resto < 0 ? ' mais2' : ''}"><i style="width:${Math.min(100, r.total / L.limite * 100)}%"></i></div></div></header>
  <div class="tabs"><div class="col"><div class="duplo claro" role="tablist">${[['u', 'Units', 0], ['e', 'Army', fa], ['a', 'Analysis', 0]].map(([k, n, q]) => `<button role="tab" data-a="aba-e" data-v="${k}" data-k="tb${k}" aria-selected="${abaE === k}">${n}${q ? `<span class="ct" aria-label="${q} still to choose">${q}</span>` : ''}</button>`).join('')}</div></div></div>
  <main class="col editor" style="padding-top:10px">${c[abaE]()}</main>`;
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
const compor = r => r.comp.map(c => (c[1] > 1 ? c[1] + '× ' : '') + c[0] + (c[3] > 1 ? ` ×${c[3]}` : '')).join(', ');

// ---------- folhas do editor ----------
const regrasDe = (ids, liga) => ids?.length ? ids.map(i => habilidade(ix, i, { liga })).join('') : '';
const siteF = () => `${WAHA}factions/${ix.f.get(atual.f).slug}/`;
const opcao = (sim, a, d, n, sub, pts, ids, liga = siteF()) => `<div class="op${sim ? ' sim' : ''}"><button class="linha" data-a="${a}" ${d} aria-pressed="${sim}"><i class="radio"></i><span><b>${esc(n)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${pts ? `<span class="n">${pts} pts</span>` : ''}</button>${regrasDe(ids, liga)}</div>`;

function fSlot(c) {
  return () => { const s = SLOTS[c], L = atual, F = R.base(ix, L), v = L[c];
    const falta = s.k && !tem(L, s.k) ? `<div class="nota">You do not have any ${s.k.replace('|', ' or ')} in the list to use this.</div>` : '';
    return { t: s.n, c: avisoTextos() + falta + s.l(F).map(x => opcao(v === x[0], 'definir', `data-c="${c}" data-v="${esc(x[0])}"`, x[0], c === 'terr' && x[2] ? 'Moves to Legends on 1 June 2027' : '', x[1], c === 'terr' ? x[3] : x[2])).join('') + (v ? `<button class="b p" data-a="definir" data-c="${c}" data-v="">Remove from list</button>` : '') }; };
}
const fAor = () => { const L = atual, F = ix.f.get(L.f), v = L.aor; return { t: 'Army of Renown', c: avisoTextos() + '<p class="mut">Choose an Army of Renown for this list.</p>'
  + `<div class="op${v ? '' : ' sim'}"><button class="linha" data-a="por-aor" data-v="" aria-pressed="${!v}"><i class="radio"></i><span><b>None</b><small>Standard ${esc(F.n)} army</small></span></button></div>`
  + F.aor.map(a => opcao(v === a.id, 'por-aor', `data-v="${esc(a.id)}"`, a.n, resumoAor(a), 0, v === a.id ? a.h : [])).join('') }; };
const resumoAor = a => { const n = i => ix.u.get(i).n; return [a.geral ? `General: ${a.geral[0]}.` : '', a.req ? `Required: ${a.req.map(x => x[0]).join(' and ')}.` : '',
  a.u.length <= 8 ? `Units: ${a.u.map(n).join(', ')}.` : `${a.u.length} units available.`, a.ror ? '' : 'No Regiments of Renown.', a.semTerr ? 'No faction terrain.' : ''].filter(Boolean).join(' '); };
const fTracos = () => ({ t: 'Battle traits', c: avisoTextos() + (atual.aor ? '' : introF()) + `<div>${regrasDe(R.base(ix, atual).h, siteF())}</div>` });
const introF = () => { const t = T.intro(atual.f); return t ? `<div class="hab"><div class="co">${formatar(t)}</div></div>` : ''; };
const usL = () => M.deLista(ix, atual);
const fFases = () => { const us = usL(), r = us.length ? C.fases(ix, us, !!atual.terr) : [], tres = r.slice(0, 3).map(x => x.f), igual = tres.length && tres.every(x => atual.fases.includes(x));
  return { t: 'Great Plan', d: `<span class="n">${atual.fases.length} of 3</span>`, c: avisoTextos() + (r.length ? `<div class="grupo cruz"><b>For this list</b><p>${esc(tres.slice(0, 2).join(', '))} and ${esc(tres[2])}.</p>${igual ? '<p class="bom">You already have them selected.</p>' : '<button class="usar" data-a="fases-sugeridas">Use these three</button>'}</div>` : '')
    + ix.f.get(atual.f).fases.map(n => { const s = atual.fases.includes(n), t = (T.intro(atual.f) || '').match(new RegExp(`\\*\\*${n}:?\\*\\*:?([^\\n]*)`)), x = r.find(y => y.f === n); return `<div class="op${s ? ' sim' : ''}"><button class="linha" data-a="fase-plano" data-v="${esc(n)}" data-k="f${esc(n)}" aria-pressed="${s}"><i class="radio"></i><span><b>${esc(n)}</b>${t ? `<small>${esc(t[1].replace(/\*\*/g, '').trim())}</small>` : ''}${x ? `<small class="rz">${esc(x.t)}</small>` : ''}</span></button></div>`; }).join('') }; };
const fCartas = () => { const us = usL(), r = us.length ? C.avaliar(ix, us, G.uso(atual.f)) : null, par = r?.slice(0, 2).map(x => x.c), igual = par?.every(c => atual.cartas.includes(c)), ENC = [['Poor fit', 'mau'], ['Fits', ''], ['Good fit', 'bom']];
  if (!G.tem()) G.carregar().then(() => folhaRender()).catch(() => {});
  return { t: 'Battle tactics', d: `<span class="n">${atual.cartas.length} of 2</span>`, c: avisoTextos() + (par ? `<div class="grupo cruz"><b>For this list: ${esc(par.join(' and '))}</b>${r.slice(0, 2).map(x => `<p>${esc(x.c)}: ${x.v === 0 ? `not a great fit, but among your best options. Watch out: ${esc(x.contra[0] || 'the list lacks what it needs')}.` : x.favor.length ? `${esc(x.favor.slice(0, 2).join('; '))}.` : 'one of the most played, with no major weakness for your list.'}</p>`).join('')}${R.resumo(ix, atual).total < atual.limite * .9 ? '<p class="mut">The list is not complete yet, so the suggestion may change.</p>' : ''}${''}${igual ? '<p class="bom">You already have them selected.</p>' : '<button class="usar" data-a="cartas-sugeridas">Use these two</button>'}<p class="mut">Combines your list with what is played at tournaments. It shows what fits and does not promise wins: at Worlds, players with the suggested pair won as often as everyone else.</p></div>` : '<p class="mut">Add units to the list and the app will show which cards fit best.</p>')
    + (r || ix.D.cartas.map(([c]) => ({ c }))).map(x => { const n = x.c, p = ix.D.cartas.find(c => c[0] === n)[1], s = atual.cartas.includes(n); return `<div class="op${s ? ' sim' : ''}"><button class="linha" data-a="carta" data-v="${esc(n)}" data-k="c${esc(n)}" aria-pressed="${s}"${!s && atual.cartas.length > 1 ? ' aria-disabled="true"' : ''}><i class="radio"></i><span><b>${esc(n)}</b>${r ? `<small class="rz"><b class="${ENC[x.v][1]}">${ENC[x.v][0]}</b>${x.favor.length ? `For: ${esc(x.favor.join('; '))}. ` : ''}${x.contra.length ? `Against: ${esc(x.contra.join('; '))}. ` : ''}${x.uso < .01 ? 'Almost nobody takes it at tournaments.' : `Appears in ${Math.round(x.uso * 100)}% of tournament lists.`}</small>` : ''}${p.map(([a, b], i) => `<small><b>${a}: ${esc(b)}</b>${esc(T.carta(n, i) || '')}</small>`).join('')}</span></button></div>`; }).join('') }; };
const fRor = () => { const v = atual.ror, l = ix.D.ror.filter(x => x.f.includes(atual.f) || x.id === v);
  return { t: 'Regiment of Renown', c: avisoTextos() + (v ? '<button class="b p" data-a="definir" data-c="ror" data-v="">Remove from list</button>' : '') + l.map(x => opcao(v === x.id, 'definir', `data-c="ror" data-v="${x.id}"`, x.n, compor(x) + (x.leg ? '. Legends in June 2027' : ''), x.c, v === x.id ? x.h : [], `${WAHA}factions/${x.lk}`).replace(/<\/div>$/, v === x.id || !x.h.length ? '$&' : () => `<details><summary><span>Abilities <small class="mut">${x.h.length}</small></span>${ic('seta')}</summary><div>${regrasDe(x.h, `${WAHA}factions/${x.lk}`)}</div></details></div>`)).join('') }; };
const fEstado = () => { const L = atual, r = R.resumo(ix, L), ms = R.validar(ix, L), er = ms.filter(m => m.t === 'erro'), av = ms.filter(m => m.t !== 'erro');
  const l = [['Regiments', r.regs.reduce((a, b) => a + b, 0)], ['Auxiliary units', r.aux], ['Auxiliary surcharge', r.taxa], ['Regiment of Renown', r.ror], ['Enhancements', r.melhorias], ['Formation, lores and terrain', r.extra]].filter(x => x[1]);
  const ul = (x, c, t) => x.length ? `<div class="nota ${c}"><b>${t}</b><ul>${x.map(m => `<li>${esc(m.msg)}</li>`).join('')}</ul></div>` : '';
  return { t: er.length ? 'The list has errors' : 'Legal list', c: ul(er, 'm', 'To fix') + ul(av, '', 'To check') + (ms.length ? '' : '<p class="bom"><b>Everything is selected and the list follows the army composition rules.</b></p>')
    + `<div class="grupo"><table class="mini"><tbody>${[...l, ['Total', `${r.total} of ${L.limite}`], ['Drops', r.drops]].map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</tbody></table></div>${r.pcExtra ? '<p class="mut">50 or more points unspent.</p>' : ''}` }; };

// escolher unidade
let busca = { q: '', papel: '' };
function fEscolher(reg) {
  busca = { q: '', papel: '' };
  return () => { const h = reg >= 0 ? ix.u.get(atual.regs[reg]?.h.u) : reg === 'troca' ? ix.u.get(atual.regs[trocaR]?.h.u) : null; if ((reg >= 0 || reg === 'troca') && !h) return null;
    const tipos = [...new Set(cands(reg).map(papelDe))].sort();
    return { t: reg === 'heroi' ? 'Choose hero' : reg === 'troca' ? `Replace ${h.n}` : reg < 0 ? 'Add auxiliary unit' : `Add to ${h.n}`, d: `<span class="n mut">${R.resumo(ix, atual).resto} pts left</span>`,
      fil: `<input class="proc" id="q" type="search" value="${esc(busca.q)}" placeholder="Search name or keyword" aria-label="Search" autocomplete="off" data-1p-ignore data-lpignore="true">${tipos.length > 1 ? `<div class="tiras">${['', ...tipos].map(t => `<button class="tira" data-a="papel" data-p="${t}" aria-pressed="${t === busca.papel}">${t || 'All'}</button>`).join('')}</div>` : ''}`,
      c: `<div class="grupo" id="escolha" data-reg="${reg}">${candidatos(reg)}</div>` }; };
}
/** Quem pode entrar. 'troca' = outro herói para chefiar o regimento trocaR, que fica com as unidades. */
let trocaR = 0;
const cands = reg => reg === 'troca' ? R.candidatos(ix, atual, 'heroi').filter(u => u.id !== atual.regs[trocaR]?.h.u) : R.candidatos(ix, atual, reg);
const impede = (reg, id) => { const p = R.impedimento(ix, atual, reg === 'heroi' || reg === 'troca' ? -1 : +reg, id); return (reg === 'heroi' || reg === 'troca') && p === 'Has required companions' ? null : p; };
function candidatos(reg) {
  const resto = R.resumo(ix, atual).resto, nm = s => s.toLowerCase().replace(/’/g, "'"), t = nm(busca.q).trim();
  const l = cands(reg).filter(u => (!busca.papel || papelDe(u) === busca.papel) && (!t || nm(u.n).includes(t) || u.k.some(k => k.toLowerCase().includes(t))))
    .map(u => ({ u, p: impede(reg, u.id) }))
    .sort((a, b) => !!a.p - !!b.p || (a.u.c > resto) - (b.u.c > resto) || a.u.n.localeCompare(b.u.n));
  return l.map(({ u, p }) => { const n = reg >= 0 ? atual.regs[reg].us.filter(e => e.u === u.id).length : reg < 0 ? atual.aux.filter(e => e.u === u.id).length : 0, pq = p || (u.c > resto ? `Over the limit by ${u.c - resto} pts` : '');
    return `<div class="un${p ? ' fora' : ''}"><button data-a="espreitar" data-u="${u.id}" data-k="v${u.id}"><b class="nm">${esc(u.n)}${u.t > 1 ? ` <span class="mut">×${u.t}</span>` : ''}${n ? ` <span class="qt">${n} in</span>` : ''}</b>${mini(u)}${pq || u.leg ? `<span class="pq">${esc(pq || 'Legends in June 2027')}</span>` : ''}</button><span class="n pts">${u.c}</span><button class="add" data-a="escolher" data-u="${u.id}" data-k="e${u.id}" aria-label="Add ${esc(u.n)}"${p ? ' disabled' : ''}>${ic('mais')}</button></div>`; }).join('') || '<p class="linha mut">No units match that search.</p>';
}
const fEspreitar = (id, reg) => () => { const u = ix.u.get(id), nao = impede(reg, id), p = nao; return { t: u.n, c: warscroll(ix, u), p: `<button class="b f" data-a="escolher" data-u="${id}" data-r="${reg}"${nao ? ' disabled' : ''}>${nao ? esc(p) : `${ic('mais')}Add for ${u.c} pts`}</button>` }; };

// unidade na lista
const achar = o => { const [r, j] = o.split(':'), g = r === '-1' ? null : atual.regs[+r]; return { r: +r, j: j === 'h' ? 'h' : +j, e: g ? (j === 'h' ? g.h : g.us[+j]) : r === '-1' ? atual.aux[+j] : null }; };
let onde = null;
const NT = { 'traço': 'Heroic trait', artefacto: 'Artefact of power' };
const extras = e => (e.m || []).flatMap(m => R.tabela(ix, atual, m[0])?.i.find(y => y[0] === m[1])?.[2] || []);
function fUnidade(o) {
  return () => { const x = achar(o), e = x.e; if (!e) return null; onde = o;
    const u = ix.u.get(e.u); if (!u) return { t: 'Unit no longer in the data', c: '<p>This unit is no longer in the latest data.</p><button class="b p" data-a="remover">Remove</button>' };
    const tipos = [...new Set(R.base(ix, atual).tab.filter(t => R.podeReceber(u, t)).map(t => t.t))], dup = !R.unico(u) && x.j !== 'h' && !R.impedimento(ix, atual, x.r, u.id);
    const op = (u.ref || e.r ? `<label class="troca"><span><b>Reinforce</b><small>${u.t * 2} models, ${u.c * 2} pts</small></span><input type="checkbox" data-reforco data-k="ref"${e.r ? ' checked' : ''}></label>` : '')
      + tipos.map(t => { const m = (e.m || []).find(y => y[0].startsWith(t + '|')); return `<button class="linha${m ? '' : ' por'}" data-a="melhoria" data-t="${esc(t)}" data-k="m${esc(t)}"><span><small>${esc(NT[t] || t)}</small><b>${esc(m ? m[1] : 'Choose')}</b></span>${ic('seta')}</button>`; }).join('');
    return { t: u.n, d: `<span class="n">${R.custoUnidade(ix, e)} pts</span>`, p: x.j === 'h' ? `<button class="b q p" data-a="remover">Remove regiment</button><button class="b" data-a="trocar-heroi">Change hero</button>` : `<button class="b q p" data-a="remover">Remove</button><button class="b f" data-a="fechar">Done</button>`, c: (op ? `<div class="grupo">${op}</div>` : R.unico(u) ? '<p class="mut">UNIQUE units cannot be given enhancements.</p>' : '') + warscroll(ix, u, extras(e), false)
      + `<div class="acoes">${dup ? '<button class="b" data-a="duplicar">Add another</button>' : ''}<button class="b" data-a="dano-de" data-u="${u.id}" data-r="${e.r || ''}" data-c="${o}">Calculate damage</button><a class="b" target="_blank" rel="noreferrer" href="${ligaUnidade(ix, u)}">View on Wahapedia</a></div>` }; };
}
function fMelhoria(o, t) {
  return () => { const e = achar(o).e, u = e && ix.u.get(e.u); if (!u) return null;
    const m = (e.m || []).find(y => y[0].startsWith(t + '|')), tabs = R.base(ix, atual).tab.filter(y => y.t === t && R.podeReceber(u, y)), varias = tabs.some(y => y.varias || y.max);
    const outra = varias ? null : R.entradas(atual).find(y => y.e !== e && (y.e.m || []).some(z => z[0].startsWith(t + '|')));
    return { t: NT[t] || t, c: avisoTextos() + (outra ? `<div class="nota">${esc(ix.u.get(outra.e.u)?.n)} already has one of these. Choosing here moves it.</div>` : '') + (m ? '<button class="b p" data-a="por-melhoria" data-v="">Remove this enhancement</button>' : '')
      + tabs.map(y => `<h3 class="sub">${esc(y.n)}${y.aq ? ' (Scourge of Aqshy)' : ''}</h3>${y.i.map(i => opcao(m && m[0] === R.chaveTab(y) && m[1] === i[0], 'por-melhoria', `data-t="${esc(t)}" data-v="${esc(JSON.stringify([R.chaveTab(y), i[0]]))}"`, i[0], '', i[1], i[2])).join('')}`).join('') }; };
}
const fVer = id => () => { const u = ix.u.get(id); return u ? { t: u.n, c: warscroll(ix, u, jogo ? B.grupos(ix, atual).find(g => g.u === id)?.extra : []) + `<div class="acoes"><button class="b" data-a="dano-de" data-u="${u.id}">Calculate damage</button></div>${equipa ? E.botaoErro(`u:${u.id}`, `Warscroll: ${u.n} (${ix.f.get(u.f).n})`) : ''}` } : null; };
const fMani = n => () => { const m = Object.values(ix.D.mani).find(x => x.n === n); return { t: n, c: caracteristicas(m.s, 'Banishment') + armas(m.w) + avisoTextos() + `<div>${regrasDe(m.h, WAHA + m.lk)}</div><p class="mut">${esc(m.k.join(', '))}</p>` }; };

// partilha e opções
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const linkDe = ({ plano, ...L }) => `${location.origin}${location.pathname}#l=${b64(JSON.stringify(L))}`; // o plano fica de fora: o link ficava enorme
let partilhada = null, filtroJ = null;
const fPartilhar = (l = atual) => ({ t: 'Share list', c: `<div class="acoes"><button class="b f" data-a="copiar-texto">Copy text</button><button class="b" data-a="copiar-link">Copy link</button></div><p class="mut">The link carries a copy of the list to another device. Later changes do not sync.</p><pre>${esc(R.texto(ix, l))}</pre>` });
const fMenu = () => ({ t: 'List options', c: `<div><h3 class="sub" style="margin:0 2px 8px">Points limit</h3><div class="acoes">${[2000, 1000].map(p => `<button class="tira" style="background:${atual.limite === p ? '' : 'var(--card)'}" data-a="limite" data-p="${p}" aria-pressed="${atual.limite === p}">${p}</button>`).join('')}</div></div><button class="b" data-a="duplicar-lista">Duplicate list</button><button class="b p" data-a="apagar-lista">Delete list</button>` });
const fOpcoes = () => ({ t: 'Options', c: `<div class="grupo"><div class="linha"><span><b>Rules text</b><small>${equipa && T.tem() ? 'Comes from the team and updates by itself' : T.tem() ? 'Saved on this device' : 'Not on this device yet'}</small></span></div>${equipa ? '<button class="mais" data-a="equipa-ja">Check for new rules</button>' : '<button class="mais" data-a="equipa">Enter team code</button>'}<button class="mais" data-a="carregar-regras">Load from a file</button></div>
  ${equipa ? `<div class="grupo"><button class="linha" data-a="equipa-notas"><span><b>Team notes</b><small>${admPend ? `${admPend} waiting for your review` : 'What you sent, and the team admin'}</small></span>${ic('seta')}</button></div>` : ''}
  <div class="grupo"><button class="linha" data-a="backup"><span><b>Save backup</b><small>A file with your lists, games and opponents</small></span>${ic('seta')}</button><button class="linha" data-a="importar"><span><b>Open a backup</b><small>Adds the file contents to what you have</small></span>${ic('seta')}</button></div>${S.CHAVE_PUBLICA ? fSync() : '<p class="mut">Lists and games stay on this device only. To move a list to another, open it and use Share.</p>'}` });
let limiteNovo = 2000;
const fNova = () => ({ t: 'New list', fil: `<div class="tiras">${[2000, 1000].map(p => `<button class="tira" data-a="limite-novo" data-p="${p}" aria-pressed="${p === limiteNovo}">${p} pts</button>`).join('')}</div>`,
  c: ALIANCAS.map(a => `<h3 class="sub">${a}</h3><div class="fxs">${ix.D.fac.filter(f => f.a === a).sort((x, y) => x.n.localeCompare(y.n)).map(f => `<button class="fx" style="--f:${CORES[f.id]}" data-a="criar" data-f="${f.id}">${emb(f.id)}<b>${esc(f.n)}</b></button>`).join('')}</div>`).join('') + `<h3 class="sub">Or start from something</h3>${atalhos(PRIMEIROS.slice(1))}` });
async function copiar(t, msg) { try { await navigator.clipboard.writeText(t); aviso(msg); } catch { prompt('Copy from here:', t); } }
const ficheiro = fn => { const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' }); i.onchange = () => i.files[0] && fn(i.files[0]); i.click(); };

// ---------- batalha ----------
function batalha(topo) {
  app.style.setProperty('--f', CORES[atual.f]); document.title = `Battle: ${atual.nome || 'List'} · Muster`;
  acordado(); const y = scrollY, foco = document.activeElement?.closest?.('button'), sel = foco && app.contains(foco) ? Object.entries(foco.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('') : '';
  const gy = app.querySelector('.gav .gc')?.scrollTop || 0;
  { const a = jogo.gav === 'adv' ? advJ() : null; app.innerHTML = B.ecra(ix, atual, jogo, '', a, equipa && a?.f ? E.secDicas(atual.f, a.f, ix.f.get(atual.f).n, ix.f.get(a.f).n, false) : ''); }
  const gc = app.querySelector('.gav .gc'); if (gc) gc.scrollTop = gy;
  scrollTo(0, topo ? 0 : y); { const t = app.querySelector('.seg'), k = t?.querySelector('[aria-current]'); if (k) t.scrollLeft = k.offsetLeft - (t.clientWidth - k.offsetWidth) / 2; }
  if (sel) try { app.querySelector(sel)?.focus({ preventScroll: true }); } catch { /* sem foco */ }
}
/** O ecrã não se apaga a meio do jogo. */
let luz = null;
async function acordado() { if (luz || !jogo || document.hidden) return; try { luz = await navigator.wakeLock?.request('screen'); if (!jogo) return apagar(); luz?.addEventListener('release', () => { luz = null; }); } catch { luz = null; } }
function apagar() { luz?.release?.(); luz = null; }
function jogada(fn, topo) { if (topo && !esperando) AV.innerHTML = ''; fn(jogo); escrever(CHAVE_B, batalhas); batalha(topo); }
const advJ = () => advDe(lerJ('muster.mu', {})[atual.id] || null);
function marca(fn) { jogada(fn); folhaRender(); }
let procuraQ = '';
const fProcurar = () => ({ t: 'Search rules', fil: `<input class="proc" id="qr" type="search" value="${esc(procuraQ)}" placeholder="Name, keyword or word in the rule" aria-label="Search rules" autocomplete="off" data-1p-ignore data-lpignore="true">`, c: `<div id="achadas">${B.procurar(ix, atual, jogo, procuraQ)}</div>` });
const fPlano = () => ({ t: 'Battleplan', c: avisoTextos() + ix.D.planos.map(([n, h], i) => opcao(jogo.plano === n, 'por-plano', `data-v="${esc(n)}"`, n, `Table ${i < 6 ? 1 : 2}, result ${i % 6 + 1}`, 0, jogo.plano === n ? h : [], WAHA + 'the-rules/general-s-handbook-2026-27/')).join('') });

// ---------- calculadora de dano ----------
function calculadora() {
  const C = dano, foco = document.activeElement?.dataset?.k, y = scrollY, tx = [...app.querySelectorAll('.acoes')].map(x => x.scrollLeft);
  document.title = 'Damage calculator · Muster'; app.style.setProperty('--f', X.cor(ix, C));
  if (!C.lista && listas.length) C.lista = [...listas].sort((a, b) => b.mod - a.mod)[0].id;
  if (!C.a.u) escD = { l: 'a', q: '', f: C.lista ? 'l:' + C.lista : '' };
  app.innerHTML = X.ecra(ix, C, listas, document.body.className === 'raiz') + (document.body.className === 'raiz' ? navegar('dano') : ''); scrollTo(0, y);
  app.querySelectorAll('.acoes').forEach((x, i) => { x.scrollLeft = tx[i] || 0; });
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
/** De que lista vem uma unidade: as regras em vigor e as melhorias que tem. */
function deOnde(L, u, c) { if (!L) return {}; const l = B.emJogo(ix, L), x = l.find(y => y.c === c && y.u.id === u) || l.find(y => y.u.id === u); return x ? { cx: B.contexto(ix, L), m: x.ms } : {}; }
function contaD(fn) { fn(dano); escrever(CHAVE_D, dano); if (noDano) calculadora(); }
let escD = { l: 'a', q: '', f: '' };
const fEscolherD = () => ({ t: escD.l === 'm' ? 'Add unit' : escD.l === 'a' ? 'Attacker' : 'Target', fil: `<input class="proc" id="qd" type="search" value="${esc(escD.q)}" placeholder="Search unit" aria-label="Search unit" autocomplete="off" data-1p-ignore data-lpignore="true"><div class="tiras">${X.filtros(ix, listas, escD.f)}</div>`, c: `<div class="grupo" id="escolhaD">${X.escolhas(ix, listas, escD.q, escD.f)}</div>` });

// ---------- match-up ----------
// advs: adversários guardados. Em cada um, "de" diz contra que listas minhas foi usado pela última vez.
const guardarA = () => escrever(CHAVE_A, advs);
const advDe = (v = mu.adv) => { if (!v) return null; if (v.startsWith('l:')) { const l = porId(v.slice(2)); return l ? { id: v, minha: 1, pts: R.resumo(ix, l).total, nome: l.nome, f: l.f, ids: M.contexto(ix, l)?.ids, us: M.deLista(ix, l) } : null; } return advs.find(a => a.id === v) || null; };
let muR = null;
function matchup() {
  const y = scrollY, gx = app.querySelector('.grelha')?.scrollLeft || 0, foco = document.activeElement?.dataset?.k, a = advDe(), m = M.deLista(ix, atual);
  document.title = `Match-up: ${atual.nome || 'List'} · Muster`; app.style.setProperty('--f', CORES[atual.f]);
  muR = a && m.length && a.us.length ? M.analisar(ix, m, a.us, M.contexto(ix, atual), M.contextoAdv(ix, a)) : null;
  app.innerHTML = M.ecra(ix, atual, a, muR, mu.vista); if (equipa && a?.f) app.querySelector('main')?.insertAdjacentHTML('beforeend', E.secDicas(atual.f, a.f, ix.f.get(atual.f).n, ix.f.get(a.f).n)); scrollTo(0, y); const g = app.querySelector('.grelha'); if (g) g.scrollLeft = gx;
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
function porAdv(id) { mu.adv = id; const o = lerJ('muster.mu', {}); escrever('muster.mu', { ...o, [atual.id]: id }); matchup(); }
// ---------- listas sugeridas ----------
/** Uma lista sugerida pelo torneio e lugar, que não mudam quando as sugestões se refazem. */
const alvoSug = (f, x) => `sug:${f}:${x.real?.ev || x.an.title}:${x.real?.pos ?? ''}`.slice(0, 110);
function sugestoes(topo) {
  const y = topo ? 0 : scrollY, f = sg.f && ix.f.has(sg.f) ? sg.f : null, d = f && sg.i != null && G.tem(); document.title = `${f ? ix.f.get(f).n : 'Suggested lists'} · Muster`; app.style.setProperty('--f', f ? CORES[f] : '#6b5426');
  app.innerHTML = d ? G.detalhe(ix, f, sg.i, sg.aba) : f && G.tem() ? G.facao(ix, f, Q.tem() ? Q.daFacao(ix, f) : '') : G.inicio(ix, Q.modos('sugestoes')); if (!f) app.insertAdjacentHTML('beforeend', navegar('sugestoes'));
  if (equipa && d) { const x = G.lista(f, sg.i); if (x) app.querySelector('main')?.insertAdjacentHTML('beforeend', E.secSugerida(alvoSug(f, x), `Suggested: ${x.an.title} (${ix.f.get(f).n})`, { plano: 'game plan', contra: 'match-ups' }[sg.aba] || '')); }
  else if (equipa && f && G.tem()) app.querySelector('main')?.insertAdjacentHTML('beforeend', E.secListas(f, l => { const c = sanear(l); return c ? R.resumo(ix, c).total : '?'; }));
  scrollTo(0, y);
  if (f && !d && !Q.tem()) Q.carregar().then(() => { if (sg?.f === f && sg.i === null) sugestoes(); }).catch(() => {});
  if (!G.tem()) G.carregar().then(() => sg && sugestoes(true)).catch(() => { if (sg) app.querySelector('main').innerHTML = '<p>Could not open the suggested lists. Check your connection and try again.</p><button class="b f" data-a="sg-tentar">Try again</button>'; });
}
// ---------- listas por jogador ----------
function verJogadores(topo) {
  const y = topo ? 0 : scrollY, x = Q.tem() && jo.k !== null ? jo.i !== null ? Q.verLista(ix, jo.k, jo.i) : Q.jogador(ix, jo.k) : null, t = app.querySelector('.tiras')?.scrollLeft || 0;
  document.title = `${x ? Q.nome(jo.k) : 'Players'} · Muster`; app.style.setProperty('--f', x ? CORES[x.f] : '#6b5426');
  app.innerHTML = x ? x.h : Q.inicio(ix, jo) + navegar('sugestoes'); scrollTo(0, y); const n = app.querySelector('.tiras'); if (n && !x) { n.scrollLeft = t; if (topo) { const s = n.querySelector('[aria-pressed=true]'); n.scrollLeft = s.offsetLeft - n.offsetLeft - 16; } }
  if (!Q.tem()) Q.carregar().then(() => jo && verJogadores(true)).catch(() => { if (jo) app.querySelector('main').innerHTML = '<p>Could not open the players. Check your connection and try again.</p><button class="b f" data-a="jo-tentar">Try again</button>'; });
}
// ---------- regras ----------
function verRegras(topo) {
  const y = topo ? 0 : scrollY, k = rg.k, f = ix.f.has(k); document.title = `${f ? ix.f.get(k).n : K.PAGINAS[k] || 'Rules'} · Muster`; app.style.setProperty('--f', f ? CORES[k] : '#6b5426');
  app.innerHTML = f ? K.facao(ix, k, rg.tab, rg.papel) : K.PAGINAS[k] ? K.pagina(ix, k) : K.inicio(ix, rg.q) + navegar('regras'); scrollTo(0, y);
}
const fColar = () => ({ t: 'Paste a list', c: `<p class="mut">Paste the text from the official app, New Recruit, Listbot or another app.</p><textarea id="colar-l" class="proc" rows="10" aria-label="List text"></textarea><button class="b f" data-a="colar-abrir">Open list</button>` });

// ---------- histórico ----------
const guardarH = () => escrever(CHAVE_H, historico), partida = id => historico.find(p => p.id === id);
function verHistorico(topo) {
  const y = topo ? 0 : scrollY, p = hi.id && partida(hi.id); document.title = 'Games · Muster'; app.style.setProperty('--f', p ? CORES[p.eu.f] : '#3a3d47');
  app.innerHTML = p ? H.detalhe(ix, p) : H.inicio(ix, historico) + navegar('partidas'); scrollTo(0, y);
}
const fFim = () => fim ? H.formulario(ix, fim, listas) : null;

// ---------- battleplans ----------
function planos(topo) {
  const y = topo ? 0 : scrollY, foco = document.activeElement?.dataset?.k, us = M.deLista(ix, atual), adv = advDe(lerJ('muster.mu', {})[atual.id] || null), a = adv?.us.length ? adv : null, ref = a ? pl.ref : '';
  const av = us.length ? P.avaliar(ix, us, ref ? a.us : null) : null;
  document.title = `${pl.k === null ? 'Battleplans' : ix.D.planos[pl.k][0]} · Muster`; app.style.setProperty('--f', CORES[atual.f]);
  app.innerHTML = pl.k === null ? P.lista(ix, atual, av, ref, a, us) : P.detalhe(ix, atual, us, pl.k, pl.lado); scrollTo(0, y);
  if (foco) app.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
let colado = '', falhasA = [];
const fAdv = () => { const os = listas.filter(l => l !== atual), li = (v, n, s, p) => `<button class="linha" data-a="mu-por" data-v="${esc(v)}"><span><b>${esc(n)}</b><small>${esc(s)}</small></span><span class="n">${p}</span></button>`;
  return { t: 'Opponent', c: `<h3 class="sub">Paste a list</h3><textarea id="colar" class="proc" rows="6" placeholder="Paste the list text here, or a Muster link" aria-label="Opponent's list text">${esc(colado)}</textarea><div class="acoes"><button class="b f" data-a="mu-ler">Read list</button><button class="b" data-a="mu-vazia">Choose by hand</button></div>`
    + (advs.length ? `<h3 class="sub">Saved opponents</h3><div class="grupo">${[...advs].reverse().map(a => li(a.id, a.nome || 'Unnamed', a.f ? ix.f.get(a.f).n : 'Faction not identified', M.total(ix, a.us))).join('')}</div>` : '')
    + (os.length ? `<h3 class="sub">Your other lists</h3><div class="grupo">${os.map(l => li('l:' + l.id, l.nome || 'Unnamed list', ix.f.get(l.f).n, M.total(ix, M.deLista(ix, l)))).join('')}</div>` : '') }; };
const fAdvEd = () => { const a = advs.find(x => x.id === mu?.adv); return a ? { t: 'Opponent’s list', d: `<span class="n">${M.total(ix, a.us)}</span>`, c: M.folhaAdv(ix, a, falhasA) } : null; };
function novoAdv(x, falhas) { const a = { id: 'a' + R.novaLista('StD').id, nome: x.nome || (x.f ? ix.f.get(x.f).n : 'Opponent'), f: x.f || null, ...(x.ids ? { ids: x.ids } : {}), us: x.us }; advs.push(a); guardarA(); falhasA = falhas || []; colado = ''; porAdv(a.id); pilha = []; abrir(fAdvEd); }
function mudarAdv(fn) { const a = advs.find(x => x.id === mu.adv); if (!a) return; fn(a); guardarA(); matchup(); folhaRender(); }

// ---------- ações ----------
let apagada = null;
const porId = id => listas.find(l => l.id === id);
const ir = (h, e) => { history.pushState(e, '', h); rota(); scrollTo(0, 0); };
const recuar = h => history.state ? history.back() : (history.replaceState(null, '', h || location.pathname), rota());
const RAIZ = { listas: '', sugestoes: '#sugestoes', regras: '#regras', dano: '#dano', partidas: '#partidas' };
const A = {
  aba: b => { const v = b.dataset.v, eu = (location.hash.slice(1) || 'listas').replace('jogadores', 'sugestoes'); if (v === eu) return scrollTo({ top: 0, behavior: 'smooth' }); if (v === 'listas') { if (history.state?.r === 1) return history.back(); history.replaceState(null, '', location.pathname); } else history[eu === 'listas' ? 'pushState' : 'replaceState']({ r: eu === 'listas' ? 1 : history.state?.r || 0 }, '', RAIZ[v]); rota(); scrollTo(0, 0); },
  inicio: () => recuar(), nova: () => { limiteNovo = 2000; abaE = 'u'; abrir(fNova); }, 'limite-novo': b => { limiteNovo = +b.dataset.p; folhaRender(); },
  criar: b => { const l = R.novaLista(b.dataset.f, limiteNovo); l.nome = ix.f.get(l.f).n; listas.push(l); guardar(); fechar(); ir('#' + l.id, { l: 1 }); },
  abrir: b => ir('#' + b.dataset.id, { l: 1 }), fechar, 'voltar-folha': voltarFolha, opcoes: () => abrir(fOpcoes), menu: () => abrir(fMenu), partilhar: () => { partilhada = null; abrir(() => fPartilhar()); }, estado: () => abrir(fEstado),
  jogar: b => ir(`#${b.dataset.id || atual.id}/batalha`, { b: 1 }), 'sair-batalha': () => recuar('#' + atual.id),
  tracos: () => abrir(fTracos), aor: () => abrir(fAor),
  'por-aor': b => { const v = b.dataset.v || null; if (v === atual.aor) return fechar(); fechar(); pilha = [];
    mudar(L => { L.aor = v; L.form = L.mag = L.ora = L.man = null; L.fases = [];
      const F = R.base(ix, L); if (!F.terr.some(t => t[0] === L.terr)) L.terr = null; if (F.A && !F.A.ror) L.ror = null;
      if (F.mag.length === 1 && F.A) L.mag = F.mag[0][0]; if (F.ora.length === 1 && F.A) L.ora = F.ora[0][0]; if (F.man.length === 1 && F.A) L.man = F.man[0][0];
      for (const x of R.entradas(L)) delete x.e.m; }, v ? `Now ${ix.f.get(atual.f).aor.find(a => a.id === v).n}` : 'Now a standard army'); }, slot: b => abrir(fSlot(b.dataset.c)), cartas: () => abrir(fCartas), ror: () => abrir(fRor),
  definir: b => { const { c, v } = b.dataset; if (v && atual[c] !== v) pilha = []; mudar(L => { L[c] = v || null; }); if (v) fechar(); else folhaRender(); },
  carta: b => { const c = b.dataset.v, s = atual.cartas.includes(c); if (!s && atual.cartas.length > 1) return aviso('You already chose 2. Remove one first.'); mudar(L => { L.cartas = s ? L.cartas.filter(x => x !== c) : [...L.cartas, c]; }); },
  'cartas-sugeridas': () => { const c = C.recomendar(ix, usL(), G.uso(atual.f)); mudar(L => { L.cartas = c; }, 'Cards selected'); }, 'fases-sugeridas': () => { const f = C.fases(ix, usL(), !!atual.terr).slice(0, 3).map(x => x.f); mudar(L => { L.fases = f; }, 'Phases selected'); },
  'plano-mestre': () => abrir(fFases), 'fase-plano': b => { const v = b.dataset.v, s = atual.fases.includes(v); if (!s && atual.fases.length > 2) return aviso('You already chose 3. Remove one first.'); mudar(L => { L.fases = s ? L.fases.filter(x => x !== v) : [...L.fases, v]; }); },
  'novo-reg': () => abrir(fEscolher('heroi')), 'trocar-heroi': () => { trocaR = achar(onde).r; abrir(fEscolher('troca')); }, juntar: b => abrir(fEscolher(+b.dataset.i)),
  papel: b => { busca.papel = b.dataset.p; folhaRender(); },
  escolher: b => {
    if (b.getAttribute('aria-disabled')) return;
    const u = ix.u.get(b.dataset.u), r = b.dataset.r || b.closest('[data-reg]').dataset.reg, ver = !!b.dataset.r, heroi = r === 'heroi', reg = +r; if (heroi) pilha = [];
    if (r === 'troca') { const g0 = atual.regs[trocaR], velho = ix.u.get(g0.h.u)?.n || 'Hero'; pilha = []; fechar();
      return mudar(L => { const g = L.regs[trocaR]; g.h = { u: u.id };
        for (const l of R.obrigatorias(u)) if (l.u.length === 1 && !g.us.some(e => e.u === l.u[0])) g.us.push({ u: l.u[0] });
        const Ar = R.aorDe(ix, L), chefe = x => x && (R.eWarmaster(Ar, x) || Ar?.geral?.[1].includes(x.id) || Ar?.geralSe?.[1].includes(x.id));
        if (chefe(u) && !chefe(ix.u.get(L.regs[L.geral]?.h.u))) L.geral = trocaR; }, `${velho} replaced by ${u.n}`); }
    mudar(L => {
      if (heroi) {
        L.regs.push({ h: { u: u.id }, us: R.obrigatorias(u).filter(l => l.u.length === 1).map(l => ({ u: l.u[0] })) });
        const Ar = R.aorDe(ix, L), g0 = ix.u.get(L.regs[L.geral]?.h.u), chefe = x => x && (R.eWarmaster(Ar, x) || Ar?.geral?.[1].includes(x.id) || Ar?.geralSe?.[1].includes(x.id));
        if (chefe(u) && !chefe(g0)) L.geral = L.regs.length - 1;
      } else (reg < 0 ? L.aux : L.regs[reg].us).push({ u: u.id });
    });
    if (ver && !heroi) voltarFolha(); if (heroi) fechar(); else if (reg >= 0 && R.ocupados(ix, atual.regs[reg]) >= R.maxUnidades(atual, reg)) { fechar(); aviso('Regiment complete', 'anular'); } else aviso(`${u.n} added`, 'anular');
  },
  espreitar: b => abrir(fEspreitar(b.dataset.u, b.closest('[data-reg]').dataset.reg)), 'aba-e': b => { abaE = b.dataset.v; editor(); const t = app.querySelector('.faixa').offsetHeight; if (scrollY > t) scrollTo(0, t); },
  reforcar: b => mudar(() => { const x = achar(b.dataset.o).e; if (x.r) delete x.r; else x.r = 1; }),
  'lista-menu': b => { const id = b.dataset.id; abrir(() => { const l = porId(id); return l ? { cor: CORES[l.f], t: l.nome || 'Unnamed list', c: `<div class="grupo">${[['abrir', 'Edit list'], ['lm-partilhar', 'Share'], ['lm-duplicar', 'Duplicate'], ...(equipa ? [['nota-lista', 'Send to the team']] : []), ['jogar', emCurso(id) ? `Continue battle, round ${emCurso(id).ronda}` : 'Battle mode'], ...(emCurso(id) ? [['lm-fim', 'Discard battle in progress']] : []), ['lm-apagar', 'Delete']].map(([a, n]) => `<button class="linha" data-a="${a}" data-id="${esc(id)}"><span><b class="${/apagar|fim/.test(a) ? 'mau' : ''}">${n}</b></span></button>`).join('')}</div>` } : null; }); },
  'lm-partilhar': b => { const l = porId(b.dataset.id); abrir(() => fPartilhar(l)); partilhada = l; }, 'lm-duplicar': b => { const l = porId(b.dataset.id); listas.push({ ...structuredClone(l), id: R.novaLista(l.f).id, nome: (l.nome || 'List').slice(0, 70) + ' (copy)', mod: Date.now() }); guardar(); fechar(); inicio(); aviso('List duplicated'); },
  'lm-apagar': b => { apagada = porId(b.dataset.id); listas = listas.filter(l => l !== apagada); guardar(); fechar(); inicio(); aviso('List deleted', 'repor'); },
  'lm-fim': b => { const id = b.dataset.id, v = batalhas[id]; delete batalhas[id]; escrever(CHAVE_B, batalhas); fechar(); inicio(); A['repor-luta'] = () => { batalhas[id] = v; escrever(CHAVE_B, batalhas); inicio(); aviso('Battle restored'); }; aviso('Battle discarded', 'repor-luta'); },
  // jogadores
  'sg-modo': b => { history.replaceState({ r: history.state?.r || 0 }, '', '#' + b.dataset.v); rota(); scrollTo(0, 0); }, 'jo-tentar': () => verJogadores(true), 'jo-volta': () => recuar('#jogadores'), 'jo-volta2': () => recuar(`#jogadores/${jo.k}`),
  'jo-ver': b => { if (jo.k === null) jo.y = scrollY; ir(`#jogadores/${b.dataset.k}`, { j: 1 }); }, 'jo-lista': b => ir(`#jogadores/${b.dataset.k}/${b.dataset.i}`, { j: 2 }), 'jo-mais': () => { jo.mx = (jo.mx || 40) + 80; verJogadores(); }, 'jo-fac': b => { jo.f = b.dataset.f; jo.mx = 0; verJogadores(); },
  'jo-desta': b => { filtroJ = b.dataset.f; ir('#jogadores', { j: 0, r: 0 }); }, 'jo-usar': b => { const l = sanear(Q.usar(ix, +b.dataset.k, +b.dataset.i)); l.id = R.novaLista(l.f).id; l.mod = Date.now(); listas.push(l); guardar(); ir('#' + l.id, { l: 1 }); aviso('Saved to your lists'); },
  // regras
  'rg-ir': b => { rg.y = scrollY; ir(`#regras/${b.dataset.v}`, { r2: 1 }); }, 'rg-volta': () => recuar('#regras'), 'rg-tab': b => { rg.tab = b.dataset.v; verRegras(); }, 'rg-papel': b => { rg.papel = b.dataset.p; verRegras(); },
  unidade: b => abrir(fUnidade(b.dataset.o)), melhoria: b => abrir(fMelhoria(onde, b.dataset.t)),
  'por-melhoria': b => { const v = b.dataset.v ? JSON.parse(b.dataset.v) : null, o = onde, e = achar(o).e, t = v ? v[0].split('|')[0] : null, atualT = folha.querySelector('[data-t]')?.dataset.t;
    pilha.pop();
    mudar(L => { const tipo = t || atualT, varias = R.base(ix, L).tab.some(y => y.t === tipo && (y.varias || y.max));
      for (const y of R.entradas(L)) if (y.e === e || (v && !varias)) { if (y.e.m) { y.e.m = y.e.m.filter(m => !m[0].startsWith(tipo + '|')); if (!y.e.m.length) delete y.e.m; } }
      if (v) e.m = [...(e.m || []), v]; }); },
  remover: () => { const x = achar(onde), n = ix.u.get(x.e.u)?.n || 'Unit'; fechar(); pilha = [];
    mudar(L => { if (x.r < 0) L.aux.splice(x.j, 1); else if (x.j !== 'h') L.regs[x.r].us.splice(x.j, 1);
      else { L.regs.splice(x.r, 1); if (L.geral === x.r) L.geral = Math.max(0, L.regs.findIndex(g => ix.u.get(g.h.u)?.ks.has('WARMASTER'))); else if (L.geral > x.r) L.geral--; } }, `${n} removed`); },
  duplicar: () => { const x = achar(onde), c = { u: x.e.u, ...(x.e.r ? { r: 1 } : {}) }; mudar(L => (x.r < 0 ? L.aux : L.regs[x.r].us).splice(x.j + 1, 0, c), `Added: ${ix.u.get(c.u).n}`); },
  general: b => mudar(L => { L.geral = +b.dataset.i; }), limite: b => mudar(L => { L.limite = +b.dataset.p; }),
  'copiar-texto': () => copiar(R.texto(ix, partilhada || atual), 'Text copied'), 'copiar-link': () => copiar(linkDe(partilhada || atual), 'Link copied'),
  'duplicar-lista': () => { const l = { ...structuredClone(atual), id: R.novaLista(atual.f).id, nome: (atual.nome || 'List').slice(0, 70) + ' (copy)', mod: Date.now() }; listas.push(l); guardar(); fechar(); history.replaceState({ l: 1 }, '', '#' + l.id); rota(); aviso('You are now in the copy'); },
  'apagar-lista': () => { apagada = atual; listas = listas.filter(l => l !== atual); guardar(); fechar(); history.replaceState(null, '', location.pathname); rota(); aviso('List deleted', 'repor'); },
  repor: () => { if (apagada) { listas.push(apagada); apagada = null; guardar(); rota(); aviso('List restored'); } },
  anular: () => { if (!anteriorL || !atual) return; const v = JSON.parse(anteriorL), i = listas.indexOf(atual); anteriorL = null; listas[i] = atual = v; guardar(); editor(); folhaRender(); aviso('Undone'); },
  backup: () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify({ muster: 1, listas, historico, adversarios: advs }, null, 1)], { type: 'application/json' })), download: `muster-${new Date().toISOString().slice(0, 10)}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
  importar: () => ficheiro(async f => { try { const j = JSON.parse(await f.text()), junta = (velhos, novos) => { const ids = new Set(velhos.map(x => x.id)), n = novos.filter(x => !ids.has(x.id)); velhos.push(...n); return n.length; }, nl = junta(listas, j.listas.map(sanear).filter(Boolean)), np = junta(historico, H.sanear(ix, j.historico)); junta(advs, M.sanear(ix, j.adversarios));
    guardar(); guardarH(); guardarA(); fechar(); rota(); aviso(nl || np ? `Added ${[nl ? `${nl} ${nl === 1 ? 'list' : 'lists'}` : '', np ? `${np} ${np === 1 ? 'game' : 'games'}` : ''].filter(Boolean).join(' and ')}` : 'You already had everything in this backup'); } catch { aviso('That file is not a Muster backup.'); } }),
  'carregar-regras': () => ficheiro(async f => { try { await T.carregar(f); folhaRender(); redesenhar(); aviso('Rules saved on this device'); } catch { aviso('That file is not regras-muster.json.'); } }),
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
  'sg-fac': b => { sg.y = scrollY; ir(`#sugestoes/${b.dataset.f}`, { s: 2 }); }, 'sg-ver': b => { sg.y2 = scrollY; ir(`#sugestoes/${sg.f}/${b.dataset.i}`, { s: 3 }); }, 'sg-volta2': () => recuar(`#sugestoes/${sg.f}`), 'sg-aba': b => { sg.aba = b.dataset.v; sugestoes(); },
  'sg-usar': b => { const l = sanear(G.usar(ix, sg.f, +b.dataset.i)); l.id = R.novaLista(l.f).id; l.mod = Date.now(); listas.push(l); guardar(); ir('#' + l.id, { l: 1 }); aviso('Saved to your lists'); },
  'colar-lista': () => abrir(fColar),
  'colar-abrir': () => { const t = $('#colar-l').value; if (!t.trim()) return aviso('Paste the list text first.'); const r = importar(ix, t); if (!r) return aviso('No units found in that text.');
    const l = sanear(r.L); l.id = R.novaLista(l.f).id; l.nome ||= ix.f.get(l.f).n; l.mod = Date.now(); listas.push(l); guardar(); fechar(); ir('#' + l.id, { l: 1 });
    if (r.falhas.length) abrir(() => ({ t: 'Check these lines', c: `<div class="nota"><b>Could not read them.</b><ul>${r.falhas.slice(0, 15).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><p class="mut">The rest of the list is ready. Points are current, so the total may differ.</p><button class="b f" data-a="fechar">View list</button>` })); else aviso('List saved'); },
  // histórico
  historico: () => ir('#partidas', { h: 1 }), 'hi-sair': () => recuar(), 'hi-volta': () => recuar('#partidas'), 'hi-ver': b => { hi.y = scrollY; ir(`#partidas/${b.dataset.id}`, { h: 2 }); },
  terminar: () => { pilha = []; fim = { modo: 'fim', p: H.registar(ix, atual, jogo, advJ()) }; abrir(fFim); },
  'hi-manual': () => { fim = H.manual(ix, listas); abrir(fFim); }, 'hi-editar': () => { fim = { modo: 'editar', p: structuredClone(partida(hi.id)) }; abrir(fFim); },
  'hi-guardar': () => { const { p, modo } = fim, i = historico.findIndex(x => x.id === p.id), novo = H.sanear(ix, [p])[0]; if (i < 0) historico.push(novo); else historico[i] = novo; guardarH(); fim = null; fechar();
    if (modo === 'editar') { verHistorico(); return aviso('Game saved'); }
    const id = atual?.id, velha = jogo; if (modo === 'fim') { delete batalhas[id]; escrever(CHAVE_B, batalhas); }
    if (modo === 'fim') { history.replaceState({ h: 2 }, '', `#partidas/${p.id}`); rota(); scrollTo(0, 0); } else ir(`#partidas/${p.id}`, { h: 2 });
    if (modo === 'fim') { A['voltar-batalha'] = () => { historico = historico.filter(x => x.id !== p.id); guardarH(); batalhas[id] = velha; escrever(CHAVE_B, batalhas); history.replaceState({ b: 1 }, '', `#${id}/batalha`); rota(); aviso('Back to the battle'); }; aviso('Game saved', 'voltar-batalha', 'Back to the game'); } else aviso('Game saved'); },
  'hi-apagar': () => { const p = partida(hi.id), i = historico.indexOf(p); historico.splice(i, 1); guardarH(); history.replaceState({ h: 1 }, '', '#partidas'); rota(); A['repor-partida'] = () => { historico.splice(i, 0, p); guardarH(); if (hi) verHistorico(); aviso('Game restored'); }; aviso('Game deleted', 'repor-partida'); },
  te: b => jogada(j => { j.te = Math.min(6, Math.max(0, (j.te || 0) + +b.dataset.n)); }), 'jg-pontos': b => { jogada(j => { j.pv[j.ronda - 1][0] = +b.dataset.n; j.mk = { ...j.mk, [`${j.ronda - 1}.0`]: J.pontos(j.plano, j.obj, j.ronda).r.filter(x => x.ok).map(x => x.i) }; }); aviso(`Round ${jogo.ronda}: ${b.dataset.n} points added to the score`); },
  // battleplans
  planos: () => ir(`#${atual.id}/planos`, { p: 1 }), 'pl-sair': () => recuar('#' + atual.id), 'pl-volta': () => recuar(`#${atual.id}/planos`),
  'pl-ver': b => { pl.y = scrollY; ir(`#${atual.id}/planos/${b.dataset.v}`, { p: 2 }); }, 'pl-ref': b => { pl.ref = b.dataset.v; planos(); }, 'pl-lado': b => { pl.lado = b.dataset.v; planos(); },
  'ver-plano': () => ir(`#${atual.id}/planos/${ix.D.planos.findIndex(p => p[0] === jogo.plano)}`, { p: 2 }),
  // match-up
  matchup: () => ir(`#${atual.id}/matchup`, { m: 1 }), 'mu-sair': () => recuar('#' + atual.id), 'mu-escolher': () => abrir(fAdv), 'mu-por': b => { falhasA = []; fechar(); porAdv(b.dataset.v); },
  'mu-vista': b => { mu.vista = b.dataset.v; matchup(); }, 'mu-editar': () => abrir(fAdvEd), 'mu-vazia': () => novoAdv({ us: [] }),
  'mu-ler': () => { const t = $('#colar').value, k = t.match(/#l=([\w-]+)/); if (!t.trim()) return aviso('Paste the list text first.');
    if (k) { let l = null; try { l = sanear(JSON.parse(deb64(k[1]))); } catch { /* link estragado */ } return l ? novoAdv({ nome: l.nome, f: l.f, ids: M.contexto(ix, l)?.ids, us: M.deLista(ix, l) }) : aviso('That link has no valid list.'); }
    const r = M.ler(ix, t); if (!r.us.length) return aviso('No units found in that text.'); novoAdv(r, r.falhas); },
  'mu-reforcar': b => mudarAdv(a => { const x = a.us[+b.dataset.i]; if (x.r) delete x.r; else x.r = 1; delete x.pts; }), 'mu-tirar': b => mudarAdv(a => { a.us.splice(+b.dataset.i, 1); }),
  'mu-juntar': () => { const a = advDe(); escD = { l: 'm', q: '', f: a?.f || '' }; abrir(fEscolherD); },
  'mu-apagar': () => { const a = advs.find(x => x.id === mu.adv); advs = advs.filter(x => x !== a); guardarA(); fechar(); porAdv(null); A['repor-adv'] = () => { advs.push(a); guardarA(); if (mu) porAdv(a.id); aviso('Opponent restored'); }; aviso('Opponent deleted', 'repor-adv'); },
  'mu-par': b => { const { i, j, l } = b.dataset, m = muR.M[+i], y = muR.E[+j], g = l === 'ele' ? muR.ele[+j][+i] : muR.eu[+i][+j], [a, d] = l === 'ele' ? [y, m] : [m, y];
    const eu = M.contexto(ix, atual), dele = M.contextoAdv(ix, advDe()), [ca, cd] = l === 'ele' ? [dele, eu] : [eu, dele];
    contaD(C => { C.fase = g.fase; X.por(ix, C, 'a', a.u.id, a.r, a.tot, { cx: ca, m: a.m }); X.por(ix, C, 'd', d.u.id, d.r, d.tot, { cx: cd, m: d.m }); if (g.fase === 'combate') { C.a.carga = 1; if (g.alt) C.a.alt = g.alt; } C.lista = l === 'ele' ? null : atual.id; });
    mu.y = scrollY; mu.x = app.querySelector('.grelha')?.scrollLeft; ir('#dano', { d: 1 }); },
  // batalha
  vista: b => jogada(j => { j.vista = b.dataset.p; }, true), fase: b => jogada(j => { B.saltar(j, +b.dataset.i); j.ab = {}; j.vista = 'fases'; }, true),
  gav: b => { const p = b.dataset.p || null, abre = p && jogo.gav !== p; jogada(j => { j.gav = abre ? p : null; }); if (abre) app.querySelector('.gav')?.classList.add('entra'); },
  'abrir-hab': b => jogada(j => { const v = b.dataset.v; j.ab = { ...j.ab }; if (j.ab[v]) delete j.ab[v]; else j.ab[v] = 1; }),
  turno: () => abrir(() => B.folhaTurno(atual, jogo)), vida: b => { const c = b.dataset.c; abrir(() => B.folhaVida(ix, atual, jogo, c)); }, 'ronda-pv': b => jogada(j => { j.rv = [j.ronda, +b.dataset.r]; }), seguinte: () => jogada(j => { B.seguinte(j, R.resumo(ix, atual).pcExtra ? 5 : 4); j.ab = {}; j.vista = 'fases'; }, true), anterior: () => { jogada(j => { B.anterior(j); j.vista = 'fases'; }, true); folhaRender(); },
  lado: b => marca(j => { j.meu = !!b.dataset.p; }), primeiro: b => jogada(j => { j.primeiro = b.dataset.p; }), 
  mani: b => { const v = b.dataset.v, entra = !jogo.mani?.[v]; jogada(j => { j.mani = { ...j.mani }; if (j.mani[v]) delete j.mani[v]; else j.mani[v] = 1; }); aviso(entra ? `${v} is in play: its abilities show in each phase and its profile in Units` : `${v} removed`); },
  dano: b => marca(j => { const { c, u, n } = b.dataset, v = j.vida[c]?.u === u ? j.vida[c].d : 0, x = B.emJogo(ix, atual).find(y => y.c === c); j.vida[c] = { u, d: Math.min(x ? B.vidaMax(x) : 9999, Math.max(0, v + +n)) }; }),
  'pl-linha': b => jogada(j => B.pontuarLinha(j, +b.dataset.r, +b.dataset.i, +b.dataset.l, +b.dataset.v)),
  pv: b => jogada(j => { const { r, i, n } = b.dataset; j.pv[r][i] = Math.max(0, j.pv[r][i] + +n); }),
  conta: b => marca(j => { const { k2: k, i, n } = b.dataset; if (k === 'dados') j.dados = Math.max(0, j.dados + +n); else j[k][i] = Math.min(k === 'furia' ? 7 : 99, Math.max(0, j[k][i] + +n)); }),
  tatica: b => jogada(j => { const { c, i } = b.dataset, f = j.tact[c] || 0, n = +i < f ? +i : +i + 1, t = [...(j.trs?.[c] || [])].slice(0, n); if (n > f) t[n - 1] = +b.dataset.r || j.ronda; j.trs = { ...j.trs, [c]: t }; j.tact[c] = n; }),
  // battle tactics do oponente: um tick por passo e ronda; te continua a ser o total, com o que já havia nas batalhas antigas
  'te-t': b => jogada(j => { const r = +b.dataset.r, t = +b.dataset.t; if (j.te0 === undefined) j.te0 = j.tos ? 0 : j.te || 0; const a = [...(j.tos?.[r] || [0, 0, 0])]; a[t] = a[t] ? 0 : 1; j.tos = { ...j.tos, [r]: a }; j.te = Math.min(6, j.te0 + Object.values(j.tos).flat().filter(Boolean).length); }),
  'nota-nova': b => { notaNova = { tipo: b.dataset.t, alvo: b.dataset.alvo, ctx: b.dataset.ctx, titulo: b.dataset.tit }; abrir(() => E.folhaNova(notaNova)); },
  'nota-lista': b => { notaNova = { tipo: 'lista', alvo: '', ctx: '', titulo: 'Send a list to the team', lid: b.dataset.id }; abrir(() => E.folhaNova(notaNova, listas)); },
  'nota-enviar': async b => {
    const nome = $('#nota-nome')?.value.trim(), texto = ($('#nota-texto')?.value || '').trim(), p = { ...notaNova };
    if (nome !== undefined) { if (nome.length < 2) return aviso('Write your name first'); E.nomear(nome); }
    if (p.tipo === 'lista') { const l = porId($('#nota-lista')?.value); if (!l) return aviso('Choose a list'); p.lista = { ...structuredClone(l), mod: undefined }; p.alvo = `f:${l.f}`; p.ctx = `${l.nome || 'Unnamed list'} (${ix.f.get(l.f).n}, ${R.resumo(ix, l).total} pts)`; }
    else if (texto.length < 3) return aviso('Write something first');
    b.disabled = true;
    try { const e = await E.enviar(equipa, { ...p, texto }); fechar(); aviso(e === 'aprovada' ? 'Published for the team' : 'Sent. The team admin will review it.'); if (e === 'aprovada' && await E.carregar(equipa)) redesenhar(); }
    catch { b.disabled = false; aviso('Could not send. Check your connection and try again.'); }
  },
  'nota-usar': b => { const n = E.notaPorId(b.dataset.id), c = n && sanear({ ...structuredClone(n.lista), id: R.novaLista(n.lista.f).id, mod: Date.now() }); if (!c) return aviso('That list could not be opened'); c.nome = (n.lista.nome || 'Team list').slice(0, 70); listas.push(c); guardar(); aviso(`${c.nome} added to your lists`); },
  'equipa-notas': () => { notasMinhas = null; const aqui = notasAqui(); abrir(() => E.folhaEquipa(notasMinhas, !!E.chaveAdmin(), aqui)); E.minhas(equipa).then(l => { notasMinhas = Array.isArray(l) ? l : []; folhaRender(); }).catch(() => { notasMinhas = []; folhaRender(); }); },
  'nota-nomear': () => { const n = $('#nota-nome')?.value.trim() || ''; if (n.length < 2) return aviso('Write at least 2 letters'); E.nomear(n); aviso('Name saved'); },
  'adm-chave': () => abrir(E.folhaChave),
  'adm-entrar': async () => { const k = ($('#adm-chave')?.value || '').trim(); if (!k) return; try { admDados = await E.adminLer(k); E.guardarAdmin(k); voltarFolha(); A['adm-abrir'](); } catch { aviso('That admin key is not right'); } },
  'adm-sair': () => { E.guardarAdmin(''); admPend = 0; folhaRender(); aviso('Admin key removed from this device'); },
  'adm-abrir': () => { admDados = null; abrir(() => E.folhaAdmin(admDados, l => { const c = sanear(l); return c ? `${ix.f.get(c.f).n}, ${R.resumo(ix, c).total} pts` : ''; })); lerAdmin(); },
  'adm-rever': async b => { b.disabled = true; try { await E.rever(E.chaveAdmin(), b.dataset.id, b.dataset.e); await lerAdmin(); E.carregar(equipa).catch(() => {}); } catch { b.disabled = false; aviso('Could not save. Check your connection.'); } },
  'adm-conf': async b => { const sim = b.getAttribute('aria-pressed') !== 'true'; b.disabled = true; try { await E.confiar(E.chaveAdmin(), b.dataset.au, b.dataset.n, sim); await lerAdmin(); aviso(sim ? `${b.dataset.n} now publishes without review` : `${b.dataset.n} goes through review again`); } catch { b.disabled = false; aviso('Could not save. Check your connection.'); } },
  dar: b => { const h = b.dataset.h; jogo.darU = null; abrir(() => B.folhaDar(ix, atual, jogo, h)); },
  'dar-u': b => { jogada(j => { j.darU = b.dataset.c; }); folhaRender(); },
  'por-dar': b => { const { h, c, k, o } = b.dataset; fechar(); jogada(j => { j.dep = [...(j.dep || []), { h, c, k, o }]; }); aviso(`${o} given`); },
  'dar-x': b => { const { h, c, o } = b.dataset; jogada(j => { j.dep = (j.dep || []).filter(x => !(x.h === h && x.c === c && x.o === o)); }); },
  'fase-feita': b => jogada(j => { const v = b.dataset.v, g = j.gp || []; j.gp = g.includes(v) ? g.filter(x => x !== v) : [...g, v]; }),
  'jg-obj': b => marca(j => J.acoes.obj(j, b.dataset.i)), 'jg-dist': b => abrir(() => J.folhaDist(ix, atual, jogo, advJ(), b.dataset.c)), 'jg-por': b => marca(j => J.acoes.dist(j, b.dataset.c, b.dataset.e, +b.dataset.d)),
  'jg-feito': b => marca(j => J.acoes.feito(j, b.dataset.c)), 'jg-entrou': b => { marca(j => J.acoes.entrou(j, b.dataset.c, b.dataset.e)); aviso('Marked for the combat phase'); }, 'jg-refazer': () => marca(j => J.acoes.refazer(j)), 'jg-dano': b => marca(j => J.acoes.dano(j, b.dataset.c, +b.dataset.n)),
  'escolher-plano': () => abrir(fPlano), 'por-plano': b => { fechar(); jogada(j => { if (j.plano !== b.dataset.v) { j.obj = {}; j.mk = {}; } j.plano = b.dataset.v; }); },
  'ver-unidade': b => abrir(fVer(b.dataset.u)), 'ver-mani': b => abrir(fMani(b.dataset.m)), 'procurar-regra': () => { procuraQ = ''; abrir(fProcurar); folha.querySelector('#qr').focus(); },
  recomecar: () => { if (folha.open) fechar(); const v = structuredClone(jogo); batalhas[atual.id] = jogo = B.nova(atual); jogada(() => {}, true); A['repor-batalha'] = () => { batalhas[atual.id] = jogo = v; jogada(() => {}); aviso('Battle restored'); }; aviso('Battle restarted', 'repor-batalha'); },
  'nova-versao': () => mudarVersao(),
  equipa: () => abrir(fEquipa), 'equipa-ja': () => regrasEquipa(true).then(ok => { if (ok) aviso('The rules are up to date'); }),
  'equipa-entrar': async () => { const c = limparEquipa($('#codigo-equipa')?.value); if (!c) return aviso('That code is not complete. It has 16 letters and numbers.'); equipa = c; localStorage.setItem('muster.equipa', c); if (await regrasEquipa(true)) { voltarFolha(); folhaRender(); } },
  'sync-novo': () => ligarSync(S.novoCodigo()), 'sync-depois': () => { sinc = { ...sinc, so: Date.now() }; gravarSinc(); inicio(); aviso('You can find the code in Options'); }, 'sync-codigo': () => abrir(fCodigo), 'sync-ja': () => { sincronizarJa(); folhaRender(); }, 'sync-copiar': () => copiar(sinc.c, 'Code copied'),
  'sync-entrar': () => { const c = S.limparCodigo($('#codigo-sync')?.value); if (!c) return aviso('That code is not complete. It has 20 letters and numbers.'); if (c === sinc?.c) return aviso('That is the code of this device. Type the one shown on the other device.'); voltarFolha(); ligarSync(c, 1); },
  'sync-sair': () => { sinc = { off: 1 }; gravarSinc(); folhaRender(); aviso('Sync is off here. Your lists stay on this device.'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.h && fim) { H.preencher(ix, fim, t.dataset.h, t.value, listas); return; }
  if (t.id === 'q') { busca.q = t.value; const g = $('#escolha'), r = g.dataset.reg; g.innerHTML = candidatos(r === 'heroi' ? r : +r); folha.querySelector('.fc').scrollTop = 0; }
  if (t.id === 'qd') { escD.q = t.value; if (t.value.trim().length > 1 && escD.f && !X.escolhas(ix, listas, escD.q, escD.f).includes('data-u')) { escD.f = ''; folha.querySelectorAll('[data-a=dano-filtro]').forEach(x => x.setAttribute('aria-pressed', 'false')); } $('#escolhaD').innerHTML = X.escolhas(ix, listas, escD.q, escD.f); folha.querySelector('.fc').scrollTop = 0; }
  if (t.id === 'qj') { jo.q = t.value; jo.mx = 0; $('#jo-l').innerHTML = Q.resultados(ix, jo); }
  if (t.id === 'qg') { rg.q = t.value; const tem = t.value.trim().length > 1; $('#rg-a').innerHTML = K.procurar(ix, t.value); $('#rg-a').hidden = !tem; $('#rg-b').hidden = tem; }
  if (t.dataset.pick) { jogo.pick = { ...jogo.pick, [t.dataset.pick]: t.value }; escrever(CHAVE_B, batalhas); }
  if (t.id === 'colar') colado = t.value;
  if (t.id === 'adv-nome') { const a = advs.find(x => x.id === mu.adv); if (a) { a.nome = t.value; guardarA(); matchup(); } }
  if (t.id === 'qr') { procuraQ = t.value; $('#achadas').innerHTML = B.procurar(ix, atual, jogo, procuraQ); }
  if (t.id === 'nome') { atual.nome = t.value; atual.mod = Date.now(); guardar(); document.title = `${atual.nome || 'Unnamed list'} · Muster`; }
});
document.addEventListener('change', e => { if ('reforco' in e.target.dataset) { const v = e.target.checked; mudar(() => { const x = achar(onde).e; if (v) x.r = 1; else delete x.r; }); }
  if (e.target.dataset.jgcarga) { const t = e.target; marca(j => J.acoes.carga(j, t.dataset.jgcarga, t.checked)); }
  if (e.target.dataset.ef) { const { ef, i } = e.target.dataset, v = e.target.checked; contaD(C => X.ligar(ix, C[ef], ef, i, v)); }
  if (e.target.dataset.jgef) { const { jgef, i } = e.target.dataset, v = e.target.checked; marca(j => J.acoes.hab(j, jgef, i, v, v ? J.mesmas(ix, atual, jgef, i) : [])); }
  if (e.target.dataset.dano) { const [l, k] = e.target.dataset.dano.split('.'), v = e.target.checked; contaD(C => { const x = C[l]; if (k === 'r') { delete x.n; delete x.q; } if (v) x[k] = l === 'd' && (k === 'acerto' || k === 'ferir') ? -1 : 1; else delete x[k]; }); } });
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (d && noDano) { dano.abertos = { ...dano.abertos, [d]: e.target.open }; escrever(CHAVE_D, dano); } else if (d && jogo) { jogo.abertos = { ...jogo.abertos, [d]: e.target.open }; escrever(CHAVE_B, batalhas); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nome') e.target.blur(); });

// ---------- arrastar para mudar a ordem (regimentos, unidades de um regimento, auxiliares) ----------
/** k = 'regs', o número do regimento, ou '-1' para as auxiliares. */
function mover(k, de, para) {
  if (de === para) return;
  mudar(L => { const l = k === 'regs' ? L.regs : k === '-1' ? L.aux : L.regs[+k].us, g = L.regs[L.geral]; l.splice(para, 0, l.splice(de, 1)[0]); if (k === 'regs') L.geral = L.regs.indexOf(g); });
}
let arr = null;
function arrastar() {
  const a = arr; if (!a) return;
  const bx = innerHeight - (document.querySelector('.nav')?.offsetHeight || 0) - 50;
  if (a.y < 70) scrollBy(0, -Math.ceil((70 - a.y) / 6)); else if (a.y > bx) scrollBy(0, Math.ceil((a.y - bx) / 6));
  const dy = a.y - a.y0 + scrollY - a.s0, r = a.rs[a.de], c = r.top + r.height / 2 + dy, h = r.height + a.gap;
  a.para = a.de; a.rs.forEach((q, i) => { const m = q.top + q.height / 2; if (i > a.de && c > m) a.para = i; if (i < a.de && c < m && a.para >= a.de) a.para = i; });
  a.rs.forEach((q, i) => { const m = q.top + q.height / 2; if (i < a.de && c < m && i < a.para) a.para = i; });
  a.irmaos.forEach((x, i) => { x.style.transform = i === a.de ? `translateY(${dy}px)` : i > a.de && i <= a.para ? `translateY(${-h}px)` : i < a.de && i >= a.para ? `translateY(${h}px)` : ''; });
  a.raf = requestAnimationFrame(arrastar);
}
document.addEventListener('pointerdown', e => {
  const p = e.target.closest('[data-pega]'); if (!p || e.button > 0) return;
  const it = p.closest('[data-ord]'), k = it.dataset.ord, irmaos = [...it.parentElement.children].filter(x => x.dataset.ord === k), rs = irmaos.map(x => x.getBoundingClientRect());
  e.preventDefault(); p.setPointerCapture(e.pointerId);
  arr = { p, k, irmaos, rs, de: irmaos.indexOf(it), para: irmaos.indexOf(it), y0: e.clientY, y: e.clientY, s0: scrollY, gap: rs.length > 1 ? rs[1].top - rs[0].bottom : 0 };
  irmaos.forEach(x => x.classList.add('ordem')); it.classList.add('arr'); document.body.classList.add('arrastando'); arrastar();
});
document.addEventListener('pointermove', e => { if (arr) arr.y = e.clientY; });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => {
  const a = arr; if (!a) return; arr = null; cancelAnimationFrame(a.raf);
  a.irmaos.forEach(x => { x.style.transform = ''; x.classList.remove('ordem', 'arr'); }); document.body.classList.remove('arrastando');
  mover(a.k, a.de, a.para);
});
document.addEventListener('keydown', e => {
  const p = e.target.closest?.('[data-pega]'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!p || !d) return;
  const it = p.closest('[data-ord]'), k = it.dataset.ord, i = +it.dataset.i, n = [...it.parentElement.children].filter(x => x.dataset.ord === k).length;
  e.preventDefault(); if (i + d < 0 || i + d >= n) return;
  mover(k, i, i + d); app.querySelector(`[data-k="p${CSS.escape(k)}:${i + d}"]`)?.focus();
});

// ---------- rotas ----------
const redesenhar = () => noDano ? calculadora() : rg ? verRegras() : jo ? verJogadores() : hi ? verHistorico() : sg ? sugestoes() : pl ? planos() : mu ? matchup() : jogo ? batalha() : atual ? editor() : inicio();
function rota() {
  if (esperando && !folha.open && (!location.hash || ['#sugestoes', '#partidas', '#regras', '#jogadores', '#dano'].includes(location.hash))) mudarVersao();
  if (folha.open) fechar(); pilha = []; AV.innerHTML = ''; document.body.className = history.state?.r !== undefined || !location.hash || ['#sugestoes', '#partidas', '#regras', '#jogadores'].includes(location.hash) ? 'raiz' : ''; if (esperando) aviso('New version ready', 'nova-versao', 'Update'); queueMicrotask(() => { if (!jogo) apagar(); });
  const h = location.hash.slice(1);
  if (h.startsWith('l=')) {
    let l = null; try { l = sanear(JSON.parse(deb64(h.slice(2)))); } catch { /* link estragado */ }
    history.replaceState(null, '', location.pathname);
    if (!l) { inicio(); return aviso('That link has no valid list.'); }
    l.id = R.novaLista(l.f).id; l.mod = Date.now(); listas.push(l); guardar(); ir('#' + l.id, { l: 1 }); return aviso('List received and saved here');
  }
  if (h === 'partidas' || h.startsWith('partidas/')) { const v = hi; mu = pl = sg = jogo = atual = null; noDano = false; hi = { id: h.split('/')[1] || null, y: v?.y }; if (hi.id && !partida(hi.id)) hi.id = null; verHistorico(true); if (!hi.id && v?.id && v.y) scrollTo(0, v.y); return; }
  hi = null;
  if (h === 'jogadores' || h.startsWith('jogadores/')) { const v = jo, [, k, i] = h.split('/'); mu = pl = sg = rg = jogo = atual = null; noDano = false; jo = { k: k === undefined ? null : +k, i: i === undefined ? null : +i, q: filtroJ ? '' : v?.q || '', f: filtroJ || v?.f || '', mx: v?.mx, y: v?.y }; filtroJ = null; verJogadores(true); if (jo.k === null && v && v.k !== null && v.y) scrollTo(0, v.y); return; }
  jo = null;
  if (h === 'regras' || h.startsWith('regras/')) { const v = rg, k = h.split('/')[1] || null; jo = null; mu = pl = sg = jogo = atual = null; noDano = false; rg = { k, q: v?.q || '', tab: v?.k === k && v?.tab || 'u', papel: '', y: v?.y }; verRegras(true); if (!k && v?.k && v.y) scrollTo(0, v.y); return; }
  rg = null;
  if (h === 'sugestoes' || h.startsWith('sugestoes/')) { const v = sg, [, f = null, i] = h.split('/'); mu = pl = jogo = atual = null; noDano = false; sg = { f, i: i === undefined ? null : +i, aba: 'lista', y: v?.y, y2: v?.y2 }; sugestoes(true); if (!f && v?.f && v.y) scrollTo(0, v.y); else if (f && sg.i === null && v?.i != null && v.y2) scrollTo(0, v.y2); return; }
  sg = null;
  const [id, modo, arg] = h.split('/'), l = porId(id); anteriorL = null; jogo = null; if (l && l.id !== ultimaL) { ultimaL = l.id; abaE = 'u'; } atual = l || null; noDano = h === 'dano'; const mv = mu; if (!noDano) mu = null; const pv = pl; if (!noDano) pl = null;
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
let esperando = null, mexeu = false, muda = false;
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { mexeu = true; }, { capture: true, passive: true });
/** Está tudo guardado a cada toque, por isso recarregar não perde nada. */
function mudarVersao() { if (esperando && !muda) { muda = true; esperando.postMessage('mudar'); setTimeout(() => location.reload(), 4000); } }
const novaVersao = () => esperando ? '<div class="nota nv"><span><b>New version ready.</b> Your lists and games stay as they are.</span><button class="b f" data-a="nova-versao">Update now</button></div>' : '';
/** Procura versões ao abrir e ao voltar à app. Muda sozinha se ninguém mexeu desde que a abriu ou voltou a ela, quando fica em segundo plano e ao passar para um separador de baixo (em `rota`); até lá avisa em qualquer ecrã. */
function vigiarVersao(reg) {
  const ver = w => { if (!w || !navigator.serviceWorker.controller) return; esperando = w; if (!mexeu || document.hidden) return mudarVersao(); aviso('New version ready', 'nova-versao', 'Update'); if (!location.hash && !folha.open) inicio(); };
  const segue = w => { if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') ver(w); }); };
  ver(reg.waiting); segue(reg.installing); reg.addEventListener('updatefound', () => segue(reg.installing));
  let ultima = Date.now();
  document.addEventListener('visibilitychange', () => { if (document.hidden) return mudarVersao(); acordado(); mexeu = false; if (Date.now() - ultima > 15000) { ultima = Date.now(); reg.update().catch(() => {}); } });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (muda) location.reload(); });
}
try {
  const [r] = await Promise.all([fetch('dados.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }), T.iniciar()]);
  ix = R.indexar(r); listas = ler(); { const v = listas.filter(l => ANTIGOS[l.nome]); for (const l of v) l.nome = ANTIGOS[l.nome]; if (v.length) guardar(); } batalhas = lerJ(CHAVE_B, {}) || {}; for (const k in batalhas) if (batalhas[k]?.v !== 1 || !porId(k)) delete batalhas[k];
  advs = M.sanear(ix, lerJ(CHAVE_A, [])); historico = H.sanear(ix, lerJ(CHAVE_H, [])); dano = X.sanear(ix, lerJ(CHAVE_D, null));
  { const m = location.hash.match(/^#equipa=([A-Za-z0-9-]+)/), c = m && limparEquipa(m[1]); if (m) history.replaceState(null, '', location.pathname); if (c) { equipa = c; localStorage.setItem('muster.equipa', c); } }
  rota(); agendarSync(300); regrasEquipa(true && !T.tem()); notasEquipa(); document.addEventListener('visibilitychange', () => { if (!document.hidden) { regrasEquipa(); notasEquipa(); } }); addEventListener('online', () => agendarSync(300)); document.addEventListener('visibilitychange', () => { if (!document.hidden) agendarSync(300); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(vigiarVersao).catch(() => {});
  navigator.storage?.persist?.();
} catch (e) { console.error(e); app.innerHTML = '<p class="espera">Could not load the data. Check your connection and reopen the page.</p>'; }
