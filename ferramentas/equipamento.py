"""Quantas miniaturas usam cada arma, para a calculadora de dano. Lido das páginas das unidades.

Armas que não aparecem aqui são usadas por todas as miniaturas. Por omissão contam-se todas as armas especiais que a
unidade pode levar; na app dá para mudar. 'n': miniaturas por arma, por cada unidade não reforçada. 'nc': armas que o
champion não pode ter. 'alt': escolhas em que só uma opção se usa (cada opção é uma lista de armas).
"""
import re

_SKY = {'Aethermatic Volley Gun': 1, 'Skyrigger Heavy Weapon': 1, 'Gun Butt': 2}
_SKYNC = ['Aethermatic Volley Gun', 'Skyrigger Heavy Weapon', 'Gun Butt']
T = {
    'Vulkyn Flameseekers': dict(n={'Vulkyn Weapons': 8, "Kyndledroth's Fangs": 1, 'Emberteeth': 1}, nc=["Kyndledroth's Fangs", 'Emberteeth']),
    'Galen and Doralia ven Denst': dict(n={'Anti-thaumic Crossbow': 1, 'Spell-banishing Pistol': 1}),
    'Wildercorps Hunters': dict(n={'Hunting Crossbow': 7, 'Wildercorps Hunting Weapons': 7, "Trailhound's Ferocious Bite": 5}),
    'Squig Herd': dict(n={'Fang-filled Gob': 10, 'Squig Prodder': 2}),
    'Wolfgit Retinue': dict(n={'Grot Bow': 1, "Stabbin' Stikka": 1}),
    'Brutes': dict(n={'Brute Weapons': 4, 'Gore-choppa': 1}, nc=['Gore-choppa']),
    'Ormyr and Ashtongue': dict(n={"Ormyr's Double-bladed Axe and Punchblade": 1, "Ashtongue's Maw and Claws": 1}),
    'Arkanaut Company': dict(n={'Privateer Pistol': 7, 'Privateer Heavy Weapon': 2, 'Arkanaut Hand Weapon': 9, 'Skypike': 1}, nc=['Privateer Heavy Weapon', 'Skypike']),
    'Endrinriggers': dict(n={'Rapid-fire Rivet Gun': 1, 'Aethermatic Saw': 1, **_SKY}, nc=_SKYNC),
    'Skywardens': dict(n={'Vulcaniser Pistol': 1, "Skywarden's Skypike": 1, **_SKY}, nc=_SKYNC),
    'Grundstok Thunderers': dict(n={'Aethershot Rifle': 1, 'Aetheric Fumigator or Decksweeper': 2, 'Grundstok Mortar or Aethercannon': 2}, nc=['Aetheric Fumigator or Decksweeper', 'Grundstok Mortar or Aethercannon']),
    'Hunters with Sabrefangs': dict(n={"Hunter's Crossbow": 3, 'Skinning Blades': 3, "Sabrefang's Tusks and Claws": 2}, nc=["Sabrefang's Tusks and Claws"]),
    'Liberators': dict(n={'Warhammer': 4, 'Grandhammer': 1}, nc=['Grandhammer']),
    "Neave's Companions": dict(n={'Typhoon Crossbow': 1, 'Cyclone Sword and Axe': 1, 'Stormcharged Warhammer': 1, "Anda's Celestial Talons": 1}),
    'Askurgan Trueblades': dict(n={'Askurgan Weapons': 7, 'Elongated Claws and Slavering Maw': 1}, nc=['Elongated Claws and Slavering Maw']),
    'Blades of the Hollow King': dict(n={'Ezechiarian Greatsword': 1, "Sissendra's Twin Blades": 1, "Kennistrix's Fangs": 1}),
    'Kroxigor': dict(n={'Drakebite Maul': 2, 'Moonstone Hammer': 1}),
    'Kroxigor Warspawned': dict(n={'Drakefang War-pick': 2, 'Starfang War-pick': 1}),
    'Gutter Runners': dict(n={'Saboteur Bombs': 1}, nc=['Saboteur Bombs']),
    'Plaguepack': dict(n={'Weapons of Corruption': 4, 'Plague Censer': 1}, nc=['Plague Censer']),
    'Rat Ogors': dict(n={'Warpfire Gun': 1}),
    'Stormfiends': dict(n={'Warpfire Projectors': 1, 'Windlaunchers': 0, 'Ratling Cannons': 1, 'Grinderfists': 0, 'Doomflayer Gauntlets': 1, 'Shock Gauntlets': 0, 'Clubbing Blows': 2}),
    'The Twistweald': dict(n={'Voracious Swarm': 1, "Warden's Bow": 1}, nc=["Warden's Bow"]),
    'The Oathsworn Kin': dict(n={'Gnarled Staff': 1, 'Heavy Darkoath Weapon': 2}),
    'Akhelian Allopex': dict(alt=[['Razorshell Harpoon'], ['Retarius Net Launcher']]),
    'Zoggrok Anvilsmasha': dict(alt=[['Ward-smashing Choppa'], ['Grunta-tongs']]),
    'Huskard on Thundertusk': dict(alt=[['Harpoon Launcher'], ['Chaintrap'], ['Blood Vulture']]),
    'Stormdrake Guard': dict(alt=[["Drakerider's Lance"], ["Drakerider's Warblade"]]),
    'Stormstrike Chariot': dict(alt=[['Tempestuous Spear'], ['Great Stormbow']]),
    'Chaos Chariot': dict(alt=[['Chaos Greatblade'], ['Chaos War-flail']]),
    'Gorebeast Chariot': dict(alt=[['Chaos Greatblade'], ['Chaos War-flail']]),
    'Darkoath Fellriders': dict(alt=[['Marauder Javelin'], ['Fellrider Blades']]),
}
norm = lambda s: re.sub(r'\s+', ' ', s.replace('’', "'").replace('‑', '-')).strip().lower()


def equipar(u, avisos):
    """Junta a u: q (miniaturas por arma), nc (armas que o champion não usa) e alt (escolhas)."""
    nome = re.sub(r'^Scourge of Aqshy | \(1 model\)$', '', u['n']).replace('’', "'").replace('Allies of the Free Cities ', '')
    t = T.get(nome, {}); ws = [norm(w[0]) for w in u['w']]
    q = [t.get('n', {}).get(next((k for k in t.get('n', {}) if norm(k) == w), None), u['t']) for w in ws]
    if t.get('n') and not any(norm(k) in ws for k in t['n']): avisos.append('Equipamento sem armas iguais: ' + u['n'])
    if q != [u['t']] * len(ws): u['q'] = q
    nc = [i for i, w in enumerate(ws) if w in [norm(x) for x in t.get('nc', [])]]
    if nc: u['nc'] = nc
    alt = [[i for i, w in enumerate(ws) if w in [norm(x) for x in o]] for o in t.get('alt', [])]
    if any(not o for o in alt) : alt = [o for o in alt if o]
    # perfis diferentes da mesma arma ("Menhir Club: Calamitous Sweep"): usa-se um de cada vez
    per = {}
    for i, w in enumerate(ws):
        if ': ' in w: per.setdefault(w.split(': ')[0], []).append([i])
    alt = alt if len(alt) > 1 else next((p for p in per.values() if len(p) > 1), [])
    if alt: u['alt'] = alt


def ferida(u, texto, avisos):
    """Battle Damaged: [dano, [[arma, Attacks]]]. Só guarda números."""
    m = re.search(r'has (\d+) or more damage', texto)
    if not m: return
    t = norm(texto.replace('**', '').replace('o f ', 'of ')); r = []
    ws = [norm(w[0]) for w in u['w']]
    for a, v in re.findall(r"attacks characteristics? of (?:its |this unit's |the )?(.+?) (?:is|are) (\d+)", t):
        i = next((i for i, w in enumerate(ws) if w in (a, 'the ' + a) or w == a.replace('jaws claws', 'claws')), None)
        if i is not None: r.append([i, int(v)]); continue
        per = [i for i, w in enumerate(ws) if w.startswith(a + ': ')]
        for k in per:
            x = re.search(r'(\d+) for ' + re.escape(ws[k].split(': ')[1]), t)
            if x: r.append([k, int(x[1])])
        if not per: avisos.append('Battle Damaged sem arma: %s / %s' % (u['n'], a))
    if r: u['bd'] = [int(m[1]), r]
