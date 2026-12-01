/* ============================================================
   Правильная подсветка текущего раздела в шапке.
   На всех страницах в меню было активно «Главная» — скрипт
   снимает это и ставит акцент на реальный раздел.
   Разметку не меняет: только класс (цвет/фон уже в style.css).
   ============================================================ */
(function () {
  'use strict';

  var SECTIONS = ['distros', 'guides', 'kali'];

  function run() {
    var nav = document.getElementById('mainNav');
    if (!nav) return;

    var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
    if (!links.length) return;

    var segs = location.pathname.split('/').filter(Boolean);
    var file = segs.length ? segs[segs.length - 1] : 'index.html';
    if (file.indexOf('.') < 0) file = 'index.html';
    var dirs = segs.slice(0, -1);

    var section = null;
    for (var i = 0; i < dirs.length; i++) {
      if (SECTIONS.indexOf(dirs[i]) >= 0) { section = dirs[i]; break; }
    }

    // снимаем неверную подсветку
    links.forEach(function (a) {
      a.classList.remove('active');
      if (a.getAttribute('aria-current')) a.removeAttribute('aria-current');
    });

    var current = null;
    links.forEach(function (a) {
      var href = (a.getAttribute('href') || '').replace(/^\.\//, '');
      if (section) {
        if (href.indexOf(section + '/') >= 0) current = a;
      } else {
        var plain = href.replace(/^(\.\.\/)+/, '');
        if (plain === file) current = a;
      }
    });

    if (current) {
      current.classList.add('active');
      current.setAttribute('aria-current', 'page');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
