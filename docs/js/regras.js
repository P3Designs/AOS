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
  if (lidera(A, h)) return [{ n: 'Qualquer unidade do Army of Renown', u: A.lead.o }];
  return A?.op?.[0].includes(h.id) ? [...(h.o || []), { n: A.n, u: A.op[1] }] : h.o || [];
}
export const eWarmaster = (A, u) => u.ks.has('WARMASTER') || !!A?.wm?.includes(u.id);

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
const ptsDe = (lista, nome) => lista?.find(x => x[0] === nome)?.[1] || 0;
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
  const nome = e => ix.u.get(e.u)?.n || 'Unidade que já não existe nos dados';

  if (!L.regs.length) erro('Falta pelo menos um regimento.');
  if (L.regs.length > 5) erro(`Tens ${L.regs.length} regimentos. O máximo é 5.`);
  if (R.total > L.limite) erro(`Passas o limite em ${R.total - L.limite} pts.`);

  for (const x of es) {
    const u = ix.u.get(x.e.u);
    if (!u) { erro('Há uma unidade que já não existe nos dados. Remove-a.', x); continue; }
    if (!noRol(ix, L, u)) erro(A ? `${u.n} não pode ir em ${A.n}.` : u.ar ? `${u.n} só pode ir no Army of Renown ${u.ar}.` : `${u.n} não pertence a esta fação.`, x);
    if (custoUnidade(ix, x.e) > L.limite / 2) erro(`${u.n} custa mais de metade dos pontos.`, x);
    if (x.e.r && !u.ref) erro(`${u.n} não pode ser reforçada.`, x);
    if (u.antigo) aviso(`Os pontos de ${u.n} podem estar desatualizados. Confirma-os na Wahapedia.`, x);
    if (u.leg) aviso(`${u.n} passa a Legends a 1 de junho de 2027.`, x);
  }

  // regimentos
  L.regs.forEach((g, i) => {
    const h = ix.u.get(g.h.u), onde = { reg: i }, n = ocupados(ix, g), mx = maxUnidades(L, i);
    if (!h) return;
    if (!heroi(h) && !lidera(A, h)) erro(`${h.n} não é HERO e não pode liderar o regimento ${i + 1}.`, onde);
    if (n > mx) erro(`O regimento ${i + 1} tem ${n} unidades. O máximo é ${mx}.`, onde);
    for (const j of semLugar(ix, g, A)) erro(`${nome(g.us[j])} não cabe nas opções de regimento de ${h.n}.`, { reg: i, j });
    for (const l of obrigatorias(h)) if (!g.us.some(e => l.u.includes(e.u))) erro(`${h.n} tem de levar ${l.n}.`, onde);
    const sk = {};
    for (const e of g.us) { const s = ix.u.get(e.u)?.skryre; if (s) sk[s] = (sk[s] || 0) + 1; }
    if (!h.ks.has('SKRYRE')) for (const s in sk) if (sk[s] > 1) erro(`Só podes ter 1 ${s} no regimento de ${h.n}.`, onde);
  });

  // unidades presas a outra
  for (const x of es) {
    const u = ix.u.get(x.e.u);
    if (!u?.so) continue;
    const g = L.regs[x.reg], todos = g ? [g.h, ...g.us] : [];
    if (!todos.some(e => u.so.includes(e.u))) erro(`${u.n} só pode ir no regimento de ${u.so.map(i => ix.u.get(i).n)[0] || 'quem a acompanha'}.`, x);
    else if (u.livre && todos.filter(e => e.u === x.e.u).length > 1) erro(`Só podes ter 1 ${u.n} por regimento.`, x);
  }

  for (const e of L.aux) { const u = ix.u.get(e.u); if (u && obrigatorias(u).length) erro(`${u.n} não pode ser auxiliar, porque tem acompanhantes obrigatórios.`, { reg: -1 }); }

  // general
  if (L.regs.length) {
    const g = L.regs[L.geral];
    if (!g) erro('Escolhe o general.');
    const wm = es.filter(x => { const u = ix.u.get(x.e.u); return u && eWarmaster(A, u); });
    const ug = g && ix.u.get(g.h.u);
    if (wm.length && ug && !eWarmaster(A, ug)) erro(`${nome(wm[0].e)} é WARMASTER e tem de ser o general.`);
  }

  // repetições e exclusões
  const cont = new Map();
  for (const x of es) { const u = ix.u.get(x.e.u); if (u) { const b = baseDe(u); if (!cont.has(b)) cont.set(b, []); cont.get(b).push(u); } }
  for (const [, us] of cont) {
    if (us.length > 1 && us.some(unico)) erro(`${us[0].n} é UNIQUE e só pode aparecer uma vez.`);
    if (us.some(u => u.aq) && us.some(u => !u.aq)) erro(`Usa a mesma versão de ${us.find(u => !u.aq).n} em toda a lista: a normal ou a Scourge of Aqshy.`);
  }
  const feitos = new Set();
  for (const x of es) {
    const u = ix.u.get(x.e.u); if (!u || feitos.has(u.id)) continue; feitos.add(u.id);
    if (u.porCada) {
      const tens = es.filter(y => y.e.u === u.id).length, mx = cont.get(u.porCada)?.filter(heroi).length || 0;
      if (tens > mx) erro(`${u.n}: podes levar 1 por cada ${D_nome(ix, u.porCada, L.f)}. Tens ${tens} para ${mx}.`, x);
    }
    if (u.sem && cont.has(u.sem) && baseDe(u) < u.sem) erro(`${u.n} e ${D_nome(ix, u.sem, L.f)} não podem ir na mesma lista.`, x);
    else if (u.sem && cont.has(u.sem) && !cont.get(u.sem).some(v => v.sem)) erro(`${u.n} e ${D_nome(ix, u.sem, L.f)} não podem ir na mesma lista.`, x);
  }

  // Army of Renown
  if (L.aor && !A) erro('O Army of Renown escolhido já não existe nos dados.');
  if (A) {
    const conta = ids => es.filter(x => ids.includes(x.e.u)).length, lg = L.regs[L.geral]?.h.u, lead = L.regs.map(g => g.h.u);
    if (A.geral && L.regs.length && !A.geral[1].includes(lg)) erro(`${A.n}: ${A.geral[0]} tem de ser o teu general.`);
    if (A.geralSe && conta(A.geralSe[1]) && !A.geralSe[1].includes(lg)) erro(`${A.n}: se levares ${A.geralSe[0]}, tem de ser o general.`);
    for (const [n, ids] of A.req || []) if (L.regs.length && !conta(ids)) erro(`${A.n}: tens de levar ${n}.`);
    for (const [n, ids, m] of A.max || []) if (conta(ids) > m) erro(`${A.n}: máximo de ${m} ${n}. Tens ${conta(ids)}.`);
    for (const [n, ids, d, de] of A.por || []) if (conta(ids) > conta(de)) erro(`${A.n}: 1 ${n} por cada ${d}. Tens ${conta(ids)} para ${conta(de)}.`);
    if (A.sep) L.regs.forEach((g, i) => { if ([g.h, ...g.us].filter(e => A.sep.includes(e.u)).length > 1) erro(`${A.n}: ${A.sep.map(i => ix.u.get(i).n).join(' e ')} não podem ir no mesmo regimento.`, { reg: i }); });
    if (A.par) {
      const n = [0, 0]; let livres = 0;
      for (const g of L.regs) { const u = ix.u.get(g.h.u); if (!u) continue; const k = A.par.map(p => u.ks.has(p) || u.f === (p === 'IRONJAWZ' ? 'IJ' : 'KB'));
        const dentro = A.par.findIndex(p => g.us.some(e => ix.u.get(e.u)?.ks.has(p))); if (u.ks.has(A.par[0]) && u.ks.has(A.par[1])) dentro < 0 ? livres++ : n[dentro]++; else n[k[0] ? 0 : 1]++; }
      if (Math.abs(n[0] - n[1]) > livres || (n[0] + n[1] + livres) % 2) erro(`${A.n}: tens de ter tantos regimentos liderados por IRONJAWZ como por KRULEBOYZ. Tens ${n[0]} e ${n[1]}${livres ? `, mais ${livres} que conta para qualquer um` : ''}.`);
    }
    if (A.lead?.geral) { const l = lead.map((i, k) => [ix.u.get(i), k]).filter(([u]) => u && lidera(A, u));
      if (l.length && (l.length > 1 || l[0][1] !== L.geral)) erro(`${l[0][0].n} só pode liderar um regimento se for o teu general.`);
      if (l.length && conta(A.lead.sem)) erro(`${l[0][0].n} só pode ser general se não levares ${ix.u.get(A.lead.sem[0]).n}.`); }
  }

  // melhorias
  const porTipo = {}, itens = new Set();
  for (const x of es) {
    const u = ix.u.get(x.e.u), tipos = new Set();
    for (const [ch, it] of x.e.m || []) {
      const t = tabela(ix, L, ch);
      if (!t || !t.i.some(y => y[0] === it)) { erro(`A melhoria ${it} já não existe nos dados.`, x); continue; }
      if (u && !podeReceber(u, t)) erro(`${u.n} não pode receber ${it}.`, x);
      if (tipos.has(t.t)) erro(`${nome(x.e)} já tem uma melhoria do tipo ${t.t}.`, x);
      tipos.add(t.t);
      const id = t.t + '|' + it;
      if (itens.has(id)) erro(`${it} só pode ser usada uma vez.`, x);
      itens.add(id);
      if (!t.varias) porTipo[t.t] = (porTipo[t.t] || 0) + 1 / (t.max || 1);
    }
  }
  for (const t in porTipo) if (porTipo[t] > 1.001) erro(`Só podes escolher ${F.tab.find(x => x.t === t)?.max || 1} ${F.tab.find(x => x.t === t)?.max ? 'melhorias' : 'melhoria'} do tipo ${t}.`);

  // Regiment of Renown
  if (L.ror) {
    const r = ix.ror.get(L.ror);
    if (!r) erro('O Regiment of Renown escolhido já não existe nos dados.');
    else {
      if (A && !A.ror) erro(`${A.n} não pode levar Regiments of Renown.`);
      else if (!r.f.includes(L.f)) erro(`${r.n} não pode ir com ${F.n}.`);
      if (r.antigo) aviso(`${r.n} não aparece nos Battle Profiles de dezembro. Confirma se ainda é legal.`);
      if (r.leg) aviso(`${r.n} passa a Legends a 1 de junho de 2027.`);
    }
  }

  // escolhas que faltam
  if (L.regs.length) {
    if (L.form && !F.form.some(x => x[0] === L.form)) erro('A battle formation escolhida não se usa num Army of Renown.');
    else if (!L.form && F.form.length) aviso('Ainda não escolheste a battle formation.');
    const tem = k => es.some(x => ix.u.get(x.e.u)?.ks.has(k)), W = tem('WIZARD'), P = tem('PRIEST');
    if (W && !L.mag && F.mag.length) aviso('Tens WIZARD, mas falta a spell lore.');
    if (P && !L.ora && F.ora.length) aviso('Tens PRIEST, mas falta a prayer lore.');
    if ((W || P) && !L.man) aviso('Falta a manifestation lore.');
    for (const t of ['traço', 'artefacto']) if (!porTipo[t] && F.tab.some(x => x.t === t) && es.some(x => { const u = ix.u.get(x.e.u); return u && heroi(u) && !unico(u); })) aviso(`Ainda podes escolher um ${t === 'traço' ? 'heroic trait' : 'artefact of power'}.`);
    if (F.fases && L.fases.length !== 3) erro(`Escolhe 3 fases do Great Plan. Tens ${L.fases.length}.`);
    if (F.fases && L.fases.includes('Protect the Realmshaper') && !L.terr) aviso('Escolheste Protect the Realmshaper, mas não levas o Realmshaper Engine.');
    if (L.cartas.length < 2) aviso(`Escolheste ${L.cartas.length} de 2 cartas de battle tactics.`);
  }
  for (const [k, n, l] of [['mag', 'spell lore', F.mag], ['ora', 'prayer lore', F.ora], ['man', 'manifestation lore', manifestacoes(ix, L)], ['terr', 'peça de terreno', F.terr]])
    if (L[k] && !l.some(x => x[0] === L[k])) erro(`A ${n} "${L[k]}" não se pode usar ${A ? 'em ' + A.n : 'nesta fação'}.`);
  if (L.cartas.length > 2) erro('Só podes levar 2 cartas de battle tactics.');
  return out;
}

function D_nome(ix, b, f) { return ix.D.u.find(u => u.f === f && baseDe(u) === b)?.n || b; }

/** Porque é que esta unidade não pode entrar (null se pode). reg = -1 para auxiliares. */
export function impedimento(ix, L, reg, uid) {
  const u = ix.u.get(uid), es = entradas(L), b = baseDe(u), A = aorDe(ix, L), conta = ids => es.filter(x => ids.includes(x.e.u)).length;
  for (const [n, ids, m] of A?.max || []) if (ids.includes(uid) && conta(ids) >= m) return `Máximo de ${m} em ${A.n}`;
  for (const [, ids, d, de] of A?.por || []) if (ids.includes(uid) && conta(ids) >= conta(de)) return `Precisa de mais 1 ${d}`;
  const iguais = es.map(x => ix.u.get(x.e.u)).filter(v => v && baseDe(v) === b);
  if (unico(u) && iguais.length) return 'Já está na lista (UNIQUE)';
  if (iguais.some(v => !!v.aq !== !!u.aq)) return 'Já usas a outra versão desta unidade';
  if (u.sem && es.some(x => { const v = ix.u.get(x.e.u); return v && baseDe(v) === u.sem; })) return 'Incompatível com outra unidade da lista';
  if (u.porCada) {
    const mx = es.filter(x => { const v = ix.u.get(x.e.u); return v && heroi(v) && baseDe(v) === u.porCada; }).length;
    if (es.filter(x => x.e.u === uid).length >= mx) return `Precisa de mais um ${D_nome(ix, u.porCada, L.f)}`;
  }
  if (A?.lead?.geral && A.lead.sem.includes(uid)) { const g = ix.u.get(L.regs[L.geral]?.h.u); if (g && lidera(A, g)) return `Não pode ir com ${g.n} como general`; }
  if (reg < 0) return u.so ? 'Só vai no regimento de quem acompanha' : obrigatorias(u).length ? 'Tem acompanhantes obrigatórios' : null;
  const g = L.regs[reg], h = ix.u.get(g.h.u);
  if (u.livre) return [g.h, ...g.us].some(e => u.so.includes(e.u)) && !g.us.some(e => e.u === uid) ? null : 'Só entra uma vez, com quem acompanha';
  if (ocupados(ix, g) >= maxUnidades(L, reg)) return 'Regimento cheio';
  const g2 = { h: g.h, us: [...g.us, { u: uid }] };
  if (semLugar(ix, g2, A).length > semLugar(ix, g, A).length) return 'Esse lugar do regimento já está ocupado';
  if (u.skryre && !h.ks.has('SKRYRE') && g.us.some(e => ix.u.get(e.u)?.skryre === u.skryre)) return `Só 1 ${u.skryre} neste regimento`;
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
  o.push(`${L.nome || 'Lista sem nome'} ${R.total}/${L.limite} pts`, `${F.n}${F.A ? `, ${F.A.n} (Army of Renown)` : ''}`);
  p('Battle Formation', L.form, F.form); p('Spell Lore', L.mag, F.mag); p('Prayer Lore', L.ora, F.ora); p('Manifestation Lore', L.man, manifestacoes(ix, L));
  if (L.cartas.length) o.push(`Battle Tactics Cards: ${L.cartas.join(', ')}`);
  if (L.fases?.length) o.push(`Great Plan: ${L.fases.join(', ')}`);
  o.push(`Drops: ${R.drops}`);
  const ordem = L.regs.map((_, i) => i).sort((a, b) => (b === L.geral) - (a === L.geral));
  ordem.forEach((i, k) => { o.push('', i === L.geral ? "General's Regiment" : `Regiment ${k}`); linha(L.regs[i].h); L.regs[i].us.forEach(e => linha(e)); });
  if (L.aux.length) { o.push('', `Auxiliary Units${R.taxa ? ` (surcharge +${R.taxa})` : ''}`); L.aux.forEach(e => linha(e)); }
  if (L.ror) { const r = ix.ror.get(L.ror); if (r) { o.push('', `Regiment of Renown: ${r.n} (${r.c})`); r.comp.forEach(c => { for (let k = 0; k < c[1]; k++) o.push(`${c[0]}${c[3] > 1 ? ` x${c[3]}` : ''}`); }); } }
  if (L.terr) { o.push('', 'Faction Terrain'); p('Terrain', L.terr, F.terr); }
  o.push('', `Pontos de ${ix.D.versao.pontos}`);
  return o.join('\n');
}
