import { juntar, juntarAp, juntarTudo, novoCodigo, limparCodigo, sincronizar } from '../docs/js/sync.js';

let n = 0;
const aleatorio = k => Uint8Array.from({ length: k }, () => Math.floor(Math.random() * 256));
const ok = (c, m) => { n++; if (!c) throw Error('falhou: ' + m); };
const ids = l => l.map(x => x.id + (x.v ?? '')).join(',');
const a = { id: 'a', v: 1, mod: 1 }, a2 = { id: 'a', v: 2, mod: 5 }, a3 = { id: 'a', v: 3, mod: 9 }, b = { id: 'b', mod: 1 }, c = { id: 'c', mod: 1 };

ok(ids(juntar([], [a], [b])) === 'a1,b', 'dois novos juntam-se');
ok(ids(juntar([a], [a2], [a])) === 'a2', 'mudou cá');
ok(ids(juntar([a], [a], [a2])) === 'a2', 'mudou lá');
ok(ids(juntar([a, b], [b], [a, b])) === 'b', 'apagado cá some');
ok(ids(juntar([a, b], [a, b], [b])) === 'b', 'apagado lá some');
ok(ids(juntar([a], [], [a2])) === 'a2', 'apagado cá mas mudado lá fica');
ok(ids(juntar([a], [a2], [])) === 'a2', 'apagado lá mas mudado cá fica');
ok(ids(juntar([a], [a2], [a3])) === 'a3', 'mudou dos dois: o mais recente');
ok(ids(juntar([a], [a3], [a2])) === 'a3', 'mudou dos dois: o mais recente cá');
ok(ids(juntar(undefined, [a, b], [c, a])) === 'a1,b,c', 'primeira vez: tudo, pela ordem de cá');
ok(ids(juntar([a], null, null)) === '', 'sem nada');
{ const t = juntarTudo({ listas: [a] }, { listas: [a2], historico: [b] }, { adversarios: [c] }); ok(ids(t.listas) === 'a2' && ids(t.historico) === 'b' && ids(t.adversarios) === 'c', 'todas as coleções'); }

for (let i = 0; i < 200; i++) { const k = novoCodigo(aleatorio); ok(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){4}$/.test(k) && limparCodigo(k) === k, 'código ' + k); ok(limparCodigo(k.toLowerCase().replace(/-/g, ' ')) === k, 'código escrito à mão'); }
ok(new Set(Array.from({ length: 500 }, () => novoCodigo(aleatorio))).size === 500, 'códigos diferentes');
ok(limparCodigo('ABCD-EFGH') === null && limparCodigo('ABCD-EFGH-JKLM-NPQR-STU0') === null && limparCodigo('') === null, 'códigos maus');
ok(JSON.stringify(juntarAp({ pc1234: 5 }, { tel123: 9, pc1234: 5 }, null, [1], { 'mau!': 1 })) === '{"pc1234":5,"tel123":9}', 'aparelhos juntam-se e só crescem');
ok(JSON.stringify(juntarTudo(null, { ap: { pc1234: 1 } }, { ap: { tel123: 2 } }).ap) === '{"pc1234":1,"tel123":2}', 'aparelhos na junção');
// servidor falso: conta o que se descarrega
const srv = { linhas: {}, pedidos: [] };
globalThis.fetch = async (url, o) => { const fn = url.split('/').pop(), b = JSON.parse(o.body), l = srv.linhas[b.p_codigo]; srv.pedidos.push(fn); let r;
  if (fn === 'muster_versao') r = l ? l.versao : 0;
  else if (fn === 'muster_ler') r = l ? JSON.parse(JSON.stringify(l)) : null;
  else if (b.p_versao === 0) r = l ? -1 : (srv.linhas[b.p_codigo] = { dados: b.p_dados, versao: 1 }).versao;
  else r = l && l.versao === b.p_versao ? (l.dados = b.p_dados, ++l.versao) : -1;
  return { ok: true, json: async () => r }; };
const K = 'AAAA-BBBB-CCCC-DDDD-EEEE', vazio = { listas: [], historico: [], adversarios: [] };
let pc = await sincronizar(K, null, { ...vazio, listas: [a] }, x => x, 0);
ok(pc.versao === 1 && srv.pedidos.join() === 'muster_ler,muster_gravar', 'primeira vez lê e grava');
srv.pedidos = []; let r = await sincronizar(K, pc.junto, pc.junto, x => x, pc.versao);
ok(r.versao === 1 && srv.pedidos.join() === 'muster_versao', 'sem mudanças: só a versão');
srv.pedidos = []; r = await sincronizar(K, pc.junto, { ...vazio, listas: [a2] }, x => x, 1);
ok(r.versao === 2 && srv.pedidos.join() === 'muster_versao,muster_gravar' && srv.linhas[K].dados.listas[0].v === 2, 'mudança local: grava sem descarregar');
srv.pedidos = []; const tel = await sincronizar(K, pc.junto, pc.junto, x => x, 1);
ok(tel.junto.listas[0].v === 2 && srv.pedidos.join() === 'muster_versao,muster_ler', 'outro gravou: descarrega');
srv.pedidos = []; r = await sincronizar(K, pc.junto, { ...vazio, listas: [a, b] }, x => x, 1);
ok(srv.pedidos.join() === 'muster_versao,muster_ler,muster_gravar' && ids(r.junto.listas) === 'a2,b', 'conflito: junta as duas mudanças');
print(`sync: ${n} verificações certas`);
