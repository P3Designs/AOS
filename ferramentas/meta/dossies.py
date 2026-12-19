"""Dossiês para escrever as análises: números e textos oficiais de cada lista. Ficam em dados/meta/dossies, fora do GitHub (têm textos da GW)."""
import os
import json
S='dados/meta/'; os.makedirs(S+'dossies',exist_ok=True)
R=json.load(open(S+'reais.json'));F=json.load(open(S+'factos.json'));D=json.load(open('docs/dados.json'));T=json.load(open('regras-muster.json'));U={u['id']:u for u in D['u']};FA={f['id']:f for f in D['fac']};ROR={r['id']:r for r in D['ror']}
h=lambda i:'[%s] <%s> %s'%(D['hab'][i][0],D['hab'][i][1],T['t'][i].replace('\n',' / ').replace('**',''))
NM={'ef':'effective wounds','hp':'total Health','ctl':'total Control','cb':'melee damage if everything charges vs Save 4+','ti':'shooting damage vs Save 4+','rapido':'units with Move 10"+','reserva':'units able to start in reserve','magia':'WIZARD+PRIEST levels','unidades':'number of units','pesado':'units with 14+ melee damage','alcance':'average threat range of the damage (Move+7)','drops':'drops'}
tot=0
for f in R:
    o=['# %s (%s)'%(FA[f]['n'],f),'NUMBERS: value (percentile among 627 tournament lists; 50 = typical).']; ids=[]; vis=set()
    def put(t,l):
        for i in l:
            if i in vis: continue
            vis.add(i); ids.append('- %s: %s'%(t,h(i)))
    for k,(x,y) in enumerate(zip(R[f],F[f])):
        L=x['L']; A=next((a for a in FA[f]['aor'] if a['id']==L['aor']),None); B=A or FA[f]
        o.append('\n## LIST %d: %s, %s'%(k,A['n']+' (Army of Renown)' if A else L['form'],{'mista':'mixed','monstros':'monster mash','herois':'hero hammer','tiro':'shooting','cavalaria':'cavalry','infantaria':'infantry'}[x['e']]))
        o.append('real result %s at %s, place %s; %s pts now%s'%('-'.join(map(str,x['real']['r'])),x['real']['ev'],x['real']['pos'],x['pts'],'; changes for new points: '+' '.join(a+b for a,b in x['muda']) if x['muda'] else ''))
        o.append('lores: %s | terrain: %s | cards: %s'%(', '.join(filter(None,[L['mag'],L['ora'],L['man']])) or '-',L['terr'],', '.join(L['cartas'])))
        o.append('; '.join('%s %s (%d)'%(NM[a],v[0],v[1]) for a,v in y['tot'].items()))
        for u in y['us']: o.append('  * %s%s, %d models%s: melee %s, shooting %s%s, effective wounds %s, Control %s, Move %s, Save %s%s%s'%(u['n'],' (Regiment of Renown)' if u.get('ror') else '',u['mini'],' reinforced' if u.get('r') else '',u['cb'],u['ti'],' at %d"'%u['alc'] if u['alc'] else '',u['ef'],u['ctl'],u['mv'],u['sv'],', Ward '+u['wd'] if u['wd'] else '','; '+', '.join(u['ms']) if u['ms'] else ''))
        g=L['regs'][L['geral']]['h']['u']; o.append('general: '+U[g]['n'])
        put('army rule%s'%(' of '+A['n'] if A else ''),B['h'])
        if not A: put('formation '+L['form'],next(z[2] for z in FA[f]['form'] if z[0]==L['form']))
        for e in [e for r in L['regs'] for e in [r['h']]+r['us']]+L['aux']:
            put(U[e['u']]['n'],U[e['u']]['h'])
            for m in e.get('m') or []:
                for t in B['tab']:
                    for z in t['i']:
                        if z[0]==m[1]: put('enhancement',z[2])
        for q in('mag','ora'):
            if L[q]: put(L[q],next((z[2] for z in B[q] if z[0]==L[q]),[]))
        if L['ror']:
            r=ROR[L['ror']]; o.append('Regiment of Renown: '+r['n']); put('Regiment of Renown '+r['n'],r['h']); [put(U[c[2]]['n'],U[c[2]]['h']) for c in r['comp'] if c[2] in U]
        if L['terr']: put('terrain',next((z[3] for z in FA[f]['terr'] if z[0]==L['terr']),[]))
    t='\n'.join(o)+'\n\n# OFFICIAL RULES TEXT (read only; never copy it)\n'+'\n'.join(i for i in ids if '] <Deploy' not in i); open(S+'dossies/%s.md'%f,'w').write(t); tot+=len(t); print(f,len(R[f]),len(t),end='; ')
print('\n',sum(map(len,R.values())),'listas',tot)
c=['# Battle tactics cards (official text, read only)']
for n,p in D['cartas']:
    for i,(a,b) in enumerate(p): c.append('%s / %s / %s: %s'%(n,a,b,str(T['cartas'][n][i]).replace('\n',' ')))
open(S+'dossies/_cards.md','w').write('\n'.join(c)); print(len('\n'.join(c)))
