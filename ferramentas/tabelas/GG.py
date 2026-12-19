D6_2 = [1 / 6, 0] + [1 / 6] * 5
VEZES = [(sum(1 for a in range(1, 7) for b in range(1, 7) if a + b != 7 and a * b == k) + (6 if k == 0 else 0)) / 36 for k in range(37)]  # 2D6 multiplicados, nada com 7
TR, SQ, MC, GM = 'TROGGOTH', 'SQUIG', 'MOONCLAN', 'GITMOB'
HG = 'Huge Fang-filled Gobs'  # os Manglers têm outra arma Companion; nas outras SQUIG a única é o Fang-filled Gob
PQ, GR = {'e': [SQ], 'nao': ['MONSTER']}, {'e': [SQ, 'MONSTER']}
LINHAS = [
    ('Under the Light of the Bad Moon', None, 'a', {'crit5': 1}, dict(f='combate', w='tudo', q='botao', n='Lua em Cacklin’ ou Grinnin’', para={'e': ['SPIDERFANG']})),
    ('Under the Light of the Bad Moon', None, 'd', {'menosrend': 1}, dict(f='combate', q='botao', n='Lua em Grinnin’ ou Scowlin’', para={'e': [TR]})),
    ('Bouncing Fury', None, 'a', {'ataques': 1}, dict(f='combate', w='comp', se={'carga': 1}, para=PQ)),
    ('Bouncing Fury', None, 'a', {'ataques': 1}, dict(f='combate', w=HG, se={'carga': 1}, para=GR)),
    # warscrolls
    ('Voracious Predator', 'Arachnarok Spider with Spiderfang Warparty', 'a', {'mortal': D3_2}, dict(f='combate', t='inv')),
    ('Boing! Smash!', 'Boingrot Bounderz', 'a', {'mdmini': [1, 4]}, INV),
    ('Shepherd of Destruction', 'Dankhold Troggboss', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Com 4+, perto do Troggboss', para={'e': [TR]})),
    ('Wade and Smash', 'Dankhold Troggoth', 'a', {'mortal': D3_2}, dict(f='combate')),
    ('Da Frazzlefangz', 'Droggz Da Sunchompa', 'd', {'acerto': -1}, dict(f='combate')),
    ('Da Frazzlefangz', 'Droggz Da Sunchompa', 'd', {'acerto': -1}, dict(q='botao', n='Atacante perto do Droggz', para={'semnome': ['Droggz Da Sunchompa']})),
    ('Noxious Vomit', 'Fellwater Troggoths', 'a', {'desalva': 1, 'cortabonus': 1}, dict(q='botao', n='Alvo já ferido pelo vómito', para={})),
    ('Frazzlemist', 'Frazzlegit Shaman on War-Wheela', 'a', {'mortal': D3_2}, dict(f='tiro')),
    ('Hallucinogenic Fungus Brews', 'Gobbapalooza', 'd', {'ward': 5}, dict(q='botao', n='Conta 5+, o da 2.ª ronda (4+ na 1.ª, 6+ depois)')),
    ('Gobbapalooza Know-Wotz', 'Gobbapalooza', 'a', {'rend': 1}, dict(q='botao', n='Com 3+, se escolheres os venenos', para={})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': D6_2}, dict(f='combate', t='inv', se={'carga': 1, 'alvonao': ['MONSTER']})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': VEZES}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['MONSTER']})),
    ('I’m Da Boss', 'Loonboss', 'a', {'ferir': 1}, dict(q='botao', n='Com 2+, escolhidos pelo Loonboss', para={'nome': ['Moonclan Stabbas']})),
    ('Let’s Get Bouncin’!', 'Loonboss on Giant Cave Squig', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Loonboss', para={'e': [MC, 'CAVALRY'], 'nao': ['HERO']})),
    ('Squig Rage', 'Loonboss on Mangler Squigs', 'a', {'fixo': 6}, dict(f='combate', w=HG, se={'fer': 10})),
    ('Squig Rage', 'Mangler Squigs', 'a', {'fixo': 6}, dict(f='combate', w=HG, se={'fer': 10})),
    ('Ker-Splat!', 'Loonboss on Mangler Squigs', 'a', {'mdalvo': [10, 4]}, INV),
    ('Bite Da Moon!', 'Loonboss on Mangler Squigs', 'a', {'acerto': 1}, dict(f='combate', w='comp', q='botao', n='1 vez por batalha, perto do Loonboss', para=PQ)),
    ('Bite Da Moon!', 'Loonboss on Mangler Squigs', 'a', {'acerto': 1}, dict(f='combate', w=HG, q='botao', n='1 vez por batalha, perto do Loonboss', para=GR)),
    ('Netters', 'Moonclan Shootas', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Com 3+, inimigo preso nas redes', se={'atac': ['INFANTRY']}, para={})),
    ('Netters', 'Moonclan Stabbas', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Com 3+, inimigo preso nas redes', se={'atac': ['INFANTRY']}, para={})),
    # 6+ com 1 miniatura, 5+ com 2, 4+ com 3: cada linha junta 1/6 por dado
    ('Slice and Soar', 'Scourge of Aqshy Sunsteala Wheelas', 'a', {'mdalvo': [60, 6]}, dict(f='combate', se={'carga': 1})),
    ('Slice and Soar', 'Scourge of Aqshy Sunsteala Wheelas', 'a', {'mdalvo': [60, 6]}, dict(f='combate', se={'carga': 1, 'mini': 2})),
    ('Slice and Soar', 'Scourge of Aqshy Sunsteala Wheelas', 'a', {'mdalvo': [60, 6]}, dict(f='combate', se={'carga': 1, 'mini': 3})),
    ('Scuttling Terror', 'Skitterstrand Arachnarok', 'a', {'mortal': D3}, dict(f='combate', q='botao', n='Com 3+, se passou por cima do alvo', se={'carga': 1, 'alvo': ['INFANTRY']})),
    ('Vicious Snarls and Great Howls', 'Snarlboss', 'a', {'ataques': 1}, dict(f='combate', w='comp', se={'carga': 1})),
    ('Vicious Snarls and Great Howls', 'Snarlboss', 'a', {'ataques': 1}, dict(f='combate', w='comp', q='botao', n='Perto do Snarlboss, se ele fez charge', para={'e': [GM, 'CAVALRY'], 'semnome': ['Snarlboss']})),
    ('Da Glare of Frazzlegit', 'Snarlboss on War-Wheela', 'd', {'acerto': -1}, dict(q='botao', n='1 vez por batalha: atacante a lutar com Wheelas', para={})),
    ('Looncap Mushrooms', 'Sneaky Snufflers', 'd', {'ward': 5}, dict(q='botao', n='Com 3+, escolhida pelos Snufflers', para={'e': [MC]})),
    ('Looncap Mushrooms', 'Sneaky Snufflers', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Com 6+, escolhida pelos Snufflers', para={'e': [MC]})),
    ('Puffshroom Frenzy', 'Sporesplatta Fanatics', 'a', {'ataques': 1}, dict(f='combate', au=1, para={'e': [MC], 'semnome': ['Sporesplatta Fanatics']})),
    ('Puffshroom Frenzy', 'Sporesplatta Fanatics', 'd', {'ataques': -1}, dict(f='combate')),
    ('Puffshroom Frenzy', 'Sporesplatta Fanatics', 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Atacante também a lutar com os Sporesplatta', para={'semnome': ['Sporesplatta Fanatics']})),
    ('Feedin’ Time', 'Squigboss with Gnasha-Squig', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', w='comp', q='botao', n='Com 2+, escolhida pelo Squigboss', para=PQ)),
    ('Feedin’ Time', 'Squigboss with Gnasha-Squig', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', w=HG, q='botao', n='Com 2+, escolhida pelo Squigboss', para=GR)),
    ('Malfunctioning Leystone', 'Trugg, the Troggoth King', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Com a runa de Ghur (um 2), perto do Trugg', para={'e': [TR]})),
    ('Malfunctioning Leystone', 'Trugg, the Troggoth King', 'd', {'ward': 5}, dict(q='botao', n='Com a runa de Chamon (um 6)')),
    ('Malfunctioning Leystone', 'Trugg, the Troggoth King', 'd', {'acerto': -1}, dict(f='tiro', q='botao', n='Com a runa de Ulgu (um 5), perto do Trugg', para={'e': [TR], 'semnome': ['Trugg, the Troggoth King']})),
    ('I Got Dis, Boss', 'Wolfgit Retinue', 'd', {'ward': 5}, dict(se={'aliado': ['Snarlboss']})),
    ('I Got Dis, Boss', 'Wolfgit Retinue', 'd', {'ward': 5}, dict(au=1, para={'nome': ['Snarlboss']})),
    # melhorias e feitiços
    ('The Clammy Cowl', None, 'd', {'acerto': -1}, {}),
    ('Glitzy Bitz Rolla', None, 'a', {'ferir': 1}, dict(q='botao', n='Gasta 1 dado de fúria (não serve a TROGGOTH)')),
    ('Bright Fright', None, 'd', {'ferir': -1}, dict(q='botao', n='Inimigo no objetivo do feitiço', para={})),
    # Armies of Renown
    ('Da King’s Guards', None, 'd', {'ward': 4}, dict(q='botao', n='Com TROGGOTH teus perto', para={'e': ['HERO']})),
    ('Moonhoned Shiv', None, 'a', {'ataques': 1}, dict(f='combate', w='melhor')),
    ('Loonstone Medallion', None, 'd', {'ward': 6}, {}),
    ('Plucky Git', None, 'd', {'ward': 6}, dict(q='botao', n='Perto do dono do artefacto, se ele está ileso', para={})),
    ('Glareface’s Grin', None, 'a', {'mortal': D3_2}, dict(f='tiro', q='botao', n='1 vez por batalha')),
    ('Frazzleblast', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='Feitiço ativo', para={})),
    ('Moon-Toughened Hide', None, 'd', {'menosrend': 1}, dict(f='combate', q='botao', n='Nas rondas 2 e 3', para={})),
    ('Loonstone Teef', None, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='1 vez por batalha')),
]
NC = {
    'Spreading Loonacy': 'dano no fim do turno', 'Git and Run': 'dano na fase de movimento', 'Fight Another Day': 'retirada', 'Backstabber’s Blade': 'fim de turno',
    'Leering Gitshield': 'dano devolvido ao atacante', 'Tinderbox Charge': 'dano do terreno, também aos teus', 'Rage Runes': 'fim de turno', 'Spore Maws': 'dano de feitiço', 'Gaze of Glareface': 'movimento',
    'Beast-Binding Webbing': '−1 Attacks só nas Companion do atacante: sem formato', 'Shoddy Wing-Like Gizmos': 'reroll', 'Avatar of Destruction': 'evita ser destruído', 'The End of Empires': 'charge',
    'Watch Out!': 'dano ao morrer', 'Whirling Death': 'STRIKE-FIRST', '’Neh Neh Na-Neh Neh! Can’t Catch Me!’': 'charge', 'Gut-Wrenching Stench': 'STRIKE-LAST', 'Fangz of Da Bad Moon': 'dano de feitiço',
    'Boss Snarlfang': 'charge', 'Frazzlegit’s Flame Stream': 'dano na fase de movimento', 'Frazzleburned Scrap': 'STRIKE-FIRST', 'Squigs Gone Wild': 'dano devolvido ao atacante', 'Boing! Boing! Boing!': 'dano na fase de movimento',
    'Careening Destruction': 'dano na fase de movimento', 'Crushing Grip': 'mata modelos conforme o Health', 'Ensnaring Webbing': 'STRIKE-LAST', 'Glarejester': 'movimento', 'Wotnot of Prestige': 'fim de turno',
    'Da Loonking’s Command': 'só mexe no champion: sem formato', 'Stick ’Em and Run': 'dano ao retirar', 'Crunchy Shinies': 'charge',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Right Gitz in Da Right Place', None, 'a', {'hab': 'Anti-HERO (+1 Rend)'}, dict(q='botao', n='Feitiço ativo', para={})),
]
