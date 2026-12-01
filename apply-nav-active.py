# -*- coding: utf-8 -*-
"""Вставка только скрипта подсветки раздела (без изменения разметки шапки)."""
import io
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
JS_TAG = '<script src="%sjs/nav-active.js" defer></script>'

changed = 0
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if not d.startswith('.')]
    for name in filenames:
        if not name.endswith('.html'):
            continue
        path = os.path.join(dirpath, name)
        depth = os.path.relpath(path, ROOT).count(os.sep)
        prefix = '../' * depth if depth else ''
        try:
            s = io.open(path, encoding='utf-8', errors='ignore').read()
        except Exception:
            continue
        if 'nav-active.js' in s:
            continue
        tag = JS_TAG % prefix
        if '</body>' in s:
            s = s.replace('</body>', tag + '\n</body>', 1)
        else:
            s += '\n' + tag + '\n'
        io.open(path, 'w', encoding='utf-8', newline='').write(s)
        changed += 1
print('patched:', changed)
