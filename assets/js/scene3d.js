/**
 * 3D background scene (Three.js)
 *
 *  - a "neural network" sphere: nodes + edges with light pulses travelling along them
 *  - a particle field you fly through while scrolling
 *  - floating wireframe shapes you pass on the way
 *  - mouse parallax, click pulse, colours that shift per section
 *
 * One fixed full-screen canvas (#bg3d) sits behind the whole page.
 */
(function () {
  'use strict';

  var canvas = document.getElementById('bg3d');
  if (!canvas || typeof THREE === 'undefined') return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.matchMedia('(max-width: 767px)').matches;
  var root = document.documentElement;

  /* ---------- renderer ---------- */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    root.classList.add('no-webgl');
    return;
  }
  var PR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  renderer.setPixelRatio(PR);
  renderer.setClearColor(0x000000, 0);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

  /* ---------- tunables ---------- */
  var HERO_DIST = 7;            // distance in front of the camera where the main object lives
  var TRAVEL = 66;              // how far the camera flies over the whole page
  var CAM_START_Z = 7;

  /* colour palette per section (A = cool end, B = warm end of the gradient) */
  var PALETTES = [
    [new THREE.Color('#1fb5ff'), new THREE.Color('#7c5cff')],   // cyan -> violet
    [new THREE.Color('#7c5cff'), new THREE.Color('#ff4fa3')],   // violet -> pink
    [new THREE.Color('#14e0b4'), new THREE.Color('#1fb5ff')],   // teal -> cyan
    [new THREE.Color('#ffb02e'), new THREE.Color('#ff4fa3')]    // amber -> pink
  ];
  var colA = PALETTES[0][0].clone();
  var colB = PALETTES[0][1].clone();
  var targetA = colA.clone();
  var targetB = colB.clone();

  var uniformsShared = {
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uPR: { value: PR },
    uColorA: { value: colA },
    uColorB: { value: colB },
    uOpacity: { value: 1 }
  };

  /* shared GLSL: breathing displacement used by nodes, edges and the inner core */
  var DISPLACE = [
    'uniform float uTime;',
    'uniform float uPulse;',
    'vec3 displace(vec3 p){',
    '  vec3 n = normalize(p);',
    '  float w = sin(n.x*3.0 + uTime*0.9) * sin(n.y*3.2 + uTime*1.1) * sin(n.z*2.8 + uTime*0.7);',
    '  float r = 1.0 + 0.075*w + 0.07*uPulse*sin(n.y*10.0 + uTime*5.0);',
    '  return p * (r + 0.12*uPulse);',
    '}'
  ].join('\n');

  /* =====================================================================
   *  Hero object
   * ===================================================================== */
  var hero = new THREE.Group();
  scene.add(hero);
  var core = new THREE.Group();   // rotates with mouse / time
  hero.add(core);

  var RADIUS = 1.75;

  // base icosphere -> nodes + edges
  var ico = new THREE.IcosahedronGeometry(RADIUS, isMobile ? 2 : 3);
  var wire = new THREE.WireframeGeometry(ico);
  var wPos = wire.attributes.position;
  var segCount = wPos.count / 2;
  var aT = new Float32Array(wPos.count);
  var aPhase = new Float32Array(wPos.count);
  var aActive = new Float32Array(wPos.count);
  for (var s = 0; s < segCount; s++) {
    var ax = wPos.getX(s * 2), ay = wPos.getY(s * 2), az = wPos.getZ(s * 2);
    var hash = Math.abs(Math.sin(ax * 12.9898 + ay * 78.233 + az * 37.719) * 43758.5453) % 1;
    var phase = (hash * 7.31) % 1;
    var active = hash > 0.72 ? 1 : 0;
    aT[s * 2] = 0; aT[s * 2 + 1] = 1;
    aPhase[s * 2] = aPhase[s * 2 + 1] = phase;
    aActive[s * 2] = aActive[s * 2 + 1] = active;
  }
  wire.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  wire.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
  wire.setAttribute('aActive', new THREE.BufferAttribute(aActive, 1));

  var edgeMat = new THREE.ShaderMaterial({
    uniforms: uniformsShared,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: [
      DISPLACE,
      'attribute float aT; attribute float aPhase; attribute float aActive;',
      'varying float vT; varying float vPhase; varying float vActive; varying float vMix;',
      'void main(){',
      '  vT = aT; vPhase = aPhase; vActive = aActive;',
      '  vMix = normalize(position).y * 0.5 + 0.5;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(displace(position), 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime; uniform vec3 uColorA; uniform vec3 uColorB; uniform float uOpacity;',
      'varying float vT; varying float vPhase; varying float vActive; varying float vMix;',
      'void main(){',
      '  float head = fract(uTime*0.35 + vPhase) * 2.2 - 0.6;',
      '  float glow = smoothstep(0.35, 0.0, abs(vT - head)) * vActive;',
      '  vec3 base = mix(uColorA, uColorB, vMix);',
      '  float a = (0.16 + glow * 0.95) * uOpacity;',
      '  gl_FragColor = vec4(base * (1.0 + glow * 1.8), a);',
      '}'
    ].join('\n')
  });
  core.add(new THREE.LineSegments(wire, edgeMat));

  // nodes (unique vertices of the icosphere)
  var seen = {}, nodePos = [], nodeSize = [], nodeSeed = [];
  var iPos = ico.attributes.position;
  for (var i = 0; i < iPos.count; i++) {
    var key = iPos.getX(i).toFixed(3) + '|' + iPos.getY(i).toFixed(3) + '|' + iPos.getZ(i).toFixed(3);
    if (seen[key]) continue;
    seen[key] = 1;
    nodePos.push(iPos.getX(i), iPos.getY(i), iPos.getZ(i));
    var h2 = Math.abs(Math.sin(i * 91.17) * 1e4) % 1;
    nodeSize.push(0.55 + h2 * 1.0);
    nodeSeed.push(h2);
  }
  var nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute('position', new THREE.Float32BufferAttribute(nodePos, 3));
  nodeGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(nodeSize, 1));
  nodeGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(nodeSeed, 1));
  var nodeMat = new THREE.ShaderMaterial({
    uniforms: uniformsShared,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: [
      DISPLACE,
      'uniform float uPR;',
      'attribute float aSize; attribute float aSeed;',
      'varying float vSeed; varying float vMix;',
      'void main(){',
      '  vSeed = aSeed;',
      '  vMix = normalize(position).y * 0.5 + 0.5;',
      '  vec4 mv = modelViewMatrix * vec4(displace(position), 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '  float tw = 0.75 + 0.25 * sin(uTime*2.0 + aSeed*40.0);',
      '  gl_PointSize = aSize * tw * uPR * (46.0 / -mv.z) * (1.0 + uPulse*0.8);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColorA; uniform vec3 uColorB; uniform float uOpacity;',
      'varying float vSeed; varying float vMix;',
      'void main(){',
      '  float d = length(gl_PointCoord - 0.5);',
      '  float a = smoothstep(0.5, 0.0, d);',
      '  a = a * a;',
      '  vec3 c = mix(uColorA, uColorB, vMix) + 0.35;',
      '  gl_FragColor = vec4(c, a * uOpacity);',
      '}'
    ].join('\n')
  });
  core.add(new THREE.Points(nodeGeo, nodeMat));

  // inner glowing core (fresnel)
  var innerMat = new THREE.ShaderMaterial({
    uniforms: uniformsShared,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    vertexShader: [
      DISPLACE,
      'varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  vec3 p = displace(position * 0.97);',
      '  vN = normalize(normalMatrix * normalize(position));',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
      '  vV = normalize(-mv.xyz);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColorA; uniform vec3 uColorB; uniform float uOpacity; uniform float uPulse;',
      'varying vec3 vN; varying vec3 vV;',
      'void main(){',
      '  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);',
      '  vec3 c = mix(uColorA, uColorB, f);',
      '  gl_FragColor = vec4(c * (0.25 + f * 1.4 + uPulse*0.6), (0.08 + f * 0.7) * uOpacity);',
      '}'
    ].join('\n')
  });
  core.add(new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 64, 64), innerMat));

  // orbit rings + satellites
  var rings = [];
  function addRing(radius, tiltX, tiltZ, speed, satellites) {
    var g = new THREE.Group();
    g.rotation.x = tiltX; g.rotation.z = tiltZ;
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.006, 8, 160),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    g.add(ring);
    var spin = new THREE.Group();
    g.add(spin);
    for (var k = 0; k < satellites; k++) {
      var sat = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.07, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      var ang = (k / satellites) * Math.PI * 2;
      sat.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
      spin.add(sat);
    }
    hero.add(g);
    rings.push({ group: g, spin: spin, ring: ring, speed: speed });
  }
  addRing(2.55, Math.PI / 2.3, 0.2, 0.35, 2);
  addRing(3.05, Math.PI / 3.2, -0.7, -0.22, 3);
  if (!isMobile) addRing(3.6, Math.PI / 1.7, 0.9, 0.15, 1);

  /* =====================================================================
   *  Particle field
   * ===================================================================== */
  var STAR_COUNT = isMobile ? 1600 : 4200;
  var Z_FAR = -(TRAVEL + 110);
  var sPos = new Float32Array(STAR_COUNT * 3);
  var sSize = new Float32Array(STAR_COUNT);
  var sSeed = new Float32Array(STAR_COUNT);
  for (var n = 0; n < STAR_COUNT; n++) {
    // keep a loose tunnel clear around the flight path so stars don't sit in the text's line of sight
    var ang2 = Math.random() * Math.PI * 2;
    var rad = 3.5 + Math.pow(Math.random(), 0.7) * 38;
    sPos[n * 3] = Math.cos(ang2) * rad;
    sPos[n * 3 + 1] = Math.sin(ang2) * rad * 0.7;
    sPos[n * 3 + 2] = 12 + Math.random() * (Z_FAR - 12);
    sSize[n] = 0.5 + Math.random() * 1.6;
    sSeed[n] = Math.random();
  }
  var starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));
  var starMat = new THREE.ShaderMaterial({
    uniforms: uniformsShared,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: [
      'uniform float uTime; uniform float uPR;',
      'attribute float aSize; attribute float aSeed;',
      'varying float vSeed; varying float vFade;',
      'void main(){',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '  float dist = -mv.z;',
      '  vFade = smoothstep(0.6, 3.0, dist) * smoothstep(85.0, 25.0, dist);',
      '  vSeed = aSeed;',
      '  float tw = 0.65 + 0.35 * sin(uTime * (0.8 + aSeed * 2.0) + aSeed * 60.0);',
      '  gl_PointSize = max(1.0, aSize * tw * uPR * (60.0 / max(dist, 0.5)));',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColorA; uniform vec3 uColorB;',
      'varying float vSeed; varying float vFade;',
      'void main(){',
      '  float d = length(gl_PointCoord - 0.5);',
      '  float a = smoothstep(0.5, 0.05, d) * vFade * 0.9;',
      '  vec3 c = mix(vec3(1.0), mix(uColorA, uColorB, vSeed), 0.55);',
      '  gl_FragColor = vec4(c, a);',
      '}'
    ].join('\n')
  });
  var stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  /* =====================================================================
   *  Floating wireframe shapes along the flight path
   * ===================================================================== */
  var floaters = [];
  var shapeFactories = [
    function () { return new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1, 0)); },
    function () { return new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1, 0)); },
    function () { return new THREE.WireframeGeometry(new THREE.TorusKnotGeometry(0.7, 0.22, 90, 10)); },
    function () { return new THREE.WireframeGeometry(new THREE.TorusGeometry(0.9, 0.3, 10, 24)); },
    function () { return new THREE.EdgesGeometry(new THREE.BoxGeometry(1.2, 1.2, 1.2)); },
    function () { return new THREE.EdgesGeometry(new THREE.TetrahedronGeometry(1.1, 0)); },
    function () { return new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1, 0)); }
  ];
  var FLOATER_COUNT = isMobile ? 9 : 16;
  for (var f = 0; f < FLOATER_COUNT; f++) {
    var mat = new THREE.LineBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
    });
    var mesh = new THREE.LineSegments(shapeFactories[f % shapeFactories.length](), mat);
    var scale = 0.55 + Math.random() * 0.8;
    mesh.scale.setScalar(scale);
    mesh.userData = {
      side: f % 2 === 0 ? 1 : -1,
      fx: 0.45 + Math.random() * 0.45,       // 0..1 of the half-width visible at ~10 units
      fy: (Math.random() * 2 - 1) * 0.8,
      z: -14 - (f / FLOATER_COUNT) * (TRAVEL - 6) - Math.random() * 2,
      spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.6),
      bob: Math.random() * Math.PI * 2,
      mixT: Math.random()
    };
    scene.add(mesh);
    floaters.push(mesh);
  }

  /* =====================================================================
   *  Layout / resize
   * ===================================================================== */
  var mainAspect = 1;
  var halfH10 = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 10;
  var halfHHero = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * HERO_DIST;

  function layoutFloaters() {
    var halfW = halfH10 * mainAspect;
    floaters.forEach(function (m) {
      var d = m.userData;
      m.position.x = d.side * d.fx * halfW * 1.15;
      m.position.y = d.fy * halfH10 * 0.8;
      m.position.z = d.z;
    });
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    var sidebar = w >= 1200 ? 300 : 0;      // fixed sidebar on large screens
    camera.setViewOffset(w, h, -sidebar / 2, 0, w, h);   // keep the origin centred in the visible area
    camera.updateProjectionMatrix();
    mainAspect = (w - sidebar) / h;
    layoutFloaters();
    if (reduceMotion) renderFrame(0);
  }

  /* =====================================================================
   *  Section tracking -> where the hero object sits, which colours to use
   * ===================================================================== */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section'));
  var currentSection = 0;
  function updateSection() {
    var mid = window.scrollY + window.innerHeight * 0.5;
    var idx = 0;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= mid) idx = i;
    }
    currentSection = idx;
    var pal = PALETTES[idx % PALETTES.length];
    targetA.copy(pal[0]);
    targetB.copy(pal[1]);
  }

  // x/y are fractions of the visible half-width/half-height, s = scale, o = opacity
  function anchorFor(idx) {
    var id = sections[idx] ? sections[idx].id : '';
    var narrow = mainAspect < 1;
    if (id === 'hero') return narrow ? { x: 0, y: 0.62, s: 0.8, o: 0.9 } : { x: 0.5, y: 0, s: 0.86, o: 1 };
    if (id === 'contact') return narrow ? { x: 0, y: -0.55, s: 0.5, o: 0.35 } : { x: -0.45, y: -0.5, s: 0.7, o: 0.8 };
    var side = idx % 2 === 0 ? 1 : -1;
    return narrow ? { x: side * 0.6, y: 0.6, s: 0.38, o: 0.3 } : { x: side * 0.86, y: 0.28 * side, s: 0.5, o: 0.42 };
  }

  /* =====================================================================
   *  Input
   * ===================================================================== */
  var mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', function (e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  window.addEventListener('pointerdown', function () { pulse = 1; }, { passive: true });
  var pulse = 0;

  var scrollP = 0, scrollTarget = 0;
  function readScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
    updateSection();
  }
  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', function () { resize(); readScroll(); });

  /* =====================================================================
   *  Frame
   * ===================================================================== */
  var cur = { x: 0, y: 0, s: 1, o: 1 };
  var clock = new THREE.Clock();
  var elapsed = 0;
  var tmpMix = new THREE.Color();

  function renderFrame(dt) {
    elapsed += dt;
    var k = 1 - Math.exp(-dt * 3.2);                  // frame-rate independent smoothing

    // scroll-driven flight
    scrollP += (scrollTarget - scrollP) * (1 - Math.exp(-dt * 4));
    var camZ = CAM_START_Z - scrollP * TRAVEL;
    mouse.sx += (mouse.x - mouse.sx) * k;
    mouse.sy += (mouse.y - mouse.sy) * k;
    camera.position.set(mouse.sx * 0.7, -mouse.sy * 0.45, camZ);
    camera.rotation.set(0, 0, 0);

    // colours
    colA.lerp(targetA, k * 0.7);
    colB.lerp(targetB, k * 0.7);

    // hero object follows the camera, drifting to the anchor of the current section
    var a = anchorFor(currentSection);
    cur.x += (a.x - cur.x) * k;
    cur.y += (a.y - cur.y) * k;
    cur.s += (a.s - cur.s) * k;
    cur.o += (a.o - cur.o) * k;
    var fit = narrowFit();
    hero.position.set(
      cur.x * halfHHero * mainAspect + camera.position.x,
      cur.y * halfHHero + camera.position.y,
      camZ - HERO_DIST
    );
    hero.scale.setScalar(cur.s * fit);
    core.rotation.y = elapsed * 0.12 + mouse.sx * 0.7;
    core.rotation.x = Math.sin(elapsed * 0.2) * 0.12 + mouse.sy * 0.45 + scrollP * 5;
    rings.forEach(function (r, i) {
      r.spin.rotation.z = elapsed * r.speed;
      r.group.rotation.y = elapsed * 0.05 * (i % 2 ? -1 : 1);
      r.ring.material.color.copy(colA).lerp(colB, 0.5);
      r.ring.material.opacity = 0.3 * cur.o;
      r.spin.children.forEach(function (sat) { sat.material.color.copy(colB).offsetHSL(0, 0, 0.25); sat.material.opacity = 0.95 * cur.o; });
    });

    pulse *= Math.exp(-dt * 2.2);
    uniformsShared.uTime.value = elapsed;
    uniformsShared.uPulse.value = pulse;
    uniformsShared.uOpacity.value = cur.o;

    // floating shapes: fade in/out with distance, tumble gently
    for (var i = 0; i < floaters.length; i++) {
      var m = floaters[i], d = m.userData;
      var dist = camZ - m.position.z;
      var fadeIn = THREE.MathUtils.clamp((dist - 1.5) / 3, 0, 1);
      var fadeOut = THREE.MathUtils.clamp((62 - dist) / 30, 0, 1);
      m.material.opacity = (isMobile ? 0.3 : 0.55) * fadeIn * fadeOut;
      m.visible = m.material.opacity > 0.01;
      if (!m.visible) continue;
      m.rotation.x += d.spin.x * dt;
      m.rotation.y += d.spin.y * dt;
      m.rotation.z += d.spin.z * dt;
      m.position.y = d.fy * halfH10 * 0.8 + Math.sin(elapsed * 0.6 + d.bob) * 0.35;
      tmpMix.copy(colA).lerp(colB, d.mixT);
      m.material.color.copy(tmpMix);
    }

    renderer.render(scene, camera);
  }

  function narrowFit() {
    // shrink the hero object on tall/narrow viewports so it never overflows
    return Math.min(1, mainAspect * 1.15);
  }

  /* ---------- boot ---------- */
  resize();
  readScroll();
  scrollP = scrollTarget;
  cur.x = anchorFor(currentSection).x; cur.y = anchorFor(currentSection).y;
  cur.s = anchorFor(currentSection).s; cur.o = anchorFor(currentSection).o;

  if (reduceMotion) {
    // a single still frame, no flight or animation
    renderFrame(0.016);
    root.classList.add('scene3d-ready', 'scene3d-static');
    return;
  }

  var running = true;
  document.addEventListener('visibilitychange', function () {
    running = !document.hidden;
    if (running) { clock.getDelta(); loop(); }
  });
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    renderFrame(Math.min(clock.getDelta(), 0.05));
  }
  loop();
  root.classList.add('scene3d-ready');
})();
