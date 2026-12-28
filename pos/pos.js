/* Pizza POS page: plans, restaurant plan, compare table and the till in the hero.
   Plans and prices come from hosting/assets/catalog.js (PTH_CATALOG.pos), and
   "Get started" puts the plan in the shared cart at hosting/cart/. */
(function () {
  'use strict';
  const P = window.PTH;
  const { C, $, $$, esc, icon, money } = P;
  const POS = C.pos;
  const LADDER = ['pos-starter', 'pos-advanced', 'pos-super'];

  const orderUrl = (p) => P.url('cart/?a=add&pos=' + encodeURIComponent(p.id));

  // "<b>250</b> products", "<b>1</b> location: a shop, warehouse or outlet"
  function specLine(p, r) {
    const v = p.specs[r.key];
    return `<li>${icon('check')}<span><b>${esc(v)}</b> ${esc(v === '1' ? r.one : r.many)}</span></li>`;
  }

  function planCard(p, i) {
    const specs = POS.specRows.filter((r) => p.specs[r.key]).map((r) => specLine(p, r)).join('');
    const modules = p.modules || [];
    return `<article class="plan pos-plan${p.popular ? ' popular' : ''}" id="${p.id}" data-reveal style="--d:${(i * 0.08).toFixed(2)}s">
      ${p.popular ? '<span class="plan-flag">Most popular</span>' : ''}
      <div class="plan-head">
        <div class="plan-top"><span class="plan-tier">${esc(p.audience)}</span><span class="plan-name">${esc(p.label)}</span></div>
        <p class="plan-blurb">${esc(p.blurb)}</p>
        <div class="plan-price"><b>${money(p.monthly)}</b><span>/mo</span></div>
        <p class="plan-per">+ ${money(p.setup)} one-time setup</p>
        <a class="btn btn-primary btn-block plan-order" href="${orderUrl(p)}"><span>Get started</span>${icon('arrow')}</a>
        <p class="pos-start">${money(p.setup + p.monthly)} to start, then ${money(p.monthly)} a month</p>
      </div>
      <div class="plan-body">
        <ul class="plan-specs">${specs}</ul>
        ${modules.length ? `<p class="plan-plus">Modules</p><ul class="plan-extras">${modules.map((t) => `<li>${icon('star')}<span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
        <a class="plan-all" href="#included">+ everything in <u>every plan</u></a>
      </div>
    </article>`;
  }

  function renderPlans() {
    $('#posPlans').innerHTML = LADDER.map((id, i) => planCard(P.posPlan(id), i)).join('');
    $('#posRestaurant').innerHTML = POS.plans.filter((p) => p.kind === 'restaurant').map((p) => planCard(p, 0)).join('');
  }

  function renderCompare() {
    const plans = LADDER.map(P.posPlan).concat(POS.plans.filter((p) => p.kind === 'restaurant'));
    const cls = (p, extra) => { const c = [p.popular ? 'pop' : '', extra || ''].filter(Boolean).join(' '); return c ? ` class="${c}"` : ''; };
    const yes = `<span class="sr">Yes</span>${icon('check')}`;
    const words = (t) => t.split(' ').map((w) => `<span>${esc(w)}</span>`).join(' ');
    // a plan without a value: a restaurant module, or ask us
    const cell = (p, r) => p.specs[r.key] ? esc(p.specs[r.key]) : (p.kind === 'restaurant' && r.restaurant ? 'Included' : '<small>Ask us</small>');
    const head = `<thead><tr><th scope="col"><span class="cmp-cycle">Prices per month</span></th>${plans.map((p) => `<th scope="col"${cls(p)}><span class="cmp-tier">${esc(p.audience)}</span><span class="cmp-name">${words(p.label)}</span></th>`).join('')}</tr></thead>`;
    const rows = [
      `<tr class="price-row"><th scope="row">Monthly price</th>${plans.map((p) => `<td${cls(p)}><span class="cmp-price">${money(p.monthly)}</span><small>a month</small></td>`).join('')}</tr>`,
      `<tr><th scope="row">One-time setup</th>${plans.map((p) => `<td${cls(p)}>${money(p.setup)}</td>`).join('')}</tr>`,
      `<tr><th scope="row">To start</th>${plans.map((p) => `<td${cls(p)}>${money(p.setup + p.monthly)}<small>setup + first month</small></td>`).join('')}</tr>`,
      ...POS.specRows.filter((r) => !r.cardOnly).map((r) => `<tr><th scope="row">${esc(r.label)}</th>${plans.map((p) => `<td${cls(p)}>${cell(p, r)}</td>`).join('')}</tr>`),
      ...POS.included.map((x) => `<tr><th scope="row">${esc(x.title)}</th>${plans.map((p) => `<td${cls(p, 'yes')}>${yes}</td>`).join('')}</tr>`),
      `<tr class="order-row"><th scope="row"><span class="sr">Order</span></th>${plans.map((p) => `<td${cls(p)}><a class="btn btn-primary btn-sm" href="${orderUrl(p)}"><span>Start</span></a></td>`).join('')}</tr>`
    ];
    $('#posCompare').innerHTML = head + `<tbody>${rows.join('')}</tbody>`;
  }

  function renderIncluded() {
    $('#posIncluded').innerHTML = POS.included.map((x, i) => `<div class="feat" data-reveal style="--d:${((i % 4) * 0.06).toFixed(2)}s">
      <span class="feat-ico">${icon(x.icon)}</span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('');
  }

  function renderFrom() {
    const el = $('[data-pos-from]'); if (el) el.textContent = money(Math.min(...POS.plans.map((p) => p.monthly)));
  }

  function renderAll() { renderPlans(); renderCompare(); renderFrom(); P.revealAll(); }

  /* ---------- the till in the hero ---------- */
  const PRODUCTS = [['Unga 2kg', 180], ['Milk 500ml', 60], ['Bread 400g', 65], ['Sugar 1kg', 190], ['Cooking oil 1L', 330], ['Eggs, tray', 450], ['Rice 1kg', 180], ['Tea leaves', 95], ['Soap bar', 120]];
  const CLERKS = ['Wanjiru', 'Achieng', 'Kiprop', 'Musa'];
  const PAYS = ['M-Pesa', 'M-Pesa', 'M-Pesa', 'Cash', 'Card'];
  function till() {
    const grid = $('#tillGrid'); if (!grid) return;
    grid.innerHTML = PRODUCTS.map(([n, pr], i) => `<span class="tile" data-i="${i}"><span>${esc(n)}</span><b>${pr}</b></span>`).join('');
    const lines = $('#tillLines'); const totalEl = $('#tillTotal'); const pay = $('#tillPay');
    const state = { no: 1042, today: 48250, sales: 63, counts: { 'Milk 500ml': 14 }, spark: [30, 26, 27, 20, 22, 15, 17, 10, 12, 6, 4] };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let running = false; let visible = true;
    function draw(sale) {
      lines.innerHTML = sale.map((l) => `<li><span>${l.q}× ${esc(l.n)}</span><b>${(l.q * l.p).toLocaleString('en-KE')}</b></li>`).join('');
      totalEl.textContent = P.kes(sale.reduce((s, l) => s + l.q * l.p, 0));
    }
    function sparkPath() {
      const pts = state.spark; const step = 120 / (pts.length - 1);
      $('#tillSpark').setAttribute('d', pts.map((y, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)} ${y}`).join(' '));
    }
    if (P.REDUCED) {
      draw([{ n: 'Unga 2kg', p: 180, q: 1 }, { n: 'Milk 500ml', p: 60, q: 2 }, { n: 'Bread 400g', p: 65, q: 1 }]);
      pay.classList.add('show'); return;
    }
    async function loop() {
      if (running) return; running = true;
      while (visible && !document.hidden) {
        const sale = [];
        $('#tillNo').textContent = '#' + state.no;
        $('#tillClerk').textContent = CLERKS[state.no % CLERKS.length];
        pay.classList.remove('show'); draw(sale);
        const n = 3 + Math.floor(Math.random() * 3);
        for (let k = 0; k < n; k++) {
          await wait(620);
          const i = Math.floor(Math.random() * PRODUCTS.length);
          const [name, price] = PRODUCTS[i];
          const tile = grid.children[i]; tile.classList.remove('hit'); void tile.offsetWidth; tile.classList.add('hit');
          const line = sale.find((l) => l.n === name);
          if (line) line.q += 1; else sale.push({ n: name, p: price, q: 1 });
          state.counts[name] = (state.counts[name] || 0) + 1;
          draw(sale);
          lines.lastElementChild && lines.lastElementChild.classList.add('new');
        }
        await wait(520);
        const total = sale.reduce((s, l) => s + l.q * l.p, 0);
        $('#tillPayText').textContent = PAYS[Math.floor(Math.random() * PAYS.length)] + ' · paid';
        pay.classList.add('show');
        state.today += total; state.sales += 1; state.no += 1;
        state.spark = state.spark.slice(1).concat(Math.max(2, state.spark[state.spark.length - 1] + Math.round(Math.random() * 8 - 5)));
        $('#tillToday').textContent = P.kes(state.today);
        $('#tillSales').textContent = state.sales;
        $('#tillBest').textContent = Object.entries(state.counts).sort((a, b) => b[1] - a[1])[0][0];
        sparkPath();
        await wait(1700);
      }
      running = false;
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) loop(); }).observe($('.till'));
    } else loop();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) loop(); });
  }

  renderAll(); renderIncluded(); P.revealAll(); till();
  document.addEventListener('pth:currency', renderAll);
})();
