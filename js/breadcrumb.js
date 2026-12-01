/* ============================================================
   Хлебные крошки: «Главная / Раздел / Страница» в шапке
   Плюс подсветка текущего раздела в меню.
   ============================================================ */
(function () {
  'use strict';

  var SECTIONS = {
    distros: { label: 'Дистрибутивы', index: 'distros/index.html' },
    guides: { label: 'Гайды', index: 'guides/index.html' },
    kali: { label: 'Kali', index: 'kali/index.html' },
    icons: { label: 'Иконки', index: 'icons-themes.html' },
    audio: { label: 'Звук', index: 'audio/' }
  };

  function cleanTitle(t) {
    if (!t) return '';
    t = t.replace(/\s*[—–|]\s*[^—–|]*$/, '').trim();
    t = t.replace(/\s+-\s+[^-]*$/, '').trim();
    return t;
  }

  function pageLabel() {
    var h1 = document.querySelector('main h1, article h1, .content h1, h1');
    if (h1) {
      var t = (h1.textContent || '').replace(/\s+/g, ' ').trim();
      if (t) return t;
    }
    return cleanTitle(document.title) || 'Страница';
  }

  function homeHref() {
    var a = document.querySelector('#mainNav a[href$="index.html"]') ||
            document.querySelector('.site-header a[href$="index.html"]');
    if (a) return a.getAttribute('href');
    var p = location.pathname.split('/');
    p.pop();
    return '../'.repeat(Math.max(0, p.length - 1)) + 'index.html';
  }

  function build() {
    var header = document.querySelector('.site-header .header-inner') ||
                 document.querySelector('.site-header') ||
                 document.querySelector('header');
    if (!header) return;

    var home = homeHref();
    var root = home.replace(/index\.html$/, '');
    var segs = location.pathname.split('/').filter(Boolean);
    var file = segs.length ? segs[segs.length - 1] : 'index.html';
    var dirs = file.indexOf('.') >= 0 ? segs.slice(0, -1) : segs;

    var sectionKey = null;
    for (var i = 0; i < dirs.length; i++) {
      if (SECTIONS[dirs[i]]) { sectionKey = dirs[i]; break; }
    }

    var bar = document.createElement('div');
    bar.id = 'crumbBar';
    bar.setAttribute('aria-label', 'Вы находитесь здесь');

    var parts = [];
    var atRoot = (file === 'index.html' && !sectionKey);
    parts.push(atRoot
      ? '<span class="crumb-here">Главная</span>'
      : '<a class="crumb-home" href="' + home + '">Главная</a>');

    if (sectionKey) {
      var sec = SECTIONS[sectionKey];
      var isSectionIndex = (file === 'index.html' && dirs[dirs.length - 1] === sectionKey);
      if (isSectionIndex) {
        parts.push('<span class="crumb-here">' + sec.label + '</span>');
      } else {
        parts.push('<a href="' + root + sec.index + '">' + sec.label + '</a>');
      }
    } else if (dirs.length && !atRoot) {
      var d = dirs[dirs.length - 1];
      parts.push('<a href="' + root + d + '/index.html">' + d + '</a>');
    }

    if (file !== 'index.html' || sectionKey) {
      parts.push('<span class="crumb-here">' + pageLabel() + '</span>');
    }

    bar.innerHTML = parts.join('<span class="crumb-sep">/</span>');
    header.appendChild(bar);

    // активный раздел в меню
    var nav = document.getElementById('mainNav');
    if (nav) {
      var links = nav.querySelectorAll('a');
      for (var k = 0; k < links.length; k++) {
        var href = links[k].getAttribute('href') || '';
        if (sectionKey && href.indexOf(sectionKey + '/') === 0 &&
            !(file === 'index.html' && dirs[dirs.length - 1] === sectionKey)) {
          links[k].classList.add('nav-current');
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
