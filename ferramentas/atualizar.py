"""Vai buscar os dados atuais à Wahapedia, devagar, e guarda as páginas em dados/html.

Uso:  python3 ferramentas/atualizar.py              (tudo; cerca de 35 minutos)
      python3 ferramentas/atualizar.py --falta      (só o que ainda não existe)
Depois:  python3 ferramentas/gerar.py
"""
import datetime, json, os, sys, time, urllib.error, urllib.request
from urllib.parse import quote
import fontes as F

UA = 'Mozilla/5.0 (compatible; personal-research)'
BASE = 'https://wahapedia.ru/aos4/'
TABELAS = ['Factions', 'Last_update', 'Source', 'Warscrolls', 'Warscrolls_RoRfactions', 'Warscrolls_abilities',
           'Warscrolls_bases', 'Warscrolls_keywords', 'Warscrolls_organisation', 'Warscrolls_weapons',
           'Faction_abilities', 'Faction_ability_subtypes', 'Faction_ability_types']
PAGINAS_BASE = {'the-core-rules': 'the-rules/the-core-rules/', 'ghb': 'the-rules/general-s-handbook-2026-27/'}


def buscar(url):
    req = urllib.request.Request(quote(url, safe=':/%'), headers={'User-Agent': UA})
    for _ in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r: return r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code in (403, 429): sys.exit('O site pediu para parar (%d). Tenta mais tarde.' % e.code)
            return None
        except Exception: time.sleep(5)
    return None


def main():
    falta = '--falta' in sys.argv
    if not falta:
        for t in TABELAS:
            d = buscar(BASE + t + '.csv'); time.sleep(0.8)
            if not d or '|' not in d[:200]: sys.exit('Não consegui descarregar ' + t)
            open(os.path.join(F.CSV, t + '.csv'), 'w', encoding='utf8').write(d)
    fila = [('base', k, BASE + v) for k, v in PAGINAS_BASE.items()]
    fila += [('fac', f['id'], f['link']) for f in F.tabela('Factions') if f['id'] not in ('BoC', 'BS')]
    fila += [('ws', w['id'], w['link']) for w in F.ids_necessarios(F.tabela('Warscrolls'))]
    maus = []
    for n, (tipo, nome, url) in enumerate(fila, 1):
        if falta and F.ler(tipo, nome): continue
        t = buscar(url); time.sleep(0.8)
        if t and len(t) > 5000: F.escrever(tipo, nome, t)
        else: maus.append(url)
        if n % 50 == 0: print(n, 'de', len(fila), flush=True)
    if not falta: json.dump({'data': datetime.date.today().isoformat()}, open(os.path.join(F.HTML, 'data.json'), 'w'))
    print('Feito.', len(maus), 'sem resposta:', maus[:10])


main()
