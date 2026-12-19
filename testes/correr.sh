#!/bin/sh
cd "$(dirname "$0")/.." && /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m testes/regras.mjs
