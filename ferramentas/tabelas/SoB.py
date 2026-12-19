BIG = ['Beast-smasher Mega-Gargant', 'Gatebreaker Mega-Gargant', 'King Brodd', 'Kraken-eater Mega-Gargant', 'Scourge of Aqshy Gatebreaker Mega-Gargant', 'Warstomper Mega-Gargant']
D6_2 = [1 / 6, 0] + [1 / 6] * 5
VEZES = [(sum(1 for a in range(1, 7) for b in range(1, 7) if a + b != 7 and a * b == k) + (6 if k == 0 else 0)) / 36 for k in range(37)]  # 2D6 multiplicados, nada com 7
LINHAS = [
    ('Argy Bargy', None, 'a', {'mortal': D3_2}, dict(f='combate', t='inv', q='botao', n='1 vez por turno, se escolheres o dano', para={'um': ['BIG', 'LITTLE']})),
    ('Wrathful Rampage', None, 'a', {'mortal': D3_2}, dict(f='combate', q='botao', n='1 vez por turno, se escolheres o dano', para={})),
    ('Arrogant Big ’Uns', None, 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Na 1.ª ronda, se não fez charge', para={'um': ['BIG', 'LITTLE']})),
    # warscrolls
    ('Leader of the Pack', 'Beast-smasher Mega-Gargant', 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='Com 3+, escolhida pelo Beast-smasher', para={'semnome': ['Beast-smasher Mega-Gargant']})),
    ('Rip It Up and Chuck It', 'Gatebreaker Mega-Gargant', 'a', {'ataques': 1}, dict(f='tiro', q='botao', n='Com 3+, junto a um terreno', para={'nome': ['Gatebreaker Mega-Gargant', 'Scourge of Aqshy Gatebreaker Mega-Gargant']})),
    ('Rip It Up and Chuck It', 'Gatebreaker Mega-Gargant', 'a', {'ataques': 1}, dict(f='tiro', q='botao', n='Com 3+, junto a um terreno', para={'e': ['LITTLE']})),
    ('Primal Reckoning', 'Gatebreaker Mega-Gargant', 'a', {'ataques': 2}, dict(f='combate', w='Fortcrusha Flail: Crushing Blow', q='botao', n='1 vez por batalha: conta 2 unidades tuas mortas')),
    ('Power of Behemat', 'King Brodd', 'a', {'rend': 1}, dict(f='combate', q='botao', n='Oração do King Brodd', para={'e': ['MONSTER']})),
    ('Court of Creepers', 'King Brodd', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Com 3+, no inimigo escolhido', se={'alvo': ['HERO', 'MONSTER']})),
    ('Set ’Em Up, Then Knock ’Em Down', 'King Brodd', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Alvo do King Brodd, com 2+ gigantes no combate', para={})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': D6_2}, dict(f='combate', t='inv', se={'carga': 1, 'alvonao': ['MONSTER']})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': VEZES}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['MONSTER']})),
    ('Get Orf Me Land!', 'Kraken-eater Mega-Gargant', 'a', {'ataques': 2}, dict(f='combate', w='Almighty Stomp', q='botao', n='Se não está no seu tesouro')),
    ('Creepy Cantrips', 'Ma Maegran, Chooser Of The Mighty', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Feitiço da Ma Maegran', para={'e': ['MONSTER']})),
    ('Shepherdess', 'Ma Maegran, Chooser Of The Mighty', 'a', {'dano': 1}, dict(f='combate', w='comp', q='botao', n='Escolhidos pela Ma Maegran, já em combate', para={'nome': ['Ancient Ghyrochs']})),
    ('Bet You Can’t...', 'Mancrusher Gargant', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Aposta de matar, com HERO ou MONSTER no combate')),
    ('Excitable Followers', 'Mancrusher Gargant', 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Perto de um HERO teu; o 2.º golpe é no fim')),
    ('Drop, Toss Or Roll', 'Rock-hurlers', 'a', {'acerto': 1}, dict(f='tiro', q='botao', n='Se escolheres Roll')),
    ('It’s Goin’ Down', 'Scourge of Aqshy Gatebreaker Mega-Gargant', 'a', {'fixo': 'D6'}, dict(f='tiro', w='Hurled Boulder', q='botao', n='1 vez por batalha, junto a um terreno')),
    ('Statue Tossing', 'Scourge of Aqshy Mancrusher Gargant', 'a', {'danofixo': 3, 'ataques': 6}, dict(f='tiro', w='Throwin’ Rocks', q='botao', n='A gastar 3 dados de fúria')),
    ('Almightier Stompin’', 'Warstomper Mega-Gargant', 'a', {'ataquesd': 'D3'}, dict(f='combate', w='Almighty Stomp', se={'carga': 1})),
    # melhorias
    ('Brute of Brutes', None, 'a', {'semneg': 1}, dict(f='combate')),
    ('One-Hit Wonder', None, 'a', {'mortal': dist('4D6')}, dict(f='combate', q='botao', n='1 vez por batalha, com 6+')),
    ('Krakenskin Sandals', None, 'a', {'ataques': 1, 'rend': 1, 'dano': 1}, dict(f='combate', w='Almighty Stomp')),
    ('Enchanted Portcullis', None, 'd', {'ignora': 1}, dict(f='tiro')),
    ('Mantle of the Wood-Kings', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='A lutar com 2 ou mais unidades inimigas', se={'carga': 1})),
    ('Battered Shrimp', None, 'a', {'mortal': [.5 ** (k + 1) for k in range(15)] + [.5 ** 15]}, dict(f='combate', se={'alvo': ['HERO'], 'alvonao': ['MONSTER']})),
    ('Colossal Slam', None, 'a', {'mortal': com(3, 'D3')}, dict(f='combate', se={'alvo': ['MONSTER', 'WAR MACHINE']})),
    ('Up For It', None, 'a', {'hab': 'Charge (+1 Damage)'}, CARGA),
    ('Always on Guard', None, 'd', {'ward': 5}, dict(se={'aliado': BIG})),
    # feitiços e orações
    ('Pipsqueak Curse', None, 'd', {'ferir': -1}, dict(q='botao', n='Feitiço no inimigo', para={})),
    ('Thornfang’s Wrath', None, 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', q='botao', n='Feitiço ativo', para={'e': ['MONSTER']})),
    ('Rock Bottom', None, 'd', {'ward': 5}, dict(q='botao', n='Oração ativa', para={})),
    ('Behemat’s Vengeance', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Oração ativa', para={'e': ['MONSTER']})),
    # Armies of Renown
    ('The World Titan’s Prophet', None, 'd', {'ward': 5}, dict(q='botao', n='Com outra unidade tua perto', para={'nome': ['King Brodd']})),
    ('Double Stomp', None, 'a', {'ataques': 4}, dict(f='combate', w='Almighty Stomp', q='botao', n='1 vez por turno, com 3+: conta 4', para={'e': ['BIG']})),
    ('Smash It All to Bits', None, 'a', {'mortal': [1 / 3, 0, 0] + [1 / 6] * 4}, dict(f='tiro', q='botao', n='1 vez por turno, junto a um terreno', para={'e': ['BIG']})),
    ('High Expectations', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Oração ativa', para={})),
    ('I’ve Heard She Can...', None, 'a', {'ataques': 1}, dict(q='botao', n='Escolhida pela Ma Maegran para crescer', para={'semnome': ['Ma Maegran, Chooser Of The Mighty']})),
    ('Don’t Let Nuffin’ Happen to Her!', None, 'd', {'ward': 5}, dict(q='botao', n='Com outra unidade LITTLE perto', para={'nome': ['Ma Maegran, Chooser Of The Mighty']})),
    ('Don’t Let Nuffin’ Happen to Her!', None, 'a', {'semneg': 1}, dict(f='combate', q='botao', n='Perto da Ma Maegran', para={'e': ['LITTLE'], 'semnome': ['Ma Maegran, Chooser Of The Mighty']})),
    ('A Shepherd’s Watchful Eye', None, 'd', {'ward': 6}, dict(q='botao', n='Feitiço ativo', para={})),
    ('Sic ’Em!', None, 'a', {'dano': 1}, dict(f='combate', w='tudo', q='botao', n='Feitiço ativo', para={})),
    ('Stomp! Stomp! Stomp! Stomp!', None, 'a', {'mortal': dist(3)}, dict(f='combate', q='botao', n='1 vez por turno, com 5+', para={})),
    ('Grab Those Rocks and Chuck ’Em!', None, 'a', {'ataques': 1}, dict(f='tiro', q='botao', n='1 vez por batalha', para={'e': ['LITTLE']})),
    ('Gettin’ Stuck in', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Escolhida neste turno', para={'e': ['BIG']})),
    ('Gettin’ Stuck in', None, 'a', {'dano': 1}, dict(f='combate', q='botao', n='Escolhida neste turno (só 1 miniatura)', para={'nome': ['Mancrusher Gargant', 'Scourge of Aqshy Mancrusher Gargant']})),
    ('Absolutely Fuming', None, 'a', {'ataques': 2}, dict(f='combate', w='Almighty Stomp', q='botao', n='Se não lutou no turno anterior')),
    ('Sparky Shield', None, 'd', {'ward': 6}, dict(f='tiro', para={})),
    ('Carefully Watched', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta em conjunto com a unidade BIG ou LITTLE', para={'um': ['BIG', 'LITTLE']})),
]
NC = {
    'Take a Run at It': 'dano na fase de movimento', 'The Big One': 'dano no fim do turno', 'Unreasonable Tyrant': 'charge',
    'Massive Stuffin’ Sack': 'mata modelos conforme o Health', 'Protecty Bits': 'ignora o 1.º ponto de dano: sem formato',
    'Hammer Throw': 'dano ao lançar outra unidade, depende da posição', 'Windmill Walloping': 'dados conforme o Health do alvo: sem formato',
    'Tinderbox Charge': 'dano do terreno, também aos teus', 'Rage Runes': 'fim de turno', 'The Terrible Toes': 'dano de oração', 'Vocal Tectonics': 'STRIKE-LAST',
    'World Titan’s Stride': 'dano de oração e movimento', 'Primal Aura': '−1 ao ward do alvo: sem formato', 'Avatar of Destruction': 'evita ser destruído', 'The End of Empires': 'charge',
    'Greedy Show-Offs': 'charge', 'Chooser of the Mighty': 'dano mortal por cada 6 a ferir: sem formato', 'Timberrrrr!': 'dano ao morrer', 'Watch This!': 'dano conforme o Save do alvo: sem formato',
    'Lucky Shiny Hat': 'ward só contra feitiços, orações e manifestações', 'Oi! Gerroff!': 'STRIKE-FIRST', 'Summon the Herd': 'fim de turno', 'Get in There, You Runts!': 'charge',
    'Stompin’ About': 'dano na fase de movimento', 'Eager for the Fight': 'charge',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Protecty Bits', None, 'd', {'ignorauns': 1}, {}),
    ('Primal Aura', 'Beast-smasher Mega-Gargant', 'a', {'desward': 1}, dict(f='combate', q='botao', n='Com 3+')),
]
for k in ['Protecty Bits', 'Primal Aura']: NC.pop(k, None)
