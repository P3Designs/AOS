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
  const blocos = (B, A) => { for (const i of B.h) por(i, { t: 'regra', n: A ? A.n : '', A }); for (const [k, t] of [['form', 'Battle formation'], ['mag', 'Feitiço'], ['ora', 'Oração']]) for (const x of B[k] || []) for (const i of x[2]) por(i, { t: 'regra', n: k === 'form' ? x[0] : t, A, form: k === 'form' }); if (!A) for (const x of B.terr || []) for (const i of x[3]) por(i, { t: 'regra', n: x[0], form: true }); for (const t of B.tab) for (const x of t.i) for (const i of x[2]) por(i, { t: 'melhoria', n: t.t === 'traço' ? 'Heroic trait' : t.t === 'artefacto' ? 'Artefacto' : t.t, tab: t, A }); };
  blocos(F); for (const A of F.aor || []) blocos(A, A);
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
    else if (!mesma) continue;
    else if (m.includes(id)) { nota = os[0]?.n || ''; fixo = true; }
    else if (os.some(o => o.u)) { // de outra unidade
      l = l.filter(x => x.para); if (!l.length) continue;
      const q = os.filter(o => o.u), cá = !ctx || q.some(o => ctx.us.includes(o.u)); if (!cá) continue;
      nota = `${q[0].n.replace(/,.*/, '')} perto`; sempre = !!ctx && !!l[0].au;
    } else if (ctx) { if (!ctx.ids.includes(id)) continue; if (os.some(o => o.t === 'melhoria') && !os.some(o => o.t === 'regra')) { l = l.filter(x => x.para); if (!l.length) continue; } nota = os.find(o => o.t === 'regra')?.n || ''; }
    else { // sem lista: regras da fação, e o resto à parte
      const o = os.find(x => !x.A) || os.find(x => x.A.u.includes(u.id)); if (!o) continue;
      if (o.t === 'melhoria' && !R.podeReceber(u, o.tab)) { l = l.filter(x => x.para); if (!l.length) continue; } // a quem o portador ajuda
      nota = o.n; extra = !!o.A || o.t === 'melhoria' || !!o.form; sempre = !extra;
    }
    const b = l.find(x => x.q), al = l.find(x => x.se?.aliado);
    if (al) { const h = ha(al.se.aliado); if (h === false) continue; nota = `${al.se.aliado[0]} perto`; if (h === null) sempre = false; }
    const pad = sempre && !b, ch = v ? `${id}~${v}` : id, on = esc[ch] === undefined ? pad : !!esc[ch];
    r.push({ id: ch, n: ix.D.hab[id][0] + (v ? `: ${v}` : ''), nota: l.find(x => x.n)?.n || nota, on, pad, extra, g: l.find(x => x.g)?.g, fixo: fixo && !b, l });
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

const sn = v => v > 0 ? `+${v}` : `−${-v}`, NOMES = { ataques: 'Attacks', acerto: 'para acertar', ferir: 'para ferir', rend: 'Rend', dano: 'Damage', salvar: 'para salvar' };
const medio = p => p.reduce((s, x, i) => s + x * i, 0).toLocaleString('pt-PT', { maximumFractionDigits: 1 });
function frase(x) {
  const e = x.e, d = x.l === 'd', r = [];
  for (const k in NOMES) if (e[k]) r.push(`${sn(e[k])} ${NOMES[k]}${d && k !== 'salvar' ? ' ao atacante' : ''}`);
  if (e.ataquesd) r.push(`+${e.ataquesd} Attacks`); if (e.fixo) r.push(`Attacks passa a ${e.fixo}`); if (e.danofixo) r.push(`Damage passa a ${e.danofixo}`); if (e.meio) r.push('metade dos Attacks'); if (e.x2dano) r.push('dobra o Damage'); if (e.semneg) r.push('ignora negativos no hit e no wound'); if (e.minhit) r.push(`hit falha com 1-${e.minhit}`); if (e.minfer) r.push(`wound falha com 1-${e.minfer}`); if (e.desward) r.push(`−${e.desward} nos dados de ward do alvo`); if (e.ignorauns) r.push(`ignora ${e.ignorauns > 1 ? `os primeiros ${e.ignorauns} pontos` : 'o primeiro ponto'} de dano da fase`); if (e.desalva) r.push(`−${e.desalva} nos saves do alvo`); if (e.cortabonus) r.push('alvo sem bónus no save'); if (e.save) r.push(`Save ${e.save}+`);
  if (e.x2) r.push(x.w === 'melhor' ? 'dobra os Attacks da melhor arma' : 'dobra os Attacks');
  if (e.golpes) r.push('luta 2 vezes'); if (e.crit) r.push(e.crit); if (e.crit5) r.push(`crítico com ${e.crit5 > 1 ? e.crit5 : 5}+`); if (e.hab) r.push(e.hab.replace(/anti-charge/i, 'Anti-charge')); if (e.semhab) r.push('as habilidades das armas dele não contam');
  if (e.critx) r.push(`${medio(e.critx)} de dano mortal por crítico, em média`); if (e.mortal) r.push(`${medio(e.mortal)} de dano mortal em média`);
  if (e.md) r.push(`${e.md[0]} dados${e.mdfer ? ' (ou o dano que já tem)' : ''}, 1 de dano mortal por cada ${e.md[1]}+`);
  if (e.mdalvo) r.push(`1 dado por miniatura do alvo (máx. ${e.mdalvo[0]}), 1 de dano mortal por cada ${e.mdalvo[1]}+`);
  if (e.mdmini) r.push(`${e.mdmini[0] > 1 ? `${e.mdmini[0]} dados` : '1 dado'} por miniatura, 1 de dano mortal por cada ${e.mdmini[1]}+`);
  if (e.semward) r.push('alvo sem ward'); if (e.semcomp) r.push('Companion também ganha bónus');
  if (e.ward) r.push(`ward ${e.ward}+${e.wardmais ? ' (5+ se já tinha 6+)' : ''}`); if (e.semrend) r.push('ignora Rend e negativos no save'); if (e.ignora) r.push('ignora tudo o que mexe no save'); if (e.maisward) r.push(`+${e.maisward} nos dados de ward`); if (e.sembonus) r.push('saves sem bónus'); if (e.semcrit) r.push('sem críticos contra ela');
  if (e.menosdano) r.push(`−${e.menosdano} Damage ao atacante`); if (e.menosrend) r.push(`−${e.menosrend} Rend ao atacante`); if (e.save5) r.push('5+ salva sempre'); if (e.socrit) r.push('só os críticos acertam'); if (e.vida) r.push(`+${e.vida} Health`);
  const s = x.se || {}, c = [];
  if (s.carga) c.push(d ? 'contra quem fez charge' : 'com charge'); if (s.semcarga) c.push(d ? 'contra quem não fez charge' : 'sem charge'); if (s.alvocarga) c.push(d ? 'se fez charge' : 'contra quem fez charge'); if (s.alvosemcarga) c.push(d ? 'se não fez charge' : 'contra quem não fez charge'); if (s.atacnao) c.push(`contra quem não é ${s.atacnao.join(' ou ')}`); if (s.mini) c.push(`com ${s.mini}+ miniaturas`); if (s.alvomini) c.push(`contra ${s.alvomini}+ miniaturas`); if (s.fer) c.push(`com ${s.fer}+ de dano`); if (s.alvo) c.push(`${d ? 'só' : 'contra'} ${s.alvo.join(' ou ')}`); if (s.alvonao) c.push(`contra quem não é ${s.alvonao.join(' ou ')}`); if (s.atac) c.push(`contra ${s.atac.join(' ou ')}`); if (s.tam1) c.push('contra quem começa com 1 miniatura'); if (s.baixas) c.push(`com ${s.baixas}+ mortos`);
  if (Array.isArray(x.w)) c.push(x.w.join(' e ')); else if (x.w && !['tudo', 'melhor'].includes(x.w)) c.push({ comp: 'armas Companion', sede: 'armas Blood-hungry', sedec: 'armas Blood-hungry' }[x.w] || x.w); if (x.f === 'tiro') c.push('ao tiro');
  return r.join(', ') + (c.length ? ` (${c.join(', ')})` : '');
}
/** O que a habilidade faz, em poucas palavras nossas. */
export const resumo = p => [...new Set(p.l.map(frase))].join('; ');
