// Peças comuns ao previsor de listas. Corre com o jsc do macOS, não faz parte da app publicada.
import * as R from '../../docs/js/regras.js';
import * as X from '../../docs/js/dano.js';
import * as P from '../../docs/js/planos.js';
import { importar, nm } from '../../docs/js/importar.js';
export const D = JSON.parse(readFile('docs/dados.json')), ix = R.indexar(D);
/** Primeiro dia de torneios com os pontos atuais. Mudar quando sair uma atualização de pontos. */
export const PONTOS_NOVOS = '2026-12-20';
export const nf = { ...Object.fromEntries(D.fac.map(f => [nm(f.n), f.id])), fyreslayers: 'KH' };
/** Listas de torneio já montadas, com peso: o Worlds conta tudo, os relatórios semanais só mostram o topo e valem menos. */
export function torneios() {
  return JSON.parse(readFile('dados/meta/listas.json')).map(x => {
    const f = nf[nm(x.f)], r = f && importar(ix, x.t, f); if (!r || r.L.f !== f) return null;
    if (f === 'SN') { const a = x.t.match(/(\w+) (?:Starhost|Warhost)/); r.L.form = { Thunderquake: 'Thunderquake Warhost', Sunclaw: 'Brightfang Warhost', Shadowstrike: 'Shadowstrike Warhost', Fangs: 'Brightfang Warhost' }[a?.[1]] || r.L.form; } const [w, d, l] = x.r, n = w + d + l, er = R.validar(ix, r.L).filter(m => m.t === 'erro' && !/Passas o limite|Great Plan|regimento|Regimento/.test(m.msg)).length;
    if (!n || er > 1) return null; const mundial = x.ev === 'Worlds 2026';
    return { f, L: r.L, w, d, l, n, taxa: (w + d / 2 + 1.5) / (n + 3), mundial, eq: !!x.eq, pos: x.pos, ev: x.ev, dia: x.d, nova: x.d >= PONTOS_NOVOS, peso: (mundial ? 1 : .45) * (x.d >= PONTOS_NOVOS ? 3 : 1) * (.4 + (w + d / 2) / n) };
  }).filter(Boolean);
}
const alvos = ['Chaos Warriors', 'Liberators', 'Spirit of Durthu', 'Gluttons', 'Dreadscythe Harridans', 'Stormfiends', 'Varanguard'].map(n => D.u.find(u => u.n === n));
const mem = new Map();
/** Números de uma unidade: dano por 100 pts contra alvos típicos, vida efetiva, control, tiro. */
export function ficha(u) {
  if (mem.has(u.id)) return mem.get(u.id); const c = Math.max(40, u.c || 100);
  const f = (ph, carga) => X.temFase(u, ph) ? alvos.reduce((s, a) => s + Math.min(a.c, Math.max(...(u.alt || [0]).map((_, alt) => { const r = X.calcular({ u, carga, alt }, { u: a }, ph); return r.pmf.reduce((t, p, i) => t + p * i, 0) / r.max * a.c; }))), 0) / alvos.length : 0;
  const cb = f('combate', 1), ti = f('tiro', 0), m = P.medir(u); const r = { cb: cb / c * 100, ti: ti / c * 100, vida: m.vida / c * 100, ctl: m.ctl / c * 100, mv: m.mv, atira: ti > cb * .8 && ti > 0 };
  mem.set(u.id, r); return r;
}
/** Partes da lista por tipo, em pontos. */
export function perfil(L) {
  const es = R.entradas(L).map(x => ({ u: ix.u.get(x.e.u), c: R.custoUnidade(ix, x.e) })), t = es.reduce((s, x) => s + x.c, 0) || 1, p = f => es.reduce((s, x) => s + (f(x.u) ? x.c : 0), 0) / t, k = (u, n) => u.ks.has(n);
  return { mon: p(u => k(u, 'MONSTER')), her: p(u => k(u, 'HERO')), nh: es.filter(x => k(x.u, 'HERO')).length, hp: p(u => k(u, 'HERO') && !k(u, 'MONSTER')), inf: p(u => k(u, 'INFANTRY') && !k(u, 'HERO')), cav: p(u => k(u, 'CAVALRY')), tiro: p(u => ficha(u).atira), maq: p(u => k(u, 'WAR MACHINE')), bes: p(u => k(u, 'BEAST')), n: es.length, mini: es.reduce((s, x) => s + x.u.t * Math.round(x.c / Math.max(1, x.u.c || 1)), 0) };
}
export const ESTILOS = {
  monstros: ['Monster mash', p => p.mon >= .5, p => p.mon], /* quase só heróis na mesa, e não os que são MONSTER */ herois: ['Hero hammer', p => p.her >= .8 && p.nh >= 5 && p.mon < .5, p => Math.min(p.her, p.nh / 5, 1.3 - p.mon) * .9],
  tiro: ['Tiro e artilharia', p => p.tiro + p.maq * .5 >= .4, p => p.tiro + p.maq * .5], cavalaria: ['Cavalaria', p => p.cav >= .5, p => p.cav], infantaria: ['Infantaria em massa', p => p.inf >= .62 && p.mon < .3, p => p.inf], mista: ['Mista', () => true, () => .5],
};
export const estilosDe = L => { const p = perfil(L), r = Object.entries(ESTILOS).filter(([k, e]) => k !== 'mista' && e[1](p)).map(([k]) => k); return r.length ? r : ['mista']; };
