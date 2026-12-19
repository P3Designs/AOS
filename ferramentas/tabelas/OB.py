KAT = 'Katakros, Mortarch of the Necropolis'
C2 = ['Morghast Archai', 'Morghast Harbingers', 'Mortisan Soulreaper']
LINHAS = [
    ('Still Their Breath!', 'Arch-Kavalos Zandtos', 'a', {'hab': 'Charge (+1 Damage)'}, dict(f='combate', q='botao', n='Escolhida pelo Zandtos', se={'carga': 1}, para={'e': ['CAVALRY'], 'nao': ['HERO']})),
    ('The Doom of Traitors', 'Arkhan the Black, Mortarch of Sacrament', 'a', {'ataques': 2}, dict(f='combate', w='comp', q='botao', n='Com 2+ no D3: conta +2', se={'carga': 1, 'alvonao': ['WIZARD', 'PRIEST']})),
    ('The Doom of Traitors', 'Arkhan the Black, Mortarch of Sacrament', 'a', {'ataques': 1, 'ataquesd': 'D3'}, dict(f='combate', w='comp', q='botao', n='Com 2+ no D3: conta +2', se={'carga': 1, 'alvo': ['WIZARD', 'PRIEST']})),
    ('Immortal Bulwark', 'Immortis Guard', 'd', {'semhab': 1}, dict(f='combate', se={'carga': 1})),
    ('Immortal Bulwark', 'Immortis Guard', 'd', {'semhab': 1}, dict(f='combate', q='botao', n='Atacante escolhido pelos Immortis Guard', se={'carga': 1}, para={'semnome': ['Immortis Guard']})),
    ('Supreme Lord of the Bonereaper Legions', KAT, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Gasta pontos iguais ao Health dela', para={'semnome': [KAT]})),
    ('You Dare?!', KAT, 'a', {'ataques': 5}, dict(f='combate', w='Inda-Khaat', q='botao', n='1 vez, com metade do exército perdido')),
    ('You Dare?!', KAT, 'a', {'ataques': 3}, dict(f='combate', w='The Shield Immortis', q='botao', n='1 vez, com metade do exército perdido')),
    ('Deathrider Wedge', 'Kavalos Deathriders', 'a', {'mortal': D3}, dict(f='combate', se={'carga': 1})),
    ('Scything Assault', 'Kavalos War Chariot', 'a', {'mortal': D3}, dict(f='combate', se={'carga': 1})),
    ('Master of Cavalry', 'Liege-Kavalos', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Liege-Kavalos', para={'nome': ['Kavalos Deathriders']})),
    ('Masterful Charioteer', 'Liege-Kavalos on War Chariot', 'd', {'ward': 5}, dict(q='botao', n='Se fez charge, 1 vez por turno', se={'alvocarga': 1}, para={'nome': ['Liege-Kavalos on War Chariot', 'Kavalos War Chariot']})),
    ('Clinical Efficiency', 'Liege-Mortek', 'a', {'acerto': 1}, dict(q='botao', n='Ataca logo a seguir ao Liege-Mortek', para={'nome': ['Mortek Guard', 'Mortek Triaxes', 'Mortek Crawler']})),
    ('Shields of the Legion', 'Mortek Guard', 'd', {'menosrend': 1}, dict(q='botao', n='Junto dos Mortek Guard, 1 vez por fase', para={})),
    ('Refined Creations', 'Mortisan Ossifector', 'a', {'rend': 1}, dict(q='botao', n='Escolhida pelo Ossifector, com 3+', para={'nome': ['Mortek Crawler', 'Gothizzar Harvester', 'Morghast Archai', 'Morghast Harbingers']})),
    ('Soulreaper', 'Mortisan Soulreaper', 'd', {'ferir': -1}, dict(f='combate')),
    ('Soulreaper', 'Mortisan Soulreaper', 'd', {'ferir': -1}, dict(f='combate', q='botao', n='Soulreaper no mesmo combate', para={'semnome': ['Mortisan Soulreaper']})),
    ('Necrotic Blast', 'Mortisan Soulreaper', 'a', {'mortal': D3_2}, dict(f='combate')),
    ('Invocation of Nagash', 'Nagash, Supreme Lord of the Undead', 'd', {'ward': 5}, dict(q='botao', n='Feitiço do Nagash', para={})),
    ('Fourfold Slayers', 'Necropolis Stalkers', 'a', {'mdalvo': [40, 6]}, dict(f='combate')),  # com 3+ miniaturas é 5+: duas vezes 6+ dá a mesma média
    ('Fourfold Slayers', 'Necropolis Stalkers', 'a', {'mdalvo': [40, 6]}, dict(f='combate', n='Com 3+ miniaturas, 5+ em vez de 6+', se={'mini': 3})),
    ('Master of the Bone-Tithe', 'Scourge of Aqshy Vokmortian, Master of the Bone-tithe', 'a', {'ataques': 2}, dict(f='tiro', w='Gaze of Death', q='botao', n='O adversário negou, e escolheste isto')),
    # regras da fação, formações e lore
    ('Pitiless Assault', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Gasta 1 ponto de disciplina', para={})),
    ('Inviolate Legions', None, 'd', {'ward': 5}, dict(q='botao', n='Gasta 1 ponto de disciplina', para={})),
    ('Nadirite Wedge', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', w='tudo', q='botao', n='1 unidade por turno, com 3+', se={'carga': 1}, para={})),
    ('Grim Sentinels', None, 'a', {'hab': 'Anti-charge (+1 Rend)'}, dict(f='combate', q='botao', n='Em território neutro', para={})),
    ('Empower Nadirite Weapons', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='Feitiço ativo', para={'semnome': C2})),
    ('Empower Nadirite Weapons', None, 'a', {'crit5': 1}, dict(f='combate', q='botao', n='Feitiço ativo', para={'nome': C2})),
    ('Drain Vitality', None, 'a', {'desalva': 1}, dict(q='botao', n='Feitiço no alvo', para={})),
    ('Drain Vitality', None, 'd', {'acerto': -1}, dict(q='botao', n='Feitiço no atacante', para={})),
    # melhorias
    ('Imperious Will', None, 'a', {'mortal': D3_2}, dict(f='combate', q='botao', n='Perto do portador, alvo sem charge', para={'nao': ['HERO']})),
    ('Perpetually Empowered Weapons', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', w='tudo')),
    # Armies of Renown
    ('Fury of Zandtos', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', w='tudo', q='botao', n='Gasta 1 ponto de disciplina', se={'carga': 1}, para={})),
    ('Blood-Smeared Hooves', None, 'a', {'rend': 1}, dict(f='combate', w='tudo', q='botao', n='Gasta 1 ponto de disciplina', se={'carga': 1}, para={})),
    ('Aura of Enervation', None, 'd', {'ferir': -1}, dict(f='tiro', para={})),
    ('Gothizzar Cartouche', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Alvo do portador, com 3+', para={})),
    ('Unearthly Aura', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Feitiço ativo', para={})),
    ('Reinforce Construct', None, 'd', {'ward': 5}, dict(q='botao', n='Feitiço ativo', para={})),
]
NC = {
    'Banner of Old Ossia': 'cura',
    'Grind Them to Dust': 'dano na fase de movimento',
    'Ruthless Extermination': 'menos 1 no ward do alvo: sem formato',
    'Curse of Years': 'dano de feitiço',
    'Supernatural Absorption': 'banimento e cura',
    'Repair Construct': 'devolve miniaturas',
    'Mortal Contract': 'dano de feitiço',
    'Deathly Barrage': 'só STRIKE-LAST',
    'Ebon-Wrought Armour': 'ward só contra magia',
    'Kavalos Lance': 'muda o comando Power Through',
    'Arcane Immunity': 'ward só contra magia',
    'Rage Runes': 'fim de turno',
    'Soul-Guide': 'só STRIKE-FIRST',
    'Necrocaches': 'fim de turno',
    'Tinderbox Charge': 'dano de terreno',
    'Cursed Stele': 'só contra terreno de fação',
    'Unstoppable Charge': 'só STRIKE-LAST',
    'Blade of the Nadir': 'dano mortal com 6 para ferir: sem formato',
    'Amulet of Gnosis': 'só evita dano mortal ao recuar',
    'Pinning Attacks': '1 de dano mortal na fase de tiro, sem arma de tiro',
    'Shard of Necris': 'ataques que falham com 1-4: sem formato',
    'Immolating Flames': 'dano devolvido ao atacante',
    'Soulweb Gem': 'volta à mesa',
    'Immaculate Defender': 'ignora o primeiro ponto de dano: sem formato',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Ruthless Extermination', None, 'a', {'desward': 1}, dict(f='tiro', q='botao', n='Gasta 1 relentless discipline', para={})),
    ('Immaculate Defender', None, 'd', {'ignorauns': 1}, dict(f='combate', q='botao', n='Perto do herói que a tem', para={'e': ['INFANTRY']})),
    ('Shard of Necris', None, 'd', {'minhit': 4}, dict(se={'alvosemcarga': 1})),
]
for k in ['Ruthless Extermination', 'Immaculate Defender', 'Shard of Necris']: NC.pop(k, None)
