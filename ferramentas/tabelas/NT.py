NAG = 'Nagash, Supreme Lord of the Undead'
LINHAS = [
    ('Runaway Coach', 'Black Coach', 'a', {'mortal': D3_2}, INV),
    ('Another Link in the Chain', 'Chainghasts', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Perto dos Chainghasts, com 3+', para={})),
    ('Reaped Like Corn', 'Grimghast Reapers', 'a', {'mdalvo': [40, 6]}, dict(f='combate', se={'mini': 5})),  # contra 20+ miniaturas é 5+: duas vezes 6+ dá a mesma média
    ('Reaped Like Corn', 'Grimghast Reapers', 'a', {'mdalvo': [40, 6]}, dict(f='combate', n='Contra 20+ miniaturas, 5+ em vez de 6+', se={'mini': 5, 'alvomini': 20})),
    ('Nightmare Lantern', 'Guardian of Souls', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Escolhida pelo Guardian, com 3+', para={})),
    ('Spectral Hunters', 'Hexwraiths', 'a', {'mortal': D3_2}, INV),
    ('Infantry Overseer', 'Knight of Shrouds', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Knight of Shrouds', para={'e': ['INFANTRY'], 'nao': ['HERO']})),
    ('Cavalry Overseer', 'Knight of Shrouds on Ethereal Steed', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Knight of Shrouds', para={'um': ['CAVALRY', 'WAR MACHINE'], 'nao': ['HERO']})),
    ('Grief-Stricken', 'Lady Olynder, Mortarch of Grief', 'a', {'cortabonus': 1}, dict(q='botao', n='Feitiço da Olynder no alvo', para={})),
    ('Staring Death in the Face', 'Lord Executioner', 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Atacante escolhido, com 2+', para={})),
    ('Spectral Alchemy', 'Lord Vitriolic', 'a', {'semward': 1}, dict(q='botao', n='Unholy Prescription no alvo', para={})),
    ('Grim Justice', 'Reikenor the Grimhailer', 'a', {'acerto': 1, 'ferir': 1}, dict(f='combate', w='Fellreaper', se={'alvo': ['WIZARD', 'PRIEST']})),
    ('Spectral Attendants', 'Scourge of Aqshy Black Coach', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', w='tudo', q='botao', n='Noble Blade escolhida')),
    ('One Stop, No Return', 'Scourge of Aqshy Black Coach', 'd', {'semcrit': 1}, dict(q='botao', n='Atacante no objetivo da Black Coach', para={})),
    ('Terrifying Spectres', 'Scourge of Aqshy Spirit Hosts', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Com 3+ ou 1 rage dice', para={'semnome': ['Scourge of Aqshy Spirit Hosts']})),
    ('Terrifying Spectres', 'Scourge of Aqshy Spirit Hosts', 'a', {'dano': 1}, dict(f='combate', q='botao', n='Com 3+ ou 1 rage dice', para={'e': ['HERO']})),
    ('Judge, Jury and Executioner', 'Scriptor Mortis', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', q='botao', n='Alvo SENTENCED pelo Scriptor', para={'e': ['INFANTRY']})),
    ('Drawn to War', 'Spirit Hosts', 'd', {'ward': 4}, dict(au=1, para={'e': ['INFANTRY', 'HERO']})),
    # regras da fação, formações e lore
    ('Ethereal', None, 'd', {'semrend': 1}, dict(para={'semnome': [NAG]})),
    ('There is No Escape', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Contra o alvo condenado', para={})),
    ('Lethal Rancour', None, 'a', {'hab': 'Anti-charge (+1 Rend)'}, dict(f='combate', q='botao', n='Escolhida no turno do adversário', para={})),
    ('Fell Blades', None, 'a', {'desalva': 1}, dict(q='botao', n='Depois de a unidade do feitiço lutar', para={})),
    # melhorias
    ('Lightshard of the Harvest Moon', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='1 vez por batalha, perto do portador', para={})),
    ('Backstabbing Betrayers', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Longe de todas as outras unidades tuas')),
    # Armies of Renown
    ('Gather Power', None, 'd', {'ward': 4}, dict(q='botao', n='Na ronda 2 (na ronda 1 é 3+)', para={'nome': [NAG]})),
    ('Gather Power', None, 'a', {'fixo': 2}, dict(f='combate', q='botao', n='Nas rondas 1 e 2', para={'nome': [NAG]})),
]
NC = {
    'Wraithstorm': 'dano de feitiço',
    'Tinderbox Charge': 'dano de terreno',
    'Unholy Vessel': 'ward de terreno',
    'The Will of Nagash': 'ataques que falham com 1-3: sem formato',
    'No Rest for the Wicked': 'devolve miniaturas',
    'Invocation of Nagash': 'dano de feitiço e cura',
    'Spell-Eaters': 'dano ao anular feitiços',
    'Light a Pyre': 'fim de turno',
    'The Seal of Nagash': 'cura',
    'Mirror of Echoing Failures': 'mexe em feitiços e orações',
    'Chains of Death': 'só STRIKE-LAST',
    'Black-Hearted Lackeys': 'dano na fase de movimento',
    'Mortarch of Grief': 'ataques que falham com 1-4: sem formato',
    'Pitiless Reapers': 'dano na fase de movimento',
    'Corpse Candles': 'dano na hero phase',
    'Sentenced to Eternal Torment': 'dano na hero phase e marca o alvo',
    'Ruler of the Spectral Hosts': 'cura',
    'Rage Runes': 'fim de turno',
    'Empowered Through Excruciation': 'ignora o primeiro ponto de dano: sem formato',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('The Will of Nagash', None, 'd', {'minhit': 3, 'minfer': 3}, dict(q='botao', n='Feitiço ativo', para={'e': ['INFANTRY']})),
    ('Empowered Through Excruciation', 'Krulghast Cruciator', 'd', {'ignorauns': 1}, dict(au=1, para={})),
    ('Mortarch of Grief', 'Lady Olynder, Mortarch of Grief', 'd', {'minhit': 4, 'minfer': 4}, {}),
]
for k in ['The Will of Nagash', 'Empowered Through Excruciation', 'Mortarch of Grief']: NC.pop(k, None)

NC.update({'Awful Refashioning': 'terreno da fação: não é um ataque de uma unidade'})
