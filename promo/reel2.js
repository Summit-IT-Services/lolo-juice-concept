/* LoLo process reels (v2): LTX clips + kinetic words, set frame by frame through window.seek(t). ?v=smoothie | toast */
(async () => {
  const G = window.gsap;
  const V = new URLSearchParams(location.search).get('v') || 'smoothie';
  const $ = id => document.getElementById(id);
  const FR = '../_video/v2/frames/', KEYS = '../_video/v2/keys/', ART = '../art/';

  const REELS = {
    smoothie: {
      shots: [
        { clip: 's1', d: 3.4, words: ['Real', 'fruit.'], c: '#e2264d' },
        { clip: 's2', d: 3.4, words: ['Almond', 'milk.'], c: '#2fb463' },
        { clip: 's3', d: 3.2, words: ['Blended', 'to order.'], c: '#ec5f86' },
        { clip: 's4', d: 3.6, words: ['Poured', 'fresh.'], c: '#ff8a3d' },
        { still: 's5_s8.png', d: 3.8, words: ['LoLo'], c: '#ec5f86', price: { size: '16oz real fruit smoothie', to: 10.5 } },
      ],
      end: { h: 'Ten real fruit smoothies', sub: '16oz $10.50, 24oz $12.50', cuts: [['f-strawberry', 140, 1460, 220, -12], ['f-banana', 760, 1500, 300, 14], ['f-blueberry', 470, 1650, 150, 0], ['f-mint', 860, 1300, 150, 20], ['f-raspberry', 300, 1760, 150, 8]] },
    },
    toast: {
      shots: [
        { clip: 'u1', d: 2.4, rate: .58, maxSrc: 1.38, words: ['Sourdough.'], c: '#c98a3c' },
        { clip: 'u2', d: 3.4, rate: .68, maxSrc: 2.3, words: ['Smashed avocado.', 'Tomato.', 'Chili oil.'], seq: true, c: '#2fb463' },
        { clip: 'u3', d: 3.4, words: ['Kensho'], c: '#e2264d', price: { size: 'avocado toast', to: 12 } },
        { clip: 'u4', d: 3.0, rate: .48, maxSrc: 1.42, words: ['Summit'], c: '#2fb463', price: { size: 'avocado toast', to: 11 } },
      ],
      end: { h: 'Six avocado toasts', sub: 'On sourdough, from $10', cuts: [['toast-kensho', 260, 1560, 360, -10], ['toast-summit', 800, 1560, 360, 12], ['f-lemon', 540, 1760, 150, 0]] },
    },
  };
  const R = REELS[V];
  const END_D = 3.4;
  let t0 = 0;
  R.shots.forEach(s => { s.start = t0; t0 += s.d; });
  const END_AT = t0, DUR = END_AT + END_D;

  // their logo, taken from the site so it is the exact same drawing
  const html = await (await fetch('../index.html')).text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const logo = doc.querySelector('.nav-logo').innerHTML;
  $('logo').innerHTML = logo;
  await Promise.all(['800 100px "Bricolage Grotesque"', '600 40px Onest'].map(f => document.fonts.load(f)));

  // kinetic words for each shot
  const cap = $('cap');
  R.shots.forEach((s, i) => {
    const g = document.createElement('div'); g.className = 'grp'; g.id = 'g' + i; g.style.setProperty('--c', s.c);
    g.innerHTML = s.words.map(w => `<span class="w${s.seq ? '' : ''}${w.length > 9 ? ' small' : ''}">${w}</span>`).join('') + '<span class="swipe"></span>';
    g.style.position = 'absolute'; g.style.inset = '0';
    cap.appendChild(g);
  });
  // end card
  const E = $('end');
  E.innerHTML = `<i class="blob b1"></i><i class="blob b2"></i><div class="plogo" style="top:150px">${logo}</div><h2>${R.end.h}</h2><p class="sub">${R.end.sub}</p>
    <p class="addr">505 S Main St, Breckenridge</p><p class="hours">Open 8am – 4pm daily</p>` +
    R.end.cuts.map(([n, x, y, w, r]) => `<img class="cut" src="${ART}${n}.webp" style="left:${x}px;top:${y}px;width:${w}px;transform:translate(-50%,-50%) rotate(${r}deg)">`).join('');
  await Promise.all([...E.querySelectorAll('img')].map(im => im.decode().catch(() => {})));

  const tl = G.timeline({ paused: true });
  tl.from('#logo', { scale: 0, rotate: -40, duration: .6, ease: 'back.out(2)' }, .05);
  const priceTxt = { v: 0 };
  R.shots.forEach((s, i) => {
    const a = s.start, words = `#g${i} .w`, sw = `#g${i} .swipe`;
    if (i) tl.fromTo('#flash', { opacity: .55 }, { opacity: 0, duration: .22, ease: 'power2.out', immediateRender: false }, a);
    if (s.seq) {   // one word at a time: each lands as its layer drops
      const step = (s.d - .4) / s.words.length;
      s.words.forEach((w, k) => {
        const el = `#g${i} .w:nth-child(${k + 1})`;
        tl.fromTo(el, { opacity: 0, scale: 1.7, filter: 'blur(10px)', y: 0 }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .38, ease: 'back.out(2.2)', transformOrigin: '0% 50%', immediateRender: false }, a + .15 + k * step);
        if (k < s.words.length - 1) tl.to(el, { opacity: .32, y: 0, duration: .25 }, a + .15 + (k + 1) * step);
      });
    } else {
      tl.fromTo(words, { opacity: 0, yPercent: 60, rotate: -6 }, { opacity: 1, yPercent: 0, rotate: 0, duration: .5, stagger: .14, ease: 'back.out(2)', immediateRender: false }, a + .2);
    }
    tl.fromTo(sw, { width: 0 }, { width: 220, duration: .55, ease: 'power3.out', immediateRender: false }, a + .45);
    tl.to(`#g${i} .w, #g${i} .swipe`, { opacity: 0, y: -40, duration: .25, ease: 'power2.in' }, a + s.d - .28);
    if (s.price) {   // the price counts up like a register
      tl.call(() => { $('psize').textContent = s.price.size; }, null, a + .5)
        .fromTo('#price', { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(2.2)', transformOrigin: '0% 50%', immediateRender: false }, a + .5)
        .fromTo(priceTxt, { v: 0 }, { v: s.price.to, duration: .9, ease: 'power2.out', immediateRender: false,
          onUpdate: () => { const v = priceTxt.v; $('pnum').textContent = '$' + (s.price.to % 1 ? v.toFixed(2) : Math.round(v)); } }, a + .5)
        .to('#price', { opacity: 0, duration: .2 }, a + s.d - .25);
    }
  });
  tl.fromTo('#flash', { opacity: .7 }, { opacity: 0, duration: .3, immediateRender: false }, END_AT)
    .set('#end', { opacity: 1 }, END_AT)
    .from('#end .plogo', { scale: 0, duration: .5, ease: 'back.out(2)' }, END_AT + .05)
    .from('#end h2', { y: 70, opacity: 0, duration: .55, ease: 'power3.out' }, END_AT + .15)
    .from('#end .sub', { y: 30, opacity: 0, duration: .45 }, END_AT + .3)
    .from('#end .addr, #end .hours', { y: 30, opacity: 0, duration: .45, stagger: .1 }, END_AT + .45)
    .from('#end .cut', { y: 300, rotate: 0, opacity: 0, duration: .8, stagger: .07, ease: 'back.out(1.5)' }, END_AT + .2)
    .to({}, { duration: .01 }, DUR);

  // background: the clip frame for time t (24 fps source), or a slow push on a still
  const bg = $('bg');
  const shotAt = t => R.shots.find(s => t >= s.start && t < s.start + s.d) || R.shots[R.shots.length - 1];
  window.DUR = DUR;
  window.seek = async t => {
    tl.seek(t, false);
    if (t < END_AT) {
      const s = shotAt(t), lt = t - s.start;
      const src = s.still ? KEYS + s.still : `${FR}${s.clip}/f${String(Math.min(96, Math.floor(Math.min(s.maxSrc ?? 9, lt * (s.rate ?? 1)) * 24)) + 1).padStart(4, '0')}.jpg`;
      if (!bg.src.endsWith(src.replace('../', ''))) { bg.src = src; await bg.decode().catch(() => {}); }
      const punch = Math.max(0, 1 - lt / .45);
      bg.style.transform = `scale(${(s.still ? 1 + .1 * (lt / s.d) : 1) + .05 * punch * punch})`;
    }
    return true;
  };
  await window.seek(0);
  window.READY = true;
})();
