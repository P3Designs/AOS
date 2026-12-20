"""Efeitos das habilidades em números, para as contas de dano. Escritos à mão a partir dos textos, um ficheiro por fação em tabelas/.
Aqui só há números e palavras nossas, nunca o texto das regras. Verificar com: python3 ferramentas/ver_efeitos.py FAÇÃO

Cada linha de LINHAS: (habilidade, de quem, lado, efeito, opções)
  habilidade: nome exato. de quem: unidade em cujo warscroll está a habilidade; None para regras da fação, formações, melhorias, lores e Armies of Renown.
  lado: 'a' conta quando a unidade beneficiada ataca, 'd' quando é atacada.
efeito, lado 'a':
  acerto, ferir, rend, dano, ataques: somas. ataquesd='D3'/'D6': soma ao acaso nos Attacks. x2 (dobra Attacks), x2dano (dobra Damage), meio (metade dos Attacks), fixo=N ou '6D6+3' (Attacks passa a isso), danofixo=N (Damage passa a N).
  crit='Crit (Mortal)'/'Crit (2 Hits)'/'Crit (Auto-wound)'; crit5 (crítico com 5+; crit5=3: com 3+); hab='Anti-INFANTRY (+1 Rend)' / 'Anti-charge (+1 Rend)' / 'Charge (+1 Damage)': dá uma habilidade de arma, que não acumula se a arma já a tem; critx=distribuição de dano mortal a mais por crítico.
  golpes=2 (usa 2 FIGHT). semneg (ignora negativos no hit e no wound). semward (alvo sem ward). desalva=1 (−1 nos saves do alvo). desward=1 (−1 nos dados de ward do alvo). cortabonus (alvo sem bónus no save). semcomp (Companion deixa de contar).
  mortal=distribuição; md=[dados, mínimo]: 1 de dano mortal por dado; mdmini=[dados por miniatura nossa, mínimo]; mdalvo=[máximo de dados, mínimo]: 1 dado por miniatura do alvo; mdfer (com md: dados = dano já sofrido, se for mais).
efeito, lado 'd':
  acerto, ferir, ataques (valores negativos, sofridos pelo atacante); menosdano, menosrend; ward=N; wardmais (ver StD); maisward=1 (+1 nos dados de ward, só se já tem ward); salvar=+1; save=N (Save passa a N+); save5; semrend (ignora Rend e negativos no save);
  ignora (ignora tudo, bom e mau); sembonus; semhab (as habilidades das armas do atacante não contam, menos Companion); semcrit (críticos contam como acertos normais); socrit (só críticos acertam); vida (+Health); ignorauns=1 (ignora o primeiro ponto de dano de cada fase); minhit=3 / minfer=4 (dados sem modificar até esse valor falham). acerto, ferir, rend e ataques aceitam w (só contra essas armas).
opções:
  q='botao' se depende de uma escolha, de um dado ou da mesa (sem isto conta sempre); n=etiqueta curta que explica quando; v=nome de uma opção, quando se escolhe 1 de várias: cada v tem o seu botão; g=grupo onde só um pode estar ligado; f='combate'/'tiro'; t='inv' se o dano é feito na fase de charge.
  w: sem isto, todas as armas menos as Companion nos bónus; 'tudo' também Companion; 'comp' só Companion; 'sede'/'sedec' Blood-hungry; 'melhor' a melhor arma; ou o nome da arma, ou uma lista de nomes (conta mesmo que essa arma seja Companion).
  se={carga, semcarga (quem ataca), alvocarga, alvosemcarga (quem defende), atacnao:[...], alvo:[keywords, basta uma], alvonao:[...], atac:[keywords de quem ataca], tam1 (atacante começa com 1 miniatura), baixas:n, mini:n (tem n+ miniaturas), alvomini:n, fer:n (já sofreu n+ de dano), aliado:[unidades que têm de estar perto]}
  para={e:[todas], um:[alguma], nao:[nenhuma], nome:[unidades], semnome:[unidades]}: quem beneficia, quando não é só o dono. {} = qualquer unidade da fação. au=1 se é passivo e conta sempre que o dono está na lista.
NC: {habilidade: motivo} para as que têm números mas não entram na conta.
"""
import os
import re

def dist(txt):
    """'D3', '2D6', 'D3+1', 3 → probabilidades por valor."""
    m = re.match(r'^(?:(\d*)D(\d+))?\+?(\d+)?$', str(txt)); p = [1.0]
    for _ in range(int(m[1] or 1) if m[2] else 0):
        q = [0.0] * (len(p) + int(m[2]))
        for a, x in enumerate(p):
            for k in range(1, int(m[2]) + 1): q[a + k] += x / int(m[2])
        p = q
    return [0.0] * int(m[3] or 0) + p
def com(n, d):
    """Só acontece com n+ num D6. com(4, 'D3')"""
    p = (7 - n) / 6; d = dist(d) if not isinstance(d, list) else d
    return [(1 - p) + p * d[0]] + [x * p for x in d[1:]]
AMB = {'dist': dist, 'com': com, 'D3': dist('D3'), 'D6': dist('D6'), 'D3_2': [1 / 3, 0, 1 / 3, 1 / 3], 'CARGA': dict(se={'carga': 1}, f='combate'), 'INV': dict(se={'carga': 1}, f='combate', t='inv'),
       'BB': 'BLOODBOUND', 'WOC': 'WARRIORS OF CHAOS', 'DK': 'DARKOATH'}

def tabela(f):
    a = dict(AMB); exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tabelas', f + '.py'), encoding='utf8').read(), a)
    return a['LINHAS'], a.get('NC')
T = {f[:-3]: tabela(f[:-3])[0] for f in sorted(os.listdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tabelas'))) if f.endswith('.py')}
NUM = re.compile(r'(hit|wound|save|ward) rolls?|(Attacks|Rend|Damage|Save|Health) characteristic|Crit \(|critical|WARD \(|mortal damage|2 FIGHT abilities|STRIKE-')
n = lambda s: re.sub(r'\s+', ' ', s.replace('’', "'").replace('‑', '-')).strip().lower()


def linha(lado, ef, o):
    """Uma linha da tabela como vai para a app: sem as etiquetas nossas."""
    return {'l': lado, 'e': {k: [round(x, 12) for x in v] if isinstance(v, list) and k in ('mortal', 'critx') else v for k, v in ef.items()}, **{k: v for k, v in o.items() if k != 'n'}, **({'aprox': 1} if re.search(r'\b(conta|média)\b', o.get('n', ''), re.I) else {})}


def juntar(LF, U, PUB, TXT, avisos):
    """Liga cada linha ao código da habilidade. Devolve {fação: {h: {código: [efeitos]}, nc: [códigos com números que não contam]}}."""
    out = {}
    for f, linhas in T.items():
        g = next(x for x in LF if x['id'] == f); us = [u for u in U if u['f'] == f]
        unid = {}
        for u in us:
            for i in u['h']: unid.setdefault(i, set()).add(n(u['n']))
        soltas = set(g['h']) | {i for k in ('form', 'mag', 'ora') for x in g[k] for i in x[2]} | {i for x in g['terr'] for i in x[3]} | {i for t in g['tab'] for x in t['i'] for i in x[2]}
        for a in g['aor']: soltas |= set(a['h']) | {i for k in ('mag', 'ora') for x in a[k] for i in x[2]} | {i for t in a['tab'] for x in t['i'] for i in x[2]}
        h = {}
        for nome, dono, lado, ef, o in linhas:
            ids = [i for i in (set(unid) | soltas) if n(PUB[i][0]) == n(nome) and (dono is None or n(dono) in unid.get(i, ()))]
            if not ids: avisos.append('Efeito sem habilidade: %s / %s / %s' % (f, dono, nome)); continue
            for q in (o.get('para') or {}).get('nome', []) + (o.get('para') or {}).get('semnome', []) + (o.get('se') or {}).get('aliado', []):
                if not any(n(u['n']) == n(q) for u in us): avisos.append('Efeito com unidade desconhecida: %s / %s' % (nome, q))
            for i in ids: h.setdefault(i, []).append(linha(lado, ef, o))
        nc = sorted(i for i in (set(unid) | soltas) if i not in h and PUB[i][0] != 'Battle Damaged' and NUM.search(TXT[i]))
        out[f] = {'h': h, 'nc': nc}
    return out


def regimentos(out, ror, U, PUB, avisos):
    """Junta as habilidades dos Regiments of Renown à tabela da fação de cada unidade deles."""
    a = dict(AMB); exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regimentos.py'), encoding='utf8').read(), a); uid = {u['id']: u for u in U}
    for nome, dono, lado, ef, o in a['LINHAS']:
        r = next((x for x in ror if n(x['n']) == n(dono)), None); i = next((i for i in r['h'] if n(PUB[i][0]) == n(nome)), None) if r else None
        if not i: avisos.append('Regimento sem habilidade: %s / %s' % (dono, nome)); continue
        us = [uid[c[2]] for c in r['comp'] if c[2] in uid]; alvo = (o.get('para') or {}).get('nome')
        for q in alvo or []:
            if not any(n(u['n']) == n(q) for u in us): avisos.append('Regimento com unidade desconhecida: %s / %s' % (nome, q))
        for w in [o['w']] if isinstance(o.get('w'), str) else o.get('w') or []:
            if w not in ('sede',) and not any(n(x[0]) == n(w) for u in us for x in u['w']): avisos.append('Regimento com arma desconhecida: %s / %s' % (nome, w))
        for f in sorted({u['f'] for u in us if not alvo or any(n(u['n']) == n(q) for q in alvo)}):
            h = out.setdefault(f, {'h': {}, 'nc': []})['h'].setdefault(i, []); x = linha(lado, ef, o)
            if x not in h: h.append(x)
