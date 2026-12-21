"""Texto oficial das manifestações universais e das Sparks of Aqshy, tirado do PDF da GW
"Universal Manifestations and Artefacts of Power" (dezembro de 2026).

O utilizador põe o PDF em Downloads; o texto extraído fica em dados/gw/universais.txt (privado).
A Wahapedia tem estas regras reescritas por palavras deles, por isso o gerador troca-as por estas.
"""
import os, re

FICHEIRO = os.path.join(os.path.dirname(__file__), '..', 'dados', 'gw', 'universais.txt')
# palavras que a GW escreve como keywords (a app mostra-as em maiúsculas)
KW = ['Endless Spell', 'War Machine', 'Manifestation', 'Wizard', 'Priest', 'Hero', 'Infantry', 'Cavalry', 'Monster',
      'Unique', 'Spell', 'Summon', 'Shoot', 'Fight', 'Charge', 'Core', 'Move', 'Fly']
TEMPOS = re.compile(r'^(Passive|Once Per (Turn|Battle)|(Your|Any|Enemy) \w+ Phase|End of Any Turn|Start of|Deployment|Reaction)')


def letras(s): return re.sub(r'[^a-z]', '', s.lower())


def _kw(s):
    partes = re.split(r'(‘[^’]*’)', s)          # os nomes de habilidades entre aspas ficam como estão
    for i in range(0, len(partes), 2):
        for k in KW: partes[i] = re.sub(r'(?<![\w-])%s(?=s?\b)' % k, k.upper(), partes[i])
    return ''.join(partes)


def _limpo(linhas):
    """Junta as linhas de um bloco num texto com parágrafos, como a app guarda os outros."""
    out, ant = '', ''
    for l in linhas:
        l = re.sub(r'[\u2000-\u200b\ufeff]', ' ', l.replace('\u2011', '-').replace('friendy', 'friendly')).strip()
        if not l: continue
        novo = re.match(r'(Declare:|Effect:|•|Designer’s Note:|[A-Z][a-z]+(?: [A-Za-z]+){0,3}:(?!\d))', l)
        if out and (novo or (ant.startswith('•') and ant.endswith('.') and l[0].isupper())): out += '\n'
        elif out and not out.endswith('\n'): out += ' '
        out += l
        if l.endswith('.') and len(l) < 40: out += '\n'   # linha curta no fim de parágrafo
        ant = l
    out = re.sub(r'\n\s*', '\n', re.sub(r'•[\s\u2000-\u200b]+', '• ', out.strip()))
    out = re.sub(r'^(Declare:|Effect:)', r'**\1**', out, flags=re.M)
    out = re.sub(r'^([A-Z][a-z]+(?: [A-Za-z]+){0,3}:)(?!\*)', r'**\1**', out, flags=re.M)
    out = re.sub(r'^Designer’s Note:', '*Designer’s Note:*', out, flags=re.M)
    return _kw(out)


def textos():
    """{nome da habilidade em letras: texto oficial}. Vazio se o PDF ainda não foi extraído."""
    if not os.path.exists(FICHEIRO): return {}
    L = [l.rstrip() for l in open(FICHEIRO, encoding='utf-8').read().split('\n')]
    out = {}
    i = 0
    while i < len(L):
        # cabeçalho em maiúsculas (às vezes partido em duas linhas) seguido de Declare/Effect
        for k in (1, 2):
            if i + k < len(L) and re.match(r'(Declare|Effect):', L[i + k].strip()):
                cab = ' '.join(x.strip() for x in L[i:i + k])
                if cab.upper() == cab and re.search(r'[A-Z]{3}', cab) and not cab.startswith('==='):
                    j = i + k; bloco = []
                    while j < len(L):
                        s = L[j].strip()
                        if s.startswith('===') or s.startswith('Keywords') or s in ('SUMMONING REFERENCE', 'KEYWORDS') or TEMPOS.match(s): break
                        if s.upper() == s and re.search(r'[A-Z]{4}', s) and j + 1 < len(L) and (
                                re.match(r'(Declare|Effect):', L[j + 1].strip()) or (L[j + 1].upper() == L[j + 1] and j + 2 < len(L) and re.match(r'(Declare|Effect):', L[j + 2].strip()))):
                            break
                        bloco.append(s); j += 1
                    out.setdefault(letras(cab), _limpo(bloco))
                    i = j - 1
                    break
        i += 1
    return out


if __name__ == '__main__':
    T = textos()
    for k, v in T.items(): print('##', k, '\n' + v + '\n')
    print(len(T), 'textos')
