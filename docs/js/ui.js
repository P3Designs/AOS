// Peças de ecrã partilhadas. Só devolvem texto HTML.
import * as T from './textos.js';
import { emb, marca } from './emblemas.js';
export { emb, marca };

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  volta: 'M15 5l-7 7 7 7', seta: 'M9 5l7 7-7 7', mais: 'M12 5v14M5 12h14', menu: 'M5 12h.01M12 12h.01M19 12h.01', fechar: 'M6 6l12 12M18 6L6 18',
  certo: 'M5 13l4 4L19 7', espadas: 'M4 4l11 11M20 4L9 15M4 20l3-3M20 20l-3-3M5.5 14.5l4 4M18.5 14.5l-4 4', partilhar: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  troca: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
  lupa: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.6-4.6', livro: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13', baixo: 'M6 9l6 6 6-6', camadas: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', escudo: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z', taca: 'M7 4h10v6a5 5 0 01-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 15v5M8 20h8', alvo: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z', lista: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', estrela: 'M12 4l2.500 5.200 5.500.700-4 3.900 1 5.600-5-2.700-5 2.700 1-5.600-4-3.900 5.500-.700z', dado: 'M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM9 9h.01M15 15h.01M15 9h.01M9 15h.01',
  opcoes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 100-4 2 2 0 000 4zM9 19a2 2 0 100-4 2 2 0 000 4z', arco: 'M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v6M12 16v6M2 12h6M16 12h6',
  pega: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', coroa: 'M4 8l4 4 4-7 4 7 4-4-2 10H6z', mover: 'M4 12h15M13 6l6 6-6 6', raio: 'M13 3L5 14h6l-1 7 8-11h-6z', bandeira: 'M6 21V4M6 5h12l-3 4 3 4H6', aviso: 'M12 8v5M12 16.5h.01M12 21a9 9 0 100-18 9 9 0 000 18z',
  balao: 'M4 5h16v11H10l-5 4v-4H4z',
  vida: 'M12 20C5 15 3 11.5 3 8.5A4.5 4.5 0 0112 7a4.5 4.5 0 019 1.5c0 3-2 6.5-9 11.5z', colar: 'M9 4h6v3H9zM9 5H6v15h12V5h-3M9 12h6M9 16h4', pergaminho: 'M7 4h11v13a3 3 0 01-3 3H6a3 3 0 003-3V4a2 2 0 00-4 0v3h4M12 9h3M12 13h3', mapa: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', chama: 'M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-8z', pessoas: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 2-6 6-6s6 2 6 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3 2.5 3 5.5',
};
export const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"${n === 'menu' || n === 'pega' ? ' stroke-width="3"' : ''}/></svg>`;
export const bIc = (n, rot, a, x = '') => `<button class="ic" data-a="${a}" aria-label="${esc(rot)}" ${x}>${ic(n)}</button>`;

/** Topo de um ecrã interior: a cor da fação com o emblema por trás. */
export const topo = (t, a, { f, sub, dir = '', gr } = {}) => `<header class="faixa">${f ? emb(f) : marca()}<div class="col"><div class="topo">${bIc('volta', 'Back', a)}${gr ? '<span style="flex:1"></span>' : `<h1 class="tit">${esc(t)}</h1>`}${dir}</div>${gr ? `<h1 class="gr">${esc(t)}</h1>` : ''}${sub ? `<p class="sb">${sub}</p>` : ''}</div></header>`;
/** Topo dos ecrãs principais, os da barra de baixo. */
export const raizTopo = (t, dir = '') => `<header class="raiz-t"><h1>${t}</h1>${dir}</header>`;
export const tile = f => `<i class="tile" style="--f:${CORES[f]}">${emb(f)}</i>`;

/** Cor de cada fação, escura o suficiente para texto branco por cima. */
export const CORES = { CoS: '#1d4f86', DoK: '#83183a', ID: '#0c6670', KH: '#944410', KO: '#7a5c0a', LRL: '#2f68a8', SE: '#1c3f8f', SN: '#0a7063', SY: '#3a6d22',
  BoK: '#a01519', DoT: '#1d55b5', HS: '#93298a', HoH: '#8a3b12', MoN: '#5b6614', ST: '#35663a', StD: '#41305f', FE: '#6d2c40', NT: '#186b62', OB: '#655f45', SG: '#651336',
  GG: '#7f6100', IJ: '#95590a', KB: '#416127', OM: '#7c4124', SoB: '#69523a' };

/** Texto de regras: ** para destaque e • para listas. */
export function formatar(t) {
  const o = []; let lista = false;
  // a fonte cola a frase que vem a seguir a uma lista ao último ponto dela
  t = String(t).replace(/^(• .*?[.!?])(?=[A-Z][a-z])/gm, '$1\n').replace(/^(• .*?[A-Z]{3,})(?=(?:The|For|If|Until|This|Then|You|In|Designer) )/gm, '$1\n');
  for (const l of esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n')) {
    const item = l.startsWith('• ');
    if (item !== lista) { o.push(item ? '<ul>' : '</ul>'); lista = item; }
    if (l.trim()) o.push(item ? `<li>${l.slice(2)}</li>` : `<p>${l}</p>`);
  }
  return o.join('') + (lista ? '</ul>' : '');
}

/** Move, Save, Health e Ward em pequeno, para ver uma unidade sem a abrir. */
export const mini = u => `<span class="st">${[['mover', 'Move', u.s[0]], ['escudo', 'Save', u.s[1] + (u.s[4] && u.s[4] !== '-' ? ` / ${u.s[4]}` : '')], ['vida', 'Health', u.s[3]], ['bandeira', 'Control', u.s[2]]].filter(x => x[2] && x[2] !== '-').map(([i, n, v]) => `<span title="${n}">${ic(i)}${esc(v)}</span>`).join('')}</span>`;
/** Tipo para agrupar: qualquer HERO conta como herói, mesmo a cavalo ou num monstro. */
export const papel = u => u.ks?.has('HERO') ? 'Hero' : u.r;
/** Etiquetas curtas: tipo e níveis de feiticeiro ou sacerdote. */
export const marcas = u => [u.ks?.has('UNIQUE') ? 'Unique' : '', ...u.k.filter(k => /^(WIZARD|PRIEST|WARD|FLY|WARMASTER)/.test(k)).map(k => k[0] + k.slice(1).toLowerCase())].filter(Boolean);

export const COR = new Set(['heroi', 'movimento', 'tiro', 'investida', 'combate', 'fim', 'defesa']);
/** Só o texto oficial, com o momento por inteiro e as keywords. */
export function textoHab(ix, id, liga) {
  const h = ix.D.hab[id], t = T.texto(id);
  return `<p class="qd">${esc(h[1])}</p>${t ? formatar(t) : `<p class="mut">${T.tem() ? 'No text in this rules file.' : 'Rules text not loaded.'}${liga ? ` <a href="${esc(liga)}" target="_blank" rel="noreferrer">View on Wahapedia</a>` : ''}</p>`}${h[4] ? `<p class="kw">${esc(h[4])}</p>` : ''}`;
}
/** Cartão de uma habilidade. usar: {chave, n, max} mostra o botão de marcar. */
export function habilidade(ix, id, { usar, de, liga } = {}) {
  const h = ix.D.hab[id]; if (!h) return '';
  const t = T.texto(id), gasta = usar && usar.n >= usar.max;
  return `<article class="hab${gasta ? ' usada' : ''}" style="--p:var(--${COR.has(h[2]) ? h[2] : 'geral'})"><header><span>${esc(h[1])}</span>${h[3] ? `<b aria-label="Value ${esc(h[3])}">${esc(h[3])}</b>` : ''}</header>
    <div class="co"><h3>${esc(h[0])}</h3>${de ? `<p class="mut">${esc(de)}</p>` : ''}${t ? formatar(t) : `<p class="mut">${T.tem() ? 'No text in this rules file.' : 'Rules text not loaded.'}${liga ? ` <a href="${esc(liga)}" target="_blank" rel="noreferrer">View on Wahapedia</a>` : ''}</p>`}
    ${h[4] ? `<p class="kw">${esc(h[4])}</p>` : ''}${usar ? `<button class="usar" data-a="usar" data-c="${esc(usar.chave)}" data-m="${usar.max}" aria-pressed="${gasta}">${ic('certo')}${usar.max > 1 ? `Used ${usar.n} of ${usar.max}` : gasta ? 'Used' : 'Mark as used'}</button>` : ''}</div></article>`;
}

/** Botão de uma habilidade com o texto oficial por baixo. p vem de efeitos.js; x: atributos da caixa. */
export function ligarHab(ix, p, x, liga) {
  const id = p.id.split('~')[0], t = T.texto(id);
  return `<div class="troca-hab"><label class="troca"><span><b>${esc(p.n)}</b><small>${esc([p.quando, p.nota].filter(Boolean).join(' · '))}</small></span><input type="checkbox" ${x} data-i="${p.id}"${p.on ? ' checked' : ''}></label><div class="oficial">${t ? formatar(t) : `<p>${T.tem() ? 'No text in this rules file.' : 'Rules text not loaded.'}${liga ? ` <a href="${esc(liga)}" target="_blank" rel="noreferrer">View on Wahapedia</a>` : ''}</p>`}${p.valor ? `<p class="mut">Value used in the calculator: ${esc(p.valor)}.</p>` : ''}</div></div>`;
}
/** Texto oficial de uma habilidade comum (comandos e ações base), pelo nome. */
export function oficial(ix, nome) {
  const id = [...ix.D.core.comandos, ...ix.D.core.base].find(i => ix.D.hab[i][0].toLowerCase() === nome.toLowerCase()), t = id && T.texto(id); return t ? `<div class="oficial">${formatar(t)}</div>` : '';
}

export const WAHA = 'https://wahapedia.ru/aos4/';
export const ligaUnidade = (ix, u) => `${WAHA}factions/${ix.f.get(u.f).slug}/${u.l}`;

/** Armas em tabela: uma linha por arma, as habilidades da arma por baixo do nome. */
export const tabelaArmas = w => w.length ? `<table class="ta"><thead><tr><th>${w.every(a => a[1]) ? 'Ranged' : w.some(a => a[1]) ? 'Weapon' : 'Melee'}</th>${['Atk', 'Hit', 'Wnd', 'Rnd', 'Dmg'].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${w.map(a => `<tr><td><b>${esc(a[0])}${a[1] ? ` <span class="n">${esc(a[1])}</span>` : ''}</b>${a[7] ? `<small>${esc(a[7])}</small>` : ''}</td>${a.slice(2, 7).map(v => `<td>${esc(v || '-')}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
export const armas = w => w.length ? `<div class="grupo">${tabelaArmas(w.filter(a => a[1]))}${tabelaArmas(w.filter(a => !a[1]))}</div>` : '';
/** Barra de baixo com os quatro sítios principais da app. */
export const navegar = k => `<nav class="bb raiz" aria-label="Main"><div class="col">${[['listas', 'Lists', 'lista'], ['sugestoes', 'Suggested', 'estrela'], ['regras', 'Rules', 'livro'], ['dano', 'Damage', 'dado'], ['partidas', 'Games', 'taca']].map(([a, n, i]) => `<button class="bn" data-a="aba" data-v="${a}"${a === k ? ' aria-current="page"' : ''}>${ic(i)}<span>${n}</span></button>`).join('')}</div></nav>`;
export const caracteristicas = (s, controlo = 'Control') => `<div class="car">${['Move', 'Save', controlo, 'Health', 'Ward'].map((c, i) => `<div${s[i] && s[i] !== '-' ? '' : ' class="nada"'}><b>${esc(s[i] || '-')}</b><span>${c}</span></div>`).join('')}</div>`;
export const avisoTextos = () => T.tem() ? '' : `<div class="nota"><span><b>The rules text is not on this device yet.</b> Open the team invite link once, or type the team code, and the rules come by themselves.</span><button class="b f" data-a="equipa">Enter team code</button></div>`;

export function warscroll(ix, u, extra = [], cab = true) {
  return (cab ? `<div class="wt">${tile(u.f)}<div class="tags">${u.c ? `<span class="p">${u.c} pts</span>` : ''}<span>${papel(u) !== u.r ? 'Hero, ' : ''}${esc(u.r)}${u.t > 1 ? ` ×${u.t}` : ''}</span>${marcas(u).map(x => `<span>${esc(x)}</span>`).join('')}${u.leg ? '<span class="x">Legends in June 2027</span>' : ''}</div></div>` : '')
    + caracteristicas(u.s) + armas(u.w) + (u.h?.length || extra.length ? avisoTextos() + `<div>${[...(u.h || []), ...extra].map(i => habilidade(ix, i, { liga: ligaUnidade(ix, u) })).join('')}</div>` : '')
    + `<p class="kws">${esc(u.k.join(', '))}${u.b ? `. Base: ${esc(u.b)}` : ''}</p>`;
}
