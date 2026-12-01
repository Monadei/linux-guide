# -*- coding: utf-8 -*-
"""Вставка ASCII-фона (чёрная дыра) во все страницы linux-guide."""
import io
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
CSS_TAG = '<link rel="stylesheet" href="%scss/blackhole.css">'
JS_TAG = '<script src="%sjs/blackhole.js" defer></script>'

changed = 0
skipped = 0
nohead = 0

for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if not d.startswith('.')]
    for name in filenames:
        if not name.endswith('.html'):
            continue
        path = os.path.join(dirpath, name)
        rel = os.path.relpath(path, ROOT)
        depth = rel.count(os.sep)
        prefix = '../' * depth if depth else ''
        try:
            s = io.open(path, encoding='utf-8', errors='ignore').read()
        except Exception:
            continue
        if 'blackhole.js' in s:
            skipped += 1
            continue
        orig = s
        if '</head>' in s:
            s = s.replace('</head>', (CSS_TAG % prefix) + '\n</head>', 1)
        else:
            nohead += 1
        if '</body>' in s:
            s = s.replace('</body>', (JS_TAG % prefix) + '\n</body>', 1)
        else:
            s = s + '\n' + (JS_TAG % prefix) + '\n'
        if s != orig:
            io.open(path, 'w', encoding='utf-8', newline='').write(s)
            changed += 1

print('patched:', changed, 'skipped:', skipped, 'no-head:', nohead)
