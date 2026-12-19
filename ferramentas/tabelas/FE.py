DEL = 'Com esta Delusion'
HM = ['Abhorrant Archregent', 'Abhorrant Cardinal', 'Abhorrant Ghoul King', 'Abhorrant Gorewarden', 'Crypt Haunter Courtier', 'Crypt Infernal Courtier', 'Grand Justice Gormayne', 'High Falconer Felgryn', 'Marrowscroll Herald', 'Royal Decapitator', 'Scourge of Aqshy Royal Decapitator']
NA = HM + ['Abhorrant Ghoul King on Royal Terrorgheist', 'Abhorrant Ghoul King on Royal Zombie Dragon', 'Ushoran, Mortarch of Delusion']
LINHAS = [
    ('Musicians, Play!', 'Abhorrant Archregent', 'd', {'acerto': -1}, dict(f='tiro', g='delusion', q='botao', n=DEL, para={})),
    ('Code of Honour', 'Abhorrant Ghoul King', 'a', {'dano': 1}, dict(f='combate', g='delusion', q='botao', n=DEL, se={'alvo': ['HERO']}, para={'e': ['HERO'], 'nao': ['UNIQUE']})),
    ('Vassals, to Arms!', 'Abhorrant Ghoul King', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Ghoul King', para={'e': ['SERFS']})),
    ('Necromantic Limits', 'Abhorrant Ghoul King on Royal Terrorgheist', 'a', {'fixo': 4}, dict(f='combate', w='Terrorgheist’s Skeletal Talons', se={'fer': 10})),
    ('Ferocious Hunger', 'Abhorrant Ghoul King on Royal Terrorgheist', 'a', {'acerto': 1}, dict(f='combate', w='comp', q='botao', n='Com 3+')),
    ('A Majestic Menagerie', 'Abhorrant Ghoul King on Royal Terrorgheist', 'a', {'ataques': 1}, dict(f='combate', w='comp', g='delusion', q='botao', n=DEL, para={'um': ['MONSTER', 'CAVALRY'], 'nao': ['WARMASTER']})),
    ('Necromantic Limits', 'Abhorrant Ghoul King on Royal Zombie Dragon', 'a', {'fixo': 5}, dict(f='combate', w='Draconic Claws', se={'fer': 10})),
    ('Royal Approval', 'Crypt Ghouls', 'a', {'rend': 1}, dict(f='combate', n='Perto de um NOBLE ou ABHORRANT', se={'aliado': NA})),
    ('Knightly Exemplar', 'Crypt Haunter Courtier', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Courtier', para={'nome': ['Crypt Horrors', 'Crypt Horrors (2 models)']})),
    ('Holy Blades of Bone', 'Crypt Horrors', 'a', {'mdmini': [2, 5]}, dict(f='combate', se={'alvonao': ['CAVALRY']})),
    ('Holy Blades of Bone', 'Crypt Horrors', 'a', {'mdmini': [2, 3]}, dict(f='combate', se={'alvo': ['CAVALRY']})),
    ('Holy Blades of Bone', 'Crypt Horrors (2 models)', 'a', {'mdmini': [2, 5]}, dict(f='combate', se={'alvonao': ['CAVALRY']})),
    ('Holy Blades of Bone', 'Crypt Horrors (2 models)', 'a', {'mdmini': [2, 3]}, dict(f='combate', se={'alvo': ['CAVALRY']})),
    ('Mind-Shattering Cacophony', 'Crypt Infernal Courtier', 'a', {'dano': 1}, dict(f='tiro', q='botao', n='Alvo já ferido pelo Courtier ao tiro', para={'nome': ['Crypt Flayers', 'Crypt Flayers (2 models)']})),
    ('Royal Bodyguard', 'Cryptguard', 'd', {'ward': 5}, dict(n='Perto de um HERO que não é MONSTER', se={'aliado': HM})),
    ('Royal Bodyguard', 'Cryptguard', 'd', {'ward': 5}, dict(au=1, para={'e': ['HERO'], 'nao': ['MONSTER']})),
    ('Accusations of Regicide', 'Grand Justice Gormayne', 'a', {'dano': 1}, dict(f='combate', g='delusion', q='botao', n='Com esta Delusion e um HERO ferido perto', para={'um': ['SERFS', 'KNIGHTS']})),
    ('Winged Reconnoitrer', 'High Falconer Felgryn', 'a', {'semward': 1}, dict(f='combate', q='botao', n='Com o Grype junto ao alvo')),
    ('Winged Reconnoitrer', 'High Falconer Felgryn', 'a', {'semward': 1}, dict(f='combate', q='botao', n='Com o Grype junto ao alvo', para={'e': ['SERFS']})),
    ('Invocation of Nagash', 'Nagash, Supreme Lord of the Undead', 'd', {'ward': 5}, dict(q='botao', n='Feitiço do Nagash', para={})),
    ('Hunter’s Instincts', 'Royal Beastflayers', 'd', {'menosdano': 1}, dict(f='combate', se={'atac': ['MONSTER', 'BEAST']})),
    ('Hunter’s Instincts', 'Royal Beastflayers', 'd', {'menosdano': 1}, dict(f='combate', q='botao', n='Beastflayers no mesmo combate', se={'atac': ['MONSTER', 'BEAST']}, para={'semnome': ['Royal Beastflayers']})),
    ('Executioner’s Entourage', 'Royal Decapitator', 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='Luta logo a seguir ao Decapitator', para={'e': ['SERFS']})),
    ('Necromantic Limits', 'Royal Terrorgheist', 'a', {'fixo': 4}, dict(f='combate', w='Skeletal Talons', se={'fer': 10})),
    ('Shriek of Terror', 'Royal Terrorgheist', 'a', {'mdalvo': [40, 6]}, dict(f='combate', se={'alvo': ['INFANTRY']})),
    ('Shriek of Terror', 'Royal Terrorgheist', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='O grito tirou 3+ ao atacante', se={'atac': ['INFANTRY']}, para={})),
    ('Necromantic Limits', 'Royal Zombie Dragon', 'a', {'fixo': 5}, dict(f='combate', w='Draconic Claws', se={'fer': 10})),
    ('Soaring Terror', 'Royal Zombie Dragon', 'a', {'mortal': D3}, dict(f='combate', q='botao', n='Com 3+, se voou por cima do alvo', se={'carga': 1})),
    ('The One True King', 'Ushoran, Mortarch of Delusion', 'a', {'hab': 'Anti-charge (+1 Rend)'}, dict(f='combate', g='delusion', q='botao', n='Com esta Delusion, no teu território', se={'semcarga': 1, }, para={'e': ['SERFS']})),
    # regras da fação, formações e lores
    ('A Glorious Banquet', None, 'a', {'acerto': 1}, dict(f='combate', g='delusion', q='botao', n=DEL, se={'carga': 1}, para={})),
    ('Feeding Frenzy', None, 'a', {'ataques': 1}, dict(f='combate', w='tudo', q='botao', n='1 vez por batalha', para={})),
    ('Sound the Charge', None, 'a', {'rend': 1}, dict(f='combate', se={'carga': 1}, para={'e': ['KNIGHTS']})),
    ('Deranged Transformation', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Feitiço ativo', para={'um': ['INFANTRY', 'CAVALRY']})),
    ('Excommunication!', None, 'a', {'cortabonus': 1}, dict(q='botao', n='Oração no alvo', para={})),
    ('Charnel Conviction', None, 'd', {'ward': 5}, dict(q='botao', n='Oração ativa', para={})),
    ('The Summerking’s Favour', None, 'a', {'dano': 1}, dict(f='combate', q='botao', n='Oração ativa', para={'e': ['HERO'], 'semnome': ['Nagash, Supreme Lord of the Undead']})),
    # melhorias
    ('Savage Beyond Reason', None, 'a', {'ataques': 2}, dict(f='combate', w='tudo', q='botao', n='Ainda não lutou nesta batalha')),
    ('The Grisly Pennant', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Alvo do portador, se o dado passar', para={})),
    ('The Grisly Pennant', None, 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Atacante escolhido, se o dado passar', para={})),
    ('Fool’s Cap', None, 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Atacante preso ao portador, menos contra ele', para={})),
    ('Ring of Nightmarish Visions', None, 'a', {'md': [4, 4]}, dict(f='combate', q='botao', n='Conta 4 de fúria, 1 dado por ponto', se={'semcarga': 1})),
    ('Ring of Nightmarish Visions', None, 'a', {'md': [4, 3]}, dict(f='combate', q='botao', n='Conta 4 de fúria, 1 dado por ponto', se={'carga': 1})),
    ('Homage and Fealty', None, 'd', {'salvar': 1}, dict(q='botao', n='O par escolhido, um junto do outro', para={'um': ['SERFS', 'KNIGHTS']})),
    ('Defenders of Chivalry', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Com a tua fúria em 7')),
    # Armies of Renown
    ('Make Merry ’Til the Morn', None, 'd', {'ward': 4}, dict(q='botao', n='5.ª ronda, com 2 unidades tuas perto', para={})),
    ('Solarite Flares', None, 'd', {'acerto': -1}, dict(q='botao', n='Feitiço no atacante, com 3+', para={})),
    ('The Knight’s Vow', None, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Se lhe calhar o 6', se={'semcarga': 1}, para={})),
    ('Nightmarish Charge', None, 'd', {'acerto': -1}, dict(f='combate', n='Se fez charge neste turno', se={'alvocarga': 1}, para={})),
    ('Feted Coronet', None, 'd', {'ward': 4}, dict(q='botao', n='Até perderes a primeira unidade')),
]
NC = {
    'Wicked Predator': 'bónus a uma só arma Companion: sem formato',
    'Charnel Feast': 'dano de feitiço',
    'Off with Their Head!': 'mata por Health',
    'Miasma of Madness': 'dano devolvido ao atacante',
    'The Splintered Femur': 'fim de turno',
    'Indulge, My Pretties': 'STRIKE-FIRST e uso de habilidades',
    'Elite Guardians': 'STRIKE-FIRST em troca do ward',
    'The King’s Entreaty': 'só STRIKE-LAST ou INFECTED',
    'Banishing Liturgy': 'ward só contra magia',
    'Like Snapping Hounds': 'fim de turno',
    'Arrest Those Miscreants!': 'só STRIKE-LAST',
    'Shroudcage Fragment': 'só STRIKE-LAST',
    'Rage Runes': 'fim de turno',
    'Predator Knights': 'fim de turno',
    'Tinderbox Charge': 'dano de terreno',
    'A Display of Falconry': 'dano do exército a quem faz charge, não de uma unidade',
    'A Duel, Good Sir!': 'só STRIKE-LAST',
    'Executioner and Enforcer': 'ignora o primeiro ponto de dano: sem formato',
    'Lord of Revelries': 'ignora o primeiro ponto de dano: sem formato',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Stronger in Madness', None, 'd', {'ignorauns': 1}, {}),
    ('Stronger in Madness', None, 'd', {'semhab': 1}, dict(f='combate')),
    ('Lord of Revelries', None, 'd', {'ignorauns': 1}, {}),
    ('Executioner and Enforcer', 'Scourge of Aqshy Royal Decapitator', 'd', {'ignorauns': 1}, dict(q='botao', n='Perto do Decapitator, depois de matar 1 dos seus', para={})),
]
for k in ['Lord of Revelries', 'Executioner and Enforcer']: NC.pop(k, None)

NC.update({'Steward of the Realm': 'terreno da fação: não é um ataque de uma unidade'})
