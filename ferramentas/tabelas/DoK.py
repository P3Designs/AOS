CALD = ['Hag Queen on Cauldron of Blood', 'Slaughter Queen on Cauldron of Blood']
FEIT = 'dano mortal de feitiço ou oração'
DEV = 'dano devolvido ao atacante'
FIM = 'dano mortal no fim do turno'
LINHAS = [
    # regras da fação e formações
    ('Blessings of Khaine', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Blessing of Hatred ativa', para={})),
    ('Blessings of Khaine', None, 'd', {'ward': 5}, dict(q='botao', n='Blessing of Zeal ativa, se esta unidade fez charge', se={'alvocarga': 1}, para={})),
    ('Bloody-Handed Worshippers', None, 'a', {'crit': 'Crit (Auto-wound)'}, dict(f='combate', q='botao', n='Luta logo a seguir à unidade anointed', para={'nao': ['HERO']})),
    # melhorias, feitiços e orações
    ('Honoured among Sects', None, 'a', {'acerto': 1, 'ferir': 1}, dict(f='combate', q='botao', n='Se estiver anointed')),
    ('Honoured among Sects', None, 'd', {'ward': 5}, dict(q='botao', n='Se estiver anointed', se={'alvocarga': 1})),
    ('Honoured among Sects', None, 'd', {'acerto': -1}, dict(f='tiro', q='botao', n='Se estiver anointed')),
    ('Witchbrew', None, 'd', {'semrend': 1}, dict(q='botao', n='Escolhida pelo portador, com 3+', para={'nao': ['UNIQUE']})),
    ('Mindrazor', None, 'a', {'hab': 'Charge (+1 Damage)'}, dict(f='combate', q='botao', n='Feitiço ativo nesta unidade', se={'carga': 1}, para={})),
    ('Catechism of Murder', None, 'a', {'crit': 'Crit (Auto-wound)'}, dict(f='combate', q='botao', n='Oração ativa, sem contar o bónus de 7+', para={})),
    ('Dance of Doom', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Oração ativa, sem contar o bónus de 10+', para={'nao': ['UNIQUE']})),
    # unidades
    ('Exsanguinating Glare', 'Bloodwrack Medusa', 'a', {'mortal': D3_2}, dict(f='tiro')),
    ('Wrathful Repulsion', 'Hag Queen on Cauldron of Blood', 'd', {'ward': 5}, dict(q='botao', n='Perto da Hag Queen, contra quem fez charge', para={})),
    ('Paragon of Slaughter', 'High Gladiatrix', 'a', {'rend': 1}, dict(f='combate', q='botao', n='Escolhida pela Gladiatrix: em combate, ou com 3+', para={'e': ['INFANTRY']})),
    ('Fight and Flight', 'Khinerai Lifetakers', 'a', {'mortal': D3_2}, dict(f='combate', q='botao', n='Se sair do combate por cima do alvo')),
    ('Omens of Doom', 'Krethusa the Croneseer', 'd', {'semcrit': 1}, dict(q='botao', n='Prophecy of Futile Endeavours no atacante', para={})),
    ('Frenzied Slaughter', 'Scourge of Aqshy Melusai Ironscale', 'a', {'ataques': 1}, dict(q='botao', n='Se o dado for menor do que a tua fúria', para={})),
    ('Dance of Death', 'Sisters of Slaughter', 'd', {'acerto': -1, 'ferir': -1}, dict(f='combate', n='Contra um inimigo que fez charge', se={'carga': 1})),
    ('Dance of Death', 'Sisters of Slaughter', 'd', {'acerto': -1, 'ferir': -1}, dict(f='combate', q='botao', n='Inimigo que fez charge contra as Sisters', se={'carga': 1}, para={'semnome': ['Sisters of Slaughter']})),
    ('Consecrated Revulsion', 'Slaughter Queen on Cauldron of Blood', 'd', {'salvar': 1}, dict(au=1, para={'e': ['INFANTRY']})),
    ('Coils of the Shadow Queen', 'The Shadow Queen', 'a', {'crit5': 1}, dict(f='combate', q='botao', n='Alvo preso, com 3+', se={'alvo': ['HERO', 'MONSTER']})),
    ('Crown of Serpents', 'The Shadow Queen', 'a', {'mortal': [32 / 243, 211 / 729, 211 / 729, 211 / 729]}, dict(f='combate', q='botao', n='Se gastar um 5+ em dano mortal')),
    ('Crown of Serpents', 'The Shadow Queen', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Se gastar um 5+ no hit do inimigo', para={})),
    ('Frenzied Fervour', 'Witch Aelves', 'a', {'rend': 1}, CARGA),
    # Armies of Renown
    ('Arena of Slaughter', None, 'a', {'acerto': 1, 'ferir': 1}, dict(f='combate', q='botao', n='Com 4 ou mais unidades destruídas', para={})),
    ('Hero of the Killing Games', None, 'a', {'ataques': 1, 'rend': 1, 'dano': 1}, dict(f='combate', se={'alvo': ['HERO']})),
    ('Shield of Blood', None, 'd', {'ward': 5}, dict(q='botao', n='Oração ativa nesta unidade', para={})),
    ('Plumes of Auspicious Smoke', None, 'd', {'ward': 4}, dict(f='tiro', q='botao', n='Caldeirão cheio', para={'nome': CALD})),
    ('Plumes of Auspicious Smoke', None, 'd', {'acerto': -1}, dict(f='tiro', q='botao', n='Caldeirão cheio', para={})),
    ('Guided by Morai-Heg', None, 'a', {'rend': 1}, dict(f='combate', para={'e': ['INFANTRY'], 'nao': ['HERO']}, se={'aliado': ['Krethusa the Croneseer']})),
    ('Augury of Battle', None, 'd', {'ward': 5}, dict(q='botao', n='Oração ativa nesta unidade', para={})),
    ('The Blood Saints', None, 'd', {'ward': 5}, dict(para={'nome': ['The Shadow Queen']}, se={'aliado': ['Blood Sisters', 'Blood Stalkers', 'Khinerai Heartrenders', 'Khinerai Lifetakers']})),
    ('The Blood Saints', None, 'd', {'ward': 5}, dict(para={'nao': ['HERO']}, se={'aliado': ['The Shadow Queen']})),
    ('Matriarch of the Zainthar Kai', None, 'd', {'semcrit': 1}, dict(q='botao', n='Atacante escolhido pela Morathi-Khaine', para={})),
    ('Khaine’s Inheritor', None, 'a', {'mortal': D3_2}, dict(f='tiro')),
    ('Amulet of the Bladed Queen', None, 'd', {'ward': 5, 'salvar': 1}, {}),
]
NC = {
    'The Croneseer': 'só 5+ sem modificar acerta nela, sem formato',
    'Dark Majesty': 'só 5+ sem modificar acerta na Morathi-Khaine, sem formato',
    'Covenant of the Iron Heart': 'ignora 1 ponto de dano por fase, sem formato',
    'Hand of Khaine': 'destrói um HERO por Health', 'Aura of Agony': 'ward só contra dano mortal de feitiços',
    'Ulguan Reactions': DEV, 'Ironscale’s Fury': DEV, 'Auspicious Strike': DEV,
    'Cursed Heritage': FIM, 'Blade of Prophetic Doom': FIM, 'Surge of Hatred': FEIT, 'The Blood Reveals All': 'dano na hero phase',
    'Tinderbox Charge': 'dano mortal à volta de um terreno', 'Rage Runes': 'ataque no fim do turno', 'Murder Manifested': 'dano a si própria ao invocar',
    'Strident War Cry': 'mexe no charge', 'Crimson Draught': 'mexe no charge', 'Barbed Arrows': 'mexe no charge', 'Call of the Arena': 'mexe no charge',
    'Blood Rites': 'só dá recursos', 'Final Frenzy': 'devolve miniaturas', 'Loyal Unto Death': 'evita ser destruído', 'Tenebrous Aura': 'impede curas e retreat',
    'Crystal Touch': 'ordem de combate', 'Speed of the Scáthborn': 'ordem de combate', 'Skilled Skirmishers': 'retreat',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Covenant of the Iron Heart', None, 'd', {'ignorauns': 1}, dict(q='botao', n='Oração com 6+', para={})),
    ('Dark Majesty', None, 'd', {'minhit': 4}, dict(se={'atacnao': ['HERO']}, para={'nome': ['Morathi-Khaine']})),
    ('The Croneseer', 'Krethusa the Croneseer', 'd', {'minhit': 4}, dict(q='botao', n='Com 4 prophecy tokens')),
    ('Wicked Wardens', 'Blood Hags', 'a', {'hab': 'Anti-charge (+1 Rend)'}, dict(f='combate', se={'aliado': ['Hag Queen on Cauldron of Blood', 'Slaughter Queen on Cauldron of Blood']})),
]
for k in ['Covenant of the Iron Heart', 'Dark Majesty', 'The Croneseer']: NC.pop(k, None)
