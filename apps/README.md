# App Store

The App Store page of the Pizza Technologies website, at **https://pizzatechnologies.dpdns.org/apps/**.
It lists every app, platform and system we've built and are building.

Like the rest of the site it is plain HTML, CSS and JavaScript with no build step. Everything in the
store comes from one file, [`data/apps.json`](data/apps.json), so adding or updating an app means
editing that file and nothing else.

## What's on the page

- **Home:** a featured carousel, live counts, category and status filters, sorting, and shelves for
  *Live now*, *Try the previews* and *In the oven*.
- **Search** across names, descriptions, features and tags (press `/` to jump to it).
- **A page for every app** at `apps/app/<id>/`: screenshots with a full-screen viewer, description,
  feature list, details, and buttons to open the app, try the demo, share it, or message us on WhatsApp.
- **WhatsApp buttons** that fit the app's status: *Notify me* for apps in the oven, *Get early access*
  for previews, *Deploy for me* for systems ready to deploy, or your own wording.
- **Generated app icons:** every app gets a gold monogram icon from its name, so no artwork is needed.
- **Installable and offline-ready:** visitors can add the store to their phone's home screen.

## Adding an app

Add an entry to the `apps` list in `data/apps.json`. Only the first five fields are required:

```json
{
  "id": "my-new-app",
  "name": "My New App",
  "tagline": "One sentence that sells it.",
  "category": "systems",
  "status": "coming",

  "kind": "Logistics · Tracking",
  "statusNote": "Launching in March",
  "featured": false,
  "accent": "#e0b25a",
  "description": "A paragraph about what it is and who it is for.",
  "features": ["What it does, one line each", "Another thing it does"],
  "tags": ["M-Pesa", "Mobile"],
  "platforms": ["Web", "Android"],
  "links": [
    { "label": "Open the app", "url": "https://example.com/" },
    { "label": "Website", "url": "https://example.com/about" }
  ],
  "screenshots": [
    { "src": "assets/img/shots/my-new-app-desktop.jpg", "alt": "Home screen", "kind": "desktop" },
    { "src": "assets/img/shots/my-new-app-phone.jpg", "alt": "On a phone", "kind": "phone" }
  ],
  "cta": { "label": "Book a demo", "message": "Hello Pizza Technologies, I'd like a demo of My New App." }
}
```

Then check it and rebuild the app pages from the website's root folder, and publish:

```bash
node apps/scripts/validate.mjs
```

```bash
node apps/scripts/build-pages.mjs
```

The second command writes a real page for every app (`apps/app/<id>/index.html`), the store's list
of apps that search engines read, and the site's `sitemap.xml`. Don't edit those pages by hand: they
are rebuilt from `data/apps.json`. The page markup itself lives in `assets/js/views.js`.

```bash
git add -A && git commit -m "App Store: add My New App" && git push
```

GitHub also runs both checks on every push that changes the store, and fails if the app pages are out of date.

### Fields

| Field | Required | What it does |
|---|---|---|
| `id` | yes | Lowercase with dashes. Becomes the page address `apps/app/<id>/`. Don't change it once shared. `assets`, `data` and `scripts` are taken by the store. |
| `name`, `tagline` | yes | Shown on cards and the app page. |
| `category` | yes | One of the `id`s in the `categories` list at the top of the file. Add new categories there. |
| `status` | yes | `live`, `preview` (demo or preview available), `ready` (built, ready to deploy), `development`, or `coming`. |
| `statusLabel` | | Replaces the status text, e.g. `"Published"` for games. |
| `statusNote` | | Extra detail next to the status, e.g. `"Launching soon"`. |
| `featured` | | `true` puts it in the carousel at the top of the page. |
| `kind` | | Small label above the name, e.g. `"Fintech · AI"`. |
| `accent` | | Hex colour that tints the icon and highlights. |
| `icon` | | Path to real artwork (square image) instead of the generated monogram. |
| `monogram` | | Override the 1–2 letters on the generated icon. |
| `description`, `features`, `tags`, `platforms` | | Shown on the app page. Tags are clickable searches. |
| `links` | | Buttons. The first one is the main button and powers the card's *Open*/*Preview* button. Add `"short": "Get"` to a link to change that card button's word. |
| ↳ APK links | | A link to an `.apk` downloads instead of opening a tab, and the app page shows *Installing on Android* steps. Add `"size"`, `"requires"` (e.g. `"Android 7.0 or newer"`) and `"sha256"` (from `sha256sum file.apk`) to the link to show them there. |
| `version` | | Shown in the app's details, e.g. `"1.2.51"`. |
| `targets` | | For one product with separate apps for different people, like a client app and a worker app. Each target has `name`, `for` (who it's for), and optional `icon`, `features` and `links`; they appear side by side under *Who it's for*. |
| `screenshots` | | Shown in the gallery. `kind` is `desktop` (16:10) or `phone` (tall). |
| `cta` | | Custom WhatsApp button: `label` and the pre-filled `message`. |
| `hidden` | | `true` keeps the entry in the file but out of the store. |

Apps appear in the order they are listed (featured ones first when sorting by *Featured*).

### Screenshots

Save JPEGs in `assets/img/shots/`. Desktop shots at 1280×800 and phone shots at about 390×780
work best. Keep each under about 150 KB.

## Hosting an app on the website

A **static web build** (plain HTML/CSS/JS, or the output of `npm run build` for React, Vue, Svelte,
Flutter web and so on) can be hosted right here, at `https://pizzatechnologies.dpdns.org/apps/<app-id>/`:

1. Build the app with **relative paths**. For example, with Vite set `base: './'`;
   with Flutter run `flutter build web --base-href /apps/<app-id>/`.
2. Copy the build output into a folder in `apps/` named after the app's `id`, for example
   `apps/my-game/`. It must contain an `index.html`.
3. Point the app's first link at the folder, relative to the store:

   ```json
   "links": [ { "label": "Play now", "url": "my-game/" } ]
   ```

4. Run the check (it confirms `apps/my-game/index.html` exists), commit and push.

Apps that need a server or database (APIs, logins, payments) should be deployed on their own host
and listed with an external link instead.

## Changing contacts

Edit [`assets/js/config.js`](assets/js/config.js): the WhatsApp number and email used by every button.

## Files

```
apps/
  index.html               the page
  data/apps.json           the catalogue: every app and category
  assets/js/config.js      contacts and status names
  assets/js/store.js       search, filters and app pages
  assets/js/icons.js       generated app icons and interface icons
  assets/css/store.css     styles (same palette and fonts as the home page)
  assets/img/              icons, share image and screenshots
  sw.js, manifest.webmanifest   install and offline support
  scripts/validate.mjs     checks data/apps.json
```
