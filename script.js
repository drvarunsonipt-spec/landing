/* =========================================================================
   Dr. Varun Soni (PT) — Online Physiotherapy · V4
   Scroll-driven motion engine (rAF-based — reliable where IO isn't),
   spine section nav, tilt/parallax/magnetic details, FAQ,
   scroll-wheel date/time picker, and the booking → WhatsApp handoff.

   V4 funnel rule: there are no direct-DM WhatsApp links anywhere. The only
   route to WhatsApp is a completed booking form, so every conversation
   starts with the patient's details already in hand.
   ========================================================================= */
(function () {
  "use strict";

  var WA = "919680049176";

  /* ---------- clinic portal ----------
     The portal records the booking and answers what times are still free.
     Point PORTAL at your own deployment; the two paths under it are fixed.

     Left blank, the page still works end to end exactly as before: the
     booking goes straight to WhatsApp, and the wheel offers every time in the
     opening window. Nothing here is a secret — the availability feed returns
     free gaps and nothing else, never a patient, a name or a count. */
  var PORTAL = "https://pbms.physiobeats.co.in";
  var API = PORTAL ? PORTAL + "/api/public/booking" : "";
  var SLOTS_API = PORTAL ? PORTAL + "/api/public/slots" : "";

  /* Approved-patient reviews. Deliberately its own constant and deliberately
     blank: the booking endpoint is POST-only, so the old `API + "?action=reviews"`
     call answered 405 on every single pageview and logged a CORS error in every
     visitor's console while never showing anything. Set this only to a URL that
     really returns { reviews: [...] }. */
  var REVIEWS_API = "";

  /* Which therapist the website books with.
     Blank means the clinic's first therapist, which is the principal. Set an
     id here only if bookings should go to somebody else. It must be ONE
     therapist: pooling everybody would mean a colleague with an empty diary
     makes every hour look free, and nothing would ever show as taken. */
  var BOOK_WITH = "";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- shared rAF scroll/resize dispatcher ---------- */
  var fns = [];
  function onScroll(fn) { fns.push(fn); fn(); }
  function runAll() { for (var i = 0; i < fns.length; i++) fns[i](); }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initGradient();
    setYear();
    initHeader();
    initMenu();
    initReveals();
    initParallax();
    initSpineNav();
    initProgress();
    initHowLine();
    initTilt();
    initMagnetic();
    initFaq();
    initCtaTracking();
    initGenderSeg();
    initPhone();
    initWheel();
    initApptForm();
    initBookingFloat();
    initReviews();
    initCounters();

    var ticking = false;
    function tick() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { runAll(); ticking = false; });
    }
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick, { passive: true });
    window.addEventListener("load", runAll);
    // rAF doesn't fire in hidden tabs — release the throttle and re-sync
    // whenever visibility changes so state is always correct on return.
    document.addEventListener("visibilitychange", function () { ticking = false; runAll(); });

    // Failsafe: never leave content hidden, whatever happens.
    setTimeout(function () {
      document.querySelectorAll("[data-reveal]").forEach(function (el) { el.classList.add("rv-in"); });
      document.querySelectorAll("[data-step]").forEach(function (el) { el.classList.add("lit"); });
    }, 3000);
  });

  function setYear() {
    var y = document.getElementById("year");
    if (y) y.textContent = String(new Date().getFullYear());
  }

  /* ---------- theme: dark default, toggle + persistence ---------- */
  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }
  function initTheme() {
    var btn = document.getElementById("themeBtn");
    var meta = document.querySelector('meta[name="theme-color"]');

    function apply(theme, animate) {
      document.documentElement.setAttribute("data-theme", theme);
      try { localStorage.setItem("theme", theme); } catch (e) { }
      if (meta) meta.content = theme === "dark" ? "#070D1F" : "#F5F8FB";
      if (btn) btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
      gradientNow();
      if (animate && !reduced) {
        document.documentElement.classList.add("theme-anim");
        setTimeout(function () { document.documentElement.classList.remove("theme-anim"); }, 450);
      }
    }
    apply(currentTheme(), false); // sync button label/meta with pre-paint theme
    if (btn) btn.addEventListener("click", function () {
      apply(currentTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* ---------- scroll-dependent gradient backdrop ----------
     The page background is a fixed 3-stop gradient whose colors (and angle)
     interpolate through a per-theme palette as you scroll. */
  var GRADIENTS = {
    dark: [
      ["#050B1E", "#0C1C44", "#03060F"],   // top — deep ink
      ["#06132E", "#134E82", "#07152F"],   // services — sapphire swell
      ["#052430", "#0F5C6E", "#062230"],   // mid — teal depths
      ["#0E1140", "#2C2F8E", "#070A22"],   // stories/faq — violet indigo
      ["#03061A", "#0A1A40", "#010308"]    // book/footer — deepest
    ],
    light: [
      ["#F3F7FE", "#EAF2FB", "#F6F9FD"],   // top — porcelain blue
      ["#EAF6F8", "#DBEEF3", "#EDF6F9"],   // services — aqua wash
      ["#F0F1FE", "#E3E7FB", "#F1F3FD"],   // mid — lilac periwinkle
      ["#EDF8F3", "#DFF0E8", "#F2FAF6"],   // stories/faq — mint
      ["#F5F8FD", "#E9F0F8", "#F3F6FB"]    // book/footer — cool rest
    ]
  };
  function hexLerp(a, b, t) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    var r = Math.round(((A >> 16) & 255) + (((B >> 16) & 255) - ((A >> 16) & 255)) * t);
    var g = Math.round(((A >> 8) & 255) + (((B >> 8) & 255) - ((A >> 8) & 255)) * t);
    var bl = Math.round((A & 255) + ((B & 255) - (A & 255)) * t);
    return "rgb(" + r + "," + g + "," + bl + ")";
  }
  var _g = { g1: "", g2: "", g3: "", ang: "" };  // last-written values (skip redundant per-frame writes)
  function gradientNow() {
    var stops = GRADIENTS[currentTheme()];
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    // Static blend on touch / reduced-motion — a scroll-driven full-screen
    // gradient repaint is a major cost on phones. Desktop keeps the scroll travel.
    if (reduced) p = 0.4;
    var seg = p * (stops.length - 1);
    var i = Math.min(stops.length - 2, Math.floor(seg));
    var t = seg - i;
    var A = stops[i], B = stops[i + 1];
    var g1 = hexLerp(A[0], B[0], t), g2 = hexLerp(A[1], B[1], t), g3 = hexLerp(A[2], B[2], t);
    var ang = (130 + p * 100).toFixed(1) + "deg";
    if (g1 !== _g.g1) { doc.style.setProperty("--g1", g1); _g.g1 = g1; }
    if (g2 !== _g.g2) { doc.style.setProperty("--g2", g2); _g.g2 = g2; }
    if (g3 !== _g.g3) { doc.style.setProperty("--g3", g3); _g.g3 = g3; }
    if (ang !== _g.ang) { doc.style.setProperty("--g-angle", ang); _g.ang = ang; }
  }
  function initGradient() {
    if (!reduced) { onScroll(gradientNow); }  // scroll-interpolated (desktop + touch)
    else { gradientNow(); }                    // set once, static, for reduced-motion
  }

  /* ---------- header: glass + hide on scroll down ---------- */
  function initHeader() {
    var header = document.getElementById("siteHeader");
    if (!header) return;
    onScroll(function () {
      var y = window.scrollY;
      header.classList.toggle("scrolled", y > 30);
    });
  }

  /* ---------- mobile menu ---------- */
  function initMenu() {
    var btn = document.getElementById("menuBtn");
    var menu = document.getElementById("mobileMenu");
    if (!btn || !menu) return;
    var root = document.documentElement;

    function setOpen(open) {
      root.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.setAttribute("aria-hidden", open ? "false" : "true");
    }
    btn.addEventListener("click", function () {
      setOpen(!root.classList.contains("menu-open"));
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("menu-open")) setOpen(false);
    });
  }

  /* ---------- reveals (scroll-checked, staggered via CSS --d) ---------- */
  function initReveals() {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!items.length) return;
    if (reduced) { items.forEach(function (el) { el.classList.add("rv-in"); }); return; }
    onScroll(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      for (var i = 0; i < items.length; i++) {
        var el = items[i];
        if (el.classList.contains("rv-in")) continue;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.89 && r.bottom > 0) el.classList.add("rv-in");
      }
    });
  }

  /* ---------- parallax & smooth scroll zoom for image containers & borders ---------- */
  function initParallax() {
    if (reduced) return;
    var containers = Array.prototype.slice.call(document.querySelectorAll(".hero__photo, figure, [data-parallax]"));
    if (!containers.length) return;

    containers.forEach(function (el) {
      el.style.transition = "transform 0.25s cubic-bezier(0.25, 1, 0.5, 1)";
    });

    onScroll(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      containers.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;

        // Calculate normalized distance from center of screen (0 at center, 1 at edge)
        var centerDist = Math.abs((r.top + r.height / 2) - vh / 2);
        var maxDist = vh / 2 + r.height / 2;
        var normDist = Math.min(1, centerDist / maxDist);

        // Smooth container/border zoom: 1.05x at viewport center, scales down to 0.94x at viewport edges
        var scale = 1.05 - (normDist * 0.11);

        var speed = parseFloat(el.getAttribute("data-parallax")) || 0.04;
        var delta = (r.top + r.height / 2) - vh / 2;
        var y = -delta * speed;

        el.style.transform = "translate3d(0," + y.toFixed(1) + "px,0) scale(" + scale.toFixed(3) + ")";
      });
    });
  }

  /* ---------- spine section nav (scrollspy) ---------- */
  function initSpineNav() {
    var nav = document.getElementById("spineNav");
    if (!nav) return;
    var sections = Array.prototype.slice.call(document.querySelectorAll("[data-spy]"));
    if (!sections.length) return;

    var dots = sections.map(function (sec) {
      var b = document.createElement("button");
      b.className = "sn-dot";
      b.type = "button";
      b.setAttribute("data-label", sec.getAttribute("data-spy"));
      b.setAttribute("aria-label", "Go to " + sec.getAttribute("data-spy"));
      b.addEventListener("click", function () {
        sec.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      });
      nav.appendChild(b);
      return b;
    });

    onScroll(function () {
      var mid = (window.innerHeight || 0) * 0.42;
      var active = 0;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= mid) active = i;
      }
      dots.forEach(function (d, i) { d.classList.toggle("active", i === active); });
      // sync desktop nav link highlight
      var id = sections[active].id;
      document.querySelectorAll("#primaryNav a").forEach(function (a) {
        a.classList.toggle("active", a.getAttribute("href") === "#" + id);
      });
    });
  }

  /* ---------- top progress bar ---------- */
  function initProgress() {
    var bar = document.getElementById("progressBar");
    if (!bar) return;
    onScroll(function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var p = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, p)).toFixed(4) + ")";
    });
  }

  /* ---------- how-it-works: line draws with scroll, steps light up ---------- */
  function initHowLine() {
    var section = document.getElementById("how");
    var path = document.getElementById("howPath");
    if (!section) return;
    var steps = Array.prototype.slice.call(section.querySelectorAll("[data-step]"));
    var len = 0;
    if (path) {
      try { len = path.getTotalLength(); } catch (e) { path = null; }
      if (path) { path.style.setProperty("--len", len); path.style.setProperty("--off", len); }
    }
    if (reduced) {
      if (path) path.style.setProperty("--off", 0);
      steps.forEach(function (s) { s.classList.add("lit"); });
      return;
    }
    onScroll(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var r = section.getBoundingClientRect();
      var p = (vh * 0.9 - r.top) / (r.height * 0.85);
      p = Math.max(0, Math.min(1, p));
      if (path) path.style.setProperty("--off", String(len * (1 - p)));
      steps.forEach(function (s, i) {
        s.classList.toggle("lit", p > 0.22 + i * 0.26);
      });
    });
  }

  /* ---------- hero tilt (desktop only) ---------- */
  function initTilt() {
    if (reduced || !finePointer) return;
    var stack = document.getElementById("heroStack");
    var tilt = document.getElementById("heroTilt");
    if (!stack || !tilt) return;
    var rx = 0, ry = 0, tx = 0, ty = 0, raf = null;

    function loop() {
      rx += (tx - rx) * 0.12;
      ry += (ty - ry) * 0.12;
      tilt.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      if (Math.abs(tx - rx) > 0.02 || Math.abs(ty - ry) > 0.02) raf = requestAnimationFrame(loop);
      else raf = null;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }

    stack.addEventListener("pointermove", function (e) {
      var r = stack.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      tx = py * -5;  // target rotateX (tip away from cursor vertically)
      ty = px * 7;   // target rotateY (turn toward cursor horizontally)
      kick();
    });
    stack.addEventListener("pointerleave", function () { tx = 0; ty = 0; kick(); });
  }

  /* ---------- magnetic buttons (desktop only) ---------- */
  function initMagnetic() {
    if (reduced || !finePointer) return;
    document.querySelectorAll("[data-magnetic]").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = ((e.clientX - r.left) / r.width - 0.5) * 10;
        var y = ((e.clientY - r.top) / r.height - 0.5) * 8;
        btn.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });
  }

  /* ---------- FAQ (single open) ---------- */
  function initFaq() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".faq2-item"));
    function setOpen(item, open) {
      item.setAttribute("data-open", open ? "true" : "false");
      var b = item.querySelector(".faq2-q");
      if (b) b.setAttribute("aria-expanded", open ? "true" : "false");
    }
    items.forEach(function (item) {
      var btn = item.querySelector(".faq2-q");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var open = item.getAttribute("data-open") === "true";
        items.forEach(function (o) { if (o !== item) setOpen(o, false); });
        setOpen(item, !open);
      });
    });
  }

  /* ---------- CTA attribution + concern prefill ----------
     Every CTA carries data-cta, so the WhatsApp message records which part of
     the page produced the booking. In V3 ten of twelve links sent identical
     text, which made attribution impossible. */
  var lastCta = "direct";
  function initCtaTracking() {
    document.querySelectorAll("[data-cta]").forEach(function (el) {
      /* On the landing page the form is right there, so the variable is
         enough. Every other page reaches the form by navigating, which throws
         the variable away — so the source rides along in the URL instead and
         is picked back up by initApptForm(). */
      var href = el.getAttribute("href") || "";
      if (/^book\.html/.test(href) && href.indexOf("src=") === -1) {
        el.setAttribute("href", href + (href.indexOf("?") === -1 ? "?" : "&") +
          "src=" + encodeURIComponent(el.getAttribute("data-cta") || "direct"));
      }
      el.addEventListener("click", function () {
        lastCta = el.getAttribute("data-cta") || "direct";
        var concern = el.getAttribute("data-concern");
        if (!concern) return;
        var sel = document.getElementById("a-concern");
        if (!sel) return;
        for (var i = 0; i < sel.options.length; i++) {
          if (sel.options[i].text === concern) { sel.selectedIndex = i; break; }
        }
        updatePreview();
      });
    });
  }

  /* ---------- gender segmented control ---------- */
  var GENDERS = ["Female", "Male", "Other", "Prefer not to say"];
  function initGenderSeg() {
    var seg = document.getElementById("genderSeg");
    if (!seg) return;
    GENDERS.forEach(function (g) {
      var label = document.createElement("label");
      label.className = "seg-opt";
      var input = document.createElement("input");
      input.type = "radio"; input.name = "gender"; input.value = g;
      input.className = "visually-hidden";
      var span = document.createElement("span");
      span.textContent = g;
      label.appendChild(input); label.appendChild(span);
      input.addEventListener("change", function () {
        seg.querySelectorAll(".seg-opt").forEach(function (o) { o.classList.remove("checked"); });
        label.classList.add("checked");
        updatePreview();
      });
      seg.appendChild(label);
    });
  }

  /* ---------- date + time scroll wheel ----------
     Four snap-scrolling columns. Hour/minute/AM-PM are rebuilt whenever an
     earlier column changes — that rebuild is what enforces the 6:00 AM–11:45 PM
     window and removes times that have already passed today, so an invalid
     combination can never be selected in the first place. */
  var WHEEL_DAYS = 60;
  var CLINIC_TIME_ZONE = "Asia/Kolkata";
  var CLINIC_OFFSET_MIN = 5 * 60 + 30; // India has no daylight-saving change.
  var patientTimeZone = "UTC";
  try { patientTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { }
  /* The fallback window, used only until the clinic answers — and if it never
     does. When the portal is reachable it decides, and these are ignored.
     Kept in step with the portal's own "first/last appointment starts"
     settings so a patient is never offered a time it would refuse. */
  var OPEN_MIN = 6 * 60;   // 06:00 — first bookable start (6:00 AM)
  var CLOSE_MIN = 23 * 60; // 23:00 — last bookable start (11:00 PM)
  var LEAD_MIN = 5;             // Minimum 5 minutes lead-time buffer

  var wheelHasChosen = false;
  var userDroveWheel = false;
  var wheelSel = { date: "", hour: 0, minute: 0, ampm: "AM" };
  var wheelCols = {};

  /* Detent feedback is vibration only, and only where the device really has a
     motor. The previous build synthesised an audible click through Web Audio
     for everyone else, which meant a medical booking page beeped at desktop
     and iOS visitors who had asked for no sound at all. */
  var canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

  function haptic(ms) {
    if (reduced || !canVibrate) return;
    try { navigator.vibrate(typeof ms === "number" ? ms : 12); } catch (e) { }
  }

  function pad2(n) { return String(n).padStart(2, "0"); }
  function isoOf(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function to24(h12, ampm) {
    if (ampm === "AM") return h12 === 12 ? 0 : h12;
    return h12 === 12 ? 12 : h12 + 12;
  }
  function from24(h24) {
    var ampm = h24 < 12 ? "AM" : "PM";
    var h12 = h24 === 0 ? 12 : (h24 > 12 ? h24 - 12 : h24);
    return { h12: h12, ampm: ampm };
  }
  function shiftIso(iso, days) {
    var p = String(iso || "").split("-").map(Number);
    if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return iso;
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + days));
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function clinicSlotMs(clinicIso, minutes) {
    var p = String(clinicIso || "").split("-").map(Number);
    if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return NaN;
    return Date.UTC(p[0], p[1] - 1, p[2], Math.floor(minutes / 60), minutes % 60) - CLINIC_OFFSET_MIN * 60000;
  }
  function zoneParts(ms, timeZone) {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date(ms));
    var out = {};
    parts.forEach(function (part) { if (part.type !== "literal") out[part.type] = part.value; });
    return {
      date: out.year + "-" + out.month + "-" + out.day,
      hour24: parseInt(out.hour, 10), minute: parseInt(out.minute, 10)
    };
  }
  /* Minutes that `zone` is ahead of UTC at `at`. Used only for display. */
  function zoneOffsetMin(zone, at) {
    var p = zoneParts(at.getTime(), zone);
    var d = p.date.split("-").map(Number);
    return Math.round((Date.UTC(d[0], d[1] - 1, d[2], p.hour24, p.minute) -
      Math.floor(at.getTime() / 60000) * 60000) / 60000);
  }
  function gmtLabel(zone, at) {
    var m = zoneOffsetMin(zone, at);
    if (!isFinite(m)) return "";
    var sign = m < 0 ? "-" : "+";
    m = Math.abs(m);
    var h = Math.floor(m / 60), mm = m % 60;
    return "GMT" + sign + h + (mm ? ":" + pad2(mm) : "");
  }
  /* Patients should never be shown a raw IANA identifier. "Asia/Calcutta" or
     "America/Argentina/Buenos_Aires" reads like a database key; "India Standard
     Time (GMT+5:30)" reads like a clinic. */
  function tzLabel(zone) {
    var z = zone || patientTimeZone;
    var now = new Date();
    var name = "";
    try {
      var part = new Intl.DateTimeFormat("en", { timeZone: z, timeZoneName: "long" })
        .formatToParts(now).find(function (x) { return x.type === "timeZoneName"; });
      if (part && !/^GMT/.test(part.value)) name = part.value;
    } catch (e) { }
    if (!name) name = String(z).split("/").pop().replace(/_/g, " ");
    var off = gmtLabel(z, now);
    return off ? name + " (" + off + ")" : name;
  }

  function clinicCandidates(localIso) {
    return [shiftIso(localIso, -1), localIso, shiftIso(localIso, 1)];
  }
  /* ---------- what the clinic actually has free ----------
     One entry per date: { state: "loading"|"ready"|"failed", set: {"09:00":1} }.
     The times are start times the portal says a consultation will fit into, so
     a slot with a patient already in it never reaches the wheel and cannot be
     asked for.

     Every wheel column is derived from these returned clinic slots after they
     are converted to the patient's timezone. */
  var avail = {};

  /* Nothing is fetched until somebody actually opens the picker. Most visitors
     never do, and a request per pageview would be paid for by all of them. */
  var wheelEngaged = false;

  function availFor(iso) {
    if (!SLOTS_API || !iso || !wheelEngaged) return null;
    if (avail[iso]) return avail[iso];

    var entry = { state: "loading", set: {} };
    avail[iso] = entry;

    var url = SLOTS_API + "?date=" + encodeURIComponent(iso) +
      (BOOK_WITH ? "&doctorId=" + encodeURIComponent(BOOK_WITH) : "");

    fetch(url, { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (data) {
        var day = data && data.days && data.days[0];
        /* One therapist, deliberately. Pooling everybody would let a colleague
           with an empty diary make every hour look free. Without an explicit
           id that is the first returned, which is the principal. */
        var doc = day && day.doctors && day.doctors[0];
        var slots = (doc && doc.consultation && doc.consultation.slots) || [];
        entry.set = {};
        slots.forEach(function (s) { entry.set[s] = 1; });
        entry.state = "ready";
        onAvailability(iso);
      })
      .catch(function () {
        /* Fail open. A patient who cannot see any time at all is a booking
           lost outright; one who asks for a time already taken is a message
           the desk can answer. The wheel falls back to the opening window. */
        entry.state = "failed";
        onAvailability(iso);
      });

    return entry;
  }

  function onAvailability() { syncWheel(); }

  function fallbackTimes() {
    var times = [];
    for (var mins = OPEN_MIN; mins <= CLOSE_MIN; mins += 15) times.push(pad2(Math.floor(mins / 60)) + ":" + pad2(mins % 60));
    return times;
  }

  /* Convert clinic availability into real instants, then regroup those
     instants under the patient's local date. Fetching the adjacent clinic
     dates is necessary because a local day can straddle two days in India. */
  function localSlotRecords(localIso) {
    var records = [], seen = {};
    clinicCandidates(localIso).forEach(function (clinicIso) {
      var entry = availFor(clinicIso);
      var times = entry && entry.state === "ready" ? Object.keys(entry.set) : fallbackTimes();
      times.forEach(function (time) {
        var pair = String(time).split(":").map(Number);
        if (pair.length !== 2 || isNaN(pair[0]) || isNaN(pair[1])) return;
        var clinicMinutes = pair[0] * 60 + pair[1];
        var startMs = clinicSlotMs(clinicIso, clinicMinutes);
        if (!isFinite(startMs) || startMs < Date.now() + LEAD_MIN * 60000) return;
        var local = zoneParts(startMs, patientTimeZone);
        if (local.date !== localIso || seen[startMs]) return;
        seen[startMs] = true;
        records.push({
          startMs: startMs, startUtc: new Date(startMs).toISOString(),
          localDate: local.date, localHour24: local.hour24, localMinute: local.minute,
          clinicDate: clinicIso, clinicHour24: pair[0], clinicMinute: pair[1]
        });
      });
    });
    records.sort(function (a, b) { return a.startMs - b.startMs; });
    return records;
  }

  function paintWhenStatus() {
    var el = document.getElementById("whenStatus");
    if (!el) return;
    var entries = SLOTS_API ? clinicCandidates(wheelSel.date).map(function (iso) { return avail[iso]; }) : [];
    if (!wheelEngaged || !SLOTS_API) {
      el.textContent = "Times are shown in " + tzLabel(patientTimeZone) + ".";
      el.dataset.state = "";
      return;
    }
    if (entries.some(function (entry) { return entry && entry.state === "loading"; })) {
      el.textContent = "Checking availability…";
      el.dataset.state = "";
      return;
    }
    if (entries.some(function (entry) { return !entry || entry.state === "failed"; })) {
      el.textContent = "Couldn't check the diary — showing clinic hours in your local time.";
      el.dataset.state = "warn";
      return;
    }
    var free = localSlotRecords(wheelSel.date).length;
    if (!free) {
      el.textContent = "Fully booked — please pick another day.";
      el.dataset.state = "warn";
      return;
    }
    /* Both clocks, side by side. An international patient booking across a
       date line wants to see the clinic's own time before they commit, not
       only afterwards in the message. */
    var chosen = wheelHasChosen ? selectedSlotRecord() : null;
    el.textContent = (chosen && !onClinicClock(new Date(chosen.startMs)))
      ? "That is " + clinicSlotText(chosen) + " at the clinic."
      : "Showing available times in " + tzLabel(patientTimeZone) + ".";
    el.dataset.state = "ok";
  }

  function minuteOptions(iso, h12, ampm) {
    var h24 = to24(h12, ampm), out = [], seen = {};
    localSlotRecords(iso).forEach(function (slot) {
      if (slot.localHour24 === h24 && !seen[slot.localMinute]) {
        seen[slot.localMinute] = true;
        out.push({ value: slot.localMinute, label: pad2(slot.localMinute) });
      }
    });
    return out;
  }
  function hourOptions(iso) {
    var out = [], seen = {};
    localSlotRecords(iso).forEach(function (slot) {
      if (!seen[slot.localHour24]) {
        seen[slot.localHour24] = true;
        var f = from24(slot.localHour24);
        out.push({ value: slot.localHour24, h12: f.h12, ampm: f.ampm, label: String(f.h12) });
      }
    });
    return out;
  }
  function ampmOptions(iso) {
    var hours = hourOptions(iso);
    var hasAM = hours.some(function (h) { return h.ampm === "AM"; });
    var hasPM = hours.some(function (h) { return h.ampm === "PM"; });
    var out = [];
    if (hasAM) out.push({ value: "AM", label: "AM" });
    if (hasPM) out.push({ value: "PM", label: "PM" });
    return out;
  }
  function dateOptions() {
    var out = [], d = new Date(), today = isoOf(new Date());
    var tmr = new Date(); tmr.setDate(tmr.getDate() + 1); tmr = isoOf(tmr);
    for (var i = 0; i < WHEEL_DAYS; i++) {
      var iso = isoOf(d);
      out.push({
        value: iso,
        label: iso === today ? "Today" : iso === tmr ? "Tomorrow"
          : new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(d)
      });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }

  function selectedSlotRecord() {
    if (!wheelHasChosen || !wheelSel.date) return null;
    var h24 = to24(wheelSel.hour, wheelSel.ampm);
    return localSlotRecords(wheelSel.date).find(function (slot) {
      return slot.localHour24 === h24 && slot.localMinute === Number(wheelSel.minute);
    }) || null;
  }
  function clinicSlotText(slot) {
    if (!slot) return "";
    var f = from24(slot.clinicHour24);
    return fmtDate(slot.clinicDate) + " at " + f.h12 + ":" + pad2(slot.clinicMinute) + " " + f.ampm + " IST";
  }
  /* True when the patient is already on the clinic's wall clock — in which
     case every "and here is the clinic time too" line is noise. */
  function onClinicClock(at) {
    var t = at || new Date();
    return zoneOffsetMin(patientTimeZone, t) === zoneOffsetMin(CLINIC_TIME_ZONE, t);
  }
  function setTimezoneLabels() {
    var label = tzLabel(patientTimeZone);
    var pill = document.getElementById("timezonePill");
    var note = document.getElementById("timezoneNote");
    if (pill) pill.textContent = "Your timezone: " + label;
    if (note) {
      note.textContent = onClinicClock()
        ? "Appointments are shown in " + label + "."
        : "Appointments are shown in " + label +
          ". Your booking also carries the matching clinic time in India, so both sides mean the same moment.";
    }
  }

  function update3DRotation(col) {
    if (!col || !col.children || !col.children.length) return;
    var h = itemH(col);
    var centerLine = col.scrollTop + col.clientHeight / 2;
    var radius = 85; // Cylinder radius in px

    for (var i = 0; i < col.children.length; i++) {
      var child = col.children[i];
      var itemCenter = child.offsetTop + h / 2;
      var dist = itemCenter - centerLine;
      var norm = dist / (h * 2.15);
      norm = Math.max(-1.3, Math.min(1.3, norm));

      var angleDeg = -norm * 66; // rotate up to 66 degrees
      var angleRad = (angleDeg * Math.PI) / 180;

      // Exact 3D Cylinder arc geometry:
      // Items curve backwards along a cylinder surface of radius 85px
      var transZ = radius * (Math.cos(angleRad) - 1);
      var scale = 0.84 + 0.16 * Math.cos(angleRad);
      var opacity = Math.max(0.08, Math.pow(Math.cos(angleRad), 2.2));

      child.style.transform = "rotateX(" + angleDeg.toFixed(2) + "deg) translateZ(" + transZ.toFixed(2) + "px) scale(" + scale.toFixed(3) + ")";
      child.style.opacity = opacity.toFixed(3);
    }
  }

  /* Falls back to 44 when the disclosure is collapsed: a hidden element reports
     offsetHeight 0, and dividing by that would send every column to index 0. */
  function itemH(col) {
    var f = col.firstElementChild;
    return (f && f.offsetHeight) ? f.offsetHeight : 44;
  }
  function indexOfScroll(col) { return Math.round(col.scrollTop / itemH(col)); }

  function markSelected(key, idx) {
    var col = wheelCols[key];
    if (!col) return;
    Array.prototype.forEach.call(col.children, function (c, i) {
      c.classList.toggle("is-sel", i === idx);
      c.setAttribute("aria-selected", i === idx ? "true" : "false");
    });
    if (col.children[idx]) col.setAttribute("aria-activedescendant", col.children[idx].id);
  }
  /* Always "instant". A smooth programmatic scroll is cancelled outright by
     `scroll-snap-type: mandatory`, which left the column visually stuck on the
     old value while the state moved on. The snap animation the browser runs
     for real touch/wheel input is unaffected — that still glides. */
  function selectIndex(key, idx) {
    var col = wheelCols[key], opts = col._options || [];
    if (!opts.length) return;
    idx = Math.max(0, Math.min(opts.length - 1, idx));
    col.scrollTo({ top: idx * itemH(col), behavior: "instant" });
    markSelected(key, idx);
    update3DRotation(col);
  }
  function buildCol(key, options) {
    var col = wheelCols[key];
    col.innerHTML = "";
    options.forEach(function (o, i) {
      var el = document.createElement("div");
      el.className = "wheel__opt";
      el.setAttribute("role", "option");
      el.id = "wh-" + key + "-" + i;
      el.textContent = o.label;
      col.appendChild(el);
    });
    col._options = options;
    update3DRotation(col);
  }
  function sameOpts(a, b) {
    if (!a || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (String(a[i].value) !== String(b[i].value)) return false;
    return true;
  }
  function applyCol(key, options, want, skipScroll) {
    var col = wheelCols[key];
    if (!col) return;
    if (!sameOpts(col._options, options)) buildCol(key, options);
    var idx = 0;
    for (var i = 0; i < options.length; i++) {
      if (String(options[i].value) === String(want)) { idx = i; break; }
    }
    if (key === "date") {
      wheelSel.date = options.length ? options[idx].value : "";
    } else if (key === "minute") {
      wheelSel.minute = options.length ? options[idx].value : 0;
    }
    if (!skipScroll) {
      selectIndex(key, idx);
    } else {
      markSelected(key, idx);
      update3DRotation(col);
    }
  }
  function syncWheel(activeKey) {
    applyCol("date", dateOptions(), wheelSel.date, activeKey === "date");
    var iso = wheelSel.date;

    var ap = ampmOptions(iso);
    if (ap.length && !ap.some(function (o) { return o.value === wheelSel.ampm; })) {
      wheelSel.ampm = ap[0].value;
    }
    applyCol("ampm", ap, wheelSel.ampm, activeKey === "ampm" || activeKey === "hour");

    var hours = hourOptions(iso);
    var curH24 = to24(wheelSel.hour, wheelSel.ampm);
    var matchedHour = hours.find(function (o) { return o.value === curH24; });

    if (!matchedHour && hours.length) {
      var sameAmPm = hours.filter(function (o) { return o.ampm === wheelSel.ampm; });
      matchedHour = sameAmPm.length ? sameAmPm[0] : hours[0];
      wheelSel.hour = matchedHour.h12;
      wheelSel.ampm = matchedHour.ampm;
      applyCol("ampm", ap, wheelSel.ampm, activeKey === "ampm" || activeKey === "hour");
    }

    var wantH24 = matchedHour ? matchedHour.value : curH24;
    applyCol("hour", hours, wantH24, activeKey === "hour");

    var mins = minuteOptions(iso, wheelSel.hour, wheelSel.ampm);
    var matchedMin = mins.find(function (o) { return o.value === wheelSel.minute; });
    if (!matchedMin && mins.length) {
      wheelSel.minute = mins[0].value;
    }
    applyCol("minute", mins, wheelSel.minute, activeKey === "minute");

    var out = document.getElementById("whenValue");
    if (out) out.textContent = (wheelHasChosen && wheelText()) ? wheelText() : "Tap to choose date & time";
    if (wheelHasChosen && wheelText()) clearInvalid(document.getElementById("whenToggle"));
    paintWhenStatus();
    updatePreview();
  }
  /* `withZone` is what separates the two audiences. On screen the patient is
     reading their own clock and the offset is noise, so it is dropped whenever
     it matches the clinic's. In the message somebody else has to act on the
     time, so it is always spelled out. */
  function wheelText(withZone) {
    var slot = selectedSlotRecord();
    if (!slot) return "";
    var at = new Date(slot.startMs);
    var opts = {
      timeZone: patientTimeZone, weekday: "short", day: "numeric", month: "short", year: "numeric",
      hour: "numeric", minute: "2-digit"
    };
    if (withZone || !onClinicClock(at)) opts.timeZoneName = "short";
    return new Intl.DateTimeFormat(undefined, opts).format(at);
  }
  /* Commits an explicit index. Keyboard uses this directly rather than moving
     the scroller and reading the position back — that round-trip is what made
     arrow keys unreliable. */
  function commitIndex(key, idx) {
    var col = wheelCols[key], opts = col._options || [];
    if (!opts.length) return;
    idx = Math.max(0, Math.min(opts.length - 1, idx));
    var selOpt = opts[idx];
    if (!selOpt) return;

    if (key === "date") {
      wheelSel.date = selOpt.value;
      wheelSel.minute = 0;
    } else if (key === "hour") {
      wheelSel.hour = selOpt.h12;
      wheelSel.ampm = selOpt.ampm;
      wheelSel.minute = 0;
    } else if (key === "ampm") {
      var newAmPm = selOpt.value;
      var targetH24 = to24(wheelSel.hour, newAmPm);
      var hours = hourOptions(wheelSel.date);
      var match = hours.find(function (o) { return o.value === targetH24; });
      if (!match) {
        var sameAmPm = hours.filter(function (o) { return o.ampm === newAmPm; });
        match = sameAmPm.length ? sameAmPm[0] : (hours.length ? hours[0] : null);
      }
      wheelSel.ampm = newAmPm;
      if (match) {
        wheelSel.hour = match.h12;
      }
      wheelSel.minute = 0;
    } else if (key === "minute") {
      wheelSel.minute = selOpt.value;
    }

    syncWheel(key);
  }
  /* Touch/wheel path: the snap has already settled, so derive from position. */
  function commit(key) {
    var col = wheelCols[key];
    if (col && col._options && col._options.length) commitIndex(key, indexOfScroll(col));
  }

  function initWheel() {
    var wrap = document.getElementById("wheel");
    if (!wrap) return;
    setTimezoneLabels();
    ["date", "hour", "minute", "ampm"].forEach(function (k) {
      wheelCols[k] = wrap.querySelector('[data-wheel="' + k + '"]');
    });

    // Calculate earliest bookable slot for initial picker state
    var d0 = dateOptions();
    wheelSel.date = d0.length ? d0[0].value : isoOf(new Date());
    var h0 = hourOptions(wheelSel.date);
    if (h0.length) {
      wheelSel.hour = h0[0].h12;
      wheelSel.ampm = h0[0].ampm;
      var m0 = minuteOptions(wheelSel.date, wheelSel.hour, wheelSel.ampm);
      if (m0.length) wheelSel.minute = m0[0].value;
    } else {
      wheelSel.hour = 6;
      wheelSel.ampm = "AM";
      wheelSel.minute = 0;
    }
    wheelHasChosen = false;
    syncWheel();

    ["date", "hour", "minute", "ampm"].forEach(function (k) {
      var col = wheelCols[k];
      if (!col) return;
      var t = null;
      col._lastIdx = -1;
      /* Only a real drag/flick/wheel counts as choosing. `selectIndex()` also
         scrolls these columns — when the panel opens, and on every rebuild —
         and treating that as a choice meant merely opening the picker filled
         in a time the patient had never looked at, which then went out in the
         WhatsApp message as "Preferred". */
      ["pointerdown", "touchstart", "wheel"].forEach(function (ev) {
        col.addEventListener(ev, function () { userDroveWheel = true; }, { passive: true });
      });
      // Debounced rather than `scrollend` — Safari still lacks that event.
      col.addEventListener("scroll", function () {
        if (userDroveWheel) wheelHasChosen = true;
        update3DRotation(col);
        // Tick the highlight and haptics per detent as it passes the centre,
        // rather than waiting for the debounce — that's what makes it feel
        // like a physical wheel instead of a scrolling list.
        var i = indexOfScroll(col);
        if (i !== col._lastIdx && i >= 0 && i < (col._options || []).length) {
          col._lastIdx = i;
          markSelected(k, i);
          if (k === "hour") {
            var opt = col._options[i];
            if (opt && opt.ampm) {
              var ampmCol = wheelCols["ampm"];
              if (ampmCol && ampmCol._options) {
                for (var ai = 0; ai < ampmCol._options.length; ai++) {
                  if (ampmCol._options[ai].value === opt.ampm) {
                    markSelected("ampm", ai);
                    update3DRotation(ampmCol);
                    break;
                  }
                }
              }
            }
          }
          haptic();
        }
        clearTimeout(t);
        t = setTimeout(function () { commit(k); }, 110);
      }, { passive: true });
      col.addEventListener("keydown", function (e) {
        var opts = col._options || [], cur = indexOfScroll(col), next;
        if (e.key === "ArrowDown") next = cur + 1;
        else if (e.key === "ArrowUp") next = cur - 1;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = opts.length - 1;
        else return;
        e.preventDefault();
        wheelHasChosen = true;
        haptic(30);
        clearTimeout(t);              // don't let the scroll debounce re-derive
        commitIndex(k, next);
      });
    });

    initWhenDisclosure();
    exposeSlots();
  }

  /* ---------- day + time picker hook ----------
     book.js draws an Apple-style picker (row of days, tap a time) instead of
     the wheel. It reads and sets the same state through this small API, so
     availability, timezone conversion, the booking record and the WhatsApp
     message all stay exactly as they are. */
  var slotListeners = [];
  function exposeSlots() {
    var prevOnAvailability = onAvailability;
    onAvailability = function (iso) {
      prevOnAvailability(iso);
      slotListeners.forEach(function (fn) { try { fn(iso); } catch (e) { } });
    };
    function dayState(iso) {
      if (!SLOTS_API) return "none";
      var entries = clinicCandidates(iso).map(function (c) { return avail[c]; });
      if (entries.some(function (e) { return e && e.state === "loading"; })) return "loading";
      if (entries.some(function (e) { return !e || e.state === "failed"; })) return "failed";
      return "ready";
    }
    window.PBSlots = {
      engage: function () {
        if (!wheelEngaged) { wheelEngaged = true; syncWheel(); }
      },
      days: function () { return dateOptions(); },
      /* Free start times on a local date, in the patient's timezone, thinned
         to the clinic's hour and half hour so the list stays short and easy
         to scan (the diary itself offers every 15 minutes). */
      times: function (iso) {
        var state = dayState(iso);
        var recs = localSlotRecords(iso).filter(function (r) { return r.clinicMinute % 30 === 0; });
        return { state: state, slots: recs };
      },
      choose: function (iso, h24, minute) {
        var f = from24(h24);
        wheelSel.date = iso;
        wheelSel.hour = f.h12;
        wheelSel.ampm = f.ampm;
        wheelSel.minute = minute;
        wheelHasChosen = true;
        syncWheel();
        var slot = selectedSlotRecord();
        return {
          text: wheelText(),
          clinic: slot && !onClinicClock(new Date(slot.startMs)) ? clinicSlotText(slot) : ""
        };
      },
      clear: function () { wheelHasChosen = false; syncWheel(); },
      timezone: function () { return tzLabel(patientTimeZone); },
      onChange: function (fn) { slotListeners.push(fn); }
    };
  }

  /* ---------- date/time disclosure ----------
     Collapsed by default so a thumb drag down the page can't land inside the
     wheel. Everything below exists because a hidden column has no layout:
     scrollTo() on it is a no-op, so positions have to be re-applied the
     moment the panel becomes visible. */
  var whenOpen = false;
  function setWhenOpen(open) {
    var toggle = document.getElementById("whenToggle");
    var panel = document.getElementById("whenPanel");
    if (!toggle || !panel) return;
    whenOpen = open;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (!open) return;

    /* First reveal is when the clinic gets asked what is free. Kept here rather
       than in the toggle's click handler so the same thing happens when a
       failed submit opens the picker instead — that route used to leave the
       wheel offering plain opening hours, including slots already taken. Still
       off page load, so the request is paid for only by visitors who book. */
    if (!wheelEngaged) {
      wheelEngaged = true;
      syncWheel();
    }

    // Now that the panel has layout, put every column back on its selection.
    ["date", "hour", "minute", "ampm"].forEach(function (k) {
      var col = wheelCols[k];
      if (!col || !col._options) return;
      var idx = 0;
      var wantVal = (k === "hour") ? to24(wheelSel.hour, wheelSel.ampm) : wheelSel[k];
      for (var i = 0; i < col._options.length; i++) {
        if (String(col._options[i].value) === String(wantVal)) { idx = i; break; }
      }
      col._lastIdx = idx;
      selectIndex(k, idx);
      update3DRotation(col);
    });
  }

  function initWhenDisclosure() {
    var toggle = document.getElementById("whenToggle");
    var done = document.getElementById("whenDone");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      setWhenOpen(!whenOpen);
    });
    if (done) {
      done.addEventListener("click", function () {
        // This button is the final form action. Commit the visible wheel values
        // before the form's submit handler validates and opens WhatsApp.
        wheelHasChosen = true;
        syncWheel();
        setWhenOpen(false);
        var form = done.form || document.getElementById("apptForm");
        if (!form) return;
        if (typeof form.requestSubmit === "function") {
          form.requestSubmit();
        } else {
          var submit = document.getElementById("apptSubmit");
          if (submit) submit.click();
        }
      });
    }
  }

  /* ---------- appointment form + live WhatsApp preview ---------- */
  function fmtDate(v) {
    if (!v) return "";
    try {
      var d = new Date(v + "T00:00:00");
      return new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(d);
    } catch (e) { return v; }
  }
  function fieldVal(form, n) {
    var el = form.elements[n];
    return el && el.value ? String(el.value).trim() : "";
  }
  function apptMessage() {
    var form = document.getElementById("apptForm");
    if (!form) return "";
    var g = form.querySelector('input[name="gender"]:checked');
    var email = fieldVal(form, "email");
    var lines = ["Hi Dr. Varun, I'd like to book a consultation. 🗓"];

    var details = [];
    var name = fieldVal(form, "name");
    var age = fieldVal(form, "age");
    var phone = fullPhone();
    var concern = fieldVal(form, "concern");
    var preferred = wheelText(true);
    var slot = selectedSlotRecord();
    var issue = fieldVal(form, "issue");

    if (name) details.push("Name: " + name);
    if (age) details.push("Age: " + age);
    if (g) details.push("Gender: " + g.value);
    if (phone) details.push("WhatsApp: " + phone);
    if (email) details.push("Email: " + email);
    if (concern) details.push("Concern: " + concern);
    if (preferred) {
      var sameClock = slot && onClinicClock(new Date(slot.startMs));
      details.push(sameClock ? "Preferred: " + preferred : "Preferred (my time): " + preferred);
      if (!sameClock) {
        details.push("Clinic time: " + clinicSlotText(slot));
        details.push("Timezone: " + tzLabel(patientTimeZone));
      }
    }
    if (issue) details.push("Issue: " + issue);

    if (details.length > 0) {
      lines.push("");
      lines = lines.concat(details);
    }

    return lines.join("\n");
  }
  function updatePreview() {
    var text = apptMessage();
    var b = document.getElementById("waPreview");
    if (b) b.textContent = text;
  }

  function openWhatsApp(text) {
    var url = "https://wa.me/" + WA + "?text=" + encodeURIComponent(text);
    // Must stay synchronous inside the click handler. V3 wrapped this in a
    // 600ms setTimeout for a spinner, which detached it from the user gesture
    // and let iOS Safari block the site's only conversion action.
    var win = window.open(url, "_blank");
    if (win) { try { win.opener = null; } catch (e) { } return true; }
    window.location.href = url;   // popup blocked / in-app browser
    return true;
  }

  /* Fire-and-forget capture. keepalive lets it finish even as WhatsApp takes
     over the foreground. text/plain keeps it a CORS "simple request" — Apps
     Script cannot answer the preflight that application/json would trigger. */
  function record(payload) {
    if (!API) return;
    try {
      fetch(API, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () { });
    } catch (e) { /* never block the handoff on telemetry */ }
  }

  function clearInvalid(el) {
    if (el) {
      el.removeAttribute("aria-invalid");
      var descriptions = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(function (id) {
        return id && id !== "apptStatus";
      });
      if (descriptions.length) el.setAttribute("aria-describedby", descriptions.join(" "));
      else el.removeAttribute("aria-describedby");
      el.classList.remove("is-invalid");
    }
  }
  function markInvalid(el, statusId) {
    if (el) {
      el.setAttribute("aria-invalid", "true");
      if (statusId) {
        var descriptions = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
        if (descriptions.indexOf(statusId) === -1) descriptions.push(statusId);
        el.setAttribute("aria-describedby", descriptions.join(" "));
      }
      el.classList.add("is-invalid");
    }
  }

  /* ---------- international dialling code ----------
     A clinic that takes bookings from anywhere cannot rely on a stranger
     typing "+44" correctly into a free-text box, and a number without a
     country code is a number nobody can call back. The code is chosen from a
     list, defaulted from the visitor's own timezone (falling back to their
     locale), and the two halves are joined into one E.164 number for the
     WhatsApp message, the preview and the recorded booking. */
  var DIAL_CODES =
    "AF:93:Afghanistan|AL:355:Albania|DZ:213:Algeria|AD:376:Andorra|AO:244:Angola|AG:1268:Antigua & Barbuda|AR:54:Argentina|AM:374:Armenia|" +
    "AW:297:Aruba|AU:61:Australia|AT:43:Austria|AZ:994:Azerbaijan|BS:1242:Bahamas|BH:973:Bahrain|BD:880:Bangladesh|BB:1246:Barbados|" +
    "BY:375:Belarus|BE:32:Belgium|BZ:501:Belize|BJ:229:Benin|BM:1441:Bermuda|BT:975:Bhutan|BO:591:Bolivia|BA:387:Bosnia & Herzegovina|" +
    "BW:267:Botswana|BR:55:Brazil|VG:1284:British Virgin Islands|BN:673:Brunei|BG:359:Bulgaria|BF:226:Burkina Faso|BI:257:Burundi|" +
    "KH:855:Cambodia|CM:237:Cameroon|CA:1:Canada|CV:238:Cape Verde|KY:1345:Cayman Islands|CF:236:Central African Republic|TD:235:Chad|" +
    "CL:56:Chile|CN:86:China|CO:57:Colombia|KM:269:Comoros|CG:242:Congo - Brazzaville|CD:243:Congo - Kinshasa|CR:506:Costa Rica|" +
    "CI:225:Côte d’Ivoire|HR:385:Croatia|CU:53:Cuba|CW:599:Curacao|CY:357:Cyprus|CZ:420:Czechia|DK:45:Denmark|DJ:253:Djibouti|DM:1767:Dominica|" +
    "DO:1809:Dominican Republic|EC:593:Ecuador|EG:20:Egypt|SV:503:El Salvador|GQ:240:Equatorial Guinea|ER:291:Eritrea|EE:372:Estonia|" +
    "SZ:268:Eswatini|ET:251:Ethiopia|FJ:679:Fiji|FI:358:Finland|FR:33:France|GF:594:French Guiana|PF:689:French Polynesia|GA:241:Gabon|" +
    "GM:220:Gambia|GE:995:Georgia|DE:49:Germany|GH:233:Ghana|GI:350:Gibraltar|GR:30:Greece|GL:299:Greenland|GD:1473:Grenada|GP:590:Guadeloupe|" +
    "GU:1671:Guam|GT:502:Guatemala|GG:44:Guernsey|GN:224:Guinea|GW:245:Guinea-Bissau|GY:592:Guyana|HT:509:Haiti|HN:504:Honduras|" +
    "HK:852:Hong Kong SAR China|HU:36:Hungary|IS:354:Iceland|IN:91:India|ID:62:Indonesia|IR:98:Iran|IQ:964:Iraq|IE:353:Ireland|IM:44:Isle of Man|" +
    "IL:972:Israel|IT:39:Italy|JM:1876:Jamaica|JP:81:Japan|JE:44:Jersey|JO:962:Jordan|KZ:7:Kazakhstan|KE:254:Kenya|KI:686:Kiribati|KW:965:Kuwait|" +
    "KG:996:Kyrgyzstan|LA:856:Laos|LV:371:Latvia|LB:961:Lebanon|LS:266:Lesotho|LR:231:Liberia|LY:218:Libya|LI:423:Liechtenstein|LT:370:Lithuania|" +
    "LU:352:Luxembourg|MO:853:Macao SAR China|MG:261:Madagascar|MW:265:Malawi|MY:60:Malaysia|MV:960:Maldives|ML:223:Mali|MT:356:Malta|" +
    "MH:692:Marshall Islands|MQ:596:Martinique|MR:222:Mauritania|MU:230:Mauritius|MX:52:Mexico|FM:691:Micronesia|MD:373:Moldova|MC:377:Monaco|" +
    "MN:976:Mongolia|ME:382:Montenegro|MA:212:Morocco|MZ:258:Mozambique|MM:95:Myanmar (Burma)|NA:264:Namibia|NP:977:Nepal|NL:31:Netherlands|" +
    "NC:687:New Caledonia|NZ:64:New Zealand|NI:505:Nicaragua|NE:227:Niger|NG:234:Nigeria|MK:389:North Macedonia|NO:47:Norway|OM:968:Oman|" +
    "PK:92:Pakistan|PW:680:Palau|PS:970:Palestinian Territories|PA:507:Panama|PG:675:Papua New Guinea|PY:595:Paraguay|PE:51:Peru|" +
    "PH:63:Philippines|PL:48:Poland|PT:351:Portugal|PR:1787:Puerto Rico|QA:974:Qatar|RE:262:Reunion|RO:40:Romania|RU:7:Russia|RW:250:Rwanda|" +
    "WS:685:Samoa|SM:378:San Marino|SA:966:Saudi Arabia|SN:221:Senegal|RS:381:Serbia|SC:248:Seychelles|SL:232:Sierra Leone|SG:65:Singapore|" +
    "SK:421:Slovakia|SI:386:Slovenia|SB:677:Solomon Islands|SO:252:Somalia|ZA:27:South Africa|KR:82:South Korea|SS:211:South Sudan|ES:34:Spain|" +
    "LK:94:Sri Lanka|KN:1869:St. Kitts & Nevis|LC:1758:St. Lucia|VC:1784:St. Vincent & Grenadines|SD:249:Sudan|SR:597:Suriname|SE:46:Sweden|" +
    "CH:41:Switzerland|SY:963:Syria|TW:886:Taiwan|TJ:992:Tajikistan|TZ:255:Tanzania|TH:66:Thailand|TL:670:Timor-Leste|TG:228:Togo|TO:676:Tonga|" +
    "TT:1868:Trinidad & Tobago|TN:216:Tunisia|TR:90:Turkiye|TM:993:Turkmenistan|TC:1649:Turks & Caicos Islands|UG:256:Uganda|UA:380:Ukraine|" +
    "AE:971:United Arab Emirates|GB:44:United Kingdom|US:1:United States|UY:598:Uruguay|UZ:998:Uzbekistan|VU:678:Vanuatu|VE:58:Venezuela|" +
    "VN:84:Vietnam|VI:1340:U.S. Virgin Islands|YE:967:Yemen|ZM:260:Zambia|ZW:263:Zimbabwe";
  var TZ_REGION =
    "US:America/New_York,America/Chicago,America/Denver,America/Los_Angeles,America/Phoenix,America/Anchorage,America/Detroit,America/Indiana/Indianapolis,Pacific/Honolulu,US/Eastern,US/Central,US/Mountain,US/Pacific;" +
    "CA:America/Toronto,America/Vancouver,America/Edmonton,America/Winnipeg,America/Halifax,America/St_Johns,America/Montreal,America/Regina;" +
    "GB:Europe/London;IE:Europe/Dublin;IN:Asia/Kolkata,Asia/Calcutta;PK:Asia/Karachi;BD:Asia/Dhaka;LK:Asia/Colombo;NP:Asia/Kathmandu;" +
    "AE:Asia/Dubai;SA:Asia/Riyadh;QA:Asia/Qatar;KW:Asia/Kuwait;BH:Asia/Bahrain;OM:Asia/Muscat;IL:Asia/Jerusalem,Asia/Tel_Aviv;" +
    "TR:Europe/Istanbul,Asia/Istanbul;RU:Europe/Moscow,Asia/Yekaterinburg,Asia/Novosibirsk,Asia/Vladivostok,Europe/Samara;" +
    "AU:Australia/Sydney,Australia/Melbourne,Australia/Brisbane,Australia/Perth,Australia/Adelaide,Australia/Darwin,Australia/Hobart;" +
    "NZ:Pacific/Auckland;SG:Asia/Singapore;MY:Asia/Kuala_Lumpur;ID:Asia/Jakarta,Asia/Makassar,Asia/Jayapura;TH:Asia/Bangkok;" +
    "VN:Asia/Ho_Chi_Minh,Asia/Saigon;PH:Asia/Manila;HK:Asia/Hong_Kong;TW:Asia/Taipei;CN:Asia/Shanghai,Asia/Urumqi,Asia/Chongqing;JP:Asia/Tokyo;" +
    "KR:Asia/Seoul;DE:Europe/Berlin;FR:Europe/Paris;ES:Europe/Madrid,Atlantic/Canary;IT:Europe/Rome;NL:Europe/Amsterdam;BE:Europe/Brussels;" +
    "CH:Europe/Zurich;AT:Europe/Vienna;SE:Europe/Stockholm;NO:Europe/Oslo;DK:Europe/Copenhagen;FI:Europe/Helsinki;PL:Europe/Warsaw;" +
    "PT:Europe/Lisbon;GR:Europe/Athens;CZ:Europe/Prague;HU:Europe/Budapest;RO:Europe/Bucharest;BG:Europe/Sofia;HR:Europe/Zagreb;" +
    "RS:Europe/Belgrade;UA:Europe/Kyiv,Europe/Kiev;SK:Europe/Bratislava;SI:Europe/Ljubljana;LT:Europe/Vilnius;LV:Europe/Riga;EE:Europe/Tallinn;" +
    "IS:Atlantic/Reykjavik;LU:Europe/Luxembourg;MT:Europe/Malta;CY:Asia/Nicosia,Europe/Nicosia;ZA:Africa/Johannesburg;NG:Africa/Lagos;" +
    "KE:Africa/Nairobi;EG:Africa/Cairo;MA:Africa/Casablanca;GH:Africa/Accra;TZ:Africa/Dar_es_Salaam;UG:Africa/Kampala;ET:Africa/Addis_Ababa;" +
    "DZ:Africa/Algiers;TN:Africa/Tunis;ZW:Africa/Harare;ZM:Africa/Lusaka;MU:Indian/Mauritius;" +
    "BR:America/Sao_Paulo,America/Bahia,America/Fortaleza,America/Manaus,America/Recife;AR:America/Argentina/Buenos_Aires,America/Buenos_Aires;" +
    "CL:America/Santiago;CO:America/Bogota;PE:America/Lima;MX:America/Mexico_City,America/Tijuana,America/Monterrey,America/Cancun;" +
    "VE:America/Caracas;EC:America/Guayaquil;UY:America/Montevideo;PY:America/Asuncion;BO:America/La_Paz;CR:America/Costa_Rica;PA:America/Panama;" +
    "GT:America/Guatemala;DO:America/Santo_Domingo;JM:America/Jamaica;TT:America/Port_of_Spain;PR:America/Puerto_Rico;FJ:Pacific/Fiji";

  var dialList = null;
  function dialCodes() {
    if (!dialList) {
      dialList = DIAL_CODES.split("|").map(function (row) {
        var p = row.split(":");
        return { iso: p[0], dial: p[1], name: p[2] };
      });
    }
    return dialList;
  }
  function detectRegion() {
    var zones = {};
    TZ_REGION.split(";").forEach(function (group) {
      var p = group.split(":");
      p[1].split(",").forEach(function (z) { zones[z] = p[0]; });
    });
    if (zones[patientTimeZone]) return zones[patientTimeZone];
    var langs = (navigator.languages && navigator.languages.length)
      ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < langs.length; i++) {
      var m = /[-_]([A-Za-z]{2})(?:$|[-_])/.exec(langs[i]);
      if (m) return m[1].toUpperCase();
    }
    try {
      var r = new Intl.Locale(navigator.language).maximize().region;
      if (r) return r;
    } catch (e) { }
    return "IN";
  }
  /* One number, E.164, no separators — the format WhatsApp and every dialler
     agree on. A leading 0 is a national trunk prefix and never belongs after
     a country code, so it is dropped. */
  function fullPhone() {
    var form = document.getElementById("apptForm");
    if (!form) return "";
    var local = String(fieldVal(form, "phone")).replace(/\D/g, "").replace(/^0+/, "");
    if (!local) return "";
    var dial = fieldVal(form, "dial");
    return dial ? "+" + dial + local : "+" + local;
  }
  function paintPhoneEcho() {
    var echo = document.getElementById("phoneEcho");
    if (!echo) return;
    var form = document.getElementById("apptForm");
    var full = fullPhone();
    if (!full) { echo.textContent = ""; return; }
    var dial = form ? fieldVal(form, "dial") : "";
    echo.textContent = "We’ll reply on +" + dial + " " + full.slice(dial.length + 1);
  }
  function initPhone() {
    var sel = document.getElementById("a-dial");
    if (!sel) return;
    var region = detectRegion();
    var fallback = null;
    dialCodes().forEach(function (c) {
      var opt = document.createElement("option");
      opt.value = c.dial;
      opt.textContent = c.name + " +" + c.dial;
      opt.setAttribute("data-iso", c.iso);
      sel.appendChild(opt);
      if (c.iso === region) fallback = opt;
      if (c.iso === "IN" && !fallback) { /* last resort, set below */ }
    });
    if (fallback) fallback.selected = true;
    else {
      var india = sel.querySelector('[data-iso="IN"]');
      if (india) india.selected = true;
    }
    sel.addEventListener("change", paintPhoneEcho);
    var input = document.getElementById("a-phone");
    if (input) input.addEventListener("input", paintPhoneEcho);
    paintPhoneEcho();
  }

  function initApptForm() {
    var form = document.getElementById("apptForm");
    if (!form) return;
    var status = document.getElementById("apptStatus");
    var genderSeg = document.getElementById("genderSeg");
    var whenToggle = document.getElementById("whenToggle");
    var consentEl = form.elements["consent"];

    /* Service-page links carry the concern — and the CTA that produced the
       click — into the dedicated booking page. */
    try {
      var params = new URLSearchParams(location.search);
      var requestedSource = params.get("src");
      if (requestedSource) lastCta = requestedSource.slice(0, 40);
      var requestedConcern = params.get("concern");
      var concernSelect = form.elements["concern"];
      if (requestedConcern && concernSelect) {
        Array.prototype.some.call(concernSelect.options, function (option) {
          if (option.value !== requestedConcern && option.text !== requestedConcern) return false;
          concernSelect.value = option.value;
          if (!requestedSource) lastCta = "service-page";
          return true;
        });
      }
    } catch (e) { }

    ["input", "change"].forEach(function (ev) { form.addEventListener(ev, updatePreview); });
    updatePreview();

    // Clear red error borders in real-time as missing details are filled in
    form.querySelectorAll("input, select, textarea").forEach(function (input) {
      ["input", "change"].forEach(function (ev) {
        input.addEventListener(ev, function () {
          if (input.name === "gender") {
            clearInvalid(genderSeg);
          } else if (input.name === "consent") {
            if (input.checked) clearInvalid(consentEl);
          } else if (input.value && input.value.trim() !== "") {
            clearInvalid(input);
          }
        });
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.dataset.state = "";
      status.textContent = "";

      var nameEl = form.elements["name"],
        ageEl = form.elements["age"],
        phoneEl = form.elements["phone"],
        emailEl = form.elements["email"],
        concernEl = form.elements["concern"],
        issueEl = form.elements["issue"];

      var allCheckable = [nameEl, ageEl, phoneEl, emailEl, concernEl, issueEl, consentEl, genderSeg, whenToggle];
      allCheckable.forEach(clearInvalid);

      var name = (nameEl.value || "").trim();
      var phone = fullPhone();
      /* E.164: at most 15 digits including the country code, and a national
         number short enough to be nothing but a typo below about five. */
      var phoneDigits = phone.replace(/\D/g, "");
      var localDigits = (phoneEl.value || "").replace(/\D/g, "").replace(/^0+/, "");
      var email = (emailEl.value || "").trim();
      var age = parseInt(ageEl.value, 10);
      var gender = form.querySelector('input[name="gender"]:checked');
      var concern = concernEl ? concernEl.value : "";
      var issue = (issueEl.value || "").trim();

      var invalidElements = [];
      var firstFailMsg = "";

      if (!name) {
        markInvalid(nameEl, "apptStatus");
        invalidElements.push(nameEl);
        if (!firstFailMsg) firstFailMsg = "Please enter your name.";
      }
      if (!age || age < 1 || age > 120) {
        markInvalid(ageEl, "apptStatus");
        invalidElements.push(ageEl);
        if (!firstFailMsg) firstFailMsg = "Please enter a valid age.";
      }
      if (localDigits.length < 5 || phoneDigits.length < 8 || phoneDigits.length > 15) {
        markInvalid(phoneEl, "apptStatus");
        invalidElements.push(phoneEl);
        if (!firstFailMsg) firstFailMsg = "Please enter your WhatsApp number without the country code — pick the country beside it.";
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        markInvalid(emailEl, "apptStatus");
        invalidElements.push(emailEl);
        if (!firstFailMsg) firstFailMsg = "Please enter a valid email, or leave it blank.";
      }
      if (!gender) {
        markInvalid(genderSeg, "apptStatus");
        invalidElements.push(genderSeg);
        if (!firstFailMsg) firstFailMsg = "Please select your gender.";
      }
      if (!concern) {
        markInvalid(concernEl, "apptStatus");
        invalidElements.push(concernEl);
        if (!firstFailMsg) firstFailMsg = "Please choose your primary concern.";
      }
      if (!wheelText()) {
        markInvalid(whenToggle, "apptStatus");
        invalidElements.push(whenToggle);
        if (!firstFailMsg) firstFailMsg = "Please pick a preferred date and time.";
      }
      if (!issue) {
        markInvalid(issueEl, "apptStatus");
        invalidElements.push(issueEl);
        if (!firstFailMsg) firstFailMsg = "Please describe what's troubling you.";
      }
      if (!consentEl.checked) {
        markInvalid(consentEl, "apptStatus");
        invalidElements.push(consentEl);
        if (!firstFailMsg) firstFailMsg = "Please accept the privacy terms to continue.";
      }

      if (invalidElements.length > 0) {
        status.dataset.state = "error";
        status.textContent = invalidElements.length === 1
          ? firstFailMsg
          : "Please fill in the required details highlighted in red.";

        var firstEl = invalidElements[0];
        if (firstEl === whenToggle && !whenOpen) {
          setWhenOpen(true);
        }
        if (firstEl === genderSeg) {
          var g0 = form.querySelector('input[name="gender"]');
          if (g0) g0.focus();
        } else if (firstEl.focus) {
          firstEl.focus();
        }
        return;
      }

      // Honeypot: humans never see this field. Accept quietly, send nothing.
      if (fieldVal(form, "website")) {
        status.dataset.state = "ok";
        status.textContent = "Thanks — we'll be in touch.";
        return;
      }

      var bookedSlot = selectedSlotRecord();
      var clinicClock = bookedSlot ? from24(bookedSlot.clinicHour24) : null;
      record({
        name: name, age: age, gender: gender.value, phone: phone, email: email,
        /* Raw IANA id here on purpose: the label the patient reads is for
           people, this field is for the calendar and the diary. */
        /* Keep the established date/time fields in clinic time for the PMS,
           and add the international fields alongside them. */
        date: bookedSlot ? bookedSlot.clinicDate : wheelSel.date,
        time: bookedSlot && clinicClock
          ? clinicClock.h12 + ":" + pad2(bookedSlot.clinicMinute) + " " + clinicClock.ampm
          : wheelSel.hour + ":" + pad2(wheelSel.minute) + " " + wheelSel.ampm,
        clinicTimezone: CLINIC_TIME_ZONE,
        patientDate: bookedSlot ? bookedSlot.localDate : wheelSel.date,
        patientTime: wheelText(),
        patientTimezone: patientTimeZone,
        slotStartUtc: bookedSlot ? bookedSlot.startUtc : "",
        concern: concern, issue: issue, source: lastCta
      });

      openWhatsApp(apptMessage());
      status.dataset.state = "ok";
      status.textContent = "Opening WhatsApp — press send to confirm. ✓";
    });
  }

  /* Keep the form's WhatsApp handoff within reach while the booking section
     is visible. Hide it once the inline submit button itself is on screen. */
  function initBookingFloat() {
    var book = document.getElementById("book");
    var floating = document.getElementById("bookFloatSubmit");
    var inlineSubmit = document.getElementById("apptSubmit");
    if (!book || !floating || !inlineSubmit) return;

    onScroll(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var bookRect = book.getBoundingClientRect();
      var submitRect = inlineSubmit.getBoundingClientRect();
      var sectionVisible = bookRect.top < vh && bookRect.bottom > 0;
      var inlineVisible = submitRect.top < vh && submitRect.bottom > 0;
      var show = sectionVisible && !inlineVisible;

      document.body.classList.toggle("booking-active", sectionVisible);
      floating.classList.toggle("is-visible", show);
      floating.setAttribute("aria-hidden", show ? "false" : "true");
    });
  }

  /* ---------- stat count-up ----------
     The real figure is written in the HTML, so it is correct with JS disabled
     and for crawlers; this only animates up to it. Static under reduced
     motion — the number is the point, not the movement. */
  function initCounters() {
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
    els.forEach(function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      var suffix = el.getAttribute("data-suffix") || "";
      if (reduced) { el.textContent = target + suffix; return; }

      var started = false;
      onScroll(function () {
        if (started) return;
        var r = el.getBoundingClientRect();
        if (r.top > window.innerHeight - 60 || r.bottom < 0) return;
        started = true;
        var t0 = null;
        requestAnimationFrame(function step(ts) {
          if (t0 === null) t0 = ts;
          var p = Math.min(1, (ts - t0) / 1400);
          var eased = 1 - Math.pow(1 - p, 3);              // ease-out cubic
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        });
      });
    });
  }

  /* ---------- approved reviews (Phase 3) ----------
     Renders only what the practice has approved. Stays hidden when the
     endpoint is unset, unreachable, or has nothing to show — an empty
     section is better than a padded one. All text goes in via textContent. */
  function initReviews() {
    var block = document.getElementById("reviewsBlock");
    var grid = document.getElementById("reviewsGrid");
    if (!block || !grid || !REVIEWS_API) return;
    fetch(REVIEWS_API)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var list = (data && data.reviews) || [];
        if (!list.length) return;
        list.forEach(function (rv) {
          var fig = document.createElement("figure");
          fig.className = "card review";
          var q = document.createElement("blockquote");
          q.textContent = rv.text || "";
          var cap = document.createElement("figcaption");
          cap.textContent = (rv.name || "Patient") + (rv.city ? " · " + rv.city : "");
          fig.appendChild(q);
          fig.appendChild(cap);
          grid.appendChild(fig);
        });
        block.hidden = false;
      })
      .catch(function () { /* leave hidden */ });
  }

  /* ---------- mobile bar ---------- */
  (function initMobileBar() {
    document.addEventListener("DOMContentLoaded", function () {
      var bar = document.getElementById("mobileBar");
      var hero = document.getElementById("home");
      var book = document.getElementById("book");
      if (!bar || !hero) return;
      onScroll(function () {
        var show = hero.getBoundingClientRect().bottom < 120;
        if (book) {
          var bRect = book.getBoundingClientRect();
          // Hide the mobile bar when the booking section enters the viewport
          if (bRect.top < (window.innerHeight || document.documentElement.clientHeight) && bRect.bottom > 0) {
            show = false;
          }
        }
        bar.classList.toggle("show", show);
      });
    });
  })();
})();
