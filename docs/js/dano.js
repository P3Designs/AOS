// Calculadora de dano: probabilidades exatas da sequência de ataque (Core Rules 17.0 a 20.0).
// As habilidades das unidades vêm de efeitos.js, nas fações que já têm tabela. Nas outras, são os modificadores que o jogador liga.
import * as R from './regras.js';
import * as B from './batalha.js';
import * as E from './efeitos.js';
import { esc, ic, bIc, habilidade, ligaUnidade, avisoTextos, CORES } from './ui.js';

// ---------- contas ----------
/** "2D6+1" → probabilidades: índice = valor. */
export function dados(t) {
  const m = String(t || '').trim().match(/^(?:(\d*)D(\d+))?\+?(\d+)?$/i); if (!m || !t) return [1];
  let p = [1];
  for (let i = 0; m[2] && i < (+m[1] || 1); i++) { const n = Array(p.length + +m[2]).fill(0); p.forEach((x, a) => { for (let f = 1; f <= +m[2]; f++) n[a + f] += x / +m[2]; }); p = n; }
  return [...Array(+m[3] || 0).fill(0), ...p];
}
export const media = p => p.reduce((s, x, i) => s + x * i, 0);
const desvia = (p, k, min = 0) => { if (!k) return p; const n = []; p.forEach((x, i) => { const j = x || i ? Math.max(min, i + k) : i + k; if (j >= 0) n[j] = (n[j] || 0) + x; }); return Array.from(n, x => x || 0); };
/** Soma de duas distribuições. Tudo o que passa de max fica em max. */
export function soma(a, b, max) {
  const r = Array(Math.min(max, a.length + b.length - 2) + 1).fill(0);
  a.forEach((x, i) => { if (x) b.forEach((y, j) => { if (y) r[Math.min(max, i + j)] += x * y; }); });
  return r;
}
function vezes(p, n, max) { let r = [1], b = p; while (n) { if (n & 1) r = soma(r, b, max); n >>= 1; if (n) b = soma(b, b, max); } return r; }
const junta = (...l) => { const r = []; for (const [p, w] of l) p.forEach((x, i) => { r[i] = (r[i] || 0) + x * w; }); return Array.from(r, x => x || 0); };
/** Tira de cada ponto de dano a hipótese de ward. */
function comWard(p, w) {
  if (!w || w > 6) return p;
  const passa = (w - 1) / 6, um = [1 - passa, passa]; let b = [1], r = [];
  p.forEach((x, i) => { if (i) b = soma(b, um, 1e9); r = junta([r, 1], [b, x]); }); return r;
}
const entre = (v, a, b) => Math.min(b, Math.max(a, v));
const alvoDe = s => parseInt(s) || 7;

/** Habilidades da arma que contam, já com o que foi acrescentado. */
export function habilidadesArma(w) { return (w[7] || '').split(/, (?![^(]*\))/).filter(Boolean); }

/**
 * Distribuição do dano de 1 ataque.
 * a: {acerto, ferir, rend, dano, carga, aoa, crit5, crit, e: efeitos das habilidades, já só os desta arma}; d: {acerto, ferir, salvar, aod, ward, semRend, carga, ks, save}
 */
export function ataque(w, a, d) {
  const e = a.e || {}, da = habilidadesArma(w), comp = da.includes('Companion'), hs = d.semhab ? da.filter(h => h === 'Companion') : [...new Set([...da, ...(e.habs || [])])], m = k => (comp && !e.semcomp ? Math.min(0, a[k] || 0) : a[k] || 0) + (e[k] || 0), nd = v => e.semneg ? Math.max(0, v || 0) : v || 0;
  const acerto = entre(m('acerto') + (a.aoa ? 1 : 0) + nd((d.acerto || 0) + (e.dacerto || 0)), -1, 1), ferir = entre(m('ferir') + nd((d.ferir || 0) + (e.dferir || 0)), -1, 1);
  const H = alvoDe(w[3]), W = alvoDe(w[4]), especial = !w[6] || w[4] === '*'; // cada acerto faz dano mortal: D3, ou o Damage do perfil
  let dano = especial ? dados(w[6] || 'D3') : desvia(dados(e.danofixo ? String(e.danofixo) : w[6]), m('dano') + (a.carga && hs.includes('Charge (+1 Damage)') ? 1 : 0), 1);
  if (e.x2dano && !especial) dano = desvia(dados(w[6]).reduce((r, x, k) => { r[2 * k] = x; return r; }, Array(dados(w[6]).length * 2 - 1).fill(0)), m('dano') + (a.carga && hs.includes('Charge (+1 Damage)') ? 1 : 0), 1);
  if (d.menosdano) dano = desvia(dano, -d.menosdano, 1);
  dano = comWard(dano, d.ward);
  let rend = (parseInt(w[5]) || 0) + m('rend');
  for (const h of hs) { const x = h.match(/^Anti-(.+) \(\+1 Rend\)$/i); if (x && (/^charge$/i.test(x[1]) ? d.carga : d.ks.has(x[1].toUpperCase()))) rend++; }
  rend = Math.max(0, rend - (d.menosrend || 0)); if (d.semRend) rend = 0;
  const bs = (d.salvar || 0) + (d.aod ? 1 : 0), ms = d.ignora ? 0 : Math.min(1, (d.sembonus ? Math.min(0, d.salvar || 0) : bs) - rend), S = alvoDe(d.save);
  let salva = 0, fere = 0; for (let f = 2; f <= 6; f++) { if (f + ms >= S || d.save5 && f > 4) salva++; if (f + ferir >= W && f > (d.minfer || 0)) fere++; }
  const falha = 1 - salva / 6, pf = fere / 6, golpe = q => junta([[1], 1 - q], [dano, q]);
  const normal = especial ? dano : golpe(pf * falha);
  const tipos = new Set(hs.filter(h => h.startsWith('Crit '))); if (a.crit && !comp) tipos.add(a.crit); if (e.crit) tipos.add(e.crit); if (d.semhab) tipos.clear();
  // com várias habilidades de crítico escolhe-se 1: aqui, a que dá mais dano
  const opcoes = especial || d.semcrit ? [] : [...tipos].map(t => t === 'Crit (Mortal)' ? { mortal: 1, p: dano } : t === 'Crit (2 Hits)' ? { p: soma(normal, normal, 1e9) } : t === 'Crit (Auto-wound)' ? { p: golpe(falha) } : null).filter(Boolean);
  const cmin = Math.min(a.crit5 && !comp ? 5 : 6, e.crit5 > 1 ? e.crit5 : e.crit5 ? 5 : 6), porCrit = e.critx && !d.semcrit ? comWard(e.critx, d.ward) : null, calc = o => {
    const partes = [];
    for (let f = 1; f <= 6; f++) { const crit = f >= cmin, entra = f > 1 && f > (d.minhit || 0) && f + acerto >= H && (crit && !d.semcrit || !d.socrit), p = crit && o && (entra || o.mortal) ? o.p : entra ? normal : [1]; partes.push([crit && porCrit ? soma(p, porCrit, 1e9) : p, 1 / 6]); }
    return junta(...partes);
  };
  return [null, ...opcoes].map(calc).reduce((x, y) => media(y) > media(x) + 1e-12 ? y : x);
}

const campeoes = u => { const c = u.k.find(k => /^CHAMPION/.test(k)), m = c?.match(/\(1\/(\d+)\)/); return !c ? 0 : m ? x => Math.max(1, Math.floor(x / m[1])) : () => 1; };
export const tamanho = (u, r) => u.t * (r ? 2 : 1);
/** Quantas miniaturas usam cada arma, com n miniaturas a atacar. As baixas saem primeiro das armas normais. */
export function equipamento(u, A) {
  const tot = A.tot || tamanho(u, A.r), n = Math.min(tot, A.n ?? tot), k = tot / u.t, falta = tot - n, esp = new Set(u.nc || []);
  return u.w.map((w, i) => {
    if (u.alt && u.alt.some(o => o.includes(i)) && !u.alt[A.alt || 0]?.includes(i)) return 0;
    if (A.q?.[i] !== undefined) return Math.min(n, A.q[i]);
    const b = Math.round((u.q ? u.q[i] : u.t) * k);
    return esp.has(i) ? Math.min(n, b) : Math.min(n, Math.max(b ? 1 : 0, b - falta));
  });
}

const SOMAM = ['acerto', 'ferir', 'rend', 'dano', 'ataques'];
const binomial = (n, p) => vezes([1 - p, p], n, 400);
/** Junta os efeitos dos dois lados que tocam nesta arma. */
function daArma(fa, fd, w, comp, solta) {
  const e = { semcomp: fa.some(x => x.e.semcomp) };
  for (const x of fa) { if (!E.naArma(x, w, comp) || x.w === 'melhor' && !solta) continue; const so = comp && !e.semcomp && (!x.w || ['melhor', 'sede'].includes(x.w));
    for (const k of SOMAM) if (x.e[k] && (!so || x.e[k] < 0)) e[k] = (e[k] || 0) + x.e[k];
    if (!so && x.e.hab) (e.habs ||= []).push(x.e.hab);
    if (!so) for (const k of ['x2', 'x2dano', 'danofixo', 'fixo', 'ataquesd', 'crit', 'crit5', 'critx']) if (x.e[k]) e[k] = x.e[k]; }
  for (const x of fa) for (const k of ['meio', 'semneg']) if (x.e[k] && E.naArma(x, w, comp) && (x.w !== 'melhor' || solta)) e[k] = 1;
  for (const x of fd) if (E.naArma(x, w, comp)) for (const [k, z] of [['ataques', 'ataques'], ['acerto', 'dacerto'], ['ferir', 'dferir'], ['rend', 'rend']]) if (x.e[k]) e[z] = (e[z] || 0) + x.e[k];
  return e;
}
/** Ward que conta: o melhor entre o do perfil e os das habilidades. */
function wardDe(v, fd) {
  const l = [parseInt(v.s[4]) || 0, ...fd.filter(x => !x.e.wardmais).map(x => x.e.ward || 0)].filter(Boolean), b = l.length ? Math.min(...l) : 7, s = fd.some(x => x.e.wardmais) ? (b === 6 ? 5 : Math.min(b, 6)) : b;
  return s > 6 ? 0 : s;
}

/**
 * Resultado de um ataque completo. A: {u, r, n, alt, q, carga, ferida…}; D: {u, r, n, …}.
 * fx: efeitos das habilidades de cada lado (efeitos.js, ligados). Sem eles, só contam os perfis e o que se ligou à mão.
 */
export function calcular(A, D, fase) {
  const u = A.u, v = D.u, totA = A.tot || tamanho(u, A.r), val = x => E.vale(x, A, D, fase, totA), fa = (A.fx || []).filter(x => x.l === 'a' && val(x)), fd = (D.fx || []).filter(x => x.l === 'd' && val(x)), um1 = k => fd.reduce((s, x) => s + (x.e[k] || 0), 0);
  const hp = (parseInt(v.s[3]) || 1) + um1('vida'), totD = D.tot || tamanho(v, D.r), nD = Math.min(totD, D.n ?? totD), max = hp * nD - (D.dano || 0);
  const d = { ...D, save: v.s[1], ks: v.ks, ward: D.ward === 0 || fa.some(x => x.e.semward) ? 0 : D.ward || wardDe(v, fd), salvar: (D.salvar || 0) + um1('salvar') - fa.reduce((s, x) => s + (x.e.desalva || 0), 0) };
  for (const x of fd) if (x.e.save && x.e.save < alvoDe(d.save)) d.save = `${x.e.save}+`;
  if (um1('semrend')) { d.semRend = 1; d.salvar = Math.max(0, d.salvar); }
  for (const k of ['ignora', 'sembonus', 'semcrit', 'semhab', 'save5', 'socrit', 'menosdano', 'menosrend']) d[k] = um1(k);
  for (const k of ['minhit', 'minfer']) d[k] = Math.max(0, ...fd.map(x => x.e[k] || 0));
  if (fa.some(x => x.e.cortabonus)) d.sembonus = 1;
  if (d.ward && D.ward === undefined) d.ward = Math.max(2, d.ward - um1('maisward'));
  if (d.ward) d.ward += fa.reduce((s, x) => s + (x.e.desward || 0), 0); // passa de 6+: deixa de haver ward
  const q = equipamento(u, A), c = campeoes(u), besta = u.ks.has('BEAST');
  const arma = (w, i, solta) => {
    const comp = habilidadesArma(w).includes('Companion'), e = daArma(fa, fd, w, comp, solta), nc = c && (!comp || besta) && !u.nc?.includes(i) ? Math.min(q[i], c(totA)) : 0;
    const bd = A.ferida && u.bd?.[1].find(x => x[0] === i), car = dados(e.fixo ? String(e.fixo) : bd ? bd[1] : w[2]), dobro = e.x2 ? car.reduce((r, x, k) => { r[2 * k] = x; return r; }, Array(car.length * 2 - 1).fill(0)) : e.meio ? car.reduce((r, x, k) => { const j = Math.ceil(k / 2); r[j] = (r[j] || 0) + x; return r; }, []) : car;
    const base0 = desvia(dobro, (comp && !e.semcomp ? Math.min(0, A.ataques || 0) : A.ataques || 0) + (e.ataques || 0), 1), base = e.ataquesd ? soma(base0, dados(e.ataquesd), 1e9) : base0, um = ataque(w, { ...A, e }, d);
    return { base, nc, um, atq: media(base) * q[i] + nc };
  };
  const usa = u.w.map((w, i) => !!w[1] === (fase === 'tiro') && !!q[i]), feitas = u.w.map((w, i) => usa[i] ? arma(w, i) : null);
  if (fa.some(x => x.w === 'melhor')) { let m = -1, g = 0; u.w.forEach((w, i) => { if (!usa[i]) return; const z = arma(w, i, 1), x = z.atq * media(z.um) - feitas[i].atq * media(feitas[i].um); if (x > g) { g = x; m = i; } }); if (m >= 0) feitas[m] = arma(u.w[m], m, 1); }
  const armas = [], golpes = Math.max(1, ...fa.map(x => x.e.golpes || 1)); let pmf = [1], med = 0;
  feitas.forEach((z, i) => {
    if (!z) return; const { base, nc, um } = z;
    const porMini = extra => { let r = [], pot = [1]; desvia(base, extra).forEach((x, k) => { if (k) pot = soma(pot, um, max); if (x) r = junta([r, 1], [pot, x]); }); return r; };
    const atq = z.atq * golpes, p = soma(vezes(porMini(0), q[i] - nc, max), nc ? vezes(porMini(1), nc, max) : [1], max);
    pmf = soma(pmf, p, max); med += atq * media(um); armas.push({ i, n: u.w[i][0], q: q[i], atq, dano: atq * media(um) });
  });
  if (golpes > 1) pmf = vezes(pmf, golpes, max);
  for (const x of fa) { // dano mortal que não vem das armas
    const y = x.e, p = y.mortal || (y.md ? binomial(y.mdfer ? Math.max(y.md[0], A.sofrido || 0) : y.md[0], (7 - y.md[1]) / 6) : y.mdalvo ? binomial(Math.min(y.mdalvo[0], nD), (7 - y.mdalvo[1]) / 6) : y.mdmini ? binomial(y.mdmini[0] * Math.min(totA, A.n ?? totA), (7 - y.mdmini[1]) / 6) : null);
    if (!p) continue; const z = comWard(p, d.ward); pmf = soma(pmf, z, max); med += media(z); armas.push({ i: -1, n: x.nome, dano: media(z) });
  }
  const tira = Math.min(um1('ignorauns'), max); // ignora os primeiros pontos de dano da fase
  if (tira) { pmf = desvia(pmf, -tira, 0); med = Math.max(0, med - tira * (1 - (pmf[0] || 0))); }
  const pelo = x => x > max ? 0 : pmf.slice(Math.max(0, x)).reduce((a, b) => a + b, 0), feito = D.dano || 0;
  return { armas, media: med, max, hp, n: nD, pmf, pelo, destroi: pelo(max), mortes: pmf.reduce((s, x, i) => s + x * Math.floor((i + feito) / hp), 0), minis: k => pelo(k * hp - feito) };
}

// ---------- estado ----------
export const novo = () => ({ v: 1, fase: 'combate', lista: null, a: { u: null }, d: { u: null } });
const TIPOS = ['Crit (2 Hits)', 'Crit (Auto-wound)', 'Crit (Mortal)'];
/** Aceita só a forma esperada: vem do armazenamento do browser. */
export function sanear(ix, C) {
  if (C?.v !== 1 || !C.a || !C.d) return novo();
  if (!TIPOS_ALVO.includes(C.tipo || '')) delete C.tipo;
  if (!WARDS.includes(C.wl || 0)) delete C.wl;
  for (const l of ['a', 'd']) { if (!ix.u.has(C[l].u)) C[l] = { u: null }; if (C[l].cx) C[l].cx = E.sanearCtx(ix, C[l].cx); if (C[l].m && !Array.isArray(C[l].m)) delete C[l].m; if (C[l].ef && typeof C[l].ef !== 'object') delete C[l].ef; }
  return C;
}
export const temFase = (u, f) => u.w.some(w => !!w[1] === (f === 'tiro'));
/** Muda a unidade de um lado. As condições da unidade anterior não passam para a nova. de: {cx: contexto da lista de onde vem, m: melhorias}. */
export function por(ix, C, lado, uid, r, tot, de = {}) {
  const u = ix.u.get(uid); C[lado] = { u: uid, ...(r ? { r: 1 } : {}), ...(tot && tot !== u.t ? { tot } : {}), ...(de.cx ? { cx: de.cx } : {}), ...(de.m?.length ? { m: de.m } : {}) };
  if (lado === 'a' && !temFase(u, C.fase)) C.fase = C.fase === 'tiro' ? 'combate' : 'tiro';
}
export function trocar(ix, C) {
  const p = x => ({ u: x.u, ...(x.r ? { r: 1 } : {}), ...(x.tot ? { tot: x.tot } : {}), ...(x.n !== undefined ? { n: x.n } : {}), ...(x.carga ? { carga: 1 } : {}), ...(x.cx ? { cx: x.cx } : {}), ...(x.m ? { m: x.m } : {}), ...(x.ef ? { ef: x.ef } : {}) }), a = p(C.d), d = p(C.a);
  if (C.a.aoa) d.salvar = -1; // All-out Attack tira 1 aos saves até ao fim do turno
  C.a = a; C.d = d; const u = ix.u.get(a.u); if (u && !temFase(u, C.fase)) C.fase = C.fase === 'tiro' ? 'combate' : 'tiro';
}
export const LIMITES = { acerto: [-1, 1], ferir: [-1, 1], rend: [-2, 3], ataques: [-1, 4], dano: [-1, 3], salvar: [-3, 2] };
const habs = (ix, x, l) => E.possiveis(ix, ix.u.get(x.u), l, { ctx: x.cx || null, m: x.m, esc: x.ef });
/** A partir de quanto dano a unidade muda: Battle Damaged ou uma habilidade. */
const limiar = (ix, u) => u.bd?.[0] || E.possiveis(ix, u, 'a', {}).flatMap(y => y.l).find(y => y.se?.fer)?.se.fer || 0;
const obj = (ix, x, l) => { const u = ix.u.get(x.u); return { ...x, u, sofrido: x.ferida ? limiar(ix, u) : 0, fx: E.ligados(ix, u, l, { ctx: x.cx || null, m: x.m, esc: x.ef }) }; };
export const resultado = (ix, C) => C.a.u && C.d.u ? calcular(obj(ix, C.a, 'a'), obj(ix, C.d, 'd'), C.fase) : null;
export const SAVES = [2, 3, 4, 5, 6], WARDS = [0, 6, 5, 4, 3], TIPOS_ALVO = ['', 'INFANTRY', 'CAVALRY', 'BEAST', 'MONSTER', 'HERO', 'charge'];
/** Alvo só com um save e um ward: 10 miniaturas, sem habilidades, com a keyword pedida. */
const manequim = (save, tipo) => ({ u: { s: ['', `${save}+`, '1', '1', ''], t: 10, ks: new Set(tipo && tipo !== 'charge' ? [tipo] : []), w: [], k: [] }, carga: tipo === 'charge' });
/** Dano médio do atacante escolhido contra cada save (linhas) e ward (colunas). */
export const porSave = (ix, C) => { const A = obj(ix, C.a, 'a'); return SAVES.map(s => WARDS.map(w => calcular(A, { ...manequim(s, C.tipo), ward: w }, C.fase).media)); };
/** O mesmo para a lista inteira, com o ward escolhido em C.wl. */
export function listaPorSave(ix, L, C) {
  const cx = B.contexto(ix, L), vistas = new Set();
  return B.emJogo(ix, L).filter(x => { const k = `${x.u.id}|${x.e.r || ''}|${x.ror ? x.m : ''}|${x.ms || ''}`; return temFase(x.u, C.fase) && !vistas.has(k) && vistas.add(k); }).map(x => {
    const A = { u: x.u, r: x.e.r, tot: x.ror ? x.m : undefined, carga: C.a.carga, aoa: C.a.aoa, fx: E.ligados(ix, x.u, 'a', { ctx: cx, m: x.ms }) };
    return { u: x.u, r: x.e.r, ms: (x.ms || []).filter(i => ix.D.ef?.[x.u.f]?.h[i]).map(i => ix.D.hab[i][0]), d: SAVES.map(s => calcular(A, { ...manequim(s, C.tipo), ward: C.wl || 0 }, C.fase).media) };
  }).filter((x, i, l) => l.findIndex(y => y.u === x.u && y.r === x.r && `${y.d}` === `${x.d}`) === i).sort((a, b) => b.d[2] - a.d[2]);
}
/** Liga ou desliga uma habilidade. Num grupo (as Pledges) só fica uma. */
export function ligar(ix, x, l, id, v) {
  const p = habs(ix, x, l), g = p.find(y => y.id === id)?.g; x.ef = { ...x.ef };
  if (v && g) for (const s of ['a', 'd']) for (const y of habs(ix, x, s)) if (y.g === g && y.id !== id) delete x.ef[y.id];
  x.ef[id] = v ? 1 : 0;
}

/** Todas as unidades da lista contra o mesmo alvo, com as habilidades que estão sempre ativas. */
export function comparar(ix, L, C) {
  const D = obj(ix, C.d, 'd'), cx = B.contexto(ix, L), vistas = new Set();
  return B.emJogo(ix, L).filter(x => { const k = `${x.u.id}|${x.e.r || ''}|${x.ror ? x.m : ''}|${x.ms || ''}`; return temFase(x.u, C.fase) && !vistas.has(k) && vistas.add(k); })
    .map(x => { const tot = x.ror ? x.m : undefined, pts = x.ror ? 0 : R.custoUnidade(ix, x.e), r = calcular({ u: x.u, r: x.e.r, tot, carga: C.a.carga, aoa: C.a.aoa, fx: E.ligados(ix, x.u, 'a', { ctx: cx, m: x.ms }) }, D, C.fase); return { u: x.u, c: x.c, r: x.e.r, tot, pts, media: r.media, destroi: r.destroi }; })
    .sort((a, b) => b.media - a.media);
}

// ---------- ecrã ----------
export const num = x => x.toLocaleString('pt-PT', { maximumFractionDigits: x >= 100 ? 0 : 1, minimumFractionDigits: x >= 100 ? 0 : 1 });
export const pct = x => x > 0 && x < .01 ? '<1%' : x < 1 && x > .99 ? '>99%' : `${Math.round(x * 100)}%`;
const sinal = v => v > 0 ? `+${v}` : `${v}`.replace('-', '−');
const troca = (l, k, v, t, s = '') => `<label class="troca"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><input type="checkbox" data-dano="${l}.${k}" data-k="${l}${k}"${v ? ' checked' : ''}></label>`;
const passo = (l, k, v, t, min, max, mostra = sinal) => `<div class="troca"><span><b>${t}</b></span><div class="passo"><button data-a="dano-mais" data-l="${l}" data-c="${k}" data-n="-1" data-k="${l}${k}-" aria-label="Menos 1, ${esc(t)}"${v <= min ? ' disabled' : ''}>−</button><b>${mostra(v)}</b><button data-a="dano-mais" data-l="${l}" data-c="${k}" data-n="1" data-k="${l}${k}+" aria-label="Mais 1, ${esc(t)}"${v >= max ? ' disabled' : ''}>+</button></div></div>`;
const tiras = (a, l, sel) => `<div class="acoes">${l.map(([v, n]) => `<button class="tira" data-a="${a}" data-v="${esc(v)}" data-k="${a}${esc(v)}" aria-pressed="${v === sel}">${esc(n)}</button>`).join('')}</div>`;

function lado(ix, C, l) {
  const x = C[l], u = ix.u.get(x.u), rot = l === 'a' ? 'Atacante' : 'Alvo';
  if (!u) return `<div class="grupo"><button class="linha por" data-a="dano-escolher" data-l="${l}" data-k="esc${l}"><span><small>${rot}</small><b>Escolher unidade</b></span>${ic('seta')}</button></div>`;
  const tot = x.tot || tamanho(u, x.r), n = x.n ?? tot, s = u.s;
  return `<div class="grupo"><button class="linha" data-a="dano-escolher" data-l="${l}" data-k="esc${l}"><span><small>${rot}, ${esc(ix.f.get(u.f).n)}</small><b>${esc(u.n)}</b>${l === 'd' ? `<small>Save ${esc(s[1])}, Health ${esc(s[3])}${s[4] ? `, Ward ${esc(s[4])}` : ''}</small>` : ''}</span>${ic('seta')}</button>
    ${u.ref && !x.tot ? troca(l, 'r', x.r, 'Reforçada', `${u.t * 2} miniaturas`) : ''}${tot > 1 ? passo(l, 'n', n, l === 'a' ? 'Miniaturas a atacar' : 'Miniaturas vivas', 1, tot, v => `${v}`) : ''}
    ${l === 'd' && tot === 1 && parseInt(s[3]) > 1 ? passo('d', 'dano', x.dano || 0, 'Dano que já tem', 0, parseInt(s[3]) - 1, v => `${v}`) : ''}</div>`;
}

const barra = (t, p) => `<div class="prob"><span>${t}</span><i><u style="width:${p * 100}%"></u></i><b>${pct(p)}</b></div>`;
function barras(r, v) {
  const l = [];
  if (r.n > 1) { // à volta do resultado provável, e sempre o "destruir"
    const meio = Math.round(r.mortes), ks = new Set([1, meio - 2, meio - 1, meio, meio + 1, meio + 2].filter(k => k >= 1 && k < r.n));
    for (const k of [...ks].sort((a, b) => a - b)) l.push(barra(`Matar ${k} ou mais`, r.minis(k)));
  } else for (const f of [.25, .5, .75]) { const x = Math.ceil(r.max * f); if (x < r.max) l.push(barra(`${x} de dano ou mais`, r.pelo(x))); }
  return [...new Set(l)].join('') + barra('<b>Destruir a unidade</b>', r.destroi);
}

const UTEIS = new Set(['combate', 'tiro', 'investida', 'defesa', 'geral', 'heroi']);
function regrasQueMudam(ix, u, l) {
  const ids = (u.h || []).filter(i => { const h = ix.D.hab[i]; return UTEIS.has(h[2]) && h[0] !== 'Battle Damaged'; });
  return ids.length ? `<details><summary><span>Regras de ${esc(u.n)} <small class="mut">${ids.length}</small></span>${ic('seta')}</summary><div>${ids.map(i => habilidade(ix, i, { liga: ligaUnidade(ix, u) })).join('')}</div></details>` : '';
}

const linhaHab = (x, l) => `<label class="troca"><span><b>${esc(x.n)}</b><small>${esc(E.resumo(x))}</small>${x.nota ? `<small class="onde">${esc(x.nota)}</small>` : ''}</span><input type="checkbox" data-ef="${l}" data-i="${x.id}" data-k="ef${l}${x.id}"${x.on ? ' checked' : ''}></label>`;
/** As habilidades que podem entrar na conta, deste lado e nesta fase. */
function secHabs(ix, C, l) {
  const x = C[l], p = habs(ix, x, l).filter(y => y.l.some(e => !e.f || e.f === C.fase)), cima = p.filter(y => y.on || !y.extra), mais = p.filter(y => !cima.includes(y)), d = 'ef-' + l, nc = E.naoContadas(ix, ix.u.get(x.u), x.m);
  return `${cima.length ? `<h3 class="sub">Habilidades</h3><div class="grupo">${cima.map(y => linhaHab(y, l)).join('')}</div>` : ''}${mais.length ? `<details data-d="${d}"${C.abertos?.[d] ? ' open' : ''}><summary><span>Melhorias, formações e Armies of Renown <small class="mut">${mais.length}</small></span>${ic('seta')}</summary><div><div class="grupo">${mais.map(y => linhaHab(y, l)).join('')}</div></div></details>` : ''}${nc.length ? `<p class="mut nt">Não contado: ${esc(nc.join(', '))}.</p>` : ''}`;
}

const quente = (v, mx) => `style="--q:${Math.round(v / (mx || 1) * 45)}%;--t:var(--bom)"`;
const grelhaS = (cab, linhas, mx) => `<div class="grelha saves"><table><thead><tr>${cab.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(([t, v]) => `<tr><th scope="row">${t}</th>${v.map(x => `<td ${quente(x, mx)}>${num(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

/** A unidade escolhida contra cada Save e Ward é o resultado principal. Um alvo concreto é opcional. */
export function ecra(ix, C, listas) {
  const a = ix.u.get(C.a.u), d = ix.u.get(C.d.u), r = resultado(ix, C), A = C.a, D = C.d, sec = (t, c, x = '') => `<section class="sec"><header><h2>${t}</h2>${x ? `<span>${x}</span>` : ''}</header>${c}</section>`;
  const q = a && equipamento(a, { ...A, u: a }), doLado = i => !!a.w[i][1] === (C.fase === 'tiro'), tot = a && (A.tot || tamanho(a, A.r));
  const equip = a ? (a.alt ? `<div class="troca"><span><b>Arma</b></span>${tiras('dano-alt', a.alt.map((o, i) => [String(i), a.w[o[0]][0].split(': ').pop()]), String(A.alt || 0))}</div>` : '')
    + (a.q ? a.w.map((w, i) => doLado(i) ? passo('a', `q${i}`, q[i], esc(w[0]), 0, Math.min(tot, A.n ?? tot), v => `${v}`) : '').join('') : '') : '';
  const L = listas.find(l => l.id === C.lista) || null, cmp = L && d && a ? comparar(ix, L, C) : [], ward = D.ward === undefined ? '' : String(D.ward);
  const m = a && porSave(ix, C), ls = a && L ? listaPorSave(ix, L, C) : [], us = [a, d].filter(Boolean), sem = [...new Set(us.filter(u => !E.tem(ix, u.f)).map(u => ix.f.get(u.f).n))];
  return `<header class="faixa"><div class="col"><div class="topo">${bIc('volta', 'Voltar', 'dano-sair')}<h1 class="tit">Calculadora de dano</h1>${a && d ? bIc('troca', 'Trocar atacante e alvo', 'dano-trocar') : ''}</div></div></header>
  <main class="col editor">
    <div>${lado(ix, C, 'a')}</div>
    ${a ? `<div class="duplo claro" role="group" aria-label="Tipo de ataque">${[['combate', 'Combate'], ['tiro', 'Tiro']].map(([k, n]) => `<button data-a="dano-fase" data-v="${k}" data-k="f${k}" aria-pressed="${C.fase === k}"${temFase(a, k) ? '' : ' disabled'}>${n}</button>`).join('')}</div>` : '<p class="mut">Escolhe uma unidade e vê logo o dano médio dela contra cada Save e Ward.</p>'}
    ${a ? sec('Dano médio', `${grelhaS(['Save', ...WARDS.map(w => w ? `Ward ${w}+` : 'Sem ward')], m.map((v, i) => [`${SAVES[i]}+`, v]), Math.max(...m.flat()))}
      <h3 class="sub">Contra</h3>${tiras('dano-tipo', TIPOS_ALVO.map(t => [t, !t ? 'Qualquer alvo' : t === 'charge' ? 'Quem fez charge' : t]), C.tipo || '')}`) : ''}
    ${equip ? sec('Equipamento', `<div class="grupo">${equip}</div>`) : ''}
    ${a ? sec('Bónus', `<div class="grupo">${troca('a', 'carga', A.carga, 'Fez charge neste turno')}${troca('a', 'aoa', A.aoa, 'All-out Attack', '+1 para acertar, também nas armas Companion')}${limiar(ix, a) ? troca('a', 'ferida', A.ferida, a.bd ? 'Battle Damaged' : 'Já tem dano', `Tem ${limiar(ix, a)} ou mais de dano`) : ''}</div>
      <h3 class="sub">Modificadores</h3><div class="grupo">${passo('a', 'acerto', A.acerto || 0, 'Hit roll', ...LIMITES.acerto)}${passo('a', 'ferir', A.ferir || 0, 'Wound roll', ...LIMITES.ferir)}${passo('a', 'ataques', A.ataques || 0, 'Attacks', ...LIMITES.ataques)}${passo('a', 'rend', A.rend || 0, 'Rend', ...LIMITES.rend)}${passo('a', 'dano', A.dano || 0, 'Damage', ...LIMITES.dano)}${troca('a', 'crit5', A.crit5, 'Crítico com 5+', 'Só muda o dano em armas com Crit')}
        <div class="troca alta"><span><b>Dar às armas</b></span>${tiras('dano-crit', [['', 'Nada'], ...TIPOS.map(t => [t, t])], A.crit || '')}</div></div><p class="mut nt">Estes bónus não contam para as armas Companion.</p>${secHabs(ix, C, 'a')}`) : ''}
    ${a ? sec('A tua lista', listas.length ? `${tiras('dano-lista', listas.map(l => [l.id, l.nome || 'Lista sem nome']), C.lista)}${ls.length ? `<h3 class="sub">Ward do alvo</h3>${tiras('dano-wl', WARDS.map(w => [String(w), w ? `${w}+` : 'Sem ward']), String(C.wl || 0))}${grelhaS(['Save', ...SAVES.map(x => `${x}+`)], ls.map(x => [esc(x.u.n) + (x.r ? ' (reforçada)' : '') + (ls.some(y => y !== x && y.u === x.u) && x.ms.length ? `<small>${esc(x.ms.join(', '))}</small>` : ''), x.d]), Math.max(...ls.flatMap(x => x.d)))}<p class="mut nt">Dano médio ${C.wl ? `contra ward ${C.wl}+` : 'sem ward'}, com todas as miniaturas. Usa o charge, o All-out Attack e o tipo de alvo escolhidos em cima.</p>` : L ? `<p class="mut">Ninguém nesta lista ataca de ${C.fase === 'tiro' ? 'longe' : 'perto'}.</p>` : ''}` : '<p class="mut">Quando tiveres uma lista, vês aqui o dano de todas as unidades dela.</p>') : ''}
    ${a ? sec('Uma unidade concreta', `<p class="mut nt">Opcional. Conta também as habilidades e o Health do alvo.</p>${lado(ix, C, 'd')}${r ? `<button class="mais" data-a="dano-tirar">Tirar o alvo</button>
      <div class="grupo probs">${barras(r, d)}</div><div class="grupo"><table class="mini"><thead><tr><th>Arma</th><th>Minis</th><th>Ataques</th><th>Dano médio</th></tr></thead><tbody>${r.armas.map(x => `<tr><td><b>${esc(x.n)}</b>${x.i < 0 ? '<small>Dano mortal</small>' : a.w[x.i][7] ? `<small>${esc(a.w[x.i][7])}</small>` : ''}</td><td>${x.q ?? '-'}</td><td>${x.i < 0 ? '-' : num(x.atq)}</td><td><b>${num(x.dano)}</b></td></tr>`).join('') || '<tr><td colspan="4">Nenhuma miniatura com armas desta fase.</td></tr>'}</tbody></table></div>
      <h3 class="sub">Defesa do alvo</h3><div class="grupo">${troca('d', 'carga', D.carga, 'Fez charge neste turno', 'Conta para Anti-charge')}${troca('d', 'aod', D.aod, 'All-out Defence', '+1 para salvar')}${troca('d', 'acerto', D.acerto, '−1 para acertar', 'Cover e habilidades semelhantes')}</div>${secHabs(ix, C, 'd')}
      <details data-d="mod-d"${C.abertos?.['mod-d'] ? ' open' : ''}><summary><span>Outros bónus do alvo</span>${ic('seta')}</summary><div><div class="grupo">${passo('d', 'salvar', D.salvar || 0, 'Save roll', ...LIMITES.salvar)}${troca('d', 'ferir', D.ferir, '−1 para ferir')}${troca('d', 'semRend', D.semRend, 'Ignora Rend')}<div class="troca alta"><span><b>Ward</b></span>${tiras('dano-ward', [['', `Do perfil (${d.s[4] || 'nenhum'})`], ['0', 'Sem ward'], ...[6, 5, 4, 3].map(w => [String(w), `${w}+`])], ward)}</div></div></div></details>
      ${cmp.length ? `<h3 class="sub">A tua lista contra este alvo</h3><div class="grupo"><table class="mini"><thead><tr><th>Unidade</th><th>Dano</th><th>Por 100 pts</th><th>Destruir</th></tr></thead><tbody>${cmp.map(x => `<tr><td><button data-a="dano-usar" data-u="${x.u.id}" data-r="${x.r || ''}" data-t="${x.tot || ''}" data-c="${esc(x.c)}"><b>${esc(x.u.n)}</b>${x.r ? '<small>Reforçada</small>' : ''}</button></td><td><b>${num(x.media)}</b></td><td>${x.pts ? num(x.media / x.pts * 100) : '-'}</td><td>${pct(x.destroi)}</td></tr>`).join('')}</tbody></table></div>` : ''}` : ''}`) : ''}
    ${a ? sec('Regras que podem mudar a conta', `<p class="mut nt">As armas e o champion já contam. ${sem.length ? `As habilidades de ${esc(sem.join(' e '))} ainda não: lê-as e liga em cima os bónus que se aplicam.` : 'As habilidades com números estão em cima: as que estão sempre ativas já vêm ligadas.'}</p>${avisoTextos()}<div class="rq">${[...new Set(us)].map(u => regrasQueMudam(ix, u)).join('')}</div>`) : ''}
  </main>
  ${a ? `<div class="base"><div class="res" aria-live="polite">${r ? `<span><b class="n">${num(r.media)}</b><small>dano médio</small></span>${r.n > 1 ? `<span><b class="n">${num(r.mortes)}</b><small>mortes, de ${r.n}</small></span>` : `<span><b class="n">${r.max}</b><small>Health do alvo</small></span>`}<span><b class="n">${pct(r.destroi)}</b><small>destruir</small></span>` : [1, 2, 3].map(i => `<span><b class="n">${num(m[i][0])}</b><small>contra ${SAVES[i]}+</small></span>`).join('')}</div></div>` : ''}`;
}

/** Unidades para escolher: primeiro as das listas do jogador. */
export function escolhas(ix, listas, q, f) {
  const nm = s => s.toLowerCase().replace(/’/g, "'"), t = nm(q).trim(), L = listas.find(l => 'l:' + l.id === f);
  const linha = (u, x = {}) => `<button class="linha" data-a="dano-por" data-u="${u.id}" data-r="${x.r || ''}" data-t="${x.tot || ''}" data-c="${esc(x.c || '')}"><span><b>${esc(u.n)}</b><small>${esc([x.r ? 'Reforçada' : '', L ? '' : ix.f.get(u.f).n, u.r].filter(Boolean).join(', '))}</small></span><span class="n">${u.c ? u.c * (x.r ? 2 : 1) : ''}</span></button>`;
  const bate = u => !t || nm(u.n).includes(t) || u.k.some(k => k.toLowerCase().includes(t));
  if (L) { const v = new Set(); return B.emJogo(ix, L).filter(x => { const k = x.u.id + (x.e.r || '') + (x.m || '') + (x.ms || ''); return bate(x.u) && !v.has(k) && v.add(k); }).map(x => linha(x.u, { c: x.c, r: x.e.r, tot: x.ror && x.m !== x.u.t ? x.m : 0 })).join('') || '<p class="linha mut">Nada com essa procura nesta lista.</p>'; }
  if (!f && t.length < 2) return '<p class="linha mut">Escreve o nome da unidade ou escolhe uma lista ou fação.</p>';
  const r = ix.D.u.filter(u => (!f || u.f === f) && bate(u)).sort((x, y) => x.n.localeCompare(y.n));
  return r.slice(0, 80).map(u => linha(u)).join('') + (r.length > 80 ? '<p class="linha mut">Há mais. Escreve o nome para encurtar.</p>' : '') || '<p class="linha mut">Nenhuma unidade com essa procura.</p>';
}
export const filtros = (ix, listas, f) => [...listas.map(l => ['l:' + l.id, l.nome || 'Lista sem nome']), ...ix.D.fac.map(x => [x.id, x.n])].map(([k, n]) => `<button class="tira" data-a="dano-filtro" data-p="${esc(k)}" aria-pressed="${k === f}">${esc(n)}</button>`).join('');
export const cor = (ix, C) => CORES[ix.u.get(C.a.u)?.f] || '#3a3d47';
