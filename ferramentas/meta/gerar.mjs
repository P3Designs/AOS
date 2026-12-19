// Procura listas legais com boa nota, para cada fação e estilo. Parte de listas reais e vai mudando peças.
import * as R from '../../docs/js/regras.js';
import { D, ix, perfil, ESTILOS, estilosDe, ficha } from './base.mjs';
import { mudou } from './modelo.mjs';
import { nm } from '../../docs/js/importar.js';
import * as M from '../../docs/js/matchup.js';
import * as C from '../../docs/js/tacticas.js';
let sem = 1; export const semente = s => { sem = s; }; const rnd = () => (sem = (sem * 1103515245 + 12345) % 2147483648) / 2147483648, um = l => l[Math.floor(rnd() * l.length)];
const copia = L => JSON.parse(JSON.stringify(L));
const sorteia = (l, w) => { const t = l.reduce((s, x) => s + w(x), 0); let r = rnd() * t; for (const x of l) if ((r -= w(x)) <= 0) return x; return l.at(-1); };
const ok = (L, u) => !u.leg && !u.antigo;

/** Melhorias, formação, lores, terreno e cartas mais usadas, dentro dos pontos que sobram. */
export function acabar(m, L, estilo) {
  L = copia(L); for (const { e } of R.entradas(L)) delete e.m; L.ror &&= ix.ror.has(L.ror) ? L.ror : null; L.terr = L.mag = L.ora = L.man = null;
  const B = R.base(ix, L), resto = () => 2000 - R.resumo(ix, L).total, mais = mp => k => mp?.get(k) || 0, aj = k => m.aj.get(nm(k)) || 0;
  if (!L.aor) { const us = new Set(R.entradas(L).map(x => x.e.u)); // a formação que aparece com estas unidades
    const c = B.form.map(x => { const com = m.l.filter(t => t.L.form === x[0]), s = com.length ? com.reduce((s, t) => s + t.peso * R.entradas(t.L).reduce((z, y) => z + (us.has(y.e.u) ? R.custoUnidade(ix, y.e) : 0), 0) / 2000, 0) / Math.sqrt(com.length) : 0; return { x, s: s + aj(x[0]) * .5 + .01 + (m.f === 'SN' || !com.length ? afinidade(x, us) : 0) - x[1] / 200 }; }).filter(c => c.x[1] <= resto());
    L.form = c.sort((a, b) => b.s - a.s)[0]?.x[0] || null; }
  const tem = k => R.entradas(L).some(x => ix.u.get(x.e.u).ks.has(k)), escolhe = (l, mp, min = 0) => l.filter(x => x[1] <= resto()).map(x => [x, mais(mp)(x[0]) - x[1] * .02]).filter(x => x[1] > min || l.length === 1).sort((a, b) => b[1] - a[1])[0]?.[0][0] || null;
  if (tem('WIZARD')) L.mag = escolhe(B.mag, m.lo.mag) || B.mag.find(x => !x[1])?.[0] || null; if (tem('PRIEST')) L.ora = escolhe(B.ora, m.lo.ora) || B.ora.find(x => !x[1])?.[0] || null;
  const pares = [], hs = R.entradas(L).filter(x => { const u = ix.u.get(x.e.u); return !R.unico(u); });
  for (const t of B.tab) for (const i of t.i) { const a = aj(i[0]), g = mais(m.it)(i[0]) / m.W; for (const x of hs) { const u = ix.u.get(x.e.u); if (!R.podeReceber(u, t)) continue; const aqui = mais(m.it)(u.id + '|' + i[0]) / m.W; pares.push({ t, i, e: x.e, s: (g + aqui * 1.5) * (a < 0 ? Math.max(.1, 1 + a * 1.2) : 1) + Math.max(0, a) * .6 + (t.aq ? .02 : 0) - i[1] * .012 + (R.heroi(u) ? u.c : R.custoUnidade(ix, x.e)) / 20000 }); } }
  pares.sort((a, b) => b.s - a.s); const feitos = {}, vistos = new Set();
  for (const p of pares) { if (p.i[1] > resto() || (p.i[1] && p.s < .03)) continue; const id = p.t.t + '|' + p.i[0]; if (vistos.has(id) || (p.e.m || []).some(y => y[0].startsWith(p.t.t + '|')) || (!p.t.varias && (feitos[p.t.t] || 0) >= (p.t.max || 1))) continue; if (p.t.varias && p.s < .05) continue; (p.e.m ||= []).push([R.chaveTab(p.t), p.i[0]]); vistos.add(id); feitos[p.t.t] = (feitos[p.t.t] || 0) + 1; }
  if (tem('WIZARD') || tem('PRIEST')) L.man = escolhe(R.manifestacoes(ix, L), m.lo.man) || R.manifestacoes(ix, L).find(x => !x[1])?.[0] || null;
  L.terr = escolhe(B.terr.filter(t => !t[2]), m.terr, -1); const us = M.deLista(ix, L); L.cartas = C.recomendar(ix, us, m.usoCartas);
  if (B.fases) L.fases = C.fases(ix, us, !!L.terr).slice(0, 3).map(x => x.f);
  return L;
}
/** Para formações sem historial: keywords no texto que batem com a lista. */
let TX = null; const afinidade = (x, us) => { TX ||= JSON.parse(readFile('regras-muster.json')).t; const t = (x[2] || []).map(i => TX[i] || '').join(' ').toUpperCase(); let s = 0; for (const u of us) { const k = ix.u.get(u); if ([...k.ks].some(y => y.length > 4 && !['ORDER', 'CHAOS', 'DEATH', 'DESTRUCTION', 'INFANTRY'].includes(y) && y !== ix.f.get(k.f).n.toUpperCase() && t.includes(y))) s += .06; } return Math.min(.4, s); };

export function procurar(m, estilo, aor, { voltas = 5000, sementes = 4, extra = () => 0, livre = 0 } = {}) {
  const E = ESTILOS[estilo], gosto = u => Math.exp(m.q(u) * 2.2), serve = L => E[1](perfil(L)), vazio = { ...R.novaLista(m.f), aor: aor || null };
  const pesoH = u => gosto(u) * (estilo === 'monstros' && u.ks.has('MONSTER') ? 4 : 1) * (estilo === 'herois' && !u.ks.has('MONSTER') ? 2 : 1), pesoU = u => gosto(u) * (estilo === 'monstros' && u.ks.has('MONSTER') ? 5 : estilo === 'cavalaria' && u.ks.has('CAVALRY') ? 5 : estilo === 'infantaria' && u.ks.has('INFANTRY') ? 2 : estilo === 'tiro' && ficha(u).atira ? 5 : 1);
  // não copiar: a partir de 80% em comum com uma lista real, a nota desce
  const mapa = L => { const x = new Map(); for (const { e } of R.entradas(L)) x.set(e.u, (x.get(e.u) || 0) + R.custoUnidade(ix, e)); return x; }, outras = m.l.map(t => mapa(t.L));
  const igual = L => { const a = [...mapa(L)]; let z = 0; for (const o of outras) { let c = 0; for (const [k, v] of a) { const w = o.get(k); if (w) c += Math.min(v, w); } if (c > z) z = c; } return z / 2000; };
  const cima = (mp, l) => { const k = [...(mp || [])].sort((a, b) => b[1] - a[1])[0]?.[0]; return l.find(x => x[0] === k)?.[1] || 0; }, B0 = R.base(ix, vazio), rors = aor && !R.aorDe(ix, vazio).ror ? [] : [...m.ror].filter(([k, v]) => v / m.W > .06 && !ix.ror.get(k).antigo && !ix.ror.get(k).leg).map(([k]) => k);
  // pontos a guardar para a formação, a manifestation lore, o terreno e as melhorias do costume
  const folga = Math.min(90, (aor ? 0 : cima(m.fo, B0.form)) + cima(m.lo.man, R.manifestacoes(ix, vazio)) + cima(m.terr, B0.terr) + [...m.it].filter(([k]) => !k.includes('|')).sort((a, b) => b[1] - a[1]).slice(0, 3).reduce((s, [k]) => s + (B0.tab.flatMap(t => t.i).find(i => i[0] === k)?.[1] || 0), 0)), valor = L => {
    const rs = R.resumo(ix, L), er = R.validar(ix, L).filter(x => x.t === 'erro' && !/Passas o limite|Great Plan/.test(x.msg)).length, tot = rs.total - rs.extra - rs.melhorias, p = perfil(L), s = serve(L);
    const mst = estilo === 'mista' ? (['monstros', 'herois', 'tiro', 'cavalaria', 'infantaria'].some(k => ESTILOS[k][1](p)) ? .25 : 0) : s ? -Math.min(.05, E[2](p) * .05) : 1 - Math.min(.7, E[2](p));
    return m.nota(L) + extra(L) - mst - er * .6 - Math.max(0, tot - 2000 + folga) * .02 - Math.max(0, 2000 - folga - tot - 10) * .006 - Math.max(0, rs.drops - 5) * .08 - Math.max(0, p.n - 14) * .03 - (livre ? 0 : Math.max(0, igual(L) - .78) * 3);
  };
  const reais = m.l.filter(t => (t.L.aor || null) === (aor || null)), bons = [...reais].sort((a, b) => (estilosDe(b.L).includes(estilo) - estilosDe(a.L).includes(estilo)) * 2 + b.taxa * b.peso - a.taxa * a.peso).slice(0, 5).map(t => { const L = copia(t.L); L.aor = aor || null; for (const { e } of R.entradas(L)) delete e.m; L.mag = L.ora = L.man = L.terr = L.form = null; if (!rors.includes(L.ror)) L.ror = null; return L; });
  while (bons.length < sementes) bons.push(copia(vazio)); const res = [];
  for (const s0 of bons) {
    let L = copia(s0), v = valor(L), mel = L, mv = v;
    for (let k = 0; k < voltas; k++) {
      const N = copia(L), t = .16 * (1 - k / voltas) ** 1.5 + .002, a = rnd(), i = Math.floor(rnd() * N.regs.length), g = N.regs[i];
      if (rors.length && rnd() < .03) N.ror = N.ror ? null : um(rors);
      else if (!g || (a < .07 && N.regs.length < 5)) { const c = R.candidatos(ix, N, 'heroi').filter(u => ok(N, u) && !(R.unico(u) && R.entradas(N).some(x => ix.u.get(x.e.u).n === u.n))); if (!c.length) continue; const h = sorteia(c, pesoH); N.regs.push({ h: { u: h.id }, us: R.obrigatorias(h).map(l => ({ u: um(l.u) })) }); }
      else if (a < .12 && N.regs.length > 1) N.regs.splice(i, 1);
      else if (a < .24) { const c = R.candidatos(ix, N, 'heroi').filter(u => ok(N, u)); const h = sorteia(c, pesoH); g.h = { u: h.id }; const fora = new Set(R.semLugar(ix, g, R.aorDe(ix, N))); g.us = g.us.filter((e, j) => !fora.has(j) && !ix.u.get(e.u).so); for (const l of R.obrigatorias(h)) if (!g.us.some(e => l.u.includes(e.u))) g.us.unshift({ u: um(l.u) }); }
      else if (a < .34 && g.us.length) g.us.splice(Math.floor(rnd() * g.us.length), 1);
      else if (a < .46) { const e = um(g.us); if (!e || !ix.u.get(e.u).ref) continue; if (e.r) delete e.r; else e.r = 1; }
      else if (a < .5 && N.regs.length > 1 && g.us.length) { const j = um(N.regs); const [e] = g.us.splice(Math.floor(rnd() * g.us.length), 1); j.us.push(e); }
      else { const troca_ = a < .78 && g.us.length; if (!troca_ && R.ocupados(ix, g) >= R.maxUnidades(N, i)) continue; const j = Math.floor(rnd() * g.us.length); if (troca_) g.us.splice(j, 1); const c = R.candidatos(ix, N, i).filter(u => ok(N, u) && !R.impedimento(ix, N, i, u.id)); if (!c.length) continue; const u = sorteia(c, pesoU); g.us.push({ u: u.id, ...(u.ref && rnd() < .45 ? { r: 1 } : {}) }); }
      // general: o WARMASTER, quem o Army of Renown pede ou o regimento com 4 unidades
      const A = R.aorDe(ix, N), gi = N.regs.findIndex(x => A?.geral?.[1].includes(x.h.u) || A?.geralSe?.[1].includes(x.h.u)), wi = N.regs.findIndex(x => R.eWarmaster(A, ix.u.get(x.h.u))), ci = N.regs.findIndex(x => R.ocupados(ix, x) > 3); N.geral = Math.max(0, gi >= 0 ? gi : wi >= 0 ? wi : ci);
      const w = valor(N); if (w > v || rnd() < Math.exp((w - v) / t)) { L = N; v = w; if (v > mv) { mel = L; mv = v; } }
    }
    res.push({ L: mel, v: mv });
  }
  return res.sort((a, b) => b.v - a.v).map(x => ({ ...x, L: acabar(m, x.L, estilo) })).filter(x => !R.validar(ix, x.L).some(y => y.t === 'erro') && serve(x.L));
}
/** Parecença entre duas listas, em parte dos pontos que têm em comum. */
export function comum(a, b) { const c = L => { const m = new Map(); for (const { e } of R.entradas(L)) m.set(e.u, (m.get(e.u) || 0) + R.custoUnidade(ix, e)); return m; }, x = c(a), y = c(b); let s = 0, t = 0; for (const [k, v] of x) { s += Math.min(v, y.get(k) || 0); t += v; } let o = 0; for (const v of y.values()) o += v; return s / Math.max(1, Math.max(t, o)); }
