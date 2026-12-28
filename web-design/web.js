/* Web design page: package cards, compare table and the deposit calculator.
   Packages and prices come from hosting/assets/catalog.js (PTH_CATALOG.web);
   "Start" puts the package in the shared cart at hosting/cart/, where the
   40% deposit is what's due now. */
(function () {
  'use strict';
  const P = window.PTH;
  const { C, $, $$, esc, icon, money } = P;
  const W = C.web;
  const pct = Math.round(W.deposit * 100);

  const orderUrl = (p) => P.url('cart/?a=add&web=' + encodeURIComponent(p.id));

  function card(p, i) {
    const base = p.after ? W.plans.find((x) => x.id === p.after) : null;
    return `<article class="plan web-plan${p.popular ? ' popular' : ''}${p.wide ? ' plan-wide' : ''}" id="${p.id}" data-reveal style="--d:${((i % 4) * 0.08).toFixed(2)}s">
      ${p.popular ? '<span class="plan-flag">Most popular</span>' : ''}
      <div class="plan-head">
        <div class="plan-top"><span class="plan-tier">${esc(p.audience)}</span><span class="plan-name">${esc(p.label)}</span></div>
        <p class="plan-blurb">${esc(p.blurb)}</p>
        <div class="plan-price"><small>from</small><b>${money(p.price)}</b></div>
        <p class="plan-per">${money(P.webDeposit(p))} deposit to start</p>
        <a class="btn btn-primary btn-block plan-order" href="${orderUrl(p)}"><span>${p.wide ? 'Plan my system' : 'Start my website'}</span>${icon('arrow')}</a>
        <ul class="web-facts">
          <li>${icon('bolt')}<span>Delivery: <b>${esc(p.delivery)}</b></span></li>
          <li>${icon('chat')}<span><b>${esc(p.support)}</b> of support</span></li>
          <li>${icon('globe')}<span>Free domain and hosting for the first year</span></li>
        </ul>
      </div>
      <div class="plan-body">
        ${base ? `<p class="plan-plus">Everything in ${esc(base.label)}, plus:</p>` : ''}
        <ul class="plan-extras">${p.features.map((t) => `<li>${icon('star')}<span>${esc(t)}</span></li>`).join('')}</ul>
        <p class="web-dom">Domain: ${esc(p.domains)}</p>
      </div>
    </article>`;
  }

  function renderPlans() {
    $('#webPlans').innerHTML = W.plans.filter((p) => !p.wide).map(card).join('');
    $('#webSystem').innerHTML = W.plans.filter((p) => p.wide).map(card).join('');
  }

  function renderCompare() {
    const plans = W.plans;
    const cls = (p, extra) => { const c = [p.popular ? 'pop' : '', extra || ''].filter(Boolean).join(' '); return c ? ` class="${c}"` : ''; };
    const yes = `<span class="yes">${icon('check')}<span class="sr">Yes</span></span>`;
    const no = `<span class="no">${icon('cross')}<span class="sr">No</span></span>`;
    const row = (label, cells, rc = '') => `<tr${rc ? ` class="${rc}"` : ''}><th scope="row">${label}</th>${cells.map((x, i) => `<td${cls(plans[i])}>${x}</td>`).join('')}</tr>`;
    const head = `<thead><tr><th scope="col"><span class="cmp-cycle">Starting prices</span></th>${plans.map((p) => `<th scope="col"${cls(p)}><span class="cmp-tier">${esc(p.audience)}</span><span class="cmp-name">${p.label.split(' ').map((w) => `<span>${esc(w)}</span>`).join(' ')}</span></th>`).join('')}</tr></thead>`;
    const rows = [
      row('From', plans.map((p) => `<b class="cmp-price">${money(p.price)}</b>`), 'price-row'),
      row(`${pct}% deposit`, plans.map((p) => money(P.webDeposit(p)))),
      row('Delivery', plans.map((p) => esc(p.delivery))),
      row('Support', plans.map((p) => esc(p.support))),
      row('Free domain and hosting, first year', plans.map(() => yes)),
      ...W.compare.map((r) => row(esc(r.label), plans.map((p) => (r.plans.includes(p.id) ? yes : no)))),
      row('<span class="sr">Order</span>', plans.map((p) => `<a class="btn btn-primary btn-sm" href="${orderUrl(p)}"><span>Start</span></a>`), 'order-row')
    ];
    $('#webCompare').innerHTML = head + `<tbody>${rows.join('')}</tbody>`;
  }

  /* ---------- deposit calculator ---------- */
  const calc = { plan: 'web-shop', parts: 2 };
  function renderCalc() {
    const box = $('#payCalc'); if (!box) return;
    const p = P.webPlan(calc.plan);
    const dep = P.webDeposit(p); const bal = p.price - dep;
    const half = Math.round(bal / 2);
    const steps = calc.parts === 1
      ? [['Deposit, to start', dep, `${pct}%`], ['Balance, at launch', bal, `${100 - pct}%`]]
      : [['Deposit, to start', dep, `${pct}%`], ['First instalment, when you approve the design', half, `${Math.round((100 - pct) / 2)}%`], ['Second instalment, at launch', bal - half, `${100 - pct - Math.round((100 - pct) / 2)}%`]];
    $('#payPlans').innerHTML = W.plans.map((x) => `<button type="button" role="radio" aria-checked="${x.id === calc.plan}" data-pay-plan="${x.id}">${esc(x.label)}</button>`).join('');
    $$('[data-pay-parts]').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.payParts === calc.parts)));
    $('#paySteps').innerHTML = steps.map((s, i) => `<li style="--w:${s[2]}"><span class="ps-n">${i + 1}</span><span class="ps-t">${esc(s[0])}</span><span class="ps-bar"><i></i></span><b>${money(s[1])}</b><small>${s[2]}</small></li>`).join('');
    $('#payTotal').textContent = money(p.price);
    $$('[data-pay-plan]').forEach((b) => b.addEventListener('click', () => { calc.plan = b.dataset.payPlan; renderCalc(); }));
  }
  $$('[data-pay-parts]').forEach((b) => b.addEventListener('click', () => { calc.parts = +b.dataset.payParts; renderCalc(); }));

  function renderFrom() {
    $$('[data-web-from]').forEach((el) => { el.textContent = money(Math.min(...W.plans.map((p) => p.price))); });
  }

  function renderAll() { renderPlans(); renderCompare(); renderCalc(); renderFrom(); P.revealAll(); }

  /* ---------- hero: a site being built ---------- */
  function builder() {
    const el = $('#buildStage'); if (!el || P.REDUCED) return;
    let timer = null; let n = 0;
    const steps = ['wireframe', 'design', 'content', 'live'];
    const step = () => { n = (n + 1) % steps.length; el.dataset.stage = steps[n]; };
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && !timer) timer = setInterval(step, 2200);
      if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    })).observe(el);
  }

  renderAll(); builder();
  document.addEventListener('pth:currency', renderAll);
})();
