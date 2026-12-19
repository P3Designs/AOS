"""Efeitos das habilidades em números, para as contas de dano. Escritos à mão a partir dos textos; aqui só há números e palavras nossas.

Cada linha: (habilidade, de quem, lado, efeito, opções)
  de quem: nome da unidade, ou None para regras da fação, formações, melhorias, lores e Armies of Renown.
  lado: 'a' quando a unidade ataca, 'd' quando é atacada.
  efeito: acerto, ferir, rend, dano, ataques (somas); crit (tipo); crit5; critx (D3 por crítico); x2 (dobra ataques); golpes (2 FIGHT);
          ward, wardmais, salvar, semrend/ignora (ignora modificadores de save), sembonus, semcrit, menosdano, menosrend, save5, socrit, vida;
          semward; mortal (distribuição: lista de probabilidades por valor); md [dados, resultado mínimo]; mdfer; mdalvo [máximo, mínimo].
  opções: q='botao' se depende de uma escolha ou da mesa (sem isto, conta sempre); n=etiqueta do botão; g=grupo onde só um pode estar ligado;
          t='inv' se o dano é feito na fase de charge;
          f='combate'/'tiro'; w='comp' (só Companion), 'tudo' (também Companion), 'sede' (Blood-hungry), 'sedec' (idem, com Companion) ou nome da arma;
          se={carga, alvocarga, alvo:[keywords], alvonao:[...], atac:[...], tam1, baixas:n, aliado:[unidades]};
          para={e:[todas], um:[alguma], nao:[nenhuma]} quando beneficia outras unidades; au=1 se é um bónus passivo de outra unidade.
"""
import re

D3 = [0, 1 / 3, 1 / 3, 1 / 3]
D3_2 = [1 / 3, 0, 1 / 3, 1 / 3]          # D3, só com 2+
CARGA = dict(se={'carga': 1}, f='combate')
BB, WOC, DK = 'BLOODBOUND', 'WARRIORS OF CHAOS', 'DARKOATH'
INV = dict(se={'carga': 1}, f='combate', t='inv')
T = {
 'BoK': [
  ('No Respite', 'Blood Warriors', 'd', {'ward': 5}, dict(q='botao', n='Num objetivo que não controlas')),
  ('The Blood Must Flow', None, 'a', {'acerto': 1}, dict(f='combate', para={'nome': ['Bloodmaster, Herald of Khorne']}, se={'aliado': ['Bloodletters', 'Scourge of Aqshy Bloodletters']})),
  ('The Blood Must Flow', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Bloodmaster', para={'nome': ['Bloodletters', 'Scourge of Aqshy Bloodletters']})),
  ('Blood for the Blood God!', 'Bloodreavers', 'a', {'rend': 1}, CARGA),
  ('Rage of Khorne', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='1 vez por batalha', para={'e': [BB]})),
  ('Outrageous Carnage', 'Bloodthirster of Insensate Rage', 'a', {'critx': 1}, {}),
  ('Shattering Charge', 'Bloodthirster of Insensate Rage', 'a', {'mortal': D3_2}, dict(f='combate', t='inv', se={'carga': 1, 'alvonao': ['INFANTRY']})),
  ('Shattering Charge', 'Bloodthirster of Insensate Rage', 'a', {'mortal': [1 / 3, 0, 0, 0, 0, 1 / 3, 1 / 3]}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['INFANTRY']})),
  ('Ensnaring Lash', 'Bloodthirster of Unfettered Fury', 'd', {'acerto': -1, 'ferir': -1}, dict(f='combate', se={'atac': ['MONSTER']})),
  ('Pack Hunters', 'Claws of Karanak', 'a', {'crit5': 1}, dict(f='combate', se={'aliado': ['Flesh Hounds', 'Karanak']})),
  ('Lord of the Bloodbound', None, 'a', {'ferir': 1}, dict(au=1, para={'e': [BB, 'INFANTRY']})),
  ('Slaughterous Charge', 'Mighty Skullcrushers', 'a', {'mortal': D3_2}, INV),
  ('Desecrating Blood Runes', None, 'a', {'ferir': 1}, dict(f='combate', q='botao', n='Perto das runas do Ritualist', para={'e': [BB]})),
  ('Only the Worthy', 'Scourge of Aqshy Blood Warriors', 'a', {'acerto': 1}, dict(f='combate', se={'baixas': 4})),
  ('Only the Worthy', 'Scourge of Aqshy Blood Warriors', 'a', {'ferir': 1}, dict(f='combate', se={'baixas': 8})),
  ('Only the Worthy', 'Scourge of Aqshy Blood Warriors', 'a', {'x2': 1, 'crit5': 1}, dict(f='combate', se={'baixas': 16})),
  ('Skarbrand’s Rage', 'Skarbrand', 'a', {'dano': 1}, dict(w='sede', n='Com 10+ de dano, ou se não lutou no turno anterior')),
  ('Skarbrand’s Rage', 'Skarbrand', 'd', {'sembonus': 1}, dict(n='Com 10+ de dano, ou se não lutou no turno anterior')),
  ('Roar of Total Rage', 'Skarbrand', 'a', {'md': [3, 4], 'mdfer': 1}, dict(f='combate')),
  ('Tempered by Fury', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Escolhido pelo Skullgrinder', para={'e': [BB, 'HERO'], 'semnome': ['Skullgrinder']})),
  ('Wrathful Dominance', 'Wrath of Khorne Bloodthirster', 'a', {'acerto': 1}, dict(se={'alvo': ['HERO']})),
  ('Vengeance of Khorne', 'Wrath of Khorne Bloodthirster', 'a', {'md': [8, 4]}, dict(f='combate', se={'alvo': ['HERO']})),
  ('Commander of Tyrants', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Escolhido pelo Bloodthirster', para={'e': ['DAEMON'], 'nao': ['UNIQUE'], 'semnome': ['Wrath of Khorne Bloodthirster']})),
  ('Crimson Haze', None, 'a', {'ataques': 1}, dict(f='combate', au=1, para={'e': [BB], 'semnome': ['Wrathmongers']})),
  # blood tithe e formações
  ('Blood-Drenched', None, 'a', {'crit': 'Crit (Mortal)'}, dict(w='sede', q='botao', n='Escolhido pelo Blood Tithe', para={'e': [BB]})),
  ('Blood-Drenched', None, 'a', {'rend': 1}, dict(w='sedec', q='botao', n='Escolhido pelo Blood Tithe', para={'e': ['DAEMON'], 'nao': ['MONSTER']})),
  ('Blood-Drenched', None, 'a', {'dano': 1}, dict(w='sede', q='botao', n='Escolhido pelo Blood Tithe', para={'e': ['MONSTER']})),
  ('Blood-Drenched', None, 'd', {'sembonus': 1}, dict(q='botao', n='Escolhido pelo Blood Tithe', para={})),
  ('Glorious Combat Or Naught', None, 'd', {'acerto': -1}, dict(f='tiro', q='botao', n='Blood Tithe desbloqueado', para={})),
  ('Slaughter Triumphant', None, 'a', {'ataques': 1}, dict(q='botao', n='Blood Tithe desbloqueado', se={'carga': 1}, para={})),
  ('Cleave Wide the Grin of Khorne', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Blood Tithe desbloqueado', para={})),
  ('Tireless Conquerors', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Alvo num objetivo que não controlas', para={'e': [BB]})),
  # melhorias
  ('Skull Collector', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Já matou um HERO')),
  ('Butcher’s Blade', None, 'a', {'mortal': D3_2}, dict(f='combate')),
  ('Ar’gath, the King of Blades', None, 'a', {'semward': 1}, dict(f='combate', se={'alvo': ['HERO']})),
  ('Brass Flesh', None, 'd', {'save5': 1}, {}),
  ('Scorpion Tails', None, 'a', {'mortal': D3}, dict(f='combate')),
  ('Scorpion Tails', None, 'd', {'ferir': -1}, dict(f='combate', se={'tam1': 1})),
  ('Blood Boil', None, 'd', {'ferir': -1}, dict(q='botao', n='Inimigo escolhido, com 8+', para={})),
  # Armies of Renown
  ('Legendary Slayers', None, 'a', {'crit': 'Crit (Mortal)'}, dict(w='sede', para={})),
  ('The Red God’s Eye', None, 'd', {'ward': 6}, dict(para={})),
  ('The Scarring Blade', None, 'a', {'ataques': 2}, dict(f='combate', q='botao', n='Usada: conta 2, a média do D3', para={})),
  ('Bloodmist Skull', None, 'd', {'ward': 3}, dict(f='tiro')),
  ('Skin of Brass', None, 'd', {'menosrend': 1}, dict(q='botao', n='Oração ativa', para={})),
  ('Unrivalled Battlelust', None, 'a', {'ataques': 1}, dict(q='botao', n='1 vez por batalha', para={})),
 ],
 'StD': [
  ('Pledged to Khorne', None, 'a', {'ataques': 1}, dict(f='combate', para={'e': ['PLEDGED TO KHORNE']})),
  ('Pledged to Khorne', None, 'a', {'ataques': 1}, dict(f='combate', g='pledge', q='botao', n='Com esta Pledge', para={'nao': ['UNIQUE', 'PLEDGED TO TZEENTCH', 'PLEDGED TO KHORNE']})),
  ('Pledged to Nurgle', None, 'd', {'ward': 6, 'wardmais': 1}, dict(g='pledge', q='botao', n='Com esta Pledge', para={'nao': ['UNIQUE', 'PLEDGED TO TZEENTCH', 'PLEDGED TO KHORNE']})),
  ('Dark Apotheosis', None, 'd', {'ward': 5}, dict(q='botao', n='Aura of Chaos', para={'e': ['HERO'], 'um': [WOC, DK], 'nao': ['UNIQUE']})),
  ('Deathmonger', None, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='1 vez por batalha')),
  ('Darkflame Pendant', None, 'd', {'menosdano': 1}, {}),
  ('Rune of Murder', None, 'a', {'x2': 1}, dict(f='combate', w='melhor', q='botao', n='1 vez por batalha, custa 3 de dano')),
  ('The Banner of Rage', None, 'a', {'ferir': 1, 'ataques': 1}, dict(f='combate', g='pledge')),
  ('The Blasted Standard', None, 'd', {'ward': 4}, dict(f='tiro', g='pledge')),
  ('The Eroding Icon', None, 'd', {'ward': 6, 'wardmais': 1, 'semcrit': 1}, dict(g='pledge')),
  ('The Banner of Screaming Flesh', None, 'a', {'ataques': 1}, dict(f='combate', g='pledge', se={'carga': 1})),
  ('Brand of Apoplexy', None, 'a', {'dano': 1}, dict(q='botao', n='Com a tua fúria em 7')),
  ('Roar of Domination', 'Abraxia, Spear of the Everchosen', 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Com 3+', se={'atac': ['HERO']})),
  ('Gorbolga the Accurs’d', 'Abraxia, Spear of the Everchosen', 'a', {'dano': 1}, dict(f='combate', w='Gorbolga', q='botao', n='Com 3+')),
  ('Three-Headed Titan', 'Archaon, the Everchosen', 'a', {'mdalvo': [7, 3]}, dict(f='combate')),
  ('Attention Seekers', 'Beasts of Nurgle', 'a', {'mortal': D3}, dict(f='combate', t='inv', q='botao', n='Se a usar em vez do charge normal')),
  ('Enfeeble Foe', None, 'd', {'acerto': -1, 'semcrit': 1}, dict(f='combate', q='botao', n='Feitiço do Be’lakor no inimigo', para={})),
  ('Shadow Form', 'Be’lakor, the Dark Master', 'd', {'ignora': 1}, {}),
  ('Slaughterous Charge', 'Bloodcrushers', 'a', {'mortal': D3_2}, INV),
  ('Marshal of the Legions', None, 'a', {'acerto': 1}, dict(q='botao', n='Luta logo a seguir ao Marshal', para={'e': ['DAEMON'], 'nao': ['HERO']})),
  ('Marshal of the Legions', None, 'a', {'acerto': 1}, dict(q='botao', n='Luta logo a seguir ao Marshal', para={'nome': ['Chaos Legionnaires']})),
  ('Swift Death', 'Chaos Chariot', 'a', {'mortal': D3_2}, INV),
  ('Heralds of Ruination', 'Chaos Chosen', 'a', {'golpes': 2}, dict(f='combate', q='botao', n='1 vez por batalha')),
  ('Impaling Charge', 'Chaos Knights', 'a', {'rend': 1}, dict(f='combate', w='Cursed Lance', se={'carga': 1})),
  ('Glory in Battle', None, 'a', {'ferir': 1}, dict(q='botao', n='Luta logo a seguir ao Chaos Lord', para={'e': [WOC, 'INFANTRY'], 'nao': ['HERO']})),
  ('The Knights of Chaos', None, 'a', {'ferir': 1}, dict(q='botao', n='Luta logo a seguir ao Chaos Lord', para={'e': [WOC, 'CAVALRY'], 'nao': ['HERO']})),
  ('Brutish Rampage', 'Chaos Lord on Karkadrak', 'a', {'mortal': D3_2}, INV),
  ('Oracular Visions', None, 'd', {'ward': 5}, dict(q='botao', n='Se o Sorcerer Lord lançou um feitiço', para={'e': [WOC]})),
  ('Bringers of Desolation', 'Chaos Warriors', 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Num objetivo teu')),
  ('Tribal Warleader', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Luta logo a seguir ao Chieftain', para={'e': [DK, 'INFANTRY'], 'nao': ['HERO']})),
  ('Oath of the Raider', 'Darkoath Fellriders', 'a', {'rend': 1}, dict(q='botao', n='Oath cumprido')),
  ('Swift Attackers', 'Darkoath Fellriders', 'd', {'acerto': -1}, dict(f='tiro')),
  ('Oath of the Marauder', 'Darkoath Marauders', 'a', {'rend': 1}, dict(q='botao', n='Oath cumprido')),
  ('Oath of Conquest', 'Darkoath Savagers', 'd', {'ward': 5}, dict(q='botao', n='Oath cumprido')),
  ('Ruin-Blessed Conqueror', None, 'd', {'ward': 5}, dict(q='botao', n='No objetivo da Warqueen, com 3+', para={'e': [DK]})),
  ('Oath of Supremacy', None, 'a', {'acerto': 1}, dict(f='combate', q='botao', n='Oath da Warqueen cumprido', para={'e': [DK]})),
  ('Glory-Seeker', 'Exalted Hero of Chaos', 'a', {'dano': 1}, dict(f='combate', se={'alvo': ['HERO', 'MONSTER']})),
  ('Wyrdflame of Tzeentch', 'Flamers of Tzeentch', 'a', {'ferir': 1, 'mortal': D3}, dict(f='tiro')),
  ('Carve a Path to Glory', 'Gunnar Brand', 'a', {'golpes': 2}, dict(f='combate', se={'alvo': ['HERO']})),
  ('Oath of Bloodshed', None, 'd', {'ward': 4}, dict(q='botao', n='Oath do Gunnar cumprido', para={'e': ['GUNNAR’S OATHSWORN']})),
  ('Myrmidon Rage', 'Ogroid Myrmidon', 'a', {'ataques': 2}, dict(f='combate', q='botao', n='Se já tem dano')),
  ('Pit Master', None, 'a', {'acerto': 1}, dict(q='botao', n='Luta logo a seguir ao Myrmidon', para={'nome': ['Ogroid Theridons']})),
  ('Unleashed Savagery', 'Ogroid Theridons', 'a', {'dano': 1}, dict(f='combate', q='botao', n='1 vez por batalha')),
  ('Cloud of Flies', 'Plaguebearers', 'd', {'acerto': -1}, dict(f='tiro')),
  ('Crazed Flock', 'Raptoryx', 'a', {'ataques': 1}, dict(f='combate', w='tudo', se={'carga': 1})),
  ('Ferocious Influence', 'Scourge of Aqshy Chaos Lord on Karkadrak', 'a', {'dano': 1, 'acerto': 1}, dict(f='combate', w='comp', se={'carga': 1})),
  ('Ferocious Influence', None, 'a', {'acerto': 1}, dict(f='combate', w='comp', q='botao', n='Perto do Chaos Lord on Karkadrak', para={'um': ['CAVALRY', 'WAR MACHINE'], 'semnome': ['Scourge of Aqshy Chaos Lord on Karkadrak']})),
  ('For the Glory of the Dark Gods', 'Scourge of Aqshy Chaos Warriors', 'd', {'ward': 6}, dict(q='botao', n='Escolhida neste turno')),
  ('For the Glory of the Dark Gods', 'Scourge of Aqshy Chaos Warriors', 'a', {'rend': 1}, dict(f='combate', q='botao', n='Com fúria 4+, se o alvo fez charge', se={'alvocarga': 1})),
  ('Swift As the Wind', 'Singri Brand', 'd', {'socrit': 1}, dict(f='tiro')),
  ('Uncanny Shot', 'Singri Brand', 'a', {'rend': 1}, dict(f='tiro', w='Singri’s Warbow', q='botao', n='Alvo perto do Gunnar')),
  ('Sigils of Domination', 'Slaughterbrute', 'a', {'semcomp': 1}, dict(q='botao', n='Perto do herói que o controla')),
  ('Rampaging Charge', 'Slaughterbrute', 'a', {'mortal': D3_2}, dict(f='combate', t='inv', se={'carga': 1, 'alvonao': ['INFANTRY']})),
  ('Rampaging Charge', 'Slaughterbrute', 'a', {'mortal': [1 / 3, 0, 0, 0, 1 / 3, 0, 1 / 3]}, dict(f='combate', t='inv', se={'carga': 1, 'alvo': ['INFANTRY']})),
  ('Withering Death', None, 'd', {'ataques': -1}, dict(f='combate', q='botao', n='Feitiço dos Oathsworn Kin no inimigo', se={'atac': ['HERO']}, para={})),
  ('Relentless Killers', 'Varanguard', 'a', {'golpes': 2}, dict(f='combate', q='botao', n='1 vez por batalha')),
  # Armies of Renown
  ('First-Damned Prince', None, 'd', {'ward': 4}, dict(q='botao', n='Com daemons perto', para={'nome': ['Be’lakor, the Dark Master']})),
  ('Storm of Blackened Blades', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='1 vez por batalha', para={'nao': ['DAEMON', 'HERO']})),
  ('Storm of Blackened Blades', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='1 vez por batalha', para={'nome': ['Eternus, Blade of the First Prince']})),
  ('Bestow Favour', None, 'd', {'salvar': 1}, dict(q='botao', n='Escolhido pelo Be’lakor', para={'e': ['DAEMON'], 'nao': ['HERO']})),
  ('Bestow Favour', None, 'd', {'ward': 6}, dict(q='botao', n='Escolhido pelo Be’lakor', para={'nao': ['DAEMON', 'HERO']})),
  ('Demands of the Dark Gods', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Demand of Khorne nesta ronda', para={})),
  ('The Grimroot Order', None, 'd', {'vida': 1}, {}),
  ('Tamers of Haradh’s Torment', None, 'a', {'dano': 1}, dict(w='comp')),
  ('The Hounds Apocalyptus', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='No território inimigo')),
  ('Betrayers of the Anvilking', None, 'd', {'ward': 6}, {}),
  ('Daemonfire Weapons', None, 'a', {'rend': 1}, dict(f='combate', q='botao', n='Gasta 1 oath point', para={})),
  ('Hunger of Shesh’shan', None, 'a', {'ataques': 1}, dict(f='combate', q='botao', n='Gasta 1 oath point', para={})),
  ('Rage of Arkhar', None, 'a', {'golpes': 2}, dict(f='combate', q='botao', n='Gasta 2 oath points', para={})),
  ('Shroud of the Pale Elk', None, 'd', {'ward': 4}, dict(q='botao', n='Gasta 1 oath point', para={})),
  ('Oath of Kinship', None, 'a', {'acerto': 1}, dict(q='botao', n='Perto de outra unidade tua')),
 ],
}
NUM = re.compile(r'(hit|wound|save|ward) rolls?|(Attacks|Rend|Damage|Save|Health) characteristic|Crit \(|critical|WARD \(|mortal damage|2 FIGHT abilities|STRIKE-')
n = lambda s: re.sub(r'\s+', ' ', s.replace('’', "'").replace('‑', '-')).strip().lower()


def juntar(LF, U, PUB, TXT, avisos):
    """Liga cada linha ao código da habilidade. Devolve {fação: {h: {código: [efeitos]}, nc: [códigos com números que não contam]}}."""
    out = {}
    for f, linhas in T.items():
        g = next(x for x in LF if x['id'] == f); us = [u for u in U if u['f'] == f]
        unid = {i: u['n'] for u in us for i in u['h']}
        soltas = set(g['h']) | {i for k in ('form', 'mag', 'ora') for x in g[k] for i in x[2]} | {i for t in g['tab'] for x in t['i'] for i in x[2]}
        for a in g['aor']: soltas |= set(a['h']) | {i for k in ('mag', 'ora') for x in a[k] for i in x[2]} | {i for t in a['tab'] for x in t['i'] for i in x[2]}
        h = {}
        for nome, dono, lado, ef, o in linhas:
            ids = [i for i in (set(unid) | soltas) if n(PUB[i][0]) == n(nome) and (dono is None or n(unid.get(i, '')) == n(dono))]
            if not ids: avisos.append('Efeito sem habilidade: %s / %s / %s' % (f, dono, nome)); continue
            for q in (o.get('para') or {}).get('nome', []) + (o.get('para') or {}).get('semnome', []) + (o.get('se') or {}).get('aliado', []):
                if not any(n(u['n']) == n(q) for u in us): avisos.append('Efeito com unidade desconhecida: %s / %s' % (nome, q))
            for i in ids: h.setdefault(i, []).append({'l': lado, 'e': {k: [round(x, 12) for x in v] if k == 'mortal' else v for k, v in ef.items()}, **o})
        nc = sorted(i for i in (set(unid) | soltas) if i not in h and PUB[i][0] != 'Battle Damaged' and NUM.search(TXT[i]))
        out[f] = {'h': h, 'nc': nc}
    return out
