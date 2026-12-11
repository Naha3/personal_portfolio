/**
 * Page behaviour: header, mobile menu, typed role, counters, lightbox
 * and the scroll-driven motion (reveals, word highlight, floating cards).
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.top');
  var burger = document.querySelector('.burger');
  var toTop = document.querySelector('.to-top');

  /* ---------- mobile menu ---------- */
  function setMenu(open) {
    header.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.innerHTML = '<i class="bi bi-' + (open ? 'x' : 'list') + '"></i>';
  }
  burger.addEventListener('click', function () { setMenu(!header.classList.contains('open')); });
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- typed role ---------- */
  var typed = document.querySelector('.typed');
  if (typed && window.Typed) {
    new Typed(typed, { strings: typed.getAttribute('data-typed-items').split(','), loop: true, typeSpeed: 80, backSpeed: 40, backDelay: 1800 });
  }

  if (window.PureCounter) new PureCounter();
  if (window.GLightbox) GLightbox({ selector: '.glightbox' });

  /* ---------- statement text: words light up as you scroll ---------- */
  var statement = document.querySelector('[data-words]');
  var words = [];
  if (statement && !reduceMotion) {
    var text = statement.textContent.trim().split(/\s+/);
    statement.textContent = '';
    text.forEach(function (w) {
      var span = document.createElement('span');
      span.className = 'w';
      span.textContent = w;
      statement.appendChild(span);
      statement.appendChild(document.createTextNode(' '));
      words.push(span);
    });
  }

  /* ---------- scroll ---------- */
  var floaters = document.querySelectorAll('[data-speed]');
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  var ticking = false;

  function onScroll() {
    ticking = false;
    var vh = window.innerHeight;
    header.classList.toggle('scrolled', window.scrollY > 20);
    toTop.classList.toggle('show', window.scrollY > 600);

    if (words.length) {
      var r = statement.getBoundingClientRect();
      var progress = (vh * 0.92 - r.top) / (r.height + vh * 0.3);
      var lit = Math.round(progress * words.length);
      words.forEach(function (w, i) { w.classList.toggle('lit', i < lit); });
    }

    if (!reduceMotion && window.innerWidth > 899) {
      floaters.forEach(function (el) {
        var box = el.parentNode.getBoundingClientRect();
        var offset = box.top + box.height / 2 - vh / 2;
        el.style.translate = '0 ' + (offset * parseFloat(el.dataset.speed)).toFixed(1) + 'px';
      });
    }

    // highlight the menu entry of the section in view
    var current = null;
    links.forEach(function (a) {
      var target = a.hash && a.pathname === location.pathname ? document.querySelector(a.hash) : null;
      if (target && target.getBoundingClientRect().top <= vh * 0.4) current = a;
    });
    links.forEach(function (a) { a.classList.toggle('active', a === current); });
  }
  function requestScroll() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);

  window.addEventListener('load', function () {
    if (window.AOS) AOS.init({ duration: 700, easing: 'ease-out', once: true, disable: reduceMotion });
    // images above the target can shift it, so settle on the #anchor once everything has loaded
    if (location.hash && document.querySelector(location.hash)) document.querySelector(location.hash).scrollIntoView();
    onScroll();
  });
  onScroll();
})();
