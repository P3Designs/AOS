"""Lê as notas da equipa no Supabase com a chave de administração: o que espera aprovação e as correções e erros aprovados,
que são para corrigir na app (as notas, dicas e listas aprovadas já aparecem sozinhas na app).

python3 ferramentas/notas.py            # aprovadas para corrigir e pendentes
A chave fica em dados/chave-admin.txt (privado). Servidor: ferramentas/notas.sql."""
import json, pathlib, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SERVIDOR = 'https://vmznmuxnmymchpkqucsr.supabase.co'
CHAVE = 'sb_publishable_u-58YOCElgfcUBh6VdPKlw_JnEpQlg5'

def rpc(fn, corpo):
    r = urllib.request.Request(f'{SERVIDOR}/rest/v1/rpc/{fn}', json.dumps(corpo).encode(), method='POST',
                               headers={'apikey': CHAVE, 'Authorization': f'Bearer {CHAVE}', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=60) as x:
        return json.loads(x.read())

def main():
    d = rpc('muster_admin_ler', {'p_admin': (RAIZ / 'dados/chave-admin.txt').read_text().strip()})
    corrigir = [n for n in d['revistas'] if n['estado'] == 'aprovada' and n['tipo'] in ('corr', 'erro')]
    print(f'Para corrigir ({len(corrigir)}):')
    for n in corrigir: print(f"  #{n['id']} {n['tipo']} de {n['nome']} | {n['ctx'].splitlines()[0] if n['ctx'] else n['alvo']}\n     {n['texto']}")
    print(f"\nÀ espera de aprovação: {len(d['pendentes'])}")
    for n in d['pendentes']: print(f"  #{n['id']} {n['tipo']} de {n['nome']}: {n['texto'][:120]}")

if __name__ == '__main__':
    main()
