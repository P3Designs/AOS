// Notas da equipa (pedido do utilizador): quem tem o código de equipa envia notas, correções, dicas por match-up, erros e listas;
// o administrador aprova na app e escolhe quem é de confiança (o que estes enviam fica logo aprovado). Servidor: ferramentas/notas.sql.
import { rpc } from './sync.js';
import { esc, ic } from './ui.js';

const K_N = 'muster.notas', K_A = 'muster.autor', K_ADM = 'muster.admin';
const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const TIPOS = { nota: 'Note', corr: 'Correction', dica: 'Match-up tip', erro: 'Error report', lista: 'Team list' };
let cache = ler(K_N, { v: '', l: [] });
if (!Array.isArray(cache.l)) cache = { v: '', l: [] };

/** Quem envia: um id ao acaso deste aparelho (não é o código de sincronização) e o nome que a pessoa escreveu. */
export function autor() {
  let a = ler(K_A, null);
  if (!a || !/^[a-z0-9]{24}$/.test(a.id)) { const b = crypto.getRandomValues(new Uint8Array(24)); a = { id: Array.from(b, x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join(''), nome: a?.nome || '' }; localStorage.setItem(K_A, JSON.stringify(a)); }
  return a;
}
export function nomear(n) { const a = autor(); a.nome = String(n || '').trim().slice(0, 40); localStorage.setItem(K_A, JSON.stringify(a)); return a; }
export const chaveAdmin = () => localStorage.getItem(K_ADM) || '';
export const guardarAdmin = k => k ? localStorage.setItem(K_ADM, k) : localStorage.removeItem(K_ADM);

/** Descarrega as aprovadas só quando a versão mudou. Devolve true se mudou. */
export async function carregar(equipa) {
  if (!equipa) return false;
  const v = await rpc('muster_notas_versao', { p_equipa: equipa });
  if (!v || v === cache.v) return false;
  const l = await rpc('muster_notas_ler', { p_equipa: equipa });
  cache = { v, l: Array.isArray(l) ? l : [] }; localStorage.setItem(K_N, JSON.stringify(cache)); return true;
}
export const de = (alvo, tipos) => cache.l.filter(n => (n.alvo === alvo || n.alvo.startsWith(alvo + '#')) && (!tipos || tipos.includes(n.tipo)));
export const listasDe = f => cache.l.filter(n => n.tipo === 'lista' && n.alvo === `f:${f}` && n.lista);
export const notaPorId = id => cache.l.find(n => n.id === +id);

export async function enviar(equipa, { tipo, alvo, texto = '', ctx = '', lista = null }) {
  const a = autor();
  return rpc('muster_nota_enviar', { p_equipa: equipa, p_autor: a.id, p_nome: a.nome, p_tipo: tipo, p_alvo: alvo, p_texto: texto, p_ctx: ctx, p_lista: lista });
}
export const minhas = equipa => rpc('muster_notas_minhas', { p_equipa: equipa, p_autor: autor().id });
export const adminLer = k => rpc('muster_admin_ler', { p_admin: k });
export const rever = (k, id, estado) => rpc('muster_admin_rever', { p_admin: k, p_id: +id, p_estado: estado });
export const confiar = (k, a, nome, sim) => rpc('muster_admin_confianca', { p_admin: k, p_autor: a, p_nome: nome, p_sim: sim });

// ---------- ecrã ----------
const dia = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const nota = n => `<div class="cruz nt-e"><p class="nt-c"><b>${esc(n.nome)}</b> <small class="mut">${esc(TIPOS[n.tipo] || '')}${n.d ? ` · ${dia(n.d)}` : ''}</small></p><p>${esc(n.texto)}</p></div>`;
const botao = (t, tipo, alvo, ctx, titulo) => `<button class="mais" data-a="nota-nova" data-t="${tipo}" data-alvo="${esc(alvo)}" data-ctx="${esc(ctx)}" data-tit="${esc(titulo)}">${ic('mais')}${t}</button>`;

/** Notas e correções aprovadas de uma lista sugerida, com os botões para enviar. */
export function secSugerida(alvo, ctx, aba) {
  const l = de(alvo, ['nota', 'corr']);
  return sec('From the team', `<div class="grupo">${l.length ? l.map(nota).join('') : '<p class="mut cruz">No notes from the team yet.</p>'}${botao('Add a note', 'nota', alvo, ctx, 'Note on this list')}${botao(`Suggest a correction${aba ? ` to ${aba}` : ''}`, 'corr', `${alvo}#${aba || 'lista'}`, `${ctx}${aba ? `, ${aba}` : ''}`, 'Correction')}</div>`, l.length ? `${l.length}` : '');
}
/** Dicas para esta fação contra a do oponente (no Match-up e no painel do oponente na batalha). */
export function secDicas(fa, fb, nomeA, nomeB, comBotao = true) {
  const alvo = `mu:${fa}:${fb}`, l = de(alvo, ['dica']);
  if (!l.length && !comBotao) return '';
  return sec('Team tips', `<div class="grupo">${l.length ? l.map(nota).join('') : `<p class="mut cruz">No tips yet for ${esc(nomeA)} against ${esc(nomeB)}.</p>`}${comBotao ? botao('Add a tip', 'dica', alvo, `Match-up: ${nomeA} against ${nomeB}`, `${nomeA} against ${nomeB}`) : ''}</div>`, l.length ? `${l.length}` : '');
}
/** Listas da equipa aprovadas, na página da fação nas sugeridas. */
export function secListas(f, resumo) {
  const l = listasDe(f); if (!l.length) return '';
  return sec('From the team', `<div class="grupo">${l.map(n => `<div class="cruz nt-e"><p class="nt-c"><b>${esc(n.lista.nome || 'Team list')}</b> <small class="mut">${resumo(n.lista)} pts · ${esc(n.nome)}${n.d ? ` · ${dia(n.d)}` : ''}</small></p>${n.texto ? `<p>${esc(n.texto)}</p>` : ''}<button class="mais" data-a="nota-usar" data-id="${n.id}">${ic('mais')}Add to my lists</button></div>`).join('')}</div>`, `${l.length}`);
}
export const botaoCorrecao = (alvo, ctx, t = 'Suggest a correction') => botao(t, 'corr', alvo, ctx, 'Correction');
export const botaoErro = (alvo, ctx) => botao('Report an error', 'erro', alvo, ctx, 'Error report');

/** Folha para escrever e enviar. listas: as do jogador, para o tipo 'lista'. */
export function folhaNova(p, listas = []) {
  const a = autor(), lst = p.tipo === 'lista';
  return { t: p.titulo || TIPOS[p.tipo], c: `${p.ctx ? `<p class="mut">${esc(p.ctx)}</p>` : ''}
    ${a.nome ? '' : '<label class="campo-h"><span>Your name</span><input class="proc" id="nota-nome" maxlength="40" placeholder="So the team knows who wrote it" autocomplete="off" data-1p-ignore data-lpignore="true"></label>'}
    ${lst ? `<label class="campo-h"><span>List</span><select class="proc" id="nota-lista">${listas.map(l => `<option value="${esc(l.id)}"${l.id === p.lid ? ' selected' : ''}>${esc(l.nome || 'Unnamed list')}</option>`).join('')}</select></label>` : ''}
    <label class="campo-h"><span>${lst ? 'Where you played it, results (optional)' : p.tipo === 'corr' ? 'What is wrong and what it should say' : p.tipo === 'erro' ? 'What is wrong' : p.tipo === 'dica' ? 'Your tip' : 'Your note'}</span><textarea class="proc" id="nota-texto" rows="5" maxlength="2000"></textarea></label>
    <p class="mut nt">${a.nome ? `Sent as ${esc(a.nome)}. ` : ''}The team admin reads it first${p.tipo === 'corr' || p.tipo === 'erro' ? ' and passes it on to be fixed' : ' and approves it before the team sees it'}.</p>
    <button class="b f" data-a="nota-enviar">Send</button>` };
}
const ESTADO = { pendente: ['Waiting', ''], aprovada: ['Approved', 'bom'], rejeitada: ['Not approved', 'mau'] };
/** Em Options: o nome, o que a pessoa enviou e a entrada do administrador. */
export function folhaEquipa(env, adm, aqui = []) {
  const a = autor();
  return { t: 'Team notes', c: `${aqui.length ? `<h3 class="sub">Send to the team</h3><div class="grupo">${aqui.map(x => `<button class="linha" data-a="${x.a}"${x.id ? ` data-id="${esc(x.id)}"` : ''}${x.t ? ` data-t="${x.t}" data-alvo="${esc(x.alvo)}" data-ctx="${esc(x.ctx)}" data-tit="${esc(x.tit)}"` : ''}><span><b>${esc(x.nome)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>${ic('seta')}</button>`).join('')}</div>` : ''}
    <p class="mut">Notes, corrections and match-up tips go to the team admin, who approves what everyone sees.</p>
    <label class="campo-h"><span>Your name</span><input class="proc" id="nota-nome" value="${esc(a.nome)}" maxlength="40" placeholder="So the team knows who wrote it" autocomplete="off" data-1p-ignore data-lpignore="true"></label><button class="b" data-a="nota-nomear">Save name</button>
    <h3 class="sub">What you sent</h3>${env === null ? '<p class="mut">Loading…</p>' : env.length ? `<div class="grupo">${env.map(n => `<div class="linha"><span><b>${esc(TIPOS[n.tipo] || n.tipo)}</b><small>${esc(n.texto || n.alvo)}</small></span><small class="${ESTADO[n.estado]?.[1] || ''}">${ESTADO[n.estado]?.[0] || ''}</small></div>`).join('')}</div>` : '<p class="mut">Nothing yet.</p>'}
    <h3 class="sub">Team admin</h3>${adm ? `<button class="linha" data-a="adm-abrir"><span><b>Review team notes</b><small>Approve, reject and choose trusted people</small></span>${ic('seta')}</button><button class="mais" data-a="adm-sair">Remove the admin key from this device</button>` : '<button class="mais" data-a="adm-chave">I am the team admin</button>'}` };
}
export const folhaChave = () => ({ t: 'Team admin', c: '<p class="mut">Type the admin key. It stays on this device only.</p><input class="proc" id="adm-chave" type="password" autocomplete="off" data-1p-ignore data-lpignore="true" aria-label="Admin key"><button class="b f" data-a="adm-entrar">Open</button>' });
/** Área do administrador: o que espera aprovação, as pessoas (com confiança) e as últimas revistas. */
export function folhaAdmin(d, resumoLista) {
  if (!d) return { t: 'Review team notes', c: '<p class="mut">Loading…</p>' };
  const p = d.pendentes || [], r = d.revistas || [], au = d.autores || [];
  const item = n => `<div class="grupo adm"><div class="cruz"><p class="nt-c"><b>${esc(TIPOS[n.tipo] || n.tipo)}</b> <small class="mut">${esc(n.nome)} · ${esc(dia(String(n.criado).slice(0, 10)))}</small></p>${n.ctx ? `<p class="mut">${esc(n.ctx)}</p>` : ''}${n.lista ? `<p><b>${esc(n.lista.nome || 'List')}</b> <small class="mut">${resumoLista(n.lista)}</small></p>` : ''}${n.texto ? `<p style="white-space:pre-wrap">${esc(n.texto)}</p>` : ''}</div><div class="dois"><button class="b" data-a="adm-rever" data-id="${n.id}" data-e="rejeitada">Reject</button><button class="b f" data-a="adm-rever" data-id="${n.id}" data-e="aprovada">Approve</button></div></div>`;
  return { t: 'Review team notes', c: `<h3 class="sub">Waiting <small class="mut">${p.length}</small></h3>${p.length ? p.map(item).join('') : '<p class="mut">Nothing waiting.</p>'}
    <h3 class="sub">People</h3>${au.length ? `<div class="grupo">${au.map(x => `<div class="lin"><span><b>${esc(x.nome)}</b><small>${x.n} sent, ${x.ok} approved${x.conf ? ' · trusted: published without review' : ''}</small></span><button class="tira" data-a="adm-conf" data-au="${esc(x.autor)}" data-n="${esc(x.nome)}" aria-pressed="${!!x.conf}">${x.conf ? 'Trusted' : 'Trust'}</button></div>`).join('')}</div><p class="mut nt">Trusted people publish without waiting for you. Tap again to undo.</p>` : '<p class="mut">No one has sent anything yet.</p>'}
    ${r.length ? `<h3 class="sub">Reviewed</h3><div class="grupo">${r.map(n => `<div class="lin"><span><b>${esc(TIPOS[n.tipo] || n.tipo)} · ${esc(n.nome)}</b><small>${esc((n.texto || n.ctx || '').slice(0, 140))}</small></span><button class="tira" data-a="adm-rever" data-id="${n.id}" data-e="${n.estado === 'aprovada' ? 'rejeitada' : 'aprovada'}">${n.estado === 'aprovada' ? 'Remove' : 'Approve'}</button></div>`).join('')}</div>` : ''}` };
}
