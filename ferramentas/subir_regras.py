"""Sobe o regras-muster.json para o Supabase, de onde a app da equipa o descarrega sozinha.

Correr depois de gerar.py sempre que os textos mudarem: python3 ferramentas/subir_regras.py
A chave de administração fica em dados/chave-admin.txt (privado, fora do GitHub)."""
import json, pathlib, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SERVIDOR = 'https://vmznmuxnmymchpkqucsr.supabase.co'
CHAVE = 'sb_publishable_u-58YOCElgfcUBh6VdPKlw_JnEpQlg5'

def main():
    admin = (RAIZ / 'dados/chave-admin.txt').read_text().strip()
    dados = json.loads((RAIZ / 'regras-muster.json').read_text())
    assert dados.get('muster-regras') == 1, 'não é o ficheiro de regras'
    corpo = json.dumps({'p_admin': admin, 'p_dados': dados}).encode()
    r = urllib.request.Request(f'{SERVIDOR}/rest/v1/rpc/muster_regras_gravar', corpo, method='POST',
                               headers={'apikey': CHAVE, 'Authorization': f'Bearer {CHAVE}', 'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=120) as x:
        print('Regras no servidor, versão', json.loads(x.read()), f'({len(corpo) // 1024} KB, {len(dados["t"])} textos)')

if __name__ == '__main__':
    main()
