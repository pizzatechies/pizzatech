/* Reseller and VPS pages (hosting/reseller/, hosting/vps/): plan cards, compare
   table, what every plan includes, and the hero panel. The page picks its plans
   with <body data-family="reseller|vps">; plans and prices live in catalog.js.
   "Order" opens the configure step in the cart (cart/?a=add&pid=res-r1). */
(function () {
  'use strict';
  const P = window.PTH;
  const { C, $, $$, esc, icon, money } = P;
  const fam = document.body.dataset.family;
  const F = C[fam]; if (!F) return;

  const orderUrl = (p) => P.url('cart/?a=add&pid=' + encodeURIComponent(p.id));

  function card(p, i) {
    return `<article class="plan srv-plan${p.popular ? ' popular' : ''}" id="${p.id}" data-reveal style="--d:${(i * 0.08).toFixed(2)}s">
      ${p.popular ? '<span class="plan-flag">Most popular</span>' : ''}
      <div class="plan-head">
        <div class="plan-top"><span class="plan-tier">${esc(p.code)}</span><span class="plan-name">${esc(p.name)}</span></div>
        <p class="plan-blurb">${esc(p.blurb)}</p>
        <div class="plan-price"><b>${money(p.monthly)}</b><span>/mo</span></div>
        <p class="plan-per">+ ${money(p.setup)} one-time setup</p>
        <a class="btn btn-primary btn-block plan-order" href="${orderUrl(p)}"><span>Order ${esc(p.code)}</span>${icon('arrow')}</a>
      </div>
      <div class="plan-body">
        <ul class="plan-specs">${F.specRows.map((r) => `<li>${icon('check')}<span>${P.serverSpec(p, r)}</span></li>`).join('')}</ul>
        <ul class="plan-extras">${F.common.map((x) => `<li>${icon('star')}<span>${esc(x.title)}</span></li>`).join('')}</ul>
        ${F.management ? '<a class="plan-all" href="#managed">+ server management and monitoring</a>' : ''}
      </div>
    </article>`;
  }

  function renderPlans() { $('#srvPlans').innerHTML = F.plans.map(card).join(''); }

  function renderCompare() {
    const t = $('#srvCompare'); if (!t) return;
    const cls = (p) => (p.popular ? ' class="pop"' : '');
    const yes = `<span class="yes">${icon('check')}<span class="sr">Yes</span></span>`;
    const row = (label, cells, rc = '') => `<tr${rc ? ` class="${rc}"` : ''}><th scope="row">${label}</th>${cells.map((x, i) => `<td${cls(F.plans[i])}>${x}</td>`).join('')}</tr>`;
    const head = `<thead><tr><th scope="col"><span class="cmp-cycle">Prices per month</span></th>${F.plans.map((p) => `<th scope="col"${cls(p)}><span class="cmp-tier">${esc(p.code)}</span><span class="cmp-name">${p.name.split(' ').map((w) => `<span>${esc(w)}</span>`).join(' ')}</span></th>`).join('')}</tr></thead>`;
    const rows = [
      row('Monthly price', F.plans.map((p) => `<b class="cmp-price">${money(p.monthly)}</b><small>a month</small>`), 'price-row'),
      row('One-time setup', F.plans.map((p) => money(p.setup))),
      row('To start', F.plans.map((p) => `${money(p.setup + p.monthly)}<small>setup + first month</small>`)),
      ...F.specRows.map((r) => row(esc(r.label), F.plans.map((p) => esc(p.specs[r.key])))),
      ...F.common.map((x) => row(esc(x.title), F.plans.map(() => yes))),
      ...(F.management ? [row('Server management and monitoring (basic)', F.plans.map(() => yes))] : []),
      row('<span class="sr">Order</span>', F.plans.map((p) => `<a class="btn btn-primary btn-sm" href="${orderUrl(p)}"><span>Order</span></a>`), 'order-row')
    ];
    t.innerHTML = head + `<tbody>${rows.join('')}</tbody>`;
  }

  function renderCommon() {
    const g = $('#srvCommon'); if (!g) return;
    g.innerHTML = F.common.map((x, i) => `<div class="feat" data-reveal style="--d:${((i % 4) * 0.06).toFixed(2)}s"><span class="feat-ico">${icon(x.icon)}</span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('');
    const m = $('#srvManaged');
    if (m && F.management) m.innerHTML = F.management.map((t) => `<li>${icon('check')}<span>${esc(t)}</span></li>`).join('');
  }

  function renderFrom() {
    const low = Math.min(...F.plans.map((p) => p.monthly));
    $$('[data-srv-from]').forEach((el) => { el.textContent = money(low); });
  }

  function renderAll() { renderPlans(); renderCompare(); renderFrom(); P.revealAll(); }

  /* ---------- hero panel ---------- */
  // Reseller: client accounts being created in WHM, one after another
  const CLIENTS = ['mamambogafresh.co.ke', 'kibandaski.com', 'nairobi-salon.co.ke', 'eldoret-hardware.com', 'shule-yetu.sc.ke', 'kisumu-tours.co.ke', 'malindi-villas.com', 'jikoni-cafe.co.ke', 'nakuru-auto.com', 'thika-pharma.co.ke'];
  function resellerPanel() {
    const list = $('#whmList'); const used = $('#whmUsed'); const bar = $('#whmBar'); if (!list) return;
    const max = 100; let n = 37; let k = 0;
    const paint = () => { used.textContent = n; bar.style.setProperty('--w', (n / max * 100).toFixed(1) + '%'); };
    const add = (animate) => {
      const li = document.createElement('li');
      li.innerHTML = `<i></i><span>${CLIENTS[k % CLIENTS.length]}</span><small>cPanel · ${['1 GB', '2 GB', '5 GB'][k % 3]}</small>`;
      if (animate) li.className = 'in';
      list.prepend(li); k += 1;
      while (list.children.length > 5) list.removeChild(list.lastElementChild);
    };
    for (let i = 0; i < 5; i += 1) add(false);
    paint();
    if (P.REDUCED) return;
    let timer = null;
    const tick = () => { add(true); n = n >= 96 ? 37 : n + 1; paint(); };
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && !timer) timer = setInterval(tick, 1800);
      if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    })).observe(list);
  }
  // VPS: live-looking core, memory and network meters
  function vpsPanel() {
    const cores = $$('#vpsCores i'); if (!cores.length) return;
    const ram = $('#vpsRam'); const net = $('#vpsNet');
    const step = () => {
      cores.forEach((c) => c.style.setProperty('--w', (12 + Math.random() * 70).toFixed(0) + '%'));
      const r = 3.1 + Math.random() * 1.6; ram.style.setProperty('--w', (r / 8 * 100).toFixed(0) + '%'); ram.dataset.v = r.toFixed(1) + ' / 8 GB';
      const m = 40 + Math.random() * 120; net.style.setProperty('--w', (m / 200 * 100).toFixed(0) + '%'); net.dataset.v = m.toFixed(0) + ' Mbit/s';
    };
    step();
    if (P.REDUCED) return;
    let timer = null;
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && !timer) timer = setInterval(step, 1400);
      if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    })).observe(cores[0].parentElement);
  }

  renderCommon(); renderAll();
  if (fam === 'reseller') resellerPanel(); else vpsPanel();
  document.addEventListener('pth:currency', renderAll);
})();
