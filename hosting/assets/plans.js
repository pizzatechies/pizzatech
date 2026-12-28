/* Pizza Technologies Hosting: the store front (hosting/index.html). */
(function () {
  'use strict';
  const P = window.PTH;
  const { C, $, $$, esc, icon, money } = P;
  let cycleId = P.store.get('pth.cycle', C.defaultCycle);
  if (!C.cycles.some((c) => c.id === cycleId)) cycleId = C.defaultCycle;
  let wordpress = /[?&]wp=1/.test(location.search);

  function specLine(key, v) {
    switch (key) {
      case 'websites': return `<b>${v}</b> ${v === '1' ? 'website' : 'websites'}`;
      case 'storage': return `<b>${v}</b> NVMe SSD storage`;
      case 'bandwidth': return `<b>${v}</b> bandwidth`;
      case 'ram': return `<b>${v}</b> RAM`;
      case 'cpu': return `<b>${v}</b> CPU ${v === '1' ? 'core' : 'cores'}`;
      case 'email': return `<b>${v}</b> email ${v === '1' ? 'account' : 'accounts'}`;
      case 'databases': return `<b>${v}</b> MySQL ${v === '1' ? 'database' : 'databases'}`;
      case 'backups': return `<b>${v}</b> backups`.replace('<b>Daily, kept 30 days</b> backups', '<b>Daily</b> backups, kept 30 days');
      default: return esc(v);
    }
  }
  const orderUrl = (p) => P.url(`cart/?a=add&pid=${p.id}&cycle=${cycleId}${wordpress ? '&wp=1' : ''}`);

  /* ---------- billing period switch ---------- */
  function renderCycles() {
    const box = $('#cycleSwitch'); if (!box) return;
    box.innerHTML = C.cycles.map((c) => `<button type="button" role="radio" aria-checked="${c.id === cycleId}" data-cycle="${c.id}">${esc(c.label)}${c.save ? `<small>save ${Math.round(c.save * 100)}%</small>` : ''}</button>`).join('');
    $$('button', box).forEach((b) => b.addEventListener('click', () => { cycleId = b.dataset.cycle; P.store.set('pth.cycle', cycleId); renderCycles(); renderPlans(); renderCompare(); }));
  }

  /* ---------- plan cards ---------- */
  function planCard(p) {
    const c = P.cycle(cycleId);
    const price = P.planPrice(p, cycleId);
    const monthlyEquivalent = P.perMonth(p, cycleId);
    const fullYear = p.monthly * 12;
    let per = '';
    if (c.months === 1) per = `or ${money(p.yearly)} a year, saving ${money(fullYear - p.yearly)}`;
    else per = `Works out at ${money(monthlyEquivalent)} a month${c.save ? ` · you save ${Math.round(c.save * 100)}%` : ''}`;
    const free = p.freeTlds ? `<li class="plan-free">${icon('globe')}<span><b>Free</b> ${esc(P.orList(p.freeTlds))} domain for the first year</span></li>` : '';
    const specs = free + C.specRows.map((r) => `<li>${icon('check')}<span>${specLine(r.key, p.specs[r.key])}</span></li>`).join('');
    const extras = C.extraRows.filter((r) => p.extras.includes(r.key)).map((r) => `<li>${icon('star')}<span>${esc(r.label)}</span></li>`).join('');
    const wide = p.tier === C.plans.length;
    return `<article class="plan${p.popular ? ' popular' : ''}${wide ? ' plan-wide' : ''}" id="${p.id}" style="--n:${p.tier}" data-reveal>
      ${p.popular ? '<span class="plan-flag">Most popular</span>' : ''}
      <div class="plan-head">
        <div class="plan-top"><span class="plan-tier">Tier ${p.tier}</span><span class="plan-name">${esc(p.name)}</span></div>
        <p class="plan-blurb">${esc(p.blurb)}</p>
        <div class="plan-price"><b data-price>${money(price)}</b><span>${esc(c.short)}</span></div>
        <p class="plan-per">${per}</p>
        <a class="btn btn-primary btn-block plan-order" href="${orderUrl(p)}"><span>Order now</span>${icon('arrow')}</a>
      </div>
      <div class="plan-body">
        <ul class="plan-specs">${specs}</ul>
        ${extras ? `<ul class="plan-extras">${extras}</ul>` : ''}
        <a class="plan-all" href="#included">+ everything in <u>every tier</u></a>
      </div>
    </article>`;
  }
  function renderPlans() {
    const grid = $('#planGrid'); if (!grid) return;
    const wp = wordpress ? `<div class="wp-banner" role="status">${icon('apps')}<p><b>WordPress hosting.</b> Every tier runs WordPress on LiteSpeed with LiteSpeed Cache. Order any tier and we'll install WordPress for you, ready when your account opens.</p><button type="button" class="wp-x" aria-label="Show all hosting">${icon('cross')}</button></div>` : '';
    grid.innerHTML = wp + C.plans.map(planCard).join('');
    const x = $('.wp-x', grid); if (x) x.addEventListener('click', () => { wordpress = false; renderPlans(); });
    P.revealAll(grid);
    const from = $('[data-from-price]'); if (from) from.textContent = money(Math.min(...C.plans.map((p) => p.yearly)));
  }

  /* ---------- the rack in the hero ---------- */
  function renderRack() {
    const ol = $('#rackUnits'); if (!ol) return;
    const max = Math.max(...C.plans.map((p) => parseFloat(p.specs.storage)));
    ol.innerHTML = C.plans.map((p) => `<li><a href="#${p.id}" style="--w:${Math.max(14, Math.round(parseFloat(p.specs.storage) / max * 100))}%;--d:${(p.tier * 0.37).toFixed(2)}s">
      <span class="u-id">T${p.tier}</span><span class="u-name">${esc(p.name)}</span><span class="u-bar"><i></i></span><span class="u-leds"><i></i><i></i></span><span class="u-spec">${esc(p.specs.storage)}</span></a></li>`).join('');
    $$('a', ol).forEach((a) => a.addEventListener('click', () => {
      const card = document.querySelector(a.getAttribute('href'));
      if (card) { card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); }
    }));
  }

  /* ---------- compare table ---------- */
  function renderCompare() {
    const t = $('#compareTable'); if (!t) return;
    const c = P.cycle(cycleId);
    const head = `<thead><tr><th scope="col"><span class="cmp-cycle">Prices: ${esc(c.label.toLowerCase())}</span></th>${C.plans.map((p) => `<th scope="col"${p.popular ? ' class="pop"' : ''}><span class="cmp-tier">Tier ${p.tier}</span><span class="cmp-name">${p.name.split(' ').map((w) => `<span>${esc(w)}</span>`).join(' ')}</span></th>`).join('')}</tr></thead>`;
    const row = (label, cells, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${label}</th>${cells.map((x, i) => `<td${C.plans[i].popular ? ' class="pop"' : ''}>${x}</td>`).join('')}</tr>`;
    const yes = `<span class="yes">${icon('check')}<span class="sr">Yes</span></span>`;
    const no = `<span class="no">${icon('cross')}<span class="sr">No</span></span>`;
    const rows = [
      row('Price', C.plans.map((p) => `<b class="cmp-price">${money(P.planPrice(p, cycleId))}</b><small>${esc(c.short)}</small>`), 'price-row'),
      row('Free domain, first year', C.plans.map((p) => (p.freeTlds ? p.freeTlds.map((t) => `<span class="cmp-tld">${esc(t)}</span>`).join(' ') : no))),
      ...C.specRows.map((r) => row(esc(r.label), C.plans.map((p) => esc(p.specs[r.key])))),
      ...C.extraRows.map((r) => row(esc(r.label), C.plans.map((p) => (p.extras.includes(r.key) ? yes : no)))),
      ...['Free SSL', 'cPanel', 'LiteSpeed + LiteSpeed Cache', 'One-click WordPress', 'Site builder', 'Node.js & Python', 'DDoS protection', '30-day money back'].map((l) => row(esc(l), C.plans.map(() => yes))),
      row('', C.plans.map((p) => `<a class="btn btn-primary btn-sm" href="${orderUrl(p)}"><span>Order</span></a>`), 'order-row')
    ];
    t.innerHTML = head + `<tbody>${rows.join('')}</tbody>`;
  }

  /* ---------- included, domains, add-ons, more ---------- */
  function renderIncluded() {
    const g = $('#includedGrid'); if (!g) return;
    g.innerHTML = C.included.map((f, i) => `<div class="feat" data-reveal style="--d:${(i % 4) * 0.06}s"><span class="feat-ico">${icon(f.icon)}</span><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>`).join('');
  }
  function renderTlds() {
    const chips = $('#heroTlds');
    const pick = ['.co.ke', '.com', '.ke', '.africa'].map(P.tld).filter(Boolean);
    if (chips) chips.innerHTML = pick.map((x) => `<li><a href="${P.url('domains/?tld=' + encodeURIComponent(x.tld))}"><b>${esc(x.tld)}</b> ${money(x.register)}/yr</a></li>`).join('');
    const feat = $('#featuredTlds');
    if (feat) feat.innerHTML = C.tlds.filter((x) => x.featured).map((x) => `<a class="tld-card" href="${P.url('domains/?tld=' + encodeURIComponent(x.tld))}">
      <span class="tld-name">${esc(x.tld)}</span>
      <span class="tld-price"><b>${money(x.register)}</b>/yr</span>
      <span class="tld-renew">Renews at ${money(x.renew)}/yr</span>
      <span class="tld-go">Register ${icon('arrow')}</span></a>`).join('');
  }
  function renderAddons() {
    const g = $('#addonGrid'); if (!g) return;
    const inT7 = (a) => a.id === 'dedicated-ip' || a.id === 'ssl-personal';
    const cat = { ssl: 'lock', backup: 'backup', security: 'shield', monitoring: 'chart', ip: 'server' };
    g.innerHTML = C.addons.map((a, i) => `<div class="addon-card" data-reveal style="--d:${(i % 3) * 0.06}s">
      <span class="feat-ico">${icon(cat[a.category] || 'star')}</span>
      <h3>${esc(a.name)}</h3><p>${esc(a.text)}</p>
      <div class="addon-foot"><b>${money(a.yearly)}</b><span>/yr</span>${inT7(a) ? '<em>Included with Tier 7</em>' : ''}</div></div>`).join('');
  }
  function renderMore() {
    const g = $('#moreGrid'); if (!g || g.dataset.done) return; g.dataset.done = '1';
    const html = C.onRequest.map((s) => s.href
      ? `<a class="more-card" href="${P.url(s.href)}" data-reveal>
      <span class="promo-ico">${icon('server')}</span><div><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></div><span class="more-go">${esc(s.go)} ${icon('arrow')}</span></a>`
      : `<a class="more-card" href="${P.wa(`Hello Pizza Technologies, I'd like a quote for ${s.name.toLowerCase()}.`)}" target="_blank" rel="noopener" data-reveal>
      <span class="promo-ico">${icon('server')}</span><div><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></div><span class="more-go">Ask for a quote ${icon('whatsapp')}</span></a>`).join('');
    g.insertAdjacentHTML('afterbegin', html);
  }

  function renderPrices() { renderPlans(); renderCompare(); renderTlds(); renderAddons(); }

  renderCycles(); renderRack(); renderIncluded(); renderMore(); renderPrices();
  document.addEventListener('pth:currency', renderPrices);
  $$('[data-wordpress]').forEach((a) => a.addEventListener('click', () => { wordpress = true; renderPlans(); }));
})();
