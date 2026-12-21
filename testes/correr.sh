#!/bin/sh
cd "$(dirname "$0")/.." || exit 1
J=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
$J -m testes/regras.mjs && $J -m testes/batalha.mjs && $J -m testes/armies.mjs && $J -m testes/dano.mjs && $J -m testes/matchup.mjs && $J -m testes/planos.mjs && $J -m testes/jogadas.mjs && $J -m testes/sugestoes.mjs && $J -m testes/historico.mjs && $J -m testes/tacticas.mjs && $J -m testes/jogadores.mjs && $J -m testes/efeitos.mjs && $J -m testes/sync.mjs && $J -m testes/plano.mjs
