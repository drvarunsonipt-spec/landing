/* PhysioBeats — shared behaviour for the content pages: floating header and
   mobile menu, booking-link attribution, footer year, and (where the libraries
   load) smooth scrolling with scroll-linked reveals like the homepage.
   The booking page also loads script.js for its form; it sets
   data-no-smooth on <body> so its date wheel keeps native scrolling. */
(function () {
  'use strict';
  // Same motion on every device: the phone's 'reduce animations' / battery-saver
  // setting is not used to switch the site's motion off (owner's choice).
  var reduce = false;
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  // ---------- Header / mobile menu ----------
  var hdr = document.getElementById('hdr');
  var burger = document.getElementById('burger');
  var lenis = null;
  function setMenu(open) {
    if (!hdr || !burger) return;
    hdr.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }
  if (burger) burger.addEventListener('click', function () { setMenu(!hdr.classList.contains('menu-open')); });
  $$('#mnav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // ---------- Booking-link attribution (carried to book.html in the URL) ----------
  $$('a[data-cta]').forEach(function (link) {
    var href = link.getAttribute('href') || '';
    if (href.indexOf('book.html') !== 0 || href.indexOf('src=') !== -1) return;
    link.setAttribute('href', href + (href.indexOf('?') === -1 ? '?' : '&') +
      'src=' + encodeURIComponent(link.getAttribute('data-cta') || 'direct'));
  });

  var y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());

  // ---------- Motion ----------
  // Mark the blocks that should rise into view as you scroll.
  $$('.page-heading, .content-card, .global-band, .inner-visual, .section-head').forEach(function (el) {
    if (!el.hasAttribute('data-rv')) el.setAttribute('data-rv', '');
  });
  var rv = $$('[data-rv]');
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var smooth = !document.body.hasAttribute('data-no-smooth');

  if (hasGsap && !reduce) {
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add('gs');

    if (window.Lenis && smooth) {
      lenis = new Lenis({ duration: 1.5, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // Page title block: items rise in one after another on load
    var heroItems = $$('.inner-hero .breadcrumbs, .inner-hero .eyebrow, .inner-hero .inner-title, .inner-hero .inner-lead, .inner-hero .inner-actions, .inner-hero .byline, .inner-hero .quick-answer, .inner-hero .timezone-pill, .book-page-intro > .container > *');
    if (heroItems.length) {
      gsap.fromTo(heroItems, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'power2.inOut', stagger: 0.15, delay: 0.05 });
    }

    var mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 800px)', mob: '(max-width: 799px)' }, function (ctx) {
      var end = ctx.conditions.desk ? 'top 30%' : 'top 78%';
      rv.forEach(function (el) {
        if (el.closest('.inner-hero')) {
          // Already on screen at load: just ease it in
          gsap.fromTo(el, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'power2.out', delay: 0.4 });
          return;
        }
        gsap.fromTo(el, { y: 80, opacity: 0 }, {
          y: 0, opacity: 1, ease: 'power2.inOut',
          scrollTrigger: { trigger: el, start: 'top 100%', end: end, scrub: 1 }
        });
      });
    });

    // Hero photo drifts slower than the page
    $$('.inner-visual img').forEach(function (img) {
      gsap.fromTo(img, { scale: 1.12 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // While a heading scrambles, keep its spaces where the real words have them. Without this the
    // random letters form one long word that can't wrap, and the page gets wider than a phone.
    function spacesKeeper(el) {
      var real = el.textContent.replace(/\s+/g, ' ').trim();
      return function () {
        var t = el.textContent;
        if (t === real || t.length !== real.length) return;
        var out = '';
        for (var i = 0; i < t.length; i++) out += real.charAt(i) === ' ' ? ' ' : t.charAt(i);
        if (out !== t) el.textContent = out;
      };
    }

    // Headings scramble into place once, if the plugin is available
    if (window.ScrambleTextPlugin) {
      gsap.registerPlugin(ScrambleTextPlugin);
      $$('.page-heading .h2').forEach(function (h) {
        if (h.children.length) return; // keep headings with inner markup intact
        ScrollTrigger.create({
          trigger: h, start: 'top 92%', once: true,
          onEnter: function () {
            gsap.to(h, { duration: 0.9, scrambleText: { text: '{original}', chars: 'lowerCase', speed: 0.4, revealDelay: 0.1 }, onUpdate: spacesKeeper(h) });
          }
        });
      });
    }

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  } else if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }

  // In-page links glide below the floating header
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var el = id.length > 1 && document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { offset: -90, duration: 1.4 });
      else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
