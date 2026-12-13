/* LoLo promo reels. Every frame is set by window.seek(t) so the renderer can capture it frame by frame.
   ?v=juice | smoothie | bowls */
import { THREE, makeRenderer, envFor, makeBottle, makeCup, softShadow } from '../js/bottles3d.js';

const G = window.gsap;
const V = new URLSearchParams(location.search).get('v') || 'juice';
document.body.dataset.v = V;
await Promise.all(['800 60px "Bricolage Grotesque"', '600 40px Onest', '500 30px Onest'].map(f => document.fonts.load(f).catch(() => {})));

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eOut = x => 1 - Math.pow(1 - x, 3), eIn = x => x * x * x;
const eBack = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const eBounce = x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };
const tint = c => G.utils.interpolate(c, '#ffffff', .82);

/* ---------- 3D ---------- */
const renderer = makeRenderer($('#gl'));
renderer.setPixelRatio(1); renderer.setSize(1080, 1920, false);
const scene = new THREE.Scene();
scene.environment = envFor(renderer);
const camera = new THREE.PerspectiveCamera(26, 1080 / 1920, .1, 60);
camera.position.set(0, 1.95, 9.5); camera.lookAt(0, 1.69, 0);
scene.add(new THREE.HemisphereLight('#ffffff', '#cfe8c4', .45));
const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(3, 6, 6); scene.add(key);
const spot = new THREE.SpotLight('#fffaf0', 60, 12, .5, .6, 1.4); spot.position.set(1.2, 6, 2.4); spot.target.position.set(.55, 1, 0); scene.add(spot, spot.target);
const shadow = (w = 2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .003; return m; };
const X = .55;   // product sits right of centre; text sits left

const tl = G.timeline({ paused: true });
let update3D = () => {};
let DUR = 15;

/* the opening every reel shares: logo pops, a short line, then it clears for the product */
const KICK = { juice: ['Pressed this morning', 'on Main Street, Breckenridge'], smoothie: ['Real fruit, blended to order', 'on Main Street, Breckenridge'],
  bowls: ['Acai bowls, built by hand', 'on Main Street, Breckenridge'],
  toast: ['Avocado toast on sourdough', 'on Main Street, Breckenridge'], greens: ['Greens and quinoa bowls', 'on Main Street, Breckenridge'],
  shots: ['One quick hit', 'ginger, turmeric, vinegar, wheatgrass'] }[V];
$$('.kicker span').forEach((s, i) => { s.textContent = KICK[i]; });
tl.from('.p-logo', { scale: 0, rotate: -30, duration: .7, ease: 'back.out(2)' }, .1)
  .from('.kicker span', { y: 60, opacity: 0, duration: .6, stagger: .15, ease: 'power3.out' }, .3)
  .to('.kicker span', { y: -60, opacity: 0, duration: .35, stagger: .05, ease: 'power2.in' }, 1.9);

/* slide in / out of one product's text and fruit; fruit bursts from the product */
function slideIn(sel, at, cx = 780, cy = 1175) {
  tl.set(sel, { opacity: 1 }, at)
    .from(`${sel} .name`, { y: 80, opacity: 0, duration: .55, ease: 'power3.out' }, at)
    .from(`${sel} .ing`, { y: 30, opacity: 0, duration: .5, ease: 'power3.out' }, at + .12)
    .from(`${sel} .price`, { scale: .6, opacity: 0, transformOrigin: '0% 50%', duration: .5, ease: 'back.out(2.2)' }, at + .2)
    .from(`${sel} .fr`, { left: cx, top: cy, scale: .1, opacity: 0, rotate: 0, duration: .9, stagger: .05, ease: 'back.out(1.5)' }, at + .05);
}
function slideOut(sel, at) {
  tl.to(`${sel} .name, ${sel} .ing, ${sel} .price`, { y: -50, opacity: 0, duration: .35, ease: 'power2.in' }, at)
    .to(`${sel} .fr`, { scale: 1.6, opacity: 0, duration: .45, ease: 'power2.in' }, at)
    .set(sel, { opacity: 0 }, at + .5);
}
function endCard(at) {
  tl.set('.end', { opacity: 1 }, at)
    .from('.end-h', { y: 70, opacity: 0, duration: .6, ease: 'power3.out' }, at)
    .from('.end-p', { y: 30, opacity: 0, duration: .5, ease: 'power3.out' }, at + .15)
    .to('.foot', { opacity: 1, duration: .5 }, at + .35)
    .from('.foot', { y: 40, duration: .6, ease: 'power3.out' }, at + .35);
}

if (V === 'juice') {
  const D = window.LAB;
  const bottles = D.map(j => { const g = new THREE.Group(); g.add(makeBottle(j), shadow()); g.visible = false; scene.add(g); return g; });
  const IN = [2.0, 5.3, 8.7], OUT = [5.0, 8.4, 11.3], END = 11.7;
  D.forEach((j, k) => { slideIn(`.v-juice .s${k}`, IN[k] + .45); slideOut(`.v-juice .s${k}`, OUT[k]); });
  tl.to('.stage', { '--tint': tint(D[0].c), duration: .6 }, 1.9);
  D.forEach((j, k) => k && tl.to('.stage', { '--tint': tint(j.c), duration: .6 }, IN[k] - .2));
  tl.to('.stage', { '--tint': '#e9f7d9', duration: .6 }, END - .3);
  endCard(END + .2);
  update3D = t => bottles.forEach((g, k) => {
    const b = g.children[0];
    if (t >= END) {                                         // the three line up for the end card
      const p = eBack(prog(t, END + k * .12, END + .7 + k * .12));
      g.visible = p > 0; g.scale.setScalar(.55 * p);
      g.position.set((k - 1) * .82 + .02, -.3, 0); b.rotation.y = Math.sin(t * 1.1 + k) * .35; return;
    }
    const pin = prog(t, IN[k], IN[k] + (k ? .7 : .85)), pout = prog(t, OUT[k], OUT[k] + .6);
    g.visible = t >= IN[k] && pout < 1;
    if (!g.visible) return;
    g.position.set(X, k ? 0 : 4.5 * (1 - eBounce(pin)), 0);
    g.scale.setScalar(k ? eBack(pin) * (1 - eIn(pout)) : 1 - eIn(pout));
    b.rotation.y = (k ? -Math.PI * 2 * (1 - eOut(pin)) : 0) + Math.PI * 2 * eIn(pout) + Math.sin((t - IN[k]) * 1.1) * .35;
    b.position.y = Math.sin(t * 2) * .03;
  });
}

if (V === 'smoothie') {
  const S = window.SM;
  const { cup, smoothieMat, smoothie } = makeCup();
  const grp = new THREE.Group(); grp.add(cup, shadow(2.4)); scene.add(grp);
  const IN = [2.2, 5.0, 7.7, 10.1], OUT = [4.7, 7.4, 9.8, 12.2], END = 12.5, BIG = 6.2;
  S.forEach((s, k) => { slideIn(`.v-smoothie .s${k}`, IN[k] + .1); slideOut(`.v-smoothie .s${k}`, OUT[k]); });
  S.forEach((s, k) => tl.to('.stage', { '--tint': tint(s[1]), duration: .6 }, IN[k] - .3));
  tl.to('.p16', { opacity: 1, duration: .4 }, 2.6).from('.p16', { scale: .6, transformOrigin: '0% 50%', duration: .5, ease: 'back.out(2.2)' }, 2.6)
    .to('.p16', { opacity: 0, y: -40, duration: .3 }, BIG)
    .to('.p24', { opacity: 1, duration: .3 }, BIG + .2).from('.p24', { scale: .5, transformOrigin: '0% 50%', duration: .6, ease: 'back.out(2.4)' }, BIG + .2)
    .to('.p24', { opacity: 0, duration: .3 }, OUT[3]);
  tl.to('.stage', { '--tint': '#f7eef3', duration: .6 }, END - .3);
  endCard(END + .2);
  const cols = S.map(s => new THREE.Color(s[1]));
  update3D = t => {
    const drop = prog(t, 1.6, 2.4);
    grp.visible = t >= 1.6;
    // flavour: hold each colour, blend into the next as its slide starts
    let c = cols[0].clone();
    for (let k = 1; k < cols.length; k++) c.lerp(cols[k], eOut(prog(t, IN[k] - .35, IN[k] + .25)));
    smoothieMat.color.copy(c);
    smoothie.scale.y = Math.max(.001, eOut(prog(t, 2.2, 3.2)));            // the pour
    const big = eBack(prog(t, BIG, BIG + .6));
    const s = 1 + .22 * big;
    const endP = eOut(prog(t, END, END + .8));
    cup.scale.set(1 + (s - 1) * .35, s, 1 + (s - 1) * .35);
    grp.scale.setScalar(.72 - .2 * endP);
    grp.position.set(X * (1 - endP), 4.5 * (1 - eBounce(drop)) - .62 - .4 * endP, 0);
    cup.rotation.y = t * .5;
    cup.rotation.z = Math.sin(t * 9) * .02 * (prog(t, IN[1] - .3, IN[1] + .4) % 1 + prog(t, BIG, BIG + .5) % 1);
  };
}

if (['bowls', 'toast', 'greens', 'shots'].includes(V)) {
  const N = $$(`.v-${V} .bslide`).length, IN = k => 1.5 + 2.15 * k, END = IN(N) + .1;
  DUR = END + 3.7;
  const TINT = { bowls: '#f1e6f6', toast: '#f3eedf', greens: '#e6f4dc', shots: '#fff1cf' }[V];
  const title = `.v-${V} .bw-title`;
  tl.to(title, { opacity: 1, duration: .01 }, 1.5).from(title, { y: 60, duration: .5, ease: 'power3.out' }, 1.5)
    .to('.stage', { '--tint': TINT, duration: .6 }, 1.4)
    .to(title, { opacity: 0, y: -40, duration: .3 }, END - .4);
  for (let k = 0; k < N; k++) {
    const s = `.v-${V} .b${k}`, a = IN(k), o = a + 1.95, spin = V === 'bowls' || V === 'greens';
    tl.set(s, { opacity: 1 }, a)
      .fromTo(`${s} .bowl`, { x: 900, rotate: spin ? -140 : 20 }, { x: 0, rotate: 0, duration: .75, ease: 'power3.out' }, a)
      .to(`${s} .bowl`, { rotate: spin ? 40 : -4, y: spin ? 0 : -18, duration: 1.2, ease: 'none' }, a + .75)
      .from(`${s} .name`, { y: 60, opacity: 0, duration: .45, ease: 'power3.out' }, a + .2)
      .from(`${s} .price`, { scale: .6, opacity: 0, transformOrigin: '0% 50%', duration: .45, ease: 'back.out(2.2)' }, a + .3)
      .from(`${s} .ing`, { y: 20, opacity: 0, duration: .4 }, a + .35)
      .to(`${s} .bowl`, { x: -900, rotate: spin ? 180 : -20, duration: .5, ease: 'power2.in' }, o - .3)
      .to(`${s} .name, ${s} .price, ${s} .ing`, { opacity: 0, y: -30, duration: .25 }, o - .3)
      .set(s, { opacity: 0 }, o + .25);
  }
  endCard(END);
  tl.from(`.v-${V} .mini`, { scale: 0, rotate: -90, duration: .7, stagger: .08, ease: 'back.out(1.8)' }, END + .2);
  update3D = () => {};
}

tl.to({}, { duration: .01 }, DUR);   // pad the timeline to the full length
window.DUR = DUR;
window.seek = t => { tl.seek(t, false); update3D(t); renderer.render(scene, camera); return true; };
window.seek(0);
window.READY = true;
