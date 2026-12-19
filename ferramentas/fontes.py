"""Leitura das fontes Wahapedia: CSV exportado, páginas de unidade e páginas de fação."""
import gzip, html, json, os, re
from html.parser import HTMLParser

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV = os.path.join(RAIZ, 'dados', 'wahapedia-csv')
HTML = os.path.join(RAIZ, 'dados', 'html')
FORA = {'BoC', 'BS', 'EnS'}            # Legends e magias universais
LEGENDS = {'000000138', '000000181'}   # livros de Legends


def limpar(s):
    s = re.sub(r'(?i)<br[^>]*>|</(p|li|div|tr|td)>', ' / ', s)
    s = html.unescape(re.sub(r'<[^>]+>', '', s))
    return re.sub(r'\s+', ' ', s).strip()


def tabela(nome):
    linhas = [l for l in open(os.path.join(CSV, nome + '.csv'), encoding='utf-8-sig').read().split('\n') if l]
    cab = linhas[0].rstrip('\r').split('|')[:-1]
    vistos, out = set(), []
    for l in linhas[1:]:
        v = [limpar(x) for x in l.rstrip('\r').split('|')][:len(cab)]
        if tuple(v) in vistos:
            continue
        vistos.add(tuple(v))
        out.append(dict(zip(cab, v)))
    if nome == 'Warscrolls':
        import correcoes as C
        for w in out: w['link'] = C.LINKS.get(w['id'], w['link'])
        out = [w for w in out if (w['faction_id'], w['name']) not in C.FORA]
        out += [{**dict.fromkeys(cab, ''), 'virtual': 'false', **n} for n in C.NOVAS]
    return out


def legal(w):
    """Unidade legal em matched play 2026-27."""
    n = w['notes']
    return (w['virtual'] == 'false' and w['source_id'] not in LEGENDS and w['faction_id'] not in FORA
            and not n.startswith('Spearhead')
            and not re.search(r'Legends on 1 June 202[56]|2025-26 battlepack|Legends Warscroll', n))


def links_ror(ws):
    """A página de um Regiment of Renown só existe nas fações que o podem levar."""
    return {w['name']: w['link'] for w in ws if w['role'] == 'Regiment of Renown' and w['virtual'] == 'false' and w['link']
            and w['faction_id'] not in FORA}


MANIF = ('Endless Spell', 'Manifestation', 'Aetherwrought Machineries', 'Forbidden Power', 'Krondspine Incarnate',
         'Morbid Conjuration', 'Primal Energy', 'Twilit Sorceries')


def manifestacao(w):
    return (w['role'] in MANIF and w['virtual'] == 'false' and w['source_id'] not in LEGENDS
            and w['faction_id'] not in ('BoC', 'BS') and '2025-26' not in w['notes'] and not w['notes'].startswith('Spearhead'))


def ids_necessarios(ws):
    """Páginas que é preciso ter: unidades, acompanhantes, Regiments of Renown, terreno e manifestações."""
    ror = links_ror(ws)
    for w in ws:
        c = int(w['Cost'] or 0)
        if not w['link'] or w['source_id'] in LEGENDS: continue
        if manifestacao(w): yield w
        elif w['faction_id'] in FORA or w['role'] in MANIF: continue
        elif w['role'] == 'Regiment of Renown':
            if c > 0: yield dict(w, link=ror.get(w['name'], w['link']))
        elif w['role'] == 'Faction Terrain': yield w
        elif legal(w) and (c > 0 or 'only be taken in' in w['notes']): yield w


def ler(tipo, nome):
    p = os.path.join(HTML, tipo, nome + '.html.gz')
    return gzip.open(p, 'rt', encoding='utf8').read() if os.path.exists(p) else None


def escrever(tipo, nome, t):
    os.makedirs(os.path.join(HTML, tipo), exist_ok=True)
    p = os.path.join(HTML, tipo, nome + '.html.gz')
    with gzip.open(p + '.tmp', 'wt', encoding='utf8') as f: f.write(t)
    os.replace(p + '.tmp', p)


def perfil(t):
    """Extrai o Battle Profile de uma página de unidade."""
    i = t.find('BATTLE PROFILE')
    if i < 0:
        return None
    b = t[i:i + 14000]
    tx = re.sub(r'(?i)<br[^>]*>|</div>', '\n', b)
    tx = html.unescape(re.sub(r'<[^>]+>', '', tx)).replace('\xa0', ' ')
    def campo(nome):
        m = re.search(nome + r':[ ]*([^\n]*)', tx)
        return re.sub(r'\s+', ' ', m[1]).strip() if m else None
    m = re.search(r'Points:\s*(\d+)', tx)
    s = re.search(r'Unit Size:\s*(\d+)', tx)
    notas = re.search(r'Notes:\s*(.*?)(?:\n\s*\n\s*\n|$)', tx, re.S)
    return {'pts': int(m[1]) if m else None, 'tam': int(s[1]) if s else None, 'base': campo('Base size'),
            'ref': campo('Can be reinforced'), 'opt': campo('Regiment Options'),
            'notas': re.sub(r'\s+', ' ', notas[1]).strip()[:600] if notas else ''}


class Pagina(HTMLParser):
    """Títulos e linhas de tabela, com marca nas partes que já não são legais."""
    VAZIOS = {'br', 'img', 'hr', 'input', 'meta', 'link', 'wbr', 'area', 'col', 'source'}

    def __init__(s):
        super().__init__(convert_charrefs=True)
        s.st, s.ev, s.h, s.row, s.cell, s.skip = [], [], None, None, False, 0

    def fora(s): return any(x[1] for x in s.st)

    def handle_starttag(s, t, a):
        a = dict(a); c = (a.get('class') or '').split()
        if t == 'img' and s.h is not None: s.h['img'] = a.get('title', '')
        if t in s.VAZIOS: return
        s.st.append((t, 'sRarelyUsed' in c or 'sLegendary' in c))
        if t in ('script', 'style'): s.skip += 1
        if t in ('h2', 'h3'): s.h = {'k': t, 't': '', 'img': '', 'fora': s.fora()}
        if t == 'tr': s.row = {'k': 'tr', 'c': [], 'marca': s.st[-1][1]}
        if t == 'td' and s.row is not None: s.row['c'].append(''); s.cell = True

    def handle_endtag(s, t):
        if not any(x[0] == t for x in s.st): return
        while s.st:
            x = s.st.pop()
            if x[0] in ('script', 'style'): s.skip -= 1
            if x[0] == t: break
        if t in ('h2', 'h3') and s.h: s.ev.append(s.h); s.h = None
        if t == 'td': s.cell = False
        if t == 'tr' and s.row: s.ev.append(s.row); s.row = None

    def handle_data(s, d):
        if s.skip: return
        if s.h is not None: s.h['t'] += d
        elif s.cell and s.row: s.row['c'][-1] += d


def tabelas_de_custos(t):
    """Formações, melhorias e lores com custo: [{tipo, tabela, aqshy, itens:[[nome, pts]]}]."""
    p = Pagina(); p.feed(t)
    out, h2, h3 = [], None, None
    for e in p.ev:
        if e['k'] == 'h2': h2, h3 = e, None
        elif e['k'] == 'h3': h3 = e
        elif len(e['c']) == 2 and re.fullmatch(r'\s*\d+\s*', e['c'][1]) and h2:
            ref = h3 or h2
            # Scourge of Ghyran é da época passada; o resto sai se a própria linha estiver marcada.
            if e['marca'] or 'Ghyran' in ref['img'] or h2['t'].startswith('PATH TO GLORY'): continue
            ch = (h2['t'].strip(), ref['t'].strip(), 'Aqshy' in ref['img'])
            if not out or out[-1]['_'] is not ref:
                out.append({'_': ref, 'tipo': ch[0], 'tabela': ch[1], 'aqshy': ch[2], 'itens': []})
            out[-1]['itens'].append([re.sub(r'\s+', ' ', e['c'][0]).strip(), int(e['c'][1])])
    for o in out: del o['_']
    return out
