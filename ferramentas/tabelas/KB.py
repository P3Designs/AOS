D6_2 = [1 / 6, 0] + [1 / 6] * 5
VEZES = [(sum(1 for a in range(1, 7) for b in range(1, 7) if a + b != 7 and a * b == k) + (6 if k == 0 else 0)) / 36 for k in range(37)]  # 2D6 multiplicados, nada com 7
def moedas(k):  # k dados, 1 por cada 4+
    p = [1.0]
    for _ in range(k): p = [(a + b) / 2 for a, b in zip(p + [0], [0] + p)]
    return p + [0] * (12 - k)
VOO = [sum((6 - abs(7 - s)) / 36 * moedas(s)[i] for s in range(2, 13)) for i in range(13)]  # tantos dados como o charge de 2D6
INF = ['Gutrippaz', 'Hobgrot Slittaz', 'Man-skewer Boltboyz', 'Monsta-killaz']
LINHAS = [
    ('Lethal Surprise', None, 'a', {'mortal': D3}, dict(f='combate', t='inv', q='botao', n='Truque feito, no inimigo que fez charge', se={'alvocarga': 1}, para={})),
    ('Venom-Encrusted Weapons', None, 'a', {'crit5': 1}, dict(q='botao', n='Truque feito nesta unidade', para={'e': ['INFANTRY']})),
    ('Meanest Beasts', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(w='comp', para={})),
    # warscrolls
    ('Pick ’Em Off', 'Beast-skewer Killbow', 'a', {'acerto': 1}, dict(f='tiro', q='botao', n='Se não se moveu neste turno')),
    ('Pick ’Em Off', 'Man-skewer Boltboyz', 'a', {'acerto': 1}, dict(f='tiro', q='botao', n='Se não se moveu neste turno')),
    ('Breaka-Harness', 'Breaka-boss on Mirebrute Troggoth', 'a', {'ataques': 4}, dict(f='combate', w='comp', q='botao', n='Custa D3 de dano: conta 4, a média')),
    ('Scare Taktikz', 'Gutrippaz', 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Com 3+, se o atacante não for HERO')),
    ('Kompany Taktikz', 'Hobgrot Slittaboss', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Slittaboss', para={'nome': ['Hobgrot Slittaz']})),
    ('Battle Damage', 'Killaboss on Corpse-rippa Vulcha', 'a', {'fixo': 5}, dict(f='combate', w='Vulcha’s Talons and Beak', se={'fer': 10})),
    ('Vulcha Dive', 'Killaboss on Corpse-rippa Vulcha', 'a', {'mortal': VOO}, INV),
    ('That’s Ours, Ya Gitz!', 'Killaboss on Great Gnashtoof', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Killaboss perto, num objetivo que não controlas', para={})),
    ('Unleash the Stab-Grot!', 'Killaboss with Stab-grot', 'a', {'mortal': D3}, dict(f='combate', q='botao', n='1 vez por batalha, se escolheres o dano')),
    ('Unleash the Stab-Grot!', 'Killaboss with Stab-grot', 'd', {'ward': 5}, dict(f='combate', q='botao', n='1 vez por batalha, se escolheres o ward')),
    ('Keep ’Em in Line', 'Killaboss with Stab-grot', 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Com All-out Attack, perto do Killaboss', para={'e': ['INFANTRY']})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': D6_2}, dict(f='combate', t='inv', se={'carga': 1, 'alvonao': ['MONSTER']})),
    ('Rampaging Destruction', 'Kragnos, the End of Empires', 'a', {'mortal': VEZES}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['MONSTER']})),
    ('Power of Kragnos', 'Murknob with Belcha-banna', 'd', {'ward': 6}, dict(au=1, para={})),
    ('Breath of the Mire-Drakes', 'Murknob with Belcha-banna', 'a', {'mortal': [1 / 6, 13 / 18, 1 / 18, 1 / 18]}, dict(f='combate')),
    ('Just Keep Stabbin’', 'Scourge of Aqshy Killaboss with Stab-grot', 'a', {'md': [4, 3]}, dict(f='combate', q='botao', n='Conta a tua fúria em 4, sem gastar dados')),
    ('Jump ’Em, Ladz, Or Else!', 'Scourge of Aqshy Killaboss with Stab-grot', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Killaboss', para={'nome': ['Gutrippaz', 'Hobgrot Slittaz']})),
    ('Festering Wounds', 'Snatchaboss on Sludgeraker Beast', 'd', {'ferir': -1}, dict(q='botao', n='Inimigo já envenenado no turno anterior, com 2+', para={})),
    ('Bet-Master', 'Swampboss Skumdrekk', 'a', {'ferir': 1}, dict(q='botao', n='Alvo da aposta', para={'nome': ['Swampboss Skumdrekk', 'Hobgrot Slittaz']})),
    ('Kountin’ Krew', 'Swampboss Skumdrekk', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', w='Slitta-knives', q='botao', n='Escolhidos pelo Skumdrekk e perto dele', para={'nome': ['Hobgrot Slittaz']})),
    ('Foul Elixirs', 'Swampcalla Shaman with Pot-grot', 'd', {'salvar': 1}, dict(q='botao', n='Com 2+, no teu turno', para={'e': ['INFANTRY']})),
    # melhorias e feitiços
    ('Egomaniak', None, 'd', {'ward': 4}, dict(se={'aliado': INF})),
    ('Mork’s Eye Pebble', None, 'd', {'ward': 5}, dict(q='botao', n='1 vez por batalha, perto de quem a tem', para={})),
    ('Eye-Biter Ash', None, 'd', {'acerto': -1, 'ferir': -1}, dict(f='combate', q='botao', n='1 vez por batalha, no inimigo escolhido', para={})),
    ('Choking Mist', None, 'd', {'ataques': -1}, dict(q='botao', n='Feitiço no inimigo', para={})),
    ('Mork’s Kunnin’', None, 'd', {'salvar': 1}, dict(q='botao', n='Feitiço ativo', para={})),
    # Armies of Renown
    ('Possessed by the Power of the Waaagh!', None, 'a', {'crit5': 1}, dict(q='botao', n='Com o poder do Waaagh! nesta ronda', para={'e': ['KRULEBOYZ']})),
    ('A Proper Sneak', None, 'd', {'ward': 5}, dict(q='botao', n='1 vez por batalha, perto de quem a tem', para={})),
    ('Da Old One-Two', None, 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', q='botao', n='1 vez por batalha, perto de quem a tem', para={})),
    ('Get Krumpin’!', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='1 vez por batalha, perto de quem a tem', para={})),
    ('Unstoppable Waaagh!-Beats', None, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Oração ativa', para={'e': ['INFANTRY'], 'nao': ['HERO']})),
    ('Crawly Swarm', None, 'd', {'acerto': -1}, dict(f='combate', q='botao', n='Perto de um MONSTER teu que não fez charge', para={})),
    ('Propa Grisly', None, 'a', {'md': [12, 6]}, dict(f='combate', q='botao', n='1 vez por turno, só um MONSTER', para={'nome': ['Breaka-boss on Mirebrute Troggoth']})),
    ('Propa Grisly', None, 'a', {'md': [14, 6]}, dict(f='combate', q='botao', n='1 vez por turno, só um MONSTER', para={'nome': ['Killaboss on Corpse-rippa Vulcha', 'Snatchaboss on Sludgeraker Beast']})),
    ('Propa Grisly', None, 'a', {'md': [15, 6]}, dict(f='combate', q='botao', n='1 vez por turno, só um MONSTER', para={'nome': ['Swampboss Skumdrekk']})),
    ('Grim Diet', None, 'd', {'ward': 5}, {}),
    ('Morkish Mist', None, 'd', {'ward': 5}, dict(q='botao', n='Feitiço ativo', para={'e': ['INFANTRY']})),
]
NC = {
    'Noisy Racket': 'STRIKE-LAST', 'Backstabba': 'fim de turno', 'Slippery Skumbag': 'retirada', 'Tattermask': 'falha com 1 a 3 sem modificar: sem formato', 'Woggly Bogstikk': 'dano na hero phase', 'Quick ’Un': 'charge',
    'Tinderbox Charge': 'dano do terreno, também aos teus', 'Rage Runes': 'fim de turno', 'Da Black Pit': 'dano de feitiço', 'Skewering Bolts': 'Damage passa a 6 contra MONSTER: sem formato',
    'Tear Limb from Limb': 'mata modelos no fim do turno', 'Strangle Hex': 'dano de feitiço', 'Crush to Death': 'mata modelos conforme o Health', 'Mork Sez No!': 'dano ao travar feitiços', 'Toxic Stash': 'destrói conforme o Health', 'Scrap-Bang': 'fim de turno',
    'Avatar of Destruction': 'evita ser destruído', 'The End of Empires': 'charge', 'Bait and Trap': 'STRIKE-LAST', 'Aggravate Wounds': 'fim de turno', 'Da Sneaky Stab-Slab': 'dano devolvido ao atacante',
}

LINHAS += [('Skewering Bolts', 'Beast-skewer Killbow', 'a', {'danofixo': 6}, dict(f='tiro', w='Beast-skewer Bolts', se={'alvo': ['MONSTER']}))]
# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Tattermask', None, 'd', {'minhit': 3}, {}),
]
for k in ['Tattermask']: NC.pop(k, None)
NC.pop('Skewering Bolts', None)

NC.update({'Man Da Tower!': 'terreno da fação: não é um ataque de uma unidade'})
