"""Junta as fontes e escreve dois ficheiros:

docs/dados.json    público: nomes, pontos, características, restrições e em que fase se usa cada habilidade.
regras-muster.json privado: os textos das regras. Carrega-se à mão na app, em cada dispositivo. Não publicar.
"""
import hashlib, json, os, re, sys, collections
import armies as AR
import correcoes as C
import equipamento as Q
import efeitos as EF
import fontes as F
import habilidades as H
import universais as UV

ALIANCA = {'Order': 'CoS DoK ID KH KO LRL SE SN SY', 'Chaos': 'BoK DoT HS HoH MoN ST StD',
           'Death': 'FE NT OB SG', 'Destruction': 'GG IJ KB OM SoB'}
CARTAS = ['Blazing Onslaught', 'Siege of Ashes', 'Flanking Firestorm', 'Smokescreen', 'Burning for Vengeance',
          'Legend of the Parch', 'Scorched Earth']
FAISCAS = ['Tinderbox Charge', 'Magma-tunnel Map', 'Rage Runes']
COGFORTS = ['Cannonade Cogfort', 'Conqueror Cogfort']
# Quem pode receber cada melhoria especial. tem: todas estas keywords; um: pelo menos uma; nao: nenhuma; nomes: só estas unidades.
ESPECIAIS = {
    'Brazen Mutations': dict(um=['INFANTRY', 'CAVALRY'], nao=['HERO']),
    'Ironweld Innovations': dict(nomes=COGFORTS),
    'Decorations for Valour': dict(tem=['CHAMPION']),
    'Boons of Shadow': dict(nao=['HERO']),
    'Visions of Fate': dict(nao=['HERO', 'BEAST']),
    'Noble Pursuits': dict(um=['INFANTRY', 'CAVALRY'], nao=['HERO']),
    'Special Knick-Knacks': dict(nao=['HERO']),
    'All-Consuming Obsessions': dict(um=['INFANTRY', 'CAVALRY'], nao=['HERO']),
    'Accursed Devices': dict(tem=['WAR MACHINE']),
    'Ethersea Companions': dict(nao=['HERO']),
    'Monstrous Traits': dict(tem=['MONSTER']),
    'Marks of Vulcatrix': dict(tem=['GRIMMDRON', 'MONSTER']),
    'Great Endrinworks': dict(tem=['SKYVESSEL']),
    'Artycle References': dict(tem=['INFANTRY'], nao=['HERO']),
    'Flawless Manoeuvres': dict(nao=['HERO', 'MONSTER']),
    'Plaguefather’s Poxes': dict(nao=['HERO']),
    'Crimes of the Condemned': dict(um=['INFANTRY', 'CAVALRY'], nao=['HERO']),
    'Mortisan Refinements': dict(nao=['HERO']),
    'Scars of War': dict(nao=['HERO', 'BEAST']),
    'Origins of terrifying Folk Tales': dict(tem=['INFANTRY'], nao=['HERO']),
    'Moulder Mutations': dict(nao=['HERO', 'WAR MACHINE']),
    'Aspects of the Deepwoods': dict(nao=['HERO', 'MONSTER']),
    'Realm-Shaking Rampages': dict(tem=['BIG']),
    'Cracked Heels': dict(nomes=['Mancrusher Gargants', 'Mancrusher Gargant']),
    'Ensorcelled Banners': dict(tem=['STANDARD BEARER'], um=['INFANTRY', 'CAVALRY']),
    'Brands of the Dark Gods': dict(tem=['INFANTRY'], nao=['HERO']),
}
CSVF = {'Hero Phase': 'heroi', 'Movement Phase': 'movimento', 'Shooting Phase': 'tiro', 'Charge Phase': 'investida', 'Combat Phase': 'combate',
        'Defensive reaction': 'defesa', 'End of Turn': 'fim'}
VARIAS = {'Realm-Shaking Rampages'}
avisos = []
INTRO = {}
OFICIAL, ENS = UV.textos(), set()   # textos do PDF das manifestações universais; warscrolls delas
PUB, TXT = {}, {}                 # habilidades: índice público e textos privados
FIXAS = {'Battle Traits', 'Battle Formations', 'Heroic Traits', 'Artefacts of Power', 'Spell Lore', 'Prayer Lore', 'Manifestation Lore',
         'Other Enhancements'}


def hab(dono, h):
    """Regista uma habilidade e devolve o seu código, estável entre atualizações."""
    nome, quando, fase, valor, kw, texto = h
    for n, a, b in C.TEXTOS:
        if n == nome: texto = texto.replace(a, b) if b not in texto else texto
    if dono.startswith('EnS') or dono in ENS or UV.letras(nome) in ('tinderboxcharge', 'magmatunnelmap', 'ragerunes'):   # manifestações universais e Sparks of Aqshy: texto oficial do PDF da GW
        texto = OFICIAL.get(UV.letras(nome), texto)
    i = hashlib.md5('|'.join((dono, nome, quando)).encode()).hexdigest()[:7]
    if i in TXT and TXT[i] != texto: i = hashlib.md5('|'.join((dono, nome, quando, texto)).encode()).hexdigest()[:7]
    PUB[i] = [titulo(nome), quando, fase] + ([valor, kw] if kw else [valor] if valor else [])
    TXT[i] = texto
    return i


def lista(e): return [e['nome'], e['quando'], e['fase'], e['valor'], e['kw'], e['texto']]


def manifs(f, ids, M):
    """Manifestações que uma lore põe em jogo, pelo nome da magia ou pelo texto."""
    out = []
    for i in ids:
        t = norm(PUB[i][0] + ' ' + TXT[i])
        for k, m in M.items():
            if k.split('|')[0] in (f, 'EnS') and norm(re.sub(r'^The ', '', m['n'])) in t and k not in out: out.append(k)
    return out


def armies(f, U, facs):
    """Armies of Renown da fação: regras da página mais as restrições de armies.py."""
    cfg, out, h2, h3, sec = AR.ARMIES.get(f, {}), [], None, None, {}
    for e in H.eventos(F.ler('fac', f)):
        if 'titulo' in e:
            if e['n'] == 'h2': h2, h3 = e['titulo'], None
            elif not re.match(r'(FAQ|Errata)', e['titulo']): h3 = e['titulo']
        elif 'nome' in e and h3 and h2 in cfg and not e['fora']:
            s = sec.setdefault(h2, collections.OrderedDict()).setdefault(h3, collections.OrderedDict())
            if not any(norm(e['nome']) in map(norm, x) for x in sec[h2].values()): s[e['nome']] = e     # a errata repete habilidades
    for n, c in cfg.items():
        if n not in sec: sys.exit('Army of Renown sem página: %s %s' % (f, n))
        us = [u for u in U if u['f'] in (f, c.get('junta'))]
        def esc(cr):
            if isinstance(cr, list): return sorted({i for x in cr for i in esc(x)})
            if isinstance(cr, AR.K): r = [u for u in us if all(k in u['_k'] for k in map(norm, cr.tem)) and not any(k in u['_k'] for k in map(norm, cr.nao))]
            elif cr.startswith('papel:'): r = [u for u in us if u.get('papel') == cr[6:]]
            else:
                b = base(cr); r = [u for u in us if base(u['n']) == b] or [u for u in us if base(u['n']).startswith(b + ',')]
                if c.get('junta') and len({u['f'] for u in r}) > 1: r = [u for u in r if u['f'] == f]
            if not r: avisos.append('AoR, critério sem unidades: %s / %s / %s' % (f, n, getattr(cr, 'tem', cr)))
            return sorted(u['id'] for u in r)
        nome = lambda cr: cr if isinstance(cr, str) else ' '.join(cr.tem)
        ok = [i for i in esc(c['ok']) if i not in (esc(c['fora']) if 'fora' in c else [])]
        # unidades presas a outro Army of Renown não entram neste
        ok = [i for i in ok if not any(u['id'] == i and u.get('ar') and norm(u['ar']) not in norm(n) for u in us)]
        # os acompanhantes obrigatórios vão sempre com quem os leva
        ok = sorted(set(ok) | {i for u in us if u['id'] in ok for l in u.get('o', []) if l.get('req') for i in l['u']})
        a = {'id': norm(n).replace("'", '').replace(' ', '-'), 'n': n, 'u': ok, 'h': [], 'mag': [], 'ora': [], 'man': [], 'tab': []}
        if 'geral' in c: a['geral'] = [nome(c['geral']), esc(c['geral'])]
        if 'geral_se' in c: a['geralSe'] = [c['geral_se'], esc(c['geral_se'])]
        if 'req' in c: a['req'] = [[nome(x), esc(x)] for x in c['req']]
        if 'max' in c: a['max'] = [[nome(x), esc(x), m] for x, m in c['max']]
        if 'por' in c: a['por'] = [[nome(x), [i for i in esc(x) if i in ok], d, esc(de)] for x, de, d in c['por']]
        if 'wm' in c: a['wm'] = esc(c['wm'])
        if 'separados' in c: a['sep'] = esc(c['separados'])
        if 'par' in c: a['par'] = c['par']
        if 'junta' in c: a['junta'] = c['junta']
        if c.get('ror'): a['ror'] = 1
        if c.get('terr') == 0: a['semTerr'] = 1
        if 'sem_terr' in c: a['foraTerr'] = c['sem_terr']
        if 'op' in c: a['op'] = [ok if c['op'][0] == 'todas' else esc(c['op'][0]), esc(c['op'][1])]
        if 'lead' in c:
            a['lead'] = {'u': esc(c['lead']), 'o': ok if c['lead_op'] == 'todas' else [i for i in esc(c['lead_op']) if i in ok]}
            if c.get('lead_geral'): a['lead']['geral'] = 1; a['lead']['sem'] = esc(c['lead_sem'])
        for t, hs in sec[n].items():
            ids = [hab(f + n, lista(e)) for e in hs.values()]
            if t == 'Battle Traits': a['h'] += ids
            elif t.endswith('Lore'):
                a['mag' if 'Spell' in t else 'ora' if 'Prayer' in t else 'man'].append(['%s: %s' % (n, t.split(n)[-1].strip().lower()), 0, ids])
            else:
                tipo = {'Heroic Traits': 'traço', 'Artefacts of Power': 'artefacto'}.get(t, t); x = c.get('esp', {}).get(t)
                if tipo == t and not x: sys.exit('Tabela especial sem regra: %s / %s / %s' % (f, n, t))
                a['tab'].append({'t': tipo, 'n': n if tipo != t else t, 'q': x['q'] if x else dict(tem=['HERO']), 'i': [[titulo(e['nome']), 0, [i]] for e, i in zip(hs.values(), ids)],
                                 **({'max': x['max']} if x and 'max' in x else {})})
        for t in c.get('esp', {}):
            if t not in sec[n]: sys.exit('Tabela em falta: %s / %s' % (n, t))
        out.append(a)
    return out


def regras_da_facao(f):
    """Habilidades da página da fação, arrumadas por secção e por nome."""
    vistos = set(); g = collections.defaultdict(list); h2 = h3 = None; esp = FIXAS | set(ESPECIAIS)
    for e in H.eventos(F.ler('fac', f)):
        if 'titulo' in e:
            if e['n'] == 'h2': h2, h3 = e, None
            elif not re.match(r'(FAQ|Errata)', e['titulo']): h3 = e
            continue
        if not h2 or h2['titulo'] not in esp: continue
        if 'solto' in e:
            if h2['titulo'] == 'Battle Traits' and not (h3 and 'Ghyran' in h3['img']): g['intro'].append(e['solto'])
            continue
        ref = h3 or h2
        if 'Ghyran' in ref['img'] or (e['fora'] and 'Aqshy' not in ref['img']): continue
        sec = h2['titulo']
        if sec == 'Battle Traits':
            if e['nome'] not in vistos: vistos.add(e['nome']); g['bt'].append(hab(f, lista(e)))     # a errata repete habilidades
        elif sec in ('Battle Formations', 'Spell Lore', 'Prayer Lore', 'Manifestation Lore'):
            g[sec, norm(ref['titulo'])].append(hab(f + ref['titulo'], lista(e)))
        else:
            g['mel', sec, 'Aqshy' in ref['img'] or ref['titulo'] == 'Sparks of Aqshy', norm(e['nome'])].append(hab(f + sec, lista(e)))
    return g


def norm(s):
    s = s.replace('‑', '-').replace('‐', '-').replace('’', "'").replace('`', "'")
    return re.sub(r'\s+', ' ', s).strip().lower()


def base(n):
    """Nome sem a versão sazonal nem o tamanho reduzido."""
    return norm(re.sub(r'\s*\(\d+ models?\)$', '', re.sub(r'^(Scourge of Aqshy|Allies of the Free Cities) ', '', n)))


def titulo(n):
    n = n.strip()
    if n != n.upper(): return n
    peq = {'of', 'the', 'and', 'a', 'an', 'to', 'in', 'for', 'from', 'on', 'among', 'with', 'at', 'is', 'not', 'by'}
    ps = n.lower().split()
    def cap(p):
        i = next((k for k, c in enumerate(p) if c.isalpha()), None)
        p = p if i is None else p[:i] + p[i].upper() + p[i + 1:]
        return re.sub(r'-(\w)', lambda m: '-' + m[1].upper(), p)
    return ' '.join(p if k and p in peq else cap(p) for k, p in enumerate(ps))


def main():
    ws = F.tabela('Warscrolls')
    quando = json.load(open(os.path.join(F.HTML, 'data.json')))['data']
    necessarias = list(F.ids_necessarios(ws)); perfis, pags = {}, {}
    for w in necessarias:
        t = F.ler('ws', w['id'])
        if not t: continue
        pags[w['id']] = t; pr = F.perfil(t)
        if pr: perfis[w['id']] = pr
    T = {f: F.tabelas_de_custos(F.ler('fac', f)) for f in [x['id'] for x in F.tabela('Factions')] if f not in ('BoC', 'BS')}
    kw = collections.defaultdict(list)
    for k in F.tabela('Warscrolls_keywords'): kw[k['warscroll_id']].append(k)
    armas = collections.defaultdict(list)
    for a in F.tabela('Warscrolls_weapons'): armas[a['warscroll_id']].append(a)
    habcsv = collections.defaultdict(list)
    for a in F.tabela('Warscrolls_abilities'): habcsv[a['warscroll_id']].append(a)
    org = collections.defaultdict(list)
    for i, l in C.COMPOSICAO.items(): org[i] = l
    for o in F.tabela('Warscrolls_organisation'): org[o['warscroll_id']].append([o['unit'], o['size']])
    facs = {f['id']: f for f in F.tabela('Factions') if f['id'] not in F.FORA}

    U = []
    for w in ws:
        if w['role'] in ('Regiment of Renown', 'Faction Terrain', 'Endless Spell', 'Manifestation', ''): continue
        if not F.legal(w): continue
        p = perfis.get(w['id']) or {}
        pg = H.pagina(pags[w['id']]) if w['id'] in pags else None
        if pg and 'part of the Warhammer Legends' in re.sub(r'<[^>]+>', '', pags[w['id']].split('wsKeywordLine2')[0]): continue
        notas = (p.get('notas') or w['notes']).strip()
        so = re.search(r'only be taken in (?:a regiment that contains an? )?(.+?)(?:[’\']s regiment| unit and no other)', notas)
        pts = C.PONTOS.get((w['faction_id'], w['name'])) or (p['pts'] if p.get('pts') is not None else int(w['Cost'] or 0))
        aor = re.search(r'only be taken in an? (.+?) Army of Renown', notas + ' ' + w['notes'])
        aor = C.SO_AOR.get((w['faction_id'], w['name'])) or (aor and aor[1])
        if aor: so = None
        if not pts and not so: continue
        if re.search(r'Legends on 1 June 202[56]|2025-26 battlepack', notas): continue
        ks = []
        for k in kw[w['id']]:
            n = k['keyword'].upper() + (' (%s)' % k['parameter'] if k['parameter'] else '')
            if n not in ks: ks.append(n)
        if pg and pg['k']: ks = [k.upper() for k in pg['k']]
        nus = {re.sub(r' \(.*', '', k) for k in ks}
        u = {'id': w['id'], 'f': w['faction_id'], 'n': w['name'], 'c': pts, 't': p.get('tam') or int(w['UnitSize'] or 1),
             'k': ks, 'r': w['role'].replace(' Hero', ''),
             's': [a or b for a, b in zip(pg['s'], [w['Move'], '', '', '', ''])] if pg else [w['Move'], w['Save'], w['Control'], w['Health'], w['Ward']],
             'l': w['link'].rsplit('/', 1)[-1]}
        if p.get('base'): u['b'] = p['base']
        if aor: u['ar'] = aor
        if not p and pts: u['antigo'] = 1; avisos.append('Sem página, pontos do CSV: %s %s' % (w['faction_id'], w['name']))
        ref = p.get('ref') or ('No' if w['no_reinforced'] == 'true' or (u['t'] == 1) else 'Yes')
        if ref.lower().startswith('y') and 'UNIQUE' not in nus: u['ref'] = 1
        if w['name'].startswith('Scourge of Aqshy '): u['aq'] = 1
        if base(w['name']) != norm(w['name']): u['bn'] = base(w['name'])
        if '1 June 2027' in notas: u['leg'] = 1
        m = re.search(r'eligible regiment as (?:an? )?(.+?)(?: / |\.|This unit|Previously|$)', notas)
        if m and 'HERO' in nus: u['papel'] = norm(m[1])
        if so:
            u['so'] = base(so[1].replace('Corp Adjutant', 'Corps Adjutants'))
            if 'does not count towards' in notas: u['livre'] = 1
        m = re.search(r'1 unit of this type for each (.+?) in your army', notas)
        if m: u['porCada'] = base(m[1])
        m = re.search(r'cannot include this unit and (.+?) in the same army', notas)
        if m: u['sem'] = base(m[1])
        m = re.search(r'more than 1 (Skryre War Machine|Skryre Weapon Team) in a regiment', notas)
        if m: u['skryre'] = m[1]
        u['w'] = pg['w'] if pg else [[a['name'], a['Rng'], a['Atk'], a['Hit'], a['Wnd'], a['Rnd'], a['Dmg'], a['abilities']] for a in armas[w['id']]]
        u['w'] = C.ARMAS.get(u['n'], []) + u['w']
        if pg: u['h'] = [hab(w['id'], h) for h in pg['hab']]
        else: u['h'] = [hab(w['id'], [a['name'], a['condition'], CSVF.get(a['ability_phase'], 'geral'), '', a['keywords'],
                                      re.sub(r'\s*<[^<]*$', '…', a['description']).replace(' / ', '\n')]) for a in habcsv[w['id']]]
        if not u['s'][4]: u['s'][4] = next((m[1] for m in (re.match(r'WARD \((\d\+)\)', k) for k in u['k']) if m), '')  # ward só nas keywords
        u['_o'] = p.get('opt') if p.get('opt') is not None else re.sub(r'%\d{9}([^%]*)%', r'\1', w['regiment_options'])
        u['_k'] = {norm(x) for x in nus}
        U.append(u)

    porf = collections.defaultdict(list)
    for u in U: porf[u['f']].append(u)

    def resolver(f, nome):
        """Que unidades cabem num lugar do regimento com esta descrição."""
        t = norm(nome).rstrip('.'); L = porf[f]
        sing = t[:-1] if t.endswith('s') else t
        r = [u for u in L if u.get('papel') in (t, sing) or (u.get('papel') or '').rstrip('s') == t]
        if r: return r
        # papel com keyword à frente, por exemplo "SKRYRE Skaven Overclaw"
        for papel in {u['papel'] for u in L if 'papel' in u}:
            if t.endswith(' ' + papel):
                pre = t[:-len(papel)].strip()
                r = [u for u in L if u.get('papel') == papel and pre in u['_k']]
                if r: return r
        r = [u for u in L if (u.get('bn') or norm(u['n'])) in (t, sing, base(nome))]
        if not r: r = [u for u in L if (u.get('bn') or norm(u['n'])).split(',')[0].replace('the ', '') == t.replace('the ', '')]
        if not r: r = [u for u in L if len(t) > 4 and (norm(u['n']).startswith(t + ',') or norm(u['n']).startswith(t + ' ')) and 'UNIQUE' in u['k']]
        todas = {k for u in L for k in u['_k']} | {norm(facs[f]['name'])}
        pal = t.split(); nao = [p[4:] for p in pal if p.startswith('non-')]; pal = [p for p in pal if not p.startswith('non-')]
        def partir(s):
            if not s: return []
            for j in range(len(s), 0, -1):
                c = ' '.join(s[:j])
                for x in (c, c.rstrip('s')):
                    if x in todas:
                        resto = partir(s[j:])
                        if resto is not None: return [x] + resto
            return None
        ks = partir(pal)
        if ks is not None and all(x in todas for x in nao):
            fk = norm(facs[f]['name'])
            r = r + [u for u in L if 'hero' not in u['_k'] and u not in r and 'so' not in u
                     and all(k in u['_k'] or k == fk for k in ks) and not any(x in u['_k'] for x in nao)]
        return r

    def alternativas(f, nome):
        out = []
        for a in re.split(r'\s+or\s+', nome):
            out += [a] if resolver(f, a) else re.split(r',\s+', a)
        return out

    for u in U:
        o = u.pop('_o') or ''
        if 'HERO' not in u['k'] or norm(o) in ('', 'none', '-'): continue
        lug = []
        for parte in re.split(r',\s*(?=(?:0-\d|Any|\d )\s)|,\s*(?=[^,]*\(required\))', o):
            parte = parte.strip().rstrip('.')
            if not parte: continue
            m = re.match(r'(0-(\d)|Any|(\d)\s)\s*(.*)', parte)
            mx = int(m[2] or m[3]) if m and (m[2] or m[3]) else None
            nome = m[4] if m else parte
            req = '(required)' in nome
            if not m: mx = 1
            nome = nome.replace('(required)', '').strip()
            ids = []
            for alt in alternativas(u['f'], nome):
                r = resolver(u['f'], alt)
                if not r: avisos.append('Opção sem unidades: %s / %s: "%s"' % (u['f'], u['n'], alt))
                ids += [x['id'] for x in r if x['id'] != u['id'] or 'UNIQUE' not in u['k']]
            x = {'n': nome, 'u': sorted(set(ids))}
            if mx: x['m'] = mx
            if req: x['req'] = 1
            lug.append(x)
        u['o'] = lug
    acess = {i for u in U for l in u.get('o', []) for i in l['u']}
    for u in U:
        if 'HERO' in u['k'] and 'papel' in u and u['id'] not in acess:
            avisos.append('Papel sem regimento: %s %s (%s)' % (u['f'], u['n'], u['papel']))
        if 'so' in u:
            dono = [x for x in porf[u['f']] if base(x['n']) == u['so'] or base(x['n']).split(',')[0] == u['so'].split(',')[0]]
            if not dono: avisos.append('Dono não encontrado: %s %s -> %s' % (u['f'], u['n'], u['so']))
            u['so'] = [x['id'] for x in dono]

    # fações
    LF = []
    for al, l in ALIANCA.items():
        for f in l.split():
            g = {'id': f, 'n': facs[f]['name'], 'a': al, 'slug': facs[f]['link'].rstrip('/').rsplit('/', 1)[-1],
                 'form': [], 'mag': [], 'ora': [], 'man': [], 'tab': [], 'terr': []}
            rg = regras_da_facao(f)
            def com(sec, l):
                for x in l:
                    h = rg.get((sec, norm(x[0])))
                    if h: x.append(h)
                    else: avisos.append('Sem regras: %s %s / %s' % (f, sec, x[0]))
                return l
            g['h'] = rg['bt']
            intro = '\n'.join(l for l in '\n'.join(rg['intro']).split('\n') if l.strip() and not re.search(r'can use the following abilit|^Wahapedia note|^Show$|^Errata$|^FAQ', l.strip('* ')))
            # as erratas já estão aplicadas nos textos das habilidades; guarda só regras e notas a sério
            blocos = [b for b in rg['intro'] if not re.search(r'(^|\n)(Add the following|Change|Remove|Replace|In the effect|Delete)', b)]
            intro = re.sub(r'(Great Plan)(During)', r'**\1**\n\2', '\n'.join(blocos)) if f == 'SN' or blocos else ''
            if len(intro) > 120: INTRO[f] = intro
            if f == 'SN':
                g['fases'] = re.findall(r'\*\*([^*:]+):?\*\*:? ', intro[intro.index('you must pick 3'):])[:5]
                if len(g['fases']) != 5: avisos.append('Great Plan: esperava 5 fases, tenho %s' % g['fases'])
            if not g['h']: avisos.append('Sem battle traits: ' + f)
            for t in T[f]:
                it = [[titulo(a), b] for a, b in t['itens']]
                c = t['tipo']
                if c == 'Battle Formations': g['form'] += com(c, it)
                elif c == 'Spell Lore': g['mag'] += com(c, it)
                elif c == 'Prayer Lore': g['ora'] += com(c, it)
                elif c == 'Manifestation Lore': g['man'] += com(c, it)
                elif c in ('Heroic Traits', 'Artefacts of Power'):
                    q = dict(tem=['HERO'])
                    if f == 'CoS': q['exceto'] = COGFORTS
                    g['tab'].append({'t': 'traço' if c[0] == 'H' else 'artefacto', 'n': t['tabela'], 'i': it, 'q': q, **({'aq': 1} if t['aqshy'] else {})})
                else:
                    nome = t['tabela'] if c == 'Other Enhancements' else c
                    if nome not in ESPECIAIS: sys.exit('Tabela especial desconhecida: %s / %s' % (f, nome))
                    g['tab'].append({'t': nome, 'n': t['tabela'], 'i': it, 'q': ESPECIAIS[nome],
                                     **({'aq': 1} if t['aqshy'] else {}), **({'varias': 1} if nome in VARIAS else {})})
            g['tab'].append({'t': 'artefacto', 'n': 'Sparks of Aqshy', 'aq': 1, 'i': [[x, 0] for x in FAISCAS], 'q': dict(tem=['HERO'])})
            for t in g['tab']:
                sec = {'traço': 'Heroic Traits', 'artefacto': 'Artefacts of Power', 'Marks of Vulcatrix': 'Other Enhancements'}.get(t['t'], t['t'])
                for x in t['i']:
                    h = rg.get(('mel', sec, bool(t.get('aq')), norm(x[0])))
                    if h: x.append(h[:1])
                    else: avisos.append('Sem regras: %s %s / %s' % (f, t['n'], x[0]))
            for w in ws:
                if w['role'] == 'Faction Terrain' and w['faction_id'] == f and w['source_id'] not in F.LEGENDS:
                    p = perfis.get(w['id']) or {}
                    c = p.get('pts'); g['terr'].append([w['name'], c if c is not None else int(w['Cost'] or 0), 1 if '2027' in w['notes'] else 0,
                                      [hab(w['id'], h) for h in H.pagina(pags[w['id']])['hab']] if w['id'] in pags else []])
            g['aor'] = armies(f, U, facs)
            LF.append(g)

    # Regiments of Renown
    pode = collections.defaultdict(set)
    for r in F.tabela('Warscrolls_RoRfactions'): pode[r['warscroll_id']].add(r['faction_id'])
    R, LR = {}, F.links_ror(ws)
    for w in ws:
        if w['role'] != 'Regiment of Renown' or not int(w['Cost'] or 0) or w['source_id'] in F.LEGENDS: continue
        if re.search(r'Legends on 1 June 202[56]|2025-26|Legends Warscroll', w['notes']): continue
        p = perfis.get(w['id']) or {}
        x = {'id': w['id'], 'n': w['name'], 'c': C.PONTOS_ROR.get(w['name']) or p.get('pts') or int(w['Cost']), 'f': sorted(pode[w['id']] & set(facs)),
             'comp': org[w['id']], 'lk': LR.get(w['name'], w['link']).split('/factions/')[-1]}
        if '2027' in w['notes']: x['leg'] = 1
        t = pags.get(w['id'])
        if t:
            inc = re.search(r'INCLUSION(.*?)ORGANISATION', re.sub(r'<[^>]+>', ' ', t), re.S)
            if inc: x['f'] = sorted({i for i in facs if norm(facs[i]['name']) in norm(H._txt(inc[1]))} or set(x['f']))
            evs, ja = [], set()   # a mesma habilidade vem repetida nalgumas páginas
            for e in H.eventos(t):
                k = norm(e.get('nome', '')).replace("'", '')
                if 'nome' in e and k and k not in ja and e['nome'] != 'Battle Damaged': ja.add(k); evs.append(e)
            x['h'] = [hab(w['id'], lista(e)) for e in evs]
        if not p.get('pts') or w['name'] in C.POR_CONFIRMAR: x['antigo'] = 1
        if not x['f'] or not x['comp']: avisos.append('RoR incompleto: %s %s %s' % (w['name'], x['f'], x['comp']))
        a = R.get(w['name'])
        if a: a['f'] = sorted(set(a['f']) | set(x['f']))
        else: R[w['name']] = x

    # unidades dos Regiments of Renown: [nome, quantas, id, miniaturas]
    dono_ror = {w['name']: w['faction_id'] for w in ws if w['role'] == 'Regiment of Renown' and int(w['Cost'] or 0)}
    for r in R.values():
        out = []
        for nome, q in r['comp']:
            if re.search(r'Designer|keyword', nome): continue
            m = re.match(r'(.+?)\.?\s*(?:units?\s*)?with (\d+) models', nome)
            n = re.sub(r'\s*\(the [^)]*\)', '', m[1] if m else nome).rstrip('. ')
            n2 = norm(re.sub(r'^Outlaw ', '', n))
            c = sorted((u for u in U if norm(u['n']) == n2), key=lambda u: u['f'] != dono_ror.get(r['n']))
            q, mi = int(q or 1), int(m[2]) if m else (c[0]['t'] if c else 1)
            if mi > 1 and q == mi: q = 1   # "10 Mortek Guard" são miniaturas, não unidades
            out.append([n, q, c[0]['id'] if c else '', mi])
            if not c: avisos.append('RoR sem unidade: %s / %s' % (r['n'], n))
        r['comp'] = out

    # manifestações: cada magia "Summon X" aponta para o warscroll X
    M = {}
    for w in necessarias:
        if F.manifestacao(w) and w['id'] in pags:
            if w['faction_id'] == 'EnS': ENS.add(w['id'])
            pg = H.pagina(pags[w['id']])
            M[w['faction_id'] + '|' + norm(w['name'])] = {'n': w['name'], 's': pg['s'], 'w': pg['w'], 'k': [k.upper() for k in pg['k']],
                                                          'h': [hab(w['id'], h) for h in pg['hab']], 'lk': w['link'].split('/aos4/')[-1]}

    for g in LF:
        for x in [x for l in [g['man']] + [a['man'] for a in g['aor']] for x in l]:
            m = manifs(g['id'], x[2], M)
            if not m: avisos.append('Lore sem manifestações: %s / %s' % (g['id'], x[0]))
            x.append(m)

    # regras comuns: comandos, ações universais, magia e época
    def comuns(pagina, sec=None):
        out, h3 = [], ''
        for e in H.eventos(F.ler('base', pagina)):
            if 'titulo' in e: h3 = e['titulo']
            elif 'nome' in e: out.append((h3, e))
        return out
    core, vistos = {'comandos': [], 'base': [], 'epoca': []}, set()
    for h3, e in comuns('the-core-rules'):
        if h3 == 'Abilities Example' or e['nome'] in vistos: continue
        vistos.add(e['nome'])
        core['comandos' if 'Commands' in h3 else 'base'].append(hab('core', lista(e)))
    ev = H.eventos(F.ler('base', 'ghb'))
    planos, tit = {}, ''
    NP = ['Into the Fire', 'Bloodstained Coasts', 'Avalanche of Ash', 'Caverns of Slaughter', "What's Yours Is Ours", 'Hidden Under Ash-Clouds',
          'Warped Ruins', 'Curse of the Gnaw', 'Seize the Embers', 'Treacherous Ground', 'Escape from the Coast', 'Power of the Realms']
    for e in ev:
        if 'titulo' in e:
            if not re.match(r'(FAQ|Errata)', e['titulo']): tit = e['titulo']
        elif 'solto' in e: continue
        elif tit == 'Season Rules 2026-27': core['epoca'].append(hab('epoca', lista(e)))
        elif norm(tit) in map(norm, NP): planos.setdefault(norm(tit), []).append(hab('plano' + tit, lista(e)))
    # texto corrido das cartas e da pontuação dos battleplans (só no ficheiro privado)
    cru = re.sub(r'(?is)<(script|style).*?</\1>', '', F.ler('base', 'ghb'))
    def seccao(nome):
        m = re.search(r'<h3[^>]*>(?:(?!</h3>).)*?%s\s*</h3>(.*?)(?=<h3|$)' % re.escape(nome).replace("'", "['’]"), cru, re.S | re.I)
        if not m: avisos.append('Sem texto: ' + nome); return ''
        t = re.sub(r'(?i)<li[^>]*>', '\n• ', m[1]); t = re.sub(r'(?i)<(br|/p|/div|/tr|/li|/td|/ul)[^>]*>', '\n', t)
        return re.sub(r'\s*\n\s*', '\n', __import__('html').unescape(re.sub(r'<[^>]+>', '', t)).replace('\xa0', ' ')).strip()
    cartas, antes = {}, {}
    for c in CARTAS:
        t = seccao(c); p = []
        # texto antes do primeiro passo, sem a frase de ambiente: escolhas de início de jogo ou uma habilidade da carta
        pre = t[:t.find('AFFRAY:')].strip().split('\n')[1:]; pre = re.sub(r'\n(?=[a-z])', ' ', '\n'.join(pre)).replace('SET ABLAZEDeclare:', '**Set Ablaze**\n**Declare:**').replace('\nEffect:', '\n**Effect:**')
        if pre: antes[c] = ['deploy' if 'Deployment Phase' in pre else 'fim', pre]
        for m in re.finditer(r'(AFFRAY|STRIKE|DOMINATION): ([^\n]+)\n(.*?)(?=\n\d+\nVICTORY|\n(?:AFFRAY|STRIKE|DOMINATION):|$)', t, re.S):
            linhas = m[3].split('\n'); k = next((i for i, l in enumerate(linhas) if 'complete this battle tactic' in l.lower()), 0)
            p.append([m[1].capitalize(), titulo(m[2]), '\n'.join(linhas[k:])])
        if len(p) != 3: avisos.append('Carta incompleta: %s (%d)' % (c, len(p)))
        cartas[c] = p
    pontos = {}
    for n in NP:
        t = seccao(n); m = re.search(r'(Each player scores.*?)(?=\nObscuring|\nFAQ|$)', t, re.S); tw = re.search(r'TWIST:[^\n]*', t)
        if not m: avisos.append('Battleplan sem pontuação: ' + n)
        pontos[n] = ((tw[0] + '\n') if tw else '') + (m[1] if m else '')

    csv_data = F.tabela('Last_update')[0]['last_update'][:10]
    out = {'versao': {'pontos': quando, 'estrutura': csv_data},
           'cartas': [[c, [[a, b] for a, b, _ in cartas[c]], antes.get(c, [''])[0]] for c in CARTAS], 'planos': [[n, planos.get(norm(n), [])] for n in NP],
           'universais': [], 'core': core, 'mani': M,
           'fac': LF, 'ror': sorted((r for r in R.values() if r['f']), key=lambda x: x['n']), 'u': sorted(U, key=lambda u: (u['f'], u['n']))}
    ru = regras_da_facao('EnS')
    out['universais'] = [[titulo(a), b, ru.get(('Manifestation Lore', norm(a)), [])] for t in T['EnS'] if t['tipo'] == 'Manifestation Lore' for a, b in t['itens']]
    for x in out['universais']: x.append(manifs('EnS', x[2], M))
    for u in U: u.pop('_k', None)
    for u in U:
        Q.equipar(u, avisos)
        for i in u['h']:
            if PUB[i][0] == 'Battle Damaged': Q.ferida(u, TXT[i], avisos)
            if 'Deployment' in PUB[i][1] and re.search(r'(?i)set up (?:this unit|th(?:ose|e target) units?|the targets?) in reserve', TXT[i]): u['res'] = 1
    out['ef'] = EF.juntar(LF, U, PUB, TXT, avisos); EF.regimentos(out['ef'], out['ror'], U, PUB, avisos)
    usadas = set(re.findall(r'"([0-9a-f]{7})"', json.dumps(out)))
    out['hab'] = {k: v for k, v in PUB.items() if k in usadas}
    for nome, obj in (('docs/dados.json', out),
                      ('regras-muster.json', {'muster-regras': 1, 'data': quando, 't': {k: v for k, v in TXT.items() if k in usadas},
                                              'cartas': {c: [x[2] for x in cartas[c]] for c in CARTAS}, 'antes': {c: x[1] for c, x in antes.items()}, 'planos': pontos, 'intro': INTRO})):
        s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
        open(os.path.join(F.RAIZ, nome), 'w', encoding='utf8').write(s); print(nome, len(s.encode()) // 1024, 'KB')
    print(len(U), 'unidades;', len(out['ror']), 'Regiments of Renown;', len(LF), 'fações;', len(M), 'manifestações;', len(out['hab']), 'habilidades')
    for a in collections.Counter(avisos): print(' -', a)


main()
