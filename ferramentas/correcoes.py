"""Correções aos dados da Wahapedia, conferidas com os Battle Profiles e Rules Updates de dezembro de 2026 (Games Workshop).

Rever em cada atualização: quando a Wahapedia ficar em dia, apagar daqui.
"""
W = 'https://wahapedia.ru/aos4/factions/'
# Páginas que existem mas não estão no índice exportado.
NOVAS = [
    dict(id='x-tetaxi', name='Blessed Tetaxi, Prophet of Tepok', faction_id='SN', role='Monster Hero', link=W + 'seraphon/Blessed-Tetaxi-Prophet-of-Tepok', Cost='220', UnitSize='1'),
    dict(id='x-scarvet', name='Saurus Scar-Veteran', faction_id='SN', role='Infantry Hero', link=W + 'seraphon/Saurus-Scar-Veteran', Cost='110', UnitSize='1'),
    dict(id='x-huanchi', name='Hunters of Huanchi', faction_id='SN', role='Infantry', link=W + 'seraphon/Hunters-of-Huanchi', Cost='90', UnitSize='5'),
    dict(id='x-quetzl', name='The Horns of Quetzl', faction_id='SN', role='Regiment of Renown', link=W + 'cities-of-sigmar/The-Horns-of-Quetzl', Cost='380', UnitSize='', virtual='true'),
    dict(id='x-zhanuax', name='The Beacon of Zhanuax', faction_id='SN', role='Regiment of Renown', link=W + 'cities-of-sigmar/The-Beacon-of-Zhanuax', Cost='260', UnitSize='', virtual='true'),
]
COMPOSICAO = {'x-quetzl': [['Stegadon Chief', '1'], ['Stegadon', '1']], 'x-zhanuax': [['Saurus Astrolith Bearer', '1'], ['Saurus Warriors', '1']]}
# Endereços errados no índice.
LINKS = {'000003439': W + 'cities-of-sigmar/Erasmus-Zonn-the-Enlightened\xa0One'}
# Já não constam dos perfis oficiais (facção, nome).
FORA = {('SN', 'Saurus Oldblood'), ('SN', 'Hunters of Huanchi with Dartpipes'), ('SN', 'Hunters of Huanchi with Starstone Bolas'),
        # na secção Legends do PDF oficial
        ('HS', 'Bladebringer, Herald on Hellflayer'), ('HS', 'Bladebringer, Herald on Seeker Chariot'), ('HS', 'Viceleader, Herald of Slaanesh')}
# Regiments of Renown com pontos atrasados na Wahapedia.
# Unidades com pontos atrasados na Wahapedia.
PONTOS = {('CoS', 'Linebreaker Cogfort'): 430}
# Só podem ir num Army of Renown, segundo os Battle Profiles oficiais (a Wahapedia não o diz).
SO_AOR = {('StD', n): 'Legion of the First Prince' for n in ('Beasts of Nurgle', 'Bloodcrushers', 'Bloodletters', 'Fiends', 'Flamers of Tzeentch', 'Hellflayer', 'Plaguebearers', 'Screamers of Tzeentch')}
PONTOS_ROR = {'Cogfort Raiders': 390, 'The Scarlet Jury': 290, 'Ven Denst’s Hounds': 210}
# Não aparecem nos Battle Profiles de dezembro de 2026: a app avisa.
POR_CONFIRMAR = {'Okar’s Torrbad', 'Urrgar’s Maulerguts'}
# Errata ainda não aplicada na página: (habilidade, texto antigo, texto novo).
TEXTOS = [('ROLLING ASH-CLOUDS', ' and MANIFESTATIONS', ', terrain features and MANIFESTATIONS')]

# Armas que a Wahapedia mostra como "See below" e o leitor não apanha. Wound '*': cada acerto faz logo o Damage em dano mortal.
# Confirmado com o texto da habilidade e com o Sigdex em 2026-12-19.
ARMAS = {'Warp Lightning Cannon': [['Warp Lightning Blast', '20"', '2D6', '4+', '*', '-', '1', '']]}
