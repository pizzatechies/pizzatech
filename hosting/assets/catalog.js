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
  // Shared tiers include the first year of one domain free (plans[].freeTlds), when the
  // hosting is billed for this many months or more. Renewals are at the normal price.
  freeDomainMonths: 12,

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
      extras: [], freeTlds: ['.co.ke'] },
    { id: 'tier-2', tier: 2, name: 'Pepperoni', blurb: 'A small business site with its own email.', yearly: 5500, monthly: 550,
      specs: { websites: '3', storage: '15 GB', bandwidth: '150 GB', ram: '1 GB', cpu: '1', email: '25', databases: '10', backups: 'Weekly' },
      extras: [], freeTlds: ['.co.ke', '.com'] },
    { id: 'tier-3', tier: 3, name: 'Hawaiian', blurb: 'Growing businesses, churches and schools.', yearly: 6500, monthly: 650,
      specs: { websites: '10', storage: '30 GB', bandwidth: '300 GB', ram: '2 GB', cpu: '2', email: '100', databases: '25', backups: 'Weekly' },
      extras: ['ssh'], freeTlds: ['.co.ke', '.com', '.org'] },
    { id: 'tier-4', tier: 4, name: 'Peri-Peri', blurb: 'Online shops and busy sites, with daily backups.', yearly: 9500, monthly: 950, popular: true,
      specs: { websites: 'Unlimited', storage: '50 GB', bandwidth: '1 TB', ram: '2 GB', cpu: '2', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily' },
      extras: ['ssh'], freeTlds: ['.co.ke', '.com', '.org'] },
    { id: 'tier-5', tier: 5, name: 'Meat Lovers', blurb: 'Agencies and teams running many sites, with staging.', yearly: 12500, monthly: 1250,
      specs: { websites: 'Unlimited', storage: '80 GB', bandwidth: '2 TB', ram: '3 GB', cpu: '3', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily' },
      extras: ['ssh', 'staging'], freeTlds: ['.co.ke', '.com', '.org'] },
    { id: 'tier-6', tier: 6, name: 'Supreme', blurb: 'High-traffic sites and web apps, with priority support.', yearly: 15500, monthly: 1550,
      specs: { websites: 'Unlimited', storage: '120 GB', bandwidth: 'Unmetered', ram: '4 GB', cpu: '4', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily, kept 30 days' },
      extras: ['ssh', 'staging', 'malware', 'priority'], freeTlds: ['.co.ke', '.com', '.org'] },
    { id: 'tier-7', tier: 7, name: 'The Works', blurb: 'Our biggest shared plan: a dedicated IP, premium SSL and the most power for the busiest sites.', yearly: 19500, monthly: 1950,
      specs: { websites: 'Unlimited', storage: '200 GB', bandwidth: 'Unmetered', ram: '6 GB', cpu: '6', email: 'Unlimited', databases: 'Unlimited', backups: 'Daily, kept 30 days' },
      extras: ['ssh', 'staging', 'malware', 'priority', 'ip', 'premiumssl'], freeTlds: ['.co.ke', '.com', '.org'] }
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
    { id: 'vps', name: 'VPS hosting', text: 'Your own cloud server with full root access and WHM/cPanel, from KSh 5,500 a month.', href: 'vps/', go: 'See VPS plans' },
    { id: 'reseller', name: 'Reseller hosting', text: 'Start your own hosting business: 65 to 200 cPanel accounts to sell to your clients, from KSh 3,500 a month.', href: 'reseller/', go: 'See reseller plans' },
    { id: 'dedicated', name: 'Dedicated servers', text: 'A whole machine for big databases, streaming and heavy apps. Choose the parts and we send you a quote.', href: 'dedicated/', go: 'Build your server' }
  ],

  // Reseller hosting (hosting/reseller/): monthly, with a one-time setup fee.
  // The first order pays the setup fee plus the first month.
  reseller: {
    plans: [
      { id: 'res-r1', code: 'R1', name: 'Slice Shop', blurb: 'Start your hosting business with your first clients.', monthly: 3500, setup: 500,
        specs: { ram: '2 GB', storage: '80 GB', accounts: '65' } },
      { id: 'res-r2', code: 'R2', name: 'Pizzeria', blurb: 'More room and more cPanel accounts as your client list grows.', monthly: 4500, setup: 500, popular: true,
        specs: { ram: '3 GB', storage: '120 GB', accounts: '100' } },
      { id: 'res-r3', code: 'R3', name: 'Franchise', blurb: 'For web agencies hosting many client websites.', monthly: 7500, setup: 500,
        specs: { ram: '3 GB', storage: '160 GB', accounts: '150' } },
      { id: 'res-r4', code: 'R4', name: 'Pizza Empire', blurb: 'Our biggest reseller plan, with 200 cPanel accounts.', monthly: 9500, setup: 500,
        specs: { ram: '3 GB', storage: '200 GB', accounts: '200' } }
    ],
    specRows: [
      { key: 'ram', label: 'RAM', before: 'Up to ', after: ' RAM' },
      { key: 'storage', label: 'SSD cloud storage', after: ' SSD cloud storage' },
      { key: 'accounts', label: 'cPanel accounts to sell', after: ' cPanel accounts' }
    ],
    // In every reseller plan
    common: [
      { icon: 'chart', title: 'Unlimited bandwidth', text: 'No traffic caps on your clients\' websites.' },
      { icon: 'backup', title: 'Weekly backups', text: 'Every account is backed up each week.' },
      { icon: 'shield', title: 'DDoS protection', text: 'Network filtering keeps your clients\' sites up when traffic turns hostile.' },
      { icon: 'globe', title: 'Free domain reseller account', text: 'Sell domain names to your clients alongside their hosting.' },
      { icon: 'code', title: 'Node.js and Python', text: 'Fully supported, as well as PHP, for apps as well as websites.' },
      { icon: 'chat', title: 'Support 24/7, all year', text: 'Our team is there for you every day of the year.' }
    ]
  },

  // VPS hosting (hosting/vps/): monthly, with a one-time setup fee.
  vps: {
    plans: [
      { id: 'vps-s', code: 'VPS S', name: 'Stone Oven', blurb: 'Your own cloud server for busy websites, web apps and online shops.', monthly: 5500, setup: 1000,
        specs: { cpu: '4', ram: '8 GB', storage: '200 GB', port: '200 Mbit/s', snapshots: '1' } },
      { id: 'vps-m', code: 'VPS M', name: 'Wood-Fired', blurb: 'Double the memory and storage for heavy apps, big databases and many sites.', monthly: 7500, setup: 1000, popular: true,
        specs: { cpu: '6', ram: '16 GB', storage: '400 GB', port: '400 Mbit/s', snapshots: '2' } }
    ],
    specRows: [
      { key: 'cpu', label: 'CPU cores', after: ' CPU cores' },
      { key: 'ram', label: 'RAM (guaranteed)', after: ' RAM, guaranteed' },
      { key: 'storage', label: '100% SSD disk space', after: ' SSD disk space' },
      { key: 'port', label: 'Network port', after: ' network port' },
      { key: 'snapshots', label: 'Snapshots', after: ' snapshot', plural: 's' }
    ],
    // In every VPS plan
    common: [
      { icon: 'chart', title: 'Unlimited bandwidth', text: 'No traffic caps on your server.' },
      { icon: 'panel', title: 'Full root access with WHM/cPanel', text: 'Run the server your way, with WHM and cPanel ready to use.' },
      { icon: 'shield', title: 'DDoS protection', text: 'Network filtering keeps your server up when traffic turns hostile.' },
      { icon: 'globe', title: '1 IPv4 address and a /64 IPv6 network', text: 'A dedicated IPv4 address, plus a full /64 block of IPv6 addresses.' },
      { icon: 'bolt', title: 'Ready in 4 to 8 hours', text: 'We set up your server within 4 to 8 hours of payment.' },
      { icon: 'lock', title: 'Free basic SSL certificate', text: 'HTTPS for your server from day one.' },
      { icon: 'check', title: '99.9% uptime commitment', text: 'We commit to keeping your server online 99.9% of the time.' },
      { icon: 'chat', title: 'Normal support', text: 'Help from our team on WhatsApp and email.' }
    ],
    // Server management and monitoring (basic), in every VPS plan
    management: ['Support for one server', '24/7 server monitoring and rescue', '15-minute response to alerts', 'Security monitoring', 'Initial system tuning and hardening', 'Regular server updates', 'Backup monitoring and audits', 'Security audits and hardening']
  },

  // Dedicated servers (hosting/dedicated/): sold by quote. The page lets the customer pick
  // each part, then sends the build as a quote request on WhatsApp or by email.
  // def: the option picked when the page opens.
  dedicated: {
    groups: [
      { key: 'use', label: 'What it is for', def: 0, options: ['Websites and online shops', 'Apps and databases', 'Hosting my clients', 'Storage and backups', 'Something else'] },
      { key: 'cpu', label: 'Processor', def: 1, options: ['8 cores', '16 cores', '32 cores', '64 cores', 'Advise me'] },
      { key: 'ram', label: 'Memory (RAM)', def: 1, options: ['32 GB', '64 GB', '128 GB', '256 GB', 'Advise me'] },
      { key: 'storage', label: 'Storage', def: 0, options: ['2 × 1 TB NVMe SSD', '2 × 2 TB NVMe SSD', '4 × 4 TB HDD + 2 × 480 GB SSD', 'Advise me'] },
      { key: 'raid', label: 'RAID', def: 0, options: ['RAID 1 (mirror)', 'RAID 10', 'No RAID', 'Advise me'] },
      { key: 'port', label: 'Network port', def: 0, options: ['1 Gbit/s', '10 Gbit/s'] },
      { key: 'ips', label: 'IPv4 addresses', def: 0, options: ['1', '4', '8', '16'] },
      { key: 'os', label: 'Operating system', def: 0, options: ['Ubuntu Server', 'Debian', 'AlmaLinux', 'Rocky Linux', 'Windows Server', 'Proxmox VE'], note: 'Windows Server licences are quoted separately.' },
      { key: 'panel', label: 'Control panel', def: 0, options: ['None', 'cPanel & WHM', 'Plesk'], note: 'cPanel and Plesk licences are quoted separately.' },
      { key: 'managed', label: 'Management', def: 0, options: ['Managed', 'Unmanaged'], hints: ['We monitor, update and secure it for you', 'Root access only; you run it yourself'] },
      { key: 'billing', label: 'Billing', def: 0, options: ['Monthly', 'Yearly'] }
    ]
  },

  // Web design and development (web-design/). Prices are starting prices: customisations
  // can raise them, and we confirm the final price before work starts. The order takes a
  // 40% deposit; the balance is paid in one or two instalments, as agreed with the client.
  web: {
    deposit: 0.4,
    plans: [
      { id: 'web-startup', name: 'Startup Package', label: 'Startup', audience: 'Startups', price: 35000,
        blurb: 'A professional website for a new business that needs to look right online.',
        delivery: '14 working days', support: '2 months', domains: '.co.ke or .com',
        features: ['Content management system, so you can edit it yourself', 'Responsive design that looks right on phones', 'Your content and images uploaded (you provide them)', 'SSL security', 'Social media links and online forms', 'Business email set up on your domain', 'Analytics dashboard'] },
      { id: 'web-small', name: 'Small Business Package', label: 'Small Business', audience: 'Individuals and SMEs', price: 45000,
        blurb: 'For individuals and SMEs who want to share their business, products and services online.', after: 'web-startup',
        delivery: '21 working days', support: '5 months', domains: '.co.ke, .com, .org or .ac.ke',
        features: ['SEO copywriting for your pages', 'Image optimisation', 'Products or services showcase', 'Stronger security: SSL and a firewall', 'Live chat on your site', 'Basic SEO', 'Submission to search engines'] },
      { id: 'web-shop', name: 'Ecommerce / Company Package', label: 'Ecommerce / Company', audience: 'Online shops and companies', price: 80000, popular: true,
        blurb: 'For shops that sell online and companies promoting their brand.', after: 'web-small',
        delivery: 'from 45 working days', support: '9 months', domains: '.co.ke, .com, .org, .ac.ke, .info, .biz or .net',
        features: ['Online ordering for products or services', 'M-Pesa and PayPal payments', 'Keyword research', 'Product and image photography', 'Social media pages set up for you', 'Standard SEO', 'Google Business Profile set up', 'Listing on local directories'] },
      { id: 'web-corporate', name: 'Corporate / Portal Package', label: 'Corporate / Portal', audience: 'Corporates and organisations', price: 150000,
        blurb: 'For corporates and organisations: custom integrations, several sites or languages, and member portals.', after: 'web-small',
        delivery: 'from 60 working days', support: '1 year', domains: '.co.ke, .com, .org, .ac.ke, .info, .biz or .net',
        features: ['Multisite: one site with sub-sites for branches or countries', 'Multi-language website', 'Customised portal or membership area', 'Custom features and modules', 'Keyword research', 'Product and image photography', 'Social media pages set up for you', 'Standard SEO', 'Google Business Profile set up', 'Listing on local directories'] },
      { id: 'web-system', name: 'Custom System', label: 'Custom System', audience: 'ERP, CRM or LMS', price: 350000, wide: true,
        blurb: 'A system built around how your organisation works: an ERP, a CRM or a learning management system (LMS).',
        delivery: 'agreed after planning', support: '1 year', domains: 'any extension we sell',
        features: ['Planning workshops to map how you work', 'Custom modules for your ERP, CRM or LMS', 'User roles and permissions', 'Dashboards and reports', 'M-Pesa, SMS and email integrations', 'Moving your existing data in', 'Training for your team', 'Hosting on a server sized for it'] }
    ],
    // Compare table rows: true when a package has the feature
    compare: [
      { label: 'Content management system', plans: ['web-startup', 'web-small', 'web-shop', 'web-corporate', 'web-system'] },
      { label: 'Responsive design', plans: ['web-startup', 'web-small', 'web-shop', 'web-corporate', 'web-system'] },
      { label: 'SSL security', plans: ['web-startup', 'web-small', 'web-shop', 'web-corporate', 'web-system'] },
      { label: 'Business email on your domain', plans: ['web-startup', 'web-small', 'web-shop', 'web-corporate', 'web-system'] },
      { label: 'Analytics dashboard', plans: ['web-startup', 'web-small', 'web-shop', 'web-corporate', 'web-system'] },
      { label: 'SEO copywriting', plans: ['web-small', 'web-shop', 'web-corporate'] },
      { label: 'Firewall', plans: ['web-small', 'web-shop', 'web-corporate', 'web-system'] },
      { label: 'Products or services showcase', plans: ['web-small', 'web-shop', 'web-corporate'] },
      { label: 'Search engine submission', plans: ['web-small', 'web-shop', 'web-corporate'] },
      { label: 'Keyword research and standard SEO', plans: ['web-shop', 'web-corporate'] },
      { label: 'Google Business Profile', plans: ['web-shop', 'web-corporate'] },
      { label: 'Online ordering', plans: ['web-shop'] },
      { label: 'M-Pesa and PayPal payments', plans: ['web-shop', 'web-system'] },
      { label: 'Multisite and multi-language', plans: ['web-corporate'] },
      { label: 'Custom features and modules', plans: ['web-corporate', 'web-system'] },
      { label: 'User roles, dashboards and reports', plans: ['web-system'] }
    ]
  },

  // Pizza POS: a point of sale that runs on the shop's own computer, billed monthly (pos/ page). `setup` is a
  // one-time fee; the first order pays setup plus the first month.
  pos: {
    plans: [
      { id: 'pos-starter', name: 'Small Business Starter', audience: 'Small business', label: 'Starter', kind: 'business',
        blurb: 'One shop, warehouse or outlet getting started: sell, manage stock and keep every customer and purchase on record.',
        monthly: 2500, setup: 5000,
        specs: { locations: '1', users: '2', products: '250', registers: '1+', customers: 'Unlimited', purchases: 'Unlimited', sales: 'Unlimited' } },
      { id: 'pos-advanced', name: 'Medium Business Advanced', audience: 'Medium business', label: 'Advanced', kind: 'business', popular: true,
        blurb: 'Up to three locations and eight users, with room for 1,500 products.',
        monthly: 3500, setup: 5000,
        specs: { locations: '3', users: '8', products: '1,500', registers: '1+', customers: 'Unlimited', purchases: 'Unlimited', sales: 'Unlimited' } },
      { id: 'pos-super', name: 'Super Advanced Business', audience: 'Growing business', label: 'Super Advanced', kind: 'business',
        blurb: 'No limits: unlimited locations, users, products and registers for a growing business.',
        monthly: 6500, setup: 5000,
        specs: { locations: 'Unlimited', users: 'Unlimited', products: 'Unlimited', registers: 'Unlimited', customers: 'Unlimited', purchases: 'Unlimited', sales: 'Unlimited' } },
      { id: 'pos-restaurant', name: 'Small Biz Restaurant POS', audience: 'Small biz restaurant', label: 'Restaurant POS', kind: 'restaurant',
        blurb: 'For cafés, hotels and eateries that take orders at the counter: a cashier POS with stock, purchases, expenses and full reports.',
        monthly: 2000, setup: 15000,
        specs: { users: '8', products: 'Up to 500' },
        modules: ['POS for the cashier', 'Stock management', 'Purchases', 'Expenses', 'Customers', 'Full reports', 'Users and permissions'] }
    ],
    // Card lines and compare-table rows. A plan without a value shows "Ask us" in the table.
    specRows: [
      { key: 'locations', label: 'Locations (shops, warehouses or outlets)', one: 'location: a shop, warehouse or outlet', many: 'locations, each with its own Pizza POS' },
      { key: 'users', label: 'Users', one: 'user', many: 'users' },
      { key: 'products', label: 'Products', one: 'product', many: 'products' },
      { key: 'registers', label: 'Registers (tills)', one: 'register', many: 'registers' },
      { key: 'customers', label: 'Customers', one: 'customer', many: 'customers', restaurant: 'Customer module' },
      { key: 'purchases', label: 'Purchases', one: 'purchase', many: 'purchases', restaurant: 'Purchases module' },
      { key: 'sales', label: 'Sales', one: 'sale', many: 'sales', restaurant: 'POS for the cashier' }
    ],
    included: [
      { icon: 'pos', title: 'POS for the cashier', text: 'Scan with a barcode scanner, search or tap. Handles weighed items, discounts, held sales, split payments and refunds.' },
      { icon: 'bolt', title: 'Sells without internet', text: "It runs on your shop's own computer, so the queue keeps moving when the connection drops." },
      { icon: 'box', title: 'Stock management', text: 'Every sale and purchase updates your stock, so you know what is on the shelf.' },
      { icon: 'receipt', title: 'Purchases', text: 'Record each delivery from a supplier and what it cost you.' },
      { icon: 'doc', title: 'Expenses', text: 'Track rent, wages and other running costs next to your sales.' },
      { icon: 'users', title: 'Customers', text: "Keep each customer's contacts, points and what they owe you on account." },
      { icon: 'star', title: 'Customer points', text: 'Give points on every sale, or connect a points system you already use if it has an API.' },
      { icon: 'chart', title: 'Full reports', text: 'Sales, tax, costs, expenses and profit for any day, week or month, with files for your spreadsheet.' },
      { icon: 'lock', title: 'Users and permissions', text: 'Every staff member gets their own login, and you choose what each one can see and do.' },
      { icon: 'store', title: 'Several tills', text: 'Tills share the same products and stock. If the link between them drops, each keeps selling and catches up later.' },
      { icon: 'layout', title: "Your shop's look", text: 'Your logo, colours, words, taxes and receipt. The till works in English, Kiswahili and four more languages.' },
      { icon: 'chat', title: 'Setup, training and support', text: 'We set it up with your products, train your team and help on WhatsApp.' }
    ]
  }
};
