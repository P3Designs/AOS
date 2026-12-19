ARC = ['Jade Obelisk', 'Kairic Acolytes', 'Tzaangors', 'Tzaangor Enlightened', 'Tzaangor Enlightened on Foot', 'Tzaangor Skyfires']
LINHAS = [
    ('Cometh the Hour', None, 'a', {'ataques': 1}, dict(f='combate', se={'carga': 1}, q='botao', n='Com charge roll de 9+', para={})),
    ('Shield of Fate', None, 'd', {'ward': 5, 'acerto': -1}, dict(q='botao', n='Feitiço ativo', para={})),
    ('Bolt of Tzeentch', None, 'd', {'ferir': -1}, dict(q='botao', n='Inimigo atingido por este feitiço', para={})),
    ('Cloaked in Wyrdflame', None, 'd', {'ferir': -1}, {}),
    # unidades
    ('Fiery Death from Above', 'Burning Chariot of Tzeentch', 'a', {'mortal': D3_2}, INV),
    ('Armour-Bane Curse', 'Curseling, Eye of Tzeentch', 'a', {'desalva': 1}, dict(f='combate', q='botao', n='Feitiço do Curseling no alvo', para={})),
    ('Heart of the Inferno', 'Exalted Flamer of Tzeentch', 'a', {'ferir': 1}, dict(f='tiro', q='botao', n='Escolhidos pelo Exalted Flamer', para={'nome': ['Flamers of Tzeentch']})),
    ('Unnatural Heat', 'Exalted Flamer of Tzeentch', 'a', {'desalva': 1}, dict(q='botao', n='Alvo do tiro do Exalted Flamer: 5+, soma o dano', para={})),
    ('Spread the Inferno', 'Fateskimmer, Herald of Tzeentch on Burning Chariot', 'a', {'crit': 'Crit (2 Hits)'}, dict(w='comp', au=1, para={})),
    ('Silver Monoliths', 'Jade Obelisk', 'd', {'menosrend': 1}, dict(q='botao', n='Perto de um Argent Shard')),
    ('Locus of Impossibility', 'Lord of Change', 'd', {'acerto': -1}, dict(au=1, para={'e': ['DAEMON']})),
    ('Imbued with Arcane Fire', 'Magister', 'a', {'crit': 'Crit (Mortal)'}, dict(f='combate', q='botao', n='Escolhida pelo Magister', para={'e': ['ARCANITE']})),
    ('Fates Converge', 'Magister on Disc of Tzeentch', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Com 6+ fate points', para={'e': ['ARCANITE']})),
    ('Soul-Deep Devotion', 'Scourge of Aqshy Ogroid Thaumaturge', 'd', {'ward': 4}, dict(se={'aliado': ARC})),
    ('Imperilling Slashes', 'Scourge of Aqshy Screamers of Tzeentch', 'a', {'desalva': 1}, CARGA),
    ('Imperilling Slashes', 'Scourge of Aqshy Screamers of Tzeentch', 'a', {'desalva': 1}, dict(f='combate', q='botao', n='Alvo do charge das Screamers', para={'semnome': ['Scourge of Aqshy Screamers of Tzeentch']})),
    ('All Too Predictable', 'Tzaangor Enlightened', 'a', {'crit': 'Crit (2 Hits)'}, dict(f='combate', w='Tzeentchian Spear and Vicious Beak', se={'carga': 1}, q='botao', n='Se escolheres Crit (2 Hits)')),
    ('Vicious Protectors', 'Tzaangor Enlightened on Foot', 'a', {'acerto': 1}, dict(f='combate', se={'aliado': ['Curseling, Eye of Tzeentch', 'Fatemaster', 'Magister', 'Magister on Disc of Tzeentch', 'Ogroid Thaumaturge', 'Scourge of Aqshy Ogroid Thaumaturge', 'Tzaangor Shaman']})),
    ('Vicious Protectors', 'Tzaangor Enlightened on Foot', 'd', {'acerto': -1}, dict(f='combate', au=1, para={'e': ['ARCANITE', 'HERO']})),
    ('Guided by the Future', 'Tzaangor Skyfires', 'a', {'semneg': 1}, dict(f='tiro')),
    ('Destined Quarry', 'Tzaangor Skyfires', 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Alvo ferido pelo tiro dos Skyfires', para={'e': ['WARFLOCK']})),
    ('Eldritch Raiders', 'Tzaangors', 'a', {'ferir': 1}, dict(q='botao', n='No território inimigo')),
    # Armies of Renown
    ('Eldritch Strength', None, 'a', {'ferir': 1}, dict(q='botao', n='Feitiço ativo', para={})),
    ('Ninefold Blessings', None, 'd', {'ward': 5}, dict(q='botao', n='Com os destiny dice a somar 9', para={})),
    ('Ninefold Blessings', None, 'a', {'desalva': 1}, dict(q='botao', n='Com os destiny dice a somar 9', para={})),
]
NC = {
    'Rage Runes': 'ataque extra no fim do turno, com dados de fúria',
    'Tinderbox Charge': 'dano à volta de um Place of Power',
    'Whispers of Treachery': 'dano de feitiço',
    'Infernal Gateway': 'dano de feitiço',
    'Lunatic Demise': 'dano devolvido quando morrem modelos',
    'Arcane Imprisonment': 'destrói conforme o Health',
    'Fateweaver’s Gift': 'dano de feitiço ou recurso',
    'Master of Destiny': 'troca um dado por ronda',
    'Fateful Reverse': 'STRIKE-FIRST e anula Charge (+1 Damage), sem formato',
    'Transformed to Spawn': 'dano de feitiço',
    'Drawn to Magic': 'só contra manifestations',
    'Lingering Burns': 'dano no fim do turno',
    'Vision of Defiant Supremacy': 'STRIKE-FIRST',
    'Destined to Serve': 'gasta fate points para tirar dano, sem formato',
    'Masters of Destiny': 'troca dados',
}

# formatos juntos depois: terrenos, primeiro ponto de dano, ward do alvo, hits que falham, habilidades das armas
LINHAS += [
    ('Weapon Curse', 'Changecaster, Herald of Tzeentch', 'd', {'semhab': 1}, dict(q='botao', n='Escolhida pelo Changecaster, com 3+', para={'e': ['DAEMON']})),
]
