// Listas sugeridas: previsão do meta por fação e listas por estilo. Os dados vêm de sugestoes.json, feito por ferramentas/meta.
import * as R from './regras.js';
import { esc, ic, bIc, CORES } from './ui.js';

let S = null;
export async function carregar() { if (S) return S; const r = await fetch('sugestoes.json'); if (!r.ok) throw Error(r.status); return S = await r.json(); }
export const tem = () => !!S;
/** Que battle tactics se levam em torneio, no geral e nesta fação. */
export const uso = f => S?.cartas && { geral: S.cartas.geral, fac: S.cartas.fac[f]?.c || null, n: S.cartas.fac[f]?.n || 0 };
export const lista = (f, i) => S?.fac[f]?.[i];
const ESTILO = { monstros: ['Monster mash', 'Poucas peças, grandes e fortes'], herois: ['Hero hammer', 'Muitos heróis a trabalhar em conjunto'], mista: ['Mista', 'Um pouco de tudo'], infantaria: ['Infantaria', 'Muitos corpos para ocupar a mesa'], cavalaria: ['Cavalaria', 'Rápida e com bons charges'], tiro: ['Tiro e artilharia', 'Dano à distância'] };
const CONF = [['Aposta', 'Quase ninguém a jogou. É a minha leitura dos números.'], ['Com sinais', 'Já apareceu em torneios, mas poucas vezes.'], ['Comprovada', 'Estilo jogado por várias pessoas em torneios.']];
const sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
const topo = (t, a) => `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Voltar', a)}<h1 class="tit">${esc(t)}</h1></div></div></header>`;
const dia = s => { const d = new Date(s + 'T12:00'); return isNaN(d) ? s : d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' }); };
const vai = m => m.ef >= 1 ? ['Sobe', 'bom'] : m.ef <= -1 ? ['Desce', 'mau'] : ['Igual', ''];
const FONTES = `<p>Fontes: <a href="https://www.thegeneralshub.com/en/age-of-sigmar-2026-world-championships-lists/" target="_blank" rel="noreferrer">The Generals Hub</a> (listas e resultados) e <a href="https://woehammer.com/2026/12/16/december-2026-age-of-sigmar-battlescroll-review/" target="_blank" rel="noreferrer">Woehammer</a> (vitórias por fação).</p>`;

export function inicio(ix) {
  if (!S) return `${topo('Listas sugeridas', 'sg-sair')}<main class="col editor"><p class="mut">A abrir as listas…</p></main>`;
  const l = ix.D.fac.map(f => ({ f, m: S.meta[f.id], n: S.fac[f.id]?.length || 0 })).filter(x => x.n).sort((a, b) => b.m.v - a.m.v);
  return `${topo('Listas sugeridas', 'sg-sair')}<main class="col editor">
    <p class="mut">Previsão para janeiro, com os pontos de ${esc(dia(S.pontos))}. Parte de ${S.listas} listas de torneio, ${S.mundial} delas do Worlds 2026. Escolhe uma fação.</p>
    ${sec('Por onde anda o meta', `<div class="grupo">${l.map(({ f, m, n }) => { const v = vai(m); return `<button class="linha fac" style="--f:${CORES[f.id]}" data-a="sg-fac" data-f="${f.id}" data-k="sg${f.id}"><i></i><span><b>${esc(f.n)}</b><small>${n} ${n === 1 ? 'lista' : 'listas'}</small></span><span class="n">${Math.round(m.v)}%<small class="${v[1]}">${v[0]}</small></span>${ic('seta')}</button>`; }).join('')}</div><p class="mut nt">Vitórias esperadas em torneio. "Sobe" e "Desce" comparam com a época de setembro a dezembro. É uma estimativa: entre duas fações separadas por 2 ou 3 pontos não há diferença segura.</p>`)}
    ${sec('Como isto é feito', `<div class="grupo cruz"><p>Cada unidade recebe uma nota conforme o que os jogadores levam e ganham, o que mudou nos pontos e nas regras em dezembro, e os números do perfil. Depois a app procura listas legais com boa nota em cada estilo, sem copiar nenhuma lista real.</p><p>Testei a nota em listas do Worlds que ela não tinha visto. As do melhor quarto ganharam cerca de 3 pontos percentuais acima da média da fação e as do pior quarto cerca de 3 abaixo. Ajuda, mas quem joga conta muito mais do que a lista.</p>${FONTES}</div>`)}</main>`;
}
const linhaU = (ix, e) => { const u = ix.u.get(e.u); return `${esc(u.n)}${u.t * (e.r ? 2 : 1) > 1 ? ` <small class="mut">×${u.t * (e.r ? 2 : 1)}</small>` : ''}${e.m ? ` <small class="mut">${e.m.map(m => esc(m[1])).join(', ')}</small>` : ''}`; };
const nomeF = (ix, f) => esc(ix.f.get(f)?.n || f);

function cartao(ix, x, i, aberta) {
  const L = x.L, A = L.aor && ix.f.get(L.f).aor.find(a => a.id === L.aor), c = CONF[x.conf], ror = L.ror && ix.ror.get(L.ror), lores = [L.mag, L.ora, L.man].filter(Boolean), o = L.regs.map((_, k) => k).sort((a, b) => (b === L.geral) - (a === L.geral));
  return `<article class="grupo sug"><div class="cruz"><b>${esc(A ? A.n : L.form || 'Lista')}</b><p class="mut">${A ? 'Army of Renown' : 'Battle formation'}, ${x.pts} pts, ${L.regs.length + L.aux.length + (ror ? 1 : 0)} drops</p><p class="selos"><span class="c${x.conf}" title="${c[1]}">${c[0]}</span>${x.eq ? '<span>Mais para equipas</span>' : ''}</p></div>
    <div class="cruz">${o.map(k => `<p class="reg"><b>${linhaU(ix, L.regs[k].h)}</b>${k === L.geral ? ' <small class="mut">general</small>' : ''}${L.regs[k].us.map(e => `<span>${linhaU(ix, e)}</span>`).join('')}</p>`).join('')}${ror ? `<p class="reg"><b>${esc(ror.n)}</b> <small class="mut">Regiment of Renown</small></p>` : ''}</div>
    <details data-d="sg${i}"${aberta ? ' open' : ''}><summary><span>Porquê esta lista</span>${ic('seta')}</summary><div class="cruz">
      ${x.p.map(p => `<p>${esc(p)}</p>`).join('')}<p>${x.papeis.map(esc).join(' ')}</p>
      <p>Em dano, sai-se melhor do que as outras contra ${x.forte.map(f => nomeF(ix, f)).join(' e ')}, e pior contra ${x.fraco.map(f => nomeF(ix, f)).join(' e ')}.</p>
      <p>Melhor battleplan: ${esc(x.plano[0])}. Pior: ${esc(x.plano[1])}.</p>
      ${x.visto ? `<p>${x.visto[0] === 1 ? 'Vi 1 lista' : `Vi ${x.visto[0]} listas`} deste estilo, com ${x.visto[1]}% de vitórias${x.visto[2] ? `. A melhor no Worlds ficou em ${x.visto[2]}.º` : ''}.</p>` : '<p>Não encontrei listas deste estilo nos torneios que tenho.</p>'}
      ${x.par && x.par.c >= 40 ? `<p>A lista real mais parecida tem ${x.par.c}% dos pontos em comum e fez ${x.par.r[0]}-${x.par.r[2]}${x.par.r[1] ? ` com ${x.par.r[1]} ${x.par.r[1] === 1 ? 'empate' : 'empates'}` : ''} em ${esc(x.par.ev)}, ${x.par.pos}.º lugar.</p>` : ''}
      ${x.eq ? '<p>É uma lista de extremos: muito boa contra uns e fraca contra outros. Rende mais em equipas, onde se escolhe o adversário.</p>' : ''}
      <p class="mut">${[lores.length ? `Lores: ${lores.map(esc).join(', ')}.` : '', L.terr ? `Terreno: ${esc(L.terr)}.` : '', L.cartas.length ? `Cartas: ${L.cartas.map(esc).join(' e ')}.` : ''].filter(Boolean).join(' ')}</p></div></details>
    <div class="cruz"><button class="b f l" data-a="sg-usar" data-i="${i}">Abrir nas minhas listas</button></div></article>`;
}

export function facao(ix, f, abertos = {}) {
  const F = ix.f.get(f), l = S?.fac[f]; if (!l) return inicio(ix); const m = S.meta[f], v = vai(m), est = Object.keys(ESTILO).map(e => [e, l.map((x, i) => [x, i]).filter(([x]) => x.e === e)]).filter(x => x[1].length).sort((a, b) => Math.max(...b[1].map(y => y[0].conf * 10 + y[0].nota)) - Math.max(...a[1].map(y => y[0].conf * 10 + y[0].nota)));
  return `${topo(F.n, 'sg-volta')}<main class="col editor">
    <div class="grupo cruz"><p class="nota-mu ${v[1]}">Cerca de ${Math.round(m.v)}% de vitórias. ${v[0]}.</p><p>${m.dif < 0 ? `As listas típicas ficaram ${-m.dif} pts mais baratas em dezembro.` : m.dif > 0 ? `As listas típicas ficaram ${m.dif} pts mais caras em dezembro.` : f === 'SN' ? 'Tem Battletome novo, por isso os resultados antigos dizem pouco.' : 'As listas típicas custam o mesmo do que em outubro.'} ${m.n < 12 ? `Só encontrei ${m.n} listas desta fação, por isso confia menos nestas sugestões.` : `Baseado em ${m.n} listas desta fação.`}</p></div>
    ${est.length > 2 ? `<nav class="acoes" aria-label="Estilos">${est.map(([e]) => `<button class="tira" style="background:var(--card)" data-a="sg-ir" data-e="${e}">${ESTILO[e][0]}</button>`).join('')}</nav>` : ''}
    ${est.map(([e, xs]) => `<div id="es-${e}">${sec(ESTILO[e][0], xs.sort((a, b) => b[0].conf - a[0].conf || b[0].nota - a[0].nota).map(([x, i]) => cartao(ix, x, i, abertos[`sg${i}`])).join(''), ESTILO[e][1])}</div>`).join('')}
    <div class="rodape"><p><b>Comprovada:</b> ${CONF[2][1].toLowerCase()} <b>Com sinais:</b> ${CONF[1][1].toLowerCase()} <b>Aposta:</b> ${CONF[0][1].toLowerCase()}</p>${FONTES}</div></main>`;
}
/** Lista pronta a guardar nas do jogador. */
export function usar(ix, f, i) { const x = lista(f, i), L = { ...R.novaLista(f), ...JSON.parse(JSON.stringify(x.L)) }, A = L.aor && ix.f.get(f).aor.find(a => a.id === L.aor); L.nome = `${A ? A.n : ESTILO[x.e][0]} (sugerida)`; return L; }
