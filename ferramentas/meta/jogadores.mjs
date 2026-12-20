// Junta os resultados por jogador e por fação e converte as listas para o formato da app. Escreve para docs/jogadores.json (ver correr.sh).
import * as R from '../../docs/js/regras.js';
import { importar, nm } from '../../docs/js/importar.js';
import { D, ix, nf } from './base.mjs';
import { WOE } from './woehammer.mjs';
const cru = JSON.parse(readFile('dados/meta/jogadores.json')), chave = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const ev = [], ls = [], lk = new Map(), js = new Map(), sem = [];
const evDe = x => { const i = ev.findIndex(e => e[0] === x.ev && e[1] === x.d); return i >= 0 ? i : ev.push([x.ev, x.d, x.n, ...(x.eq ? [1] : [])]) - 1; };
/** Só o que a lista tem, para o ficheiro ficar pequeno. */
const curta = L => { const o = {}; for (const c of ['f', 'aor', 'form', 'mag', 'ora', 'man', 'terr', 'fases', 'cartas', 'regs', 'aux', 'ror', 'geral']) { const v = L[c]; if (v && !(Array.isArray(v) && !v.length)) o[c] = v; } return o; };
function lista(x, f) {
  if (!x.t || !f) return null; let r = null; try { r = importar(ix, x.t, f); } catch { /* texto estragado */ } if (!r || r.L.f !== f || !r.L.regs.length) { sem.push(x.nome + ' ' + x.ev); return null; }
  const s = JSON.stringify([curta(r.L), r.falhas.length ? 1 : 0]); if (!lk.has(s)) { lk.set(s, ls.length); ls.push([curta(r.L), ...(r.falhas.length ? [1] : [])]); } return lk.get(s);
}
for (const x of cru) { const f = nf[nm(x.f)] || null, k = chave(x.nome); if (!k || !f) { sem.push('? ' + x.nome + ' ' + x.f); continue; } if (!js.has(k)) js.set(k, { n: x.nome, r: [] }); js.get(k).r.push({ e: evDe(x), p: x.pos || 0, s: x.r, f, l: lista(x, f), jg: x.jogos }); }
// primeiro o Worlds, pela classificação; depois os outros, pelo nome
const mundial = ev.findIndex(e => e[0] === 'Worlds 2026'), pw = j => j.r.find(r => r.e === mundial)?.p || 9999, l = [...js.entries()].sort(([a, x], [b, y]) => pw(x) - pw(y) || a.localeCompare(b)), pos = new Map(l.map(([k], i) => [k, i]));
const fac = Object.fromEntries(D.fac.map(f => [f.id, { gt: WOE[f.id], w: [0, 0, 0], mu: {} }]));
for (const [, j] of l) for (const r of j.r) {
  for (const [, , of, res] of r.jg) { const F = fac[r.f], o = nf[nm(of)]; F.w[2 - res]++; if (o) (F.mu[o] ||= [0, 0, 0])[2 - res]++; }
  r.g = r.jg.map(([rd, o, of, res, a, b]) => [rd, pos.get(chave(o)) ?? o, nf[nm(of)] || '', res, a, b]); delete r.jg; if (!r.g.length) delete r.g; if (r.l === null) delete r.l;
}
// match-ups com poucos jogos não dizem nada: só os que têm 8 ou mais, sem contar espelhos
for (const f in fac) fac[f].mu = Object.entries(fac[f].mu).filter(([o, v]) => o !== f && v[0] + v[1] + v[2] >= 8).map(([o, v]) => [o, ...v]).sort((a, b) => (b[1] + b[2] / 2) / (b[1] + b[2] + b[3]) - (a[1] + a[2] / 2) / (a[1] + a[2] + a[3]));
for (const [, j] of l) j.r.sort((a, b) => ev[b.e][1].localeCompare(ev[a.e][1]));
if (globalThis.VER) print(l.length, 'jogadores', ls.length, 'listas', ls.filter(x => x[1]).length, 'com linhas por ler', 'sem lista', sem.length, sem.slice(0, 8).join(' | '), JSON.stringify(fac.SG), ev.length);
else print(JSON.stringify({ v: 1, data: globalThis.HOJE || '', ate: ev.map(e => e[1]).sort().at(-1), mundial, ev, fac, j: l.map(([, j]) => j), ls }));
