// Regras de composição de exércitos, General's Handbook 2026-27.
// Só funções puras: recebem os dados e a lista, não mexem no ecrã.

export const semParam = k => k.replace(/ \(.*/, '');

export function indexar(D) {
  const u = new Map(D.u.map(x => [x.id, x]));
  for (const x of D.u) x.ks = new Set(x.k.map(semParam));
  return { D, u, f: new Map(D.fac.map(x => [x.id, x])), ror: new Map(D.ror.map(x => [x.id, x])) };
}

/** Army of Renown da lista, ou null. */
export const aorDe = (ix, L) => L.aor ? ix.f.get(L.f).aor.find(a => a.id === L.aor) || null : null;
/** Regras em vigor: as da fação, ou as do Army of Renown, que as substituem. */
export function base(ix, L) {
  const F = ix.f.get(L.f), A = aorDe(ix, L);
  return A ? { ...F, h: A.h, form: [], fases: null, mag: A.mag, ora: A.ora, man: A.man, tab: A.tab, terr: A.semTerr ? [] : F.terr.filter(t => !A.foraTerr?.includes(t[0])), A } : F;
}
/** Pode esta unidade fazer parte da lista, com ou sem Army of Renown? */
export const noRol = (ix, L, u) => { const A = aorDe(ix, L); return A ? A.u.includes(u.id) : u.f === L.f && !u.ar; };
const unidadesDe = (ix, L) => ix.D.u.filter(u => noRol(ix, L, u));
/** Lidera um regimento sem ser HERO (Mancrusher Gargants, Arkanaut Ironclad). */
export const lidera = (A, u) => !!A?.lead?.u.includes(u.id) && !heroi(u);
/** Lugares do regimento, com os que o Army of Renown acrescenta. */
export function lugares(A, h) {
  if (!h) return [];
  if (lidera(A, h)) return [{ n: 'Any unit from the Army of Renown', u: A.lead.o }];
  return A?.op?.[0].includes(h.id) ? [...(h.o || []), { n: A.n, u: A.op[1] }] : h.o || [];
}
export const eWarmaster = (A, u) => u.ks.has('WARMASTER') || !!A?.wm?.includes(u.id);

/** Nome oficial de cada tipo de melhoria. */
export const NT = t => ({ 'traço': 'heroic trait', artefacto: 'artefact of power' }[t] || t);
export const heroi = u => u.ks.has('HERO');
export const unico = u => u.ks.has('UNIQUE');
export const baseDe = u => u.bn || u.n.toLowerCase().replace(/’/g, "'");
export const obrigatorias = u => (u.o || []).filter(l => l.req);
export const chaveTab = t => `${t.t}|${t.n}|${t.aq ? 1 : 0}`;

export function novaLista(f, limite = 2000) {
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nome: '', f, limite,
    aor: null, form: null, mag: null, ora: null, man: null, terr: null, fases: [], cartas: [], regs: [], aux: [], ror: null, geral: 0, mod: Date.now() };
}

/** Todas as unidades da lista, com o sítio onde estão. Não inclui o Regiment of Renown. */
export function entradas(L) {
  const r = [];
  L.regs.forEach((g, i) => { r.push({ e: g.h, reg: i, heroi: true }); g.us.forEach((e, j) => r.push({ e, reg: i, j })); });
  L.aux.forEach((e, j) => r.push({ e, reg: -1, j }));
  return r;
}

export const custoUnidade = (ix, e) => (ix.u.get(e.u)?.c || 0) * (e.r ? 2 : 1);

export function tabela(ix, L, chave) { return base(ix, L).tab.find(t => chaveTab(t) === chave); }
export const ptsDe = (lista, nome) => lista?.find(x => x[0] === nome)?.[1] || 0;
export const sobretaxa = n => n > 1 ? 20 * (n - 1) * n / 2 : 0;
export const manifestacoes = (ix, L) => [...base(ix, L).man, ...ix.D.universais];

export function resumo(ix, L) {
  const F = base(ix, L), es = entradas(L);
  const regs = L.regs.map(g => [g.h, ...g.us].reduce((s, e) => s + custoUnidade(ix, e), 0));
  const aux = L.aux.reduce((s, e) => s + custoUnidade(ix, e), 0);
  let melhorias = 0;
  for (const { e } of es) for (const m of e.m || []) melhorias += ptsDe(tabela(ix, L, m[0])?.i, m[1]);
  const extra = ptsDe(F.form, L.form) + ptsDe(F.mag, L.mag) + ptsDe(F.ora, L.ora) + ptsDe(manifestacoes(ix, L), L.man) + ptsDe(F.terr, L.terr);
  const ror = L.ror ? ix.ror.get(L.ror)?.c || 0 : 0, taxa = sobretaxa(L.aux.length);
  const total = regs.reduce((a, b) => a + b, 0) + aux + taxa + melhorias + extra + ror;
  return { total, resto: L.limite - total, regs, aux, taxa, melhorias, extra, ror,
    nAux: L.aux.length, drops: L.regs.length + L.aux.length + (L.ror ? 1 : 0), pcExtra: L.limite - total >= 50 && es.length > 0 };
}

/** Liga cada unidade a um lugar do regimento. Devolve os índices que não cabem. */
export function semLugar(ix, g, A) {
  const lug = lugares(A, ix.u.get(g.h.u)), donos = lug.map(() => []);
  const meter = (j, visto) => {
    for (let i = 0; i < lug.length; i++) {
      if (visto.has(i) || !lug[i].u.includes(g.us[j].u)) continue;
      visto.add(i);
      if (!lug[i].m || donos[i].length < lug[i].m) { donos[i].push(j); return true; }
      for (let k = 0; k < donos[i].length; k++) if (meter(donos[i][k], visto)) { donos[i][k] = j; return true; }
    }
    return false;
  };
  const fora = [];
  // primeiro as que têm menos sítios possíveis
  const ordem = g.us.map((_, j) => j).filter(j => !ix.u.get(g.us[j].u)?.livre)
    .sort((a, b) => lug.filter(l => l.u.includes(g.us[a].u)).length - lug.filter(l => l.u.includes(g.us[b].u)).length);
  for (const j of ordem) if (!meter(j, new Set())) fora.push(j);
  return fora;
}

export const maxUnidades = (L, i) => L.geral === i ? 4 : 3;
export const ocupados = (ix, g) => g.us.filter(e => !ix.u.get(e.u)?.livre).length;

export function podeReceber(u, t) {
  if (unico(u)) return false;
  const q = t.q, tem = k => u.ks.has(k);
  if (q.nomes && !q.nomes.includes(u.n.replace(/^Scourge of Aqshy /, ''))) return false;
  if (q.exceto?.includes(u.n)) return false;
  return (q.tem || []).every(tem) && (!q.um || q.um.some(tem)) && !(q.nao || []).some(tem);
}

export function validar(ix, L) {
  const out = [], erro = (msg, onde) => out.push({ t: 'erro', msg, onde }), aviso = (msg, onde) => out.push({ t: 'aviso', msg, onde });
  const F = base(ix, L), A = F.A, es = entradas(L), R = resumo(ix, L);
  const nome = e => ix.u.get(e.u)?.n || 'Unit no longer in the data';

  if (!L.regs.length) erro('At least one regiment is needed.');
  if (L.regs.length > 5) erro(`You have ${L.regs.length} regiments. The maximum is 5.`);
  if (R.total > L.limite) erro(`Over the limit by ${R.total - L.limite} pts.`);

  for (const x of es) {
    const u = ix.u.get(x.e.u);
    if (!u) { erro('One unit is no longer in the data. Remove it.', x); continue; }
    if (!noRol(ix, L, u)) erro(A ? `${u.n} cannot be included in ${A.n}.` : u.ar ? `${u.n} can only be included in the Army of Renown ${u.ar}.` : `${u.n} is not in this faction.`, x);
    if (custoUnidade(ix, x.e) > L.limite / 2) erro(`${u.n} costs more than half of your points.`, x);
    if (x.e.r && !u.ref) erro(`${u.n} cannot be reinforced.`, x);
    if (u.antigo) aviso(`The points for ${u.n} may be out of date. Check them on Wahapedia.`, x);
    if (u.leg) aviso(`${u.n} moves to Legends on 1 June 2027.`, x);
  }

  // regimentos
  L.regs.forEach((g, i) => {
    const h = ix.u.get(g.h.u), onde = { reg: i }, n = ocupados(ix, g), mx = maxUnidades(L, i);
    if (!h) return;
    if (!heroi(h) && !lidera(A, h)) erro(`${h.n} is not a HERO and cannot lead regiment ${i + 1}.`, onde);
    if (n > mx) erro(`Regiment ${i + 1} has ${n} units. The maximum is ${mx}.`, onde);
    for (const j of semLugar(ix, g, A)) erro(`${nome(g.us[j])} is not in the regiment options of ${h.n}.`, { reg: i, j });
    for (const l of obrigatorias(h)) if (!g.us.some(e => l.u.includes(e.u))) erro(`${h.n} must include ${l.n}.`, onde);
    const sk = {};
    for (const e of g.us) { const s = ix.u.get(e.u)?.skryre; if (s) sk[s] = (sk[s] || 0) + 1; }
    if (!h.ks.has('SKRYRE')) for (const s in sk) if (sk[s] > 1) erro(`Only 1 ${s} can be in the regiment of ${h.n}.`, onde);
  });

  // unidades presas a outra
  for (const x of es) {
    const u = ix.u.get(x.e.u);
    if (!u?.so) continue;
    const g = L.regs[x.reg], todos = g ? [g.h, ...g.us] : [];
    if (!todos.some(e => u.so.includes(e.u))) erro(`${u.n} can only be in the regiment of ${u.so.map(i => ix.u.get(i).n)[0] || 'its companion'}.`, x);
    else if (u.livre && todos.filter(e => e.u === x.e.u).length > 1) erro(`Only 1 ${u.n} per regiment.`, x);
  }

  for (const e of L.aux) { const u = ix.u.get(e.u); if (u && obrigatorias(u).length) erro(`${u.n} cannot be an auxiliary unit because it has required companions.`, { reg: -1 }); }

  // general
  if (L.regs.length) {
    const g = L.regs[L.geral];
    if (!g) erro('Choose your general.');
    const wm = es.filter(x => { const u = ix.u.get(x.e.u); return u && eWarmaster(A, u); });
    const ug = g && ix.u.get(g.h.u);
    if (wm.length && ug && !eWarmaster(A, ug)) erro(`${nome(wm[0].e)} is a WARMASTER and must be the general.`);
  }

  // repetições e exclusões
  const cont = new Map();
  for (const x of es) { const u = ix.u.get(x.e.u); if (u) { const b = baseDe(u); if (!cont.has(b)) cont.set(b, []); cont.get(b).push(u); } }
  for (const [, us] of cont) {
    if (us.length > 1 && us.some(unico)) erro(`${us[0].n} is UNIQUE and can only be included once.`);
    if (us.some(u => u.aq) && us.some(u => !u.aq)) erro(`Use the same version of ${us.find(u => !u.aq).n} in the whole list: either the standard one or the Scourge of Aqshy one.`);
  }
  const feitos = new Set();
  for (const x of es) {
    const u = ix.u.get(x.e.u); if (!u || feitos.has(u.id)) continue; feitos.add(u.id);
    if (u.porCada) {
      const tens = es.filter(y => y.e.u === u.id).length, mx = cont.get(u.porCada)?.filter(heroi).length || 0;
      if (tens > mx) erro(`${u.n}: 1 for each ${D_nome(ix, u.porCada, L.f)}. You have ${tens} for ${mx}.`, x);
    }
    if (u.sem && cont.has(u.sem) && baseDe(u) < u.sem) erro(`${u.n} and ${D_nome(ix, u.sem, L.f)} cannot be in the same list.`, x);
    else if (u.sem && cont.has(u.sem) && !cont.get(u.sem).some(v => v.sem)) erro(`${u.n} and ${D_nome(ix, u.sem, L.f)} cannot be in the same list.`, x);
  }

  // Army of Renown
  if (L.aor && !A) erro('The selected Army of Renown is no longer in the data.');
  if (A) {
    const conta = ids => es.filter(x => ids.includes(x.e.u)).length, lg = L.regs[L.geral]?.h.u, lead = L.regs.map(g => g.h.u);
    if (A.geral && L.regs.length && !A.geral[1].includes(lg)) erro(`${A.n}: ${A.geral[0]} must be your general.`);
    if (A.geralSe && conta(A.geralSe[1]) && !A.geralSe[1].includes(lg)) erro(`${A.n}: if you include ${A.geralSe[0]}, it must be your general.`);
    for (const [n, ids] of A.req || []) if (L.regs.length && !conta(ids)) erro(`${A.n}: you must include ${n}.`);
    for (const [n, ids, m] of A.max || []) if (conta(ids) > m) erro(`${A.n}: maximum ${m} ${n}. You have ${conta(ids)}.`);
    for (const [n, ids, d, de] of A.por || []) if (conta(ids) > conta(de)) erro(`${A.n}: 1 ${n} for each ${d}. You have ${conta(ids)} for ${conta(de)}.`);
    if (A.sep) L.regs.forEach((g, i) => { if ([g.h, ...g.us].filter(e => A.sep.includes(e.u)).length > 1) erro(`${A.n}: ${A.sep.map(i => ix.u.get(i).n).join(' and ')} cannot be in the same regiment.`, { reg: i }); });
    if (A.par) {
      const n = [0, 0]; let livres = 0;
      for (const g of L.regs) { const u = ix.u.get(g.h.u); if (!u) continue; const k = A.par.map(p => u.ks.has(p) || u.f === (p === 'IRONJAWZ' ? 'IJ' : 'KB'));
        const dentro = A.par.findIndex(p => g.us.some(e => ix.u.get(e.u)?.ks.has(p))); if (u.ks.has(A.par[0]) && u.ks.has(A.par[1])) dentro < 0 ? livres++ : n[dentro]++; else n[k[0] ? 0 : 1]++; }
      if (Math.abs(n[0] - n[1]) > livres || (n[0] + n[1] + livres) % 2) erro(`${A.n}: you need as many regiments led by IRONJAWZ as by KRULEBOYZ. You have ${n[0]} and ${n[1]}${livres ? `, plus ${livres} that can count as either` : ''}.`);
    }
    if (A.lead?.geral) { const l = lead.map((i, k) => [ix.u.get(i), k]).filter(([u]) => u && lidera(A, u));
      if (l.length && (l.length > 1 || l[0][1] !== L.geral)) erro(`${l[0][0].n} can only lead a regiment if it is your general.`);
      if (l.length && conta(A.lead.sem)) erro(`${l[0][0].n} can only be the general if you do not include ${ix.u.get(A.lead.sem[0]).n}.`); }
  }

  // melhorias
  const porTipo = {}, itens = new Set();
  for (const x of es) {
    const u = ix.u.get(x.e.u), tipos = new Set();
    for (const [ch, it] of x.e.m || []) {
      const t = tabela(ix, L, ch);
      if (!t || !t.i.some(y => y[0] === it)) { erro(`The enhancement ${it} is no longer in the data.`, x); continue; }
      if (u && !podeReceber(u, t)) erro(`${u.n} cannot be given ${it}.`, x);
      if (tipos.has(t.t)) erro(`${nome(x.e)} already has an enhancement of this type (${NT(t.t)}).`, x);
      tipos.add(t.t);
      const id = t.t + '|' + it;
      if (itens.has(id)) erro(`${it} can only be used once.`, x);
      itens.add(id);
      if (!t.varias) porTipo[t.t] = (porTipo[t.t] || 0) + 1 / (t.max || 1);
    }
  }
  for (const t in porTipo) if (porTipo[t] > 1.001) erro(`You can only choose ${F.tab.find(x => x.t === t)?.max || 1} ${F.tab.find(x => x.t === t)?.max ? 'enhancements' : 'enhancement'} of this type: ${NT(t)}.`);

  // Regiment of Renown
  if (L.ror) {
    const r = ix.ror.get(L.ror);
    if (!r) erro('The selected Regiment of Renown is no longer in the data.');
    else {
      if (A && !A.ror) erro(`${A.n} cannot include Regiments of Renown.`);
      else if (!r.f.includes(L.f)) erro(`${r.n} cannot be included in ${F.n} armies.`);
      if (r.antigo) aviso(`${r.n} is not in the December Battle Profiles. Check that it is still legal.`);
      if (r.leg) aviso(`${r.n} moves to Legends on 1 June 2027.`);
    }
  }

  // escolhas que faltam
  if (L.regs.length) {
    if (L.form && !F.form.some(x => x[0] === L.form)) erro('The selected battle formation is not used in an Army of Renown.');
    else if (!L.form && F.form.length) aviso('No battle formation selected yet.');
    const tem = k => es.some(x => ix.u.get(x.e.u)?.ks.has(k)), W = tem('WIZARD'), P = tem('PRIEST');
    if (W && !L.mag && F.mag.length) aviso('You have a WIZARD but no spell lore.');
    if (P && !L.ora && F.ora.length) aviso('You have a PRIEST but no prayer lore.');
    if ((W || P) && !L.man) aviso('No manifestation lore selected.');
    for (const t of ['traço', 'artefacto']) if (!porTipo[t] && F.tab.some(x => x.t === t) && es.some(x => { const u = ix.u.get(x.e.u); return u && heroi(u) && !unico(u); })) aviso(`You can still choose one ${t === 'traço' ? 'heroic trait' : 'artefact of power'}.`);
    if (F.fases && L.fases.length !== 3) erro(`Choose 3 phases of the Great Plan. You have ${L.fases.length}.`);
    if (F.fases && L.fases.includes('Protect the Realmshaper') && !L.terr) aviso('You chose Protect the Realmshaper but have no Realmshaper Engine.');
    if (L.cartas.length < 2) aviso(`You chose ${L.cartas.length} of 2 battle tactics cards.`);
  }
  for (const [k, n, l] of [['mag', 'spell lore', F.mag], ['ora', 'prayer lore', F.ora], ['man', 'manifestation lore', manifestacoes(ix, L)], ['terr', 'terrain feature', F.terr]])
    if (L[k] && !l.some(x => x[0] === L[k])) erro(`The ${n} "${L[k]}" cannot be used ${A ? 'in ' + A.n : 'in this faction'}.`);
  if (L.cartas.length > 2) erro('You can only take 2 battle tactics cards.');
  return out;
}

function D_nome(ix, b, f) { return ix.D.u.find(u => u.f === f && baseDe(u) === b)?.n || b; }

/** Porque é que esta unidade não pode entrar (null se pode). reg = -1 para auxiliares. */
export function impedimento(ix, L, reg, uid) {
  const u = ix.u.get(uid), es = entradas(L), b = baseDe(u), A = aorDe(ix, L), conta = ids => es.filter(x => ids.includes(x.e.u)).length;
  for (const [n, ids, m] of A?.max || []) if (ids.includes(uid) && conta(ids) >= m) return `Maximum ${m} in ${A.n}`;
  for (const [, ids, d, de] of A?.por || []) if (ids.includes(uid) && conta(ids) >= conta(de)) return `Needs 1 more ${d}`;
  const iguais = es.map(x => ix.u.get(x.e.u)).filter(v => v && baseDe(v) === b);
  if (unico(u) && iguais.length) return 'Already in the list (UNIQUE)';
  if (iguais.some(v => !!v.aq !== !!u.aq)) return 'You already use the other version of this unit';
  if (u.sem && es.some(x => { const v = ix.u.get(x.e.u); return v && baseDe(v) === u.sem; })) return 'Not allowed with another unit in the list';
  if (u.porCada) {
    const mx = es.filter(x => { const v = ix.u.get(x.e.u); return v && heroi(v) && baseDe(v) === u.porCada; }).length;
    if (es.filter(x => x.e.u === uid).length >= mx) return `Needs one more ${D_nome(ix, u.porCada, L.f)}`;
  }
  if (A?.lead?.geral && A.lead.sem.includes(uid)) { const g = ix.u.get(L.regs[L.geral]?.h.u); if (g && lidera(A, g)) return `Not allowed with ${g.n} as general`; }
  if (reg < 0) return u.so ? 'Only in the regiment of its companion' : obrigatorias(u).length ? 'Has required companions' : null;
  const g = L.regs[reg], h = ix.u.get(g.h.u);
  if (u.livre) return [g.h, ...g.us].some(e => u.so.includes(e.u)) && !g.us.some(e => e.u === uid) ? null : 'Only once, with its companion';
  if (ocupados(ix, g) >= maxUnidades(L, reg)) return 'Regiment full';
  const g2 = { h: g.h, us: [...g.us, { u: uid }] };
  if (semLugar(ix, g2, A).length > semLugar(ix, g, A).length) return 'That regiment slot is already taken';
  if (u.skryre && !h.ks.has('SKRYRE') && g.us.some(e => ix.u.get(e.u)?.skryre === u.skryre)) return `Only 1 ${u.skryre} in this regiment`;
  return null;
}

export function candidatos(ix, L, reg) {
  const L0 = unidadesDe(ix, L), A = aorDe(ix, L);
  if (reg === 'heroi') return L0.filter(u => (heroi(u) || (lidera(A, u) && !(A.lead.geral && (L.regs.length || entradas(L).some(x => A.lead.sem.includes(x.e.u)))))) && !u.so);
  if (reg < 0) return L0.filter(u => !u.so);
  const g = L.regs[reg], ids = new Set(lugares(A, ix.u.get(g.h.u)).flatMap(l => l.u));
  const aqui = new Set([g.h, ...g.us].map(e => e.u));
  return L0.filter(u => ids.has(u.id) || (u.livre && u.so.some(i => aqui.has(i))));
}

export function texto(ix, L) {
  const F = base(ix, L), R = resumo(ix, L), o = [];
  const linha = (e, pre = '') => {
    const u = ix.u.get(e.u); if (!u) return;
    o.push(`${pre}${u.n}${u.t * (e.r ? 2 : 1) > 1 ? ` x${u.t * (e.r ? 2 : 1)}` : ''} (${custoUnidade(ix, e)})${e.r ? ' [Reinforced]' : ''}`);
    for (const m of e.m || []) { const c = ptsDe(tabela(ix, L, m[0])?.i, m[1]); o.push(`  • ${m[1]}${c ? ` (${c})` : ''}`); }
  };
  const p = (r, n, l) => { if (n) { const c = ptsDe(l, n); o.push(`${r}: ${n}${c ? ` (${c})` : ''}`); } };
  o.push(`${L.nome || 'Unnamed list'} ${R.total}/${L.limite} pts`, `${F.n}${F.A ? `, ${F.A.n} (Army of Renown)` : ''}`);
  p('Battle Formation', L.form, F.form); p('Spell Lore', L.mag, F.mag); p('Prayer Lore', L.ora, F.ora); p('Manifestation Lore', L.man, manifestacoes(ix, L));
  if (L.cartas.length) o.push(`Battle Tactics Cards: ${L.cartas.join(', ')}`);
  if (L.fases?.length) o.push(`Great Plan: ${L.fases.join(', ')}`);
  o.push(`Drops: ${R.drops}`);
  const ordem = L.regs.map((_, i) => i).sort((a, b) => (b === L.geral) - (a === L.geral));
  ordem.forEach((i, k) => { o.push('', i === L.geral ? "General's Regiment" : `Regiment ${k}`); linha(L.regs[i].h); L.regs[i].us.forEach(e => linha(e)); });
  if (L.aux.length) { o.push('', `Auxiliary Units${R.taxa ? ` (surcharge +${R.taxa})` : ''}`); L.aux.forEach(e => linha(e)); }
  if (L.ror) { const r = ix.ror.get(L.ror); if (r) { o.push('', `Regiment of Renown: ${r.n} (${r.c})`); r.comp.forEach(c => { for (let k = 0; k < c[1]; k++) o.push(`${c[0]}${c[3] > 1 ? ` x${c[3]}` : ''}`); }); } }
  if (L.terr) { o.push('', 'Faction Terrain'); p('Terrain', L.terr, F.terr); }
  o.push('', `Points as of ${ix.D.versao.pontos}`);
  return o.join('\n');
}
