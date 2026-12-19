EID = ['Eidolon of Mathlann, Aspect of the Sea', 'Eidolon of Mathlann, Aspect of the Storm']
LINHAS = [
    ('Bloodthirsty Predators', 'Akhelian Allopex', 'a', {'ataques': 1}, dict(f='combate', w='comp', q='botao', n='Perto de inimigos com dano ou que perderam modelos')),  # só tem uma arma Companion
    ('Galv-Shields', 'Akhelian Ishlaen Guard', 'd', {'ward': 5}, dict(n='Se fez charge neste turno', se={'alvocarga': 1})),  # no lado d, alvocarga é a própria unidade
    ('Biovoltaic Barrier', 'Akhelian Ishlaen Guard', 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Inimigo escolhido pelos Ishlaen, com 3+', para={})),
    ('Wave Rider', 'Akhelian King', 'a', {'mortal': [0, 0, 1 / 2, 1 / 2]}, dict(f='combate', t='inv', q='botao', n='Com 2+ no D3', se={'carga': 1})),
    ('Wave Rider', 'Akhelian King', 'a', {'rend': 1}, dict(f='combate', w='Akhelian Royal Weapons', q='botao', n='Com 2+ no D3', se={'carga': 1})),
    ('Crest of the Wave', 'Akhelian King', 'a', {'rend': 1}, dict(f='combate', q='botao', n='Alvo em combate com o King, que fez charge', para={'semnome': ['Akhelian King']})),
    ('Void Drum', 'Akhelian Leviadon', 'd', {'ward': 5}, dict(au=1, para={})),
    ('Crushing Charge', 'Akhelian Leviadon', 'a', {'mortal': [1 / 3, 0, 0] + [1 / 6] * 4}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['INFANTRY']})),
    ('Crushing Charge', 'Akhelian Leviadon', 'a', {'mortal': [1 / 6, 4 / 6, 0, 1 / 6]}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['INFANTRY'], 'alvomini': 11})),  # o que o +1 no dado acrescenta em média
    ('Biovoltaic Blast', 'Akhelian Morrsarr Guard', 'a', {'mdmini': [1, 3]}, INV),
    ('Akhelian Insights', 'Akhelian Thrallmaster', 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', au=1, para={'e': ['NAMARTI']})),
    ('Tsunami of Terror', 'Eidolon of Mathlann, Aspect of the Sea', 'a', {'desalva': 1}, dict(f='combate', q='botao', n='Feitiço do Eidolon no alvo', para={})),
    ('Drench with Hate', 'Eidolon of Mathlann, Aspect of the Storm', 'a', {'ferir': 1}, dict(f='combate', au=1, para={})),
    ('Storm of Blades', 'Ikon of the Storm', 'a', {'golpes': 2}, dict(f='combate', q='botao', n='1 vez por batalha')),
    ('Empowered by Memory', 'Lotann, Warden of the Soul Ledgers', 'a', {'crit': 'Crit (Auto-wound)'}, dict(f='combate', q='botao', n='Feitiço do Lotann ativo', para={})),
    ('Siren Song of the Abyss', 'Mathaela, Oracle of the Abyss', 'a', {'ataques': 1}, dict(f='combate', w='comp', q='botao', n='Escolhida pela Mathaela (até 3)', para={})),
    ('Sweeping Blows', 'Namarti Thralls', 'd', {'ferir': -1}, dict(f='combate', q='botao', n='Inimigo que já sofreu dano dos Thralls neste turno', para={})),
    ('Master of the Ethersea', 'Scourge of Aqshy Isharann Tidecaster', 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', w='melhor', q='botao', n='Opção Torrent of Blows (3+ se não é Namarti)', para={})),
    ('Master of the Ethersea', 'Scourge of Aqshy Isharann Tidecaster', 'd', {'ward': 5}, dict(q='botao', n='Opção Protection of the Waves, junto ao Tidecaster', para={})),
    ('Merciless Hunters', 'Scourge of Aqshy Namarti Reavers', 'a', {'cortabonus': 1}, dict(v='save', g='reavers', q='botao', n='Alvo já atingido pelos Reavers; sem mortes, com 3+', para={})),
    ('First among Akhelians', 'Volturnos, High King of the Deep', 'a', {'acerto': 1}, dict(f='combate', au=1, para={'e': ['AKHELIAN'], 'semnome': ['Volturnos, High King of the Deep']})),
    ('Supreme Lord of Tides', 'Volturnos, High King of the Deep', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='1 vez por batalha, até 3 unidades', para={'semnome': ['Volturnos, High King of the Deep']})),
    # regras da fação e formações
    ('Twin Tides', None, 'a', {'ataques': 1}, dict(q='botao', n='Ataca logo a seguir a uma unidade Akhelian', para={'e': ['NAMARTI']})),
    ('Concealing Tide', None, 'd', {'acerto': -1}, dict(q='botao', n='Maré desta ronda, se não fez charge', para={})),
    ('Inexorable Tide', None, 'd', {'menosrend': 1}, dict(q='botao', n='Maré desta ronda', para={})),
    ('Storm\'s Wrath', None, 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', q='botao', n='Maré deste turno', para={})),
    ('Ferocious Predators', None, 'a', {'acerto': 1}, dict(f='combate', w='comp', para={'e': ['AKHELIAN']})),
    # melhorias
    ('Hunter of Souls', None, 'a', {'hab': 'Anti-CAVALRY (+1 Rend)'}, dict(v='CAVALRY', g='almas', f='combate', q='botao', n='Tipo escolhido para a batalha')),
    ('Hunter of Souls', None, 'a', {'hab': 'Anti-INFANTRY (+1 Rend)'}, dict(v='INFANTRY', g='almas', f='combate', q='botao', n='Tipo escolhido para a batalha')),
    ('Hunter of Souls', None, 'a', {'hab': 'Anti-MONSTER (+1 Rend)'}, dict(v='MONSTER', g='almas', f='combate', q='botao', n='Tipo escolhido para a batalha')),
    ('Adherent of Kir-Nadarr', None, 'a', {'semneg': 1}, dict(f='combate', q='botao', n='Alvo escolhido: gasta 1 rage dice, ou com 3+', para={})),
    ('Armour of the Cythai', None, 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Atacante junto ao portador, se este não fez charge', para={})),
    ('Ironshell Barnacles', None, 'd', {'menosdano': 1}, dict(n='INFANTRY: −1 Damage. CAVALRY: −1 Rend', se={'alvo': ['INFANTRY']})),  # no lado d, alvo é a própria unidade
    ('Ironshell Barnacles', None, 'd', {'menosrend': 1}, dict(n='INFANTRY: −1 Damage. CAVALRY: −1 Rend', se={'alvo': ['CAVALRY']})),
    # Armies of Renown
    ('Crest of the Ionrach', None, 'd', {'ward': 6}, {}),
    ('Void Chill Darkness', None, 'd', {'acerto': -1}, dict(n='Se fez charge neste turno', se={'alvocarga': 1})),
    ('Deep Connection', None, 'a', {'semcomp': 1}, {}),
    ('Call Forth the Tsunami', None, 'a', {'mortal': D3}, dict(f='combate', q='botao', n='1 vez por batalha, no turno em que aparece', para={'nome': EID})),
    ('Wrath of the Mathlann', None, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Se for o Rampage escolhido', para={'nome': EID})),
]
NC = {
    'Sea’s Embrace': 'STRIKE-FIRST',
    'Surge Forward': 'rerolls',
    'Form of the Fangmora': 'os ataques só acertam com 4+ no dado: não cabe no formato',
    'Cursed Lineage': 'dano mortal no fim do turno',
    'Aqshian Sea Nettles': 'ordem de combate e escolha de alvos',
    'Tinderbox Charge': 'dano mortal à volta de um terreno',
    'Rage Runes': 'ataques extra no fim do turno',
    'Counter-Current': 'charge',
    'Pressure of the Deep': 'dano mortal de feitiço',
    'Crashing Upon the Foe': 'retirada e charge',
    'Pulled Into the Depths': 'STRIKE-LAST',
    'Whirlpool’s Fury': 'retirada',
    'Hangman’s Knot': 'mata de uma vez pelo Health',
    'Master of the Ethersea': 'visibilidade ao tiro, charge ou dano mortal em retiradas',
    'Crushing Pressure': 'dano mortal de feitiço',
    'Cealith, the High King’s Shield': 'ward só contra dano mortal de feitiços e orações',
    'The Last Living Cythai': 'STRIKE-FIRST',
    'The Shield of Ulchiss': 'retirada',
    'The Sword of Gwynnar': 'STRIKE-FIRST',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Guardians of the Deep', None, 'd', {'salvar': 1}, dict(q='botao', n='Perto do Gloomtide Shipwreck', para={'um': ['INFANTRY', 'CAVALRY']})),
    ('Form of the Fangmora', None, 'd', {'minhit': 3}, {}),
    ('Merciless Hunters', 'Scourge of Aqshy Namarti Reavers', 'a', {'desward': 1}, dict(v='ward', g='reavers', q='botao', n='Alvo já atingido pelos Reavers; sem mortes, com 3+', para={})),
]
for k in ['Form of the Fangmora']: NC.pop(k, None)

NC.update({'Rise from the Depths': 'terreno da fação: não é um ataque de uma unidade', 'Phantasmal Ruin': 'terreno da fação: não é um ataque de uma unidade'})
