DPP = 'Conta 1 daemonic power point'
LINHAS = [
    ('Bull-Charge', 'Bull Centaurs', 'a', {'mdmini': [1, 6]}, INV),
    ('Hungering Flames', 'Deathshrieker Rocket Battery', 'a', {'danofixo': 5}, dict(f='tiro', w='Hashu-Zharr Rockets', se={'alvo': ['MONSTER', 'WAR MACHINE']})),
    ('Engine of Domination', 'Dominator Engine with Bane Maces', 'a', {'golpes': 2}, dict(f='combate', se={'alvo': ['HERO']})),
    ('Daemonic Strength', 'Dominator Engine with Bane Maces', 'a', {'ataques': 1}, dict(q='botao', n=DPP)),
    ('Daemonic Strength', 'Dominator Engine with Immolation Cannons', 'a', {'ataques': 1}, dict(q='botao', n=DPP)),
    ('Manglers of Metal', 'Infernal Razers with Blunderbusses', 'a', {'rend': 1}, dict(f='tiro', q='botao', n=DPP)),
    ('Manglers of Metal', 'Infernal Razers with Flamehurlers', 'a', {'rend': 1}, dict(f='tiro', q='botao', n=DPP)),
    ('Zealous Acolytes', 'Scourge of Aqshy Anointed Sentinels', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Num objetivo que não controlas')),
    ('Calamitous Shockwave', 'Scourge of Aqshy Daemonsmith on Infernal Taurus', 'a', {'rend': 1}, dict(f='combate', q='botao', n='Alvo do Taurus, com dado abaixo da tua fúria', para={})),
    ('Calculated Trajectory', 'Tormentor Bombard', 'a', {'acerto': 1}, dict(f='tiro', q='botao', n='Alvo a mais de 12"', se={'alvomini': 5})),
    ('Pitiless Trampling', 'Urak Taar, the First Daemonsmith', 'a', {'mortal': D3}, INV),
    ('’Fight, You Scum!"', 'War Despot', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao War Despot', para={'e': ['INFANTRY'], 'nao': ['HERO']})),
    # formações e lores
    ('Experimental Munitions', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='tiro', q='botao', n='Com 2+ daemonic power points', para={})),
    ('Furnace Blessing', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Oração ativa', para={})),
    # melhorias
    ('Servile Automaton', None, 'd', {'ward': 5}, dict(q='botao', n='Se é INFANTRY e tem o guarda-costas perto')),
    ('An Eye for Weakness', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Inimigo escolhido pelo portador', para={})),
    ('Scroll of Petrification', None, 'd', {'ward': 2}, dict(q='botao', n='1 vez por batalha, dura 1 turno', para={})),
    ('Gauntlets of Punishment', None, 'a', {'mortal': D3_2}, dict(f='tiro')),
    ('Casque of Belittlement', None, 'a', {'md': [3, 3]}, dict(f='combate', q='botao', n='Conta 3 dados, com fúria 3')),
    ('Earthwrack Stabilisers', None, 'a', {'rend': 1}, dict(f='combate', se={'semcarga': 1})),
    ('Bullfather’s Scorn', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='tiro', q='botao', n='Com 3+, ou gasta 1 rage dice')),
    # Armies of Renown
    ('Rising Fire', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(q='botao', n='A partir da ronda 2', para={})),
    ('Masterful Daemonworks', None, 'd', {'ward': 6}, dict(para={'e': ['WAR MACHINE']})),
    ('Talisman of Obsidian', None, 'd', {'acerto': -1}, {}),
    ('Shackling Curse', None, 'd', {'semcrit': 1}, dict(q='botao', n='Feitiço no inimigo', para={})),
    ('Grasp of Stone', None, 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Oração no inimigo', para={})),
    ('Flaming Weapons', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Feitiço ativo', para={})),
] + [(h, u, 'd', {'ward': 5}, dict(q='botao', n='Com 2+ daemonic power points (com 1, é 6+)')) for h, u in [
    ('Daemonic Resilience', 'Daemonsmith on Infernal Taurus'), ('Daemonic Resilience', 'Infernal Cohort with Hashutite Blades'), ('Daemonic Resilience', 'Infernal Cohort with Hashutite Spears'),
    ('Daemonic Resilience', 'Scourge of Aqshy Anointed Sentinels'), ('Daemonic Resilience', 'Scourge of Aqshy Daemonsmith on Infernal Taurus'), ('Peerless among Daemonsmiths', 'Urak Taar, the First Daemonsmith')]]
HERO_PH, CORRE, ORDEM, PRIM = 'dano mortal na hero phase', 'só movimento ou charge', 'só muda a ordem de combate', 'tira o primeiro ponto de dano: sem formato'
NC = {
    '’Fire, You Worms!’': 'tiro extra que só acerta com 6: sem formato', 'Tinderbox Charge': 'acerta em quem está perto do terreno', 'Rage Runes': 'fim do turno',
    'Ashen Smog': HERO_PH, 'Molten Metal': HERO_PH, 'Black Flames of Hashut': HERO_PH, 'Storm of Obsidian Shards': HERO_PH, 'The Curse of Stone': HERO_PH, 'Lava Storm': HERO_PH, 'Searing Detonation': HERO_PH, 'Burn to Ash': HERO_PH,
    'Zealous Counter-Attack': ORDEM, 'Hateful Hail': ORDEM, 'Crush the Unworthy': CORRE, 'Unholy Stampede': CORRE, 'Let the Realms Tremble': CORRE, 'Run Roughshod': CORRE, 'Visage of the Great Bull': CORRE,
    'Stoked Fanaticism': PRIM, 'Reinforce Daemonsteel': PRIM, 'Immolating Presence': 'mata por Health, no fim do turno', 'Watch Them Burn': 'só fere os vizinhos do alvo',
    'All Must Burn!': 'obriga a dividir os ataques por vários alvos', 'Raging Animus': 'dano devolvido ao atacante',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Reinforce Daemonsteel', None, 'd', {'ignorauns': 1}, dict(q='botao', n='Feitiço ativo', para={})),
    ('Stoked Fanaticism', 'Ashen Elder', 'd', {'ignorauns': 1}, dict(au=1, para={'nao': ['HOBGROT']})),
]
for k in ['Reinforce Daemonsteel', 'Stoked Fanaticism']: NC.pop(k, None)
