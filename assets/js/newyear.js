/* New Year greeting on the home page: countdown to midnight, gold "circuit" fireworks
   like the 2027 poster, and the switch back to the normal page.
   The dates live in the script in index.html's <head>: it adds .ny-on to <html> until
   the end of 13 January 2027 (Nairobi time). If the page is still open at that moment,
   this script takes the greeting away by itself. */
(function () {
  'use strict';
  const root = document.documentElement;
  const sec = document.getElementById('newyear');
  if (!sec || !root.classList.contains('ny-on')) return;

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NEW_YEAR = new Date(2027, 0, 1).getTime(); // midnight where the visitor is
  const END = Number(root.getAttribute('data-ny-end')) || 0;
  const PREVIEW = root.getAttribute('data-ny-preview') === '1';
  const $ = (s) => sec.querySelector(s);
  let W = 0, H = 0, running = false, visible = true, last = 0, nextLaunch = 0;
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- the preloader says it too ---------- */
  const served = document.querySelector('.pre-line.c-cheese');
  if (served) served.textContent = '✔ served hot. Happy New Year!';

  /* ---------- countdown ---------- */
  const count = $('#nyCount'), now = $('#nyNow'), chip = $('#nyChip');
  const units = { d: $('[data-u="d"]'), h: $('[data-u="h"]'), m: $('[data-u="m"]'), s: $('[data-u="s"]') };
  let arrived = false;
  function arrive(celebrate) {
    arrived = true;
    count.hidden = true;
    now.hidden = false;
    chip.textContent = 'Hello, 2027';
    if (celebrate) { now.classList.add('pop'); finale(); }
  }
  function tickCount() {
    const left = NEW_YEAR - Date.now();
    if (left <= 0) { if (!arrived) arrive(true); return; }
    const t = Math.ceil(left / 1000);
    units.d.textContent = pad(Math.floor(t / 86400));
    units.h.textContent = pad(Math.floor(t / 3600) % 24);
    units.m.textContent = pad(Math.floor(t / 60) % 60);
    units.s.textContent = pad(t % 60);
  }
  if (Date.now() >= NEW_YEAR) arrive(false);
  let countTimer = 0;
  if (Date.now() < NEW_YEAR) { tickCount(); countTimer = setInterval(tickCount, 250); }

  /* ---------- back to normal when the two weeks are up ---------- */
  function off() {
    root.classList.remove('ny-on');
    running = false;
    clearInterval(countTimer);
  }
  if (!PREVIEW && END) {
    const left = END - Date.now();
    if (left <= 0) { off(); return; }
    if (left < 2147483647) setTimeout(off, left);
  }

  /* ---------- fireworks ---------- */
  const cv = $('#nySky');
  const ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;
  const rockets = [], bursts = [], stars = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (k) => 1 - Math.pow(1 - k, 3);

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars.length = 0;
    const n = Math.round(Math.min(110, W * H / 14000));
    for (let i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(.4, 1.4), p: Math.random() * 6.3, s: rnd(.6, 1.8) });
  }

  // a burst of gold "circuit traces": straight rays, some with a bend, ending in a ring or a dot
  function explode(x, y, big) {
    const size = Math.min(W, H);
    const R = (big ? rnd(.2, .25) : rnd(.11, .17)) * Math.max(size, 420);
    const n = big ? 40 : Math.round(rnd(22, 32));
    const rays = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-.08, .08);
      rays.push({ a, len: R * rnd(.5, 1), bend: Math.random() < .35 ? rnd(-.45, .45) : 0, ring: Math.random() < .55, mid: Math.random() < .5 ? rnd(.35, .7) : 0 });
    }
    bursts.push({ x, y, R, rays, t: 0, life: big ? 2600 : rnd(1900, 2400) });
    if (bursts.length > 9) bursts.shift();
  }
  function launch(x, y, big) {
    rockets.push({ x0: x + rnd(-40, 40), x, y, t: 0, dur: rnd(800, 1150), big });
  }
  function autoLaunch() {
    const side = Math.random();
    const x = side < .5 ? rnd(.08, .32) * W : rnd(.68, .92) * W; // keep the middle clear for the words
    launch(Math.random() < .25 ? rnd(.35, .65) * W : x, rnd(.1, .34) * H, Math.random() < .2);
  }
  function finale() {
    if (!running && REDUCED) return;
    for (let i = 0; i < 7; i++) setTimeout(() => launch(rnd(.12, .88) * W, rnd(.1, .4) * H, i % 3 === 0), i * 220);
  }

  function drawStars(time) {
    for (const s of stars) {
      const a = .25 + .35 * (.5 + .5 * Math.sin(s.p + time / 1000 * s.s));
      ctx.fillStyle = `rgba(243, 208, 126, ${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
  }
  function drawRocket(r) {
    const k = ease(Math.min(1, r.t / r.dur));
    const x = r.x0 + (r.x - r.x0) * k, y = H + 10 + (r.y - H - 10) * k;
    const g = ctx.createLinearGradient(x, y, x, y + 70);
    g.addColorStop(0, 'rgba(248, 227, 163, .9)'); g.addColorStop(1, 'rgba(248, 227, 163, 0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (r.x - r.x0) * .05, y + 70); ctx.stroke();
    ctx.fillStyle = '#fff6da'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.283); ctx.fill();
  }
  function drawBurst(b) {
    const k = b.t / b.life;
    const grow = ease(Math.min(1, b.t / 650));
    const alpha = k < .55 ? 1 : Math.max(0, 1 - (k - .55) / .45);
    const drop = k * k * 26;
    // glow in the middle
    const gr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.R * .45);
    gr.addColorStop(0, `rgba(255, 246, 218, ${(.75 * alpha * (1 - k * .6)).toFixed(3)})`);
    gr.addColorStop(.4, `rgba(232, 187, 92, ${(.25 * alpha).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(232, 187, 92, 0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, b.R * .45, 0, 6.283); ctx.fill();
    ctx.lineCap = 'round';
    for (const r of b.rays) {
      const L = r.len * grow;
      const split = r.bend ? .6 : 1;
      const x1 = b.x + Math.cos(r.a) * L * split, y1 = b.y + Math.sin(r.a) * L * split + drop * split;
      let x2 = x1, y2 = y1;
      if (r.bend) { x2 = x1 + Math.cos(r.a + r.bend) * L * .4; y2 = y1 + Math.sin(r.a + r.bend) * L * .4 + drop * .4; }
      // soft glow under a crisp line
      ctx.strokeStyle = `rgba(232, 187, 92, ${(.16 * alpha).toFixed(3)})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(x1, y1); if (r.bend) ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = `rgba(243, 208, 126, ${(.9 * alpha).toFixed(3)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(x1, y1); if (r.bend) ctx.lineTo(x2, y2); ctx.stroke();
      if (r.mid) {
        ctx.fillStyle = `rgba(255, 238, 190, ${alpha.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(b.x + (x1 - b.x) * r.mid, b.y + (y1 - b.y) * r.mid, 2, 0, 6.283); ctx.fill();
      }
      if (grow > .55) {
        if (r.ring) {
          ctx.fillStyle = `rgba(18, 13, 7, ${alpha.toFixed(3)})`; ctx.strokeStyle = `rgba(248, 227, 163, ${alpha.toFixed(3)})`; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(x2, y2, 4.2, 0, 6.283); ctx.fill(); ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(255, 238, 190, ${alpha.toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x2, y2, 2.4, 0, 6.283); ctx.fill();
        }
      }
    }
  }
  function frame(time) {
    if (!running) return;
    const dt = last ? Math.min(50, time - last) : 16; last = time;
    ctx.clearRect(0, 0, W, H);
    drawStars(time);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.t += dt;
      if (r.t >= r.dur) { rockets.splice(i, 1); explode(r.x, r.y, r.big); } else drawRocket(r);
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.t += dt;
      if (b.t >= b.life) bursts.splice(i, 1); else drawBurst(b);
    }
    if (time > nextLaunch) { autoLaunch(); nextLaunch = time + rnd(700, 1500); }
    requestAnimationFrame(frame);
  }
  function start() {
    if (running || REDUCED || !visible || document.hidden || !root.classList.contains('ny-on')) return;
    running = true; last = 0; requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  // a still picture of three bursts, like the poster, for people who prefer less motion
  function still() {
    ctx.clearRect(0, 0, W, H);
    drawStars(0);
    bursts.length = 0;
    [[.2, .24, false], [.5, .17, true], [.8, .24, false]].forEach(([x, y, big]) => explode(x * W, y * H, big));
    bursts.forEach((b) => { b.t = b.life * .3; drawBurst(b); });
    bursts.length = 0;
  }

  resize();
  if (REDUCED) still();
  else {
    // open with the poster's three bursts
    [[.2, .26, false, 0], [.5, .2, true, 350], [.8, .26, false, 700]].forEach(([x, y, big, d]) => setTimeout(() => launch(x * W, y * H, big), 600 + d));
    nextLaunch = performance.now() + 3200;
  }
  let rT;
  window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { resize(); if (REDUCED) still(); }, 150); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); else stop(); }).observe(sec);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  start();

  // tap the sky (not the words or buttons) to launch one
  sec.addEventListener('click', (e) => {
    if (REDUCED || e.target.closest('a, button, .ny-chip, .ny-title, .ny-swa, .ny-msg, .ny-count, .ny-now, .ny-sign')) return;
    const rect = sec.getBoundingClientRect();
    launch(e.clientX - rect.left, e.clientY - rect.top, Math.random() < .3);
  });

  // for tests and the curious
  window.PT_NY = { launch, finale, bursts, rockets, get running() { return running; } };
})();
