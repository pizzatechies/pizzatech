/* Pizza Technologies OS showcase: nav, reveals, boot animation, tour */
(function () {
  'use strict';
  const { $, $$, REDUCED } = window.PT;
  const { CONTACT_EMAIL } = window.PT.CONFIG;
  const body = document.body;

  $$('.js-email').forEach((a) => { a.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Pizza Technologies OS'); });
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- nav, progress, back to top ---------- */
  const nav = $('#nav');
  const progress = $('#scrollProgress');
  const toTop = $('#toTop');
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', y > 30);
    if (progress) progress.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
    toTop.classList.toggle('show', y > 900);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));

  const burger = $('#navBurger');
  const menu = $('#mobileMenu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });

  /* ---------- reveal on scroll ---------- */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !REDUCED) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- boot animation (the OS's real Plymouth frames) ---------- */
  const sprite = $('#bootSprite');
  const word = $('.boot-word');
  const bar = $('#bootBar');
  const SHEETS = {
    intro: { url: 'img/boot-intro.webp', cols: 8, rows: 6, n: 48 },
    loop: { url: 'img/boot-loop.webp', cols: 6, rows: 6, n: 36 },
  };
  function frame(sheet, i) {
    const c = i % sheet.cols;
    const r = Math.floor(i / sheet.cols);
    sprite.style.backgroundImage = `url(${sheet.url})`;
    sprite.style.backgroundSize = `${sheet.cols * 100}% ${sheet.rows * 100}%`;
    sprite.style.backgroundPosition = `${(c * 100) / (sheet.cols - 1)}% ${(r * 100) / (sheet.rows - 1)}%`;
  }
  function load(url) { return new Promise((res) => { const im = new Image(); im.onload = im.onerror = res; im.src = url; }); }

  if (sprite) {
    Promise.all([load(SHEETS.intro.url), load(SHEETS.loop.url)]).then(() => {
      if (REDUCED) { frame(SHEETS.loop, 0); word.classList.add('on'); bar.style.width = '60%'; return; }
      const FPS = 24;
      let start = null;
      let visible = true;
      new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(sprite);
      function tick(t) {
        if (start === null) start = t;
        const f = Math.floor(((t - start) / 1000) * FPS);
        if (visible) {
          if (f < SHEETS.intro.n) frame(SHEETS.intro, f);
          else frame(SHEETS.loop, (f - SHEETS.intro.n) % SHEETS.loop.n);
          if (f > 30) word.classList.add('on');
          // progress bar fills like a real boot, then starts again
          const cycle = ((t - start) / 9000) % 1;
          bar.style.width = `${Math.round((1 - Math.pow(1 - cycle, 2)) * 100)}%`;
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- boot tour ---------- */
  if ($('#tourShot')) {
    const tabs = $$('.tour-steps button');
    const shot = $('#tourShot');
    const ALTS = {
      'installer-boot': 'The installer booting with the animated Pizza Technologies logo',
      'disk-unlock': 'The branded disk encryption unlock prompt',
      'sign-in': 'The Pizza Technologies sign-in screen with the clock and power controls',
      desktop: 'The KDE Plasma desktop with the Pizza Technologies wallpaper and panel',
    };
    Object.keys(ALTS).forEach((k) => load(`img/${k}.webp`));
    let current = 0;
    let timer = null;
    const STEP_MS = 5000;
    function show(i, auto) {
      current = i;
      tabs.forEach((b, j) => {
        b.setAttribute('aria-selected', String(j === i));
        const p = $('.prog', b);
        p.style.transition = 'none';
        p.style.width = '0';
        if (j === i && auto && !REDUCED) {
          void p.offsetWidth;
          p.style.transition = `width ${STEP_MS}ms linear`;
          p.style.width = '100%';
        }
      });
      const key = tabs[i].dataset.shot;
      shot.classList.add('swap');
      setTimeout(() => {
        shot.src = `img/${key}.webp`;
        shot.alt = ALTS[key];
        shot.classList.remove('swap');
      }, 250);
    }
    function play() {
      clearInterval(timer);
      show(current, true);
      timer = setInterval(() => show((current + 1) % tabs.length, true), STEP_MS);
    }
    tabs.forEach((b, i) => b.addEventListener('click', () => { clearInterval(timer); show(i, false); }));
    const tour = $('.tour');
    if (tour && 'IntersectionObserver' in window && !REDUCED) {
      let started = false;
      new IntersectionObserver((e) => {
        if (e[0].isIntersecting && !started) { started = true; play(); }
      }, { threshold: 0.4 }).observe(tour);
    }
  }
})();
