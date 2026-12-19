#!/bin/sh
# Refaz as listas sugeridas. Demora alguns minutos. --buscar procura antes relatórios novos.
cd "$(dirname "$0")/../.." || exit 1
python3 ferramentas/meta.py "$@" || exit 1
J=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
$J -e "globalThis.HOJE='$(date +%Y-%m-%d)'" -m ferramentas/meta/sugerir.mjs > docs/sugestoes.novo && python3 -c "import json;d=json.load(open('docs/sugestoes.novo'));print(sum(map(len,d['fac'].values())),'listas sugeridas')" && mv docs/sugestoes.novo docs/sugestoes.json
