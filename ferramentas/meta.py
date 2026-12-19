"""Listas de torneio, tiradas de The Generals Hub (o robots.txt permite). Só usa a biblioteca padrão.

  python3 ferramentas/meta.py            lê as páginas guardadas
  python3 ferramentas/meta.py --buscar   procura relatórios semanais novos antes disso

Não usar listhammer.info: o robots.txt exclui o Claude e proíbe recolha nas páginas de jogadores, eventos e listas.
"""
import glob, html, json, os, re, sys, time, urllib.request, urllib.robotparser

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(RAIZ, 'dados', 'meta')
BASE = 'https://www.thegeneralshub.com'
MESES = {m: i + 1 for i, m in enumerate('january february march april may june july august september october november december'.split())}


def pedir(url):
    r = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; personal-hobby-reader)'})
    with urllib.request.urlopen(r, timeout=40) as f: return f.read().decode('utf8', 'replace')


def buscar():
    """Descarrega só o que falta. Confirma as regras do site de cada vez."""
    rp = urllib.robotparser.RobotFileParser(); rp.parse(pedir(BASE + '/robots.txt').splitlines())
    cats = [BASE + '/en/category/competitivo/weekly-meta/', BASE + '/en/category/competitivo/gt-analysis/']
    novas = set()
    for c in cats:
        if not rp.can_fetch('ClaudeBot', c): print('O site já não permite:', c); return
        novas |= {u for u in re.findall(r'href="(%s/en/[^"/]+/)"' % re.escape(BASE), pedir(c)) if re.search(r'report|championship', u) and 'aos-madrid' not in u}; time.sleep(4)
    for u in sorted(novas):
        p = os.path.join(DIR, 'html', u.rstrip('/').rsplit('/', 1)[-1] + '.html')
        if os.path.exists(p) or not rp.can_fetch('ClaudeBot', u): continue
        t = pedir(u)
        if '<code>' in t: open(p, 'w', encoding='utf8').write(t); print('nova:', os.path.basename(p))
        time.sleep(5)


def txt(s): return html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'(?i)<br[^>]*>', '\n', s))).replace('\xa0', ' ')


def data_de(t):
    m = re.search(r'"datePublished":"(\d{4}-\d\d-\d\d)', t) or re.search(r'article:published_time" content="(\d{4}-\d\d-\d\d)', t)
    return m[1] if m else ''


def registo(s):
    """Vitórias, empates e derrotas. Os relatórios semanais às vezes só trazem vitórias/derrotas."""
    n = [int(x) for x in s.split('/')]
    return n if len(n) == 3 else [n[0], 0, n[1]]


def extrair():
    out = []
    for p in sorted(glob.glob(os.path.join(DIR, 'html', '*.html'))):
        t = open(p, encoding='utf8').read(); f = os.path.basename(p)
        if 'standings' in f:
            g = t[t.index('wcw2026-gcount'):]
            for r in re.split(r'<div class="row" data-gp=', g)[1:]:
                c = re.search(r'<code>(.*?)</code>', r, re.S); pos = re.search(r'class="pos">(\d+)', r); rec = re.search(r'class="rec">([\d/]+)<', r); fc = re.search(r'class="fc"><b>(.*?)</b>', r)
                if c and pos and rec and fc: out.append({'ev': 'Worlds 2026', 'd': '2026-12-06', 'n': 323, 'pos': int(pos[1]), 'f': txt(fc[1]), 'r': registo(rec[1]), 't': txt(c[1])})
        elif 'report' in f:
            d = data_de(t)
            for e in re.split(r'<details class="wp-block-details" id="torneo-', t)[1:]:
                nome = txt(re.search(r'<summary[^>]*>\s*<span[^>]*>(.*?)</span>', e, re.S)[1]).strip(); n = re.search(r'(\d+) players', e); equipa = bool(re.search(r'>Teams?<', e))
                for r in re.split(r'<div style="padding:8px 0;border-top', e)[1:]:
                    c = re.search(r'<code>(.*?)</code>', r, re.S); a = re.search(r'<span style="min-width:0;">(?:(\d+)\.)?', r); rec = re.search(r'tabular-nums;">\s*([\d/]+)\s*<', r); fc = re.search(r'margin-top:2px;"><strong[^>]*>(.*?)</strong>', r, re.S)
                    if c and fc: out.append({'ev': nome, 'd': d, 'n': int(n[1]) if n else 0, 'pos': int(a[1]) if a and a[1] else 0, 'f': txt(fc[1]).strip(), 'r': registo(rec[1]) if rec and '/' in rec[1] else None, 'eq': equipa, 't': txt(c[1])})
    out = [x for x in out if not (x['ev'].startswith('Age of Sigmar') and 'World Championships' in x['ev'])]  # o Worlds já vem da página própria
    vistos, r = set(), []
    for x in out:
        k = (x['ev'], x['t'])
        if k not in vistos: vistos.add(k); r.append(x)
    json.dump(r, open(os.path.join(DIR, 'listas.json'), 'w', encoding='utf8'), ensure_ascii=False)
    return r


if __name__ == '__main__':
    if '--buscar' in sys.argv: buscar()
    r = extrair(); print(len(r), 'listas;', len({x['ev'] for x in r}), 'torneios')
