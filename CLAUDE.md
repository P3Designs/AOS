# Muster (app de Age of Sigmar)

- Responder e escrever a interface em português europeu; termos do jogo em inglês.
- Âmbito: só matched play competitivo, 2000 pts, General's Handbook 2026-27. Ignorar Spearhead, Legends e Path to Glory.
- Plano do utilizador: listas primeiro; depois dano e match-ups, análise de battleplans e sugestões de jogadas.
- Pontos, características, armas, keywords e habilidades vêm das páginas da Wahapedia (`dados/html`). O CSV exportado fica para trás (em dezembro de 2026 tinha os Seraphon e os pontos antigos); serve só de índice.
- Scourge of Ghyran é da época 2025-26 e não é legal. Scourge of Aqshy é a época atual.
- `ferramentas/correcoes.py` tem as diferenças para os Battle Profiles oficiais de dezembro de 2026. Conferir com os PDFs novos (o utilizador põe-nos em Downloads; textos extraídos em `dados/gw`).
- Não ir buscar nada a warhammer-community.com: o robots.txt exclui o Claude. O utilizador descarrega os PDFs.
- Não pôr textos de regras em `docs/` nem no GitHub. Vão só em `regras-muster.json`, que se carrega à mão em cada dispositivo.
- Publicação: https://p3designs.github.io/AOS/, conta P3Designs, repositório AOS, ramo main, pasta /docs. Confirmar a conta antes de publicar.
- Ao publicar, subir o número de `CACHE` em `docs/sw.js`.
- Armies of Renown: restrições em `ferramentas/armies.py`, regras lidas das páginas. Os que são Legends ficam de fora (lista no topo do ficheiro).
- Não há Node nesta máquina. Testes: `testes/correr.sh`.
- Calculadora de dano: `docs/js/dano.js` (probabilidades exatas). As habilidades das unidades não entram sozinhas, são bónus que o jogador liga. Equipamento misto e Battle Damaged em `ferramentas/equipamento.py`.
- Match-ups: `docs/js/matchup.js`. Cruza duas listas só em dano; lê listas coladas de outras apps. Se mudar o formato de `R.texto`, o teste de ida e volta em `testes/matchup.mjs` avisa.
- Battleplans: `docs/js/planos.js`. Mapas em polegadas lidos das imagens da Wahapedia (o teste de simetria confirma-os); pesos e dicas são estimativas próprias, escritas por palavras nossas, sem textos da GW.
- Sugestões de jogadas: `docs/js/jogadas.js`, separador Jogadas do modo de batalha. O jogador marca distâncias, objetivos e dano; as dicas das battle tactics são palavras nossas, não textos da GW.
