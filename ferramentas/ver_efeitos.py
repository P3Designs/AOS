"""Verifica a tabela de efeitos de uma fação: python3 ferramentas/ver_efeitos.py CoS  (sem argumentos: todas)."""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import efeitos as EF
D = json.load(open('docs/dados.json')); TX = json.load(open('regras-muster.json'))['t']; nm = EF.n
LA = set('acerto ferir rend dano ataques ataquesd x2 x2dano meio fixo danofixo crit hab crit5 critx golpes semneg semward desward desalva cortabonus semcomp mortal md mdmini mdalvo mdfer'.split())
LD = set('acerto ferir ataques menosdano menosrend ward wardmais maisward salvar save save5 semrend ignora sembonus semcrit socrit vida ignorauns rend semhab minhit minfer'.split())
OP = set('q v n g f t w se para au'.split()); SE = set('carga semcarga alvocarga alvosemcarga atacnao alvo alvonao atac tam1 baixas mini alvomini fer aliado'.split()); PA = set('e um nao nome semnome'.split())
todas = {k for u in D['u'] for k in (re.sub(r' \(.*', '', x) for x in u['k'])}
def ver(f):
    L, NC = EF.tabela(f); F = next(x for x in D['fac'] if x['id'] == f); us = [u for u in D['u'] if u['f'] == f]; E = []; av = []
    nomes = {nm(u['n']) for u in us}; armas = {nm(w[0]) for u in us for w in u['w']}
    de = {}
    for u in us:
        for i in u['h']: de.setdefault(i, set()).add(nm(u['n']))
    regra = set(F['h']) | {i for k in ('form', 'mag', 'ora') for x in F[k] for i in x[2]} | {i for t in F['tab'] for x in t['i'] for i in x[2]}
    terr = {i for x in F['terr'] for i in x[3]}; regra |= terr
    melh = {i for t in F['tab'] for x in t['i'] for i in x[2]}
    for a in F['aor']:
        regra |= set(a['h']) | {i for k in ('mag', 'ora') for x in a[k] for i in x[2]}; m = {i for t in a['tab'] for x in t['i'] for i in x[2]}; melh |= m; regra |= m
    ids = set(de) | regra; usadas = set()
    for li in L:
        try: h, dono, lado, e, o = li
        except ValueError: E.append('linha mal formada: %r' % (li,)); continue
        q = '%s / %s' % (dono, h); c = [i for i in ids if nm(D['hab'][i][0]) == nm(h) and (dono is None or nm(dono) in de.get(i, ()))]
        if not c: E.append(q + ': habilidade não encontrada'); continue
        if dono is None and any(i in de and i not in regra for i in c): E.append(q + ': está no warscroll de %s, põe o dono' % [sorted(de[i]) for i in c if i in de])
        usadas |= set(c)
        mau = set(e) - (LA if lado == 'a' else LD if lado == 'd' else set())
        if mau or not e: E.append(q + ': efeito %s não existe no lado %s' % (sorted(mau), lado))
        for k in ('mortal', 'critx'):
            if k in e and not (isinstance(e[k], list) and abs(sum(e[k]) - 1) < 1e-6): E.append(q + ': %s tem de ser uma distribuição (dist, com, D3)' % k)
        for k in ('md', 'mdmini', 'mdalvo'):
            if k in e and not (isinstance(e[k], list) and len(e[k]) == 2 and 2 <= e[k][1] <= 6): E.append(q + ': %s tem de ser [n, 2 a 6]' % k)
        if lado == 'd' and any(e.get(k, 0) > 0 for k in ('acerto', 'ferir', 'ataques')): E.append(q + ': no lado d estes valores são negativos')
        if e.get('crit') and e['crit'] not in ('Crit (Mortal)', 'Crit (2 Hits)', 'Crit (Auto-wound)'): E.append(q + ': crit inválido')
        if set(o) - OP: E.append(q + ': opção desconhecida %s' % (set(o) - OP))
        if o.get('q') and not o.get('n'): E.append(q + ': botão sem etiqueta n')
        if len(o.get('n', '')) > 60: E.append(q + ': etiqueta comprida demais')
        if o.get('f') not in (None, 'combate', 'tiro'): E.append(q + ': f inválido')
        if set(o.get('se', {})) - SE: E.append(q + ': condição desconhecida %s' % (set(o['se']) - SE))
        pa = o.get('para')
        if pa and set(pa) - PA: E.append(q + ': para desconhecido')
        for k in [x for y in ('e', 'um', 'nao') for x in (pa or {}).get(y, [])] + [x for y in ('alvo', 'alvonao', 'atac') for x in o.get('se', {}).get(y, [])]:
            if k not in todas: E.append(q + ': keyword %s não existe' % k)
        for k in [x for y in ('nome', 'semnome') for x in (pa or {}).get(y, [])] + o.get('se', {}).get('aliado', []):
            if nm(k) not in nomes: E.append(q + ': unidade %s não existe nesta fação' % k)
        for w in ([o['w']] if isinstance(o.get('w'), str) else o.get('w') or []):
            if w not in ('tudo', 'comp', 'sede', 'sedec', 'melhor') and nm(w) not in armas: E.append(q + ': arma %s não existe' % w)
        if dono is None and pa is None and not set(c) <= melh: E.append(q + ': regra da fação ou lore precisa de para')
        if o.get('au') and (not pa and pa != {} or o.get('q')): E.append(q + ': au só com para e sem botão')
        if (dono or (c and not set(c) & melh)) is not None and pa is not None and dono and not o.get('au') and not o.get('q'): av.append(q + ': passa a outras unidades sem au nem botão')
        for i in c:
            for mm in re.findall(r'WARD \((\d)\+\)', TX[i]):
                if 'ward' in e and str(e['ward']) not in re.findall(r'WARD \((\d)\+\)', TX[i]): av.append(q + ': o texto diz WARD %s' % mm); break
    vs = {}
    for li in L:
        k = (nm(li[0]), li[1], li[2], li[4].get('v'), str(li[4].get('para')), str(li[4].get('se')), tuple(sorted(li[3])), str(li[4].get('w')), li[4].get('f'))
        if k in vs and not li[3].get('mdalvo') and not li[3].get('mdmini') and not li[3].get('hab'): av.append('linha repetida: %s / %s' % (li[1], li[0]))
        elif li[3].get('hab') and (k, li[3]['hab']) in vs: E.append('hab repetida: %s' % li[0])
        vs[k] = 1; vs[(k, li[3].get('hab'))] = 1
    if NC is not None:
        nn = {nm(k) for k in NC}; faltam = [(sorted(de.get(i, {'regra/melhoria'}))[0], D['hab'][i][0], i) for i in sorted(ids - usadas) if D['hab'][i][0] != 'Battle Damaged' and EF.NUM.search(TX[i]) and nm(D['hab'][i][0]) not in nn]
        for x in faltam: E.append('sem decisão: %s / %s [%s]' % x)
        for k in NC:
            if not any(nm(D['hab'][i][0]) == nm(k) for i in ids): E.append('NC com nome desconhecido: ' + k)
    print('%s: %d linhas, %d habilidades contadas, %d em NC, %d erros, %d avisos' % (f, len(L), len(usadas), len(NC or {}), len(E), len(av)))
    for x in E: print('  ERRO', x)
    for x in av: print('  aviso', x)
    return len(E)
if __name__ == '__main__': sys.exit(1 if sum(ver(f) for f in (sys.argv[1:] or sorted(EF.T))) else 0)
