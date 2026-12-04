/* PhysioBeats — dark homepage interactions. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header: solid on scroll, mobile menu toggle
  var hdr = document.getElementById('hdr');
  var burger = document.getElementById('burger');
  function onScroll() { hdr.classList.toggle('is-solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  burger.addEventListener('click', function () {
    var open = hdr.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('#mnav a').forEach(function (a) {
    a.addEventListener('click', function () {
      hdr.classList.remove('menu-open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });

  // Reveal on scroll
  var rv = document.querySelectorAll('[data-rv]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  // Letter: split into words, light them up as the reader scrolls
  var letter = document.getElementById('letter');
  if (letter) {
    var words = [];
    letter.querySelectorAll('p, li').forEach(function (el) {
      var hl = el.hasAttribute('data-hl');
      var parts = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      parts.forEach(function (w, i) {
        var s = document.createElement('span');
        s.className = 'w' + (hl ? ' hl' : '');
        s.textContent = w;
        el.appendChild(s);
        if (i < parts.length - 1) el.appendChild(document.createTextNode(' '));
        words.push(s);
      });
    });
    function lightWords() {
      var line = window.innerHeight * 0.72;
      for (var i = 0; i < words.length; i++) {
        words[i].classList.toggle('on', reduce || words[i].getBoundingClientRect().top < line);
      }
    }
    window.addEventListener('scroll', lightWords, { passive: true });
    window.addEventListener('resize', lightWords);
    lightWords();
  }

  // Recovery stages: tabs + prev/next
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.stage-tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.stage-panel'));
  var cur = 0;
  function show(i) {
    cur = (i + tabs.length) % tabs.length;
    tabs.forEach(function (t, j) {
      t.setAttribute('aria-selected', j === cur);
      t.tabIndex = j === cur ? 0 : -1;
    });
    panels.forEach(function (p, j) {
      p.hidden = j !== cur;
      if (j === cur) { p.classList.remove('anim'); void p.offsetWidth; p.classList.add('anim'); }
    });
    tabs[cur].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); tabs[cur].focus(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); tabs[cur].focus(); }
    });
  });
  document.querySelectorAll('[data-stage]').forEach(function (b) {
    b.addEventListener('click', function () { show(cur + Number(b.getAttribute('data-stage'))); });
  });

  // FAQ accordion
  document.querySelectorAll('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var open = q.getAttribute('aria-expanded') === 'true';
      q.setAttribute('aria-expanded', !open);
    });
  });

  // Count-up numbers
  var nums = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, end = Number(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
        var t0 = performance.now();
        (function tick(t) {
          var k = Math.min(1, (t - t0) / 1600);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suf;
          if (k < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { co.observe(n); });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
