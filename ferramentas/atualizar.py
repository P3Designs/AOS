"""Vai buscar os dados atuais à Wahapedia, devagar, e guarda só o necessário.

Uso:  python3 ferramentas/atualizar.py            (tudo; demora cerca de 30 minutos)
      python3 ferramentas/atualizar.py --local PASTA   (usa páginas <id>.html já descarregadas)
Depois:  python3 ferramentas/gerar.py
"""
import datetime, json, os, sys, time, urllib.request
import fontes as F

UA = 'Mozilla/5.0 (compatible; personal-research)'
BASE = 'https://wahapedia.ru/aos4/'
TABELAS = ['Factions', 'Last_update', 'Source', 'Warscrolls', 'Warscrolls_RoRfactions', 'Warscrolls_abilities',
           'Warscrolls_bases', 'Warscrolls_keywords', 'Warscrolls_organisation', 'Warscrolls_weapons',
           'Faction_abilities', 'Faction_ability_subtypes', 'Faction_ability_types']


def buscar(url):
    from urllib.parse import quote
    req = urllib.request.Request(quote(url, safe=':/%'), headers={'User-Agent': UA})
    for tentativa in range(3):
        try:
            with urllib.request.urlopen(req, timeout=40) as r: return r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code in (403, 429): sys.exit('O site pediu para parar (%d). Tenta mais tarde.' % e.code)
            return None
        except Exception: time.sleep(5)
    return None


def guardar(nome, obj):
    tmp = os.path.join(F.FONTES, nome + '.tmp')
    json.dump(obj, open(tmp, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    os.replace(tmp, os.path.join(F.FONTES, nome))


def main():
    local = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == '--local' else None
    if not local:
        for t in TABELAS:
            d = buscar(BASE + t + '.csv')
            if not d or '|' not in d[:200]: sys.exit('Não consegui descarregar ' + t)
            open(os.path.join(F.CSV, t + '.csv'), 'w', encoding='utf8').write(d); time.sleep(0.8)
    perfis, falhas = {}, []
    lista = list(F.ids_necessarios(F.tabela('Warscrolls')))
    for n, w in enumerate(lista, 1):
        if local:
            p = os.path.join(local, w['id'] + '.html')
            t = open(p, encoding='utf8').read() if os.path.exists(p) else None
        else:
            t = buscar(w['link']); time.sleep(0.8)
            if n % 50 == 0: print(n, 'de', len(lista), flush=True)
        pr = F.perfil(t) if t else None
        if pr: perfis[w['id']] = pr
        else: falhas.append([w['id'], w['faction_id'], w['name']])
    if len(perfis) < len(lista) * 0.95 and not local: sys.exit('Faltam demasiadas páginas; não alterei os dados.')
    guardar('perfis.json', {'data': datetime.date.today().isoformat(), 'perfis': perfis, 'falhas': falhas})
    if not local:
        tab = {}
        for f in F.tabela('Factions'):
            if f['id'] == 'BoC' or f['id'] == 'BS': continue
            t = buscar(f['link']); time.sleep(0.8)
            if t: tab[f['id']] = F.tabelas_de_custos(t)
        guardar('tabelas.json', tab)
    print(len(perfis), 'perfis;', len(falhas), 'em falta:', falhas[:10])


main()
