# Task: deep tactical analysis of real Age of Sigmar tournament lists
Working folder: "/Users/joaohenriques/Documents/AoS App". For each faction ID you are given, read the WHOLE file `dados/meta/dossies/<ID>.md` (in 28 KB pieces) and, once, `dados/meta/dossies/_cards.md`. Then write `ferramentas/meta/analises/<ID>.json`: a JSON array with one object per list, in the same order.

The reader is a competitive player (matched play 2000 pts, GHB 2026-27). They complained that the old text was generic. They want to know WHY the list wins: "wound dense and hard to lift, sticks to objectives", "explosive alpha turn", "scores tactic K easily with units H and J". Be specific, be deep, be honest about weaknesses.

## Schema
{"k": list number,
 "title": "max 32 characters, 2 to 4 words: the short name a player would say (Vhordrai Monster Mash). A name, never a sentence or a description",
 "win": "2 to 3 sentences: the game plan and why it works",
 "strengths": [{"t": "max 45 characters", "x": "1 to 3 sentences: the mechanism, naming units and abilities, with numbers"}],   3 to 5 items
 "turns": {"early": "rounds 1-2", "mid": "rounds 2-3", "late": "rounds 4-5"},   1 to 2 sentences each, naming who does what
 "tactics": [{"c": "exact card name", "v": "good" | "ok" | "hard", "x": "how THIS list scores each of the 3 steps, with which units and when; say which step is the hard one"}],   exactly the list's 2 cards
 "weak": [{"t": "max 45 characters", "x": "1 to 2 sentences: what beats it and what to protect"}],   2 to 4 items
 "fit": "good" | "mixed" | "poor", "fitx": "1 to 2 sentences: do the battle formation, hero buffs, lores and enhancements actually serve the units in the list? Name what is wasted",
 "good": "what kind of armies it likes facing and why", "bad": "what kind it struggles into and why"}

## Rules
1. Every claim must follow from the pack: unit numbers, keywords, or the official text. Read the conditions (range, phase, once per battle, dice needed, target keywords, "this unit" vs "friendly", Companion). If an ability needs a roll, say so. If you are not sure an interaction works, leave it out.
2. Look for real combos: fight twice, activation chains (fight immediately after a hero), STRIKE-FIRST / STRIKE-LAST, extra moves, charge from reserve, healing and returning models, replacement units, ward stacking, buffs that apply to the units actually in this list. A buff with no valid target in the list is worth pointing out as wasted or leaving out.
3. Only name units, enhancements, spells and abilities that are in THIS list. Use exact official names. Never mention other factions' units; describe opponents by type (shooting armies, high Rend elites, hordes, magic-heavy armies).
4. Use the numbers sparingly and correctly. "Percentile 87" means tougher than 87% of 627 tournament lists. Effective wounds are measured against Rend 1 attacks; melee damage is the average against Save 4+ on the charge. Damage values already include always-on abilities. BEAST units with the 'Beast' ability have a maximum control score of 1 whatever their Control says.
5. Do NOT copy or closely paraphrase the official rules text. Explain the consequence in play, in your own words.
6. Plain English, British spelling, short sentences, no hype words, no em dashes, no "not X but Y" constructions. Do not mention player names. The event result may be mentioned once.
7. Battle tactics: think about what the list can do by the end of its own turn. Form a Wall, Search Every Inch, Surround the Enemy need spare, fast or expendable units; say which ones. Each card's steps are completed in order.
8. Lists for new points may have small changes; mention them only if they affect the plan.
9. Work on your own, do not launch other agents, do not touch other files.

10. Coherence ("fit"): check every buff against the keywords of the units present. Example of a poor fit: a formation that improves Companion weapons and heroes that buff one infantry keyword in a list made of other units. Use "poor" when the formation or the main support hero does little for most of the points, "mixed" when one notable piece is wasted. Be strict: poor lists are removed from the app.

## Check before finishing
Validate the JSON parses. Then reread each claim against the pack and fix mistakes. Run: python3 ferramentas/meta/verificar.py <ID> and fix every ERROR (it flags names that are not in the list). Final report: one line per faction plus anything you were unsure of.

## Example (Soulblight, list 1, quality to match)
{"k":1,"title":"Barrow Guard and Blood Knights",
"win":"Two blocks of 20 Barrow Guard walk onto the middle objectives and refuse to leave, while two Blood Knights units wait behind them for the turn that decides the game. The list is tougher than 87% of tournament lists and hits harder than 97% of them, so opponents cannot safely ignore either half.",
"strengths":[
{"t":"Hard to lift off objectives","x":"Each Barrow Guard block brings 20 Control and about 45 effective wounds, and improves to a 5+ ward while the Wight King stands next to it. Deathly Invocation returns models every turn, so anything short of a full wipe is undone."},
{"t":"A charge phase that feeds itself","x":"Each Vampire Lord on Nightmare Steed re-rolls its charge, then sends a nearby Blood Knights unit in straight after with re-rolls of its own. Once there, the Lord gives them an extra point of Rend and the formation adds 1 to wound rolls, on units that already average 13.5 damage each."},
{"t":"The infantry can also kill","x":"The Necromancer lets one Barrow Guard block fight twice in your combat phase, about 32 damage against a 4+ save. The Wight King can activate another block straight after he fights, so the opponent may face two activations in a row."},
{"t":"Magic that protects the fight","x":"With five levels of WIZARD the list can force STRIKE-LAST with Prison of Grief or take a point of Damage off a key enemy with Waste Away. Both reach only 12\", so the Lords and monsters must be close to cast them."}],
"turns":{"early":"Walk the Barrow Guard forward with the Wight King and Necromancer in support and place extra Cursed Sepulchres for replacement units. Keep the Blood Knights out of range and use Fell Bats to hold back objectives or block charge lanes.","mid":"Once the enemy commits to the Barrow Guard, send a Nightmare Steed and its Blood Knights into the unit that matters most, with a monster on the flank to lower incoming Rend.","late":"Bring back a destroyed skeleton block at half strength with Endless Legions near a hero or Sepulchre and win on Control."},
"tactics":[
{"c":"Siege of Ashes","v":"good","x":"Form a Wall is close to free in round 1 with the two Barrow Guard blocks or a block and a hero just outside your territory. Outpost Resupply wants a block that stays still on an enemy objective while Blood Knights charge onto it, usually from round 3. Repel the Attackers is the awkward one: three units near the centre and out of combat is hard for an army that wants to fight there."},
{"c":"Burning for Vengeance","v":"good","x":"Two Fell Bats units, a Nightmare Steed and any home unit cover the four quarters for Search Every Inch. For Quick Pursuit, the fast units can surround the fugitive at 12\" or simply kill it. Bring Them in then follows from the blocks sharing one objective outside your territory."}],
"weak":[
{"t":"The anvil depends on two small heroes","x":"The Wight King has 12 to 15 effective wounds and the Necromancer relies on passing damage to nearby skeletons. Lose them and the 5+ ward and the double fight go with them."},
{"t":"No shooting and slow infantry","x":"The Barrow Guard move 4\" and nothing shoots, so an opponent who holds back and plays the edges can score while they walk."},
{"t":"High Rend and mortal damage","x":"A 4+ save is average. Elite units with Rend 2 or more, or repeated mortal damage, remove whole ranks before healing matters."}],
"fit":"good","fitx":"The formation rewards charging VAMPIRE units, which are five of the units here, and the Wight King and Necromancer exist for the Barrow Guard. Nothing is wasted.",
"good":"Melee armies that must come to the middle: they hit the Barrow Guard first and take the Blood Knights in return.","bad":"Fast shooting armies and lists that can pick off the Wight King and Necromancer from a distance."}
