/* LoLo Juice concept: real-time 3D bottles (juice ring) and smoothie cup, built with three.js.
   The scroll position comes from site.js through window.LABSTATE; if WebGL is missing the SVG / photo fallbacks stay. */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const root = document.documentElement;
const probe = document.createElement('canvas');
const ENABLED = !root.classList.contains('rm') && !!(probe.getContext('webgl2') || probe.getContext('webgl'));

const MOBILE = matchMedia('(max-width: 760px)').matches;
const DPR = Math.min(window.devicePixelRatio || 1, MOBILE ? 1.75 : 2);
const RED = '#d61f4b', TEAL = '#0e5c53', CREAM = '#f4ecdc';


/* ---------- shared helpers ---------- */
function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(DPR);
  r.toneMapping = THREE.NeutralToneMapping;   // keeps juice colours true (ACES washed them out)
  r.toneMappingExposure = .9;
  r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}
function envFor(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return tex;
}
const V = (x, y) => new THREE.Vector2(x, y);
const WHITE = new THREE.Color('#ffffff');
function spiral(ctx, cx, cy, r, turns, width, color) {
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const t = i / 200, th = t * turns * Math.PI * 2 - Math.PI / 2;
    const x = cx + r * t * Math.cos(th), y = cy + r * t * Math.sin(th);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}
/* run a render loop only while the element is on screen and the tab is visible */
function whenVisible(el, tick) {
  let on = false, raf = 0;
  const loop = t => { tick(t / 1000); raf = requestAnimationFrame(loop); };
  const set = v => { if (v === on) return; on = v; v ? (raf = requestAnimationFrame(loop)) : cancelAnimationFrame(raf); };
  new IntersectionObserver(es => set(es[0].isIntersecting && !document.hidden), { rootMargin: '120px' }).observe(el);
  document.addEventListener('visibilitychange', () => { if (document.hidden) set(false); else set(el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight); });
}
function fit(renderer, camera, el, offX = 0, offY = 0) {
  const w = el.clientWidth, h = el.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  if (offX || offY) camera.setViewOffset(w, h, offX * w, offY * h, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}

/* ---------- the bottle (their round 12oz PET bottle: white cap, cream wrap label) ---------- */
const GLASS_PROFILE = [V(0, 0), V(.40, 0), V(.455, .03), V(.475, .1), V(.48, .25), V(.48, 1.42), V(.465, 1.56), V(.41, 1.70),
  V(.31, 1.82), V(.235, 1.92), V(.225, 2.0), V(.225, 2.09)];
const LIQUID_PROFILE = [V(0, .025), V(.38, .025), V(.44, .09), V(.458, .24), V(.458, 1.42), V(.443, 1.55), V(.39, 1.68), V(.3, 1.785), V(.205, 1.86), V(0, 1.86)];
const glassGeo = new THREE.LatheGeometry(GLASS_PROFILE, 72);
const liquidGeo = new THREE.LatheGeometry(LIQUID_PROFILE, 72);
const labelGeo = new THREE.CylinderGeometry(.487, .487, .82, 96, 1, true, -.8 * Math.PI, 1.6 * Math.PI);
const capGeo = new THREE.CylinderGeometry(.25, .25, .28, 64);
const capTopGeo = new THREE.CylinderGeometry(.235, .25, .02, 64);
const ringGeo = new THREE.TorusGeometry(.232, .02, 12, 64);

function ridgeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 8;
  const g = c.getContext('2d');
  for (let x = 0; x < 256; x += 4) { g.fillStyle = x % 8 ? '#fff' : '#9a9a9a'; g.fillRect(x, 0, 4, 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(8, 1);
  return t;
}
const capMat = new THREE.MeshPhysicalMaterial({ color: '#f4f2f6', roughness: .42, clearcoat: .5, bumpMap: ridgeTexture(), bumpScale: 1.2 });
/* glass: clear in the middle, reflective at the edges (fresnel), two vertical highlight streaks like a lit PET bottle */
function makeGlass(base = .02, rim = .5) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uBase: { value: base }, uRim: { value: rim } }]),
    vertexShader: `
      varying vec3 vN; varying vec3 vV;
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uBase; uniform float uRim; varying vec3 vN; varying vec3 vV;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vN);
        float ndv = clamp(dot(n, normalize(vV)), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 3.0);
        float s1 = smoothstep(0.07, 0.0, abs(n.x + 0.6));          // main streak, left of centre
        float s2 = smoothstep(0.035, 0.0, abs(n.x - 0.8)) * 0.6;   // thin streak on the right edge
        float s3 = smoothstep(0.05, 0.0, abs(n.y - 0.55)) * smoothstep(0.4, 0.0, abs(n.x + 0.2)) * 0.5; // shoulder glint
        float a = uBase + fres * uRim + (s1 + s2 + s3) * 0.62;
        vec3 col = mix(vec3(0.82, 0.9, 0.86), vec3(1.0), clamp(s1 + s2 + s3 + fres * 0.6, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(a, 0.0, 0.92));
        #include <fog_fragment>
        #ifdef USE_FOG
          gl_FragColor.a *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
        #endif
      }`
  });
}
const glassMat = makeGlass();
const backGlass = makeGlass(.0, .25); backGlass.side = THREE.BackSide;   // the inside of the far wall, seen through the neck

/* juice: saturated colour that darkens toward the edges so it reads as a rounded body of liquid */
function makeLiquid(color) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .12, clearcoat: .8, clearcoatRoughness: .06, emissive: new THREE.Color(color), emissiveIntensity: .02 });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `
      float ndvL = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
      gl_FragColor.rgb *= mix(0.5, 1.0, pow(ndvL, 0.55));
      #include <dithering_fragment>`);
  };
  return m;
}

function labelTexture(j) {
  const W = 1400, H = 470, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = CREAM; g.fillRect(0, 0, W, H);
  // their wordmark runs up the side of the label
  g.save(); g.translate(470, H - 40); g.rotate(-Math.PI / 2);
  g.font = '800 58px "Bricolage Grotesque"'; g.fillStyle = RED; g.textBaseline = 'middle'; g.fillText('LoLo', 0, 0);
  g.font = '600 52px Onest'; g.fillStyle = '#3aa64a'; g.fillText('juice', 170, 4);
  g.restore();
  spiral(g, 470, 66, 26, 3, 7, RED);
  // name, stacked like the printed labels
  const words = j.n.split(' '), lines = words.length > 2 ? [words.slice(0, -1).join(' '), words.at(-1)] : words;
  g.fillStyle = TEAL; g.textAlign = 'center'; g.font = '700 68px Onest';
  lines.forEach((w, i) => g.fillText(w, 760, 110 + i * 70));
  g.font = '600 34px Onest';
  const ing = j.i || [];
  const rows = []; for (let k = 0; k < ing.length; k += 3) rows.push(ing.slice(k, k + 3).join('   '));
  rows.forEach((r, i) => g.fillText(r, 760, 110 + lines.length * 70 + 24 + i * 40));
  g.font = '500 24px Onest'; g.fillStyle = '#8b8790';
  g.fillText('100% organic juice  ·  pressed in house  ·  12oz', 760, H - 36);
  // thin rule lines top and bottom
  g.fillStyle = TEAL; g.fillRect(0, 10, W, 4); g.fillRect(0, H - 14, W, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function makeBottle(j) {
  const grp = new THREE.Group();
  const liquidMat = makeLiquid(j.c);
  const liquid = new THREE.Mesh(liquidGeo, liquidMat); liquid.renderOrder = 1;
  const glass = new THREE.Mesh(glassGeo, glassMat); glass.renderOrder = 3;
  const glassBack = new THREE.Mesh(glassGeo, backGlass); glassBack.renderOrder = 0;
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTexture(j), roughness: .85, envMapIntensity: .35, color: new THREE.Color(.92, .92, .92) });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.y = .82; label.renderOrder = 2;
  const cap = new THREE.Mesh(capGeo, capMat); cap.position.y = 2.24;
  const capTop = new THREE.Mesh(capTopGeo, capMat); capTop.position.y = 2.39;
  const ring = new THREE.Mesh(ringGeo, capMat); ring.rotation.x = Math.PI / 2; ring.position.y = 2.08;
  grp.add(glassBack, liquid, label, glass, cap, capTop, ring);
  grp.userData = { liquid, liquidMat, labelMat, base: new THREE.Color(j.c) };
  return grp;
}

/* ---------- 1. the juice ring ---------- */
function softShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(16,55,42,.34)'); gr.addColorStop(.5, 'rgba(16,55,42,.1)'); gr.addColorStop(1, 'rgba(16,55,42,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
function juiceRing() {
  const pin = document.querySelector('.lab-pin'), canvas = document.querySelector('.lab-canvas');
  const D = window.LAB || [];
  if (!pin || !canvas || !D.length) return;
  const n = D.length, R = MOBILE ? 2.1 : 2.4, STEP = Math.PI * 2 / n;

  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = envFor(renderer);
  const fogCol = new THREE.Color('#e9f7d9');
  const camera = new THREE.PerspectiveCamera(MOBILE ? 28 : 24, 1, .1, 80);
  const target = new THREE.Vector3(0, MOBILE ? 1.42 : 1.2, R);
  let CY = 2.4, CZ = R + (MOBILE ? 13 : 10.5), offY = 0;
  scene.fog = new THREE.Fog(fogCol, 1, 2);
  const frame = () => {
    if (MOBILE) {   // measure the free space on screen and size + centre the bottle in it
      const pr = pin.getBoundingClientRect(), H = pr.height;
      const top = document.querySelector('.lab-hint').getBoundingClientRect().bottom - pr.top + 14;
      const bot = document.querySelector('.lab-panels').getBoundingClientRect().top - pr.top - 16;
      const avail = Math.max(160, bot - top);
      const d = 2.95 * H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * avail);   // bottle + cap fill the gap
      CZ = R + d; CY = 1.42 + d * .1;
      offY = (H / 2 - (top + bot) / 2) / H;
      const lf = document.querySelector('.lab-fruits');   // the ingredient pieces circle the bottle wherever it lands
      if (lf) { lf.style.top = ((top + bot) / 2) + 'px'; lf.style.width = (avail * 1.55) + 'px'; }
    }
    camera.position.set(0, CY, CZ); camera.lookAt(target);
    const FRONT = CZ - R;   // fog starts just behind the featured bottle so the others melt into the page colour
    scene.fog.near = FRONT + .35; scene.fog.far = FRONT + 3.2;
  };
  frame();
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(3, 6, R + 5); scene.add(key);
  const rim = new THREE.PointLight('#ffffff', 14, 12, 1.6); rim.position.set(-1.8, 2.4, R - 1.2); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfe8c4', .45));
  const spot = new THREE.SpotLight('#fffaf0', 24, 9, .42, .7, 1.4); spot.position.set(.4, 5.2, R + 1.4); spot.target.position.set(0, .9, R);
  scene.add(spot, spot.target);
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: .55, depthWrite: false, fog: false }));
  halo.position.set(0, 1.25, R - .9); scene.add(halo);
  halo.visible = !MOBILE;   // iPhones draw this soft gradient with visible grain; phones show one bottle anyway

  const ring = new THREE.Group(); scene.add(ring);
  const shadowTex = softShadow();
  const bottles = D.map((j, k) => {
    const b = makeBottle(j);
    const a = k * STEP;
    const holder = new THREE.Group();
    holder.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    holder.rotation.y = a;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, fog: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = .003;
    holder.add(sh, b); ring.add(holder);
    return { b, holder, a };
  });

  const col = new THREE.Color(D[0].c);
  const pad = new THREE.Mesh(new THREE.TorusGeometry(.8, .014, 8, 128), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .85 }));
  pad.rotation.x = Math.PI / 2; pad.position.set(0, .006, R); scene.add(pad);
  const pad2 = new THREE.Mesh(new THREE.TorusGeometry(1.06, .006, 8, 128), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .4 }));
  pad2.rotation.x = Math.PI / 2; pad2.position.set(0, .006, R); scene.add(pad2);

  // a ring of text orbits the featured bottle: its price
  const bandTex = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
    g.font = '800 92px "Bricolage Grotesque", Onest'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillText(window.LABPRICE + ' · 12oz', 512, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .13, 96, 1, true, -.42 * Math.PI, .84 * Math.PI),
    new THREE.MeshBasicMaterial({ map: bandTex, color: col, transparent: true, side: THREE.FrontSide, depthWrite: false, alphaTest: .05 }));
  band.position.set(0, 2.36, R); band.rotation.x = .08; scene.add(band);
  // juice-coloured light pool under the featured bottle, like light passing through the juice
  const poolTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5), new THREE.MeshBasicMaterial({ map: poolTex, color: col, transparent: true, opacity: .55, depthWrite: false, fog: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(.25, .005, R + .35); scene.add(pool);

  let ang = 0, angV = 0, mx = 0, my = 0, tmx = 0, tmy = 0, last = 0, time = 0;
  pin.addEventListener('pointermove', e => { tmx = (e.clientX / innerWidth - .5); tmy = (e.clientY / innerHeight - .5); });
  const resize = () => { frame(); fit(renderer, camera, pin, 0, offY); };
  resize(); addEventListener('resize', resize);
  const tmp = new THREE.Color();

  whenVisible(pin, t => {
    const dt = Math.min(.05, last ? t - last : .016); last = t; time += dt;
    const S = window.LABSTATE || { f: 0, glow: D[0].c, tint: '#e9f7d9' };
    const goal = -S.f * STEP;
    angV += ((goal - ang) * 90 - angV * 15) * dt;
    ang += angV * dt;
    ring.rotation.y = ang;
    const settle = 1 - Math.min(1, Math.abs(S.f - Math.round(S.f)) * 3.2);
    bottles.forEach(({ b, a, holder }) => {
      const rel = ((a + ang) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      const w = Math.pow(Math.max(0, Math.cos(rel)), 6);
      // phones show only the featured bottle (side bottles suggested swiping); desktop keeps the two neighbours
      const vis = MOBILE ? 1 - Math.min(1, Math.max(0, (Math.abs(rel) - .22) / .4)) : 1 - Math.min(1, Math.max(0, (Math.abs(rel) - .95) / .4));
      holder.visible = vis > .01;
      b.scale.setScalar((.62 + .56 * w) * (.35 + .65 * vis));
      b.position.y = .06 * w + Math.sin(time * 1.4 + a * 3) * .025 * w;
      b.rotation.y = w * Math.sin(time * .55) * .42;
      b.rotation.z = -angV * .05 * w;
    });
    tmp.set(S.glow); col.lerp(tmp, .12);
    [pad, pad2, pool].forEach(m => m.material.color.copy(col));
    band.material.color.copy(col).multiplyScalar(.55);          // darker than the juice so it reads on the pastel page
    halo.material.color.copy(col).lerp(WHITE, .35);
    halo.lookAt(camera.position);
    tmp.set(S.tint || '#e9f7d9'); fogCol.lerp(tmp, .2); scene.fog.color.copy(fogCol);
    band.material.opacity = settle;
    pad.scale.setScalar(.92 + .08 * settle);
    mx += (tmx - mx) * .06; my += (tmy - my) * .06;
    camera.position.x = mx * 1.1; camera.position.y = CY - my * .5;
    camera.lookAt(target);
    renderer.render(scene, camera);
  });
  root.classList.add('has3d');
}

/* ---------- hero: one Mean Green bottle, turning slowly, following the pointer ---------- */
function heroBottle() {
  const stage = document.querySelector('.hero-stage'), canvas = document.querySelector('.hero-canvas');
  const D = window.LAB || [];
  if (!stage || !canvas || !D.length) return;
  if (MOBILE) {   // phones show the menu spread in the hero; the first bottle appears in the juice section
    window.LOLO3D_HERO = true; window.dispatchEvent(new Event('lolo3d-hero')); return;
  }
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = envFor(renderer);
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 50);
  camera.position.set(0, 1.5, 9.8); camera.lookAt(0, 1.3, 0);
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(3, 6, 5); scene.add(key);
  const rim = new THREE.PointLight('#c8f169', 16, 10, 1.6); rim.position.set(-2, 2.2, -1.2); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfe8c4', .5));
  const hs = new THREE.SpotLight('#fffaf0', 22, 10, .45, .7, 1.4); hs.position.set(.6, 5.4, 1.8); hs.target.position.set(0, .9, 0); scene.add(hs, hs.target);
  const b = makeBottle(D[0]); b.scale.setScalar(1.12); scene.add(b);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .002; scene.add(sh);
  const canvasBox = canvas.getBoundingClientRect.bind(canvas);
  const resize = () => { const r = canvasBox(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);
  let mx = 0, my = 0, tmx = 0, tmy = 0, time = 0, last = 0, first = true;
  addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; });
  whenVisible(stage, t => {
    const dt = Math.min(.05, last ? t - last : .016); last = t; time += dt;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    b.rotation.y = Math.sin(time * .45) * .5 + mx * .8;
    b.rotation.x = my * .12;
    b.position.y = Math.sin(time * 1.2) * .06;
    renderer.render(scene, camera);
    if (first) { first = false; window.LOLO3D_HERO = true; window.dispatchEvent(new Event('lolo3d-hero')); }
  });
  root.classList.add('has3d-hero');
}

/* ---------- 2. the smoothie cup ---------- */
/* the LoLo smoothie cup: clear cup, domed lid, striped straw, wordmark print; returns the group and its smoothie material */
function makeCup() {
  const cupProfile = [V(0, 0), V(.43, 0), V(.47, .03), V(.63, 1.95), V(.66, 1.97), V(.66, 2.01)];
  const fillProfile = [V(0, .03), V(.42, .03), V(.455, .08), V(.6, 1.78), V(.5, 1.9), V(.3, 1.96), V(0, 1.98)];
  const cup = new THREE.Group();
  const smoothieMat = new THREE.MeshPhysicalMaterial({ color: '#e8577a', roughness: .55, sheen: 1, sheenRoughness: .6, sheenColor: new THREE.Color('#ffffff') });
  const froth = (() => { // speckled texture so it reads as blended fruit, not plastic
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * .35})`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, Math.random() * 3, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
  })();
  smoothieMat.bumpMap = froth; smoothieMat.bumpScale = 2.4;
  const smoothie = new THREE.Mesh(new THREE.LatheGeometry(fillProfile, 72), smoothieMat); smoothie.renderOrder = 1;
  const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 72), glassMat.clone()); cupMesh.material.opacity = .16; cupMesh.renderOrder = 3;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(.67, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2.3), glassMat.clone());
  lid.material.opacity = .14; lid.scale.y = .62; lid.position.y = 2.0; lid.renderOrder = 4;
  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(.665, .025, 10, 96), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .2, transparent: true, opacity: .5 }));
  lidRim.rotation.x = Math.PI / 2; lidRim.position.y = 2.0;
  const strawTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
    for (let y = 0; y < 256; y += 32) { g.fillStyle = RED; g.fillRect(0, y, 64, 16); g.fillStyle = '#fff'; g.fillRect(0, y + 16, 64, 16); }
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); t.colorSpace = THREE.SRGBColorSpace; t.rotation = .3; return t;
  })();
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.2, 24), new THREE.MeshPhysicalMaterial({ map: strawTex, roughness: .3, clearcoat: .6 }));
  straw.position.set(.14, 2.35, 0); straw.rotation.z = -.14;
  // their cup print: the LoLo wordmark on a band
  const printTex = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    g.font = '800 70px "Bricolage Grotesque"'; g.fillStyle = RED; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('LoLo', 512, 96); g.font = '600 58px Onest'; g.fillStyle = '#3aa64a'; g.fillText('juice', 512, 170);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const print = new THREE.Mesh(new THREE.CylinderGeometry(.607, .552, .7, 64, 1, true, -.45 * Math.PI, .9 * Math.PI),
    new THREE.MeshStandardMaterial({ map: printTex, transparent: true, roughness: .5, depthWrite: false }));
  print.position.y = 1.25; print.renderOrder = 2;
  cup.add(smoothie, print, cupMesh, lid, lidRim, straw);

  return { cup, smoothieMat, smoothie };
}

function smoothieCup() {
  const stage = document.querySelector('.cup-stage'), canvas = document.querySelector('.cup-canvas');
  if (!stage || !canvas) return;
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = envFor(renderer);
  const camera = new THREE.PerspectiveCamera(24, 1, .1, 50);
  camera.position.set(0, 2.2, 8.2); camera.lookAt(0, 1.35, 0);
  scene.add(new THREE.AmbientLight('#ffffff', .35));
  const key = new THREE.DirectionalLight('#ffffff', 1.8); key.position.set(3, 6, 5); scene.add(key);
  const fill = new THREE.PointLight('#ff9fbf', 10, 12, 1.8); fill.position.set(-2.5, 1.5, 2); scene.add(fill);

  const { cup, smoothieMat } = makeCup(); scene.add(cup);

  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(34,26,51,.38)'); gr.addColorStop(1, 'rgba(34,26,51,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -.01; scene.add(shadow);

  const resize = () => fit(renderer, camera, stage);
  resize(); addEventListener('resize', resize);
  const goalCol = new THREE.Color('#e8577a');
  let sy = 1, sv = 0, spin = 0, wob = 0, wobV = 0, last = 0, drag = 0, dragging = false, px = 0;
  stage.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => { if (dragging) { drag += (e.clientX - px) * .01; px = e.clientX; } });
  stage.addEventListener('pointerup', () => { dragging = false; });

  window.CUP = {
    set(color) { goalCol.set(color); wobV += 3.2; },
    size(big) { window.CUP.big = big; wobV += 2; }
  };
  whenVisible(stage, t => {
    const dt = Math.min(.05, last ? t - last : .016); last = t;
    const goal = window.CUP.big ? 1.22 : 1;
    sv += ((goal - sy) * 170 - sv * 14) * dt; sy += sv * dt;           // springy size change
    cup.scale.set(1 + (sy - 1) * .35, sy, 1 + (sy - 1) * .35);
    wobV += (-wob * 120 - wobV * 9) * dt; wob += wobV * dt;           // little jiggle when the flavour changes
    cup.rotation.z = wob * .03;
    spin += dt * .35; cup.rotation.y = spin + drag;
    smoothieMat.color.lerp(goalCol, .1);
    fill.color.copy(smoothieMat.color).lerp(new THREE.Color('#ffffff'), .3);
    renderer.render(scene, camera);
  });
  root.classList.add('has3d-cup');
}

/* ---------- 3. custom juices: three blank-label bottles that fill when they come into view ---------- */
function customTrio() {
  const stage = document.querySelector('.custom-stage'), canvas = document.querySelector('.custom-canvas');
  if (!stage || !canvas) return;
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = envFor(renderer);
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 50);
  camera.position.set(0, 2.1, 9.2); camera.lookAt(0, 1.2, 0);
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(3, 5, 5); scene.add(key);
  const rim = new THREE.PointLight('#ff3f6c', 14, 12, 1.6); rim.position.set(-2.5, 2, -1.5); scene.add(rim);
  const blends = [
    { n: 'Your blend', c: '#a3123a', i: ['beet', 'apple', 'ginger root'], x: -1.35, s: .86, z: -.4 },
    { n: 'Your blend', c: '#4f9a2c', i: ['kale', 'cucumber', 'lemon'], x: 0, s: 1.05, z: .2 },
    { n: 'Your blend', c: '#f9921e', i: ['carrot', 'orange', 'turmeric'], x: 1.35, s: .86, z: -.4 },
  ];
  const items = blends.map((j, k) => {
    const b = makeBottle(j); b.position.set(j.x, 0, j.z); b.scale.setScalar(j.s); b.rotation.y = (k - 1) * -.35;
    b.userData.liquid.scale.y = .001; scene.add(b); return b;
  });
  const resize = () => fit(renderer, camera, stage);
  resize(); addEventListener('resize', resize);
  let fillT = -1, last = 0, time = 0, mx = 0, tmx = 0;
  new IntersectionObserver(es => { if (es[0].isIntersecting && fillT < 0) fillT = 0; }, { threshold: .35 }).observe(stage);
  stage.closest('section').addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; });
  whenVisible(stage, t => {
    const dt = Math.min(.05, last ? t - last : .016); last = t; time += dt;
    if (fillT >= 0) fillT += dt;
    items.forEach((b, k) => {
      const p = Math.min(1, Math.max(0, (fillT - k * .25) / 1.6));
      b.userData.liquid.scale.y = Math.max(.001, 1 - Math.pow(1 - p, 3)) * [.8, .92, .7][k];
      b.position.y = Math.sin(time * 1.1 + k * 2) * .06;
      b.rotation.y = (k - 1) * -.35 + Math.sin(time * .5 + k) * .2;
    });
    mx += (tmx - mx) * .05; camera.position.x = mx * 1.4; camera.lookAt(0, 1.2, 0);
    renderer.render(scene, camera);
  });
  root.classList.add('has3d-trio');
}

export { THREE, makeRenderer, envFor, makeBottle, makeCup, softShadow, makeGlass, makeLiquid };

if (ENABLED && !window.LOLO_PROMO) {
  // label text is drawn into textures, so the web fonts must be ready first
  await Promise.all(['700 50px "Bricolage Grotesque"', '600 60px Onest', '500 30px Onest'].map(f => document.fonts.load(f).catch(() => {})));
  for (const build of [heroBottle, juiceRing, smoothieCup, customTrio]) {
    try { build(); } catch (e) { console.warn('3D scene skipped:', e); }   // the photo / SVG fallback stays in place
  }
}
