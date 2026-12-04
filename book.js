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
      if (stepName(i) === 'when') {
        var panel = document.getElementById('whenPanel');
        var toggle = document.getElementById('whenToggle');
        if (panel && panel.hidden && toggle) toggle.click();
      }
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

    /* One "Send on WhatsApp" button, placed after the consent box. While the
       time wheel is open it goes through the wheel's own Done button, which
       confirms the time shown on the wheel and then submits. */
    var panel = document.getElementById('whenPanel');
    var send = document.getElementById('apptSubmit');
    var done = document.getElementById('whenDone');
    if (panel && send && done) {
      send.addEventListener('click', function (e) {
        if (!panel.hidden) { e.preventDefault(); done.click(); }
      });
    }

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
