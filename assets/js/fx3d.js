/**
 * 3D UI effects (no dependencies)
 *  1. Pointer-driven 3D tilt + glare on cards
 *  2. Draggable 3D skill sphere (canvas 2D, perspective-projected)
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------
   * 1. Card tilt
   * ------------------------------------------------------------------ */
  function initTilt() {
    if (reduceMotion || !canHover) return;

    var MAX = 9; // degrees
    document.querySelectorAll('[data-tilt]').forEach(function (el) {
      var raf = 0, ex = 0, ey = 0;

      function apply() {
        raf = 0;
        var r = el.getBoundingClientRect();
        var px = (ex - r.left) / r.width;
        var py = (ey - r.top) / r.height;
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        el.style.transform =
          'perspective(900px) rotateX(' + ((0.5 - py) * MAX * 2).toFixed(2) + 'deg) ' +
          'rotateY(' + ((px - 0.5) * MAX * 2).toFixed(2) + 'deg) scale3d(1.02,1.02,1.02)';
      }

      el.addEventListener('pointerenter', function () {
        el.style.transition = 'transform .12s ease-out';
        el.classList.add('is-tilting');
      });
      el.addEventListener('pointermove', function (e) {
        ex = e.clientX; ey = e.clientY;
        if (!raf) raf = requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', function () {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        el.style.transition = 'transform .5s cubic-bezier(.2,.8,.2,1)';
        el.style.transform = '';
        el.classList.remove('is-tilting');
      });
    });
  }

  /* ------------------------------------------------------------------
   * 2. Skill sphere
   * ------------------------------------------------------------------ */
  function initSkillSphere() {
    var cv = document.getElementById('skillSphere');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');

    var WORDS = [
      'Salesforce', 'Apex', 'LWC', 'SOQL', 'Flows', 'Next.js', 'React', 'Angular', 'TypeScript',
      'NestJS', 'Node.js', 'FastAPI', 'Python', 'REST APIs', 'AI Automation', 'Deep Learning',
      'CNN', 'Responsive UI', 'Git'
    ];

    // Fibonacci sphere: evenly spread points on a unit sphere
    var pts = WORDS.map(function (w, i) {
      var k = (i + 0.5) / WORDS.length;
      var phi = Math.acos(1 - 2 * k);
      var theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return { w: w, x: Math.cos(theta) * Math.sin(phi), y: Math.cos(phi), z: Math.sin(theta) * Math.sin(phi), sx: 0, sy: 0, depth: 0 };
    });

    var W = 0, H = 0, R = 0, DPR = 1, HX = 1.3, FS = 1;
    var vx = 0.004, vy = 0.0025;        // angular velocity (rad/frame)
    var dragging = false, lastX = 0, lastY = 0;
    var pressed = null, downX = 0, downY = 0;
    var hover = null, pointer = null;
    var visible = false, rafId = 0;
    var accent = '#27b6ff';

    function readAccent() {
      var c = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
      if (c) accent = c;
    }

    function resize() {
      var w = cv.clientWidth;
      var narrow = w < 520;
      var h = narrow ? Math.min(w, 320) : Math.min(w, 460);
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      cv.style.height = h + 'px';
      cv.width = Math.round(w * DPR);
      cv.height = Math.round(h * DPR);
      W = w; H = h;
      HX = narrow ? 1.0 : 1.3;                       // horizontal stretch of the sphere
      FS = narrow ? 0.8 : 1;                          // font scale
      R = Math.min(H * 0.4, (W / 2 - (narrow ? 38 : 60)) / (HX * 1.5));
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (!rafId) draw();
    }

    function rotate(ax, ay) {
      var cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var y1 = p.y * cx - p.z * sx, z1 = p.y * sx + p.z * cx;   // around X
        var x2 = p.x * cy + z1 * sy, z2 = -p.x * sy + z1 * cy;     // around Y
        p.x = x2; p.y = y1; p.z = z2;
      }
    }

    function project() {
      var fov = 3.2;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var s = fov / (fov + p.z);
        p.sx = W / 2 + p.x * R * s * HX;
        p.sy = H / 2 + p.y * R * s;
        p.depth = (p.z + 1) / 2;     // 0 = front, 1 = back
        p.scale = s;
      }
    }

    // front-most word under a point (order is back to front)
    function wordAt(order, at) {
      for (var i = order.length - 1; i >= 0; i--) {
        var p = order[i];
        var fs = (13 + 9 * p.scale) * FS;
        if (Math.abs(at.x - p.sx) < p.w.length * fs * 0.3 + 6 && Math.abs(at.y - p.sy) < fs * 0.8) return p;
      }
      return null;
    }

    // "Next.js" -> skill.html?name=next-js
    function openWord(word) {
      window.location.href = 'skill.html?name=' + word.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      project();

      // faint guide rings so the sphere reads as a sphere
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(W / 2, H / 2, R * HX, R, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(W / 2, H / 2, R * HX, R * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(W / 2, H / 2, R * 0.5, R, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      var order = pts.slice().sort(function (a, b) { return b.z - a.z; });   // back to front

      hover = pointer ? wordAt(order, pointer) : null;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (var j = 0; j < order.length; j++) {
        var q = order[j];
        var size = (11 + 7 * q.scale * q.scale) * FS;
        var alpha = 0.18 + 0.82 * Math.pow(1 - q.depth, 1.5);
        var isHover = q === hover;
        ctx.font = (isHover || q.depth < 0.3 ? '700 ' : '500 ') + (isHover ? size * 1.2 : size).toFixed(1) + 'px "Instrument Sans", Poppins, sans-serif';
        if (isHover) {
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = accent; ctx.shadowBlur = 18;
        } else {
          ctx.fillStyle = q.depth < 0.45 ? accent : '#9fb0c9';
          ctx.globalAlpha = alpha;
          ctx.shadowBlur = 0;
        }
        ctx.fillText(q.w, q.sx, q.sy);
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      }
      cv.style.cursor = hover ? 'pointer' : (dragging ? 'grabbing' : 'grab');
    }

    function tick() {
      rafId = 0;
      if (!visible) return;
      if (!dragging) {
        // ease back to a gentle idle spin
        vx += (0.0025 - vx) * 0.02;
        vy += (0.0035 - vy) * 0.02;
        if (reduceMotion) { vx = vy = 0; }
      }
      if (hover && !dragging) { vx *= 0.8; vy *= 0.8; }   // hold still so the word is easy to click
      rotate(vy, vx);
      draw();
      if (!reduceMotion || dragging) rafId = requestAnimationFrame(tick);
    }
    function start() { if (!rafId) rafId = requestAnimationFrame(tick); }

    function local(e) {
      var r = cv.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    cv.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = downX = e.clientX; lastY = downY = e.clientY;
      pressed = wordAt(pts.slice().sort(function (a, b) { return b.z - a.z; }), local(e));
      cv.setPointerCapture(e.pointerId);
      start();
    });
    cv.addEventListener('pointermove', function (e) {
      pointer = local(e);
      if (dragging) {
        vx = (e.clientX - lastX) * 0.0045;     // horizontal drag spins around Y
        vy = (e.clientY - lastY) * 0.0045;     // vertical drag tips around X
        lastX = e.clientX; lastY = e.clientY;
      }
      if (reduceMotion && !dragging) draw();
    });
    function endDrag() { dragging = false; }
    cv.addEventListener('pointerup', function (e) {
      // a press that barely moved is a click, anything else is a spin
      var clicked = pressed && Math.abs(e.clientX - downX) < 6 && Math.abs(e.clientY - downY) < 6;
      var word = clicked ? pressed.w : null;
      pressed = null;
      endDrag();
      if (word) openWord(word);
    });
    cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('pointerleave', function () { pointer = null; endDrag(); if (reduceMotion) draw(); });

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv);
    else window.addEventListener('resize', resize);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start();
      }, { threshold: 0.05 }).observe(cv);
    } else { visible = true; start(); }

    readAccent();
    resize();
  }

  /* ------------------------------------------------------------------ */
  function boot() { initTilt(); initSkillSphere(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
