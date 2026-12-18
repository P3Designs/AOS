# Muster

Criador de listas para Warhammer Age of Sigmar: matched play, General's Handbook 2026-27.
App web estática, sem compilação, que funciona sem internet depois da primeira visita.

- `docs/` é a app publicada (GitHub Pages, pasta `docs`).
- `docs/js/regras.js` tem as regras de composição e a validação; `docs/js/app.js` tem o ecrã.
- `docs/dados.json` é gerado. Não editar à mão.
- `testes/correr.sh` corre os testes das regras (só precisa do macOS).

## Atualizar os pontos

    python3 ferramentas/atualizar.py   # cerca de 30 minutos, pede as páginas devagar
    python3 ferramentas/gerar.py
    testes/correr.sh

Se mudares ficheiros da app, sobe o número de `CACHE` em `docs/sw.js`.

## Ver no computador

    python3 -m http.server 8321 --bind 127.0.0.1 --directory docs

Dados: powered by Wahapedia. Projeto pessoal, sem ligação à Games Workshop.
