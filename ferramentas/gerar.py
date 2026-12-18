"""Junta as fontes e escreve docs/dados.json, o único ficheiro de dados que a app usa.

Só entram nomes, pontos, características e restrições. Os textos das regras ficam de fora.
"""
import json, os, re, sys, collections
import fontes as F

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
VARIAS = {'Realm-Shaking Rampages'}
avisos = []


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
    P = json.load(open(os.path.join(F.FONTES, 'perfis.json'), encoding='utf8'))
    T = json.load(open(os.path.join(F.FONTES, 'tabelas.json'), encoding='utf8'))
    perfis = P['perfis']
    kw = collections.defaultdict(list)
    for k in F.tabela('Warscrolls_keywords'): kw[k['warscroll_id']].append(k)
    armas = collections.defaultdict(list)
    for a in F.tabela('Warscrolls_weapons'): armas[a['warscroll_id']].append(a)
    org = collections.defaultdict(list)
    for o in F.tabela('Warscrolls_organisation'): org[o['warscroll_id']].append([o['unit'], o['size']])
    facs = {f['id']: f for f in F.tabela('Factions') if f['id'] not in F.FORA}

    U = []
    for w in ws:
        if w['role'] in ('Regiment of Renown', 'Faction Terrain', 'Endless Spell', 'Manifestation', ''): continue
        if not F.legal(w) or 'Army of Renown' in w['notes']: continue
        p = perfis.get(w['id']) or {}
        notas = (p.get('notas') or w['notes']).strip()
        so = re.search(r'only be taken in (?:a regiment that contains an? )?(.+?)(?:[’\']s regiment| unit and no other)', notas)
        pts = p['pts'] if p.get('pts') is not None else int(w['Cost'] or 0)
        if not pts and not so: continue
        if re.search(r'Legends on 1 June 202[56]|2025-26 battlepack|Army of Renown', notas): continue
        ks = []
        for k in kw[w['id']]:
            n = k['keyword'].upper() + (' (%s)' % k['parameter'] if k['parameter'] else '')
            if n not in ks: ks.append(n)
        nus = {re.sub(r' \(.*', '', k) for k in ks}
        u = {'id': w['id'], 'f': w['faction_id'], 'n': w['name'], 'c': pts, 't': p.get('tam') or int(w['UnitSize'] or 1),
             'k': ks, 'r': w['role'].replace(' Hero', ''),
             's': [w['Move'], w['Save'], w['Control'], w['Health'], w['Ward']],
             'l': w['link'].rsplit('/', 1)[-1]}
        if p.get('base'): u['b'] = p['base']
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
        u['w'] = [[a['name'], a['Rng'], a['Atk'], a['Hit'], a['Wnd'], a['Rnd'], a['Dmg'], a['abilities']] for a in armas[w['id']]]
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
            if norm(nome) == 'allies of the free cities': continue   # só num Army of Renown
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
    for u in U: u.pop('_k', None)

    # fações
    LF = []
    for al, l in ALIANCA.items():
        for f in l.split():
            g = {'id': f, 'n': facs[f]['name'], 'a': al, 'slug': facs[f]['link'].rstrip('/').rsplit('/', 1)[-1],
                 'form': [], 'mag': [], 'ora': [], 'man': [], 'tab': [], 'terr': []}
            for t in T[f]:
                it = [[titulo(a), b] for a, b in t['itens']]
                c = t['tipo']
                if c == 'Battle Formations': g['form'] += it
                elif c == 'Spell Lore': g['mag'] += it
                elif c == 'Prayer Lore': g['ora'] += it
                elif c == 'Manifestation Lore': g['man'] += it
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
            for w in ws:
                if w['role'] == 'Faction Terrain' and w['faction_id'] == f and w['source_id'] not in F.LEGENDS:
                    p = perfis.get(w['id']) or {}
                    c = p.get('pts'); g['terr'].append([w['name'], c if c is not None else int(w['Cost'] or 0), 1 if '2027' in w['notes'] else 0])
            LF.append(g)

    # Regiments of Renown
    pode = collections.defaultdict(set)
    for r in F.tabela('Warscrolls_RoRfactions'): pode[r['warscroll_id']].add(r['faction_id'])
    R, LR = {}, F.links_ror(ws)
    for w in ws:
        if w['role'] != 'Regiment of Renown' or not int(w['Cost'] or 0) or w['source_id'] in F.LEGENDS: continue
        if re.search(r'Legends on 1 June 202[56]|2025-26|Legends Warscroll', w['notes']): continue
        p = perfis.get(w['id']) or {}
        x = {'id': w['id'], 'n': w['name'], 'c': p.get('pts') or int(w['Cost']), 'f': sorted(pode[w['id']] & set(facs)),
             'comp': org[w['id']], 'lk': LR.get(w['name'], w['link']).split('/factions/')[-1]}
        if '2027' in w['notes']: x['leg'] = 1
        if not p.get('pts'): x['antigo'] = 1
        if not x['f'] or not x['comp']: avisos.append('RoR incompleto: %s %s %s' % (w['name'], x['f'], x['comp']))
        a = R.get(w['name'])
        if a: a['f'] = sorted(set(a['f']) | set(x['f']))
        else: R[w['name']] = x

    csv_data = F.tabela('Last_update')[0]['last_update'][:10]
    out = {'versao': {'pontos': P['data'], 'estrutura': csv_data}, 'cartas': CARTAS,
           'universais': [[titulo(a), b] for t in T['EnS'] if t['tipo'] == 'Manifestation Lore' for a, b in t['itens']],
           'fac': LF, 'ror': sorted(R.values(), key=lambda x: x['n']), 'u': sorted(U, key=lambda u: (u['f'], u['n']))}
    s = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(F.RAIZ, 'docs', 'dados.json'), 'w', encoding='utf8').write(s)
    print(len(U), 'unidades;', len(R), 'Regiments of Renown;', len(LF), 'fações;', len(s.encode()) // 1024, 'KB')
    vistos = collections.Counter(avisos)
    print(len(vistos), 'avisos'); [print(' -', a) for a in list(vistos) if not a.startswith('Sem página')]
    print(sum(a.startswith('Sem página') for a in vistos), 'unidades ainda sem página')


main()
