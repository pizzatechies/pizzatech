/* =========================================================
   Pizza Technologies Hosting: everything the store sells.
   Edit prices, plans, add-ons and domain extensions here; every
   page (plans, compare table, domains, cart, checkout) reads this file.
   All prices are in Kenya shillings (KES).
   ========================================================= */
window.PTH_CATALOG = {
  contact: {
    whatsapp: '254184585411',               // international format, no +
    email: 'pizzatechnologies254@gmail.com'
  },

  // Billing cycles for hosting. `months` sets the price from the plan's
  // yearly price; `save` is the discount on that, as a fraction.
  cycles: [
    { id: 'monthly', label: 'Monthly', short: '/mo', months: 1 },
    { id: 'annually', label: '1 year', short: '/yr', months: 12 },
    { id: 'biennially', label: '2 years', short: '/2 yrs', months: 24, save: 0.10 },
    { id: 'triennially', label: '3 years', short: '/3 yrs', months: 36, save: 0.15 }
  ],
  defaultCycle: 'annually',

  // Prices shown in other currencies are estimates; every invoice is in KES.
  currencies: [
    { code: 'KES', symbol: 'KSh ', rate: 1 },
    { code: 'USD', symbol: '$', rate: 129 },
    { code: 'EUR', symbol: '€', rate: 151 },
    { code: 'GBP', symbol: '£', rate: 173 }
  ],

  // The seven tiers, named after pizzas from the plainest slice to the most loaded.
  // `yearly` is the price for one year; `monthly` is the
  // price when paying month by month. Specs feed the cards and the compare table.
  plans: [
    { id: 'tier-1', tier: 1, name: 'Margherita', blurb: 'Your first website, a landing page or a portfolio.', yearly: 3500, monthly: 350,
      specs: { websites: '1', storage: '5 GB', bandwidth: '50 GB', ram: '1 GB', cpu: '1', email: '5', databases: '2', backups: 'Weekly' },
      extras: [] },
    { id: 'tier-2', tier: 2, name: 'Pepperoni', blurb: 'A small business site with its own email.', yearly: 5500, monthly: 550,
      specs: { websites: '3', storage: '15 GB', bandwidth: '150 GB', ram: '1 GB', cpu: '1', email: '25', databases: '10', backups: 'Weekly' },
      extras: [] },
    { id: 'tier-3', tier: 3, name: 'Hawaiian', blurb: 'Growing businesses, churches and schools.', yearly: 6500, monthly: 650,
      specs: { websites: '10', storage: '30 GB', bandwidth: '300 GB', ram: '2 GB', cpu: '2', email: '100', databases: '25', backups: 'Weekly' },
      extras: ['ssh'] },
    { id: 'tier-4', tier: 4, name: 'Peri-Peri', blurb: 'Online shops and busy sites, with daily backups.', yearly: 9500, monthly: 950, popular: true,
      specs: { websites: 'Unlimited', storage: '50 GB', bandwidth: '1 TB', ram: '2 GB', cpu: '2', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily' },
      extras: ['ssh'] },
    { id: 'tier-5', tier: 5, name: 'Meat Lovers', blurb: 'Agencies and teams running many sites, with staging.', yearly: 12500, monthly: 1250,
      specs: { websites: 'Unlimited', storage: '80 GB', bandwidth: '2 TB', ram: '3 GB', cpu: '3', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily' },
      extras: ['ssh', 'staging'] },
    { id: 'tier-6', tier: 6, name: 'Supreme', blurb: 'High-traffic sites and web apps, with priority support.', yearly: 15500, monthly: 1550,
      specs: { websites: 'Unlimited', storage: '120 GB', bandwidth: 'Unmetered', ram: '4 GB', cpu: '4', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily, kept 30 days' },
      extras: ['ssh', 'staging', 'malware', 'priority'] },
    { id: 'tier-7', tier: 7, name: 'The Works', blurb: 'Our biggest shared plan: a dedicated IP, premium SSL and the most power for the busiest sites.', yearly: 19500, monthly: 1950,
      specs: { websites: 'Unlimited', storage: '200 GB', bandwidth: 'Unmetered', ram: '6 GB', cpu: '6', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily, kept 30 days' },
      extras: ['ssh', 'staging', 'malware', 'priority', 'ip', 'premiumssl'] }
  ],

  // Rows of the compare table and the spec lines on each card.
  specRows: [
    { key: 'websites', label: 'Websites' },
    { key: 'storage', label: 'NVMe SSD storage' },
    { key: 'bandwidth', label: 'Monthly bandwidth' },
    { key: 'ram', label: 'RAM' },
    { key: 'cpu', label: 'CPU cores' },
    { key: 'email', label: 'Email accounts' },
    { key: 'databases', label: 'MySQL databases' },
    { key: 'backups', label: 'Backups' }
  ],
  extraRows: [
    { key: 'ssh', label: 'SSH access' },
    { key: 'staging', label: 'Staging site' },
    { key: 'malware', label: 'Malware scanning' },
    { key: 'priority', label: 'Priority support' },
    { key: 'ip', label: 'Dedicated IP address' },
    { key: 'premiumssl', label: 'Premium SSL certificate' }
  ],

  // What every tier includes.
  included: [
    { icon: 'bolt', title: 'LiteSpeed web server', text: 'Pages load fast, with LiteSpeed Cache for WordPress built in.' },
    { icon: 'panel', title: 'cPanel', text: 'The control panel most of the web uses, for files, email, databases and domains.' },
    { icon: 'lock', title: 'Free SSL', text: 'Every domain gets a certificate and HTTPS, renewed for you.' },
    { icon: 'apps', title: 'Softaculous', text: 'Install WordPress, Joomla, Moodle and 400 more apps in one click.' },
    { icon: 'layout', title: 'Site builder', text: 'Drag-and-drop pages with ready-made templates, no code needed.' },
    { icon: 'backup', title: 'JetBackup restores', text: 'Bring back a file, an email or a whole site from a backup yourself.' },
    { icon: 'shield', title: 'DDoS protection', text: 'Network filtering keeps your site up when traffic turns hostile.' },
    { icon: 'code', title: 'Node.js, Python and PHP 8', text: 'Run Node.js and Python apps, and pick your PHP version per site.' },
    { icon: 'mail', title: 'Email on your domain', text: 'you@yourbusiness.co.ke with webmail, spam filtering and phone setup.' },
    { icon: 'chart', title: 'Marketing tools', text: 'Visitor stats, search-engine tools and email newsletters.' },
    { icon: 'chat', title: 'Help on WhatsApp', text: 'Real people help you on WhatsApp, by phone and by email.' },
    { icon: 'refund', title: '30-day money back', text: 'Not happy in your first 30 days? Ask for your hosting fee back.' }
  ],

  // Optional extras offered with a plan in the cart. Billed yearly.
  addons: [
    { id: 'ssl-personal', name: 'Premium SSL (Personal)', text: 'A paid domain-validated certificate with a site seal and warranty.', yearly: 2500, category: 'ssl' },
    { id: 'ssl-business', name: 'Premium SSL (E-commerce)', text: 'An organisation-validated certificate that shows your company name, for shops and payments.', yearly: 7500, category: 'ssl' },
    { id: 'backup', name: 'Website backup', text: 'Daily off-site backups kept for 90 days, restored on request.', yearly: 1200, category: 'backup' },
    { id: 'security', name: 'Website security', text: 'Daily malware scans, a web application firewall and cleanup if you are hacked.', yearly: 2400, category: 'security' },
    { id: 'monitoring', name: 'Site & server monitoring', text: 'We check your site every minute and alert you by SMS and email if it goes down.', yearly: 1200, category: 'monitoring' },
    { id: 'dedicated-ip', name: 'Dedicated IP address', text: 'Your own IP address for your site and email. Included with Tier 7.', yearly: 3600, category: 'ip' }
  ],

  // Domain extensions. Prices are per year: register (first year), transfer, renew.
  // Badges: 'hot', 'new' or 'sale'. `docs` = needs documents before registration.
  tldCategories: [
    { id: 'popular', label: 'Popular' },
    { id: 'kenya', label: 'Kenya' },
    { id: 'business', label: 'Business' },
    { id: 'technology', label: 'Technology' },
    { id: 'geographic', label: 'Geographic' },
    { id: 'education', label: 'Education' },
    { id: 'money', label: 'Money & finance' },
    { id: 'services', label: 'Services' },
    { id: 'novelty', label: 'Novelty' }
  ],
  tlds: [
    { tld: '.co.ke', register: 1200, transfer: 1200, renew: 1200, badge: 'hot', cats: ['popular', 'kenya', 'geographic'], featured: true },
    { tld: '.com', register: 1600, transfer: 1400, renew: 1800, badge: 'hot', cats: ['popular', 'business'], featured: true },
    { tld: '.ke', register: 3500, transfer: 3500, renew: 3500, badge: 'new', cats: ['popular', 'kenya', 'geographic'] },
    { tld: '.africa', register: 2400, transfer: 2400, renew: 2400, cats: ['popular', 'geographic'] },
    { tld: '.net', register: 1900, transfer: 1900, renew: 1900, cats: ['popular', 'technology'] },
    { tld: '.org', register: 1900, transfer: 1900, renew: 1900, cats: ['popular', 'services'] },
    { tld: '.or.ke', register: 1200, transfer: 1200, renew: 1200, cats: ['kenya'], note: 'For registered NGOs and non-profits' },
    { tld: '.ne.ke', register: 1200, transfer: 1200, renew: 1200, cats: ['kenya', 'technology'] },
    { tld: '.me.ke', register: 1200, transfer: 1200, renew: 1200, cats: ['kenya', 'novelty'] },
    { tld: '.info.ke', register: 1200, transfer: 1200, renew: 1200, cats: ['kenya'] },
    { tld: '.mobi.ke', register: 1200, transfer: 1200, renew: 1200, cats: ['kenya', 'technology'] },
    { tld: '.ac.ke', register: 1200, transfer: 1200, renew: 1200, cats: ['kenya', 'education'], docs: true, note: 'For colleges and universities; needs proof of registration' },
    { tld: '.sc.ke', register: 1200, transfer: 1200, renew: 1200, cats: ['kenya', 'education'], docs: true, note: 'For schools; needs proof of registration' },
    { tld: '.co', register: 3900, transfer: 3900, renew: 3900, cats: ['business'] },
    { tld: '.biz', register: 2300, transfer: 2300, renew: 2300, cats: ['business'] },
    { tld: '.company', register: 1800, transfer: 2600, renew: 2600, cats: ['business'] },
    { tld: '.shop', register: 1500, transfer: 5000, renew: 5000, badge: 'sale', cats: ['business'] },
    { tld: '.store', register: 1000, transfer: 7000, renew: 7000, badge: 'sale', cats: ['business'] },
    { tld: '.agency', register: 3000, transfer: 3000, renew: 3000, cats: ['business', 'services'] },
    { tld: '.io', register: 7500, transfer: 7500, renew: 7500, cats: ['technology'] },
    { tld: '.dev', register: 2400, transfer: 2400, renew: 2400, cats: ['technology'] },
    { tld: '.app', register: 2600, transfer: 2600, renew: 2600, cats: ['technology'] },
    { tld: '.tech', register: 1200, transfer: 7500, renew: 7500, badge: 'sale', cats: ['technology'] },
    { tld: '.cloud', register: 1500, transfer: 3500, renew: 3500, cats: ['technology'] },
    { tld: '.xyz', register: 500, transfer: 2000, renew: 2000, badge: 'sale', cats: ['popular', 'novelty'] },
    { tld: '.online', register: 600, transfer: 4800, renew: 4800, badge: 'sale', cats: ['business', 'novelty'] },
    { tld: '.site', register: 600, transfer: 4500, renew: 4500, cats: ['novelty'] },
    { tld: '.info', register: 900, transfer: 3600, renew: 3600, cats: ['services'] },
    { tld: '.academy', register: 4500, transfer: 4500, renew: 4500, cats: ['education'] },
    { tld: '.school', register: 4500, transfer: 4500, renew: 4500, cats: ['education'] },
    { tld: '.money', register: 4500, transfer: 4500, renew: 4500, cats: ['money'] },
    { tld: '.finance', register: 6500, transfer: 6500, renew: 6500, cats: ['money'] },
    { tld: '.services', register: 4500, transfer: 4500, renew: 4500, cats: ['services'] },
    { tld: '.consulting', register: 4500, transfer: 4500, renew: 4500, cats: ['services'] },
    { tld: '.me', register: 2600, transfer: 2600, renew: 2600, badge: 'hot', cats: ['novelty'] },
    { tld: '.blog', register: 3500, transfer: 3500, renew: 3500, badge: 'new', cats: ['novelty'] },
    { tld: '.pizza', register: 7000, transfer: 7000, renew: 7000, cats: ['novelty'] }
  ],
  // Extensions checked as suggestions when someone searches a name.
  suggest: ['.co.ke', '.com', '.ke', '.africa', '.net', '.org', '.co', '.online', '.store', '.tech'],

  // Other services in the store, sold by quote.
  onRequest: [
    { id: 'vps', name: 'VPS hosting', text: 'Your own virtual server with root access, sized to your app.' },
    { id: 'reseller', name: 'Reseller hosting', text: 'Sell hosting under your own brand with WHM and cPanel accounts.' },
    { id: 'dedicated', name: 'Dedicated servers', text: 'A whole machine for big databases, streaming and heavy apps.' }
  ],

  // Pizza POS: an online point of sale, billed monthly (pos/ page). `setup` is a
  // one-time fee; the first order pays setup plus the first month.
  pos: {
    plans: [
      { id: 'pos-starter', name: 'Small Business Starter', audience: 'Small business', label: 'Starter', kind: 'business',
        blurb: 'One shop moving off the exercise book: sell fast, print receipts and always know your stock.',
        monthly: 2500, setup: 5000,
        specs: { shops: '1', staff: '3', products: 'Up to 500', devices: '2' } },
      { id: 'pos-advanced', name: 'Medium Business Advanced', audience: 'Medium business', label: 'Advanced', kind: 'business', popular: true,
        blurb: 'Busy shops and a second branch: credit customers, suppliers, promotions and real profit numbers.',
        monthly: 3500, setup: 5000,
        specs: { shops: '2', staff: '10', products: 'Unlimited', devices: '5' } },
      { id: 'pos-super', name: 'Super Advanced Business', audience: 'Growing business', label: 'Super Advanced', kind: 'business',
        blurb: 'Several branches run from one dashboard, with stock transfers, loyalty points and staff roles.',
        monthly: 6500, setup: 5000,
        specs: { shops: 'Up to 5', staff: 'Unlimited', products: 'Unlimited', devices: 'Unlimited' } },
      { id: 'pos-restaurant', name: 'Small Biz Restaurant POS', audience: 'Small biz restaurant', label: 'Restaurant POS', kind: 'restaurant',
        blurb: 'Cafés, hotels and eateries: take orders by table, send them to the kitchen and split the bill.',
        monthly: 2000, setup: 15000,
        specs: { shops: '1', staff: '5', products: 'Unlimited', devices: '3' } }
    ],
    specRows: [
      { key: 'shops', label: 'Shops or branches', one: 'shop', many: 'shops or branches' },
      { key: 'staff', label: 'Staff logins', one: 'staff login', many: 'staff logins' },
      { key: 'products', label: 'Products or menu items', one: 'product', many: 'products', restaurant: 'menu items' },
      { key: 'devices', label: 'Devices selling at once', one: 'device selling at once', many: 'devices selling at once' }
    ],
    // What each plan adds. `plans` lists the plans that have it.
    features: [
      { id: 'barcode', label: 'Barcode scanning', plans: ['pos-starter', 'pos-advanced', 'pos-super'] },
      { id: 'customers', label: 'Customer accounts and credit sales', plans: ['pos-advanced', 'pos-super'] },
      { id: 'suppliers', label: 'Suppliers and purchase orders', plans: ['pos-advanced', 'pos-super'] },
      { id: 'discounts', label: 'Discounts and promotions', plans: ['pos-advanced', 'pos-super', 'pos-restaurant'] },
      { id: 'profit', label: 'Profit and expense reports', plans: ['pos-advanced', 'pos-super'] },
      { id: 'exports', label: 'Excel exports for your accountant', plans: ['pos-advanced', 'pos-super'] },
      { id: 'transfers', label: 'Stock transfers between branches', plans: ['pos-super'] },
      { id: 'dashboard', label: 'Owner dashboard across all branches', plans: ['pos-super'] },
      { id: 'loyalty', label: 'Customer loyalty points', plans: ['pos-super'] },
      { id: 'roles', label: 'Custom staff roles and permissions', plans: ['pos-super'] },
      { id: 'priority', label: 'Priority support', plans: ['pos-super'] },
      { id: 'tables', label: 'Orders by table', plans: ['pos-restaurant'] },
      { id: 'kitchen', label: 'Order tickets sent to the kitchen', plans: ['pos-restaurant'] },
      { id: 'split', label: 'Split bills', plans: ['pos-restaurant'] },
      { id: 'modifiers', label: 'Menu extras, like "no onions"', plans: ['pos-restaurant'] },
      { id: 'takeaway', label: 'Takeaway and delivery orders', plans: ['pos-restaurant'] }
    ],
    included: [
      { icon: 'pos', title: 'Sell from any device', text: 'Runs in the browser on a laptop, tablet or Android phone. No special till needed.' },
      { icon: 'receipt', title: 'Cash, M-Pesa and card', text: 'Record every payment type at the counter and see how much came in each way.' },
      { icon: 'box', title: 'Stock that counts itself', text: 'Every sale updates your stock, and you get a warning before something runs out.' },
      { icon: 'chart', title: 'Today\'s sales on your phone', text: 'Check sales, best sellers and who sold what, from anywhere, any time.' },
      { icon: 'printer', title: 'Printed or digital receipts', text: 'Print on a receipt printer, or send the receipt to the customer\'s phone.' },
      { icon: 'users', title: 'A login for every cashier', text: 'Each staff member signs in with their own PIN, so every sale has a name on it.' },
      { icon: 'backup', title: 'Cloud backups', text: 'Your sales and stock are saved online, so a broken laptop doesn\'t lose your records.' },
      { icon: 'chat', title: 'Setup, training and support', text: 'We load your products, train your team and answer on WhatsApp when you need us.' }
    ]
  }
};
