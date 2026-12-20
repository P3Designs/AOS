// Escolhe listas de torneio reais, por fação e estilo, e acerta-as aos pontos novos com o mínimo de mudanças. Escreve JSON.
import * as R from '../../docs/js/regras.js';
import { torneios, D, ix, perfil, estilosDe } from './base.mjs';
import { modelo } from './modelo.mjs';
const MIN = 1930, MAX = 2000, T = torneios(), copia = L => JSON.parse(JSON.stringify(L)), tot = L => R.resumo(ix, L).total;
const erros = L => R.validar(ix, L).filter(x => x.t === 'erro' && !/Over the limit|battle tactics cards/.test(x.msg));
const nome = e => ix.u.get(e.u).n + (e.r ? ' (reinforced)' : '');
const pontosDe = (L, m) => { const t = R.tabela(ix, L, m[0]); return t?.i.find(y => y[0] === m[1])?.[1] || 0; };
/** Todas as listas a uma mudança de distância: [lista, o que mudou, quanto custa em fidelidade]. */
function mudancas(L, M) {
  const r = [], falta = tot(L) - MAX, add = (fn, txt, c) => { const N = copia(L); if (fn(N) !== false) r.push([N, txt, c]); };
  const ref = (N, reg, j) => reg < 0 ? N.aux[j] : j === undefined ? N.regs[reg].h : N.regs[reg].us[j];
  for (const x of R.entradas(L)) {
    const u = ix.u.get(x.e.u), P = M.P(u.id), reg = x.reg, j = x.heroi ? undefined : x.j, c = R.custoUnidade(ix, x.e);
    (x.e.m || []).forEach((m, k) => { const p = pontosDe(L, m); if (p) add(N => { ref(N, reg, j).m.splice(k, 1); }, [['-', `${m[1]} (${p})`]], p * 1.2); });
    if (x.e.r) add(N => { delete ref(N, reg, j).r; }, [['-', `${u.n} (reinforced)`], ['+', u.n]], u.c * .9 + 20); else if (u.ref) add(N => { ref(N, reg, j).r = 1; }, [['-', u.n], ['+', `${u.n} (reinforced)`]], u.c * .9 + 20);
    if (R.unico(u) && c > 250) continue;
    if (!x.heroi && u.c) add(N => { reg < 0 ? N.aux.splice(j, 1) : N.regs[reg].us.splice(j, 1); }, [['-', nome(x.e)]], c * 1.3 + 30);
    for (const v of D.u) { if (v.f !== L.f || v.id === u.id || !v.c || v.ar || v.leg || v.antigo || R.heroi(v) !== R.heroi(u) || (x.heroi && !R.heroi(v))) continue;
      const dif = c - v.c * (x.e.r && v.ref ? 2 : 1); if (falta > 0 ? dif < falta || dif > falta + 70 : dif > 0 || -dif > MAX - tot(L)) continue;
      const pv = M.P(v.id); if (pv < .04) continue; const tipo = ['INFANTRY', 'CAVALRY', 'BEAST', 'MONSTER', 'WAR MACHINE', 'WIZARD', 'PRIEST', 'FLY'].filter(k => u.ks.has(k) !== v.ks.has(k)).length;
      add(N => { const e = ref(N, reg, j); e.u = v.id; delete e.m; if (!v.ref) delete e.r; }, [['-', nome(x.e)], ['+', v.n + (x.e.r && v.ref ? ' (reinforced)' : '')]], Math.max(c, v.c) * .55 + 25 + tipo * 14 - pv * 60 + (x.e.m?.length ? 25 : 0)); }
  }
  if (falta < 0) for (let i = 0; i < L.regs.length; i++) for (const v of D.u) { if (v.f !== L.f || !v.c || v.ar || v.leg || v.antigo || v.c > -falta || M.P(v.id) < .08 || R.heroi(v)) continue; add(N => { N.regs[i].us.push({ u: v.id }); }, [['+', v.n]], 40 - M.P(v.id) * 60); }
  return r;
}
/** Deixa a lista entre MIN e MAX. Devolve {L, muda, c} ou null. */
function acertar(L0, M) {
  const L = copia(L0); if (L.cartas.length !== 2) L.cartas = L.cartas.slice(0, 2); if (erros(L).length) return null;
  const t = tot(L); if (t <= MAX && t >= MIN) return { L, muda: [], c: 0, antes: t };
  const tem = (N, k) => R.entradas(N).filter(x => ix.u.get(x.e.u).ks.has(k)).length, mag = ['WIZARD', 'PRIEST'].map(k => [k, tem(L, k)]); // quem lança não sai: as lores ficavam sem uso
  let m = null; const serve = N => mag.every(([k, n]) => tem(N, k) >= n) && tot(N) <= MAX && tot(N) >= MIN - 20 && !erros(N).length, v1 = mudancas(L, M).sort((a, b) => a[2] - b[2]);
  for (const [N, txt, c] of v1) { if (m && c >= m.c) break; if (serve(N)) m = { L: N, muda: txt, c, antes: t }; }
  for (const [N, txt, c] of v1.slice(0, 60)) { if (m && c + 25 >= m.c) break; for (const [N2, t2, c2] of mudancas(N, M).sort((a, b) => a[2] - b[2]).slice(0, 120)) { if (m && c + c2 + 25 >= m.c) break; if (serve(N2)) { m = { L: N2, muda: [...txt, ...t2], c: c + c2 + 25, antes: t }; break; } } }
  return m || (t <= MAX && t >= 1850 ? { L, muda: [], c: 0, antes: t } : null);
}
const comum = (a, b) => { const c = L => { const m = new Map(); for (const { e } of R.entradas(L)) m.set(e.u, (m.get(e.u) || 0) + R.custoUnidade(ix, e)); return m; }, x = c(a), y = c(b); let s = 0; for (const [k, v] of x) s += Math.min(v, y.get(k) || 0); return s / 2000; };
const fora = {}, so = globalThis.FACOES;
for (const F of D.fac) {
  if (so && !so.includes(F.id)) continue;
  const l = T.filter(t => t.f === F.id), M = modelo(T, F.id), c = [];
  for (const t of l) { if (t.L.cartas.length < 2 || !(t.L.form || t.L.aor) || t.n < 4 || (t.w + t.d / 2) / t.n < .5) continue; const a = acertar(t.L, M); if (!a) continue;
    if (!a.L.man && R.entradas(a.L).some(x => ix.u.get(x.e.u).ks.has('WIZARD'))) a.L.man = R.manifestacoes(ix, a.L).find(x => !x[1])?.[0] || null;
    c.push({ t, ...a, e: estilosDe(a.L), s: (t.w + t.d / 2 + 2) / (t.n + 4) + (t.mundial ? .05 : 0) + (t.nova ? .08 : 0) - a.c * .0007 }); }
  c.sort((a, b) => b.s - a.s); const fica = [], chave = x => x.e[0] + (x.L.aor || '');
  const entra = (x, lim) => !fica.some(y => comum(x.L, y.L) > lim);
  for (const x of c) if (fica.length < 5 && !fica.some(y => chave(y) === chave(x)) && entra(x, .72)) fica.push(x); // um de cada estilo
  for (const x of c) if (fica.length < 3 && entra(x, .68)) fica.push(x); for (const x of c) if (fica.length < 2 && entra(x, .85)) fica.push(x);
  // tipos de lista repetidos: se 3 ou mais listas quase iguais se jogaram, a melhor delas (primeiro as 16 de cima do Worlds) aparece, mesmo com o estilo já ocupado. Vão no fim para não mexer nos números das análises
  const grupo = x => T.filter(t => t.f === F.id && comum(t.L, x.t.L) >= .7), tipos = c.map(x => ({ x, g: grupo(x) })).filter(y => y.g.length >= 3).sort((p, q) => q.g.length - p.g.length || q.x.s - p.x.s);
  for (const { x, g } of tipos) if (fica.length < 7 && fica.filter(y => chave(y) === chave(x)).length < 2 && !fica.some(y => g.includes(y.t))) { const topo = y => y.t.mundial && y.t.pos <= 16 ? 1 : 0, b = c.filter(y => g.includes(y.t)).sort((p, q) => topo(q) - topo(p) || q.s - p.s)[0]; if (entra(b, .7)) { b.tipo = g.length; fica.push(b); } }
  const v = {}; for (const t of l) for (const e of estilosDe(t.L)) { const k = e + (t.L.aor || ''); v[k] ||= [0, 0, 0, 0, 0]; v[k][0]++; v[k][1] += t.w + t.d / 2; v[k][2] += t.n; v[k][4] += t.eq ? 1 : 0; if (t.mundial && (!v[k][3] || t.pos < v[k][3])) v[k][3] = t.pos; }
  fora[F.id] = fica.map(x => { const z = v[x.e[0] + (x.L.aor || '')] || [0, 0, 1, 0, 0], p = perfil(x.L); return { e: x.e[0], L: { ...x.L, nome: undefined }, pts: tot(x.L), antes: x.antes, muda: x.muda, ...(x.t.nova ? { nova: 1 } : {}), ...(x.tipo ? { tipo: x.tipo } : {}), real: { ev: x.t.ev, dia: x.t.dia, pos: x.t.pos, r: [x.t.w, x.t.d, x.t.l] }, visto: [z[0], Math.round(z[1] / z[2] * 100), z[3], z[4]], ...(F.id !== 'SoB' && (p.mon >= .85 || x.e[0] === 'herois' || (z[0] >= 3 && z[4] / z[0] >= .6)) ? { eq: 1 } : {}) }; });
}
print(JSON.stringify(fora));
