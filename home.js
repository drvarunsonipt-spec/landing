/* PhysioBeats — dark homepage interactions.
   Motion: Lenis (smooth scroll) + GSAP ScrollTrigger (scroll-linked, scrubbed
   animation). If either library fails to load, a plain fallback keeps every
   section visible and working. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var lenis = null;
  var HEADER = 76;

  // ---------- Smooth scroll ----------
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis && !reduce) {
    lenis = new Lenis({
      duration: 1.3,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true
    });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    }
  }

  // In-page links glide to their section, below the fixed header
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var el = id.length > 1 && document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { offset: -HEADER, duration: 1.4 });
      else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - HEADER, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  // ---------- Header ----------
  var hdr = document.getElementById('hdr');
  var burger = document.getElementById('burger');
  function onScroll() { hdr.classList.toggle('is-solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  function setMenu(open) {
    hdr.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }
  burger.addEventListener('click', function () { setMenu(!hdr.classList.contains('menu-open')); });
  document.querySelectorAll('#mnav a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });

  // ---------- Letter: split into words ----------
  var letter = document.getElementById('letter');
  var words = [];
  if (letter) {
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
  }

  var rv = gsapArray('[data-rv]');
  function gsapArray(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  if (hasGsap && !reduce) {
    document.documentElement.classList.add('gs');
    var mm = gsap.matchMedia();

    // Hero: staggered entrance on load
    var heroItems = gsapArray('.hero [data-rv]');
    gsap.fromTo(heroItems, { y: 60, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1.2, ease: 'power3.out', stagger: 0.15, delay: 0.15
    });

    // Hero background: slow zoom-out and drift as you scroll away
    gsap.fromTo('.hero__media img, .hero__media video', { scale: 1.15 }, {
      scale: 1, yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero__in', {
      yPercent: -18, opacity: 0.15, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    // Everything else: rises and fades in, tied to scroll position
    mm.add({ desk: '(min-width: 800px)', mob: '(max-width: 799px)' }, function (ctx) {
      var end = ctx.conditions.desk ? 'top 55%' : 'top 75%';
      rv.forEach(function (el) {
        if (el.closest('.hero')) return;
        gsap.fromTo(el, { y: 80, opacity: 0 }, {
          y: 0, opacity: 1, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 100%', end: end, scrub: 1 }
        });
      });
    });

    // Letter: words brighten one after another as you read down
    if (words.length) {
      var tl = gsap.timeline({
        scrollTrigger: { trigger: letter, start: 'top 80%', end: 'bottom 45%', scrub: 1 }
      });
      words.forEach(function (w, i) {
        tl.fromTo(w, { color: '#3a3f4a' }, {
          color: w.classList.contains('hl') ? '#2f8cff' : '#f4f6fb',
          duration: 1, ease: 'none'
        }, i * 0.35);
      });
    }

    // Programme + condition cards: gentle stagger already via data-rv; images float
    gsap.to('.case img', { y: -10, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });

    // Re-measure after fonts/images settle so trigger points stay accurate
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  } else {
    // Fallback: simple reveal, all words lit
    words.forEach(function (w) { w.classList.add('on'); });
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
  }

  function refreshSoon() { if (hasGsap) setTimeout(function () { ScrollTrigger.refresh(); }, 420); }

  // ---------- Recovery stages ----------
  var tabs = gsapArray('.stage-tab');
  var panels = gsapArray('.stage-panel');
  var cur = 0;
  function show(i) {
    var next = (i + tabs.length) % tabs.length;
    if (next === cur) return;
    cur = next;
    tabs.forEach(function (t, j) {
      t.setAttribute('aria-selected', j === cur);
      t.tabIndex = j === cur ? 0 : -1;
    });
    panels.forEach(function (p, j) { p.hidden = j !== cur; });
    var p = panels[cur];
    if (hasGsap && !reduce) {
      gsap.fromTo(p, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' });
      gsap.fromTo(p.querySelectorAll('.stage-grid > div'), { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.06, delay: 0.1 });
    }
    var tabBox = tabs[cur].parentNode;
    if (tabBox.scrollWidth > tabBox.clientWidth) {
      tabBox.scrollTo({ left: tabs[cur].offsetLeft - 20, behavior: 'smooth' });
    }
    refreshSoon();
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

  // ---------- FAQ ----------
  document.querySelectorAll('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      q.setAttribute('aria-expanded', q.getAttribute('aria-expanded') !== 'true');
      refreshSoon();
    });
  });

  // ---------- Count-up numbers ----------
  document.querySelectorAll('[data-count]').forEach(function (el) {
    if (!hasGsap || reduce) return;
    var end = Number(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
    var o = { v: 0 };
    el.textContent = '0' + suf;
    gsap.to(o, {
      v: end, duration: 2, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: function () { el.textContent = Math.round(o.v) + suf; }
    });
  });

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
