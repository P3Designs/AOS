CIN = ['Ellania and Ellathor, Eclipsian Warsages', 'Scinari Calligrave', 'Scinari Cathallar', 'Scinari Enlightener', 'Scinari Loreseeker', 'Scourge of Aqshy Scinari Loreseeker']
LINHAS = [
    ('With the Force of a Landslide', 'Alarith Spirit of the Mountain', 'a', {'ataques': 1}, dict(f='combate', w='Stoneheart Worldhammer', q='botao', n='Conta 1 Alaithi na battle scripture')),
    ('With the Force of a Landslide', 'Avalenor, The Stoneheart King', 'a', {'ataques': 1}, dict(f='combate', w='Firestealer Hammers', q='botao', n='Conta 1 Alaithi na battle scripture')),
    ('Rain of Stone', 'Alarith Spirit of the Mountain', 'a', {'mortal': D3_2}, dict(f='combate')),
    ('Rain of Stone', 'Alarith Spirit of the Mountain', 'a', {'mortal': [0, 0, 1]}, dict(f='combate', se={'alvocarga': 1})),
    ('Fortitude of the Earth', 'Alarith Stoneguard', 'd', {'save': 3}, dict(q='botao', n='Com 2+ Alaithi na battle scripture')),
    ('Strength of Stone', 'Alarith Stonemage', 'a', {'rend': 1}, dict(f='combate', q='botao', n='Escolhida pelo Stonemage', para={'nome': ['Alarith Stoneguard']})),
    ('Equal Prodigies', 'Ellania and Ellathor, Eclipsian Warsages', 'd', {'ward': 4}, dict(q='botao', n='Com a Ellania a liderar')),
    ('Equal Prodigies', 'Ellania and Ellathor, Eclipsian Warsages', 'a', {'dano': 2}, dict(f='combate', w='Altairi', q='botao', n='Ellathor a liderar: conta +2, como na ronda 2')),
    ('Hunters of Majestic Beasts', 'Hurakan Spirit of the Wind', 'a', {'danofixo': 3}, dict(f='tiro', w='Bow of the Wind’s Vengeance', se={'alvo': ['MONSTER']})),
    ('Clarity of Thought', 'Scinari Enlightener', 'd', {'semcrit': 1}, dict(q='botao', n='Feitiço do Enlightener', para={'e': ['INFANTRY']})),
    ('Searing Desert Winds', 'Sevireth, Lord of the Seventh Wind', 'a', {'mortal': D3_2}, dict(f='combate')),
    ('Searing Desert Winds', 'Sevireth, Lord of the Seventh Wind', 'd', {'ferir': -1}, dict(f='combate', q='botao', n='Inimigo escolhido pelo Sevireth, com 2+ no D3', para={})),
    ('Supreme Swordmaster', 'The Light of Eltharion', 'a', {'semneg': 1}, dict(f='combate')),
    ('Lofted Shots', 'Vanari Auralan Sentinels', 'a', {'acerto': -1}, dict(f='tiro', q='botao', n='A disparar com +6" de alcance')),
    ('Guardians of the Scinari', 'Vanari Bladelords', 'd', {'ward': 5}, dict(se={'aliado': CIN})),
    ('Guardians of the Scinari', 'Vanari Bladelords', 'd', {'ward': 5}, dict(au=1, para={'e': ['SCINARI', 'HERO']})),
    ('Masters of Combat', 'Vanari Bladelords', 'a', {'rend': 1}, dict(f='combate', w='Sunmetal Blade', q='botao', n='Conta 1 Varinor na battle scripture')),
    ('Dawnrider Charge', 'Vanari Dawnriders', 'a', {'rend': 1}, dict(f='combate', w='Dawnrider Lance and Blade', se={'carga': 1})),
    ('Wall of Blades', 'Vanari Lord Regent', 'a', {'mdmini': [1, 5]}, dict(f='combate', q='botao', n='Escolhida pelo Lord Regent', para={'nome': ['Vanari Auralan Wardens']})),
    ('Purest Aetherquartz', 'Vanari Lord Regent on Lightcourser', 'a', {'acerto': 1}, dict(q='botao', n='1 vez por batalha')),
    ('Purest Aetherquartz', 'Vanari Lord Regent on Lightcourser', 'd', {'acerto': -1}, dict(q='botao', n='1 vez por batalha')),
    ('Blinding Bolts', 'Vanari Starshard Ballista', 'd', {'acerto': -1}, dict(q='botao', n='Inimigo alvejado pela Ballista, com 3+', para={})),
    # regras da fação e lores
    ('Focused Erosion', None, 'd', {'menosrend': 1}, dict(q='botao', n='Feitiço no inimigo', para={})),
    ('Realmshield', None, 'd', {'ward': 5}, dict(q='botao', n='Feitiço ativo, a 12" de quem o lançou', para={})),
    # melhorias
    ('Scholar of the Sigils', None, 'd', {'ward': 5}, dict(q='botao', n='Se escolheste Alaithi')),
    ('Scholar of the Sigils', None, 'a', {'hab': 'Anti-charge (+1 Rend)'}, dict(f='combate', q='botao', n='Se escolheste Ydriliqi')),
    ('Peerless Swordsman', None, 'a', {'md': [5, 5]}, dict(f='combate', q='botao', n='Alvo de 1 só miniatura: conta 5 dados')),
    ('Patient Strike', None, 'a', {'mdmini': [1, 4]}, dict(f='combate', q='botao', n='Só no turno do adversário')),
    ('Dazzling Phalanx', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Gasta 1 rage dice', se={'alvocarga': 1})),
    # Armies of Renown
    ('Labour of Might', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Labour cumprido', para={})),
    ('Blessing of Tyrion', None, 'd', {'ward': 5}, dict(q='botao', n='Com 3 labours cumpridos', para={})),
    ('Phoenix Blade', None, 'a', {'crit5': 1}, dict(f='combate')),
]
HERO_PH, CORRE, ORDEM, PRIM = 'dano mortal na hero phase', 'só movimento ou charge', 'só muda a ordem de combate', 'tira o primeiro ponto de dano: sem formato'
NC = {
    'Ancient Spirits': PRIM, 'Phoenix Stone': 'sobreviver à morte', 'Tinderbox Charge': 'acerta em quem está perto do terreno', 'Rage Runes': 'fim do turno',
    'Beacon of Hysh': 'os ataques falham com 1-3: sem formato', 'Overwhelming Heat': HERO_PH, 'Piercing Refraction': HERO_PH, 'The Light of Truth': HERO_PH,
 'Raise the Earth': 'dano quando alguém se mexe', 'Hurricane Winds': ORDEM, 'Focused Fury': ORDEM,
    'Rune of Enthlai': 'só repete feitiços', 'Elemental Endurance': 'só mexe nos rage dice', 'Anticipated Strike': 'tira o bónus de charge às armas inimigas: sem formato',
    'Lead the Charge': CORRE, 'Entreat Spirits': 'só volta a pôr unidades em campo', 'The Realms Fight Back': 'dano do terreno, não de uma unidade', 'Master Duellist': ORDEM,
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Ancient Spirits', None, 'd', {'ignorauns': 1}, dict(q='botao', n='Perto do MONSTER escolhido', para={})),
    ('Beacon of Hysh', None, 'd', {'minhit': 3}, dict(q='botao', n='Feitiço ativo', para={'nao': ['MONSTER']})),
    ('Depict Rune', None, 'a', {'ferir': 1}, dict(v='Varinor', f='combate', q='botao', n='Com Ydriliqi já na battle scripture', para={})),
    ('Depict Rune', None, 'd', {'ward': 5}, dict(v='Alaithi', q='botao', n='Unidade escolhida', para={})),
    ('Depict Rune', None, 'a', {'hab': 'Anti-charge (+1 Rend)'}, dict(v='Alaithi', f='combate', q='botao', n='Com Varinor já na battle scripture', para={})),
    ('Depict Rune', None, 'd', {'acerto': -1}, dict(v='Oreali', q='botao', n='Atacante em combate com ela', para={})),
    ('Depict Rune', None, 'a', {'semneg': 1}, dict(v='Ydriliqi', q='botao', n='Com Alaithi já na battle scripture', para={})),
    ('Depict Rune', None, 'a', {'crit5': 1}, dict(v='Thalari', q='botao', n='Com 4 runas diferentes', para={})),
]
for k in ['Ancient Spirits', 'Beacon of Hysh']: NC.pop(k, None)

NC.update({'Shrine Guardian': 'terreno da fação: não é um ataque de uma unidade'})
