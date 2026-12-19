// Peças de ecrã partilhadas. Só devolvem texto HTML.
import * as T from './textos.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  volta: 'M15 5l-7 7 7 7', seta: 'M9 5l7 7-7 7', mais: 'M12 5v14M5 12h14', menu: 'M5 12h.01M12 12h.01M19 12h.01', fechar: 'M6 6l12 12M18 6L6 18',
  certo: 'M5 13l4 4L19 7', espadas: 'M4 4l11 11M20 4L9 15M4 20l3-3M20 20l-3-3M5.5 14.5l4 4M18.5 14.5l-4 4', partilhar: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  troca: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
  lupa: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM20 20l-4.6-4.6', livro: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13', coroa: 'M4 8l4 4 4-7 4 7 4-4-2 10H6z',
};
export const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"${n === 'menu' ? ' stroke-width="3"' : ''}/></svg>`;
export const bIc = (n, rot, a, x = '') => `<button class="ic" data-a="${a}" aria-label="${esc(rot)}" ${x}>${ic(n)}</button>`;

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

const COR = new Set(['heroi', 'movimento', 'tiro', 'investida', 'combate', 'fim', 'defesa']);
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

export function armas(w) {
  return w.length ? `<div>${w.map(a => `<div class="arma"><b>${esc(a[0])}${a[1] ? `<small>${esc(a[1])}</small>` : ''}</b><dl>${['Atk', 'Hit', 'Wnd', 'Rnd', 'Dmg'].map((c, i) => `<div><dt>${c}</dt><dd>${esc(a[i + 2] || '-')}</dd></div>`).join('')}</dl>${a[7] ? `<p>${esc(a[7])}</p>` : ''}</div>`).join('')}</div>` : '';
}
export const caracteristicas = (s, controlo = 'Control') => `<div class="car">${['Move', 'Save', controlo, 'Health', 'Ward'].map((c, i) => `<div><b>${esc(s[i] || '-')}</b><span>${c}</span></div>`).join('')}</div>`;
export const avisoTextos = () => T.tem() ? '' : `<div class="nota"><span><b>The rules text is not on this device yet.</b> Load the file <b>regras-muster.json</b> once and it stays saved, even offline.</span><button class="b f" data-a="carregar-regras">Load rules</button></div>`;

export function warscroll(ix, u, extra = []) {
  return caracteristicas(u.s) + armas(u.w) + (u.h?.length || extra.length ? avisoTextos() + `<div>${[...(u.h || []), ...extra].map(i => habilidade(ix, i, { liga: ligaUnidade(ix, u) })).join('')}</div>` : '')
    + `<p class="mut">${esc(u.k.join(', '))}${u.b ? `. Base: ${esc(u.b)}` : ''}</p>`;
}
