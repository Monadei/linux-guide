/* ============================================================
   ASCII BLACK HOLE — фон на весь сайт (linux-guide)
   Канвас с символьным шейдером: гравитационная линза, фотонное
   кольцо, аккреционный диск с доплером. Всё на ASCII-символах.
   ============================================================ */
(function () {
  'use strict';

  var RAMP = ' .,:;i1tfLCG08@';           // 15 ступеней плотности
  var LEVELS = 5;                          // сколько цветовых ступеней в атласе
  var reduced = window.matchMedia &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var canvas, ctx, veil, atlas, atlasCtx, cellW, cellH, cols, rows, dpr;
  var t0 = performance.now();
  var frame = 0;
  var last = 0;
  var running = true;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };

  function hash2(x, y) {
    var h = x * 374761393 + y * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967295;
  }

  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi), b = hash2(xi + 1, yi);
    var c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  }

  var theme = { accent: '#ffb000', bg: '#0a0a0a' };

  function readVar(name, fallback) {
    var v = '';
    try {
      v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    } catch (e) {}
    if (!v) {
      try {
        v = getComputedStyle(document.body).getPropertyValue(name).trim();
      } catch (e) {}
    }
    return v || fallback;
  }

  function readTheme() {
    theme.accent = readVar('--accent', '#ffb000');
    theme.bg = readVar('--bg', '#0a0a0a');
  }

  function accent() { return theme.accent; }

  function bgColor() {
    var c = parseColor(theme.bg);
    // затемняем фон темы, чтобы дыра читалась
    return 'rgb(' + Math.round(c[0] * 0.55) + ',' +
           Math.round(c[1] * 0.55) + ',' + Math.round(c[2] * 0.55) + ')';
  }

  function parseColor(c) {
    if (c.charAt(0) === '#') {
      if (c.length === 4) {
        return [parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16), parseInt(c[3] + c[3], 16)];
      }
      return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)];
    }
    var m = c.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : [255, 176, 0];
  }

  function buildAtlas() {
    var ac = parseColor(accent());
    atlas = document.createElement('canvas');
    cellW = Math.max(7, Math.round(window.innerWidth / 150));
    cellH = Math.round(cellW * 1.45);
    atlas.width = RAMP.length * cellW;
    atlas.height = LEVELS * cellH;
    atlasCtx = atlas.getContext('2d');
    atlasCtx.clearRect(0, 0, atlas.width, atlas.height);
    atlasCtx.font = (cellH * 0.92) + 'px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    atlasCtx.textAlign = 'center';
    atlasCtx.textBaseline = 'middle';
    for (var l = 0; l < LEVELS; l++) {
      var k = (l + 1) / LEVELS;                 // 0.2 .. 1.0
      var r = Math.round(ac[0] * k + 255 * Math.pow(k, 3) * 0.55);
      var g = Math.round(ac[1] * k + 255 * Math.pow(k, 3) * 0.55);
      var b = Math.round(ac[2] * k + 255 * Math.pow(k, 3) * 0.55);
      atlasCtx.fillStyle = 'rgb(' + Math.min(255, r) + ',' + Math.min(255, g) + ',' + Math.min(255, b) + ')';
      for (var c = 0; c < RAMP.length; c++) {
        atlasCtx.fillText(RAMP[c], c * cellW + cellW / 2, l * cellH + cellH / 2);
      }
    }
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx = canvas.getContext('2d', { alpha: false });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildAtlas();
    cols = Math.ceil(w / cellW);
    rows = Math.ceil(h / cellH);
  }

  /* яркость клетки: 0..1 */
  function brightness(nx, ny, t) {
    var r = Math.sqrt(nx * nx + ny * ny);
    if (r < 0.30) return 0;                       // горизонт событий
    var ring = Math.exp(-Math.pow((r - 0.315) / 0.010, 2));
    var halo = Math.exp(-Math.pow((r - 0.34) / 0.11, 2)) * 0.22;
    // линза: искривляем выборку звёзд к центру
    var bend = 0.085 / (r * r);
    var sx = nx + nx * bend, sy = ny + ny * bend;
    var star = noise(sx * 24 + 11, sy * 24 + 7);
    var b = (star > 0.86 ? (star - 0.86) * 3.2 : 0) * 0.22 + ring + halo;
    // аккреционный диск (наклонный эллипс)
    var dy = ny * 4.4;
    var dr = Math.sqrt(nx * nx + dy * dy);
    if (dr > 0.315 && dr < 1.10) {
      var ang = Math.atan2(dy, nx);
      var spiral = 0.5 + 0.5 * Math.sin(ang * 3 + Math.log(dr + 0.001) * 7 - t * 1.5);
      var dopp = 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(ang + Math.PI));
      var band = Math.exp(-Math.pow((dr - 0.56) / 0.24, 2));
      b += spiral * band * dopp * 0.95;
    }
    return b > 1 ? 1 : b;
  }

  function draw(now) {
    if (!running) return;
    var t = (now - t0) / 1000;
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;

    var w = window.innerWidth, h = window.innerHeight;
    // фон
    ctx.fillStyle = bgColor();
    ctx.fillRect(0, 0, w, h);

    var cx = w / 2 + mouse.x * 14;
    var cy = h / 2 + mouse.y * 14;
    var scale = Math.min(w, h) * 0.95;

    for (var gy = 0; gy < rows; gy++) {
      for (var gx = 0; gx < cols; gx++) {
        var px = (gx + 0.5) * cellW - cx;
        var py = (gy + 0.5) * cellH - cy;
        var nx = px / scale, ny = py / scale;
        var b = brightness(nx, ny, t);
        if (b < 0.045) continue;
        var lvl = b > 0.82 ? 4 : (b > 0.6 ? 3 : (b > 0.38 ? 2 : (b > 0.2 ? 1 : 0)));
        // плотность символа = яркость клетки (+ лёгкий шум)
        var hsh = hash2(gx, gy);
        var idx = Math.floor(b * (RAMP.length - 1) + (hsh - 0.5) * 1.6);
        if (idx < 0) idx = 0;
        if (idx >= RAMP.length) idx = RAMP.length - 1;
        if (b > 0.5 && hash2(gx * 7, gy * 13) > 0.985) {
          idx = Math.min(RAMP.length - 1, idx + 2);
        }
        ctx.drawImage(atlas, idx * cellW, lvl * cellH, cellW, cellH,
                      gx * cellW, gy * cellH, cellW, cellH);
      }
    }
    // мягкое свечение в центре
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.42);
    g.addColorStop(0, 'rgba(255,150,60,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    if (reduced) { running = false; return; }
    frame++;
  }

  function loop(now) {
    if (now - last < 32) { requestAnimationFrame(loop); return; }
    last = now;
    draw(now);
    if (running) requestAnimationFrame(loop);
  }

  function refreshTheme() {
    var prev = theme.accent + '|' + theme.bg;
    readTheme();
    if (theme.accent + '|' + theme.bg !== prev) {
      buildAtlas();
      if (canvas) canvas.style.background = bgColor();
    }
  }

  function init() {
    readTheme();
    canvas = document.createElement('canvas');
    canvas.id = 'ascii-hole';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.background = bgColor();
    veil = document.createElement('div');
    veil.id = 'ascii-hole-veil';
    veil.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(veil, document.body.firstChild);
    document.body.insertBefore(canvas, document.body.firstChild);
    resize();
    window.addEventListener('resize', function () {
      clearTimeout(window.__ahT);
      window.__ahT = setTimeout(resize, 180);
    });
    window.addEventListener('mousemove', function (e) {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    document.addEventListener('visibilitychange', function () {
      running = !document.hidden;
      if (running) requestAnimationFrame(loop);
    });
    // реакция на смену темы (data-site-theme / body.theme-* / picker)
    try {
      var obs = new MutationObserver(function () { refreshTheme(); });
      obs.observe(document.documentElement, {
        attributes: true, attributeFilter: ['data-site-theme', 'class', 'style']
      });
      obs.observe(document.body, {
        attributes: true, attributeFilter: ['class', 'style', 'data-site-theme']
      });
    } catch (e) {}
    setInterval(refreshTheme, 1200);
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
