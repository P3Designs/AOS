// Habilidades em números: diz que efeitos contam para uma unidade, e junta-os para a calculadora.
// Os números vêm de ferramentas/efeitos.py. As fações sem tabela não mudam nada nas contas.
import * as R from './regras.js';

const nm = s => s.replace(/’/g, "'").toLowerCase();
export const tem = (ix, f) => !!ix.D.ef?.[f];
/** Códigos das melhorias de uma unidade da lista. */
export const melhorias = (ix, L, e) => (e.m || []).flatMap(m => R.tabela(ix, L, m[0])?.i.find(y => y[0] === m[1])?.[2] || []);
/** Health a mais que as melhorias dão a cada miniatura. */
export const vida = (ix, u, ids) => (ids || []).reduce((s, i) => s + (ix.D.ef?.[u.f]?.h[i] || []).reduce((z, x) => z + (x.e.vida || 0), 0), 0);
/** O que uma lista tem e que conta: regras em vigor e unidades. us: unidades simples de matchup.js. */
export function contexto(ix, L, us) {
  if (!L.f || !ix.f.has(L.f)) return null;
  const F = R.base(ix, L), de = (l, n) => l?.find(x => x[0] === n)?.[2] || [], H = ix.D.ef?.[L.f]?.h || {};
  return { f: L.f, ids: [...new Set([...F.h, ...de(F.form, L.form), ...de(F.mag, L.mag), ...de(F.ora, L.ora), ...(F.terr.find(x => x[0] === L.terr)?.[3] || []), ...us.flatMap(x => x.m || []).filter(i => H[i]?.some(e => e.para))])].filter(i => H[i]), us: [...new Set(us.filter(x => !x.ror || ix.u.get(x.u).f === L.f).map(x => x.u))] };
}
/** Aceita só a forma esperada: vem do armazenamento do browser. */
export const sanearCtx = (ix, c) => c && ix.f.has(c.f) && Array.isArray(c.ids) && Array.isArray(c.us) ? { f: c.f, ids: c.ids.filter(i => ix.D.ef?.[c.f]?.h[i]), us: c.us.filter(u => ix.u.has(u)) } : null;

const serve = (u, p) => !p ? true : p.nome ? p.nome.some(n => nm(n) === nm(u.n)) : !p.semnome?.some(n => nm(n) === nm(u.n)) && (p.e || []).every(k => u.ks.has(k)) && (!p.um || p.um.some(k => u.ks.has(k))) && !(p.nao || []).some(k => u.ks.has(k));
let cache = new WeakMap();
/** De onde vem cada habilidade da fação: unidades, regras da fação, melhorias. */
function origens(ix, f) {
  let c = cache.get(ix); if (!c) cache.set(ix, c = {}); if (c[f]) return c[f];
  const F = ix.f.get(f), o = {}, H = ix.D.ef[f].h, por = (i, x) => { if (H[i]) (o[i] ||= []).push(x); };
  for (const u of ix.D.u) if (u.f === f) for (const i of u.h || []) por(i, { u: u.id, n: u.n });
  const blocos = (B, A) => { for (const i of B.h) por(i, { t: 'regra', n: A ? A.n : '', A }); for (const [k, t] of [['form', 'Battle formation'], ['mag', 'Spell lore'], ['ora', 'Prayer lore']]) for (const x of B[k] || []) for (const i of x[2]) por(i, { t: 'regra', n: k === 'form' ? x[0] : t, A, form: k === 'form' }); if (!A) for (const x of B.terr || []) for (const i of x[3]) por(i, { t: 'regra', n: x[0], form: true }); for (const t of B.tab) for (const x of t.i) for (const i of x[2]) por(i, { t: 'melhoria', n: t.t === 'traço' ? 'Heroic trait' : t.t === 'artefacto' ? 'Artefact of power' : t.t, tab: t, A }); };
  blocos(F); for (const A of F.aor || []) blocos(A, A);
  for (const r of ix.D.ror) for (const i of r.h || []) por(i, { t: 'ror', n: r.n, us: r.comp.map(c => c[2]) }); // habilidades dos Regiments of Renown
  return c[f] = o;
}
/**
 * Habilidades que podem mexer nas contas de u, de um lado ('a' a atacar, 'd' a defender).
 * ctx: contexto() da lista, ou null se não há lista (aí tudo é possível). m: códigos das melhorias que tem. esc: {código: 0|1} escolhas do jogador.
 * Devolve [{id, n, nota, on, extra, g, l: efeitos}].
 */
export function possiveis(ix, u, lado, { ctx = null, m = [], esc = {} } = {}) {
  const E = ix.D.ef?.[u.f]; if (!E) return [];
  const O = origens(ix, u.f), r = [], meu = new Set(u.h || []), mesma = !ctx || ctx.f === u.f, ha = ns => !ctx ? null : ctx.us.some(i => ns.some(n => nm(n) === nm(ix.u.get(i).n)));
  const partes = Object.entries(E.h).flatMap(([id, l]) => { const vs = [...new Set(l.map(x => x.v || ''))]; return vs.map(v => [id, l.filter(x => (x.v || '') === v), v]); }); // v: cada opção de um "escolhe 1" tem o seu botão
  for (const [id, todos, v] of partes) {
    let l = todos.filter(x => x.l === lado && serve(u, x.para)); if (!l.length) continue;
    const os = O[id] || []; let nota = '', sempre = true, extra = false, fixo = false;
    if (meu.has(id)) { if (os[0]?.u && l[0].para && !serve(u, l[0].para)) continue; } // do próprio warscroll
    else if (m.includes(id)) { nota = os[0]?.n || ''; fixo = !os.some(o => o.t === 'ror'); }
    else if (!mesma || ctx && os.every(o => o.t === 'ror')) continue;
    else if (os.some(o => o.u)) { // de outra unidade
      l = l.filter(x => x.para); if (!l.length) continue;
      const q = os.filter(o => o.u), cá = !ctx || q.some(o => ctx.us.includes(o.u)); if (!cá) continue;
      nota = q[0].n; sempre = !!ctx && !!l[0].au;
    } else if (ctx) { if (!ctx.ids.includes(id)) continue; if (os.some(o => o.t === 'melhoria') && !os.some(o => o.t === 'regra')) { l = l.filter(x => x.para); if (!l.length) continue; } nota = os.find(o => o.t === 'regra')?.n || ''; }
    else { // sem lista: regras da fação, e o resto à parte
      const o = os.find(x => !x.A && x.t !== 'ror') || os.find(x => x.us?.includes(u.id) || x.A?.u.includes(u.id)); if (!o) continue;
      if (o.t === 'melhoria' && !R.podeReceber(u, o.tab)) { l = l.filter(x => x.para); if (!l.length) continue; } // a quem o portador ajuda
      nota = o.n; extra = !!o.A || o.t === 'ror' || o.t === 'melhoria' || !!o.form; sempre = !extra;
    }
    const b = l.find(x => x.q), al = l.find(x => x.se?.aliado);
    if (al) { const h = ha(al.se.aliado); if (h === false) continue; nota = al.se.aliado[0]; if (h === null) sempre = false; }
    const pad = sempre && !b, ch = v ? `${id}~${v}` : id, on = esc[ch] === undefined ? pad : !!esc[ch];
    r.push({ id: ch, n: ix.D.hab[id][0] + (v ? `: ${v}` : ''), quando: ix.D.hab[id][1], nota, on, pad, extra, g: l.find(x => x.g)?.g, fixo: fixo && !b, l });
  }
  const presa = new Set(r.filter(x => x.fixo && x.g).map(x => x.g)); // uma bandeira já dá a Pledge
  return r.filter(x => !x.g || x.fixo || !presa.has(x.g)).sort((a, b) => b.pad - a.pad || a.extra - b.extra);
}
/** Efeitos ligados, prontos para calcular(). */
export const ligados = (ix, u, lado, o) => possiveis(ix, u, lado, o).filter(x => x.on).flatMap(x => x.l.map(e => ({ ...e, id: x.id, nome: x.n })));
/** Habilidades com números que a app não põe na conta: da unidade e das melhorias. */
export const naoContadas = (ix, u, m = []) => { const E = ix.D.ef?.[u.f]; return E ? [...new Set([...(u.h || []), ...m])].filter(i => E.nc.includes(i)).map(i => ix.D.hab[i][0]) : []; };

const sede = w => /Blood-hungry/.test(w[7] || '');
/** Este efeito aplica-se a esta arma? */
export const naArma = (x, w, comp) => x.w === 'comp' ? comp : x.w === 'tudo' ? true : x.w === 'sede' ? sede(w) && !comp : x.w === 'sedec' ? sede(w) : x.w && x.w !== 'melhor' ? [x.w].flat().some(n => nm(n) === nm(w[0])) : true;
/** As condições do efeito cumprem-se neste ataque? */
export function vale(x, A, D, fase, tot) {
  if (x.f && x.f !== fase || x.t === 'inv' && A.jaEntrou) return false;
  const s = x.se; if (!s) return true;
  const nA = A.n ?? tot, nD = D.n ?? D.tot ?? D.u.t * (D.r ? 2 : 1), sofreu = x.l === 'a' ? A.sofrido || 0 : (D.sofrido ?? D.dano) || 0;
  return !(s.carga && !A.carga || s.semcarga && A.carga || s.alvosemcarga && D.carga || s.atacnao && s.atacnao.some(k => A.u.ks.has(k)) || s.mini && (x.l === 'a' ? nA : nD) < s.mini || s.alvomini && nD < s.alvomini || s.fer && sofreu < s.fer || s.alvocarga && !D.carga || s.alvo && !s.alvo.some(k => D.u.ks.has(k)) || s.alvonao && s.alvonao.some(k => D.u.ks.has(k)) || s.atac && !s.atac.some(k => A.u.ks.has(k)) || s.tam1 && tot !== 1 || s.baixas && tot - (A.n ?? tot) < s.baixas);
}

const SINAL = v => v > 0 ? `+${v}` : `−${-v}`, NOMES = { acerto: 'hit rolls', ferir: 'wound rolls', ataques: 'Attacks', rend: 'Rend', dano: 'Damage', salvar: 'save rolls' };
/** Só quando a conta usa um valor fixo numa habilidade variável: o número que entrou, sem reescrever a regra. */
export function valor(p) {
  if (!p.l.some(x => x.aprox)) return '';
  return [...new Set(p.l.filter(x => x.aprox).flatMap(x => [...Object.keys(NOMES).filter(k => x.e[k]).map(k => `${SINAL(x.e[k])} ${NOMES[k]}`), ...(x.e.md ? [`${x.e.md[0]} dice`] : []), ...(x.e.ward ? [`WARD (${x.e.ward}+)`] : [])]))].join(', ');
}
