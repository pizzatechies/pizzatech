# Pizza Technologies — company website

An animated, immersive single-page website and portfolio for **Pizza Technologies**, a pan-African software studio and academy for cyber security and coding, founded by **Keith Baraka Kaunda**.

There's no build step and no framework. It's plain HTML, CSS and vanilla JavaScript, and every illustration is hand-built SVG or canvas, so it loads fast and deploys to any static host.

## What's on the page

| Section | What it does |
| --- | --- |
| **Preloader** | The logo draws itself (ring, orbiting dots, slice, wordmark) while a terminal "bakes" the site |
| **Hero** | Code-rain canvas, a procedural *circuit pizza* with electrons flowing along its traces, a slice that pulls away with cheese strings, 3D-orbiting tech tags and mouse parallax |
| **Studio** | A manifesto that lights up word by word as you scroll, plus animated counters |
| **The Kitchen** | Four live engineering workstations over an animated circuit board. Each has an IDE typing real code for our products plus a live tool panel: browser preview with performance scores, Go test runner with a traffic graph, Lugha Zetu on a device emulator, and an AI training chart with GPU telemetry |
| **Live Build** | An IDE types a component tree while a phone assembles the matching UI piece by piece, then deploys with confetti. It alternates between Aurex and Lugha Zetu |
| **The Menu** | Services as 3D-tilt cards with animated icons and rotating gradient borders |
| **Academy** | The 3-month coding bootcamp (11 Jan – 1 Apr 2027, KSh 10,000: web development and cyber security, with its video ad and a downloadable poster in `assets/media/`), cyber security and coding training tracks, with a live *cyber range*: a shield blocks incoming attacks while a threat log streams |
| **The Book** | A 3D rotating book of *The Silicon Savannah Fortress: Where African Innovation Meets Digital Security* by Keith Baraka Kaunda, on a circuit-board backdrop |
| **Systems** | A live architecture diagram with request packets flowing between services, plus metrics, a sparkline and logs |
| **The Recipe** | A pizza that assembles itself layer by layer as you scroll through the six-step process |
| **Reach** | A draggable dotted globe with Africa lit up and data arcs to cities worldwide |
| **Portfolio** | Websites (Y-HUB NetworX, Leadership & Team Essentials, Ke Vi Collection, Nuvoré Perfume and Life Source Church Kenya live, Glow by Wanji in development) with real screenshots, six published games (Blockaroni, Civitas, Sandstride Racer, Pizza Stack and Tennis Mayhem as APKs hosted on this site; Cloudy Park Untamed, a Windows game, on itch.io), three featured products with live previews (TenantFlex, Aurex and Amber), and a link to the App Store for every website, game and system |
| **Order** | A pizza-order-style contact form with an animated Order → Plan → Build → Ship pipeline. It hands the enquiry to the visitor's email app |

All animation pauses when it's offscreen. `prefers-reduced-motion` is respected. The layout works from 320px phones up to large desktops.

## App Store page

[`apps/`](apps/) is the **App Store** at <https://pizzatechnologies.dpdns.org/apps/>: every app, platform and system we've built or are building, with search, filters and a page for each app. It's linked from the main menu, the portfolio and the footer. To add or update an app, edit [`apps/data/apps.json`](apps/data/apps.json), then run `node apps/scripts/build-pages.mjs`; see [`apps/README.md`](apps/README.md).

[`apps/boma/`](apps/boma/) is the live demo of **Boma**, our smart home AI. It runs in the visitor's browser and needs no server. It is built from the [`automation`](https://github.com/pizzatechies/automation) repository, so don't edit it here: change it there, then run `python scripts/build_demo.py ../pizzatech/apps/boma`.

## Hosting store

[`hosting/`](hosting/) is **Pizza Hosting** at <https://pizzatechnologies.dpdns.org/hosting/>: seven shared-hosting tiers named after pizzas (Margherita to The Works), domain registration and transfer with a live availability check, add-ons, and a cart and checkout. There is no payment on the site: the checkout sends the order to us on WhatsApp or by email, and we reply with an invoice.

Prices, plan specs, add-ons, domain extensions, billing periods and exchange rates all live in [`hosting/assets/catalog.js`](hosting/assets/catalog.js). Change them there and every page, the compare table and the cart update. Prices are in Kenya shillings; other currencies are estimates.

Each shared tier lists the domain extensions it includes free for the first year in `freeTlds`. The free year applies to a new registration made with the plan, on yearly billing or longer (`freeDomainMonths`), and the cart prices it automatically.

| Page | What it is |
|---|---|
| `hosting/` | The store: plans, compare table, what's included, domains, add-ons, help |
| `hosting/domains/` | Register or transfer a domain, plus the full price list |
| `hosting/reseller/` | Reseller hosting R1 to R4: monthly plans with a one-time setup fee |
| `hosting/vps/` | VPS hosting S and M: monthly plans with a one-time setup fee |
| `hosting/dedicated/` | Dedicated servers: choose the parts and request a quote on WhatsApp or by email (no prices) |
| `hosting/cart/` | Configure a plan, review the cart, check out and send the order |

Reseller and VPS plans are the `reseller` and `vps` sections of `catalog.js`. Ordering one opens the same configure step as shared hosting (`hosting/cart/?a=add&pid=res-r1`), and the first payment is the setup fee plus the first month.

Dedicated servers are sold by quote. The parts on offer are the `dedicated` section of `catalog.js`; `assets/dedicated.js` turns the customer's choices into a quote request (`PTQ-YYMMDD-XXXX`) and doesn't add anything to the cart.

## Pizza POS

[`pos/`](pos/) is **Pizza POS** at <https://pizzatechnologies.dpdns.org/pos/>, a point of sale that runs on the shop's own computer, with four monthly plans: Small Business Starter, Medium Business Advanced, Super Advanced Business and the Small Biz Restaurant POS. Each has a one-time setup fee. "Get started" puts the plan in the same cart as hosting (`hosting/cart/?a=add&pos=pos-starter`), so the first order pays the setup fee and the first month, and the order is sent on WhatsApp or by email.

Plan prices, setup fees, limits and features are in the `pos` section of [`hosting/assets/catalog.js`](hosting/assets/catalog.js).

The app itself is in the `POS` repository. The pictures in `pos/img/` are screenshots of it with sample products; `phone-ojo.webp` is [Ojo Sentinels](https://ojosentinels.dpdns.org) on its Basic plan, showing alerts raised by sample sales in the connected app. The page calls the connection the "Sentinels extension". What each Ojo Sentinels plan includes, in the `#ojo` section and the Help answers, has to match its own pricing page. When the app gains something the page says it can't do (live eTIMS receipts, its own reports from home, stock across locations, tables and kitchen orders), update the Help answers in `pos/index.html`.

## New Year greeting

Until the end of 13 January 2027 (Nairobi time) the home page opens with a New Year greeting: a countdown to midnight, gold fireworks and the 2027 card to download (`assets/media/happy-new-year-2027.jpg`). The date check is the small script in the `<head>` of `index.html`; after that date the page goes back to its normal look by itself, even for someone who has it open. Add `?newyear=1` or `?newyear=0` to the address to preview either look. The greeting lives in `assets/css/newyear.css` and `assets/js/newyear.js` and can be deleted along with the `#newyear` section once it's over.

## Website design

[`web-design/`](web-design/) sells five website packages, from Startup to a custom ERP, CRM or LMS system. Prices are starting prices, and customisations can raise them. "Start" puts the package in the shared cart (`hosting/cart/?a=add&web=web-startup`). The amount due now is a 40% deposit, and the order notes that the balance is paid in one or two instalments. Packages, features and the deposit share are in the `web` section of [`hosting/assets/catalog.js`](hosting/assets/catalog.js).

## Search engines

- **Titles, descriptions and link previews**: every page has its own, with a 1200×630 preview image (`assets/img/og.jpg` for the home page).
- **Structured data** (JSON-LD) tells Google who we are (organisation, academy, founder, book) and what each app is (game, app or website).
- **A real page for every app** at `apps/app/<id>/`, built from the catalogue by `apps/scripts/build-pages.mjs`, which also writes [`sitemap.xml`](sitemap.xml).
- [`robots.txt`](robots.txt) points search engines to the sitemap, and [`404.html`](404.html) is the page for broken links.
- **IndexNow**: after every push to the live branch, [`.github/workflows/indexnow.yml`](.github/workflows/indexnow.yml) waits for Pages to publish, then sends the pages that changed to Bing, Yandex and the other IndexNow engines, so they are recrawled within hours. The key is in `ef72514881caef073ba6ba1f937a7ce8.txt` at the root and in `.github/indexnow.mjs`. Keep both. Add any new hand-made page to `SITE_PAGES` in `apps/scripts/build-pages.mjs` so it is in the sitemap. To send every page, use **Run workflow** on the action.

After a launch, submit `https://pizzatechnologies.dpdns.org/sitemap.xml` in Google Search Console and Bing Webmaster Tools, and turn on **Enforce HTTPS** in the repository's Settings → Pages.

## Run it locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly from disk also works.

## Configure

Edit the values at the top of `assets/js/core.js`:

```js
const CONFIG = {
  CONTACT_EMAIL: 'pizzatechnologies254@gmail.com', // where order tickets & enquiries go
  BOOK_URL: 'https://www.amazon.com/dp/B0H7SQXK4H', // Amazon page for "The Silicon Savannah Fortress"
  GAME_LINKS: { blockaroni: '…', civitas: '…', sandstrideRacer: '…', pizzaStack: '…', tennisMayhem: '…', cloudyPark: '…' }, // APKs in downloads/ or itch.io pages
};
```

- `CONTACT_EMAIL` receives order tickets. The WhatsApp number lives in the `wa.me` links in `index.html`.
- "Get your copy" opens `BOOK_URL` (the Amazon listing) in a new tab. If it's left empty, the button opens an email request instead.
- A **Play now** button appears on each game card once its link is set.

## Things to personalise

- **Social links** in the footer point to `#`. Add your GitHub, LinkedIn, X and Instagram URLs in `index.html`.
- **Websites, projects and games**: edit the `.site`, `.project` and `.game` cards in `index.html`. Website thumbnails and game screenshots live in `assets/img/work/`. Each game's download button uses its link in `GAME_LINKS` (the link in `index.html` is the fallback).
- **APK downloads**: Android builds we host ourselves live in [`downloads/`](downloads/) (`sandstride-racer.apk`, `pizza-stack.apk`, `tennis-mayhem.apk`, `civitas.apk`, `lugha-zetu.apk`, `ecclesia-connect.apk` and `lifesource.apk`) and are served at `https://pizzatechnologies.dpdns.org/downloads/<file>.apk`. To ship an update, replace the file under the same name, then update the version, size and SHA-256 (`sha256sum downloads/<file>.apk`) on the game card and in `apps/data/apps.json`. GitHub refuses files over 100 MB and every version stays in the repository's history, so keep big builds (such as Cloudy Park's 249 MB Windows zip) on itch.io.
- **Book cover**: the 3D book uses a vector recreation of the cover. To use the original photo, save it as `assets/img/book-cover.jpg` and replace the `<svg class="book-cover" …>…</svg>` inside `.book-front` with `<img class="book-cover" src="assets/img/book-cover.jpg" alt="">`.
- **Team photos**: the Kitchen shows workstations rather than people. To feature your engineers, add photos to `assets/img/` and place them in the `.station-info` blocks.
- **Academy tracks**: modules and tools are listed in the `#academy` section of `index.html`.
- **Logo**: `assets/img/logo.svg` is a vector recreation of the brand mark. The same artwork sits inline at the top of `index.html` (`#ptEmblemG`) for the nav, preloader and book cover.
- **Workstation code** lives in `assets/js/coders.js` (`STATIONS`). The Live Build apps are in `assets/js/livebuild.js` (`APPS`).

## Structure

```
index.html              page markup + inline logo sprite
assets/css/style.css    all styles (tokens at the top)
assets/js/core.js       config, shared animation loop, syntax highlighter, typing engine
assets/js/tech.js       procedural circuit-board backgrounds with signal pulses
assets/js/hero.js       code rain, circuit pizza, orbiting tags, hero terminal
assets/js/coders.js     live engineering workstations (IDE + tool panels)
assets/js/livebuild.js  IDE ↔ phone live build
assets/js/academy.js    cyber range, training CTA, 3D book
assets/js/systems.js    architecture diagram + metrics
assets/js/process.js    scroll-assembled pizza
assets/js/globe.js      dotted globe with arcs
assets/js/main.js       preloader, nav, cursor, reveals, tilt, projects, form
assets/img/             logo + favicon
```

## Deploy

It's a static site, so any static host works:

- **GitHub Pages**: Settings → Pages → deploy from the branch root.
- **Netlify, Vercel or Cloudflare Pages**: no build command, publish directory `/`.
- **Render**: new *Static Site*, build command empty, publish directory `.`.
