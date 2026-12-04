/* PhysioBeats — booking page, one question at a time (Typeform-style).
   This file only changes how the form is presented. script.js still does
   the real work: timezone handling, free slots from the clinic portal,
   recording the booking and opening WhatsApp. Field names and ids are the
   ones script.js expects. */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    var form = document.getElementById('apptForm');
    if (!form) return;
    var steps = Array.prototype.slice.call(form.querySelectorAll('.tf__step'));
    var bar = document.getElementById('tfBar');
    var ok = document.getElementById('tfOk');
    var hint = document.getElementById('tfHint');
    var prev = document.getElementById('tfPrev');
    var next = document.getElementById('tfNext');
    var status = document.getElementById('apptStatus');
    var concernSel = form.elements.concern;
    var cur = 0;
    var AUTO = { gender: true, concern: true };

    function stepName(i) { return steps[i].getAttribute('data-step'); }
    function say(msg) {
      status.textContent = msg || '';
      status.dataset.state = msg ? 'error' : '';
    }

    /* ---------- concern as big tap-to-choose buttons ---------- */
    var concernBox = document.getElementById('concernChoices');
    var LETTERS = 'ABCDEFGH';
    function paintConcern() {
      Array.prototype.forEach.call(concernBox.children, function (b) {
        var on = b.getAttribute('data-value') === concernSel.value;
        b.classList.toggle('checked', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }
    Array.prototype.forEach.call(concernSel.options, function (o, i) {
      if (!o.value) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tf__choice';
      b.setAttribute('role', 'radio');
      b.setAttribute('data-value', o.value);
      b.innerHTML = '<kbd></kbd><span></span>';
      b.querySelector('kbd').textContent = LETTERS[concernBox.children.length];
      b.querySelector('span').textContent = o.text;
      b.addEventListener('click', function () {
        concernSel.value = o.value;
        concernSel.dispatchEvent(new Event('change', { bubbles: true }));
        paintConcern();
        say('');
        setTimeout(function () { go(cur + 1); }, 280);
      });
      concernBox.appendChild(b);
    });
    paintConcern();

    /* Gender buttons are built by script.js; add letter badges and auto-advance */
    function decorateGender() {
      var opts = form.querySelectorAll('#genderSeg .seg-opt');
      Array.prototype.forEach.call(opts, function (lab, i) {
        if (lab.querySelector('kbd')) return;
        lab.classList.add('tf__choice');
        var k = document.createElement('kbd');
        k.textContent = LETTERS[i];
        lab.insertBefore(k, lab.firstChild);
        lab.querySelector('input').addEventListener('change', function () {
          say('');
          setTimeout(function () { go(cur + 1); }, 280);
        });
      });
      return opts.length;
    }
    if (!decorateGender()) setTimeout(decorateGender, 0);

    /* ---------- per-step checks (same rules as script.js) ---------- */
    function digits(v) { return String(v || '').replace(/\D/g, ''); }
    function check(name) {
      var f = form.elements;
      switch (name) {
        case 'name':
          return f.name.value.trim() ? '' : 'Please enter your name.';
        case 'age':
          var a = parseInt(f.age.value, 10);
          return a >= 1 && a <= 120 ? '' : 'Please enter a valid age.';
        case 'gender':
          return form.querySelector('input[name="gender"]:checked') ? '' : 'Please choose an option.';
        case 'concern':
          return concernSel.value ? '' : 'Please choose an option.';
        case 'issue':
          return f.issue.value.trim() ? '' : 'Please describe what’s troubling you.';
        case 'phone':
          var local = digits(f.phone.value).replace(/^0+/, '');
          var all = digits(f.dial.value) + local;
          if (local.length < 5 || all.length < 8 || all.length > 15) return 'Please enter your WhatsApp number without the country code.';
          var em = f.email.value.trim();
          if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return 'Please enter a valid email, or leave it blank.';
          return '';
      }
      return '';
    }

    /* ---------- moving between questions ---------- */
    function focusStep(i) {
      var el = steps[i].querySelector('.tf__in, .tf__choice, .when-toggle');
      if (el && window.matchMedia('(pointer: fine)').matches) el.focus({ preventScroll: true });
    }
    function paint() {
      var name = stepName(cur);
      bar.style.width = Math.round((cur / (steps.length - 1)) * 100) + '%';
      prev.disabled = cur === 0;
      next.disabled = cur === steps.length - 1;
      var last = name === 'when';
      ok.hidden = last || AUTO[name];
      hint.hidden = ok.hidden || window.matchMedia('(pointer: coarse)').matches;
      var first = form.elements.name.value.trim().split(/\s+/)[0];
      var hi = form.querySelector('[data-hi]');
      if (hi) hi.textContent = first ? 'Thanks, ' + first + '.' : 'Thanks.';
    }
    function show(i, dir) {
      steps.forEach(function (s, j) {
        if (j === i) {
          s.hidden = false;
          s.classList.remove('tf-in-up', 'tf-in-down');
          void s.offsetWidth;
          s.classList.add(dir < 0 ? 'tf-in-down' : 'tf-in-up');
        } else s.hidden = true;
      });
      cur = i;
      paint();
      if (stepName(i) === 'when') openPicker();
      window.scrollTo(0, 0);
      focusStep(i);
    }
    function go(i) {
      if (i < 0 || i >= steps.length || i === cur) return;
      if (i > cur) {
        // Moving forward: every question up to here must be answered
        for (var j = cur; j < i; j++) {
          var msg = check(stepName(j));
          if (msg) {
            if (j !== cur) show(j, -1);
            say(msg);
            var bad = steps[j].querySelector('.tf__in, .tf__choice');
            if (bad) { bad.classList.add('is-invalid'); bad.focus({ preventScroll: true }); }
            return;
          }
        }
      }
      say('');
      show(i, i > cur ? 1 : -1);
    }

    ok.addEventListener('click', function () { go(cur + 1); });
    prev.addEventListener('click', function () { go(cur - 1); });
    next.addEventListener('click', function () { go(cur + 1); });

    form.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      var t = e.target;
      if (t.tagName === 'TEXTAREA' && e.shiftKey) return;           // new line
      if (t.tagName === 'BUTTON' || t.tagName === 'A' || t.type === 'checkbox') return;
      if (stepName(cur) === 'when') return;
      e.preventDefault();
      go(cur + 1);
    });
    document.addEventListener('keydown', function (e) {
      // Letter keys pick an answer on the choice questions, as on Typeform
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-h]$/i.test(e.key)) return;
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = (tag === 'input' && !/^(radio|checkbox|button)$/.test(e.target.type)) || tag === 'textarea' || tag === 'select';
      if (typing) return;
      var choices = steps[cur].querySelectorAll('.tf__choice');
      var c = choices[LETTERS.indexOf(e.key.toUpperCase())];
      if (!c) return;
      e.preventDefault();
      var radio = c.querySelector('input');
      if (radio) { radio.checked = true; radio.dispatchEvent(new Event('change', { bubbles: true })); }
      else c.click();
    });
    form.addEventListener('input', function (e) {
      if (e.target.classList) e.target.classList.remove('is-invalid');
      if (status.dataset.state === 'error') say('');
    });

    /* Keep the textarea growing with its text */
    var ta = form.elements.issue;
    function grow() { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 260) + 'px'; }
    ta.addEventListener('input', grow);

    /* If script.js rejects the final submit, jump to the question it flagged */
    form.addEventListener('submit', function () {
      setTimeout(function () {
        var bad = form.querySelector('[aria-invalid="true"], .is-invalid');
        if (!bad) return;
        var step = bad.closest('.tf__step');
        var i = steps.indexOf(step);
        if (i >= 0 && i !== cur) {
          var msg = status.textContent;
          show(i, -1);
          status.textContent = msg;
        }
      }, 0);
    });

    /* ---------- Day + time picker (Apple-style) ----------
       A row of days, then the free times for the chosen day as buttons.
       script.js (window.PBSlots) supplies the times and keeps the choice. */
    var daysEl = document.getElementById('pkDays');
    var timesEl = document.getElementById('pkTimes');
    var chosenEl = document.getElementById('pkChosen');
    var monthEl = document.getElementById('pkMonth');
    var tzNote = document.getElementById('tzNote');
    var pick = { day: '', key: '', period: '' };
    var pickerReady = false;

    function isoDate(iso) { var p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
    function fmt(d, o) { return new Intl.DateTimeFormat(undefined, o).format(d); }
    function timeLabel(h24, m) { return fmt(new Date(2000, 0, 1, h24, m), { hour: 'numeric', minute: '2-digit' }); }

    function buildDays() {
      var days = window.PBSlots.days().slice(0, 14);
      daysEl.innerHTML = '';
      days.forEach(function (d, i) {
        var dt = isoDate(d.value);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pk__day';
        b.setAttribute('role', 'radio');
        b.setAttribute('data-iso', d.value);
        b.setAttribute('aria-label', fmt(dt, { weekday: 'long', day: 'numeric', month: 'long' }));
        var top = i === 0 ? 'Today' : fmt(dt, { weekday: 'short' });
        b.innerHTML = '<span class="pk__dow"></span><span class="pk__num"></span>';
        b.querySelector('.pk__dow').textContent = top;
        b.querySelector('.pk__num').textContent = dt.getDate();
        b.addEventListener('click', function () { selectDay(d.value, true); });
        daysEl.appendChild(b);
      });
    }
    function paintMonth() {
      // Month of the first day in view, like a calendar header
      var first = null, box = daysEl.getBoundingClientRect();
      Array.prototype.some.call(daysEl.children, function (b) {
        if (b.getBoundingClientRect().right > box.left + 10) { first = b; return true; }
        return false;
      });
      var iso = pick.day || (first && first.getAttribute('data-iso'));
      if (iso) monthEl.textContent = fmt(isoDate(iso), { month: 'long', year: 'numeric' });
    }
    function selectDay(iso, user) {
      pick.day = iso;
      Array.prototype.forEach.call(daysEl.children, function (b) {
        var on = b.getAttribute('data-iso') === iso;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        if (on && user) b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      });
      if (pick.key && pick.key.indexOf(iso) !== 0) { pick.key = ''; window.PBSlots.clear(); chosenEl.hidden = true; }
      paintMonth();
      paintTimes();
    }
    var WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>';
    // A time button shows its time; once chosen it becomes a green "Send" button
    function paintTime(b, label, on) {
      b.setAttribute('data-label', label);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      if (on) {
        b.innerHTML = '<span class="pk__t">' + label + '</span><span class="pk__go">' + WA_ICON + 'Send</span>';
        b.setAttribute('aria-label', label + ' chosen. Tap again to send on WhatsApp');
      } else {
        b.textContent = label;
        b.removeAttribute('aria-label');
      }
    }
    var PERIODS = ['Morning', 'Afternoon', 'Evening', 'Night'];
    function group(h) { return h >= 6 && h < 12 ? 'Morning' : h >= 12 && h < 17 ? 'Afternoon' : h >= 17 && h < 21 ? 'Evening' : 'Night'; }
    function paintTimes() {
      var r = window.PBSlots.times(pick.day);
      timesEl.innerHTML = '';
      if (r.state === 'loading') {
        timesEl.innerHTML = '<p class="pk__msg">Checking free times…</p>';
        return;
      }
      if (!r.slots.length) {
        timesEl.innerHTML = '<p class="pk__msg">No times left on this day. Please choose another day.</p>';
        return;
      }
      var groups = {};
      r.slots.forEach(function (s) { var g = group(s.localHour24); (groups[g] = groups[g] || []).push(s); });
      var have = PERIODS.filter(function (g) { return groups[g]; });
      // Which part of the day to open: the one holding the chosen time, else the last one viewed, else the first daytime one
      var chosenPeriod = '';
      if (pick.key && pick.key.indexOf(pick.day + 'T') === 0) chosenPeriod = group(+pick.key.split('T')[1].split(':')[0]);
      if (chosenPeriod && groups[chosenPeriod]) pick.period = chosenPeriod;
      if (!pick.period || !groups[pick.period]) pick.period = have.filter(function (g) { return g !== 'Night'; })[0] || have[0];

      if (have.length > 1) {
        var seg = document.createElement('div');
        seg.className = 'pk__seg';
        seg.setAttribute('role', 'tablist');
        seg.setAttribute('aria-label', 'Part of the day');
        have.forEach(function (g) {
          var t = document.createElement('button');
          t.type = 'button';
          t.className = 'pk__tab' + (g === pick.period ? ' is-on' : '');
          t.setAttribute('role', 'tab');
          t.setAttribute('aria-selected', g === pick.period ? 'true' : 'false');
          t.textContent = g;
          t.addEventListener('click', function () { pick.period = g; paintTimes(); });
          seg.appendChild(t);
        });
        timesEl.appendChild(seg);
      }

      var grid = document.createElement('div');
      grid.className = 'pk__grid';
      grid.setAttribute('role', 'radiogroup');
      grid.setAttribute('aria-label', pick.period + ' times');
      groups[pick.period].forEach(function (s) {
        var key = pick.day + 'T' + s.localHour24 + ':' + s.localMinute;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pk__time' + (key === pick.key ? ' is-on' : '');
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', key === pick.key ? 'true' : 'false');
        var label = timeLabel(s.localHour24, s.localMinute);
        paintTime(b, label, key === pick.key);
        b.addEventListener('click', function () {
          // Second tap on the chosen time sends the booking straight away
          if (pick.key === key && b.classList.contains('is-on')) {
            document.getElementById('apptSubmit').click();
            return;
          }
          pick.key = key;
          var res = window.PBSlots.choose(pick.day, s.localHour24, s.localMinute);
          Array.prototype.forEach.call(timesEl.querySelectorAll('.pk__time'), function (t) {
            paintTime(t, t.getAttribute('data-label'), t === b);
          });
          chosenEl.hidden = false;
          chosenEl.textContent = res.text + (res.clinic ? '  ·  ' + res.clinic + ' at the clinic' : '');
          say('');
        });
        grid.appendChild(b);
      });
      timesEl.appendChild(grid);
      if (r.state === 'failed') {
        var note = document.createElement('p');
        note.className = 'pk__msg pk__msg--small';
        note.textContent = 'We couldn’t check the diary just now, so these are clinic hours. We’ll confirm the exact time on WhatsApp.';
        timesEl.appendChild(note);
      }
    }
    function openPicker() {
      if (!window.PBSlots) return;
      if (!pickerReady) {
        pickerReady = true;
        tzNote.textContent = 'Times are shown in your timezone: ' + window.PBSlots.timezone() + '.';
        window.PBSlots.engage();
        buildDays();
        window.PBSlots.onChange(function () { if (pick.day) paintTimes(); });
        daysEl.addEventListener('scroll', function () { if (!pick.day) paintMonth(); }, { passive: true });
        var first = daysEl.firstElementChild;
        selectDay(first ? first.getAttribute('data-iso') : '', false);
      }
    }
    function pageDays(dir) {
      daysEl.scrollBy({ left: dir * daysEl.clientWidth * 0.8, behavior: 'smooth' });
    }
    document.getElementById('pkLeft').addEventListener('click', function () { pageDays(-1); });
    document.getElementById('pkRight').addEventListener('click', function () { pageDays(1); });

    /* Show the chosen country code (IN +91) on the small button beside the number */
    var dial = form.elements.dial, dialTxt = document.getElementById('dialTxt');
    function paintDial() {
      var o = dial.options[dial.selectedIndex];
      if (o) dialTxt.textContent = '+' + o.value;
    }
    if (dial && dialTxt) {
      dial.addEventListener('change', function () {
        paintDial();
        var ph = form.elements.phone;
        if (window.matchMedia('(pointer: fine)').matches && ph) ph.focus();
      });
      paintDial();
      setTimeout(paintDial, 0);     // after script.js has filled the list and picked the visitor's country
      window.addEventListener('load', paintDial);
    }

    form.classList.add('tf--on');
    show(0, 1);
  });
})();
