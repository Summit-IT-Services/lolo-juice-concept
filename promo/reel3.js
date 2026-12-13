/* LoLo reels made entirely in code: cut-outs, the 3D cup, kinetic words. Every frame is set by window.seek(t).
   ?v=smoothie | toast */
import { THREE, makeRenderer, envFor, makeCup, softShadow } from '../js/bottles3d.js';

const G = window.gsap;
const V = new URLSearchParams(location.search).get('v') || 'smoothie';
const $ = id => document.getElementById(id);
const ART = '../art/';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eOut = x => 1 - Math.pow(1 - x, 3), eInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eBack = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

await Promise.all(['800 100px "Bricolage Grotesque"', '600 40px Onest'].map(f => document.fonts.load(f)));
const page = new DOMParser().parseFromString(await (await fetch('../index.html')).text(), 'text/html');
const LOGO = page.querySelector('.nav-logo').innerHTML;
$('logo').innerHTML = LOGO;

const tl = G.timeline({ paused: true });
const world = $('world');
const items = [];
function item(name, w, z = 1, shadow = 0) {
  if (shadow) { const s = document.createElement('div'); s.className = 'sh'; s.style.width = shadow + 'px'; s.style.height = shadow * .42 + 'px'; s.style.zIndex = z - .5 | 0; world.appendChild(s); G.set(s, { xPercent: -50, yPercent: -50, opacity: 0 }); }
  const d = document.createElement('div'); d.className = 'it'; d.style.width = w + 'px'; d.style.zIndex = z;
  d.innerHTML = `<img src="${ART}${name}.webp" alt="">`; world.appendChild(d);
  G.set(d, { xPercent: -50, yPercent: -50, opacity: 0 });
  items.push(d); return d;
}

/* kinetic words: punch in word by word, colour swipe underneath, slide out */
const cap = $('cap');
function words(list, a, d, c, { seq = false } = {}) {
  const g = document.createElement('div'); g.className = 'grp'; g.style.setProperty('--c', c);
  g.innerHTML = list.map(w => `<span class="w${w.length > 9 ? ' small' : ''}">${w}</span>`).join('') + '<span class="swipe"></span>';
  cap.appendChild(g);
  const ws = g.querySelectorAll('.w');
  if (seq) {
    const step = (d - .5) / list.length;
    ws.forEach((el, k) => {
      tl.fromTo(el, { opacity: 0, scale: 1.7, filter: 'blur(12px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .4, ease: 'back.out(2.2)', immediateRender: false }, a + .1 + k * step);
      if (k < list.length - 1) tl.to(el, { opacity: .3, duration: .25 }, a + .1 + (k + 1) * step);
    });
  } else {
    tl.fromTo(ws, { opacity: 0, yPercent: 70, rotate: -7 }, { opacity: 1, yPercent: 0, rotate: 0, duration: .5, stagger: .13, ease: 'back.out(2)', immediateRender: false }, a + .1);
  }
  tl.fromTo(g.querySelector('.swipe'), { width: 0 }, { width: 230, duration: .55, ease: 'power3.out', immediateRender: false }, a + .35)
    .to(g.children, { opacity: 0, y: -40, duration: .25, ease: 'power2.in' }, a + d - .28);
}
const pv = { v: 0 };
function price(size, to, a, d) {
  tl.call(() => { $('psize').textContent = size; }, null, a)
    .fromTo('#price', { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2.2)', immediateRender: false }, a)
    .fromTo(pv, { v: 0 }, { v: to, duration: .9, ease: 'power2.out', immediateRender: false,
      onUpdate: () => { $('pnum').textContent = '$' + (to % 1 ? pv.v.toFixed(2) : Math.round(pv.v)); } }, a);
  if (d) tl.to('#price', { opacity: 0, duration: .2 }, a + d - .22);
}
function endCard(a, h, sub, cuts) {
  const E = $('end');
  E.innerHTML = `<i class="blob b1"></i><i class="blob b2"></i><div class="plogo" style="top:150px">${LOGO}</div><h2>${h}</h2><p class="sub">${sub}</p>
    <p class="addr">505 S Main St, Breckenridge</p><p class="hours">Open 8am – 4pm daily</p>` +
    cuts.map(([n, x, y, w, r]) => `<img class="cut" src="${ART}${n}.webp" style="left:${x}px;top:${y}px;width:${w}px;transform:translate(-50%,-50%) rotate(${r}deg)">`).join('');
  tl.to('#end', { clipPath: 'circle(150% at 50% 55%)', duration: .7, ease: 'power3.inOut' }, a)
    .from('#end .plogo', { scale: 0, duration: .5, ease: 'back.out(2)' }, a + .3)
    .from('#end h2', { y: 70, opacity: 0, duration: .55, ease: 'power3.out' }, a + .35)
    .from('#end .sub', { y: 30, opacity: 0, duration: .45 }, a + .5)
    .from('#end .addr, #end .hours', { y: 30, opacity: 0, duration: .45, stagger: .1 }, a + .62)
    .from('#end .cut', { y: 320, opacity: 0, duration: .8, stagger: .08, ease: 'back.out(1.5)' }, a + .4);
}

/* particles on the fx canvas: deterministic bursts (droplets, crumbs, salt) */
const fx = $('fx').getContext('2d');
const bursts = [];
function burst(t0, x, y, n, opt) {
  const r = rng(Math.round(t0 * 1000 + x));
  const ps = Array.from({ length: n }, () => {
    const a = opt.dir ?? (-Math.PI / 2), spread = opt.spread ?? Math.PI;
    const ang = a + (r() - .5) * spread, sp = (opt.speed ?? 600) * (.4 + r() * .8);
    return { vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, s: (opt.size ?? 8) * (.5 + r()), c: opt.colors[Math.floor(r() * opt.colors.length)], life: (opt.life ?? 1) * (.6 + r() * .6), rot: r() * 6 };
  });
  bursts.push({ t0, x, y, ps, g: opt.gravity ?? 1800, shape: opt.shape ?? 'drop' });
}
function drawFx(t) {
  fx.clearRect(0, 0, 1080, 1920);
  for (const b of bursts) {
    const a = t - b.t0; if (a < 0) continue;
    for (const p of b.ps) {
      if (a > p.life) continue;
      const x = b.x + p.vx * a, y = b.y + p.vy * a + .5 * b.g * a * a, al = 1 - a / p.life;
      fx.globalAlpha = Math.min(1, al * 1.4); fx.fillStyle = p.c;
      if (b.shape === 'drop') {
        fx.beginPath(); fx.arc(x, y, p.s, 0, 7); fx.fill();
        fx.fillStyle = 'rgba(255,255,255,.85)'; fx.beginPath(); fx.arc(x - p.s * .3, y - p.s * .3, p.s * .3, 0, 7); fx.fill();
      } else { fx.save(); fx.translate(x, y); fx.rotate(p.rot + a * 4); fx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .8); fx.restore(); }
    }
  }
  fx.globalAlpha = 1;
}
let drawExtra = () => {};
let DUR = 16;

/* ============ SMOOTHIE: fruit up out of fresh water -> into the cup -> fills -> lid + straw -> price ============ */
if (V === 'smoothie') {
  const stage = $('stage'); stage.style.setProperty('--tint', '#fde7ee');
  $('price').style.top = '540px';
  const renderer = makeRenderer($('gl')); renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
  const scene = new THREE.Scene(); scene.environment = envFor(renderer);
  const camera = new THREE.PerspectiveCamera(26, 1080 / 1920, .1, 60); camera.position.set(0, 2.3, 9.6); camera.lookAt(0, 1.45, 0);
  scene.add(new THREE.HemisphereLight('#ffffff', '#f4d6df', .6));
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(3, 6, 6); scene.add(key);
  const { cup, smoothieMat, smoothie } = makeCup();
  const [, , , lid, lidRim, straw] = cup.children;
  const grp = new THREE.Group(); grp.add(cup);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; grp.add(sh); scene.add(grp);
  smoothieMat.color.set('#ec5f86');
  const X = .5, SC = .78;
  const toPx = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; };
  const [MX, MY] = toPx(X, 1.9 * SC, 0);
  const T = { water: [0, 2.8], into: [2.8, 5.2], fill: [5.2, 7.6], lid: [7.6, 9.6], price: [9.6, 13.2], end: 13.2 };
  DUR = 16.4;

  // fruit rising out of the water, then flying into the cup
  const WATER_Y = 1320;
  const FR = [['f-strawberry', 260, 200, -14, .1], ['f-banana', 560, 260, 10, .3], ['f-blueberry', 830, 150, 0, .5], ['f-raspberry', 380, 150, 18, .7],
    ['f-strawberry', 760, 190, 24, .9], ['f-mint', 170, 170, -20, 1.1], ['f-blueberry', 470, 130, 0, 1.25]];
  const fruit = FR.map(([n, x, w, r, d], k) => {
    const el = item(n, w, 2);
    const up = .9 + d, restY = 1060 + (k % 3) * 90 - (k % 2) * 40;
    tl.fromTo(el, { x, y: WATER_Y + 260, rotation: r - 30, opacity: 1 }, { y: restY, rotation: r, duration: .8, ease: 'back.out(1.6)', immediateRender: false }, up);
    burst(up + .3, x, WATER_Y, 14, { colors: ['#bfe9f2', '#e9fbff', '#9fdcea'], size: 9, speed: 650, spread: 1.6, life: .9 });
    // bob, then arc into the cup opening and vanish inside
    tl.to(el, { y: `+=${18 + k * 3}`, duration: .6, yoyo: true, repeat: 1, ease: 'sine.inOut' }, up + .8);
    tl.to(el, { x: MX, y: MY, scale: .28, rotation: r + 200, duration: .7, ease: 'power2.in' }, T.into[0] + .25 + k * .12)
      .to(el, { opacity: 0, duration: .12 }, T.into[0] + .87 + k * .12);
    return el;
  });
  words(['Real', 'fruit.'], .3, 2.5, '#e2264d');
  words(['Into', 'the cup.'], T.into[0], T.into[1] - T.into[0], '#2fb463');
  words(['Blended', 'to order.'], T.fill[0], T.fill[1] - T.fill[0], '#ec5f86');
  words(['Served', 'fresh.'], T.lid[0], T.lid[1] - T.lid[0], '#ff8a3d');
  words(['LoLo'], T.price[0], T.price[1] - T.price[0], '#ec5f86');
  price('16oz real fruit smoothie', 10.5, T.price[0] + .3, 1.7);
  price('24oz real fruit smoothie', 12.5, T.price[0] + 2.0, 1.6);
  endCard(T.end, 'Ten real fruit smoothies', '16oz $10.50, 24oz $12.50',
    [['f-strawberry', 160, 1460, 220, -12], ['f-banana', 780, 1500, 300, 14], ['f-blueberry', 480, 1650, 150, 0], ['f-mint', 880, 1300, 150, 20], ['f-raspberry', 300, 1770, 150, 8]]);

  // water: a rippling surface the fruit rises through; slides away when the cup arrives
  const wc = $('water').getContext('2d');
  drawExtra = t => {
    wc.clearRect(0, 0, 1080, 1920);
    const out = eInOut(prog(t, T.into[0], T.into[0] + .8)), y0 = WATER_Y + out * 700;
    if (out >= 1) return;
    wc.beginPath(); wc.moveTo(0, 1920);
    for (let x = 0; x <= 1080; x += 12) wc.lineTo(x, y0 + Math.sin(x * .012 + t * 3.2) * 14 + Math.sin(x * .031 - t * 2.1) * 7);
    wc.lineTo(1080, 1920); wc.closePath();
    const g = wc.createLinearGradient(0, y0, 0, 1920); g.addColorStop(0, 'rgba(160, 222, 236, .55)'); g.addColorStop(1, 'rgba(110, 196, 214, .75)');
    wc.fillStyle = g; wc.fill();
    wc.strokeStyle = 'rgba(255,255,255,.9)'; wc.lineWidth = 5; wc.stroke();
    for (let k = 0; k < 10; k++) {   // bubbles rising in the water
      const bx = (k * 113 + 60) % 1080, by = 1920 - ((t * 140 + k * 97) % (1920 - y0 + 40));
      if (by > y0 + 10) { wc.strokeStyle = 'rgba(255,255,255,.7)'; wc.lineWidth = 3; wc.beginPath(); wc.arc(bx, by, 6 + k % 4 * 3, 0, 7); wc.stroke(); }
    }
  };
  const pink = new THREE.Color('#ec5f86');
  const update3D = t => {
    const inP = eBack(prog(t, T.into[0] - .1, T.into[0] + .7));
    grp.visible = t > T.into[0] - .1;
    const endP = eOut(prog(t, T.end, T.end + .6));
    grp.position.set(X, -3 * (1 - inP), 0);
    smoothie.scale.y = Math.max(.001, eOut(prog(t, T.fill[0] + .1, T.fill[1] - .5)));
    smoothieMat.color.copy(pink);
    cup.rotation.y = t * .6;
    const lidP = eBack(prog(t, T.lid[0] + .1, T.lid[0] + .7)), strawP = eOut(prog(t, T.lid[0] + .6, T.lid[0] + 1.2));
    lid.position.y = 2.0 + 2.6 * (1 - lidP); lidRim.position.y = lid.position.y; lid.visible = lidRim.visible = t > T.lid[0];
    straw.position.y = 2.35 + 3 * (1 - strawP); straw.visible = t > T.lid[0] + .5;
    const big = eBack(prog(t, T.price[0] + 1.9, T.price[0] + 2.5)), s = 1 + .22 * big;
    cup.scale.set(1 + (s - 1) * .35, s, 1 + (s - 1) * .35);
    grp.scale.setScalar(SC * (1 - .3 * endP));
    renderer.render(scene, camera);
  };
  window.__u3d = update3D;
  // drops shaken off when the lid lands
  burst(T.lid[0] + .55, MX, MY - 40, 10, { colors: ['#ffffff', '#ffd6e2'], size: 7, speed: 420, spread: 2.2, life: .6 });
}

/* ============ TOAST: layer build on sourdough -> chili oil + salt -> Kensho price -> quick Summit -> end ============ */
if (V === 'toast') {
  $('stage').style.setProperty('--tint', '#f3eedf');
  $('price').style.top = '540px';
  const CX = 540, CY = 1180;
  const T = { bread: [0, 2.4], avo: [2.4, 4.6], tom: [4.6, 6.8], oil: [6.8, 8.6], price: [8.6, 11], summit: [11, 14], end: 14 };
  DUR = 17.2;
  const breadSh = item('L-sourdough', 500, 1, 560);
  const shadowEl = world.querySelector('.sh');
  const bread = breadSh;
  tl.fromTo(bread, { x: CX, y: CY - 1300, rotation: -18, scale: 1.25, opacity: 1 }, { y: CY, rotation: 0, scale: 1, duration: .7, ease: 'power3.in', immediateRender: false }, .25)
    .fromTo(bread, { scaleY: 1 }, { scaleY: .94, scaleX: 1.04, duration: .09, yoyo: true, repeat: 1, ease: 'power1.out', immediateRender: false }, .95)
    .fromTo(shadowEl, { x: CX + 20, y: CY + 430, opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .7, ease: 'power3.in', immediateRender: false }, .25);
  burst(.95, CX - 200, CY + 300, 16, { colors: ['#c58a4a', '#e7c08a', '#8a5a2b'], size: 9, speed: 520, spread: 2.2, life: .8, shape: 'crumb' });
  burst(.95, CX + 200, CY + 280, 16, { colors: ['#c58a4a', '#e7c08a', '#8a5a2b'], size: 9, speed: 520, spread: 2.2, life: .8, shape: 'crumb' });

  const avo = item('L-avocado', 430, 2);
  tl.fromTo(avo, { x: CX, y: CY - 1300, rotation: 14, scale: 1.2, opacity: 1 }, { y: CY + 10, rotation: 0, scale: 1, duration: .6, ease: 'power3.in', immediateRender: false }, T.avo[0] + .2)
    .fromTo(avo, { scaleY: 1 }, { scaleY: .9, scaleX: 1.07, duration: .1, yoyo: true, repeat: 1, ease: 'power1.out', immediateRender: false }, T.avo[0] + .8);
  burst(T.avo[0] + .8, CX, CY - 200, 18, { colors: ['#8bbf3a', '#b5d86a', '#6a9a2a'], size: 8, speed: 480, spread: 3, life: .7, shape: 'crumb' });

  const TOM = [[-95, -230, -10], [95, -90, 14], [-80, 80, 6], [100, 240, -16]];
  TOM.forEach(([dx, dy, r], k) => {
    const el = item('L-tomato', 220, 3 + k);
    const a = T.tom[0] + .15 + k * .42;
    tl.fromTo(el, { x: CX + dx + 40, y: CY + dy - 1200, rotation: r - 40, scale: 1.35, opacity: 1 }, { x: CX + dx, y: CY + dy, rotation: r, scale: 1, duration: .5, ease: 'power3.in', immediateRender: false }, a)
      .fromTo(el, { scale: 1 }, { scale: 1.06, duration: .08, yoyo: true, repeat: 1, immediateRender: false }, a + .5);
    burst(a + .5, CX + dx, CY + dy, 8, { colors: ['#e2264d', '#ff6b6b'], size: 6, speed: 300, spread: 3, life: .5 });
  });
  // chili oil: a glossy drizzle that draws itself across the toast, then salt and pepper fall
  const svg = $('drizzle');
  svg.innerHTML = `<defs><linearGradient id="oil" x1="0" x2="1"><stop offset="0" stop-color="#c0261b"/><stop offset=".5" stop-color="#e8532a"/><stop offset="1" stop-color="#b3221a"/></linearGradient></defs>
    <clipPath id="breadclip"><ellipse cx="${CX}" cy="${CY}" rx="205" ry="380"/></clipPath>
    <g clip-path="url(#breadclip)">
    <path id="oilp" d="M ${CX - 150} ${CY - 330} Q ${CX - 20} ${CY - 345} ${CX + 120} ${CY - 250} T ${CX - 110} ${CY - 120} T ${CX + 130} ${CY + 10} T ${CX - 120} ${CY + 140} T ${CX + 110} ${CY + 270} T ${CX - 60} ${CY + 350}"
      fill="none" stroke="url(#oil)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".88"/>
    <path id="oilhi" d="M ${CX - 150} ${CY - 330} Q ${CX - 20} ${CY - 345} ${CX + 120} ${CY - 250} T ${CX - 110} ${CY - 120} T ${CX + 130} ${CY + 10} T ${CX - 120} ${CY + 140} T ${CX + 110} ${CY + 270} T ${CX - 60} ${CY + 350}"
      fill="none" stroke="rgba(255,235,220,.7)" stroke-width="2" stroke-linecap="round" transform="translate(-1.5 -2)"/>
    ${Array.from({ length: 26 }, (_, k) => { const r = rng(k + 7); return `<circle class="flake" cx="${CX + (r() - .5) * 340}" cy="${CY + (r() - .5) * 640}" r="${2 + r() * 3}" fill="#8e1a12" opacity="0"/>`; }).join('')}
    </g>`;
  svg.style.zIndex = 9;
  const L = svg.querySelector('#oilp').getTotalLength();
  svg.querySelectorAll('path').forEach(p => { p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
  tl.fromTo(svg.querySelectorAll('path'), { strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.1, ease: 'power1.inOut', immediateRender: false }, T.oil[0] + .1)
    .fromTo(svg.querySelectorAll('.flake'), { opacity: 0 }, { opacity: .9, duration: .2, stagger: .03, immediateRender: false }, T.oil[0] + .5);
  for (let k = 0; k < 4; k++) burst(T.oil[0] + 1.0 + k * .12, CX - 150 + k * 100, CY - 420, 18, { colors: ['#ffffff', '#f2f2f2', '#222222'], size: 7, speed: 60, dir: Math.PI / 2, spread: 1, life: 1.2, gravity: 900, shape: 'crumb' });

  words(['Sourdough.'], .3, 2.1, '#c98a3c');
  words(['Smashed', 'avocado.'], T.avo[0], 2.2, '#2fb463');
  words(['Tomato.'], T.tom[0], 2.2, '#e2264d');
  words(['Chili oil.', 'Salt.'], T.oil[0], 1.8, '#e8532a', { seq: true });
  words(['Kensho'], T.price[0], 2.4, '#e2264d');
  price('avocado toast', 12, T.price[0] + .3, 2.1);
  // zoom on the finished Kensho, then slide it away and build a Summit fast
  tl.fromTo(world, { scale: 1 }, { scale: 1.12, duration: 2.2, ease: 'sine.inOut', immediateRender: false }, T.price[0])
    .to(world, { x: -1200, duration: .5, ease: 'power3.in' }, T.summit[0]);
  const world2 = world.cloneNode(false); world2.id = 'world2'; world2.innerHTML = ''; $('stage').insertBefore(world2, $('water'));
  const add2 = (n, w, z, hidden = true) => { const d = document.createElement('div'); d.className = 'it'; d.style.width = w + 'px'; d.style.zIndex = z; d.innerHTML = `<img src="${ART}${n}.webp" alt="">`; world2.appendChild(d); G.set(d, { xPercent: -50, yPercent: -50, opacity: hidden ? 0 : 1 }); return d; };
  G.set(world2, { x: 1300 });
  const b2 = add2('L-sourdough', 500, 1, false), a2 = add2('L-avocado', 430, 2, false);
  G.set([b2], { x: CX, y: CY }); G.set([a2], { x: CX, y: CY + 10 });
  tl.fromTo(world2, { x: 1300 }, { x: 0, duration: .5, ease: 'power3.out', immediateRender: false }, T.summit[0] + .35);
  const CUC = [[-90, -260, 0], [90, -170, 0], [-95, -40, 0], [95, 60, 0], [-85, 190, 0], [90, 280, 0]];
  CUC.forEach(([dx, dy], k) => {
    const el = add2('L-cucumber', 170, 3 + k); const a = T.summit[0] + .85 + k * .17;
    tl.fromTo(el, { x: CX + dx, y: CY + dy - 900, scale: 1.3, opacity: 0 }, { y: CY + dy, scale: 1, opacity: 1, duration: .35, ease: 'power3.in', immediateRender: false }, a);
  });
  [[-60, -120, -30], [70, 130, 20]].forEach(([dx, dy, r], k) => {
    const el = add2('L-dill', 160, 10 + k); const a = T.summit[0] + 1.95 + k * .2;
    tl.fromTo(el, { x: CX + dx, y: CY + dy - 800, rotation: r - 60, opacity: 0 }, { y: CY + dy, rotation: r, opacity: 1, duration: .45, ease: 'power2.in', immediateRender: false }, a);
  });
  words(['Summit'], T.summit[0] + .6, 2.4, '#2fb463');
  price('avocado toast', 11, T.summit[0] + 1.2, 1.8);
  endCard(T.end, 'Six avocado toasts', 'On sourdough, from $10', [['toast-kensho', 280, 1560, 380, -10], ['toast-summit', 800, 1560, 380, 12], ['f-lemon', 540, 1770, 150, 0]]);
}

tl.from('#logo', { scale: 0, rotate: -40, duration: .6, ease: 'back.out(2)' }, .05);
tl.to({}, { duration: .01 }, DUR);
await Promise.all([...document.images].map(im => im.decode().catch(() => {})));
window.DUR = DUR;
window.seek = t => { tl.seek(t, false); drawExtra(t); drawFx(t); window.__u3d?.(t); return true; };
window.seek(0);
window.READY = true;
