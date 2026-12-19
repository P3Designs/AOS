DR, DW, VP = 'DEATHRATTLE', 'DEADWALKERS', 'VAMPIRE'
HI = ['Blades of the Hollow King', 'Ivya Volga, The Outcast', 'Kritza, the Rat Prince', 'Lady Annika, the Thirsting Blade', 'Necromancer', 'Radukar the Wolf', 'Sekhar, Fang of Nulahmia', 'Vampire Lord', 'Wight King']
HC = ['Wight King on Skeleton Steed', 'Wight Lord on Skeletal Steed']
MORTOS = ['Barrow Guard', 'Barrow Knights', 'Corpse Cart', 'Deadwalker Zombies', 'Deathrattle Skeletons', 'Dire Wolves', 'Fell Bats', 'Wight King'] + HC
LINHAS = [
    ('Aristocracy of the Night', None, 'a', {'ferir': 1}, dict(f='combate', se={'carga': 1}, para={'e': [VP]})),
    ('Tide of Bones and Blades', None, 'a', {'crit5': 1}, dict(f='combate', q='botao', n='Alvo a lutar com outra tua que fez charge', se={'carga': 1}, para={'e': [DR]})),
    # warscrolls
    ('Creed of the Askurga Renkai', 'Askurgan Trueblades', 'a', {'acerto': 1}, dict(f='combate', se={'alvo': ['MONSTER']})),
    ('Creed of the Askurga Renkai', 'Askurgan Trueblades', 'd', {'acerto': -1}, dict(f='combate', se={'atac': ['MONSTER']})),
    ('Guardians of the King', 'Barrow Guard', 'd', {'ward': 5}, dict(se={'aliado': HI})),
    ('Guardians of the King', 'Barrow Guard', 'd', {'ward': 5}, dict(au=1, para={'e': ['INFANTRY', 'HERO']})),
    ('Knights of the King', 'Barrow Knights', 'd', {'ward': 5}, dict(se={'aliado': HC})),
    ('Knights of the King', 'Barrow Knights', 'd', {'ward': 5}, dict(au=1, para={'e': [DR, 'CAVALRY', 'HERO']})),
    ('Under a Killing Moon', 'Belladamma Volga, First of the Vyrkos', 'a', {'rend': 1}, dict(f='combate', w='tudo', q='botao', n='Feitiço da Belladamma', para={'nome': ['Dire Wolves']})),
    ('Wolfguard', 'Belladamma Volga, First of the Vyrkos', 'd', {'ward': 4}, dict(se={'aliado': ['Dire Wolves']})),
    ('Retribution Or Salvation', 'Blades of the Hollow King', 'd', {'ferir': -1}, dict(f='combate', q='botao', n='Feitiço dos Blades of the Hollow King', para={'um': [DR, DW]})),
    ('Solia, the Tutor', 'Blades of the Hollow King', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', w='Ezechiarian Greatsword', q='botao', n='Com o Cado vivo, se escolheres atacar')),
    ('Solia, the Tutor', 'Blades of the Hollow King', 'd', {'ward': 5}, dict(f='combate', q='botao', n='Com o Cado vivo, se escolheres defender')),
    ('Trampled to Dust', 'Blood Knights', 'a', {'mortal': D3_2}, dict(f='combate', t='inv', q='botao', n='Se passou por cima do alvo neste turno')),
    ('Locus of Undeath', 'Corpse Cart', 'a', {'crit': 'Crit (Auto-wound)'}, dict(f='combate', au=1, para={'e': [DW], 'semnome': ['Corpse Cart']})),
    ('Tactical Insight', 'Coven Throne', 'd', {'ward': 5}, dict(au=1, para={'um': [DR, DW]})),
    ('A Promising Concoction', 'Coven Throne', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='1 vez por batalha, escolhida pelo Coven Throne', para={'e': [VP]})),
    ('Shrieking Swarm', 'Ivya Volga, The Outcast', 'd', {'acerto': -1}, {}),
    ('Behemoth’s Bane', 'Ivya Volga, The Outcast', 'd', {'ataques': -2}, dict(f='combate', se={'atac': ['MONSTER']})),
    ('Behemoth’s Bane', 'Ivya Volga, The Outcast', 'd', {'ataques': -2}, dict(f='combate', q='botao', n='Atacante também a lutar com a Ivya', se={'atac': ['MONSTER']}, para={'semnome': ['Ivya Volga, The Outcast']})),
    ('Kiss of the Blade Proboscian', 'Lady Annika, the Thirsting Blade', 'a', {'desalva': 1}, dict(q='botao', n='Alvo já ferido pela Annika, com 2+', para={})),
    ('Nightmare’s Miasma', 'Lauka Vai, Mother of Nightmares', 'd', {'menosrend': 1}, dict(f='combate')),
    ('Nightmare’s Miasma', 'Lauka Vai, Mother of Nightmares', 'd', {'menosrend': 1}, dict(f='combate', q='botao', n='Atacante também a lutar com a Lauka Vai', para={'semnome': ['Lauka Vai, Mother of Nightmares']})),
    ('The Queen’s Dictat', 'Lauka Vai, Mother of Nightmares', 'a', {'ataquesd': 'D3'}, dict(f='combate', w='Gore-drenched Talons', q='botao', n='Feitiço da Lauka Vai', para={'nome': ['Vengorian Lord', 'Scourge of Aqshy Vengorian Lord']})),
    ('The Queen’s Dictat', 'Lauka Vai, Mother of Nightmares', 'a', {'ataquesd': 'D3'}, dict(f='combate', w='Draconic Maw', q='botao', n='Feitiço da Lauka Vai', para={'nome': ['Revenant Draconith', 'Scourge of Aqshy Revenant Draconith']})),
    ('Impaling Talons', 'Lauka Vai, Mother of Nightmares', 'a', {'mortal': D6}, dict(f='combate', se={'carga': 1, 'alvo': ['MONSTER']})),  # vale o dado se não passar do Health: nos MONSTER passa sempre
    ('The Sword of Unholy Power', 'Mannfred von Carstein, Mortarch of Night', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Se o Mannfred já matou neste turno', para={'um': [DR, DW]})),
    ('Wave of Power', 'Mortis Engine', 'a', {'mortal': com(3, 3)}, dict(f='tiro', q='botao', n='Conta 3 de energia guardada')),
    ('Invocation of Nagash', 'Nagash, Supreme Lord of the Undead', 'd', {'ward': 5}, dict(q='botao', n='Feitiço do Nagash, se escolheres o ward', para={})),
    ('Undead Minions', 'Necromancer', 'd', {'ward': 4}, dict(se={'aliado': MORTOS})),
    ('Vanhel’s Danse Macabre', 'Necromancer', 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Escolhida pelo Necromancer, no teu turno', para={'um': [DR, DW]})),
    ('Dark Mist', 'Neferata, Mortarch of Blood', 'd', {'ignora': 1}, dict(q='botao', n='Feitiço da Neferata', para={'nao': ['MONSTER']})),
    ('Twilight’s Allure', 'Neferata, Mortarch of Blood', 'd', {'acerto': -1}, dict(f='combate', au=1, para={})),
    ('Saint of Slaughter', 'Prince Vhordrai', 'a', {'dano': 1}, dict(f='combate', q='botao', n='Já destruiu uma unidade: escolhe o Damage', para={'e': [VP], 'nao': ['MONSTER']})),
    ('Trail of Crimson', 'Prince Vhordrai', 'a', {'mortal': [1 / 2, 0, 0, 0] + [1 / 6] * 3}, dict(f='combate')),
    ('Call to the Hunt', 'Radukar the Beast', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Perto do Radukar, se ele fez charge', para={'um': [DR, DW]})),
    ('Call to the Hunt', 'Radukar the Wolf', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Perto do Radukar, se ele fez charge', para={'um': [DR, DW]})),
    ('Armour of the Night', 'Radukar the Beast', 'd', {'acerto': -1, 'ferir': -1}, dict(q='botao', n='Feitiço ativo, no teu turno')),
    ('Volatile Animus', 'Scourge of Aqshy Revenant Draconith', 'a', {'rend': 1, 'dano': 1, 'semneg': 1}, dict(f='combate', w='comp', q='botao', n='Gasta 1 de fúria; o alvo ainda não lutou')),
    ('Volatile Animus', 'Scourge of Aqshy Revenant Draconith', 'd', {'salvar': 1}, dict(f='combate', q='botao', n='Gasta 1 de fúria, se escolheres defender')),
    ('Nightmare’s Miasma', 'Scourge of Aqshy Vengorian Lord', 'd', {'menosrend': 1}, dict(f='combate')),
    ('Nightmare’s Miasma', 'Scourge of Aqshy Vengorian Lord', 'd', {'menosrend': 1}, dict(f='combate', q='botao', n='Atacante também a lutar com o Vengorian Lord', para={'semnome': ['Scourge of Aqshy Vengorian Lord']})),
    ('Nightmare’s Miasma', 'Vengorian Lord', 'd', {'menosrend': 1}, dict(f='combate')),
    ('Nightmare’s Miasma', 'Vengorian Lord', 'd', {'menosrend': 1}, dict(f='combate', q='botao', n='Atacante também a lutar com o Vengorian Lord', para={'semnome': ['Vengorian Lord']})),
    ('Scything Talons', 'Vengorian Lord', 'a', {'mdalvo': [60, 5]}, dict(f='combate', q='botao', n='Com 3+', se={'carga': 1})),
    ('Strike at the Heart', 'Vampire Lord on Nightmare Steed', 'a', {'rend': 1}, dict(f='combate', w='Templar Weapon', q='botao', n='Escolhidos pelo Vampire Lord', se={'carga': 1}, para={'nome': ['Blood Knights']})),
    ('King of Shambling Bones', 'Wight King', 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='Com 3+, escolhida pelo Wight King', para={'e': [DR]})),
    ('Ancient Strategies', 'Wight King', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Wight King', para={'e': [DR, 'INFANTRY'], 'nao': ['HERO']})),
    ('Ancient Barrow Curse', 'Wight King on Skeleton Steed', 'a', {'desalva': 1}, dict(q='botao', n='Alvo já com a maldição do Wight King', para={})),
    ('Immortal Conqueror', 'Wight King on Skeleton Steed', 'a', {'acerto': 1}, dict(q='botao', n='Perto do ponto escolhido pelo Wight King', para={'e': [DR]})),
    # melhorias e feitiços
    ('Shard of Night', None, 'd', {'ignora': 1}, dict(f='tiro')),
    ('The Never-Dead', None, 'd', {'save5': 1}, dict(q='botao', n='Gasta 1 dado de fúria')),
    ('Waste Away', None, 'd', {'menosdano': 1}, dict(f='combate', q='botao', n='Feitiço no inimigo, no teu turno', para={})),
    # Armies of Renown
    ('All to Dust', None, 'a', {'desalva': 1}, dict(q='botao', n='Da 3.ª ronda em diante, com a cripta de pé', para={})),
    ('Ring of Stricken Souls', None, 'd', {'ward': 5}, {}),
    ('Siphon Strength', None, 'a', {'acerto': 1}, dict(q='botao', n='Se lançou este feitiço neste turno', para={'e': ['WIZARD']})),
    ('Awakened Fury', None, 'a', {'dano': 1}, dict(f='combate', w='comp', q='botao', n='Feitiço ativo', para={})),
    ('Recruitment Drive', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Caçadora e alvo escolhidos neste turno', se={'alvomini': 5}, para={})),
    ('Seek Worthy Blood', None, 'a', {'hab': 'Anti-HERO (+1 Rend)'}, dict(q='botao', n='Escolhida neste turno', para={})),
    ('Amulet of Leeches', None, 'd', {'ward': 5}, dict(se={'aliado': ['Dire Wolves', 'Fell Bats']})),
    ('Scarlet Thirst', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Feitiço ativo', para={'e': [VP]})),
]
NC = {
    'Deathly Invocation': 'cura e devolve modelos', 'Horror Unending': 'devolve modelos', 'Dragged Down and Torn Apart': 'fim de turno', 'Unhinged Rampager': 'charge', 'Immortal Ego': 'reroll', 'Eternal Thrall': 'ignora o 1.º ponto de dano: sem formato',
    'Tinderbox Charge': 'dano do terreno, também aos teus', 'Rage Runes': 'fim de turno', 'Vile Transference': 'dano de feitiço', 'Prison of Grief': 'STRIKE-LAST', 'Gut-Wrenching Howl': 'STRIKE-LAST',
    'Mindless Ferocity': 'dano devolvido ao atacante', 'Fleet and Fell': 'charge e retirada', 'Scurrying Retreat': 'retirada', 'Wind of Death': 'dano de feitiço', 'Ashigaroth’s Hunger': 'STRIKE-FIRST', 'Nexus of Death Energy': 'cura e devolve modelos',
    'The Adevore': 'destrói no fim do turno', 'Quickblood': 'STRIKE-FIRST', 'Master of the Pack': 'charge', 'Red Ruin': 'fim de turno', 'The Time-Swallowers Maw': 'dano conforme o Move do alvo: sem formato',
    'Serpentine Agility': 'falha com 1 a 4 sem modificar: sem formato', '’For Glory! for Blood!’': 'charge', 'Festering Feast': 'cura', 'Lord of Trampling Bones': 'charge', 'The Royal Crypt': 'terreno',
    'Lord of the Arcane Aegis': 'salva sempre com 4+ contra uma keyword: sem formato', 'Crown of Cold Command': 'cura e devolve modelos', 'Crypt Dagger': 'fim de turno', 'Grave-Sand Pendant': 'evita ser destruído', 'Amulet of Nightmares': 'STRIKE-LAST',
    'Blood Rampage': 'mata modelos conforme o Health', 'Immortal Dedication': 'reroll', 'Deathly Gale': 'charge', 'Thrall Drain': 'mata modelos teus e cura',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Serpentine Agility', 'Sekhar, Fang of Nulahmia', 'd', {'minhit': 4}, {}),
    ('Grave Sentinels', None, 'a', {'hab': 'Anti-charge (+1 Rend)'}, dict(f='combate', q='botao', n='Perto de um Cursed Sepulchre', para={})),
]
for k in ['Serpentine Agility']: NC.pop(k, None)
