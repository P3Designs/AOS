INF = ['Clanrats', 'Stormvermin', 'Plague Monks', 'Plaguepack', 'Night Runners', 'Gutter Runners', 'Acolyte Globadiers', 'Rat Ogors', 'Stormfiends', 'Ratling Guns', 'Warpfire Throwers', 'Warplock Jezzails', 'Warpvolt Scourgers']
D6_2 = [1 / 6, 0] + [1 / 6] * 5
SI = {'e': ['INFANTRY']}
SIN = {'e': ['INFANTRY'], 'nao': ['HERO']}
LINHAS = [
    # formações e lores
    ('Prized Creations', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Escolhida, com 3+', para={'e': ['MOULDER'], 'nao': ['HERO']})),
    ('Prized Creations', None, 'd', {'ward': 5}, dict(q='botao', n='Escolhida, com 5+', para={'e': ['MOULDER'], 'nao': ['HERO']})),
    ('Claw-Picked', None, 'a', {'rend': 1}, dict(f='combate', se={'carga': 1}, q='botao', n='Até 3 unidades que fizeram charge', para={'e': ['VERMINUS']})),
    ('Skryre Prototypes', None, 'a', {'ferir': 1}, dict(f='tiro', q='botao', n='Escolhida, com 2+', para={'e': ['SKRYRE']})),
    ('Filth-Crust', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Oração ativa', para=SI)),
    ('Rabid-Tough', None, 'd', {'ferir': -1}, dict(q='botao', n='Oração ativa', para=SI)),
    # melhorias
    ('Skilled Manipulator', None, 'd', {'ward': 4}, dict(se={'aliado': INF})),
    ('Warpstone Charm', None, 'a', {'desalva': 1}, dict(f='combate', q='botao', n='Alvo escolhido pelo portador, com 3+', para={})),
    ('Skavenbrew', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='1 vez por batalha, custa D3 de dano', para=SIN)),
    ('Transplanted Brains', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Com o cérebro de Warpstone Addict')),
    # unidades
    ('Gas Clouds', 'Acolyte Globadiers', 'a', {'dano': 1}, dict(w='Poisoned Wind Globes', se={'alvomini': 10})),
    ('Warpstone Fumes', 'Brood Terror', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Inimigo perto do Brood Terror, com 2+', para={})),
    ('Cornered Rat', 'Clawlord', 'a', {'ataques': 3}, dict(f='combate', w='Warpforged Blade', q='botao', n='Se já tem dano')),
    ('Gnash-Gnaw on Their Bones!', 'Clawlord', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Clawlord', para={'e': ['VERMINUS', 'INFANTRY'], 'nao': ['HERO']})),
    ('Cornered Rat', 'Clawlord on Gnaw-beast', 'a', {'ataques': 3}, dict(f='combate', w='Warpforged Halberd', q='botao', n='Se já tem dano')),
    ('Master of Assassins', 'Deathmaster Crixxit', 'a', {'x2dano': 1}, dict(f='combate', se={'alvo': ['HERO']})),
    ('Whirling Doom', 'Doom-Flayers', 'a', {'mortal': D3_2}, INV),
    ('Altar of the Horned Rat', 'Grey Seer on Screaming Bell', 'd', {'ward': 6}, dict(au=1, para=SI)),
    ('Peal of Doom', 'Grey Seer on Screaming Bell', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Inimigo perto do sino, com 2 a 4', para={})),
    ('Avalanche of Flesh', 'Hell Pit Abomination', 'a', {'mdalvo': [99, 5]}, dict(f='combate', se={'alvo': ['INFANTRY']}, q='botao', n='Com 3+')),
    ('Foster Competition', 'Krittok Foulblade', 'a', {'ferir': 1}, dict(au=1, para={'nome': ['Stormvermin']})),
    ('The Thirteen-Headed One', 'Lord Skreech Verminking', 'a', {'rend': 1}, dict(f='combate', q='botao', n='Com Deliverer of Weeping Blades', para={'e': ['ESHIN']})),
    ('The Thirteen-Headed One', 'Lord Skreech Verminking', 'a', {'acerto': 1}, dict(f='tiro', q='botao', n='Com Knower of Warp-tech', para={'e': ['SKRYRE']})),
    ('Altar of the Great Corruptor', 'Plague Priest on Plague Furnace', 'd', {'ward': 6}, dict(au=1, para={'e': ['PESTILENS']})),
    ('Enshrouding Fumes', 'Plaguepack', 'd', {'acerto': -1}, dict(f='tiro')),
    ('Unleashed Warp-Fury', 'Rat Ogors', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Custa-lhe D3 de dano mortal')),
    ('Overwhelming Fire', 'Ratling Warpblaster', 'a', {'acerto': 1}, dict(f='tiro', se={'alvomini': 10})),
    ('More-More Warpstone Bullets!', 'Ratling Warpblaster', 'a', {'fixo': '6D6+3'}, dict(f='tiro', w='Hail of Warpstone Bullets', q='botao', n='Perto de um HERO SKRYRE, 1 unidade por turno')),
    ('The Bell Tolls', 'Scourge of Aqshy Grey Seer on Screaming Bell', 'd', {'acerto': -1}, dict(q='botao', n='Perto do sino, em rondas pares', para={})),
    ('Foetid Features', 'Scourge of Aqshy Verminlord Corruptor', 'a', {'dano': 1}, dict(w='Plague Breath', q='botao', n='Com Noisome Halitosis')),
    ('Seething Blight', 'Scourge of Aqshy Verminlord Corruptor', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Escolhida pelo Corruptor, 1 dado de fúria', para={})),
    ('Elite Bodyguard', 'Stormvermin', 'd', {'ward': 5}, dict(au=1, para={'e': ['INFANTRY', 'HERO']})),
    ('Boneripper Rampage', 'Thanquol on Boneripper', 'a', {'mortal': [1 / 3] + [x / 2 + y / 6 for x, y in zip(D3[1:] + [0] * 3, dist('2D3')[1:])]}, dict(f='combate')),
    ('Plaguemaster', 'Verminlord Corruptor', 'a', {'mortal': D3_2}, dict(f='combate')),
    ('Hurl Scry-Orb', 'Verminlord Warpseer', 'a', {'mortal': D6_2}, dict(f='combate', q='botao', n='1 vez por batalha')),
    ('The Death Frenzy', 'Vizzik Skour, Prophet of the Horned Rat', 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Escolhida pelo Vizzik', para=SI)),
    ('The Death Frenzy', 'Vizzik Skour, Prophet of the Horned Rat', 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Inimigo escolhido pelo Vizzik', para={})),
    ('Gaze of the Gnaw', 'Vizzik Skour, Prophet of the Horned Rat', 'd', {'acerto': -1, 'ferir': -1}, dict(f='combate', q='botao', n='Com 2+')),
    ('Fissures in Reality', 'Vizzik Skour, Prophet of the Horned Rat', 'a', {'mortal': D3_2}, dict(f='combate')),
    ('Explosive Payload', 'Warlock Bombardier', 'a', {'acerto': 1}, dict(f='tiro', se={'alvomini': 10})),
    ('More-More Doom!', 'Warlock Bombardier', 'a', {'dano': 1}, dict(f='tiro', w='Doomrocket', q='botao', n='Sem se mover e com 2+: conta +1, a média real é +1,5')),
    ('More-More Warp Energy!', 'Warlock Engineer', 'a', {'dano': 1}, dict(f='tiro', w='Warplock Musket', q='botao', n='Sem se mover e com 2+: conta +1, a mesma média')),
    ('Lightning Master', 'Warlock Galvaneer', 'a', {'fixo': 10}, dict(f='tiro', w='Warpvolt Scourger', q='botao', n='1 vez por batalha, perto do Galvaneer', para={'nome': ['Warpvolt Scourgers']})),
    # Armies of Renown
    ('Disciples of Vizzik', None, 'd', {'ward': 4}, dict(n='Com outra unidade perto', para={'nome': ['Vizzik Skour, Prophet of the Horned Rat']})),
    ('Reckless Abandon', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Escolhida; dá +1 a quem a atacar', para={})),
    ('Monstrous Entourage', None, 'a', {'semcomp': 1}, dict(para={})),
    ('Monstrous Entourage', None, 'd', {'ward': 4}, dict(n='Com outra unidade perto', para={'nome': ['Thanquol on Boneripper']})),
    ('Spiteful Swarms', None, 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Inimigo apanhado pela explosão, com 3+', para={})),
    ('More-More Mutation!', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Escolhida; custa D3+2 de dano por turno', para={'nao': ['HERO']})),
    ('More-More Mutation!', None, 'd', {'ward': 5, 'vida': 2}, dict(q='botao', n='Escolhida; custa D3+2 de dano por turno', para={'nao': ['HERO']})),
    ('Warpstone Innards', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Escolhida; custa D3 de dano por turno', para={'e': ['MONSTER'], 'nao': ['HERO']})),
]
NC = {
    'Rage Runes': 'ataque extra no fim do turno, com dados de fúria',
    'Tinderbox Charge': 'dano à volta de um Place of Power',
    'Cruel Commander': 'control',
    'Icon of Great-Total Supremacy': 'devolve modelos',
    'Bubonic Barrage': 'STRIKE-LAST',
    'Serrated Bone Protrusions': 'dano devolvido ao atacante',
    'Arch-Manipulator': 'STRIKE-LAST',
    'Wither': 'dano de feitiço',
    'Lord of Great Plagues': 'dano na hero phase',
    'Spreaders of Filth and Disease': 'dano devolvido ao atacante',
    'Corrupting Influence': '−1 no ward do inimigo, sem formato',
    'Warp Lightning Blast': 'já está no perfil da arma',
    'Warpgale': 'STRIKE-LAST',
    'Shadowy Killers': 'só acertam com 5+ sem modificar, sem formato',
    'Bile-Torrent': 'dano de oração',
    'Warpstone Shards': 'lançamento de feitiços',
    'Rampaging Demise': 'dano no fim do turno',
    'Killing Blow': 'dano no fim do turno',
    'Essence of the Gnaw': 'STRIKE-FIRST',
    'Detonate': 'dano no fim do turno',
    'Deafening Frenzy': 'STRIKE-FIRST',
    'Terrible Madness': 'dano de feitiço',
    'Corrupted Earth': 'dano no fim do turno',
    'Too Quick to Hit-Hit': 'recuar',
    'Doomfang': 'STRIKE-FIRST',
    'More-More Warpvolt Doom!': 'dano às unidades à volta do alvo',
    'The Dreaded Thirteenth Spell': 'dano de feitiço',
    'Too Horrible to Die': 'ao ser destruída',
    'Rolling Doom': 'dano na fase de movimento',
    'Shock Gauntlets': 'D6 acertos por crítico, sem formato',
    'Cracks Call': 'dano de feitiço',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Shadowy Killers', 'Deathmaster', 'd', {'minhit': 4}, {}),
    ('Corrupting Influence', 'Plague Priest on Plague Furnace', 'a', {'desward': 1}, dict(q='botao', n='Alvo perto do Plague Furnace', para={})),
]
for k in ['Shadowy Killers', 'Corrupting Influence']: NC.pop(k, None)

NC.update({'Volatile Ground': 'terreno da fação: não é um ataque de uma unidade'})
LINHAS += [('More-More Warp Lightning!', 'Warp Lightning Cannon', 'a', {'ataques': 6}, dict(f='tiro', w='Warp Lightning Blast', q='botao', n='Perto de um SKRYRE HERO'))]
