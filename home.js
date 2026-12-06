/* PhysioBeats — dark homepage interactions.
   Motion: Lenis (smooth scroll) + GSAP ScrollTrigger (scroll-linked, scrubbed
   animation) + ScrambleText (heading and button text effect). If the
   libraries fail to load, a plain fallback keeps every section visible. */
(function () {
  'use strict';
  // Same motion on every device: the phone's 'reduce animations' / battery-saver
  // setting is not used to switch the site's motion off (owner's choice).
  var reduce = false;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var hasScramble = hasGsap && !!window.ScrambleTextPlugin;
  var lenis = null;
  var HEADER = 100;
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  // ---------- Smooth scroll ----------
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (hasScramble) gsap.registerPlugin(ScrambleTextPlugin);
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.5, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    }
  }

  // In-page links glide to their section, below the floating header
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var el = id.length > 1 && document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { offset: -HEADER + 30, duration: 1.6 });
      else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - HEADER + 30, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  // ---------- Header (mobile menu) ----------
  var hdr = document.getElementById('hdr');
  var burger = document.getElementById('burger');
  function setMenu(open) {
    hdr.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
  }
  burger.addEventListener('click', function () { setMenu(!hdr.classList.contains('menu-open')); });
  $$('#mnav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  // ---------- Letter: split into words ----------
  var letter = document.getElementById('letter');
  var words = [], metaWords = [];
  var letterMeta = document.querySelector('.letter__meta');
  if (letterMeta) {
    $$('p', letterMeta).forEach(function (el) {
      var parts = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      parts.forEach(function (w, i) {
        var s = document.createElement('span');
        s.className = 'w';
        s.textContent = w;
        el.appendChild(s);
        if (i < parts.length - 1) el.appendChild(document.createTextNode(' '));
        metaWords.push(s);
      });
    });
  }
  if (letter) {
    $$('p, li', letter).forEach(function (el) {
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

  var rv = $$('[data-rv]');

  if (hasGsap && !reduce) {
    document.documentElement.classList.add('gs');

    // Hero: items rise in one after another on load
    gsap.fromTo('.up', { y: 70, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1.1, ease: 'power2.inOut', stagger: 0.25, delay: 0.1
    });

    // Hero background drifts and the copy lifts away as you scroll
    gsap.fromTo('.hero__bg > *', { scale: 1.15 }, {
      scale: 1, yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero__in', {
      yPercent: window.innerWidth < 800 ? 0 : -18, opacity: 0.15, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    var RISE = 80;   // how far sections rise as they fade in (px)
    var mm = gsap.matchMedia();
    mm.add({ desk: '(min-width: 800px)', mob: '(max-width: 799px)' }, function (ctx) {
      var desk = ctx.conditions.desk;

      // Sections rise and fade in, tied to scroll position
      rv.forEach(function (el) {
        gsap.fromTo(el, { y: RISE, opacity: 0 }, {
          y: 0, opacity: 1, ease: 'power2.inOut',
          scrollTrigger: { trigger: el, start: desk ? 'top 100%' : 'top 98%', end: desk ? 'top 30%' : 'top 78%', scrub: desk ? 1 : 0.5 }
        });
      });

      // Giant outline "01 → 05" slides apart into place
      gsap.fromTo('#bigNum span:first-child', { xPercent: -30, opacity: 0 }, {
        xPercent: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '#bigNum', start: 'top 95%', end: 'top 45%', scrub: 1 }
      });
      gsap.fromTo('#bigNum span:last-child', { xPercent: 30, opacity: 0 }, {
        xPercent: 0, opacity: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '#bigNum', start: 'top 95%', end: 'top 45%', scrub: 1 }
      });
      gsap.fromTo('#bigNum svg', { scaleX: 0, transformOrigin: '0 50%' }, {
        scaleX: 1, ease: 'power2.out',
        scrollTrigger: { trigger: '#bigNum', start: 'top 90%', end: 'top 45%', scrub: 1 }
      });

      // Boost banner photo drifts slower than the page
      gsap.fromTo('.boost__bg', { yPercent: -8 }, {
        yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: '.boost', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // Where an element sits on the page, ignoring any movement
    function pageTop(el) { var y = 0; for (var n = el; n; n = n.offsetParent) y += n.offsetTop; return y; }
    var hasMeta = !!(letterMeta && metaWords.length);
    var riseEase = gsap.parseEase('power2.inOut');
    // Where a point of the "From the desk of…" lines shows on screen at scroll position s,
    // including how far they are still risen-in at that moment
    function metaOnScreen(s, below) {
      var y = pageTop(letterMeta) + below - s;
      var rise = ScrollTrigger.getAll().filter(function (t) {
        return t.trigger === letterMeta && t.animation && t.animation.targets()[0] === letterMeta;
      })[0];
      if (rise && rise.end > rise.start) {
        var p = Math.min(1, Math.max(0, (s - rise.start) / (rise.end - rise.start)));
        y += RISE * (1 - riseEase(p));
      }
      return y;
    }
    // Scroll position at which that point of the lines is seen at a given share of the screen height
    function whenSeenAt(below, share) {
      var lo = 0, hi = pageTop(letterMeta) + below + window.innerHeight;
      for (var i = 0; i < 40; i++) {
        var mid = (lo + hi) / 2;
        if (metaOnScreen(mid, below) > window.innerHeight * share) lo = mid; else hi = mid;
      }
      return hi;
    }
    // Start when the top of the lines is seen at line A (80% down the screen); finish when their bottom reaches 66%
    function metaStart() { return whenSeenAt(0, 0.80); }
    function metaEnd() { return whenSeenAt(letterMeta.offsetHeight, 0.66); }

    // Letter: each word brightens in turn as you read down, after the "From the desk of…" lines are done
    if (words.length) {
      gsap.fromTo(words, { color: window.innerWidth < 800 ? '#5a5a5a' : '#404040' }, {
        color: function (i, w) { return w.classList.contains('hl') ? '#36b0ff' : '#ffffff'; },
        ease: 'none',
        stagger: { each: 0.3 },
        scrollTrigger: {
          trigger: letter,
          start: function () { var own = pageTop(letter) - window.innerHeight * 0.80; return hasMeta ? Math.max(own, metaEnd()) : own; },
          end: window.innerWidth < 800 ? 'bottom 75%' : 'bottom 40%', scrub: true, refreshPriority: -1
        }
      });
    }

    if (hasMeta) {
      gsap.fromTo(metaWords, { color: window.innerWidth < 800 ? '#5a5a5a' : '#404040' }, {
        color: '#ffffff',
        ease: 'none',
        stagger: { each: 0.3 },
        scrollTrigger: { trigger: letterMeta, start: metaStart, end: metaEnd, scrub: true, refreshPriority: -1 }
      });
    }

    // Gentle float on the result photo
    gsap.to('.bob', { y: -12, duration: 2, ease: 'power1.inOut', yoyo: true, repeat: -1 });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  } else {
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

  // ---------- Scrambled text: headings once on arrival, buttons on hover ----------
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

  if (hasScramble && !reduce) {
    $$('[data-scramble]').forEach(function (h) {
      // Scramble each text node so <b> accents and <br> keep their markup
      var targets = $$('b', h);
      var plain = document.createElement('span');
      while (h.firstChild && h.firstChild.nodeName !== 'B' && h.firstChild.nodeName !== 'BR') plain.appendChild(h.firstChild);
      h.insertBefore(plain, h.firstChild);
      // The scramble trims the words it animates, so the space before a <b> accent lives outside them
      if (/\s$/.test(plain.textContent)) {
        plain.textContent = plain.textContent.replace(/\s+$/, '');
        h.insertBefore(document.createTextNode(' '), plain.nextSibling);
      }
      targets.unshift(plain);
      ScrollTrigger.create({
        trigger: h, start: 'top 92%', once: true,
        onEnter: function () {
          targets.forEach(function (t, i) {
            gsap.to(t, {
              duration: 0.9, delay: i * 0.15,
              scrambleText: { text: '{original}', chars: 'lowerCase', speed: 0.4, revealDelay: 0.1 },
              onUpdate: spacesKeeper(t)
            });
          });
        }
      });
    });
    $$('[data-hover-scramble]').forEach(function (b) {
      var original = b.textContent;
      b.addEventListener('mouseenter', function () {
        gsap.to(b, {
          duration: 0.45,
          scrambleText: { text: original, chars: 'lowerCase', speed: 0.5 },
          onInterrupt: function () { b.textContent = original; }
        });
      });
    });
  }

  function refreshSoon(ms) { if (hasGsap) setTimeout(function () { ScrollTrigger.refresh(); }, ms || 560); }

  // ---------- Hero background reel: silent, paused when off screen ----------
  var reel = document.getElementById('heroReel');
  if (reel) {
    reel.muted = true;
    // Upright phones get the upright cut (picked by <source media>); match its cover image
    if (window.matchMedia('(max-aspect-ratio: 3/4)').matches) reel.poster = 'assets/img/session-bg-tall.jpg';
    function playReel() { var p = reel.play(); if (p && p.catch) p.catch(function () {}); }
    // Low Power Mode / battery saver can block autoplay: start on the first touch or scroll
    function kick() {
      if (reel.paused) playReel();
      ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(function (ev) { window.removeEventListener(ev, kick); });
    }
    ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(function (ev) { window.addEventListener(ev, kick, { passive: true }); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { if (e[0].isIntersecting) playReel(); else reel.pause(); }).observe(reel);
    } else playReel();
  }

  // ---------- Stage accordion ----------
  $$('.acc-item').forEach(function (item) {
    var head = item.querySelector('.acc-head');
    head.addEventListener('click', function () {
      var open = !item.classList.contains('open');
      item.classList.toggle('open', open);
      head.setAttribute('aria-expanded', open);
      refreshSoon();
    });
  });

  // ---------- FAQ ----------
  $$('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      q.setAttribute('aria-expanded', q.getAttribute('aria-expanded') !== 'true');
      refreshSoon(500);
    });
  });

  // ---------- Testimonial slider ----------
  var track = document.getElementById('track');
  // Arrows only when there is more to scroll to
  function arrowsNeeded() {
    if (!track) return;
    var more = track.scrollWidth > track.clientWidth + 4;
    $$('[data-slide]').forEach(function (b) { b.hidden = !more; });
  }
  arrowsNeeded();
  window.addEventListener('resize', arrowsNeeded);
  window.addEventListener('load', arrowsNeeded);
  $$('[data-slide]').forEach(function (b) {
    b.addEventListener('click', function () {
      var card = track.firstElementChild;
      var step = card ? card.getBoundingClientRect().width + 20 : track.clientWidth;
      track.scrollBy({ left: step * Number(b.getAttribute('data-slide')), behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  // ---------- Count-up numbers ----------
  if (hasGsap && !reduce) {
    $$('[data-count]').forEach(function (el) {
      var end = Number(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
      var o = { v: 0 };
      // Lock the box at the final number's width so nothing beside it moves
      // while counting. Re-measure once the web font has loaded.
      el.style.display = 'inline-block';
      function lock() {
        var cur = el.textContent;
        el.style.minWidth = '';
        el.textContent = end + suf;
        el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + 'px';
        el.textContent = cur;
      }
      lock();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(lock);
      el.textContent = '0' + suf;
      gsap.to(o, {
        v: end, duration: 2.2, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onUpdate: function () { el.textContent = Math.round(o.v) + suf; },
        onComplete: function () { el.textContent = end + suf; }
      });
    });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
