"""Resultados por jogador, das páginas já guardadas de The Generals Hub (ver ferramentas/meta.py). Escreve dados/meta/jogadores.json.

Só entram dados públicos de competição: nome, torneio, posição, resultado, lista e jogos. Nada de países, grupos ou contactos.
O ranking do BCP (termos proíbem guardar e republicar), o Listhammer e o painel do Woehammer (robots.txt) não se podem recolher.
"""
import glob, html, json, os, re, sys
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, os.path.join(RAIZ, 'ferramentas'))
import meta as T
limpo = lambda s: re.sub(r'\s+', ' ', T.txt(s)).strip()
out = []
for p in sorted(glob.glob(os.path.join(T.DIR, 'html', '*.html'))):
    t = open(p, encoding='utf8').read(); f = os.path.basename(p)
    if 'standings' in f:
        for r in re.split(r'<div class="row" data-gp=', t)[1:]:
            c = re.search(r'<code>(.*?)</code>', r, re.S); js = []
            for q in re.findall(r'<div class="gm">(.*?)</div>', r, re.S):
                m = re.match(r'<b>(.*?)</b>.*? · vs (.*?) \(([^()]*)\) · <span class="(\w)">.*?</span>(?: · (\d+)–(\d+))?', q, re.S)
                if m: js.append([limpo(m[1]), limpo(m[2]), limpo(m[3]), {'w': 2, 'd': 1, 'l': 0}[m[4]], int(m[5] or 0), int(m[6] or 0)])
            rec = T.registo(re.search(r'class="rec">([\d/]+)<', r)[1])
            if not sum(rec): continue  # inscrito que não jogou: não tem posição
            out.append({'nome': limpo(re.search(r'class="nm">(.*?)</span>', r)[1]), 'ev': 'Worlds 2026', 'd': '2026-12-06', 'n': 323, 'pos': int(re.search(r'class="pos">(\d+)', r)[1]), 'f': limpo(re.search(r'class="fc"><b>(.*?)</b>', r)[1]), 'r': T.registo(re.search(r'class="rec">([\d/]+)<', r)[1]), 'eq': False, 't': T.txt(c[1]) if c else '', 'jogos': js})
    elif 'report' in f:
        d = T.data_de(t)
        for e in re.split(r'<details class="wp-block-details" id="torneo-', t)[1:]:
            nome = limpo(re.search(r'<summary[^>]*>\s*<span[^>]*>(.*?)</span>', e, re.S)[1]); n = re.search(r'(\d+) players', e); eq = bool(re.search(r'>Teams?<', e))
            if nome.startswith('Age of Sigmar') and 'World Championships' in nome: continue
            for r in re.split(r'<div style="padding:8px 0;border-top', e)[1:]:
                c = re.search(r'<code>(.*?)</code>', r, re.S); a = re.search(r'<span style="min-width:0;">(?:(\d+)\.)?\s*(.*?)</span>', r, re.S); rec = re.search(r'tabular-nums;">\s*([\d/]+)\s*<', r); fc = re.search(r'margin-top:2px;"><strong[^>]*>(.*?)</strong>', r, re.S)
                if c and fc and a and limpo(a[2]): out.append({'nome': limpo(a[2]), 'ev': nome, 'd': d, 'n': int(n[1]) if n else 0, 'pos': int(a[1] or 0), 'f': limpo(fc[1]), 'r': T.registo(rec[1]) if rec and '/' in rec[1] else None, 'eq': eq, 't': T.txt(c[1]), 'jogos': []})
vistos, r = set(), []
for x in out:
    k = (x['ev'], x['nome'].lower(), x['t'])
    if k not in vistos: vistos.add(k); r.append(x)
json.dump(r, open(os.path.join(T.DIR, 'jogadores.json'), 'w', encoding='utf8'), ensure_ascii=False); print(len(r), 'resultados de jogadores', file=sys.stderr)
