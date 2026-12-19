# Muster

App: https://p3designs.github.io/AOS/

Criador de listas para Warhammer Age of Sigmar: matched play, General's Handbook 2026-27.
App web estática, sem compilação, que funciona sem internet depois da primeira visita.

- `docs/` é a app publicada (GitHub Pages, pasta `docs`).
- `docs/js/regras.js`: regras de composição e validação. `docs/js/batalha.js`: modo de batalha. `docs/js/dano.js`: calculadora de dano. `docs/js/efeitos.js`: habilidades nas contas (uma tabela por fação em `ferramentas/tabelas/`, verificadas com `ferramentas/ver_efeitos.py`). `docs/js/matchup.js`: match-ups e leitura de listas coladas. `docs/js/planos.js`: mapas e análise de battleplans. `docs/js/jogadas.js`: sugestões no modo de batalha. `docs/js/sugestoes.js`: listas sugeridas. `docs/js/importar.js`: lê listas coladas de outras apps. `docs/js/historico.js`: partidas guardadas, análise e estatísticas. `docs/js/tacticas.js`: escolha das battle tactics e do Great Plan. `docs/js/app.js` e `docs/js/ui.js`: ecrã. `docs/js/textos.js`: textos das regras guardados no dispositivo.
- `docs/dados.json` é gerado e público: nomes, pontos, características e a fase de cada habilidade.
- `regras-muster.json` é gerado e privado: os textos das regras. Não vai para o GitHub; carrega-se em Opções, uma vez por dispositivo.
- `testes/correr.sh` corre os testes das regras (só precisa do macOS).

## Atualizar os pontos

    python3 ferramentas/atualizar.py   # cerca de 35 minutos, pede as páginas devagar
    python3 ferramentas/gerar.py
    testes/correr.sh

Se mudares ficheiros da app, sobe o número de `CACHE` em `docs/sw.js`.

## Atualizar as listas sugeridas

    ferramentas/meta/correr.sh --buscar   # cerca de 5 minutos: procura relatórios novos e refaz docs/sugestoes.json
    testes/correr.sh

As listas de torneio vêm de The Generals Hub e ficam em `dados/meta`, que não vai para o GitHub.

## Ver no computador

    python3 -m http.server 8321 --bind 127.0.0.1 --directory docs

Dados: powered by Wahapedia. Projeto pessoal, sem ligação à Games Workshop.
