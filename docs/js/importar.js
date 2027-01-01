// Lê o texto de uma lista feita noutra app e monta a lista completa: regimentos, melhorias, lores e terreno.
import * as R from './regras.js';

export const nm = s => s.normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim();
// nomes antigos, de outras apps ou com gralhas habituais
const ALIAS = { 'hunters of huanchi with dartpipes': 'hunters of huanchi', 'hunters of huanchi with starstone bolas': 'hunters of huanchi', 'kruleboyz monsta-killaz': 'monsta-killaz',
  'valayan guardians with rune axe and shields': 'valayan guardians with rune axes and shields', 'kurnoth hunters with kurnoth greatswords': 'kurnoth hunters with greatswords', 'kurnoth hunters with kurnoth scythes': 'kurnoth hunters with greatscythes',
  'kurnoth hunters with kurnoth greatbows': 'kurnoth hunters with greatbows', krondspine: 'krondspine incarnate' };
const chave = s => { let t = nm(s).replace(/^regiments? of renown\s*:\s*/, '').replace(/^soa:? /, 'scourge of aqshy ').replace(/^"[^"]*"\s*(the )?/, ''); const aq = /^scourge of aqshy:? /.test(t) || /\(scourge of aqshy\)/.test(t); t = t.replace(/^scourge of aqshy:? /, '').replace(/\s*\(scourge of aqshy\)/, '').replace(/\s*\((legends|white|black)\)/, '').replace(/^the /, '').replace(/[^\w' ,()-]/g, '').trim(); t = ALIAS[t] || t; return (aq ? 'aq ' : '') + t; };
let ind = null;
function indice(ix) {
  if (ind?.ix === ix) return ind; const u = new Map(), r = new Map();
  for (const x of ix.D.u) { const k = chave(x.n); if (!u.has(k)) u.set(k, []); u.get(k).push(x); }
  for (const x of ix.D.ror) r.set(chave(x.n), x);
  return ind = { ix, u, r, f: ix.D.fac.map(x => [nm(x.n), x.id]) };
}
/** "• 2x Coisa - (10) Points" → {t, pts, n, bala}. */
export function partir(l) {
  const bala = /^\s*[•*·▪◦~–-]+\s+/.test(l), x = l.replace(/^\s*[•*·▪◦~–-]+\s+/, '').trim(), pm = [...x.matchAll(/[([]\s*\+?(\d+)\s*(?:pts|points|pontos)?\s*[)\]]/gi)].at(-1) || x.match(/[-:,]?\s*(\d+)\s*(?:pts|points|pontos)\b/i) || (!bala && x.match(/\s([1-9]\d{0,2}0)$/));
  let t = pm ? (x.slice(0, pm.index) + ' ' + x.slice(pm.index + pm[0].length)).replace(/\s*-?\s*(points|pts)?\s*$/i, '').replace(/\s*-\s*$/, '').trim() : x;
  t = t.replace(/\s*\[reinforced\]\s*$/i, '');
  const a = t.match(/^(\d+)\s*[x×]?\s+(.+)$/i), b = t.match(/^(.+?)\s+[x×]\s*(\d+)$/i);
  return { bala, t, pts: pm ? +pm[1] : 0, n: a ? +a[1] : b ? +b[2] : 0, s: a ? a[2] : b ? b[1] : t, ref: /\breinforced\b/i.test(l) };
}

/** Devolve {L, falhas} ou null se não encontrar unidades. f: fação, se já se souber. */
export function importar(ix, texto, fac) {
  const I = indice(ix), linhas = texto.replace(/(\S) +([•*]) +(?=\S)/g, '$1\n$2 ').split(/\r?\n/).map(l => l.replace(/```/g, '').trim()).filter(l => l && !/^[-=_*\s]+$/.test(l)).map(l => l.replace(/^-{2,}\s*(.*?)\s*-{2,}$/, '$1')), falhas = [];
  const pr = linhas.findIndex(l => /^(general'?s|roster|lead|main|regiment)\b.*regiment|^regiment\s*\d|^\*+\s*general/i.test(nm(l))), cab = pr < 0 ? linhas.slice(0, 14) : linhas.slice(0, pr), F0 = cab.map(nm);
  let f = fac || I.f.find(([n]) => F0.some(l => l.split(/\s*[|:]\s*/).some(p => p.replace(/\s*\(.*$/, '') === n)))?.[1] || I.f.find(([n]) => F0.some(l => l.includes(n)))?.[1];
  const semAor = k => { for (const a of ix.f.get(f)?.aor || []) if (k.startsWith(nm(a.n) + ' ')) return k.slice(a.n.length + 1); return k; };
  const acha = p => { for (const k of [semAor(chave(p.t)), chave(p.t), chave(p.s), chave(p.s).replace(/s$/, ''), chave(p.s) + 's']) { const l = I.u.get(k); if (l) return l; } return null; };
  if (!f) { const c = {}; for (const l of linhas) for (const u of acha(partir(l)) || []) c[u.f] = (c[u.f] || 0) + 1; f = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; }
  if (!f) return null;
  const L = { ...R.novaLista(f), nome: (linhas[0] || '').replace(/\s*\d{3,4}\s*\/\s*\d{3,4}.*$/, '').slice(0, 60) }, Fa = ix.f.get(f), semPts = s => nm(s).replace(/\s*-?\s*\(\s*\d+[^)]*\)\s*(points)?\s*$/, '').replace(/\s*\[.*$/, '').trim();
  if (f && I.f.some(([n]) => n === semPts(L.nome))) L.nome = '';
  // formação ou Army of Renown
  const pedacos = cab.flatMap(l => l.split(/\s*[|]\s*|, (?=[^,]*\(army of renown\))/i)).map(l => semPts(l.replace(/^(battle )?formation\s*[:-]\s*|^army of renown\s*[:-]\s*/i, '')));
  const A = Fa.aor.find(a => pedacos.some(p => p === nm(a.n) || p === nm(a.n).replace(/^the /, '') || p.startsWith(nm(a.n) + ' ('))); // há um Army of Renown e uma battle formation com o mesmo nome: só é o primeiro se a lista o disser
  if (A && (!Fa.form.some(x => nm(x[0]) === nm(A.n)) || cab.some(l => /army of renown/i.test(l)))) L.aor = A.id;
  const B = R.base(ix, L), palavras = s => s.replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean).map(w => w.replace(/s$/, '')).join(' '), solto = s => palavras(s.replace(/^the /, '')).replace(/ /g, ''), igual = (l, s) => (l.find(x => nm(x[0]) === s || nm(x[0]).replace(/^the /, '') === s.replace(/^the /, '')) || l.find(x => solto(nm(x[0])) === solto(s)))?.[0]; // singular ou plural, pontuação (Sentinels of the Bleak Citadel)
  L.form = pedacos.map(p => igual(B.form, p)).find(Boolean) || B.form.map(x => x[0]).filter(n => F0.some(l => ` ${palavras(l)} `.includes(` ${palavras(nm(n))} `))).sort((a, b) => b.length - a.length)[0] || null; // também no meio de uma linha do cabeçalho (Stormcast Eternals Thunderhead Host General's Handbook)
  const formLida = !!(L.form || L.aor);
  const campo = re => { for (const l of linhas) { const m = nm(l).match(re); if (m) return semPts(m[1]); } return null; };
  const lores = [['mag', /^spell lore\s*[-:]\s*(.+)$/, B.mag], ['ora', /^prayer lore\s*[-:]\s*(.+)$/, B.ora], ['man', /^manifestation lore\s*[-:]\s*(.+)$/, R.manifestacoes(ix, L)]];
  for (const [k, re, l] of lores) { const v = campo(re); if (v) { L[k] = igual(l, ALIAS[v] || v.replace(/\s*\(scourge of aqshy\)$/, '').replace(/^\w+ lore\s*[-:]\s*/, '')) || (L.aor && k !== 'man' && l.length === 1 ? l[0][0] : L.aor && B.man.length === 1 && v.includes(nm(B.A.n).replace(/^the /, '')) ? B.man[0][0] : null); if (!L[k] && !/^none|^-/.test(v)) falhas.push(`${k === 'mag' ? 'Spell' : k === 'ora' ? 'Prayer' : 'Manifestation'} lore: ${v}`); } }
  const ct = campo(/^battle tactics? cards?\s*[-:]\s*(.+)$/) || ''; L.cartas = ix.D.cartas.map(c => c[0]).filter(c => ct.includes(nm(c))).slice(0, 2);
  if (B.fases) L.fases = B.fases.filter(x => linhas.some(l => nm(l).includes(nm(x)))).slice(0, 3);
  // corpo
  const itens = new Map(); for (const t of B.tab) for (const i of t.i) { const k = nm(i[0]).replace(/^the /, ''); if (!itens.has(k)) itens.set(k, []); itens.get(k).push([t, i[0]]); }
  let zona = null, ult = null, geral = -1, chefe = -1; const soltas = [];
  for (const l of linhas.slice(pr < 0 ? 0 : pr)) {
    const n = nm(l).replace(/^[*#\s]+|[*#:\s]+$/g, '');
    if (/^(general'?s|roster|lead|main)\s+regiment/.test(n) || /^regiment\s*#?\d*(\s*\(.*)?$/.test(n)) { zona = 'reg'; L.regs.push({ h: null, us: [] }); if (/^general/.test(n)) chefe = L.regs.length - 1; ult = null; continue; }
    if (/^aux/.test(n)) { zona = 'aux'; ult = null; continue; }
    if (/^regiments? of renown\b/.test(n)) { zona = 'ror'; ult = null; const r = I.r.get(chave(partir(l).t)); if (r) L.ror = r.id; continue; }
    if (/^(faction )?terrain/.test(n)) { zona = 'terr'; ult = null; const m = n.match(/terrain\s*[-:]\s*(.+)/); if (m) L.terr = igual(B.terr, semPts(m[1])) || L.terr; continue; }
    if (/^(app|server version|data version|data|drops|wounds|created with|battle tactic|spell lore|prayer lore|manifestation lore|grand alliance|general's handbook)\b/.test(n)) continue;
    const p = partir(l);
    if (zona === 'terr') { const t = igual(B.terr, semPts(p.t)) || igual(B.terr, semPts(p.s)); if (t) L.terr = t; continue; }
    if (zona === 'ror') { const r = I.r.get(chave(p.t)); if (r) L.ror = r.id; continue; }
    if ((p.bala && !(p.pts >= 50 && acha(p))) || !acha(p)) {
      if (/^general$/.test(nm(p.t))) { if (zona === 'reg') geral = L.regs.length - 1; continue; }
      if (/^reinforced$/.test(nm(p.t))) { if (ult) { const u = ix.u.get(ult.u); if (u.ref) ult.r = 1; else falhas.push(`${u.n} cannot be reinforced`); } continue; }
      const k = semPts(p.t).replace(/^the /, ''), c = itens.get(k) || itens.get(k.replace(/^(heroic trait|artefact|artefact of power|enhancement|monstrous trait)\s*[:-]\s*/, ''));
      if (c && ult) { const u = ix.u.get(ult.u), b = c.find(([t]) => R.podeReceber(u, t)) || c[0]; (ult.m ||= []).push([R.chaveTab(b[0]), b[1]]); continue; }
      if (p.bala) { if (p.pts && ult) falhas.push(p.t); continue; } // equipamento e notas
    }
    const c = acha(p), r = I.r.get(chave(p.t));
    if (r && (!c || p.pts === r.c)) { L.ror = r.id; zona = 'ror'; continue; }
    if (!c) { ult = p.pts && !p.bala ? null : ult; if (p.pts && zona && !/\d{3,4}\s*\/\s*\d{3,4}/.test(l)) falhas.push(l.slice(0, 80)); continue; }
    const u = c.find(u => u.f === f && R.noRol(ix, L, u)) || (L.aor && c.find(u => R.noRol(ix, L, u))) || c.find(u => u.f === f); if (!u) { falhas.push(`${c[0].n} is not in this faction`); continue; }
    let q = 1, re = p.ref || (u.ref && u.c && p.pts === u.c * 2 && !p.n); if (p.n) { if (u.ref && p.n === u.t * 2 && (re || u.t > 1)) re = true; else if (p.n !== u.t) q = Math.min(6, p.n); }
    for (let i = 0; i < q; i++) { const e = { u: u.id, ...(re && u.ref ? { r: 1 } : {}) }; ult = e;
      if (zona === 'aux') L.aux.push(e); else if (zona === 'reg') { const g = L.regs.at(-1); if (!g.h) g.h = e; else if (!R.heroi(ix.u.get(g.h.u)) && R.heroi(u)) { g.us.push(g.h); g.h = e; } else g.us.push(e); } else soltas.push(e); }
  }
  for (const e of soltas) { const u = ix.u.get(e.u); if (R.heroi(u) || !L.regs.length) L.regs.push({ h: e, us: [] }); else L.regs.at(-1).us.push(e); }
  L.regs = L.regs.filter(g => g.h); if (!L.regs.length && !L.aux.length) return null;
  // sem general marcado: o WARMASTER, o General's Regiment ou o maior regimento
  const wm = L.regs.findIndex(g => R.eWarmaster(R.aorDe(ix, L), ix.u.get(g.h.u))), cheio = L.regs.findIndex(g => R.ocupados(ix, g) > 3);
  L.geral = Math.max(0, [geral, wm, chefe, cheio].find(i => i >= 0 && i < L.regs.length) ?? 0); if (!formLida && B.form.length) falhas.push('Battle formation not recognised');
  return { L, falhas: [...new Set(falhas)] };
}
