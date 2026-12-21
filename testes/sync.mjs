import { juntar, juntarTudo, novoCodigo, limparCodigo } from '../docs/js/sync.js';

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
print(`sync: ${n} verificações certas`);
