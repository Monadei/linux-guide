# -*- coding: utf-8 -*-
"""Откат хлебных крошек: убираем теги css/js из всех страниц."""
import io
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
pat_css = re.compile(r'\s*<link rel="stylesheet" href="(?:\.\./)*css/breadcrumb\.css">')
pat_js = re.compile(r'\s*<script src="(?:\.\./)*js/breadcrumb\.js" defer></script>')

changed = 0
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if not d.startswith('.')]
    for name in filenames:
        if not name.endswith('.html'):
            continue
        path = os.path.join(dirpath, name)
        try:
            s = io.open(path, encoding='utf-8', errors='ignore').read()
        except Exception:
            continue
        orig = s
        s = pat_css.sub('', s)
        s = pat_js.sub('', s)
        if s != orig:
            io.open(path, 'w', encoding='utf-8', newline='').write(s)
            changed += 1
print('reverted:', changed)
