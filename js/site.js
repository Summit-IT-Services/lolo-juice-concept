/* LoLo Juice concept: loader, scroll motion and small interactions. Works without GSAP and honours reduced motion. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const RM = root.classList.contains('rm');
  const G = window.gsap, ST = window.ScrollTrigger;

  /* ---------- open / closed, in Breckenridge time ---------- */
  const statusEl = $('.status');
  function updateStatus() {
    if (!statusEl) return;
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const now = +parts.find(p => p.type === 'hour').value * 60 + +parts.find(p => p.type === 'minute').value;
    const [oh, om] = statusEl.dataset.open.split(':').map(Number), [ch, cm] = statusEl.dataset.close.split(':').map(Number);
    const fmt = x => `${x % 12 || 12} ${x < 12 ? 'am' : 'pm'}`;
    const open = now >= oh * 60 + om && now < ch * 60 + cm;
    statusEl.classList.toggle('is-open', open);
    $('.status-text', statusEl).textContent = open ? `Open now, until ${fmt(ch)}` : now < oh * 60 + om ? `Opens today at ${fmt(oh)}` : `Closed, opens ${fmt(oh)} tomorrow`;
  }
  updateStatus(); setInterval(updateStatus, 60000);

  /* ---------- smoothie size + cup + price tag ---------- */
  const size = $('.size'), holo = $('.holo'), cupStage = $('.cup-stage');
  const smItems = $$('.sm');
  let smCur = smItems[0];
  const curSize = () => (size && size.dataset.on) || '16';
  const paintHolo = (animate = true) => {
    if (!holo || !smCur) return;
    const one = smCur.dataset.one;
    $('.holo-name', holo).textContent = $('.sm-name', smCur).textContent;
    $('.holo-size', holo).textContent = one ? 'One size' : curSize() + 'oz';
    $('.holo-price', holo).textContent = one || $('.sz', smCur).dataset[curSize()];
    holo.style.setProperty('--c', smCur.dataset.color);
    cupStage?.style.setProperty('--cup', smCur.dataset.color);
    if (animate && G && !RM) G.fromTo(holo, { y: -10, rotate: -4, scale: .94 }, { y: 0, rotate: 3, scale: 1, duration: .6, ease: 'back.out(2.4)', overwrite: true });
  };
  const selectSm = li => {
    if (smCur === li) return;
    smCur = li; smItems.forEach(x => x.classList.toggle('cur', x === li));
    window.CUP?.set(li.dataset.color); paintHolo();
  };
  smItems.forEach(li => {
    const go = () => selectSm(li);
    li.addEventListener('mouseenter', go); li.addEventListener('focus', go); li.addEventListener('click', go);
  });

  /* menu rows: cut-outs pop in when the row comes on screen */
  const dishes = $$('.dish');
  if ('IntersectionObserver' in window) {
    const dio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); dio.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    dishes.forEach(d => { d.style.setProperty('--d', `${([...d.parentElement.children].indexOf(d) % 3) * .08}s`); dio.observe(d); });
  } else dishes.forEach(d => d.classList.add('in'));
  smItems[0]?.classList.add('cur'); paintHolo(false);
  if (size) {
    const pick = b => {
      if (b.getAttribute('aria-checked') === 'true') return;
      $$('button', size).forEach(x => { x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; });
      size.dataset.on = b.dataset.size;
      $$('.sz').forEach((p, i) => {
        const v = p.dataset[b.dataset.size];
        if (G && !RM) G.to(p, { yPercent: -70, opacity: 0, duration: .16, delay: i * .03, ease: 'power2.in', onComplete() {
          p.textContent = v; G.fromTo(p, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .32, ease: 'power3.out' }); } });
        else p.textContent = v;
      });
      window.CUP?.size(b.dataset.size === '24'); paintHolo();
    };
    size.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b); });
    size.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault(); const o = $$('button', size).find(x => x.getAttribute('aria-checked') !== 'true'); pick(o); o.focus();
    });
    $$('button', size).forEach(x => { x.tabIndex = x.getAttribute('aria-checked') === 'true' ? 0 : -1; });
  }

  /* ---------- promo reels: play muted when on screen; the play button restarts with sound ---------- */
  const reels = $$('.reel video');
  if ('IntersectionObserver' in window && !RM) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { threshold: .5 });
    reels.forEach(v => io.observe(v));
  }
  $$('.reel .pbtn').forEach(btn => btn.addEventListener('click', () => {
    const fig = btn.closest('.reel'), v = $('video', fig);
    reels.forEach(o => { if (o !== v) { o.muted = true; o.closest('.reel').classList.remove('sound'); } });
    v.muted = false; v.currentTime = 0; v.play().catch(() => {}); fig.classList.add('sound');
    v.onclick = () => { v.muted = !v.muted; fig.classList.toggle('sound', !v.muted); };
  }));

  const loader = $('#loader');
  if (!G || !ST || RM) { loader?.remove(); return; }
  G.registerPlugin(ST);
  // Android/iOS address bars resize the screen while scrolling; ignoring that keeps the pinned sections locking in the right place
  ST.config({ ignoreMobileResize: true });

  /* ---------- smooth scroll ---------- */
  const lenis = window.Lenis ? new Lenis({ lerp: .1, smoothWheel: true }) : null;
  if (lenis) { lenis.on('scroll', ST.update); G.ticker.add(t => lenis.raf(t * 1000)); G.ticker.lagSmoothing(0); lenis.stop(); }
  root.classList.add('loading');
  const scrollToY = y => lenis ? lenis.scrollTo(y, { duration: 1.4 }) : window.scrollTo({ top: y, behavior: 'smooth' });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id === '#top') { e.preventDefault(); scrollToY(0); return; }
    const t = $(id); if (!t) return;
    e.preventDefault();
    const st = ST.getAll().find(s => s.pin && (s.trigger === t || t.contains(s.trigger)));
    scrollToY(st ? st.start + 1 : t.getBoundingClientRect().top + scrollY - (t.closest('.menu') ? 110 : 0));
    history.replaceState(null, '', id);
  }));

  /* ---------- loader: the bottle fills as the page loads, then juice floods the screen ---------- */
  const PHONE = matchMedia('(max-width: 760px)').matches;
  const heroFruit = $$(PHONE ? '.hs' : '.hf');
  const fill = $('.ld-fill'), num = $('.ld-num span'), lvlRect = $('.ld-lvl'), wavePath = $('.ld-wave');
  const waits = [...heroFruit.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })),
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(r => { if (window.LOLO3D_HERO) r(); else window.addEventListener('lolo3d-hero', r, { once: true }); setTimeout(r, 3500); })];
  let done = 0;
  waits.forEach(p => p.then(() => { done++; }));
  let shown = 0;
  const fillTick = () => {
    const goal = done / waits.length;
    shown = Math.min(goal < 1 ? .94 : 1, shown + Math.min(.016, Math.max(.003, (goal - shown) * .06)));
    const lvl = 462 - 400 * shown;                       // the liquid rises from the base; layers pour in green, orange, pink
    lvlRect.setAttribute('y', lvl.toFixed(1));
    fill.setAttribute('transform', `translate(0 ${(lvl - 4).toFixed(1)})`);
    wavePath.setAttribute('fill', lvl > 290 ? '#7ccf4a' : lvl > 150 ? '#ffa94d' : '#ff6b86');
    wavePath.style.opacity = shown > .97 ? 0 : 1;
    num.textContent = Math.round(shown * 100);
    return shown;
  };
  G.ticker.add(fillTick);
  const minTime = new Promise(r => setTimeout(r, 2200));
  const safety = new Promise(r => setTimeout(r, 7000));   // never keep someone on the loader
  Promise.race([Promise.all([Promise.all(waits), minTime]), safety]).then(() => new Promise(r => {
    done = waits.length; const t = () => { if (shown >= .995) { G.ticker.remove(t); r(); } }; G.ticker.add(t);
  })).then(() => {
    G.ticker.remove(fillTick);
    num.textContent = '100';
    const tl = G.timeline({ onComplete: () => { loader.remove(); root.classList.remove('loading'); lenis?.start(); ST.refresh(); } });
    tl.to('.ld-bottle', { scale: 1.12, duration: .3, ease: 'power2.out' })
      .to(['.ld-num', '.ld-word', '.ld-f'], { opacity: 0, y: -10, duration: .25 }, '<')
      .to('.ld-flood', { clipPath: 'circle(150% at 50% 40%)', duration: .8, ease: 'power3.in' }, '-=.05')
      .add(intro(), '-=.05')
      .to(loader, { opacity: 0, duration: .5, ease: 'power2.out' }, '<');
  });

  /* hero entrance: the fruit that circled the loader bursts out of the bottle into place */
  function intro() {
    const tl = G.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.hero-title .ln > span', { yPercent: 115, duration: 1.1, stagger: .09 }, .1)
      .from(['.hero-place', '.hero-sub', '.cta'], { opacity: 0, y: 24, duration: .9, stagger: .08 }, .35)
      .from('.hero-canvas, .hero-fallback', { opacity: 0, scale: .85, duration: 1.2 }, 0)
      .from(heroFruit, PHONE ? { y: 140, scale: .4, opacity: 0, duration: 1.2, stagger: .07, ease: 'back.out(1.4)' }
                             : { left: '50%', top: '50%', scale: 0, opacity: 0, duration: 1.3, stagger: .06, ease: 'back.out(1.5)' }, .2);
    return tl;
  }

  /* ---------- nav ---------- */
  const nav = $('.nav');
  ST.create({ start: 10, end: 'max', onToggle: s => nav.classList.toggle('scrolled', s.isActive) });
  const swirls = $$('.nav .lg-swirl');
  const origins = swirls.map(g => { const c = $('circle', g); return `${c.getAttribute('cx')} ${c.getAttribute('cy')}`; });
  ST.create({ start: 0, end: 'max', onUpdate: s => swirls.forEach((g, i) => G.set(g, { rotation: s.scroll() * .18, svgOrigin: origins[i] })) });

  /* ---------- hero parallax: fruit drifts with the pointer and the scroll, deeper pieces move less ---------- */
  const hp = { mx: 0, my: 0, s: 0 };
  $('.hero').addEventListener('pointermove', e => { hp.mx = e.clientX / innerWidth - .5; hp.my = e.clientY / innerHeight - .5; });
  const setters = $$('.hf').map(f => ({ d: +f.dataset.depth, x: G.quickTo(f, 'x', { duration: 1.2, ease: 'power3' }), y: G.quickTo(f, 'y', { duration: 1.2, ease: 'power3' }) }));
  ST.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onUpdate: s => { hp.s = s.progress; } });
  G.ticker.add(() => setters.forEach(s => { s.x(hp.mx * 60 * s.d); s.y(hp.my * 40 * s.d - hp.s * 260 * s.d); }));
  G.to('.hero-copy', { y: -80, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  if (PHONE) {   // the spread drifts apart as you scroll past it, the bowl keeps turning
    G.to('.hs-toast', { x: -60, y: -40, rotate: -16, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.hs-glass', { x: 60, y: -60, rotate: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.hs-bowl', { rotate: 140, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- juice lab ---------- */
  const D = window.LAB || [], n = D.length;
  const lab = $('.lab'), pin = $('.lab-pin');
  if (lab && n) {
    const panels = $$('.lp'), rail = $$('.lab-rail button'), meter = $('.lab-meter span'), groups = $$('.lf');
    const hintCount = $('.lh-count'), hintText = $('.lh-text');
    const tintOf = c => G.utils.interpolate(c, '#ffffff', .84);
    const xOf = el => parseFloat(el.style.getPropertyValue('--x')) || 0;
    let cur = -1;
    const show = i => {
      if (i === cur) return;
      const prev = cur; cur = i;
      rail.forEach((b, k) => b.setAttribute('aria-current', k === i));
      if (hintCount) {
        hintCount.textContent = `${i + 1} of ${n}`;
        hintText.textContent = i === n - 1 ? 'Keep scrolling for smoothies' : 'Scroll down for the next drink';
      }
      if (prev >= 0) {
        G.to(panels[prev], { autoAlpha: 0, y: -24, duration: .28, ease: 'power2.in', overwrite: true });
        G.to($$('.lf-i', groups[prev]), { opacity: 0, scale: .3, x: (k, el) => xOf(el) * 3, duration: .22, ease: 'power2.in', overwrite: 'auto' });
      }
      G.fromTo(panels[i], { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: .6, ease: 'power3.out', overwrite: true, delay: prev >= 0 ? .12 : 0 });
      G.fromTo($$('.lf-i', groups[i]), { opacity: 0, scale: .2, x: (k, el) => xOf(el) * 2.4, y: 20 },
        { opacity: 1, scale: 1, x: 0, y: 0, duration: .8, stagger: .05, ease: 'back.out(1.6)', overwrite: 'auto', delay: .28 });
    };
    const ease = G.parseEase('power2.inOut');
    const update = p => {
      const f = p * (n - 1), i0 = Math.min(Math.floor(f), n - 1), i1 = Math.min(i0 + 1, n - 1);
      const t = ease(G.utils.clamp(0, 1, (f - i0 - .28) / .44));
      const col = G.utils.interpolate(D[i0].c, D[i1].c, t);
      const tint = G.utils.interpolate(tintOf(D[i0].c), tintOf(D[i1].c), t);
      pin.style.setProperty('--tint', tint); pin.style.setProperty('--c', col);
      window.LABSTATE = { f: i0 + t, glow: col, tint };
      meter.style.transform = `scaleX(${p})`;
      show(t > .5 ? i1 : i0);
    };
    const st = ST.create({ trigger: lab, pin, start: 'top top', end: () => '+=' + innerHeight * n * .7, scrub: true, anticipatePin: 1,
      onUpdate: s => update(s.progress), onRefresh: s => update(s.progress) });
    update(0);
    const goJuice = i => scrollToY(st.start + (st.end - st.start) * (Math.max(0, Math.min(n - 1, i)) / (n - 1)) + 2);
    rail.forEach((b, i) => b.addEventListener('click', () => goJuice(i)));
    groups.forEach(g => $$('.lf-i', g).forEach((im, k) => G.to(im, { rotate: `+=${k % 2 ? 8 : -8}`, yPercent: k % 2 ? -8 : 8, duration: 2.4 + k * .3, repeat: -1, yoyo: true, ease: 'sine.inOut' })));
  }

  /* ---------- acai bowls ride sideways and turn ---------- */
  const track = $('.bw-track');
  if (track) {
    const dist = () => track.scrollWidth - innerWidth;
    const trig = { trigger: '.bowls', start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true };
    G.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { ...trig, pin: '.bowls-pin', anticipatePin: 1 } });
    $$('.bw-art img').forEach((im, k) => G.fromTo(im, { rotate: -50 - k * 10 }, { rotate: 120 + k * 10, ease: 'none', scrollTrigger: { ...trig } }));
  }

  /* ---------- headings rise word by word; dishes pop in by row ---------- */
  $$('.menu .h2, .custom .h2, .reviews .h2, .visit .h2').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map(w => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    G.from($$('.w > span', h), { yPercent: 115, duration: 1, stagger: .07, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });
  /* phones: as each smoothie crosses the middle of the screen it is poured into the pinned cup */
  if (PHONE && 'IntersectionObserver' in window) {
    // a thin line across the screen at ~62% height: the smoothie touching it is the one in the cup
    const sio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) selectSm(e.target); }), { rootMargin: '-62% 0px -37% 0px' });
    smItems.forEach(li => sio.observe(li));
  }
  $$('.cf').forEach((f, k) => G.fromTo(f, { y: 60 * (k % 2 ? 1 : -1) }, { y: -60 * (k % 2 ? 1 : -1), ease: 'none',
    scrollTrigger: { trigger: '.custom', start: 'top bottom', end: 'bottom top', scrub: true } }));

  /* ---------- category pill follows the section (created after the pins so positions include them) ---------- */
  const catLinks = $$('.cats a'), catBar = $('.cats ul');
  catLinks.forEach(a => {
    const sec = $('#' + a.dataset.cat); if (!sec) return;
    ST.create({ trigger: sec, start: 'top 45%', end: 'bottom 45%', onToggle: s => {
      if (!s.isActive) return;
      catLinks.forEach(x => x.classList.toggle('on', x === a));
      catBar.scrollTo({ left: a.offsetLeft - 24, behavior: 'smooth' });
    } });
  });

  document.fonts?.ready.then(() => ST.refresh());
  window.addEventListener('load', () => ST.refresh());
})();
