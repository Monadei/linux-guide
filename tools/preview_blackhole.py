# -*- coding: utf-8 -*-
"""Превью ASCII-чёрной дыры (порт той же математики, что в js/blackhole.js)."""
import math
import os
import sys

os.environ.setdefault('SDL_VIDEODRIVER', 'dummy')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, 'libs'))
import pygame

pygame.init()
pygame.display.set_mode((64, 64))

W, H = 1280, 720
RAMP = ' .,:;i1tLfCG08@'
CELL_W, CELL_H = 10, 15
ACCENT = (255, 176, 0)


def hash2(x, y):
    h = int(x) * 374761393 + int(y) * 668265263
    h &= 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFFFF) / 4294967295.0


def noise(x, y):
    xi, yi = math.floor(x), math.floor(y)
    xf, yf = x - xi, y - yi
    u, v = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
    a = hash2(xi, yi)
    b = hash2(xi + 1, yi)
    c = hash2(xi, yi + 1)
    d = hash2(xi + 1, yi + 1)
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v


def brightness(nx, ny, t):
    r = math.hypot(nx, ny)
    if r < 0.30:
        return 0.0
    ring = math.exp(-((r - 0.315) / 0.010) ** 2)
    halo = math.exp(-((r - 0.34) / 0.11) ** 2) * 0.22
    bend = 0.085 / (r * r)
    sx, sy = nx + nx * bend, ny + ny * bend
    star = noise(sx * 24 + 11, sy * 24 + 7)
    b = ((star - 0.86) * 3.2 if star > 0.86 else 0) * 0.22 + ring + halo
    dy = ny * 4.4
    dr = math.hypot(nx, dy)
    if 0.315 < dr < 1.10:
        ang = math.atan2(dy, nx)
        spiral = 0.5 + 0.5 * math.sin(ang * 3 + math.log(dr + 0.001) * 7 - t * 1.5)
        dopp = 0.45 + 0.55 * (0.5 + 0.5 * math.cos(ang + math.pi))
        band = math.exp(-((dr - 0.56) / 0.24) ** 2)
        b += spiral * band * dopp * 0.95
    return min(1.0, b)


surf = pygame.Surface((W, H))
surf.fill((7, 8, 12))
font = pygame.font.SysFont('consolas', int(CELL_H * 0.95))
if font is None:
    font = pygame.font.Font(None, int(CELL_H * 0.95))

T = 3.0
cols = W // CELL_W + 1
rows = H // CELL_H + 1
scale = min(W, H) * 0.95
cx, cy = W / 2, H / 2
for gy in range(rows):
    for gx in range(cols):
        px = (gx + 0.5) * CELL_W - cx
        py = (gy + 0.5) * CELL_H - cy
        b = brightness(px / scale, py / scale, T)
        if b < 0.045:
            continue
        lvl = 4 if b > 0.82 else (3 if b > 0.6 else (2 if b > 0.38 else (1 if b > 0.2 else 0)))
        k = (lvl + 1) / 5.0
        c = (min(255, int(ACCENT[0] * k + 255 * k ** 3 * 0.55)),
             min(255, int(ACCENT[1] * k + 255 * k ** 3 * 0.55)),
             min(255, int(ACCENT[2] * k + 255 * k ** 3 * 0.55)))
        hsh = hash2(gx, gy)
        idx = int(b * (len(RAMP) - 1) + (hsh - 0.5) * 1.6)
        idx = max(0, min(len(RAMP) - 1, idx))
        spr = font.render(RAMP[idx], True, c)
        surf.blit(spr, (gx * CELL_W, gy * CELL_H))

# свечение
glow = pygame.Surface((W, H), pygame.SRCALPHA)
for rr in range(int(scale * 0.42), 0, -6):
    a = int(26 * (1 - rr / (scale * 0.42)) ** 2)
    pygame.draw.circle(glow, (255, 150, 60, a), (int(cx), int(cy)), rr)
surf.blit(glow, (0, 0))

pygame.image.save(surf, os.path.join(HERE, 'preview_blackhole.png'))
print('saved preview')
