"""Restrições de composição dos Armies of Renown legais em dezembro de 2026.

Os nomes e textos das habilidades vêm das páginas; aqui fica só o que não dá para ler de forma automática.
Um critério é o nome de uma unidade (texto) ou K('KEYWORD', ..., nao=[...]).
Fora, por serem Legends: Legions of Nagash, Petrifex Elite, Astral Templars, Pyrofane Cult, Ironsunz, The Duardin Ascendant.
"""


class K:
    def __init__(s, *tem, nao=()): s.tem, s.nao = tem, ([nao] if isinstance(nao, str) else list(nao))


H, U = 'HERO', 'UNIQUE'
MANC = ['Mancrusher Gargant']
LITTLE = dict(lead=MANC, lead_op=[K('LITTLE')])


def A(*ok, **x): return dict(ok=list(ok), **x)


ARMIES = {
    'StD': {
        'Legion of the First Prince': A('Be’lakor, the Dark Master', 'Daemon Prince', 'Eternus', 'Varanguard', 'Chaos Sorcerer Lord', 'Chaos Legionnaires',
                                        'Chaos Furies', 'Centaurion Marshal', K('LEGION OF THE FIRST PRINCE', 'DAEMON'), ror=1),
        'The Swords of Chaos': A('Varanguard', 'Abraxia', 'Archaon', esp={'First Circle Titles': dict(q=dict(nomes=['Varanguard']), max=3)}),
        'Tribes of the Snow Peaks': A(K('DARKOATH')),
    },
    'DoT': {
        'Change-Cult Uprising': A(K('ARCANITE', nao='WARFLOCK')),
        'The Oracles of Fate': A('Kairos Fateweaver', K('DAEMON'), terr=0),
    },
    'KO': {
        'Grundstok Expeditionary Force': A('Arkanaut Admiral', 'Grundstok Thunderers', 'Grundstok Gunhauler', 'Endrinmaster with Dirigible Suit', 'Aether-Khemist',
                                           'Codewright', 'Aetheric Navigator', 'Endrinmaster with Endrinharness'),
        'Pioneer Outpost': A('Arkanaut Admiral', 'Aetheric Navigator', 'Endrinmaster with Endrinharness', K('INFANTRY', nao=H), 'Grundstok Gunhauler'),
        'The Magnate’s Crew': A('Brokk Grungsson', 'Endrinmaster with Dirigible Suit', 'Null-Khemist', 'Arkanaut Ironclad', 'Arkanaut Frigate', 'Grundstok Gunhauler',
                                'Vongrim Salvagers', 'Vongrim Harpoon Crew', 'Skywardens', 'Endrinriggers', terr=0,
                                lead=['Arkanaut Ironclad'], lead_op='todas', lead_geral=1, lead_sem=['Brokk Grungsson']),
    },
    'KB': {
        'Big Waaagh!': A(K('IRONJAWZ'), K('KRULEBOYZ'), terr=0, junta='IJ', par=['IRONJAWZ', 'KRULEBOYZ']),
        'Murkvast Menagerie': A('Swampboss Skumdrekk', 'Snatchaboss on Sludgeraker Beast', 'Killaboss on Corpse-rippa Vulcha', 'Breaka-boss on Mirebrute Troggoth',
                                'Marshcrawla Sloggoth', 'Swampcalla Shaman with Pot-grot', K('INFANTRY', nao=H), terr=0, geral='Swampboss Skumdrekk',
                                por=[('Swampcalla Shaman with Pot-grot', [K(H, 'MONSTER')], 'HERO MONSTER'), (K('INFANTRY', nao=H), [K(H, 'MONSTER')], 'HERO MONSTER')]),
    },
    'CoS': {
        'Allies of the Free Cities': A(K('SIGMARITE', nao=U), K('DUARDIN'), K('AELF'),
                                       por=[(K('DUARDIN'), [K('SIGMARITE')], 'unidade SIGMARITE'), (K('AELF'), [K('SIGMARITE')], 'unidade SIGMARITE')]),
        'The Iron March': A('Cannonade Cogfort', 'Immolator Cogfort', 'Conqueror Cogfort', 'Linebreaker Cogfort', 'Mallus Forgepriest', 'Freeguild Gallants', terr=0,
                            por=[('Mallus Forgepriest', ['Conqueror Cogfort', 'Linebreaker Cogfort'], 'Conqueror ou Linebreaker Cogfort'),
                                 ('Freeguild Gallants', ['Conqueror Cogfort', 'Linebreaker Cogfort'], 'Conqueror ou Linebreaker Cogfort')],
                            esp={k: dict(q=dict(tem=['WAR MACHINE'])) for k in ('Commanders of The Iron March', 'Engineers of The Iron March', 'Iron March Auxiliaries')}),
    },
    'OB': {
        'The Lance of Ossia': A('Arch-Kavalos Zandtos', 'Liege-Kavalos on War Chariot', 'Kavalos War Chariot', K('CAVALRY'), terr=0, geral='Arch-Kavalos Zandtos'),
        'The Null Myriad': A('Arkhan the Black', K('WIZARD', H, nao=U), K('INFANTRY', nao=H), geral='Arkhan the Black'),
    },
    'SE': {
        'Draconith Skywing': A('Stormdrake Guard', 'Karazai the Scarred', 'Krondys', 'Ionus Cryptborn', 'Knight-Draconis'),
        'Heroes of the First-Forged': A('Lord-Commander Bastian Carthalos', 'Karazai the Scarred', 'Krondys', 'Celestant-Prime', 'Yndrasta', K('WARRIOR CHAMBER', H), 'Praetors',
                                        'Annihilators', 'Annihilators with Meteoric Grandhammers', geral='Lord-Commander Bastian Carthalos', wm=['Lord-Commander Bastian Carthalos']),
        'Ruination Brotherhood': A('Iridan the Witness', K('RUINATION CHAMBER'), 'Liberators', 'Knight-Questor', K('WARRIOR CHAMBER', nao=H), geral='Iridan the Witness', wm=['Iridan the Witness']),
    },
    'ST': {
        'The Great-Grand Gnawhorde': A('Vizzik Skour', *[K(k, nao=U) for k in ('MASTERCLAN', 'VERMINUS', 'SKRYRE', 'MOULDER')], terr=0),
        'Thanquol’s Mutated Menagerie': A('Thanquol on Boneripper', 'Master Moulder', 'Hell Pit Abomination', 'Brood Terror', 'Rat Ogors', 'Stormfiends', terr=0),
    },
    'FE': {
        'The Equinox Feast': A('High Falconer Felgryn', K(H, nao=[U, 'MONSTER']), K('SERFS'), req=['High Falconer Felgryn']),
        'The Knights of New Summercourt': A('Ushoran', K('ABHORRANT', nao=U), K('NOBLE'), 'Varghulf Courtier', K('KNIGHTS'), req=['Ushoran']),
    },
    'OM': {
        'Beastclaw Alfrostun': A(K('BEASTCLAW')), 'Mawseeker Gollop': A(K('MAWSEEKERS')), 'Meatfist Mawtribe': A(K('GUTBUSTERS')),
        'The Roving Maw': A(K('MAWSEEKERS', nao=U), K('GUTBUSTERS', nao=U), 'Gorger Mawpack', sem_terr=['Great Mawpot']),
    },
    'SY': {
        'Lords of the Clan': A('The Lady of Vines', K('FOREST ELDER', nao=U), K('KURNOTHI', 'INFANTRY')),
        'Soulpod Guardians': A('Grove Guardian', 'Branchwych', K('REVENANT')),
        'The Evergreen Hunt': A('Belthanos', 'Kurnoth Hunters with Greatbows', 'Arch-Revenant', 'Revenant Seekers', 'Kurnoth Hunters with Greatscythes', 'Spiterider Lancers',
                                'Kurnoth Hunters with Greatswords', geral='Belthanos'),
    },
    'NT': {
        'The Clattering Procession': A('Reikenor the Grimhailer', 'Knight of Shrouds on Ethereal Steed', 'Dreadblade Harrows', 'Hexwraiths', 'Black Coach', terr=0),
        'The Eternal Nightmare': A('Nagash', K('NIGHTHAUNT', 'INFANTRY', nao=U), geral='Nagash'),
    },
    'BoK': {
        'Gorechosen Champions': A('Mighty Lord of Khorne', 'Slaughterpriest', 'Bloodsecrator', 'Bloodstoker', 'Realmgore Ritualist', 'Skullgrinder', 'Deathbringer',
                                  max=[('Mighty Lord of Khorne', 1)], geral_se='Mighty Lord of Khorne', op=('todas', 'papel:bloodbound warmonger')),
        'The Baleful Lords': A(K('MONSTER', H, 'DAEMON')),
    },
    'HS': {
        'Court of the Godlings': A('Dexcessa', 'Synessa', K('DAEMON', nao=U), req=['Dexcessa', 'Synessa'], separados=['Dexcessa', 'Synessa']),
        'The Decadent Host': A('Sigvald', K('SYBARITE', nao='WAR MACHINE'), 'Daemonettes', 'Contorted Epitome', max=[('Daemonettes', 1), ('Contorted Epitome', 1)]),
    },
    'GG': {
        'Da King’s Gitz': A('Skragrott', K('MOONCLAN'), K('TROGGOTH', nao=H), geral='Skragrott', max=[(K('TROGGOTH', nao=H), 2)]),
        'Droggz’s Gitmob': A('Droggz da Sunchompa', K('GITMOB'), geral='Droggz da Sunchompa'),
        'Trugg’s Troggherd': A('Trugg', 'Dankhold Troggboss', 'Dankhold Troggoth', 'Fellwater Troggoths', 'Rockgut Troggoths', geral='Trugg', terr=0),
    },
    'SN': {
        'Envoys of Tepok': A('Blessed Tetaxi', K('SKINK', H), K('SKINK', nao='MONSTER'), K('KROXIGOR'), geral='Blessed Tetaxi', max=[(K('KROXIGOR'), 1)]),
        'Starborne Warhost': A('Slann Starmaster', K('SAURUS'), K('KROXIGOR'), req=['Slann Starmaster']),
    },
    'LRL': {
        'Aelementiri Conclave': A(K('ALARITH'), K('HURAKAN'), K('YDRILAN')),
        'Vanari Paragons': A(K('VANARI', nao=U), 'The Light of Eltharion'),
    },
    'SoB': {
        'King Brodd’s Stomp': A('King Brodd', K('BIG'), K('LITTLE', nao=U), geral='King Brodd'),
        'Matriarch’s Mob': A('Ma Maegran', 'Ancient Ghyrochs', K('LITTLE'), geral='Ma Maegran', esp={'Marks of the Chooser’s Chosen': dict(q=dict(nomes=MANC))}, **LITTLE),
        'Stomper Tribe': A('Warstomper Mega-Gargant', K('LITTLE', nao=U), geral='Warstomper Mega-Gargant', max=[('Warstomper Mega-Gargant', 1)],
                           esp={'Little Toes': dict(q=dict(nomes=MANC))}, **LITTLE),
    },
    'DoK': {
        'Champions of the Arena': A('High Gladiatrix', 'Hag Queen', 'Slaughter Queen', 'Blood Hags', 'Sisters of Slaughter', 'Witch Aelves'),
        'The Croneseer’s Pariahs': A('Krethusa the Croneseer', K('AELF'), geral='Krethusa the Croneseer', fora=['Morathi-Khaine', 'The Shadow Queen']),
        'Zainthar Kai': A('Morathi-Khaine', 'The Shadow Queen', 'Melusai Ironscale', 'Blood Sisters', 'Blood Stalkers', 'Khinerai Heartrenders', 'Khinerai Lifetakers',
                          'Bloodwrack Medusa', 'Bloodwrack Shrine', req=['Morathi-Khaine', 'The Shadow Queen']),
    },
    'ID': {
        'The First Phalanx of Ionrach': A('Volturnos', K('AKHELIAN'), geral='Volturnos', esp={'Bond-beast Traits': dict(q=dict(tem=['CAVALRY']))}),
        'Wardens of the Chorrileum': A(K('EIDOLON'), K('ISHARANN'), K('NAMARTI'), K('AKHELIAN', 'INFANTRY'), req=[K('EIDOLON')], max=[(K('EIDOLON'), 1)]),
    },
    'MoN': {
        'Cycle of Corruption': A(K('ROTBRINGERS')),
        'The Gardeners of Nurgle': A('Horticulous Slimux', K('DAEMON'), req=['Horticulous Slimux']),
    },
    'SG': {
        'Barrow Legion': A(K('DEATHRATTLE'), wm=['Wight King', 'Wight King on Skeleton Steed']),
        'Knights of the Crimson Keep': A('Prince Vhordrai', 'Vampire Lord on Nightmare Steed', 'Blood Knights', 'Revenant Draconith', 'Fell Bats', terr=0, geral_se='Prince Vhordrai'),
        'Scions of Nulahmia': A('Sekhar', 'Vampire Lord', 'Coven Throne', 'Bloodseeker Palanquin', 'Dire Wolves', 'Fell Bats', 'Vampire Lord on Nightmare Steed', geral='Sekhar',
                                op=('todas', 'Vampire Lord')),
    },
    'IJ': {
        'Krazogg’s Grunta Stampede': A('Maw-grunta Gougers', 'Gore-gruntas', 'Maw-grunta with Hakkin’ Krew', 'Tuskboss on Maw-grunta'),
        'Zoggrok’s Ironmongerz': A('Zoggrok Anvilsmasha', K('INFANTRY'), geral='Zoggrok Anvilsmasha'),
    },
    'HoH': {
        'Taar’s Grand Forgehost': A('Urak Taar', K('INFANTRY', nao='HOBGROT'), K('WAR MACHINE', nao=H), geral='Urak Taar'),
        'Ziggurat Stampede': A('Daemonsmith on Infernal Taurus', K('CAVALRY'), K('AUTOMATON')),
    },
    'KH': {
        'Lofnir Drothkeepers': A('Auric Runefather on Magmadroth', 'Auric Runesmiter on Magmadroth', 'Auric Runeson on Magmadroth', 'Auric Runemaster', 'Auric Runesmiter', 'Auric Runeson',
                                 'Vulkyn Flameseekers', 'Ormyr and Ashtongue', terr=0, op=('Auric Runefather on Magmadroth', ['Auric Runeson', 'Auric Runesmiter'])),
        'Throngankor Alliance': A(K('KHAZALITE HOLDS'), K('KHARADRON OVERLORDS'), junta='KO'),
        'Valankrom’s War Throng': A('High Kyng Valankrom', K('KROMDRON'), K('GHOLEM'), req=['High Kyng Valankrom']),
        'Fyrd of Fyrepeak': A(K('GRIMMDRON')),
    },
}
ARMIES['IJ'] = {'Big Waaagh!': dict(ARMIES['KB']['Big Waaagh!'], junta='KB'), **ARMIES['IJ']}
