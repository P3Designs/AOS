"""Verifica as análises: python3 ferramentas/meta/verificar.py SG DoK. Nomes que não estão na lista, campos em falta e cópias do texto oficial."""
import json,re,sys
S='dados/meta/';B=''
D=json.load(open(B+'docs/dados.json'));T=json.load(open(B+'regras-muster.json'))['t'];R=json.load(open(S+'reais.json'));F=json.load(open(S+'factos.json'))
n=lambda s:re.sub(r'\s+',' ',s.replace('’',"'").replace('‘',"'")).lower()
U={u['id']:u for u in D['u']}; FA={f['id']:f for f in D['fac']}; ROR={r['id']:r for r in D['ror']}
def nomes(u): b=re.sub(r' \(.*','',u['n']); c={n(b),n(b.replace('Scourge of Aqshy ','')),n(b.split(',')[0]),n(b.replace('Scourge of Aqshy ','').split(',')[0])}; return c
def ver(f):
    A=json.load(open(B+'ferramentas/meta/analises/%s.json'%f)); er=[]; av=[]
    if len(A)!=len(R[f]): er.append('%d analyses for %d lists'%(len(A),len(R[f])))
    for k,(a,x) in enumerate(zip(A,R[f])):
        L=x['L']; q='list %d: '%k; q=f+' '+q
        for c in('title','win','strengths','turns','tactics','weak','good','bad','fit','fitx'):
            if not a.get(c): er.append(q+'missing '+c)
        if a.get('k')!=k: er.append(q+'wrong k')
        if len(a.get('title',''))>32: er.append(q+'title too long (%d)'%len(a['title']))
        for z in a['strengths']+a['weak']:
            if len(z['t'])>45: er.append(q+'heading too long: '+z['t'])
        if not 3<=len(a['strengths'])<=5 or not 2<=len(a['weak'])<=4: er.append(q+'wrong number of strengths/weak')
        if [z['c'] for z in a['tactics']]!=L['cartas'] and sorted(z['c'] for z in a['tactics'])!=sorted(L['cartas']): er.append(q+'tactics must be %s'%L['cartas'])
        if any(z['v'] not in('good','ok','hard') for z in a['tactics']): er.append(q+'bad v')
        t=json.dumps(a,ensure_ascii=False); tn=n(t)
        meus=set(); ids=set()
        for u in F[f][k]['us']: meus|=nomes(U[u['id']]); ids|=set(U[u['id']]['h'])
        for u in D['u']:
            if u['f']!=f: continue
            for m in nomes(u):
                if len(m)>6 and re.search(r'\b'+re.escape(m)+r'\b',tn) and m not in meus and not any(m in y for y in meus) : er.append(q+'names a unit that is not in the list: '+u['n']); break
        Aor=next((z for z in FA[f]['aor'] if z['id']==L['aor']),None); Bz=Aor or FA[f]; ids|=set(Bz['h'])
        for q2 in('form','mag','ora','man'):
            for z in Bz.get(q2) or []:
                if z[0] in(L['form'],L['mag'],L['ora'],L['man']): ids|=set(z[2])
        for z in D['universais']:
            if z[0]==L['man']: ids|=set(z[2])
        ms={m[1] for r in L['regs'] for e in [r['h']]+r['us'] for m in (e.get('m') or [])}
        for tb in Bz['tab']:
            for z in tb['i']:
                if z[0] in ms: ids|=set(z[2])
        if L['ror']: ids|=set(ROR[L['ror']]['h'])
        for z in FA[f]['terr']:
            if z[0]==L['terr']: ids|=set(z[3])
        tem={n(D['hab'][i][0]) for i in ids}|{n(D['hab'][i][0]) for i in D['core']['comandos']+D['core']['base']}
        outras=set(FA[f]['h'])|{i for u in D['u'] if u['f']==f for i in u['h']}|{i for k2 in('form','mag','ora') for z in FA[f][k2] for i in z[2]}|{i for tb in FA[f]['tab'] for z in tb['i'] for i in z[2]}
        for i in outras:
            h=D['hab'][i][0]; m=n(h)
            if len(m)>9 and ' ' in m and m not in tem and h[0].isupper() and re.search(r'\b'+re.escape(h.replace('’',"'"))+r'\b',t.replace('’',"'")) and m not in meus: er.append(q+'ability not in the list: '+h)
        # cópia do texto oficial
        w=re.findall(r"[a-z0-9+']+",tn); g={' '.join(w[i:i+9]) for i in range(len(w)-8)}
        for i in ids:
            v=re.findall(r"[a-z0-9+']+",n(T.get(i,'').replace('**','')))
            for j in range(len(v)-8):
                if ' '.join(v[j:j+9]) in g: er.append(q+'copies rules text (%s): %s'%(D['hab'][i][0],' '.join(v[j:j+9]))); break
        if '—' in t: er.append(q+'em dash')
    print(f,len(A),'analyses,',len(er),'errors'); [print('  ERROR',e) for e in er]; return len(er)
for f in sys.argv[1:]: ver(f)
