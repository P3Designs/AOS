TUSKS, TROT = 'Maw-grunta’s Tusks', 'Maw-grunta’s Trotters'
# Os bónus com o nome de uma arma Companion não passam na calculadora: dá-se a todas as Companion e tira-se à outra.
MG = ['Maw-grunta Gougers', 'Maw-grunta with Hakkin’ Krew', 'Tuskboss on Maw-grunta']
PROD = [0.0] * 37  # 2D6 multiplicados, sem efeito se somarem 7
for x in range(1, 7):
    for y in range(1, 7): PROD[0 if x + y == 7 else x * y] += 1 / 36
LINHAS = [
    ('Get Bashin’!', 'Ardboy Big Boss', 'a', {'mdmini': [1, 6]}, dict(f='combate', au=1, n='Shield Bash com 5+: soma isto ao normal', para={'nome': ['Ardboyz']})),
    ('Shield Bash', 'Ardboyz', 'a', {'mdmini': [1, 6]}, dict(f='combate')),
    ('Strength from Victory', 'Gordrakk, the Fist of Gork', 'a', {'ataques': 1}, dict(q='botao', n='Conta 1 token (máximo 3)')),
    ('Strength from Victory', 'Megaboss', 'a', {'ataques': 1}, dict(q='botao', n='Conta 1 token (máximo 3)')),
    ('Strength from Victory', 'Megaboss on Maw-Krusha', 'a', {'ataques': 1}, dict(q='botao', n='Conta 1 token (máximo 3)')),
    ('Voice of Gork', 'Gordrakk, the Fist of Gork', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='1 vez por batalha, depois de um Waaagh!', para={})),
    ('Gore-Grunta Charge', 'Gore-gruntas', 'a', {'mortal': D3_2}, dict(f='combate', t='inv', se={'carga': 1, 'alvonao': ['CAVALRY']})),
    ('Gore-Grunta Charge', 'Gore-gruntas', 'a', {'mortal': [1 / 3, 0, 0, 1 / 3, 1 / 3]}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['CAVALRY']})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': [1 / 6, 0] + [1 / 6] * 5}, dict(f='combate', t='inv', se={'carga': 1, 'alvonao': ['MONSTER']})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': PROD}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['MONSTER']})),
] + [x for u in MG for x in (
    ('Unstoppable Momentum', u, 'a', {'dano': 1}, dict(f='combate', w='comp', n='Tusks: conta 1 ponto, o mínimo com charge', se={'carga': 1})),
    ('Unstoppable Momentum', u, 'a', {'dano': -1}, dict(f='combate', w=TROT, se={'carga': 1})),
)] + [
    ('Head of the Stampede', 'Tuskboss on Maw-grunta', 'a', {'dano': 1}, dict(f='combate', w='comp', q='botao', n='Tusks: +1 ponto, dado pelo Tuskboss', se={'carga': 1}, para={'e': ['MAW-GRUNTA']})),
    ('Head of the Stampede', 'Tuskboss on Maw-grunta', 'a', {'dano': -1}, dict(f='combate', w=TROT, q='botao', n='Tusks: +1 ponto, dado pelo Tuskboss', se={'carga': 1}, para={'e': ['MAW-GRUNTA']})),
    ('Lead Da Brutes', 'Megaboss', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Megaboss', para={'e': ['BRUTE']})),
    ('Destructive Bulk', 'Megaboss on Maw-Krusha', 'a', {'mortal': D3_2}, dict(f='combate', se={'carga': 1, 'alvonao': ['INFANTRY']})),
    ('Destructive Bulk', 'Megaboss on Maw-Krusha', 'a', {'mortal': [1 / 3, 0, 0, 0, 1 / 3, 0, 1 / 3]}, dict(f='combate', se={'carga': 1, 'alvo': ['INFANTRY']})),
    ('You Call Dat a Punch?', 'Scourge of Aqshy Brutes', 'a', {'acerto': 1, 'ferir': 1}, dict(f='combate', q='botao', n='Alvo que a atacou neste turno')),
    ('You Ain’t Gonna Show Me Up', 'Scourge of Aqshy Megaboss', 'a', {'dano': 1}, dict(w='Boss-choppa', q='botao', n='Já usada 1 vez (acumula, conta só 1)')),
    ('Power of Da Great Green God', 'Zoggrok Anvilsmasha', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', q='botao', n='Escolhida pelo Zoggrok, com 4+', para={'e': ['INFANTRY']})),
    ('Ward-Smashing Choppa', 'Zoggrok Anvilsmasha', 'a', {'semward': 1}, dict(q='botao', n='Alvo já acertado pela Ward-smashing Choppa', para={})),
    # regras da fação, formações e lores
    ('Ironjawz Waaagh!', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='No turno do Waaagh!, perto do herói', para={})),
    ('Natural Disaster', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Com 8+ nos dados do charge', se={'carga': 1}, para={'nao': ['HERO']})),
    ('Spirit of Gork', None, 'd', {'ward': 6}, dict(se={'aliado': ['Weirdnob Shaman', 'Warchanter']}, para={'e': ['INFANTRY']})),
    ('Smashin’ and Bashin’', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='A seguir a outra tua destruir uma unidade', para={})),
    ('Bash ’Em Ladz!', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='Feitiço ativo', para={})),
    ('Killa Beat', None, 'a', {'dano': 1}, dict(f='combate', q='botao', n='Oração ativa', para={})),
    # melhorias
    ('Hulking Brute', None, 'a', {'mortal': D3_2}, INV),
    ('Armour of Gork', None, 'd', {'ward': 6}, {}),
    ('Amberbone Whetstone', None, 'a', {'rend': 1}, dict(f='combate', w='melhor')),
    ('Horn of Shattatusk', None, 'a', {'ataques': 1}, dict(f='combate', w='comp', q='botao', n='No turno do Waaagh!, perto do portador', para={})),
    ('Weird Skullz', None, 'a', {'mortal': com(4, 1)}, dict(f='tiro')),
    ('Big ’Un', None, 'a', {'rend': 1}, dict(w='comp')),
    ('Angry ’Un', None, 'a', {'md': [3, 3]}, dict(f='combate', t='inv', q='botao', n='Conta com a tua fúria em 3', se={'carga': 1})),
    # Armies of Renown
    ('Possessed by the Power of the Waaagh!', None, 'a', {'crit5': 1}, dict(q='botao', n='Escolhida para o poder do Waaagh!', para={'e': ['KRULEBOYZ']})),
    ('A Proper Sneak', None, 'd', {'ward': 5}, dict(q='botao', n='1 vez por batalha, perto do portador', para={})),
    ('Da Old One-Two', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='1 vez por batalha, perto do portador', para={})),
    ('Get Krumpin’!', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='1 vez por batalha, perto do portador', para={})),
    ('Unstoppable Waaagh!-Beats', None, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Oração ativa', para={'e': ['INFANTRY'], 'nao': ['HERO']})),
    ('Wall of Hogflesh', None, 'd', {'acerto': -1}, dict(f='tiro', q='botao', n='Herói escolhido, perto de outra unidade', para={'e': ['HERO']})),
    ('Grunta Waaagh!', None, 'a', {'ataques': 1}, dict(f='combate', w='comp', q='botao', n='Trotters: no turno do Waaagh!, perto do herói', para={'e': ['MAW-GRUNTA']})),
    ('Grunta Waaagh!', None, 'a', {'ataques': -1}, dict(f='combate', w=TUSKS, q='botao', n='Trotters: no turno do Waaagh!, perto do herói', para={'e': ['MAW-GRUNTA']})),
    ('Ironclad Scrums', None, 'd', {'ward': 5}, dict(q='botao', n='Perto de outros Ardboyz com 3+ miniaturas', se={'mini': 3}, para={'nome': ['Ardboyz']})),
    ('Shield of Scrap and Muscle', None, 'd', {'ward': 4}, dict(se={'aliado': ['Ardboyz']}, para={'nome': ['Zoggrok Anvilsmasha']})),
    ('Da Great Wollopa', None, 'a', {'desalva': 1, 'cortabonus': 1}, dict(q='botao', n='Alvo que já sofreu dano do portador', para={})),
    ('Legendary Vandals', None, 'a', {'hab': 'Anti-WAR MACHINE (+1 Rend)'}, dict(f='combate', para={})),
]
NC = {
    'Mega Bossy': 'charge',
    'Chimeric Mantle': 'tira ataques só às armas Companion do inimigo: não cabe no formato',
    'Monster Grapple': 'metade dos ataques de uma só arma do inimigo: não cabe no formato',
    'Tinderbox Charge': 'dano mortal à volta de um terreno',
    'Rage Runes': 'ataques extra no fim do turno',
    'Mighty ’Eadbutt': 'dano mortal de feitiço',
    'Get ’Em Beat': 'charge',
    'Unleashed Rage': 'STRIKE-FIRST',
    'You Messin’?': 'objetivos',
    'The End of Empires': 'charge',
    'Avatar of Destruction': 'evita ser destruído de uma vez',
    'Flattened Into the Mud': 'STRIKE-LAST',
    'Carve a Path': 'dano mortal na fase de movimento',
    'Klonk': 'rerolls',
    'Da Sneaky Stab-Slab': 'dano devolvido ao atacante',
    'Eatin’ on Da Hoof': 'mata modelos pelo Health',
    'Da Boom Skull': 'o dano vem do portador, em reação a um command',
    'The Green God’s Hammer': 'charge',
    'Get ’Em, Gork!': 'dano mortal em movimentos do inimigo',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Trophy Hunta', None, 'a', {'hab': 'Anti-MONSTER (+1 Rend)'}, dict(w='Pig-hacka')),
    ('Trophy Hunta', None, 'a', {'hab': 'Anti-WAR MACHINE (+1 Rend)'}, dict(w='Pig-hacka')),
]

NC.update({'Man Da Tower!': 'terreno da fação: não é um ataque de uma unidade'})
