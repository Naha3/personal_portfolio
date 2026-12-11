/**
 * Three-step contact journey. The request is sent to the endpoint in config.js,
 * and the thank-you screen appears only after that service confirms it.
 */
(function () {
  'use strict';

  var root = document.querySelector('[data-journey]');
  if (!root) return;

  var config = window.PORTFOLIO || {};
  var TIMEOUT = 20000;
  var CONTEXT = {
    'Recruitment / Job Opportunity': ['Full-time Opportunity', 'Contract Position', 'Internship', 'Initial Discussion'],
    'Freelance Project': ['New Project', 'Existing Project', 'Technical Consultation'],
    'Technical Collaboration': ['Product Development', 'Technical Partnership', 'Knowledge Sharing'],
    'Something Else': ['A Question', 'Feedback', 'Another Topic']
  };

  var form = root.querySelector('form');
  var steps = Array.prototype.slice.call(form.querySelectorAll('[data-step]'));
  var contextBox = form.querySelector('[data-context]');
  var back = form.querySelector('[data-back]');
  var next = form.querySelector('[data-next]');
  var error = form.querySelector('[data-error]');
  var count = form.querySelector('[data-count]');
  var done = root.querySelector('[data-done]');
  var reach = form.elements.reach;
  var step = 1;
  var sending = false;
  var delivered = '';   // the last request that got through, so it is not sent twice

  function chosen(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function isEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value); }
  function isPhone(value) { return /^\+?\d{7,15}$/.test(value.replace(/[\s\-().]/g, '')); }

  // the step 2 choices depend on step 1; rebuilt only when that changes, so Back keeps answers
  function fillContext() {
    var purpose = chosen('purpose');
    if (!purpose || contextBox.dataset.for === purpose) return;
    contextBox.dataset.for = purpose;
    contextBox.textContent = '';
    CONTEXT[purpose].forEach(function (text) {
      var label = document.createElement('label');
      label.className = 'opt';
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'context';
      input.value = text;
      var span = document.createElement('span');
      span.textContent = text;
      label.append(input, span);
      contextBox.appendChild(label);
    });
  }

  function show(n, focus) {
    root.classList.toggle('going-back', n < step);
    step = n;
    steps.forEach(function (s) { s.hidden = Number(s.dataset.step) !== n; });
    count.textContent = 'Step ' + n + ' of 3';
    root.style.setProperty('--progress', n / 3);
    back.disabled = n === 1;
    next.textContent = n === 3 ? 'Send Request' : 'Continue';
    clearError();
    if (focus) {
      var first = steps[n - 1].querySelector('input:checked') || steps[n - 1].querySelector('input');
      if (first) first.focus({ preventScroll: true });
    }
  }

  function clearError() {
    error.textContent = '';
    reach.removeAttribute('aria-invalid');
  }

  function problem() {
    if (step === 1 && !chosen('purpose')) return 'Choose one option to continue.';
    if (step === 2 && !chosen('context')) return 'Choose one option to continue.';
    if (step === 3) {
      var value = reach.value.trim();
      if (!isEmail(value) && !isPhone(value)) {
        reach.setAttribute('aria-invalid', 'true');
        reach.focus();
        return 'Enter an email address or a phone number.';
      }
    }
    return '';
  }

  function request() {
    var value = reach.value.trim();
    var data = new FormData();
    data.append('_subject', 'Portfolio request: ' + chosen('purpose'));
    data.append('_template', 'table');
    data.append('Topic', chosen('purpose'));
    data.append('Details', chosen('context'));
    // "email" is the field FormSubmit uses as the reply-to address
    data.append(isEmail(value) ? 'email' : 'Phone', value);
    [['Note', 'note'], ['name', 'who'], ['Company', 'company']].forEach(function (pair) {
      var text = form.elements[pair[1]].value.trim();
      if (text) data.append(pair[0], text);
    });
    return data;
  }

  function succeed() {
    form.hidden = true;
    done.hidden = false;
    done.focus();
  }

  function fail() {
    error.textContent = 'Your request could not be confirmed as sent. Try again, or email ';
    var link = document.createElement('a');
    link.href = 'mailto:' + config.contactEmail;
    link.textContent = config.contactEmail;
    error.append(link, '.');
  }

  function busy(on) {
    sending = on;
    next.disabled = on;
    back.disabled = on;
    next.textContent = on ? 'Sending…' : 'Send Request';
    form.setAttribute('aria-busy', String(on));
  }

  function send() {
    // a filled honeypot means a bot: send nothing and claim nothing
    if (form.elements._honey.value) { fail(); return; }

    var data = request();
    var signature = JSON.stringify(Array.from(data.entries()));
    if (signature === delivered) { succeed(); return; }

    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, TIMEOUT);
    clearError();
    busy(true);

    fetch(config.contactEndpoint, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: data,
      signal: controller.signal
    })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (result) {
        // FormSubmit reports success as the string "true"
        if (String(result.success) !== 'true') throw new Error(result.message);
        delivered = signature;
        busy(false);
        succeed();
      })
      .catch(function () {
        busy(false);
        fail();
      })
      .then(function () { window.clearTimeout(timer); });
  }

  form.addEventListener('input', function () { fillContext(); clearError(); });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (sending) return;
    var message = problem();
    if (message) { error.textContent = message; return; }
    if (step < 3) { fillContext(); show(step + 1, true); return; }
    send();
  });

  back.addEventListener('click', function () { if (step > 1 && !sending) show(step - 1, true); });

  root.querySelector('[data-restart]').addEventListener('click', function () {
    form.reset();
    delete contextBox.dataset.for;
    contextBox.textContent = '';
    done.hidden = true;
    form.hidden = false;
    show(1, true);
  });

  // the browser may restore a choice after a reload
  fillContext();
  show(1, false);
})();
