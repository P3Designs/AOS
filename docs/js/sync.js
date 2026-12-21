// Sincronização entre dispositivos pelo Supabase: cada pessoa tem um código, e quem o tem lê e grava as mesmas listas, partidas e adversários.
// O servidor só guarda um bloco por código (funções muster_ler e muster_gravar em ferramentas/sync.sql); a junção faz-se aqui.

export const SERVIDOR = 'https://vmznmuxnmymchpkqucsr.supabase.co', CHAVE_PUBLICA = 'sb_publishable_u-58YOCElgfcUBh6VdPKlw_JnEpQlg5';
export const COLECOES = ['listas', 'historico', 'adversarios'];
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 20 letras ao acaso (100 bits): ninguém o adivinha, por isso não é preciso conta nem palavra-passe. */
export function novoCodigo(r = n => crypto.getRandomValues(new Uint8Array(n))) {
  const b = r(20), s = Array.from(b, x => LETRAS[x % 32]).join('');
  return s.match(/.{4}/g).join('-');
}
/** Aceita o código como a pessoa o escreve: minúsculas, espaços, sem traços. */
export function limparCodigo(t) {
  const s = String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.length === 20 && [...s].every(c => LETRAS.includes(c)) ? s.match(/.{4}/g).join('-') : null;
}

const porId = l => new Map((Array.isArray(l) ? l : []).filter(x => x && typeof x.id === 'string').map(x => [x.id, x]));
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Junção a três: o que mudou só de um lado ganha; o que mudou dos dois ganha o mais recente (`mod`), ou o deste dispositivo.
 * Apagar conta como mudança: some se o outro lado não lhe mexeu desde a última sincronização. */
export function juntar(base, local, remoto) {
  const B = porId(base), L = porId(local), R = porId(remoto), fora = new Set(), res = [];
  const escolher = id => {
    const b = B.get(id), l = L.get(id), r = R.get(id);
    if (igual(l, r)) return l;
    if (igual(l, b)) return r;
    if (igual(r, b)) return l;
    if (!l || !r) return l || r; // apagado de um lado e mudado do outro: fica
    return (+r.mod || 0) > (+l.mod || 0) ? r : l;
  };
  for (const id of L.keys()) { fora.add(id); const x = escolher(id); if (x) res.push(x); }
  for (const id of R.keys()) if (!fora.has(id)) { const x = escolher(id); if (x) res.push(x); }
  return res;
}
/** `ap`: os aparelhos que já usaram este código ({id: quando entrou}). Só cresce; serve para saber se há outro aparelho junto. */
export function juntarAp(...l) {
  const t = Object.assign({}, ...l.map(x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}));
  return Object.fromEntries(Object.entries(t).filter(([k, v]) => /^[a-z0-9]{6,24}$/.test(k) && Number.isFinite(v)).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).slice(0, 30));
}
export function juntarTudo(base, local, remoto) {
  return { ...Object.fromEntries(COLECOES.map(k => [k, juntar(base?.[k], local?.[k], remoto?.[k])])), ap: juntarAp(remoto?.ap, local?.ap) };
}
const iguais = (a, b) => COLECOES.every(k => igual(a[k], b?.[k] || [])) && igual(a.ap, juntarAp(b?.ap));

export async function rpc(fn, corpo, chave = CHAVE_PUBLICA) {
  const r = await fetch(`${SERVIDOR}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  if (!r.ok) throw Error(`sync ${r.status}`);
  return r.json();
}
/** Lê, junta e grava até o servidor aceitar (outro dispositivo pode ter gravado entretanto). Devolve o estado junto.
 * Com `conhecida` (a versão da última sincronização) pergunta primeiro só o número: se ninguém gravou desde então, o servidor
 * tem a `base` e não é preciso descarregar nada; só se envia o que mudou aqui, ou nada. */
export async function sincronizar(codigo, base, local, limpar = x => x, conhecida = 0) {
  if (base && conhecida > 0 && await rpc('muster_versao', { p_codigo: codigo }) === conhecida) {
    const junto = juntarTudo(base, local, base);
    if (iguais(junto, base)) return { junto, versao: conhecida, igual: true };
    const v = await rpc('muster_gravar', { p_codigo: codigo, p_dados: junto, p_versao: conhecida });
    if (v > 0) return { junto, versao: v };
  }
  for (let i = 0; i < 4; i++) {
    const s = await rpc('muster_ler', { p_codigo: codigo }), versao = s?.versao || 0, remoto = limpar(s?.dados || {});
    const junto = juntarTudo(base, local, remoto);
    if (versao && iguais(junto, remoto)) return { junto, versao };
    const v = await rpc('muster_gravar', { p_codigo: codigo, p_dados: junto, p_versao: versao });
    if (v > 0) return { junto, versao: v };
  }
  throw Error('sync conflito');
}
