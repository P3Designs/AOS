import * as R from './regras.js';

const $ = s => document.querySelector(s), app = $('#app'), folha = $('#folha'), AV = $('#aviso');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHAVE = 'muster.listas';
const CORES = ['--s1', '--s2', '--s3', '--s4', '--s5'];
const ALIANCAS = ['Order', 'Chaos', 'Death', 'Destruction'];
let ix, listas = [], atual = null, anterior = null, sel = null;   // sel: o que está aberto na folha

// ---------- guardar ----------
function ler() {
  try { const x = JSON.parse(localStorage.getItem(CHAVE)); return Array.isArray(x) ? x.map(sanear).filter(Boolean) : []; }
  catch { return []; }
}
function guardar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(listas)); }
  catch { aviso('Não consegui guardar. O armazenamento do browser está cheio ou bloqueado.'); }
}
/** Aceita só a forma esperada: as listas também chegam por link ou ficheiro. */
function sanear(l) {
  if (!l || typeof l !== 'object' || !ix.f.has(l.f)) return null;
  const t = x => typeof x === 'string' ? x.slice(0, 120) : null;
  const ent = e => e && typeof e.u === 'string' ? { u: e.u.slice(0, 20), ...(e.r ? { r: 1 } : {}),
    ...(Array.isArray(e.m) && e.m.length ? { m: e.m.filter(m => Array.isArray(m) && t(m[0]) && t(m[1])).slice(0, 12).map(m => [t(m[0]), t(m[1])]) } : {}) } : null;
  const ents = a => (Array.isArray(a) ? a : []).slice(0, 60).map(ent).filter(Boolean);
  const regs = (Array.isArray(l.regs) ? l.regs : []).slice(0, 20).map(g => ({ h: ent(g?.h), us: ents(g?.us) })).filter(g => g.h);
  const n = R.novaLista(l.f, [1000, 2000].includes(l.limite) ? l.limite : 2000);
  return { ...n, id: t(l.id)?.replace(/\W/g, '') || n.id, nome: t(l.nome) || '', form: t(l.form), mag: t(l.mag), ora: t(l.ora), man: t(l.man), terr: t(l.terr), ror: t(l.ror),
    cartas: (Array.isArray(l.cartas) ? l.cartas : []).filter(c => ix.D.cartas.includes(c)), regs, aux: ents(l.aux),
    geral: Number.isInteger(l.geral) && l.geral >= 0 && l.geral < Math.max(1, regs.length) ? l.geral : 0, mod: +l.mod || Date.now() };
}
function mudar(fn, anular) {
  anterior = JSON.stringify(atual); fn(atual); atual.mod = Date.now(); guardar(); editor();
  if (anular) aviso(anular, 'anular');
}

// ---------- avisos ----------
let rel;
function aviso(txt, acao) {
  const sitio = folha.open ? folha : document.body; sitio.append(AV);
  AV.innerHTML = `<div><span>${esc(txt)}</span>${acao ? `<button data-a="${acao}">Anular</button>` : ''}</div>`;
  clearTimeout(rel); rel = setTimeout(() => { AV.innerHTML = ''; }, acao ? 6000 : 2500);
}

// ---------- início ----------
function inicio() {
  atual = null; document.title = 'Muster: listas de Age of Sigmar';
  const l = [...listas].sort((a, b) => b.mod - a.mod);
  app.innerHTML = `<main class="inicio">
    <header><h1>Muster</h1><button class="b forte" data-a="nova">Nova lista</button></header>
    ${l.length ? `<ul class="listas">${l.map(x => {
      const r = R.resumo(ix, x), e = R.validar(ix, x).filter(m => m.t === 'erro').length;
      return `<li><button data-a="abrir" data-id="${esc(x.id)}"><b>${esc(x.nome || 'Lista sem nome')}</b><b class="num">${r.total} / ${x.limite}</b>
        <span class="suave">${esc(ix.f.get(x.f).n)}</span><span class="${e ? 'mau' : 'suave'}">${e ? (e === 1 ? '1 erro' : e + ' erros') : 'Legal'}</span></button></li>`;
    }).join('')}</ul>` : `<p class="vazio">Ainda não tens listas. Escolhe a fação e a app vai mostrando só as unidades que cabem em cada regimento.</p>`}
    <div class="rodape">
      <div class="linha-b"><button class="ligacao" data-a="backup">Guardar cópia de todas</button><button class="ligacao" data-a="importar">Abrir uma cópia</button></div>
      <span>As listas ficam guardadas só neste dispositivo. Para as passar a outro, abre a lista e usa Partilhar.</span>
      <span>Matched play, General's Handbook 2026-27. Pontos verificados a ${esc(dataPt(ix.D.versao.pontos))}. Armies of Renown ainda não incluídos.</span>
      <span>Dados: <a href="https://wahapedia.ru/aos4/" rel="noreferrer" target="_blank">powered by Wahapedia</a>. Projeto pessoal, sem ligação à Games Workshop.</span>
    </div></main>`;
}
const dataPt = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }); };

// ---------- editor ----------
const opcoes = (l, v, vazio) => `<option value="">${vazio}</option>` + l.map(x => `<option value="${esc(x[0])}"${x[0] === v ? ' selected' : ''}>${esc(x[0])}${x[1] ? ` (${x[1]} pts)` : ''}</option>`).join('')
  + (v && !l.some(x => x[0] === v) ? `<option selected value="${esc(v)}">${esc(v)} (já não existe)</option>` : '');

function linhaUnidade(e, reg, j, maus, chefe) {
  const u = ix.u.get(e.u), onde = `${reg}:${j ?? 'h'}`;
  if (!u) return `<button class="uni mau" data-a="detalhe" data-o="${onde}"><span class="nome">Unidade que já não existe</span></button>`;
  const n = u.t * (e.r ? 2 : 1), det = [n > 1 ? `${n} miniaturas${e.r ? ', reforçada' : ''}` : '', ...(e.m || []).map(m => m[1])].filter(Boolean);
  return `<button class="uni${chefe ? ' chefe' : ''}${maus.has(onde) ? ' mau' : ''}" data-a="detalhe" data-o="${onde}"><span class="nome">${esc(u.n)}</span><span class="num">${u.c || u.so ? R.custoUnidade(ix, e) : '?'}</span>${det.length ? `<small>${esc(det.join(' · '))}</small>` : ''}</button>`;
}

function editor() {
  const L = atual, F = ix.f.get(L.f), r = R.resumo(ix, L), ms = R.validar(ix, L), erros = ms.filter(m => m.t === 'erro');
  document.title = `${L.nome || 'Lista sem nome'} · Muster`;
  const maus = new Set(erros.filter(m => m.onde && (m.onde.e || m.onde.j !== undefined)).map(m => `${m.onde.reg}:${m.onde.heroi ? 'h' : m.onde.j}`));
  const seg = [...r.regs.map((p, i) => [p, CORES[i % 5]]), [r.aux + r.taxa + r.ror + r.melhorias + r.extra, '--s6']];
  const foco = document.activeElement?.closest?.('[data-k]')?.dataset.k, lado = $('.lado')?.scrollTop || 0;
  const W = R.entradas(L).some(x => ix.u.get(x.e.u)?.ks.has('WIZARD')), P = R.entradas(L).some(x => ix.u.get(x.e.u)?.ks.has('PRIEST'));
  const rr = L.ror && ix.ror.get(L.ror);
  app.innerHTML = `<header class="topo"><div>
    <div class="l1"><button class="b ico" data-a="inicio" data-k="volta" aria-label="Voltar às listas">←</button>
      <input id="nome" data-k="nome" value="${esc(L.nome)}" placeholder="Nome da lista" aria-label="Nome da lista" maxlength="80">
      <button class="b" data-a="partilhar" data-k="part">Partilhar</button><button class="b ico" data-a="menu" data-k="menu" aria-label="Mais opções">⋯</button></div>
    <div class="conta"><span><strong class="${r.resto < 0 ? 'passa' : ''}">${r.total}</strong> / ${L.limite} pts</span>
      <span class="num">${r.resto < 0 ? `${-r.resto} a mais` : `${r.resto} livres`}</span><span class="num">${r.drops} ${r.drops === 1 ? 'drop' : 'drops'}</span>
      <button class="estado ${erros.length ? 'mau' : 'bom'}" data-a="ver-estado">${erros.length ? (erros.length === 1 ? '1 erro' : erros.length + ' erros') : 'Lista legal'}</button></div>
    <div class="barra${r.resto < 0 ? ' passa' : ''}" aria-hidden="true">${seg.map(([p, c]) => `<i style="--c:var(${c});width:${p / Math.max(L.limite, r.total) * 100}%"></i>`).join('')}</div>
  </div></header>
  <div class="corpo"><main>
    <section class="sec"><h2>Regimentos</h2>
      ${L.regs.map((g, i) => `<article class="reg" style="--c:var(${CORES[i % 5]})"><header><h3>${L.geral === i ? 'Regimento do general' : 'Regimento ' + (i + 1)}</h3>
        ${L.geral === i ? '' : `<button class="b" data-a="general" data-i="${i}" data-k="g${i}">Tornar general</button>`}<span class="num">${r.regs[i]} pts</span></header>
        ${linhaUnidade(g.h, i, undefined, maus, true)}${g.us.map((e, j) => linhaUnidade(e, i, j, maus)).join('')}
        ${(() => { const o = R.ocupados(ix, g), mx = R.maxUnidades(L, i), ha = (ix.u.get(g.h.u)?.o || []).length;
          return ha ? `<button class="mais" data-a="juntar" data-i="${i}" data-k="j${i}">Juntar unidade (${o} de ${mx})</button>` : '<button class="mais" disabled>Este herói não leva unidades</button>'; })()}
      </article>`).join('')}
      <button class="b${L.regs.length ? '' : ' forte'}" data-a="novo-reg" data-k="nr"${L.regs.length >= 5 ? ' disabled' : ''}>${L.regs.length >= 5 ? 'Já tens 5 regimentos' : L.regs.length ? 'Novo regimento' : 'Escolher o primeiro herói'}</button>
    </section>
    <section class="sec"><h2>Unidades auxiliares</h2>
      ${L.aux.length ? `<article class="reg" style="--c:var(--s6)"><header><h3>Auxiliares</h3><span class="num">${r.aux} pts${r.taxa ? ` + ${r.taxa} de sobretaxa` : ''}</span></header>${L.aux.map((e, j) => linhaUnidade(e, -1, j, maus)).join('')}</article>` : ''}
      <button class="b" data-a="juntar" data-i="-1" data-k="j-1">Juntar auxiliar${L.aux.length ? ` (+${20 * L.aux.length} pts)` : ''}</button>
    </section>
    <section class="sec"><h2>Escolhas do exército</h2><div class="duas">
      ${sel_('form', 'Battle formation', opcoes(F.form, L.form, 'Por escolher'))}
      ${F.mag.length && (W || L.mag) ? sel_('mag', 'Spell lore', opcoes(F.mag, L.mag, 'Nenhuma')) : ''}
      ${F.ora.length && (P || L.ora) ? sel_('ora', 'Prayer lore', opcoes(F.ora, L.ora, 'Nenhuma')) : ''}
      ${W || P || L.man ? sel_('man', 'Manifestation lore', opcoes(R.manifestacoes(ix, L.f), L.man, 'Nenhuma')) : ''}
      ${F.terr.length ? sel_('terr', 'Terreno de fação', opcoes(F.terr, L.terr, 'Nenhum')) : ''}
      ${sel_('ror', 'Regiment of Renown', '<option value="">Nenhum</option>' + ix.D.ror.filter(x => x.f.includes(L.f) || x.id === L.ror).map(x => `<option value="${x.id}"${x.id === L.ror ? ' selected' : ''}>${esc(x.n)} (${x.c} pts)</option>`).join(''))}
      </div>${rr ? `<p class="suave">${esc(rr.n)} leva: ${esc(rr.comp.map(c => (c[1] > 1 ? c[1] + ' ' : '') + c[0]).join(', '))}. <a target="_blank" rel="noreferrer" href="https://wahapedia.ru/aos4/factions/${esc(rr.lk)}">Ver regras</a></p>` : ''}
      <fieldset><legend>Cartas de battle tactics (${L.cartas.length} de 2)</legend><div class="fichas">${ix.D.cartas.map(c => `<button data-a="carta" data-c="${esc(c)}" data-k="c${esc(c)}" aria-pressed="${L.cartas.includes(c)}">${esc(c)}</button>`).join('')}</div></fieldset>
    </section></main>
    <aside class="lado" id="estado" tabindex="-1"><section class="sec"><h2>Estado da lista</h2>
      ${erros.length ? '' : '<p class="certo">Cumpre as regras de composição.</p>'}
      ${ms.length ? `<ul class="msgs">${[...erros, ...ms.filter(m => m.t !== 'erro')].map(m => `<li class="${m.t}"><b>${m.t === 'erro' ? 'Erro:' : 'Atenção:'}</b> ${esc(m.msg)}</li>`).join('')}</ul>` : ''}
      <dl><dt>Regimentos</dt><dd class="num">${r.regs.reduce((a, b) => a + b, 0)}</dd>
        ${r.aux ? `<dt>Auxiliares</dt><dd class="num">${r.aux}</dd>` : ''}${r.taxa ? `<dt>Sobretaxa de auxiliares</dt><dd class="num">${r.taxa}</dd>` : ''}
        ${r.ror ? `<dt>Regiment of Renown</dt><dd class="num">${r.ror}</dd>` : ''}${r.melhorias ? `<dt>Melhorias</dt><dd class="num">${r.melhorias}</dd>` : ''}${r.extra ? `<dt>Formação, lores e terreno</dt><dd class="num">${r.extra}</dd>` : ''}
        <dt>Drops</dt><dd class="num">${r.drops}</dd></dl>
      ${r.pcExtra && !erros.length ? '<p class="suave">Com 50 pts ou mais por gastar, ganhas 1 command point extra na primeira ronda.</p>' : ''}
    </section></aside></div>`;
  if (foco) document.querySelector(`[data-k="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
  if ($('.lado')) $('.lado').scrollTop = lado;
}
const sel_ = (c, n, o) => `<label class="campo"><span>${n}</span><select data-campo="${c}" data-k="s${c}">${o}</select></label>`;

// ---------- folhas ----------
function abrir(tit, corpo, curta) {
  folha.className = curta ? 'curta' : '';
  folha.innerHTML = `<div class="folha-t"><h2 id="folha-titulo">${esc(tit)}</h2><button class="b" data-a="fechar">Fechar</button></div>${corpo}`;
  if (!folha.open) folha.showModal();
  if (AV.innerHTML) folha.append(AV);
}
// o evento chega atrasado: se entretanto abriu outra folha, não mexer
folha.addEventListener('close', () => { if (!folha.open) { sel = null; document.body.append(AV); } });
folha.addEventListener('click', e => { if (e.target === folha) folha.close(); });

function folhaNova() {
  abrir('Nova lista', `<div class="folha-c"><fieldset><legend>Pontos</legend><div class="fichas">${[2000, 1000].map(p => `<button data-a="limite-novo" data-p="${p}" aria-pressed="${p === 2000}">${p}</button>`).join('')}</div></fieldset>
    ${ALIANCAS.map(a => `<div class="grupo"><h3>${a}</h3><div class="faccoes">${ix.D.fac.filter(f => f.a === a).sort((x, y) => x.n.localeCompare(y.n)).map(f => `<button class="b" data-a="criar" data-f="${f.id}">${esc(f.n)}</button>`).join('')}</div></div>`).join('')}</div>`);
}

function folhaEscolher(reg) {
  sel = { tipo: 'escolher', reg, q: '', papel: '' };
  const h = reg >= 0 ? ix.u.get(atual.regs[reg].h.u) : null;
  const tipos = [...new Set(R.candidatos(ix, atual, reg).map(u => u.r))].sort();
  abrir(reg === 'heroi' ? 'Escolher herói' : reg < 0 ? 'Juntar auxiliar' : `Juntar a ${h.n}`, `<div class="filtros"><input class="procura" id="q" type="search" placeholder="Procurar por nome ou keyword" aria-label="Procurar" autocomplete="off">
    ${tipos.length > 1 ? `<div class="fichas">${['', ...tipos].map(t => `<button data-a="papel" data-p="${t}" aria-pressed="${!t}">${t || 'Todas'}</button>`).join('')}</div>` : ''}</div><ul class="escolha"></ul>`);
  preencher();
  if (matchMedia('(pointer: fine)').matches) $('#q').focus();
}
function preencher() {
  const { reg, q, papel } = sel, L = atual, resto = R.resumo(ix, L).resto;
  const t = q.toLowerCase().replace(/’/g, "'").trim(), nm = u => u.n.toLowerCase().replace(/’/g, "'");
  const c = R.candidatos(ix, L, reg).filter(u => (!papel || u.r === papel) && (!t || nm(u).includes(t) || u.k.some(k => k.toLowerCase().includes(t))))
    .map(u => ({ u, p: R.impedimento(ix, L, reg === 'heroi' ? -1 : reg, u.id) })).map(x => reg === 'heroi' && x.p === 'Tem acompanhantes obrigatórios' ? { ...x, p: null } : x)
    .sort((a, b) => (!!a.p - !!b.p) || a.u.n.localeCompare(b.u.n));
  $('.escolha').innerHTML = c.map(({ u, p }) => {
    const d = [u.r, u.t > 1 ? `${u.t} miniaturas` : '', u.leg ? 'Legends em junho de 2027' : ''].filter(Boolean).join(' · ');
    const caro = !p && u.c > resto ? `Passa o limite em ${u.c - resto} pts` : '';
    return `<li><button data-a="escolher" data-u="${u.id}"${p ? ' aria-disabled="true"' : ''}><b>${esc(u.n)}</b><span class="num">${u.c} pts</span><small>${esc(d)}${p || caro ? ` · <span class="porque">${esc(p || caro)}</span>` : ''}</small></button></li>`;
  }).join('') || '<li class="nada">Nenhuma unidade com essa procura.</li>';
}

const achar = o => { const [r, j] = o.split(':'), g = r === '-1' ? null : atual.regs[+r]; return { r: +r, j: j === 'h' ? 'h' : +j, e: g ? (j === 'h' ? g.h : g.us[+j]) : atual.aux[+j] }; };
function folhaDetalhe(o) {
  const x = achar(o), e = x.e; if (!e) return folha.close();
  sel = { tipo: 'detalhe', o };
  const u = ix.u.get(e.u);
  if (!u) return abrir('Unidade que já não existe', `<div class="folha-c"><p>Esta unidade saiu dos dados mais recentes.</p><button class="b perigo" data-a="remover">Remover</button></div>`, true);
  const tabs = ix.f.get(atual.f).tab.filter(t => R.podeReceber(u, t)), tipos = [...new Set(tabs.map(t => t.t))];
  const usadas = new Set(R.entradas(atual).flatMap(y => y.e === e ? [] : (y.e.m || []).map(m => m[0].split('|')[0])));
  const nomeT = { 'traço': 'Heroic trait', artefacto: 'Artefact of power' };
  const melhorias = tipos.map(t => {
    const m = (e.m || []).find(y => y[0].startsWith(t + '|')), varias = tabs.some(y => y.t === t && y.varias), presa = !varias && !m && usadas.has(t);
    return `<label class="campo"><span>${esc(nomeT[t] || t)}</span><select data-melhoria="${esc(t)}"${presa ? ' disabled' : ''}><option value="">${presa ? 'Já está noutra unidade' : 'Nenhuma'}</option>${tabs.filter(y => y.t === t).map(y => `<optgroup label="${esc(y.n)}${y.aq ? ' (Scourge of Aqshy)' : ''}">${y.i.map(i => `<option value="${esc(JSON.stringify([R.chaveTab(y), i[0]]))}"${m && m[0] === R.chaveTab(y) && m[1] === i[0] ? ' selected' : ''}>${esc(i[0])}${i[1] ? ` (${i[1]} pts)` : ''}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  }).join('');
  const F = ix.f.get(u.f), car = ['Move', 'Save', 'Control', 'Health', 'Ward'];
  const dup = !R.unico(u) && x.j !== 'h' && !R.impedimento(ix, atual, x.r, u.id);
  abrir(u.n, `<div class="folha-c"><div class="carac">${car.map((c, i) => `<div><b>${esc(u.s[i] || '-')}</b><span>${c}</span></div>`).join('')}</div>
    ${u.ref || e.r ? `<label class="liga"><input type="checkbox" data-reforco${e.r ? ' checked' : ''}> Reforçada: ${u.t * 2} miniaturas, ${u.c * 2} pts</label>` : ''}
    ${melhorias || (R.unico(u) ? '<p class="suave">As unidades UNIQUE não podem receber melhorias.</p>' : '')}
    ${u.w.length ? `<div class="rolo"><table><thead><tr><th>Arma</th><th>Alc.</th><th>Atk</th><th>Hit</th><th>Wnd</th><th>Rnd</th><th>Dmg</th></tr></thead><tbody>${u.w.map(w => `<tr><td>${esc(w[0])}${w[7] ? `<small>${esc(w[7])}</small>` : ''}</td>${w.slice(1, 7).map(v => `<td class="num">${esc(v || '-')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
    <p class="kws">${esc(u.k.join(', '))}${u.b ? `. Base: ${esc(u.b)}` : ''}</p>
    <div class="linha-b"><a class="b" target="_blank" rel="noreferrer" href="https://wahapedia.ru/aos4/factions/${esc(F.slug)}/${esc(u.l)}">Ver regras na Wahapedia</a>
    ${dup ? '<button class="b" data-a="duplicar">Juntar outra igual</button>' : ''}<button class="b perigo" data-a="remover">${x.j === 'h' ? 'Remover regimento' : 'Remover'}</button></div></div>`);
}

const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const linkDe = L => `${location.origin}${location.pathname}#l=${b64(JSON.stringify(L))}`;

function folhaPartilhar() {
  abrir('Partilhar lista', `<div class="folha-c"><pre>${esc(R.texto(ix, atual))}</pre><div class="linha-b"><button class="b forte" data-a="copiar-texto">Copiar texto</button><button class="b" data-a="copiar-link">Copiar link da lista</button></div>
    <p class="suave">O link leva uma cópia da lista para outro dispositivo. As mudanças feitas depois não passam de um para o outro.</p></div>`);
}
function folhaMenu() {
  abrir('Opções da lista', `<div class="folha-c"><fieldset><legend>Limite de pontos</legend><div class="fichas">${[2000, 1000].map(p => `<button data-a="limite" data-p="${p}" aria-pressed="${atual.limite === p}">${p}</button>`).join('')}</div></fieldset><br>
    <div class="linha-b"><button class="b" data-a="duplicar-lista">Duplicar lista</button><button class="b perigo" data-a="apagar-lista">Apagar lista</button></div></div>`, true);
}
async function copiar(t, msg) {
  try { await navigator.clipboard.writeText(t); aviso(msg); }
  catch { prompt('Copia daqui:', t); }
}

// ---------- ações ----------
let limiteNovo = 2000, apagada = null;
const ACOES = {
  inicio: () => { history.state?.l ? history.back() : (history.replaceState(null, '', location.pathname), inicio()); },
  nova: () => { limiteNovo = 2000; folhaNova(); },
  'limite-novo': b => { limiteNovo = +b.dataset.p; folha.querySelectorAll('[data-a=limite-novo]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  criar: b => { const l = R.novaLista(b.dataset.f, limiteNovo); l.nome = ix.f.get(l.f).n; listas.push(l); guardar(); folha.close(); irPara(l); },
  abrir: b => irPara(listas.find(l => l.id === b.dataset.id)),
  fechar: () => folha.close(),
  'novo-reg': () => folhaEscolher('heroi'),
  juntar: b => folhaEscolher(+b.dataset.i),
  papel: b => { sel.papel = b.dataset.p; folha.querySelectorAll('[data-a=papel]').forEach(x => x.setAttribute('aria-pressed', x === b)); preencher(); },
  escolher: b => {
    if (b.getAttribute('aria-disabled')) return;
    const u = ix.u.get(b.dataset.u), reg = sel.reg;
    mudar(L => {
      if (reg === 'heroi') {
        const us = R.obrigatorias(u).filter(l => l.u.length === 1).map(l => ({ u: l.u[0] }));
        L.regs.push({ h: { u: u.id }, us });
        const g = ix.u.get(L.regs[L.geral]?.h.u);
        if (u.ks.has('WARMASTER') && !g?.ks.has('WARMASTER')) L.geral = L.regs.length - 1;
      } else (reg < 0 ? L.aux : L.regs[reg].us).push({ u: u.id });
    });
    if (reg === 'heroi') folha.close(); else { const s = $('.escolha').scrollTop; preencher(); $('.escolha').scrollTop = s; aviso(`${u.n} na lista`, 'anular'); }
  },
  detalhe: b => folhaDetalhe(b.dataset.o),
  remover: () => {
    const x = achar(sel.o), n = ix.u.get(x.e.u)?.n || 'Unidade'; folha.close();
    mudar(L => {
      if (x.r < 0) L.aux.splice(x.j, 1);
      else if (x.j !== 'h') L.regs[x.r].us.splice(x.j, 1);
      else { L.regs.splice(x.r, 1); if (L.geral === x.r) { const w = L.regs.findIndex(g => ix.u.get(g.h.u)?.ks.has('WARMASTER')); L.geral = Math.max(0, w); } else if (L.geral > x.r) L.geral--; }
    }, `${n} saiu da lista`);
  },
  duplicar: () => { const x = achar(sel.o), c = { u: x.e.u, ...(x.e.r ? { r: 1 } : {}) }; folha.close(); mudar(L => (x.r < 0 ? L.aux : L.regs[x.r].us).splice(x.j + 1, 0, c), `${ix.u.get(c.u).n} na lista`); },
  general: b => mudar(L => { L.geral = +b.dataset.i; }),
  carta: b => {
    const c = b.dataset.c;
    if (!atual.cartas.includes(c) && atual.cartas.length >= 2) return aviso('Já escolheste 2. Tira uma primeiro.');
    mudar(L => { L.cartas = L.cartas.includes(c) ? L.cartas.filter(x => x !== c) : [...L.cartas, c]; });
  },
  'ver-estado': () => { $('#estado').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('#estado').focus({ preventScroll: true }); },
  partilhar: folhaPartilhar, menu: folhaMenu,
  'copiar-texto': () => copiar(R.texto(ix, atual), 'Texto copiado'),
  'copiar-link': () => copiar(linkDe(atual), 'Link copiado'),
  limite: b => { mudar(L => { L.limite = +b.dataset.p; }); folhaMenu(); },
  'duplicar-lista': () => { const l = { ...structuredClone(atual), id: R.novaLista(atual.f).id, nome: (atual.nome || 'Lista').slice(0, 70) + ' (cópia)', mod: Date.now() }; listas.push(l); guardar(); folha.close(); atual = l; history.replaceState({ l: l.id }, '', '#'+l.id); editor(); aviso('Estás agora na cópia'); },
  'apagar-lista': () => { apagada = atual; listas = listas.filter(l => l !== atual); guardar(); folha.close(); ACOES.inicio(); aviso('Lista apagada', 'repor'); },
  repor: () => { if (apagada) { listas.push(apagada); apagada = null; guardar(); inicio(); aviso('Lista reposta'); } },
  anular: () => {
    if (!anterior || !atual) return;
    const v = JSON.parse(anterior), i = listas.indexOf(atual); anterior = null; listas[i] = atual = v; guardar(); editor();
    if (sel?.tipo === 'escolher') preencher(); aviso('Anulado');
  },
  backup: () => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify({ muster: 1, listas }, null, 1)], { type: 'application/json' })), download: `muster-${new Date().toISOString().slice(0, 10)}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  importar: () => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    i.onchange = async () => {
      try {
        const n = JSON.parse(await i.files[0].text()).listas.map(sanear).filter(Boolean);
        const ids = new Set(listas.map(l => l.id)), novas = n.filter(l => !ids.has(l.id));
        listas.push(...novas); guardar(); inicio(); aviso(novas.length ? `${novas.length} ${novas.length === 1 ? 'lista aberta' : 'listas abertas'}` : 'Já tinhas todas estas listas');
      } catch { aviso('Esse ficheiro não é uma cópia do Muster.'); }
    };
    i.click();
  },
};
function irPara(l) { if (!l) return inicio(); atual = l; anterior = null; history.pushState({ l: l.id }, '', '#' + l.id); editor(); scrollTo(0, 0); }

document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && ACOES[b.dataset.a]) ACOES[b.dataset.a](b); });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { sel.q = e.target.value; preencher(); }
  if (e.target.id === 'nome') { atual.nome = e.target.value; atual.mod = Date.now(); guardar(); document.title = `${atual.nome || 'Lista sem nome'} · Muster`; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.campo) mudar(L => { L[t.dataset.campo] = t.value || null; });
  if ('reforco' in t.dataset) { const o = sel.o; mudar(() => { const x = achar(o).e; if (t.checked) x.r = 1; else delete x.r; }); folhaDetalhe(o); }
  if (t.dataset.melhoria) {
    const o = sel.o;
    mudar(() => { const x = achar(o).e; x.m = (x.m || []).filter(m => !m[0].startsWith(t.dataset.melhoria + '|')); if (t.value) x.m.push(JSON.parse(t.value)); if (!x.m.length) delete x.m; });
    folhaDetalhe(o);
  }
});

function rota() {
  if (folha.open) folha.close();
  const h = location.hash.slice(1);
  if (h.startsWith('l=')) {
    let l = null; try { l = sanear(JSON.parse(deb64(h.slice(2)))); } catch { /* link estragado */ }
    history.replaceState(null, '', location.pathname);
    if (!l) { inicio(); return aviso('Esse link não tem uma lista válida.'); }
    l.id = R.novaLista(l.f).id; l.mod = Date.now(); listas.push(l); guardar(); irPara(l); return aviso('Lista recebida e guardada aqui');
  }
  const l = listas.find(x => x.id === h);
  if (l) { atual = l; anterior = null; editor(); } else inicio();
}
addEventListener('popstate', rota);
addEventListener('hashchange', () => { if (location.hash.startsWith('#l=')) rota(); });
// outra janela mudou as listas
addEventListener('storage', e => { if (e.key === CHAVE) { listas = ler(); rota(); } });

try {
  const r = await fetch('dados.json'); if (!r.ok) throw Error(r.status);
  ix = R.indexar(await r.json()); listas = ler(); rota();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.();
} catch (e) {
  console.error(e);
  app.innerHTML = '<p class="espera">Não consegui carregar os dados. Verifica a ligação e volta a abrir a página.</p>';
}
