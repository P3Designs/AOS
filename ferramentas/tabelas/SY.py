SYF = 'FOREST ELDER'
KH4 = ['Kurnoth Hunters with Greatbows', 'Kurnoth Hunters with Greatscythes', 'Kurnoth Hunters with Greatswords', 'Scourge of Aqshy Kurnoth Hunters with Greatswords']
LINHAS = [
    ('Living Battering Ram', 'Alarielle the Everqueen', 'a', {'mortal': [1 / 3, 0, 0] + [1 / 6] * 4}, INV),
    ('Rhythm of the Chase', 'Belthanos, First Thorn of Kurnoth', 'a', {'mortal': D3_2}, dict(f='combate')),
    ('Slay the Trespassers!', 'Branchwych', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Inimigo escolhido pela Branchwych, com 3+', para={})),
    ('One with the Forest', 'Dryads', 'd', {'acerto': -1, 'ferir': -1}, dict(q='botao', n='Dentro do overgrowth')),
    ('Steady Aim', 'Kurnoth Hunters with Greatbows', 'a', {'acerto': 1}, dict(f='tiro', q='botao', n='Se não se mexeu neste turno')),
    ('Tanglethorn Thickets', 'Kurnoth Hunters with Greatscythes', 'a', {'mdmini': [1, 3]}, dict(f='combate', se={'alvocarga': 1})),
    ('Crashing Impact', 'Kurnoth Hunters with Greatswords', 'a', {'mdmini': [1, 3]}, dict(f='combate', se={'carga': 1})),
    ('Deafening Drone', 'Revenant Seekers', 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Escolhido por Seekers que não fizeram charge', para={})),
    ('Protection of the Everqueen', 'The Lady of Vines', 'd', {'ward': 5}, dict(q='botao', n='Feitiço da Lady of Vines', para={})),
    ('Pain-Induced Frenzy', 'The Twistweald', 'a', {'crit': 'Crit (2 Hits)'}, CARGA),
    ('Warriors of the Woods', 'Tree-Revenants', 'a', {'dano': 1}, dict(f='combate', se={'semcarga': 1})),
    ('Lash and Tangle', 'Treelord', 'd', {'acerto': -1}, dict(q='botao', n='Inimigo já ferido a tiro pelo Treelord, com 3+', para={})),
    ('Eldest of Elders', 'Treelord Ancient', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Perto do Treelord Ancient, com 3+', para={'e': [SYF]})),
    ('Alarielle’s Song', 'Warsong Revenant', 'd', {'ward': 6}, dict(au=1, para={})),
    # formações e lores
    ('Sacred Quarry', None, 'a', {'acerto': 1}, dict(q='botao', n='Escolhida, a 12" do general inimigo', para={})),
    ('Memories of the Fallen', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Perdeste uma unidade no turno anterior', para={})),
    ('Jade Thorns', None, 'a', {'ferir': 1}, dict(f='combate', w='tudo', q='botao', n='Feitiço ativo', para={})),
    ('Song of the Lost', None, 'd', {'ferir': -1}, dict(q='botao', n='Oração ativa', para={})),
    ('Song of War', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Oração ativa', para={})),
    # melhorias
    ('Amberglade Nectar', None, 'a', {'dano': 1}, dict(f='combate', w='comp', q='botao', n='1 vez por batalha, contra o alvo escolhido', para={})),
    ('Wychwood Glaive', None, 'a', {'desalva': 1}, dict(q='botao', n='Alvo já ferido pelo portador da Glaive', para={})),
    # Armies of Renown
    ('Song of Persistence', None, 'd', {'ward': 6}, dict(q='botao', n='Oração ativa, com 6+', para={'e': ['MONSTER']})),
    ('Vengeance for the Lost', None, 'a', {'ataques': 2}, dict(f='combate', q='botao', n='Depois de perderes o Soulpod Grove', para={})),
    ('Song of the Hunt', None, 'a', {'acerto': 1, 'ferir': 1}, dict(f='combate', q='botao', n='Com 2+ chords, alvo no quarto da presa', para={})),
] + [('Hunter’s Endurance', u, 'd', {'menosrend': 1}, dict(q='botao', n='Dentro do overgrowth')) for u in KH4]
HERO_PH, CORRE, ORDEM, VOLTA, MATA, PRIM = 'dano mortal na hero phase', 'só movimento ou charge', 'só muda a ordem de combate', 'só devolve ou volta a pôr unidades em campo', 'mata por Health, sem dano', 'limite de dano por fase: sem formato'
NC = {
    'Fury of the Forest': ORDEM, 'Endless Growth': VOLTA, 'Seed of Rebirth': 'sobreviver à morte', 'Dancing Mystiflies': 'dano por travar um feitiço',
    'Glamourweave': 'repetir dados', 'Amulet of Resonance': 'só dá ritual points', 'Aspect of Ironbark': 'repetir dados',
    'Tinderbox Charge': 'acerta em quem está perto do terreno', 'Rage Runes': 'fim do turno', 'Grasping Roots': CORRE,
    'Song of Dread': 'dano quando o inimigo se mexe',
    'Seasons of War': 'movimento e feitiços', 'Metamorphosis': HERO_PH, 'The Goddess of Life': VOLTA, 'Enrage the Spites': HERO_PH,
    'Merciless Ambush': CORRE, 'Soulshriek': 'dano devolvido ao atacante', 'Jade Abjuration': 'só contra feitiços e manifestações',
    'Guardian of the Glades': CORRE, 'Titanic Duel': ORDEM, 'Shadowcreep': CORRE, 'Strangling Grasp': MATA, 'Awakening Slumbering Spirits': VOLTA,
    'Roused to Fury': VOLTA, 'Ancient Might': CORRE, 'Jade Haven': 'só o Health do terreno', 'Heart of the Forest': PRIM, 'Merciful Strike': MATA,
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Alarielle’s Song', 'Warsong Revenant', 'a', {'desward': 1}, dict(q='botao', n='Alvo perto do Warsong Revenant', para={})),
]

NC.update({'Vengeful Forest Spirits': 'terreno da fação: não é um ataque de uma unidade'})
