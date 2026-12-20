#!/bin/sh
# Refaz as listas sugeridas a partir de listas reais. --buscar procura antes relatórios novos.
# Listas novas sem análise ficam de fora: lê GUIA.md e os dossiês, escreve a análise em analises/, e corre outra vez.
cd "$(dirname "$0")/../.." || exit 1
python3 ferramentas/meta.py "$@" || exit 1
J=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc; D=dados/meta
$J -e "globalThis.HOJE='$(date +%Y-%m-%d)'" -m ferramentas/meta/sugerir.mjs > $D/previsao.json &&
$J -m ferramentas/meta/reais.mjs > $D/reais.json &&
$J -e "globalThis.ENTRADA='$D/reais.json'" -m ferramentas/meta/factos.mjs > $D/factos.json &&
python3 ferramentas/meta/dossies.py > /dev/null && python3 ferramentas/meta/juntar.py &&
python3 ferramentas/meta/jogadores.py && $J -e "globalThis.HOJE='$(date +%Y-%m-%d)'" -m ferramentas/meta/jogadores.mjs > $D/jogadores.out && mv $D/jogadores.out docs/jogadores.json
