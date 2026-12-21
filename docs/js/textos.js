// Textos das regras. Ficam só neste dispositivo (IndexedDB): a app publicada não os traz.
const BD = 'muster', LOJA = 'regras';
let pacote = null;

const abrir = () => new Promise((ok, mau) => {
  const r = indexedDB.open(BD, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
  r.onsuccess = () => ok(r.result); r.onerror = () => mau(r.error);
});
const pedir = async (modo, fn) => {
  const bd = await abrir();
  return new Promise((ok, mau) => { const t = bd.transaction(LOJA, modo), r = fn(t.objectStore(LOJA)); t.oncomplete = () => { bd.close(); ok(r.result); }; t.onerror = () => mau(t.error); });
};

export async function iniciar() { try { pacote = await pedir('readonly', s => s.get('pacote')) || null; } catch { pacote = null; } }
export const tem = () => !!pacote;
export const data = () => pacote?.data;
export const texto = id => pacote?.t[id];
export const carta = (nome, i) => pacote?.cartas[nome]?.[i];
/** O que a carta pede fora dos três passos (hideout, fugitive, Set Ablaze). */
export const cartaAntes = nome => pacote?.antes?.[nome];
export const intro = f => pacote?.intro?.[f];
export const plano = nome => pacote?.planos[nome];

export async function carregar(ficheiro) {
  const p = JSON.parse(await ficheiro.text());
  if (!p || p['muster-regras'] !== 1 || typeof p.t !== 'object') throw Error('formato');
  await pedir('readwrite', s => s.put(p, 'pacote')); pacote = p;
}
/** Pacote que veio do servidor da equipa (já lido). */
export async function guardar(p) {
  if (!p || p['muster-regras'] !== 1 || typeof p.t !== 'object') throw Error('formato');
  await pedir('readwrite', s => s.put(p, 'pacote')); pacote = p;
}
export async function esquecer() { await pedir('readwrite', s => s.delete('pacote')); pacote = null; }
