"""Extrai habilidades das páginas: nome, altura em que se usam, fase, valor de lançamento, keywords e texto."""
import re
from html.parser import HTMLParser

# a cor do cabeçalho diz a fase, tal como nos warscrolls impressos
FASES = {'#000000': 'geral', '#76602b': 'heroi', '#802022': 'combate', '#3d5b26': 'defesa', '#606362': 'movimento',
         '#5e4a79': 'fim', '#a34d14': 'investida', '#28435c': 'tiro'}
VAZIOS = {'br', 'img', 'hr', 'input', 'meta', 'link', 'wbr', 'area', 'col', 'source'}


class Leitor(HTMLParser):
    """Eventos por ordem: títulos (h2/h3) e habilidades. Ignora dicas escondidas e texto de ambiente."""

    def __init__(s):
        super().__init__(convert_charrefs=True)
        s.st, s.ev, s.h, s.ab, s.onde, s.livre = [], [], None, None, None, ''

    def _solta(s):
        """Texto de regras fora de qualquer habilidade (por exemplo, o Great Plan dos Seraphon)."""
        t = re.sub(r' *\n *', '\n', re.sub(r'[ \t\xa0]+', ' ', re.sub(r'\*\*\s*\*\*', '', s.livre))); s.livre = ''
        if len(t.strip()) > 60: s.ev.append({'k': 'tx', 't': re.sub(r'\n\s*\n+', '\n', t).strip()})

    def _pos(s): return len(s.st)

    def handle_starttag(s, t, a):
        a = dict(a); c = (a.get('class') or '').split()
        if t == 'img' and s.h is not None: s.h['img'] = a.get('title', '')
        if t == 'br' and s.onde == 'corpo' and not s._mudo(): s.ab['texto'] += '\n'
        if t == 'br' and s.onde is None: s.livre += '\n'
        if t in VAZIOS: return
        mudo = t in ('script', 'style') or 'tooltip_templates' in c or any(x.startswith('legend') for x in c) \
            or 'ShowFluff' in c and any(x.startswith('legend') for x in c)
        s.st.append([t, 'sRarelyUsed' in c or 'sLegendary' in c, mudo, None])
        if s._mudo(): return
        if s.onde is None and s.h is None:
            if t in ('b', 'strong'): s.livre += '**'
            elif t == 'li': s.livre += '\n• '
            elif t in ('p', 'div', 'ul'): s.livre += '\n'
        if t in ('h2', 'h3'):
            s._solta()
            s.h = {'k': t, 't': '', 'img': '', 'fora': any(x[1] for x in s.st)}
        elif t == 'td' and 'abHeader' in c and 'abKeywordsBody' not in c:
            s.ab = {'k': 'ab', 'quando': '', 'cor': (a.get('bgcolor') or '').lower(), 'valor': '', 'texto': '', 'kw': '',
                    'fora': any(x[1] for x in s.st)}
            s._solta(); s.ev.append(s.ab); s.onde = 'quando'; s.st[-1][3] = 'quando'
        elif s.ab is not None and 'abSpellPointsN' in c or s.ab is not None and any(x.endswith('PointsN') for x in c):
            s.onde = 'valor'; s.st[-1][3] = 'valor'
        elif s.ab is not None and 'abBody' in c:
            s.onde = 'corpo'; s.st[-1][3] = 'corpo'
        elif s.ab is not None and 'abKeywordsBodyText' in c:
            s.onde = 'kw'; s.st[-1][3] = 'kw'
        elif s.onde == 'corpo':
            if t in ('b', 'strong'): s.ab['texto'] += '**'
            elif t == 'li': s.ab['texto'] += '\n• '
            elif t in ('p', 'div', 'ul', 'tr'): s.ab['texto'] += '\n'
            elif t == 'td': s.ab['texto'] += ' '

    def _mudo(s): return any(x[2] for x in s.st)

    def handle_endtag(s, t):
        if not any(x[0] == t for x in s.st): return
        while s.st:
            mudo = s._mudo(); x = s.st.pop()
            if not mudo:
                if x[3]: s.onde = None
                elif s.onde == 'corpo' and s.ab is not None and x[0] in ('b', 'strong'): s.ab['texto'] += '**'
                elif s.onde is None and s.h is None and x[0] in ('b', 'strong'): s.livre += '**'
                if x[0] in ('h2', 'h3') and s.h: s.ev.append(s.h); s.h = None
            if x[0] == t: break

    def handle_data(s, d):
        if s._mudo(): return
        if s.h is not None: s.h['t'] += d
        elif s.onde == 'corpo': s.ab['texto'] += d
        elif s.onde: s.ab[s.onde] += d
        elif not any(x[0] == 'td' for x in s.st): s.livre += d


def _limpo(t): return re.sub(r'\s+', ' ', t.replace('\xa0', ' ')).strip()


def arrumar(ab):
    t = ab['texto'].replace('\xa0', ' ')
    t = re.sub(r'\*\*([ \t]*)\*\*', r'\1', t)
    t = re.sub(r'\*\*([^*]*?)(\s*)\*\*', lambda m: '**%s**%s' % (m[1].strip(), m[2]) if m[1].strip() else m[2], t)
    t = re.sub(r'[ \t]+', ' ', t); t = re.sub(r' *\n *', '\n', t)
    m = re.match(r'\s*\*\*(.+?)\*\*\s*:?\s*', t, re.S)
    if m: nome, corpo = _limpo(m[1]).rstrip(':').strip(), t[m.end():]
    else: nome, corpo = '', t
    m = re.match(r'^(.+?)\s*(Declare|Effect|Used By):?\s*(.*)$', nome)      # "NOMEDeclare": colados na fonte
    if m and m[1].upper() == m[1]: nome, corpo = m[1], '**%s:** %s' % (m[2], (m[3] + ' ' + corpo.lstrip(': ')).strip())
    corpo = re.sub(r'\n\s*\n+', '\n', corpo).strip()
    corpo = re.sub(r'•\s*\n', '• ', corpo)
    return {'nome': nome, 'quando': _limpo(ab['quando']).strip('‘’ '), 'fase': FASES.get(ab['cor'], 'geral'), 'valor': _limpo(ab['valor']),
            'kw': _limpo(ab['kw']), 'texto': corpo, 'fora': ab['fora']}


def eventos(html):
    p = Leitor(); p.feed(html)
    return [arrumar(e) if e['k'] == 'ab' else {'solto': e['t']} if e['k'] == 'tx' else {'titulo': _limpo(e['t']), 'n': e['k'], 'img': e['img'], 'fora': e['fora']} for e in p.ev]


def _txt(h): return _limpo(re.sub(r'<[^>]+>', '', __import__('html').unescape(h.replace('<br>', ' ').replace('</br>', ' '))))


def pagina(html):
    """Características, armas, keywords e habilidades de um warscroll."""
    fim = re.search(r'wsKeywordLine2.*?</table>', html, re.S)
    corpo = html[:fim.end()] if fim else html
    def v(c):
        m = re.search(r'<div class="%s"[^>]*>(.*?)</div>' % c, corpo, re.S); return _txt(m[1]) if m else ''
    armas, alcance = [], False
    for tr in re.finditer(r'<tr[^>]*class="([^"]*)"[^>]*>(.*?)</tr>', corpo, re.S):
        c, d = tr[1].split(), tr[2]
        if 'wsHeaderRow' in c: alcance = 'RangedWeapons' in d
        if 'wsDataRow' not in c or 'wsDataRow_short' in c: continue
        cel = re.findall(r'<td[^>]*class="[^"]*wsCell[^"]*"[^>]*>(.*?)</td>', d, re.S)
        nomes = [x for x in re.findall(r'<td[^>]*class="[^"]*wsDataCell_long[^"]*"[^>]*>(.*?)</td>', d, re.S) if _txt(x)]
        if not nomes or len(cel) < 5: continue
        n = re.split(r'<br>|<span class="wsWeaponAbility"', nomes[-1], 1)[0]
        ab = re.search(r'<span class="wsWeaponAbility">(.*)', nomes[-1], re.S)
        cel = [_txt(x) for x in cel]
        armas.append([_txt(n)] + ([''] if len(cel) == 5 else []) + cel[:6] + [_txt(ab[1]) if ab else ''])
    kws = []
    for l in re.findall(r'<td[^>]*class="wsKeywordLine[12][^"]*"[^>]*>(.*?)</td>', corpo, re.S):
        kws += [x.strip() for x in re.split(r',(?![^(]*\))', _txt(l).replace('‑', '-').replace('‐', '-')) if x.strip()]
    hab = [e for e in eventos(corpo) if 'nome' in e]
    return {'s': [v('wsMove'), v('wsSave'), v('wsBravery'), v('wsWounds'), v('wsWard')], 'w': armas, 'k': kws,
            'hab': [[e['nome'], e['quando'], e['fase'], e['valor'], e['kw'], e['texto']] for e in hab if not e['fora']]}
