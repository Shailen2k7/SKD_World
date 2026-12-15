# SKD Group website: build guide for page builders

Static multi-page site in `site/`. Plain HTML + the shared `css/site.css` + `js/site.js`. No frameworks, no build step.
Preview: http://127.0.0.1:8765/site/<page>.html (a server is already running; don't start another).

## The story the whole site tells
SKD Group (legal: SKD PropWorld Pvt. Ltd.; Dholera arm: SKD Empire Developers LLP) is led by **Er. Pawan Mishra** ("Pawan Sir").
- Since **2011** he and his team have advised buyers on **YEIDA authority plots along the Yamuna Expressway** (Greater Noida → Jewar Airport). 500+ buyers, 100+ YEIDA deals, 15+ years.
- Having watched one airport city take shape from farmland, SKD is now **building its own township in Dholera**: **SKD Anandvan**, 21.16 acres, Anandpur, Dholera, Gujarat.
- So: **"Where we advise" = Yamuna Expressway** (saffron accents) and **"Where we build" = Dholera** (sage accents, `.bg-sage`, `.kicker.sage`, `.btn-sage`, `.chip.sage`, `.icon.sage`).
- He should come across as a world-class, calm, trusted land expert. Tone: plain, confident, specific, honest. Never salesy, no hype words ("best agent", "guaranteed returns", "golden opportunity").

## Hard rules (the client was explicit)
1. **No all-caps anywhere.** No `text-transform:uppercase`, no letter-spaced tiny labels. Sentence case for every heading and button.
2. Section labels use `.kicker` (normal case, short, e.g. "Why Dholera"). Then a real `h2` heading that says something, then a `.lead` paragraph.
3. **Light theme only.** No dark section backgrounds. Backgrounds: white, `.bg-cream`, `.bg-peach`, `.bg-sand`, `.bg-sage`. Only image heroes have dark overlays.
4. Never use the words "family-run" or "family business".
5. Don't invent facts, prices, dates, awards or reviews. Use only what's in `../01_Content_Inventory.md`, `../02_Website_Plan_with_Dholera.md`, the brochure images in `assets/dholera/`, or general well-known public facts (e.g. Dholera SIR is ~920 sq km, India's first greenfield smart city; Tata Electronics semiconductor fab at Dholera ~₹91,000 Cr; Ahmedabad–Dholera Expressway ~109 km; Noida International Airport at Jewar). Unknown Anandvan prices → write "Price on request" (not [PRICE]).
6. Use phone +91 90910 10909 (tel:+919091010909, wa.me/919091010909), email info@skdpropworld.com, office "7th and 8th Floor, Kaisons, Alpha Square, Alpha 1 Commercial Belt, Greater Noida 201308".
7. AI-generated imagery (`assets/img/*`, `assets/video/*`) must carry a small "Artist's impression" tag (`<span class="tag">`).

## Page skeleton (copy from index.html)
- `<head>`: same as index.html, with a page-specific `<title>` ("Page name · SKD Group") and meta description.
- **Header**: copy index.html's `<header class="site-header">…</header>` exactly. If the page starts with an image `.page-hero`, keep it as is (transparent over the image, turns white on scroll). If the page starts with `.page-hero.plain`, add class `light` → `<header class="site-header light">`.
- **Footer + `.float` + `<script src="js/site.js">`**: copy exactly from index.html.
- Inner page hero:
```html
<section class="page-hero">
  <img src="assets/..." alt="...">
  <div class="wrap">
    <div class="crumbs"><a href="index.html">Home</a> / Page name</div>
    <h1>Heading that says something</h1>
    <p class="hero-sub">One or two sentences.</p>
    <div class="btn-row"><a class="btn btn-primary" href="contact.html">Book a free site visit</a><a class="btn btn-glass" href="#...">Secondary</a></div>
  </div>
</section>
```
- Every page ends with a call to action before the footer: either the contact split (form with `data-whatsapp`, as on index.html) or a `.cta-band`.

## Components available in site.css
`.section`, `.section.tight`, `.wrap`, `.split` / `.split.rev`, `.grid.g2/.g3/.g4`, `.head` / `.head.center` / `.head-row`, `.kicker`, `.lead`, `.btn .btn-primary/.btn-ghost/.btn-glass/.btn-white/.btn-sage/.btn-sm`, `.btn-row`, `.link`, `.card` (+`.icon`, `.icon.sage`), `.media` (+`.tag`), `.chip` (`.sage`, `.line`), `.chips`, `.facts`, `.numbers`, `.plot`, `.steps > .step`, `.journey > .j` (`.j.sage`), `.vid` + `.play` + `.vid-title`, `.review`, `.faq details/summary`, `.founder`, `.letter`, `.form` + `.field` + `.row2`, `.cta-band`, `.tabs` + `[data-tabs]/[data-tab]/[data-panel]` (JS ready), `.table`, `.reveal` (fade in on scroll; add to blocks).
Use inline SVG icons (24px, stroke 1.8, `stroke="currentColor"`) inside `.icon`. Small page-specific CSS can go in a `<style>` block in that page's head. Don't edit site.css or site.js; if you think something is missing there, add it in your page's `<style>`.

## Assets (all paths relative to site/)
- `assets/video/hero-film.mp4`, `assets/video/hero-poster.jpg` (AI film: expressway, airport, township)
- `assets/img/expressway-towers.jpg`, `jewar-airport.jpg`, `dusk-township.jpg`, `golden-hour.jpg` (AI stills, 1920×1080, need the "Artist's impression" tag)
- `assets/project/project-01.jpg`, `project-03.jpg` (real aerial photos of the Yamuna Expressway interchanges), `project-04.jpg` (banner "Yamuna Expressway" with text, avoid), `project-05.jpg` (expressway at dusk with a sign gantry), `project-06.jpg` (YEIDA master plan map), `project-02.jpg` (YEIDA logo)
- `assets/dholera/anandvan-01…18-*.jpg` (brochure pages; look at them for facts: growth drivers, scale, infrastructure, plot sizes, amenities, master plan, location map), `approved-layout-plan.jpg`, `green-spaces-1…4.jpg`
- `assets/people/pawan-mishra.jpg`
- `assets/gallery/gallery-01…25.jpg` (team and office photos: 01–03, 06, 12, 13, 16 are good group shots; 15 is a site visit in a field; 17–24 festival photos)
- `assets/youtube/t1.jpg` (podcast "Dholera SIR me ab invest karein ya thoda aur wait?", id 4nl9igCNX5k), `t2.jpg` ("Why Dholera?", yNgxwj3mqXQ), `t3.jpg` ("Everything about YEIDA", PJNoWoDOLzI), `t4.jpg` ("YEIDA Scheme 2026 real market impact", AExTP1HYySw). Channel: https://www.youtube.com/@skdpropworld2011 (3,000+ subscribers, 700+ videos).
- `assets/brand/skd-emblem.png`

## Quality bar
Each page should feel like a premium developer's website (think Godrej Properties or a top Dubai developer, but light and warm): generous whitespace, big confident headings, real photos, specific facts, clear next steps. Desktop 1440px first, but it must work at 390px wide (use the existing responsive classes; test for horizontal overflow).
When done, open each page in the browser at 1440 and 390 widths, check for broken images, overflow and console errors, and fix them.
