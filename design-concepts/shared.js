/**
 * Shared by the three concept prototypes: active navigation, CV button
 * and the three-step contact journey. Nothing here sends any data.
 */
(function () {
  'use strict';

  /* ---------- active section in the navigation ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-nav] a[href^="#"]'));
  var indicator = document.querySelector('[data-indicator]');

  function markActive() {
    var current = null;
    links.forEach(function (a) {
      var section = document.querySelector(a.getAttribute('href'));
      if (section && section.getBoundingClientRect().top <= window.innerHeight * 0.35) current = a;
    });
    // the last section may be too short to reach the line
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = links[links.length - 1];
    links.forEach(function (a) { a.classList.toggle('active', a === current); });
    if (indicator) {
      indicator.style.width = current ? current.offsetWidth + 'px' : '0';
      indicator.style.transform = current ? 'translateX(' + current.offsetLeft + 'px)' : 'none';
    }
    var line = document.querySelector('[data-progress-line]');
    if (line) {
      var box = line.parentNode.getBoundingClientRect();
      var done = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - box.top) / box.height));
      line.style.transform = 'scaleY(' + done + ')';
    }
  }
  window.addEventListener('scroll', markActive, { passive: true });
  window.addEventListener('resize', markActive);
  markActive();

  /* ---------- CV button: there is no CV file yet, so say so ---------- */
  var toast = document.createElement('div');
  toast.setAttribute('role', 'status');
  toast.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:99;max-width:calc(100% - 32px);' +
    'padding:12px 18px;border-radius:8px;background:#1b1b1b;color:#fff;font:14px/1.4 system-ui;display:none';
  document.body.appendChild(toast);
  var timer;
  document.querySelectorAll('[data-cv]').forEach(function (button) {
    button.addEventListener('click', function () {
      toast.textContent = 'There is no CV file in the project yet. Add a PDF and this button will download it.';
      toast.style.display = 'block';
      clearTimeout(timer);
      timer = setTimeout(function () { toast.style.display = 'none'; }, 3500);
    });
  });

  /* ---------- three-step contact journey ---------- */
  var CONTEXT = {
    'a job opportunity': ['Full-time opportunity', 'Contract position', 'Internship', 'Initial discussion'],
    'a freelance project': ['New project', 'Existing project', 'Technical consultation'],
    'a technical collaboration': ['Product development', 'Technical partnership', 'Knowledge sharing'],
    'something else': ['A question', 'Feedback', 'Something not listed']
  };

  document.querySelectorAll('[data-journey]').forEach(function (root) {
    var form = root.querySelector('form');
    var steps = Array.prototype.slice.call(form.querySelectorAll('[data-step]'));
    var columns = root.hasAttribute('data-columns');   // all steps visible side by side
    var contextBox = form.querySelector('[data-context]');
    var back = form.querySelector('[data-back]');
    var next = form.querySelector('[data-next]');
    var error = form.querySelector('[data-error]');
    var done = root.querySelector('[data-done]');
    var step = 1;

    function chosen(name) {
      var el = form.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : '';
    }

    function summary() {
      var values = { purpose: chosen('purpose'), context: chosen('context').toLowerCase(), reach: form.reach.value.trim() };
      root.querySelectorAll('[data-say]').forEach(function (el) {
        var v = values[el.dataset.say];
        el.textContent = v || el.dataset.blank;
        el.classList.toggle('filled', !!v);
      });
    }

    // context choices depend on the purpose; rebuilt only when the purpose changes, so Back keeps answers
    function fillContext() {
      var purpose = chosen('purpose');
      if (!purpose || contextBox.dataset.for === purpose) return;
      contextBox.dataset.for = purpose;
      contextBox.textContent = '';
      CONTEXT[purpose].forEach(function (text) {
        var label = document.createElement('label');
        label.className = 'opt';
        var input = document.createElement('input');
        input.type = 'radio'; input.name = 'context'; input.value = text;
        var span = document.createElement('span');
        span.textContent = text;
        label.append(input, span);
        contextBox.appendChild(label);
      });
    }

    function show(n, focus) {
      step = n;
      steps.forEach(function (s) {
        var k = Number(s.dataset.step);
        if (columns) {
          s.inert = k > n;
          s.classList.toggle('waiting', k > n);
          s.classList.toggle('current', k === n);
        } else {
          s.hidden = k !== n;
        }
      });
      root.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = 'Step ' + n + ' of 3'; });
      root.style.setProperty('--progress', n / 3);
      back.disabled = n === 1;
      next.textContent = n === 3 ? 'Send request' : 'Continue';
      error.textContent = '';
      if (focus) {
        var first = steps[n - 1].querySelector('input:checked') || steps[n - 1].querySelector('input');
        if (first) first.focus({ preventScroll: true });
      }
    }

    function problem() {
      if (step === 1 && !chosen('purpose')) return 'Choose one option to continue.';
      if (step === 2 && !chosen('context')) return 'Choose one option to continue.';
      if (step === 3) {
        var v = form.reach.value.trim();
        var email = /^\S+@\S+\.\S+$/.test(v);
        var phone = /^\+?\d{7,15}$/.test(v.replace(/[\s\-()]/g, ''));
        if (!email && !phone) return 'Enter an email address or a phone number.';
      }
      return '';
    }

    form.addEventListener('input', function () { fillContext(); summary(); error.textContent = ''; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var message = problem();
      if (message) { error.textContent = message; return; }
      if (step < 3) { fillContext(); show(step + 1, true); return; }
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });
    back.addEventListener('click', function () { if (step > 1) show(step - 1, true); });
    root.querySelector('[data-restart]').addEventListener('click', function () {
      form.reset();
      delete contextBox.dataset.for;
      contextBox.textContent = '';
      done.hidden = true;
      form.hidden = false;
      summary();
      show(1, true);
    });

    summary();
    show(1, false);
  });
})();
