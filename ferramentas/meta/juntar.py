"""Junta a previsão, as listas reais e as análises em docs/sugestoes.json. Só entram listas com análise escrita e coerentes (fora as de fit poor que perderam jogos, e as mixed que não ganharam mais de metade)."""
import json, os
S = 'dados/meta/'; M = json.load(open(S + 'previsao.json')); R = json.load(open(S + 'reais.json')); fac = {}; falta = []; fora = []
ident = lambda x: '%s|%s|%s' % (x['real']['ev'], x['real']['pos'], x['L']['aor'] or x['L']['form'])
for f, l in R.items():
    p = 'ferramentas/meta/analises/%s.json' % f; A = json.load(open(p)) if os.path.exists(p) else []
    por = {a['id']: a for a in A if a.get('id')}; fac[f] = []
    for k, x in enumerate(l):
        a = por.get(ident(x)) or next((a for a in A if not a.get('id') and a.get('k') == k), None)
        if not a: falta.append('%s: %s' % (f, ident(x))); continue
        a['id'] = ident(x)
        w, d, l0 = x['real']['r']; mediana = a['fit'] == 'mixed' and (w + d / 2) / (w + d + l0) <= .5
        # as invictas ficam mesmo com fit poor, com a falta de sinergia escrita
        if mediana or a['fit'] == 'poor' and l0: fora.append('%s: %s' % (f, a['title'])); continue
        velho, novo = '-'.join(map(str, x['real']['r'])), '%d-%d%s' % (w, l0, '-%d' % d if d else '')  # vitórias-derrotas-empates, como no cartão
        a = json.loads(json.dumps(a).replace(velho, novo))
        L = {c: x['L'].get(c) for c in ('f', 'aor', 'form', 'mag', 'ora', 'man', 'terr', 'fases', 'cartas', 'regs', 'aux', 'ror', 'geral')}
        fac[f].append({**{c: v for c, v in x.items() if c != 'L'}, 'L': L, 'an': {c: a[c] for c in ('title', 'win', 'strengths', 'turns', 'tactics', 'weak', 'good', 'bad', 'fit', 'fitx')}})
    if A: json.dump(A, open(p, 'w'), ensure_ascii=False, indent=1)
M['v'] = 2; M['fac'] = fac; json.dump(M, open('docs/sugestoes.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(sum(map(len, fac.values())), 'listas;', 'sem análise:', falta or 'nenhuma'); print('fora por incoerência:', fora or 'nenhuma')
