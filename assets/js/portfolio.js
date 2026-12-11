/**
 * Page behaviour: active navigation, section reveals, timeline progress,
 * hero map, case studies and the CV buttons.
 */
(function () {
  'use strict';

  var config = window.PORTFOLIO || {};
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var all = function (selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); };

  /* ---------- active section, timeline progress, parallax ---------- */
  var links = all('.pill nav a');
  var indicator = document.querySelector('.indicator');
  var timeline = document.querySelector('.timeline');
  var line = document.querySelector('.rail i');
  var jobs = all('.job');
  var system = document.querySelector('.system');
  var queued = false;

  function update() {
    queued = false;
    var mark = window.innerHeight * 0.35;
    var current = null;
    links.forEach(function (a) {
      var section = document.querySelector(a.getAttribute('href'));
      if (section && section.getBoundingClientRect().top <= mark) current = a;
    });
    // the last section may be too short to reach the line
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = links[links.length - 1];
    }
    links.forEach(function (a) {
      if (a === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    indicator.style.width = current ? current.offsetWidth + 'px' : '0';
    indicator.style.transform = current ? 'translateX(' + current.offsetLeft + 'px)' : 'none';

    var reach = window.innerHeight * 0.6;
    var box = timeline.getBoundingClientRect();
    var done = still.matches ? 1 : Math.min(1, Math.max(0, (reach - box.top) / box.height));
    line.style.transform = 'scaleY(' + done + ')';
    jobs.forEach(function (job) {
      job.classList.toggle('reached', still.matches || job.getBoundingClientRect().top + 36 < reach);
    });

    var drift = !still.matches && window.innerWidth > 880 ? Math.min(window.scrollY * 0.06, 28) : 0;
    system.style.translate = '0 ' + drift + 'px';
  }

  function queue() {
    if (!queued) { queued = true; window.requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  update();

  /* ---------- reveal headings and cards as they arrive ---------- */
  if ('IntersectionObserver' in window && !still.matches) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('js-reveal');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    all('.block > h2, .about, .skills, .edu').forEach(function (el) {
      // anything already on screen stays visible, so nothing flashes
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('js-reveal');
      observer.observe(el);
    });
  }

  /* ---------- hero diagram ---------- */
  var nodes = all('.node');
  var says = document.querySelector('[data-says-box]');
  var wires = all('.links .path');

  function light(id) {
    wires.forEach(function (wire) { wire.classList.toggle('on', wire.id === id); });
  }
  var pressed = function () { return document.querySelector('.node[aria-pressed="true"]').dataset.link; };

  nodes.forEach(function (node) {
    node.addEventListener('click', function () {
      nodes.forEach(function (other) { other.setAttribute('aria-pressed', String(other === node)); });
      light(node.dataset.link);
      says.textContent = node.dataset.says;
    });
    ['pointerenter', 'focus'].forEach(function (name) {
      node.addEventListener(name, function () { light(node.dataset.link); });
    });
    ['pointerleave', 'blur'].forEach(function (name) {
      node.addEventListener(name, function () { light(pressed()); });
    });
  });

  // the travelling signals stop while the diagram is off screen
  var wiring = document.querySelector('.links');
  if ('IntersectionObserver' in window && wiring.pauseAnimations) {
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) wiring.unpauseAnimations();
      else wiring.pauseAnimations();
    }).observe(wiring);
  }

  /* ---------- case studies, each with its own shareable address ---------- */
  var plainUrl = function () { return window.location.pathname + window.location.search; };

  function openStudy(id) {
    var dialog = document.getElementById(id);
    if (!dialog || dialog.tagName !== 'DIALOG' || dialog.open || !dialog.showModal) return false;
    dialog.showModal();
    window.history.replaceState(null, '', '#' + id);
    return true;
  }

  all('[data-open]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (openStudy(link.dataset.open)) event.preventDefault();
    });
  });

  all('dialog').forEach(function (dialog) {
    dialog.addEventListener('click', function (event) {
      if (event.target !== dialog) return;
      // a click outside the box closes it
      var r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (window.location.hash === '#' + dialog.id) window.history.replaceState(null, '', plainUrl() + '#projects');
    });
  });

  function openFromAddress() {
    var id = window.location.hash.slice(1);
    if (id.indexOf('project-') !== 0) return;
    document.getElementById('projects').scrollIntoView();
    openStudy(id);
  }
  window.addEventListener('hashchange', openFromAddress);
  openFromAddress();

  /* ---------- CV buttons ---------- */
  var DOWNLOAD_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';

  all('[data-cv]').forEach(function (button) {
    if (config.cvFile) {
      button.href = config.cvFile;
      button.setAttribute('download', '');
      button.textContent = 'Download CV';
      if (button.hasAttribute('data-cv-icon')) button.insertAdjacentHTML('beforeend', DOWNLOAD_ICON);
      return;
    }
    // no CV file yet: take the visitor to the contact steps with recruitment chosen
    button.addEventListener('click', function () {
      var choice = document.querySelector('input[name="purpose"][value="Recruitment / Job Opportunity"]');
      if (!choice || choice.form.hidden) return;
      choice.checked = true;
      choice.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
})();
