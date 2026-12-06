/* PhysioBeats — shared behaviour for the content pages: floating header and
   mobile menu, booking-link attribution, footer year, and (where the libraries
   load) smooth scrolling with scroll-linked reveals like the homepage,
   including reading text that turns from grey to white word by word.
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

    // Reading text: like the letter on the homepage, each word starts dark grey and turns
    // white in turn as you scroll down. The page title block, forms, buttons and links keep
    // their colours; small print (captions, references, the disclaimer) only reaches its own grey.
    var READ = 'p, li, figcaption, dd';
    var KEEP = '.inner-hero, form, nav, a, button, .btn, svg, [aria-hidden="true"], [data-no-fade]';
    var SMALL = '.disclaimer, .ref-list, .cite, figcaption';
    var reading = [];
    $$('main p, main li, main figcaption, main dd').forEach(function (block) {
      if (block.closest(KEEP)) return;
      var words = [], texts = [];
      var walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null, false);
      while (walk.nextNode()) texts.push(walk.currentNode);
      texts.forEach(function (node) {
        var parent = node.parentNode;
        if (!/\S/.test(node.nodeValue) || parent.closest(READ) !== block || parent.closest(KEEP)) return;
        var frag = document.createDocumentFragment();
        node.nodeValue.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (!/\S/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span');
          w.className = 'rw';
          w.textContent = part;
          frag.appendChild(w);
          words.push(w);
        });
        parent.replaceChild(frag, node);
      });
      if (words.length) reading.push({ el: block, words: words });
    });
    // Each word's final colour, read once all words are wrapped (one style pass, not one per block)
    reading.forEach(function (r) {
      r.to = r.words.map(function (w) { return w.parentNode.closest(SMALL) ? getComputedStyle(w).color : '#ffffff'; });
    });
    // Where an element sits on the page, ignoring any movement
    function pageTop(el) { var t = 0; for (var n = el; n; n = n.offsetParent) t += n.offsetTop; return t; }
    // The tallest the screen gets. Phone and tablet browsers (Safari on iPhone and iPad) hide
    // their toolbars as you scroll down, so the screen grows and the page scrolls a little less
    // far; finishing the last lines within that shorter distance keeps them from staying grey.
    var tallest = 0;
    function measureTallest() {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
      document.body.appendChild(probe);
      tallest = Math.max(window.innerHeight, probe.offsetHeight);
      document.body.removeChild(probe);
    }
    measureTallest();
    ScrollTrigger.addEventListener('refreshInit', measureTallest);

    var mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 800px)', mob: '(max-width: 799px)' }, function (ctx) {
      // Like the letter on the homepage, one point moves down through the text and each word turns
      // white as the point passes it, in reading order: never several lines half-white at once.
      // The point sits 60% of the way down the screen (78% on phones), the middle of where the
      // letter's own point travels. In the last screen of the page it speeds up to the bottom edge,
      // so every word is white by the time you can't scroll any further.
      var grey = ctx.conditions.desk ? '#404040' : '#5a5a5a';
      var line = ctx.conditions.desk ? 0.60 : 0.78;
      // The scroll position at which the point reaches a given height on the page
      function reach(y) {
        var vh = window.innerHeight;
        var last = document.documentElement.scrollHeight - tallest - 4; // as far as the page surely scrolls
        var fast = last - vh * (1 - line);                             // where the point starts to speed up
        var s = y - vh * line;
        return s <= fast ? s : Math.min(fast + (s - fast) / 2, last);
      }
      reading.forEach(function (r) {
        // From the block's first word to its last (a list inside a list item has its own timing)
        var firstWord = r.words[0], lastWord = r.words[r.words.length - 1];
        function end() { return reach(pageTop(lastWord) + lastWord.offsetHeight); }
        gsap.fromTo(r.words, { color: grey }, {
          color: function (i) { return r.to[i]; },
          ease: 'none',
          stagger: { each: 0.3 },
          scrollTrigger: {
            trigger: r.el, scrub: true, end: end,
            start: function () { return Math.min(reach(pageTop(firstWord)), end() - 1); }
          }
        });
      });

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
