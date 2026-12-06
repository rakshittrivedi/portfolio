<!--
Read requirements.md, design.md and content/ first.
Execute tasks strictly in order, one at a time.
For each task: implement; run lint, type-check and build (must pass); tick its checkbox; commit with the exact commit message given.
Push to GitHub at the end of every milestone, then stop and post a summary: what shipped, what to verify, blockers.
Never skip ahead or change locked design decisions.
If a task is blocked (missing asset or fact), add a TODO, report it, continue with the next unblocked task.
Do not guess content. Procedural placeholder art first; final art swaps in at M12.
-->

# TASK.md — Signal Express Portfolio

---

## M0 — Repo, Tooling, CI, Vercel, Worker Scaffold, Security Headers

### Milestone goal
A deployable skeleton: Vite + TypeScript site on Vercel serving correct security headers; Cloudflare Worker scaffold returning `200 OK`; GitHub Actions CI running lint + type-check + build.

- [x] **M0-T01** Initialise Vite + TypeScript project

  Files: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/main.ts`, `index.html`, `.gitignore`

  Do: `npm create vite@latest . -- --template vanilla-ts`; configure `tsconfig.json` with `strict: true`, `noUncheckedIndexedAccess: true`; add `eslint` + `@typescript-eslint/parser` + `prettier`; configure `.eslintrc.json` and `.prettierrc`; add `lint` and `type-check` scripts to `package.json`; add `.gitignore` entries for `node_modules`, `dist`, `assets/events/**/` (originals), `.env*`.

  Accept: `npm run lint`, `npm run type-check`, `npm run build` all pass with zero errors.

  Commit: `chore(init): scaffold vite typescript project`

  Depends: —

- [x] **M0-T02** Add Vercel configuration with security headers

  Files: `vercel.json`

  Do: Create `vercel.json` with the headers block from `design.md § 13`; use placeholder values `<GSAP_HASH>` and `<TURNSTILE_HASH>` for CSP (will be replaced at M13); set `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `HSTS`, `Permissions-Policy`.

  Accept: `vercel dev` serves the index page; response headers include all five security headers.

  Commit: `chore(vercel): add security headers`

  Depends: M0-T01

- [x] **M0-T03** Set up GitHub Actions CI

  Files: `.github/workflows/ci.yml`

  Do: Workflow triggers on `push` and `pull_request` to `main`; steps: checkout, setup-node (LTS), `npm ci`, `npm run lint`, `npm run type-check`, `npm audit --audit-level=moderate`, `npm run build`.

  Accept: Workflow passes on a clean push with no code changes.

  Commit: `chore(ci): add github actions lint type-check build audit`

  Depends: M0-T01

- [x] **M0-T04** Scaffold Cloudflare Worker

  Files: `worker/wrangler.toml`, `worker/src/index.ts`, `worker/package.json`, `worker/tsconfig.json`

  Do: `npm create cloudflare@latest worker -- --type=fetch-handler`; configure `wrangler.toml` with `name = "signal-express-navigator"`, compatibility date, `main = "src/index.ts"`; Worker `index.ts` returns `200 OK {"status":"ok"}` on `GET /health`; returns `405` on all other methods at that path; sets CORS header `Access-Control-Allow-Origin: https://rakshittrivedi.cv` on all responses.

  Accept: `npx wrangler dev` starts; `curl http://localhost:8787/health` returns `{"status":"ok"}` with the correct CORS header.

  Commit: `chore(worker): scaffold cloudflare worker with cors`

  Depends: M0-T01

- [x] **M0-T05** Add rate-limit stub to Worker

  Files: `worker/src/rate-limit.ts`

  Do: Export `checkRateLimit(ip: string): Promise<{allowed: boolean}>` that always returns `{allowed: true}` for now (real KV logic added at M10); integrate call in `index.ts` before any route handler; if `!allowed` return HTTP 429.

  Accept: CI in `worker/` passes; type-check clean.

  Commit: `chore(worker): add rate-limit stub`

  Depends: M0-T04

**M0 Verification Checklist**
- [x] `npm run build` produces `dist/` with `index.html`
- [ ] `vercel dev` serves headers: `X-Content-Type-Options`, `Strict-Transport-Security`, `Referrer-Policy`
- [ ] CI workflow green on GitHub
- [x] Worker health endpoint returns `200 OK`
- [x] CORS header present on Worker responses

---

## M1 — Design System, Tokens, Motion Scale, Content Loaders, Photo Script

### Milestone goal
Design tokens and typography are live; content loading utilities work; photo build script processes the existing Techmanthan 2026 folder.

- [x] **M1-T01** Add self-hosted fonts

  Files: `src/fonts/` (font files), `src/styles/typography.css`

  Do: Download Bebas Neue, DM Sans (variable), JetBrains Mono from Google Fonts or Fontsource; place in `src/fonts/`; add `@font-face` declarations in `typography.css` with `font-display: swap`; import in `src/styles/global.css`.

  Accept: Build succeeds; `network` tab in browser shows fonts loaded from `localhost` not an external CDN.

  Commit: `feat(design): add self-hosted fonts bebas-neue dm-sans jetbrains-mono`

  Depends: M0-T01

- [x] **M1-T02** Create design tokens

  Files: `src/styles/tokens.css`, `src/styles/global.css`

  Do: Create `tokens.css` with the full custom-property set from `design.md § 2`; import into `global.css`; add CSS reset (box-sizing, margin, padding); set `body` background to `var(--color-ink-navy)`, color to `var(--color-white)`.

  Accept: Page background is ink navy in browser; `tokens.css` exports all variables listed in design.md.

  Commit: `feat(design): add design tokens and global reset`

  Depends: M1-T01

- [x] **M1-T03** Add GSAP and register plugins

  Files: `src/lib/gsap.ts`, `package.json`

  Do: `npm install gsap`; in `gsap.ts` import GSAP and register `ScrollTrigger` and `MotionPathPlugin`; export the configured `gsap` instance; add a `import './lib/gsap'` to `main.ts`.

  Accept: Build succeeds with no type errors; `gsap.version` logs correctly in browser console.

  Commit: `feat(lib): add gsap with scrolltrigger and motionpath plugins`

  Depends: M0-T01

- [x] **M1-T04** Add reduced-motion utilities

  Files: `src/lib/reduced-motion.ts`

  Do: Export `prefersReducedMotion(): boolean` (reads `window.matchMedia('(prefers-reduced-motion: reduce)').matches`); export `onMotionPreferenceChange(cb: (reduced: boolean) => void): void`; export `safeDuration(ms: number): number` (returns `1` if reduced, else `ms`).

  Accept: Unit test: `safeDuration(400)` returns `400` when no reduced motion; mock media query to `true` → returns `1`.

  Commit: `feat(lib): add reduced-motion utilities`

  Depends: M1-T03

- [x] **M1-T05** Add canvas utility helpers

  Files: `src/lib/canvas.ts`

  Do: Export `createDPICanvas(container: HTMLElement): {canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, resize: () => void}`; handles `devicePixelRatio` scaling; calls `resize` on window resize via `ResizeObserver`; Export `pauseOffScreen(canvas: HTMLCanvasElement, onPause: () => void, onResume: () => void): void` using `IntersectionObserver`.

  Accept: Manual test: canvas fills container at correct DPI; resize updates dimensions.

  Commit: `feat(lib): add canvas utilities with dpi scaling and offscreen pause`

  Depends: M0-T01

- [x] **M1-T06** Add content loader utilities

  Files: `src/lib/content.ts`

  Do: Export `loadStory(): Promise<string>` (fetches `content/story.md` and returns raw markdown); export `loadKB(): Promise<KBEntry[]>` (fetches `content/navigator-kb.json`); export `loadArchitecture(id: string): Promise<ArchData>` (fetches `content/architectures/{id}.json`); define TypeScript interfaces `KBEntry`, `ArchData`, `ArchNode`, `ArchEdge` matching `design.md § 7`; add type `ArchData = {nodes: ArchNode[]; edges: ArchEdge[]; meta: {title: string; narration: string; concept?: boolean}}`.

  Accept: Type-check passes; build succeeds.

  Commit: `feat(lib): add content loader utilities with typescript interfaces`

  Depends: M1-T02

- [x] **M1-T07** Create architecture skeleton JSON files

  Files: `content/architectures/neurospeak.json`, `eeg-rl.json`, `stock.json`, `lendiq.json`, `urbaniq.json`, `geoai.json`

  Do: For each file: create a valid JSON skeleton with `title`, `narration` (from `story.md`), `nodes: []`, `edges: []`, `concept: false` (or `true` for partial projects); `concept: true` for stock, lendiq, urbaniq, geoai. All must pass the `ArchData` type (add a JSON schema validation step if desired).

  Accept: `loadArchitecture('neurospeak')` resolves without throwing; type-check passes for all six files.

  Commit: `feat(content): add architecture skeleton json files`

  Depends: M1-T06

- [x] **M1-T08** Implement photo build script

  Files: `scripts/build-photos.mjs`, `package.json` (add `build:photos` script)

  Do: Implement `scripts/build-photos.mjs` per `design.md § 10`: read `assets/events/` subdirs; regex parse name + year; slugify; use `sharp` to strip EXIF (`withMetadata(false)`), resize to 1200w max, output `.webp` (quality 82) and `.avif` (quality 70) to `public/events/<slug>/`; detect cover; write `public/events.json`; add `"build:photos": "node scripts/build-photos.mjs"` to `package.json`; add to `prebuild` chain.

  Accept: Running `npm run build:photos` processes `assets/events/Techmanthan 2026/`; produces `public/events/techmanthan-2026/*.webp`, `*.avif`, and `public/events.json` with correct entry; `exiftool` on output files shows no GPS data; CI passes.

  Commit: `feat(scripts): implement photo build script with exif strip and webp avif output`

  Depends: M1-T05

**M1 Verification Checklist**
- [ ] Fonts load from localhost in browser network tab
- [ ] Page background is ink navy
- [x] `npm run build:photos` processes Techmanthan 2026 without error
- [x] `public/events.json` entry: `{"slug":"techmanthan-2026","name":"Techmanthan","year":"2026",...}`
- [x] No GPS tags in output images
- [x] All content loaders type-check clean

---

## M2 — Loader + Home Base Billboard + Autograph

### Milestone goal
The boarding-ticket loader draws the autograph SVG and reveals the "Board the train" button. Clicking it transitions to the Prologue billboard with working parallax.

- [x] **M2-T01** Add autograph SVG asset

  Files: `assets/autograph.svg`

  Do: Create `autograph.svg` with the exact viewBox `0 0 800 360`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `stroke-width="11"`, and the three `<path>` elements from `APPENDIX A` verbatim; add `pathLength="1"` to each path; initial `stroke-dasharray="1"` and `stroke-dashoffset="1"` on each path (draw animation starts them hidden); no fill.

  Accept: SVG renders visibly in browser when `stroke-dashoffset` is set to `0`; paths match APPENDIX A coordinates exactly.

  Commit: `feat(assets): add autograph svg from appendix a`

  Depends: M1-T01

- [x] **M2-T02** Build Loader component

  Files: `src/components/Loader/Loader.ts`, `src/components/Loader/loader.css`

  Do: Create full-screen loader overlay (`position:fixed`, z-index 1000, `--color-ink-navy` background); render boarding ticket card (`--color-ticket-cream` background, `Bebas Neue` for "SIGNAL EXPRESS", `JetBrains Mono` for "Train 00101 · Udaipur → Everywhere"); embed autograph SVG inline; animate the three paths sequentially with `stroke-dashoffset 1→0` using GSAP, 400 ms per path, `easeInOutSine`; after last path animates, fade in a "Board the train" `<button>`; on click: set `sessionStorage.setItem('boarded','true')`; fade out loader (`--dur-slow`); dispatch custom event `boarded`; if `sessionStorage.getItem('boarded') === 'true'` on load, skip loader entirely.

  Accept: Loader renders; autograph draws in sequence; button appears; clicking it hides loader; reloading with session flag active skips loader.

  Commit: `feat(loader): boarding ticket loader with autograph draw animation`

  Depends: M2-T01, M1-T03, M1-T04

- [x] **M2-T03** Build Billboard parallax controller

  Files: `src/lib/parallax.ts` (extend), `src/components/Billboard/billboard.css`

  Do: Implement `initMouseParallax` and `initTiltParallax` and `initDragParallax` from the stubs in `design.md § 5.2`; max displacement `±24px` at `--depth-near`; use `requestAnimationFrame` for smooth lerp (lerp factor 0.08); disable tilt on `prefers-reduced-motion`; `billboard.css`: define `.billboard-layer` with `will-change: transform`.

  Accept: On desktop, moving mouse shifts layers; on mobile (or simulated tilt), layers respond; reduced-motion: no movement.

  Commit: `feat(parallax): mouse tilt and drag parallax controller`

  Depends: M1-T04, M1-T05

- [x] **M2-T04** Build Home Base Billboard component

  Files: `src/components/Billboard/Billboard.ts`, `src/components/Billboard/billboard.css` (extend)

  Do: Render the layer stack from `design.md § 5.1`; Layer 0: procedural SVG brick pattern (SVG `<pattern>` element, desaturated warm tone, repeated); Layer 1–2: hoarding shadow + frame (SVG rectangle, `--color-station-yellow` stroke, 8px); Layer 3: `<h1>` with owner name in Bebas Neue, `20vw` font size, white; Layer 4: bio text paragraphs loaded from `content/story.md` prologue section (use `loadStory()`, parse out the prologue block up to "Tagline:"); Layer 5: `<img>` placeholder (grey box 400×600, `alt="Rakshit Trivedi"`) where `sunglasses.png` will go — if the file exists use it, otherwise use the placeholder; Layer 6: light-sweep CSS pseudo-element animation (3 s loop, low opacity white gradient moving left-to-right); Layer 7: grain SVG filter overlay.

  Accept: Billboard renders with all layers; bio text from story.md appears correctly; parallax shifts layers on mouse move; placeholder image renders if asset is missing.

  Commit: `feat(billboard): home base billboard with parallax layers and bio text`

  Depends: M2-T03, M1-T06

- [x] **M2-T05** Wire Loader → Billboard transition

  Files: `src/main.ts`, `src/scenes/prologue.ts`

  Do: On `boarded` event from Loader, initialise Prologue scene; Prologue scene mounts the Billboard component; apply entrance animation (billboard slides up from `translateY(40px)` to `0` over `--dur-cinematic`); add skip link as the very first DOM element: `<a href="#main-content" class="skip-link">Skip to main content</a>` with CSS to show on focus only; add `id="main-content"` to the first content landmark.

  Accept: Full flow: load page → autograph → board → billboard appears with entrance animation; skip link visible on Tab focus.

  Commit: `feat(prologue): wire loader to billboard with entrance animation and skip link`

  Depends: M2-T02, M2-T04

**M2 Verification Checklist**
- [ ] Boarding ticket visible on first load
- [ ] Autograph draws paths 1, 2, 3 sequentially
- [ ] "Board the train" button appears only after autograph completes
- [ ] Clicking board hides loader and shows billboard
- [ ] Reloading after boarding skips the loader
- [ ] Skip link appears on first Tab keypress
- [ ] Parallax responds to mouse on desktop
- [ ] Billboard gracefully uses placeholder when `sunglasses.png` absent

---

## M3 — Transit Engine (Parallax, Radar Pulse + Paint Reveal, HUD, Narration, Sky Arc)

### Milestone goal
Scrolling through Act I feels like a moving night train: radar pulses reveal line-art, colour floods on station arrival, the HUD updates, sky transitions from dusk to night.

- [x] **M3-T01** Build sky-arc canvas layer

  Files: `src/components/TransitEngine/sky.ts`

  Do: Canvas layer filling 100vw × 100vh behind all other layers; sky colour stops from `design.md § 11.2` (dusk: `#1a0533→#c06c3a→#f4a261`; night: `#0d1117→#0d1117`); GSAP ScrollTrigger scrub-drives a `progress` value 0→1 across Act I; at `progress=0` interpolate dusk stops; at `progress=0.5` interpolate to night; `pauseOffScreen` applied.

  Accept: Scrolling Act I visibly transitions sky from dusk to night colours.

  Commit: `feat(transit): sky arc canvas layer with scroll-driven colour transition`

  Depends: M1-T05, M1-T03

- [x] **M3-T02** Build scene silhouette layers (procedural SVG)

  Files: `src/components/TransitEngine/silhouettes.ts`, `src/components/TransitEngine/silhouettes.css`

  Do: Create three SVG layers (far, mid, near) as described in `design.md § 11.4 Act I`; far: rolling hills + city skyline silhouette, single SVG `<path>`, white at 60% opacity on `#1a2535` fill; mid: telegraph poles + tree profiles; near: track fence; each layer is a full-width SVG positioned absolutely; apply parallax depth coefficients from tokens; on scroll, layers translate at their respective depths using GSAP ScrollTrigger scrub.

  Accept: Scrolling Act I shifts the three silhouette layers at different speeds, creating depth.

  Commit: `feat(transit): procedural svg silhouette layers with scroll parallax`

  Depends: M3-T01, M2-T03

- [x] **M3-T03** Build radar-pulse canvas system

  Files: `src/components/TransitEngine/pulse.ts`

  Do: Implement the pulse system from `design.md § 4`; `PulseConfig` interface as defined; canvas sits on Layer 4 above silhouettes; use `globalCompositeOperation = 'destination-out'` on a black fill to reveal the layers below as the pulse sweeps; `revealWidth = 80px`; easing: `easeOutExpo`; export `triggerPulse(config: PulseConfig): Promise<void>`; pulses are triggered at scroll waypoints defined in `src/data/stations.ts`.

  Accept: Calling `triggerPulse(...)` animates an expanding ring that reveals the silhouettes behind it.

  Commit: `feat(transit): radar pulse canvas system with composite reveal`

  Depends: M3-T02, M1-T05

- [x] **M3-T04** Build paint-flood system

  Files: `src/components/TransitEngine/paintFlood.ts`

  Do: Implement the paint-flood from `design.md § 4.4`; on station arrival, a colour-fill canvas layer fades in with `globalCompositeOperation = 'source-atop'` over the already-revealed region; colour palette per station uses warm amber (`#f4a261`) as default placeholder; flood duration 1200 ms, `easeOutQuad`; export `triggerFlood(stationIndex: number): Promise<void>`.

  Accept: Calling `triggerFlood(0)` visibly floods warm amber colour over the revealed line-art region.

  Commit: `feat(transit): paint flood colour reveal on station arrival`

  Depends: M3-T03

- [x] **M3-T05** Add dust/rain particles

  Files: `src/components/TransitEngine/particles.ts`

  Do: Canvas layer above silhouettes; 60 particles on desktop, 20 on mobile (`window.innerWidth < 768`); each particle: small white circle radius 1–2px, random drift velocity; wrap at edges; `pauseOffScreen` applied; `prefers-reduced-motion`: 0 particles.

  Accept: Particles drift across the scene in Act I; none when reduced-motion active; none when section off-screen.

  Commit: `feat(transit): dust rain particles with offscreen pause`

  Depends: M3-T01, M1-T05

- [x] **M3-T06** Build LED HUD component

  Files: `src/components/HUD/HUD.ts`, `src/components/HUD/hud.css`

  Do: Fixed-position overlay (top-right, z-index 100); four fields: NOW (current station name), NEXT (next station), KM (scroll-derived km counter), KM/H (derivative of scroll speed); font `JetBrains Mono`, colour `--color-led-amber`; each field shows `── ` as placeholder until a station is set; small label text "illustrative data" beneath KM and KM/H; NOW and NEXT update on `stationArrival` custom event; KM and KM/H update via `requestAnimationFrame` from scroll position; also shows Navigator button icon.

  Accept: HUD visible over transit scene; KM counter increments on scroll; NOW/NEXT labels update when test events are fired.

  Commit: `feat(hud): led hud component with station labels and scroll-derived counters`

  Depends: M1-T02, M1-T03

- [x] **M3-T07** Define station waypoints and wire transit engine

  Files: `src/data/stations.ts`, `src/scenes/act1.ts`

  Do: Define `Station[]` array with 4 stations (Noise Junction, Signal Pass, The Workshop, Everywhere); each with `scrollProgress: number` (0–1 fraction of Act I scroll range), `name: string`, `pulseConfig: PulseConfig`; `act1.ts`: set up GSAP ScrollTrigger for Act I (`start: "top top"`, `end: "+=600vh"`); at each station waypoint: `triggerPulse(...)`, then after `durationMs` trigger `triggerFlood(...)`, then dispatch `stationArrival` event with station data; at narration waypoints fire narration fade-ins.

  Accept: Scrolling through Act I sequentially triggers each pulse and flood; HUD NOW label updates at each station; correct station colours flood on arrival.

  Commit: `feat(act1): wire transit engine stations waypoints and narration triggers`

  Depends: M3-T04, M3-T05, M3-T06

- [x] **M3-T08** Build narration overlay

  Files: `src/components/TransitEngine/Narration.ts`, `src/components/TransitEngine/narration.css`

  Do: Render narration lines from `story.md` Act I narration section; each line is a `<p>` with `position:absolute`, centred, white text, DM Sans, `max-width: 60ch`; on trigger: fade in over 600 ms `easeOutExpo`; hold for minimum 2 s scroll distance; fade out 400 ms `easeInExpo`; `prefers-reduced-motion`: text appears instantly and disappears instantly.

  Accept: Two Act I narration lines appear and disappear at correct scroll positions; correct text from story.md.

  Commit: `feat(transit): narration overlay with scroll-triggered fade`

  Depends: M3-T07, M1-T04

- [x] **M3-T09** Add glass-window reflection overlay

  Files: `src/components/TransitEngine/window.ts`, `src/components/TransitEngine/window.css`

  Do: Full-viewport `<div>` with `pointer-events:none`; CSS pseudo-element: two vertical white gradients at 15% and 65% horizontal positions, opacity 0.04, moving slightly on scroll (GSAP scrub, `±3px` vertical); represents window frame and glass reflections.

  Accept: Faint vertical light streaks visible over the transit scene; they shift subtly on scroll.

  Commit: `feat(transit): glass window reflection overlay`

  Depends: M3-T07

**M3 Verification Checklist**
- [x] Sky transitions dusk → night across Act I scroll
- [x] Three silhouette layers scroll at different speeds
- [x] Radar pulse expands and reveals silhouettes
- [x] Paint flood covers revealed area in amber on station arrival
- [x] Particles drift and disappear when section is off-screen
- [x] HUD visible; KM increments; NOW/NEXT update
- [x] Two Act I narration lines appear at correct positions
- [x] All animations stop when `prefers-reduced-motion` active

---

## M4 — Workshop Room Shell, Hotspots, Camera Push, Panel System

### Milestone goal
Act II renders a single painted workshop room with six labelled hotspots. Clicking any hotspot pushes the camera in and opens a placeholder panel; Escape closes it.

- [x] **M4-T01** Build Workshop room background

  Files: `src/components/Workshop/Workshop.ts`, `src/components/Workshop/workshop.css`

  Do: Full-viewport section; CSS background `#1a1210`; a placeholder room illustration (flat CSS gradient + a few SVG lines suggesting walls, a shelf, a work bench — no detail required; this will be replaced at M12); position: `position:relative; overflow:hidden`; apply grain overlay from `design.md § 11.3` as a child SVG; narration line "The room smells of solder and unfinished sentences." fades in on section entry (GSAP ScrollTrigger `once:true`).

  Accept: Scrolling to Act II shows the dark workshop room with grain and narration line.

  Commit: `feat(workshop): workshop room background with grain and narration`

  Depends: M3-T07, M1-T03

- [x] **M4-T02** Add six hotspot objects

  Files: `src/components/Workshop/hotspots.ts`, `src/components/Workshop/hotspot.css`

  Do: Six hotspot elements positioned within the room: NeuroSpeak (oscilloscope icon), EEG-RL (brain/EEG icon), Stock Predictor (trading terminal icon), LendIQ (document stack icon), UrbanIQ (city map icon), Geo AI (cadastral map icon); each is an SVG icon (simple, 2-3 path, monochrome line-art) + label text; hover state: label brightens to `--color-station-yellow`; focus state: yellow outline ring; each has `role="button"`, `tabindex="0"`, `aria-label="Open {name} architecture"`.

  Accept: Six hotspots visible in room; hover highlights label; Tab cycles through them; each has correct aria-label.

  Commit: `feat(workshop): six hotspot objects with hover and focus states`

  Depends: M4-T01

- [x] **M4-T03** Add two non-interactive shelf plaques

  Files: `src/components/Workshop/plaques.ts`

  Do: Two `<div>` elements styled as small shelf plaques (`--color-ticket-cream` background, small Bebas Neue text); Plaque 1: "Mentaify — AI student wellness app · SIH 2025"; Plaque 2: "Prashikshan — Smart India Hackathon · ~1,000 active users"; hover state: subtle brightness increase; no click interaction; `aria-label` with full text.

  Accept: Both plaques visible on the workshop shelf; no click handler; hover brightens.

  Commit: `feat(workshop): non-interactive shelf plaques for mentaify and prashikshan`

  Depends: M4-T01

- [x] **M4-T04** Implement camera-push system

  Files: `src/components/Workshop/camera.ts`

  Do: Export `pushCamera(hotspotEl: HTMLElement, roomEl: HTMLElement): void` and `pullCamera(roomEl: HTMLElement): void`; `pushCamera` reads the hotspot's `data-target-scale`, `data-target-x`, `data-target-y` attributes; GSAP tween on `roomEl.style.transform` over `--dur-cinematic` with `--ease-out-expo`; at 60% of tween duration, dispatch `cameraArrived` event; `pullCamera` reverses the tween.

  Accept: Calling `pushCamera(hotspot, room)` smoothly zooms toward the hotspot position; `pullCamera` returns.

  Commit: `feat(workshop): camera push pull system using gsap transform`

  Depends: M4-T01, M1-T03

- [x] **M4-T05** Build architecture panel container

  Files: `src/components/Workshop/Panel.ts`, `src/components/Workshop/panel.css`

  Do: `<article role="dialog" aria-modal="true">` as described in `design.md § 6.2`; initially `opacity:0; pointer-events:none; visibility:hidden`; on `cameraArrived` event: fade in over 400 ms; close button `✕` with `aria-label="Close panel"`; dimmer overlay `.workshop-dimmer` fades to `rgba(0,0,0,0.6)`; Escape key closes; dimmer click closes; close button click closes; on close: `pullCamera`; focus trap while panel open (Tab cycles within panel).

  Accept: Panel opens on camera push completion; dimmer present; Escape closes; focus trapped within panel.

  Commit: `feat(workshop): architecture panel container with focus trap and keyboard close`

  Depends: M4-T04

- [x] **M4-T06** Wire hotspot click to camera + panel

  Files: `src/components/Workshop/Workshop.ts` (extend)

  Do: For each hotspot: on click / Enter / Space → `pushCamera(hotspot, room)` → `open panel with hotspot id`; panel content is a placeholder `<p>Loading {name}...</p>` for now (architecture diagrams added M5–M6); update HUD NOW label to current project name on panel open.

  Accept: Clicking or keyboard-activating each hotspot pushes camera and opens panel with placeholder content; HUD updates.

  Commit: `feat(workshop): wire hotspot activation to camera push and panel open`

  Depends: M4-T05, M4-T02, M3-T06

**M4 Verification Checklist**
- [x] Workshop room visible at correct scroll position
- [x] Six hotspots visible with labels; hover highlights; focus ring visible
- [x] Two shelf plaques visible and non-interactive
- [x] Clicking NeuroSpeak hotspot pushes camera and opens panel
- [x] Escape closes panel and returns camera
- [x] Panel is not focusable when closed
- [x] Tab focus trapped inside open panel

---

## M5 — Architectures: NeuroSpeak and EEG-RL + Shared Diagram Component

### Milestone goal
NeuroSpeak and EEG-RL architecture panels are fully interactive with animated signal flow. The shared `ArchDiagram` component is complete and tested.

- [x] **M5-T01** Build shared ArchDiagram SVG component

  Files: `src/components/ArchDiagram/ArchDiagram.ts`, `src/components/ArchDiagram/archdiagram.css`

  Do: Implement `ArchDiagram` from `design.md § 7`; render `ArchNode`s as SVG `<g>` with `<rect>` + `<text>`; kind-based colour: `source`→`--color-signal-green`, `process`→`--color-led-amber`, `output`→`--color-station-yellow`, `store`→`#4a90d9`; concept nodes have a yellow "concept" badge; render `ArchEdge`s as SVG `<path>` (straight or curved); flow animation: a filled circle moves along each edge path using GSAP `motionPath`, looping; `animateFlow: false` stops all circle markers; clicking a node opens a `<div>` detail panel (slide-in from bottom of the arch panel); detail panel has close button and shows `node.detail`; noise/clean toggle renders a switch component if `noiseCleanToggle: true`.

  Accept: Rendering the NeuroSpeak JSON skeleton draws nodes and edges; flow circles animate along edges; clicking a node shows its detail text; concept badge appears on concept nodes.

  Commit: `feat(archdiagram): shared architecture diagram svg component with flow animation`

  Depends: M4-T05, M1-T03, M1-T06

- [x] **M5-T02** Populate NeuroSpeak architecture data

  Files: `content/architectures/neurospeak.json`

  Do: Fill in complete `ArchData` for NeuroSpeak: nodes: EOG Electrodes (source), Signal Conditioning (process), ESP32 Blink Detection (process), Touch Sensor (source, alternate), Voice/Alert Output (output), Caregiver Dashboard (store); edges: EOG→Conditioning, Conditioning→ESP32, Touch→ESP32, ESP32→Voice, ESP32→Dashboard; `meta.narration`: "A blink is a very small sentence."; `concept: false`; each node has a detailed `detail` string describing its role; include confirmed facts object: `{cost: "< ₹5,500 vs ₹1 lakh+ market", prototypes: 2, award: "3rd place hackathon"}`.

  Accept: `loadArchitecture('neurospeak')` returns a fully typed `ArchData`; ArchDiagram renders all 6 nodes and edges.

  Commit: `feat(content): populate neurospeak architecture data`

  Depends: M5-T01

- [x] **M5-T03** Build NeuroSpeak interactive controls

  Files: `src/components/Workshop/panels/NeuroSpeakPanel.ts`

  Do: Extend the panel for NeuroSpeak: "Trigger Blink" button — on click, animates signal flow from EOG → Conditioning → ESP32 → Voice (sequential edge highlights over 1.2 s); noise slider (range 0–100) — on change, updates the visual appearance of the Signal Conditioning node (line chart distortion level); input toggle ("Blink" / "Touch") — switches active input path highlight; confirmed facts displayed in a sidebar: cost target, prototype count, award; narration line "A blink is a very small sentence." displayed at top of panel.

  Accept: Trigger Blink fires the sequential flow animation; noise slider changes node appearance; toggle switches highlighted path; facts visible.

  Commit: `feat(workshop): neurospeak panel with blink trigger noise slider and input toggle`

  Depends: M5-T02

- [x] **M5-T04** Populate EEG-RL architecture data

  Files: `content/architectures/eeg-rl.json`

  Do: Fill in `ArchData` for EEG-RL with three paradigm variants (`paradigm: "classical" | "deep" | "rl"`); classical: Resting EEG (source) → Preprocessing (process) → Spectral Features (process) → Classical ML Model (process) → Prediction (output); deep: same up to features → Deep EEG Net (process) → Prediction; rl: same up to features → RL Agent {DQN/PPO/A2C/A3C} (process) → Cost-Sensitive Reward (process) → Policy (output) → Explainability/SHAP (output); subject-disjoint split diagram as a separate sub-graph (nodes: All Subjects, Train Subjects, Test Subjects, edges: split arrows); `meta.narration`: "A brain, listening to itself."; confirmed facts: `{tests: 96, coverage: "88%"}`; `concept: false`; mandatory disclaimer text in `meta.disclaimer`.

  Accept: `loadArchitecture('eeg-rl')` returns valid data with all three paradigm node sets.

  Commit: `feat(content): populate eeg-rl architecture data with three paradigms`

  Depends: M5-T01

- [x] **M5-T05** Build EEG-RL interactive panel

  Files: `src/components/Workshop/panels/EEGPanel.ts`

  Do: Paradigm chip switcher (3 chips: Classical ML / Deep EEG Nets / RL Agents); on chip click, re-render ArchDiagram with selected paradigm's nodes/edges; leakage-guard toggle: on activate, overlays the subject-disjoint split diagram; NO accuracy scores shown anywhere; band-power hover: attach tooltip to any frequency-band-related node showing band name + typical Hz range (from a static lookup); mandatory disclaimer rendered as a prominently styled notice box inside the panel (yellow border, `--color-led-amber` text, never below the fold); confirmed facts (96 tests, 88% coverage) in sidebar; narration line at top.

  Accept: Switching paradigm chips redraws the diagram; leakage-guard shows split diagram; disclaimer box always visible; no score numbers anywhere.

  Commit: `feat(workshop): eeg-rl panel with paradigm switch leakage-guard and disclaimer`

  Depends: M5-T04

**M5 Verification Checklist**
- [x] ArchDiagram renders nodes and edges from JSON
- [x] Flow animation runs and pauses correctly
- [x] Concept badge shows on concept nodes
- [x] Node click shows detail panel
- [x] NeuroSpeak: Trigger Blink animates signal path
- [x] NeuroSpeak: noise slider changes node
- [x] NeuroSpeak: facts (₹5,500, 2 prototypes, 3rd place) visible
- [x] EEG-RL: paradigm switch redraws diagram
- [x] EEG-RL: no score numbers anywhere
- [x] EEG-RL: disclaimer box visible and prominent

---

## M6 — Architectures: Stock, LendIQ, UrbanIQ, Geo AI (Concept-Labelled)

### Milestone goal
The four partial architectures are interactive with concept-labelled demos. All concept labels are present and all TO CONFIRM items are noted as TODOs.

- [x] **M6-T01** Populate Stock Return Predictor data and panel

  Files: `content/architectures/stock.json`, `src/components/Workshop/panels/StockPanel.ts`

  Do: Architecture data: nodes: Indian Equity Prices (source), Data Cleaning (process), Feature Engineering (process, `concept:true`, TODO: confirm features), NumPy Model (process, label "Written from scratch in NumPy — no scikit-learn"), Backtesting Engine (process), Charts + Memes (output, `concept:true`); all concept nodes labelled; panel: static note "Model written from scratch in NumPy — no scikit-learn in the core pipeline." prominent; placeholder chart labelled "concept / illustrative data"; narration line "A crowd with a pulse and no manners."; add TODO comment: `// TODO: confirm model type and features (C-01, C-02 in LAUNCH-CHECKLIST)`.

  Accept: Panel renders with NumPy note; concept badges on concept nodes; chart has visible "concept" label; TODO in code.

  Commit: `feat(workshop): stock predictor panel with numpy note and concept labels`

  Depends: M5-T01

- [x] **M6-T02** Populate LendIQ data and panel

  Files: `content/architectures/lendiq.json`, `src/components/Workshop/panels/LendIQPanel.ts`

  Do: Architecture data: nodes: Free Text Input (source), NLP Intake (process, `concept:true`, TODO: confirm fields), Structured Fields (process, `concept:true`), Rule Engine (process: income rule, debt rule, credit-score rule), Eligibility Result (output: PASS/FAIL only); panel: CIBIL-protection text "Check eligibility before applying — a soft check that never touches your CIBIL score."; sliders for income (₹0–200k/month), debt ratio (0–100%), credit score (300–900); each slider feeds a rule evaluator (simple threshold logic: income > 30k → income rule PASS; debt < 40% → debt rule PASS; score > 650 → score rule PASS); output: three PASS/FAIL badges, never a probability; hackathon achievement text "Global top 25, MUJ HackX 3.0 — first international hackathon; led the team."; narration line; concept nodes with badges; add TODO: `// TODO: confirm NLP extraction fields (C-03, C-04)`.

  Accept: Sliders update PASS/FAIL badges in real time; no probability shown; CIBIL text visible; achievement text visible.

  Commit: `feat(workshop): lendiq panel with rule engine simulation and cibil note`

  Depends: M5-T01

- [x] **M6-T03** Populate UrbanIQ data and panel

  Files: `content/architectures/urbaniq.json`, `src/components/Workshop/panels/UrbanIQPanel.ts`

  Do: Architecture data: nodes: Candidate City Zones (source), 3km Coverage Filter (process: exclude zones within 3 km of existing hospitals), Weighted Scorer (process, `concept:true`, TODO: confirm factors), Recommended Site (output); panel: map placeholder (SVG grid of hexagons; zones within 3 km radius of a marked hospital dim to 20% opacity when filter runs); weight sliders for 3 placeholder factors (Factor A, Factor B, Factor C, all `concept:true`); ranked list reorders on weight change; all scores labelled "concept"; narration line; add TODO: `// TODO: confirm scoring factors and weights (C-05, C-06)`.

  Accept: 3 km filter dimming works; sliders reorder the list; "concept" label on all scores.

  Commit: `feat(workshop): urbaniq panel with coverage filter and weighted scoring`

  Depends: M5-T01

- [x] **M6-T04** Populate Geo AI data and panel

  Files: `content/architectures/geoai.json`, `src/components/Workshop/panels/GeoAIPanel.ts`

  Do: Architecture data: nodes: Imagery/Records (source, `concept:true`, TODO: confirm input), AI Parcel Mapping (process), Parcel Polygons (output), Anomaly Detector (process: 3 types); panel: three anomaly type cards selectable (Boundary Mismatch, Size/Shape Mismatch, New Construction / Land-Use Change); on select, a placeholder SVG map diagram highlights example polygons for that anomaly type (synthetic shapes, not real data); narration line; all input data labelled concept; add TODO: `// TODO: confirm input data type and mapping method (C-07, C-08)`.

  Accept: Three anomaly type cards selectable; diagram updates on selection; concept labels present.

  Commit: `feat(workshop): geoai panel with anomaly type selector and concept labels`

  Depends: M5-T01

**M6 Verification Checklist**
- [x] Stock: "NumPy no scikit-learn" note visible
- [x] Stock: chart labelled "concept / illustrative data"
- [x] LendIQ: sliders drive PASS/FAIL badges (not probabilities)
- [x] LendIQ: CIBIL protection text visible
- [x] LendIQ: hackathon achievement text correct
- [x] UrbanIQ: zones within 3 km dim on filter run
- [x] UrbanIQ: scores labelled "concept"
- [x] Geo AI: anomaly type selection updates diagram
- [x] All four panels have TODO comments for unconfirmed items

---

## M7 — Control Room Lever Frame

### Milestone goal
Act III renders the signal cabin with ten labelled levers. Pulling a lever lights a track segment and opens a project list panel.

- [x] **M7-T01** Build Control Room background

  Files: `src/components/ControlRoom/ControlRoom.ts`, `src/components/ControlRoom/controlroom.css`

  Do: Full-viewport section; CSS background `#0a0d14`; placeholder room: a few SVG rectangles suggesting wall panels and instrument boards; grain overlay; narration line "In a signal cabin nothing moves unless somebody decides it should. Every lever here is something I had to learn to pull." fades in on section entry.

  Accept: Control Room section visible at correct scroll position with narration.

  Commit: `feat(controlroom): control room background and narration`

  Depends: M3-T07, M1-T03

- [x] **M7-T02** Build lever component

  Files: `src/components/ControlRoom/Lever.ts`, `src/components/ControlRoom/lever.css`

  Do: Implement `Lever` from `design.md § 8`; SVG lever: vertical rectangle 20×80px + circular pivot, painted band colour per skill category (ML/RL: `--color-signal-red`; signal/NLP: `--color-led-amber`; embedded/geo: `--color-signal-green`; web/research/speaking: `#4a90d9`); `state='up'`: 0 deg; `state='down'`: rotate −35 deg at pivot over 500 ms `easeOutBack`; track segment: SVG `<path>` below lever, hidden until `state='down'`, then glows with `filter:drop-shadow(0 0 6px currentColor)`; label text below lever in `JetBrains Mono`; `role="button"`, `tabindex="0"`, `aria-pressed` state.

  Accept: Lever renders in up and down states; down state shows track glow; `aria-pressed` reflects state.

  Commit: `feat(controlroom): lever component with animation and accessibility`

  Depends: M7-T01

- [x] **M7-T03** Add all ten levers and project list panel

  Files: `src/components/ControlRoom/ControlRoom.ts` (extend), `src/components/ControlRoom/ProjectPanel.ts`

  Do: Instantiate ten levers with the labels from requirements US-A3-2: Machine Learning, Reinforcement Learning, Signal Processing, NLP, Embedded Systems (ESP32), Geospatial AI, Python & NumPy, Full-Stack Web, Research Writing, Public Speaking; `relatedProjectIds` per lever: ML→[neurospeak, eeg-rl, stock, lendiq]; RL→[eeg-rl]; Signal Processing→[neurospeak, eeg-rl]; NLP→[lendiq]; Embedded→[neurospeak]; Geo→[urbaniq, geoai]; Python/NumPy→[stock, eeg-rl]; Web→[lendiq, urbaniq]; Research→[eeg-rl]; Speaking→[]; project list panel: slides in from right (`--dur-slow`), shows union of related projects as cards with name + narration line; Escape closes; Tab/Enter/Space operate levers; multiple levers may be pulled simultaneously.

  Accept: All ten levers visible; pulling ML lever lights track and opens panel with 4 project cards; pulling two levers shows union; Escape closes.

  Commit: `feat(controlroom): ten levers with project panel and keyboard operation`

  Depends: M7-T02

**M7 Verification Checklist**
- [x] Ten levers visible with correct labels and colour bands
- [x] Lever pull animates to down state; glow appears
- [x] ML lever opens panel with NeuroSpeak, EEG-RL, Stock, LendIQ cards
- [x] Multiple levers show union of projects
- [x] Escape closes project panel
- [x] `aria-pressed` reflects lever state
- [x] Narration line visible on section entry

---

## M8 — The Concourse

### Milestone goal
Act IV shows four stalls. Three have confirmed content; the fourth is a placeholder pending owner input.

- [x] **M8-T01** Build Concourse background and narration

  Files: `src/components/Concourse/Concourse.ts`, `src/components/Concourse/concourse.css`

  Do: Full-viewport section; CSS background `#0e0f14`; a placeholder illustration (SVG arched ceiling shape suggesting a station hall); narration line "A station is not only platforms..." fades in; `id="concourse"` for Navigator navigation.

  Accept: Concourse section visible at correct scroll position.

  Commit: `feat(concourse): concourse background and narration`

  Depends: M3-T07

- [x] **M8-T02** Build four stalls

  Files: `src/components/Concourse/Stall.ts`, `src/components/Concourse/stall.css`

  Do: Four `<article>` stalls in a 2×2 grid: (1) Loudspeaker — icon: SVG megaphone; title: "Public Speaking"; content: "I speak to large audiences."; (2) Reading Room — icon: SVG book stack; title: "Research & Writing"; content: "I write research papers."; (3) Notice Board — icon: SVG pin-board; title: "Community & Roles"; content: pinned notes for GDG AI/ML Lead (college), Google Student Ambassador Gemini Program 2026, ML internship at Infyntrek; (4) And More — icon: SVG ellipsis; title: "And a good deal more"; content: placeholder `<p class="todo-placeholder">More coming soon — owner to confirm.</p>`; on click each stall expands (max-height animation) to show content; Escape or second click collapses; keyboard: Enter/Space toggles.

  Accept: Four stalls visible; clicking each expands; Notice Board shows three confirmed roles; fourth stall shows placeholder; keyboard operation works.

  Commit: `feat(concourse): four stalls with expand collapse and confirmed content`

  Depends: M8-T01

**M8 Verification Checklist**
- [x] Four stalls visible
- [x] Loudspeaker, Reading Room, Notice Board stalls show correct confirmed content
- [x] Notice Board: GDG, Ambassador, Infyntrek roles all present
- [x] "And a good deal more" stall shows placeholder
- [x] Expand/collapse works with mouse and keyboard

---

## M9 — Moments Photo Wall

### Milestone goal
Act V renders event photos from `public/events.json` as a station-hoarding photo wall.

- [x] **M9-T01** Build Moments photo wall

  Files: `src/components/Moments/Moments.ts`, `src/components/Moments/moments.css`

  Do: Fetch `public/events.json`; for each event render a `.hoarding` card: outer frame (SVG rectangle, `--color-station-yellow` stroke, 4px); cover `<img>` (WebP with AVIF `<picture>`); caption line in Bebas Neue "{Event Name}, {Year}"; responsive grid: 1 col at 390px, 2 cols at 768px, 3 cols at 1280px; on click open lightbox: full-screen overlay, photo grid within event, Escape closes; each `<img>` has `alt="{Event Name} event photo"`.

  Accept: Photo wall renders with Techmanthan 2026 event card; clicking opens lightbox with 4 photos; captions correct.

  Commit: `feat(moments): photo wall with hoarding frames and lightbox`

  Depends: M1-T08

- [x] **M9-T02** Add lightbox navigation

  Files: `src/components/Moments/Lightbox.ts`, `src/components/Moments/lightbox.css`

  Do: Lightbox component: full-screen `<dialog>`; large image display; prev/next arrows; keyboard: Left/Right arrows navigate; Escape closes; thumbnail strip at bottom; `aria-live="polite"` announces current photo number; focus trap; swipe gestures on touch devices.

  Accept: Lightbox opens; arrows navigate; keyboard works; swipe left/right on mobile changes photo; Escape closes.

  Commit: `feat(moments): lightbox with keyboard swipe and thumbnail navigation`

  Depends: M9-T01

**M9 Verification Checklist**
- [x] Techmanthan 2026 event card visible with correct caption
- [x] Clicking card opens lightbox with 4 photos
- [x] Left/Right arrows navigate in lightbox
- [x] Escape closes lightbox
- [x] Swipe gestures work on touch device
- [x] Alt text present on all images

---

## M10 — Navigator Worker + UI + Fallback Tiers + Turnstile

### Milestone goal
The Navigator chat panel opens from the HUD. It calls a Cloudflare Worker that uses Workers AI (Tier 1), falls back to retrieval (Tier 3), validates Turnstile, and respects rate limits.

- [x] **M10-T01** Build Navigator UI panel

  Files: `src/components/Navigator/Navigator.ts`, `src/components/Navigator/navigator.css`

  Do: Fixed panel (slides in from right on "Navigator" button click in HUD); disclaimer banner pinned to top: "AI answers about Rakshit, based on his portfolio notes. It can be wrong."; 5 suggestion chips (from requirements); text input (max 500 chars, counter visible); on submit: load Turnstile widget, get token, POST `/chat` with message + token; response streamed token-by-token; navigation actions: on receiving `{"action":"navigate","target":"..."}` scroll to target using GSAP ScrollTrigger; Escape closes panel.

  Accept: Panel opens; disclaimer visible; chips clickable; text input works; counter shows remaining chars; Escape closes.

  Commit: `feat(navigator): ui panel with chips turnstile and disclaimer`

  Depends: M3-T06, M1-T03

- [x] **M10-T02** Integrate Cloudflare Turnstile

  Files: `src/components/Navigator/turnstile.ts`, `index.html` (script tag)

  Do: Add Turnstile script tag to `index.html` (update CSP placeholder in `vercel.json` with `<TURNSTILE_HASH>`); `turnstile.ts`: export `getTurnstileToken(): Promise<string>`; calls `turnstile.render()` and returns the response token; on failure returns empty string (UI shows error: "Verification failed. Try again.").

  Accept: Turnstile widget renders in Navigator panel; token returned on success.

  Commit: `feat(navigator): integrate cloudflare turnstile widget`

  Depends: M10-T01

- [x] **M10-T03** Build Worker chat endpoint with Turnstile validation

  Files: `worker/src/navigator.ts` (extend `index.ts`)

  Do: `POST /chat` route: extract `message` and `turnstileToken` from body; call `validateTurnstile(turnstileToken, ip)` (POST to `https://challenges.cloudflare.com/turnstile/v0/siteverify` with secret from env var `TURNSTILE_SECRET`); if invalid return 403; call `checkRateLimit(ip)`; if `!allowed` return 429; validate `message.length ≤ 500`; if too long return 400; proceed to AI call.

  Accept: Valid token + message → 200; invalid token → 403; rate-limited → 429; message > 500 chars → 400.

  Commit: `feat(worker): chat endpoint with turnstile validation and rate limit`

  Depends: M0-T05, M10-T02

- [x] **M10-T04** Integrate Workers AI (Tier 1)

  Files: `worker/src/navigator.ts` (extend)

  Do: Research available free-tier models on Workers AI at build time; select a suitable model (must be on free plan, support chat completion, not require paid tier); model ID stored in env var `AI_MODEL`; load KB from `../content/navigator-kb.json` (bundled or fetched); construct system prompt per `design.md § 9.2`; call `env.AI.run(model, {messages, stream: true})`; stream response as SSE to client; on error 3036 (quota exhausted) or other AI errors, fall through to Tier 3.

  Accept: Chat request with valid message returns streamed tokens from Workers AI; quota exhaustion triggers Tier 3 fallback.

  Commit: `feat(worker): workers ai tier 1 integration with streaming`

  Depends: M10-T03

- [x] **M10-T05** Implement KB retrieval fallback (Tier 3)

  Files: `worker/src/kb-retrieval.ts`

  Do: Export `retrieveAnswer(message: string, kb: KBEntry[]): {answer: string, action?: any}`; fuzzy-search message against all KB entry keywords; find best match; return entry's answer + optional action; if no match return off-topic fallback answer; no AI call, deterministic.

  Accept: Message "Who is Rakshit" matches `who` entry and returns correct answer; off-topic message returns fallback.

  Commit: `feat(worker): kb retrieval fallback tier 3`

  Depends: M10-T04

- [x] **M10-T06** Implement per-IP rate limiting with Workers KV

  Files: `worker/src/rate-limit.ts` (extend), `wrangler.toml` (add KV binding)

  Do: Create KV namespace `RATE_LIMIT`; bind in `wrangler.toml`; `checkRateLimit(ip, kv)`: read `kv.get(ip)`; parse counter JSON `{minute: [{ts}, ...], day: [{ts}, ...]}`; filter out entries older than 1 min / 1 day; if `minute.length ≥ 20` or `day.length ≥ 200` return `{allowed: false}`; else append current timestamp, write back, return `{allowed: true}`.

  Accept: 20 requests in 60s pass; 21st returns `{allowed: false}`; after 60s counter resets.

  Commit: `feat(worker): per-ip rate limiting with workers kv`

  Depends: M10-T03

**M10 Verification Checklist**
- [x] Navigator panel opens from HUD
- [x] Disclaimer banner visible at all times
- [x] Turnstile widget renders and returns token
- [x] Valid chat message returns streamed AI response
- [x] Workers AI quota exhaustion triggers KB retrieval fallback
- [x] 21st request in 1 minute returns HTTP 429
- [x] Escape closes Navigator panel

---

## M11 — Epilogue, Skip-Journey Mode, Reduced-Motion List, Optional Sound, Footer

### Milestone goal
The Epilogue scene completes the journey. Skip-journey and reduced-motion modes provide accessible alternatives. Optional ambient sound can be toggled. Footer with contact links and Spider-Man footnote.

- [x] **M11-T01** Build Epilogue scene

  Files: `src/components/Epilogue/Epilogue.ts`, `src/components/Epilogue/epilogue.css`, `src/scenes/epilogue.ts`

  Do: Full-viewport section; sky gradient transitions to dawn colours (`#1a0533 → #c06c3a → #f4a261 → #ffd6a0`) keyed to scroll; `assets/source/people/open-face.png` fades in as the reveal (or placeholder if asset missing); autograph SVG replays draw animation after cutout fully visible; closing line "Just be kind. That's all." in DM Sans, large, centred; contact links below: email (mailto), LinkedIn, GitHub (target="_blank" rel="noopener"); narration line from `story.md`.

  Accept: Scrolling to Epilogue shows dawn sky; cutout fades in; autograph replays; closing line visible; contact links work.

  Commit: `feat(epilogue): dawn platform with cutout reveal autograph replay and contact links`

  Depends: M3-T07, M2-T01, M1-T06

- [x] **M11-T02** Build Skip-Journey mode

  Files: `src/components/SkipJourney/SkipJourney.ts`, `src/components/SkipJourney/skipjourney.css`

  Do: "Skip the journey" button visible at top of page (always, not only on reduced-motion); on click: hide all scroll-driven sections; show a plain semantic HTML list of all content: Prologue (bio text), Act I (narration lines), Act II (6 project cards, each with name + narration + link to architecture details), Act III (10 skills listed), Act IV (4 stalls), Act V (event photos grid), Epilogue (closing line + contact links); no animations; accessible heading structure; each project card clickable to open architecture panel as a plain `<details>` element.

  Accept: Clicking "Skip the journey" immediately shows the plain list; all content accessible; no animations run.

  Commit: `feat(accessibility): skip-journey mode with plain semantic list`

  Depends: M11-T01

- [x] **M11-T03** Wire prefers-reduced-motion to Skip-Journey

  Files: `src/main.ts` (extend)

  Do: On page load: if `prefersReducedMotion() === true` then automatically activate Skip-Journey mode (call the same function as the button); no user action required; the full scroll journey never renders.

  Accept: Opening the site with `prefers-reduced-motion: reduce` in browser settings immediately shows the plain list; no animations run.

  Commit: `feat(accessibility): auto-activate skip-journey on prefers-reduced-motion`

  Depends: M11-T02, M1-T04

- [x] **M11-T04** Add optional ambient sound

  Files: `src/components/Sound/Sound.ts`, `src/components/Sound/sound.css`

  Do: If `assets/sound/ambient.mp3` exists: show a sound toggle icon in the HUD (speaker icon, default state: muted); on click: toggle `<audio loop>` play/pause; icon updates (muted/unmuted); if `prefers-reduced-motion` active, hide the toggle entirely; if file does not exist, do not render the control at all.

  Accept: Sound toggle visible (if asset present); clicking plays/pauses ambient loop; toggle hidden when reduced-motion active or asset missing.

  Commit: `feat(sound): optional ambient sound toggle with reduced-motion respect`

  Depends: M3-T06, M1-T04

- [x] **M11-T05** Build footer with contact links and Spider-Man footnote

  Files: `src/components/Footer/Footer.ts`, `src/components/Footer/footer.css`

  Do: `<footer>` element at the end of the page (after Epilogue); contact links: email, LinkedIn, GitHub; footnote text: "Spider-Man is a Marvel character, mentioned here as a personal symbol. No affiliation or endorsement implied." in small text; `--color-ticket-cream` background, dark text; accessible link focus states.

  Accept: Footer visible at bottom; contact links work; footnote text readable.

  Commit: `feat(footer): contact links and spider-man footnote`

  Depends: M11-T01

**M11 Verification Checklist**
- [x] Epilogue: dawn sky, cutout reveal, autograph replay, closing line, contact links all visible
- [x] "Skip the journey" button shows plain list immediately
- [x] `prefers-reduced-motion` auto-activates plain list on load
- [x] Sound toggle visible if `ambient.mp3` exists; hidden otherwise
- [x] Sound toggle hidden when `prefers-reduced-motion` active
- [x] Footer with contact links and footnote visible

---

## M12 — Code-First Line-Art Polish Pass (Motion, Lighting & Grain Refinement)

### Milestone goal
Refine all procedural obsidian-and-line-art SVG/WebGL scenes cleanly in code (zero decorative raster backgrounds; real photos reserved strictly for owner cutouts and event photography), polish motion timing, and calibrate grain intensity.

- [ ] **M12-T01** Polish procedural Prologue canopy & architectural line depth

  Files: `src/components/Billboard/Billboard.ts` (update)

  Do: Refine the procedural obsidian canopy girders, Mewar arch contours, and sodium beam contrast behind the owner portrait cutout without adding raster background images; ensure parallax depth and `sunglasses.png` rim lighting read cleanly.

  Accept: Prologue obsidian canopy and owner cutout render crisply in code with working 2.5D parallax.

  Commit: `feat(art): refine procedural obsidian platform canopy lines`

  Depends: M2-T04

- [ ] **M12-T02** Polish Act I WebGL wireframe corridor and horizon accents

  Files: `src/components/TransitEngine/r1Transit3d.ts` (update), `src/components/TransitEngine/r1Corridor.ts` (update)

  Do: Fine-tune WebGL line opacity, viaduct arch wireframe rhythm, station accent color transitions, and Canvas 2D fallback parity on obsidian `#07080b` ground.

  Accept: Act I pure obsidian-and-lines corridor renders crisply in WebGL and Canvas 2D fallback without raster textures.

  Commit: `feat(art): refine act i wireframe corridor and horizon linework`

  Depends: M3-T02, M3-T04

- [ ] **M12-T03** Polish procedural Workshop diorama and SVG object props

  Files: `src/components/Workshop/Workshop.ts` (update), `src/components/Workshop/hotspots.ts` (update)

  Do: Refine procedural tungsten lighting cones, workbench linework, and animated SVG prop indicators in pure vector code without raster room textures; verify camera push/pull smoothness.

  Accept: Code-drawn Workshop room and six interactive SVG props render crisply; camera push unaffected.

  Commit: `feat(art): refine workshop vector linework and animated svg props`

  Depends: M4-T01, M4-T02

- [ ] **M12-T04** Motion polish pass

  Files: All animation code (GSAP tweens, durations, easings)

  Do: Review all animations against the motion spec in `design.md § 12`; adjust any durations or easings that feel off; ensure choreography is smooth; test on a mid-range device; apply `safeDuration` everywhere; test reduced-motion mode.

  Accept: All animations match design spec; no janky transitions; reduced-motion mode works; 60 fps on target device.

  Commit: `chore(motion): polish animation timing and easing`

  Depends: M11-T03

**M12 Verification Checklist**
- [ ] Illustrated layers render if assets exist; placeholders remain otherwise
- [ ] Parallax, pulse reveal, paint flood, camera push all work with new art
- [ ] All motion timing matches design spec
- [ ] 60 fps on mid-range device
- [ ] `prefers-reduced-motion` stops all animations

---

## M13 — Hardening (Performance, Accessibility, Security Audit, CSP Hash, Cross-Browser QA)

### Milestone goal
Performance targets met. Accessibility score ≥ 90. Security headers correct. CSP hashes updated. Cross-browser QA passed.

- [ ] **M13-T01** Performance audit and optimizations

  Files: All

  Do: Run Lighthouse mobile (slow-4G, Moto G Power simulation); measure LCP; if > 2.5s identify bottlenecks; lazy-load off-screen images; defer non-critical JS; ensure canvas animations pause off-screen; check JS bundle size (target ≤ 150 KB gzipped); optimize font loading; preload critical assets; measure FPS with Chrome DevTools Performance panel.

  Accept: Lighthouse LCP ≤ 2.5s; FPS ≥ 60 on target device; JS bundle ≤ 150 KB gzipped.

  Commit: `perf: optimize for lcp 2.5s and 60fps target`

  Depends: M12-T04

- [ ] **M13-T02** Accessibility audit

  Files: All

  Do: Run Lighthouse Accessibility audit; target score ≥ 90; fix: missing alt text, insufficient contrast, missing ARIA labels, focus trap issues, keyboard navigation gaps; test with keyboard only (no mouse); test skip link; test reduced-motion mode; test screen reader (NVDA or VoiceOver) on key interactions.

  Accept: Lighthouse Accessibility ≥ 90; all interactions keyboard-accessible; skip link works; screen reader announces key content.

  Commit: `a11y: fix accessibility issues for lighthouse score 90+`

  Depends: M11-T03

- [ ] **M13-T03** Security audit

  Files: All

  Do: Run `npm audit --audit-level=moderate`; fix or suppress findings; verify no secrets in client code; verify Worker secrets in env vars only; check CORS on Worker; verify rate limit works; test Turnstile token validation (forge a token, expect 403); verify no personal data logged.

  Accept: `npm audit` passes with zero moderate+ findings; forged Turnstile token returns 403; rate limit enforced; no secrets in client code.

  Commit: `security: audit dependencies and worker security`

  Depends: M10-T06

- [ ] **M13-T04** Update CSP hashes for GSAP and Turnstile

  Files: `vercel.json`

  Do: Compute SRI hash for GSAP script tag; compute SRI hash for Turnstile script tag; replace `<GSAP_HASH>` and `<TURNSTILE_HASH>` placeholders in `vercel.json` CSP header; deploy and verify CSP in response headers; test in browser console (no CSP errors).

  Accept: Response headers include correct CSP with real hashes; no CSP errors in console; scripts load correctly.

  Commit: `security: update csp hashes for gsap and turnstile`

  Depends: M0-T02, M10-T02

- [ ] **M13-T05** Cross-browser QA at 4 breakpoints

  Files: All

  Do: Test in Chrome, Safari, Firefox at widths 390px, 768px, 1280px, 1920px; check: layout integrity, animations, parallax, hotspot interactions, Navigator panel, photo wall, reduced-motion mode; document any browser-specific bugs and fix.

  Accept: Visual QA passes in all 3 browsers at all 4 breakpoints; no layout breakage; all interactions work.

  Commit: `test: cross-browser qa chrome safari firefox at 4 breakpoints`

  Depends: M13-T02

- [ ] **M13-T06** Low-end mobile device test

  Files: All

  Do: Test on a real low-end Android device (or BrowserStack); check scroll performance, canvas animations, touch interactions; ensure no crashes; measure FPS; adjust particle counts or animation complexity if needed.

  Accept: Site usable on low-end device; no crashes; FPS acceptable (≥ 30 fps minimum).

  Commit: `test: low-end mobile device performance validation`

  Depends: M13-T01

- [ ] **M13-T07** SEO meta tags and Open Graph

  Files: `index.html`

  Do: Add `<title>Rakshit Trivedi — Signal Express</title>`; add meta description; add Open Graph tags (og:title, og:description, og:image, og:url); add Twitter card tags; ensure canonical URL set; add structured data (JSON-LD) for Person schema with name, url, jobTitle, alumniOf.

  Accept: Meta tags present; Open Graph validator passes; structured data valid.

  Commit: `feat(seo): add meta tags open graph and structured data`

  Depends: M11-T05

- [ ] **M13-T08** Final dependency audit and lock

  Files: `package-lock.json`, `worker/package-lock.json`

  Do: Run `npm audit fix`; verify no vulnerabilities; commit lock files; re-run CI to ensure green.

  Accept: `npm audit` clean; CI green; lock files committed.

  Commit: `chore: final dependency audit and lock`

  Depends: M13-T03

**M13 Verification Checklist**
- [ ] Lighthouse mobile LCP ≤ 2.5s
- [ ] Lighthouse Accessibility ≥ 90
- [ ] `npm audit --audit-level=moderate` passes
- [ ] CSP headers with correct hashes in production
- [ ] Cross-browser QA passed (Chrome, Safari, Firefox, 4 breakpoints)
- [ ] Low-end mobile device test passed
- [ ] SEO meta tags and Open Graph present

---

## M14 — Launch (DNS Config, Checklist Sign-Off, Deploy to Production)

### Milestone goal
DNS configured at ola.cv. Launch checklist complete. Site live at rakshittrivedi.cv.

- [ ] **M14-T01** Verify LAUNCH-CHECKLIST.md readiness

  Files: `LAUNCH-CHECKLIST.md`

  Do: Review every section of LAUNCH-CHECKLIST.md; confirm all TO CONFIRM items resolved or owner-waived; confirm all owner-supplied assets present or waived; confirm all legal items ticked; confirm all QA items ticked; confirm all Navigator Worker items ticked; document any blockers.

  Accept: All sections reviewed; blockers documented; owner sign-off obtained for unresolved items.

  Commit: `chore(launch): verify launch checklist readiness`

  Depends: M13-T08

- [ ] **M14-T02** Deploy Worker to production

  Files: `worker/`

  Do: `npx wrangler deploy` from `worker/`; verify Worker URL; test `/health` endpoint; test `/chat` endpoint with real traffic; verify CORS, rate limit, Turnstile validation all work in production; set Worker secrets in Cloudflare dashboard (Turnstile secret, any AI keys).

  Accept: Worker live at `*.workers.dev`; `/health` returns 200; `/chat` works; secrets set.

  Commit: `deploy(worker): deploy navigator worker to production`

  Depends: M10-T06

- [ ] **M14-T03** Configure DNS at ola.cv and deploy to Vercel

  Files: Vercel project settings, DNS registrar panel at ola.cv

  Do: Add Vercel A record and CNAME at ola.cv per LAUNCH-CHECKLIST Section 6; add `rakshittrivedi.cv` and `www.rakshittrivedi.cv` in Vercel project Domains settings; wait for DNS propagation; verify "Valid Configuration" in Vercel; verify HTTPS cert issued; test `https://rakshittrivedi.cv` and `https://www.rakshittrivedi.cv` → both work, www redirects to non-www; verify all security headers present in production response.

  Accept: DNS resolves; HTTPS cert issued; site live at `https://rakshittrivedi.cv`; security headers present.

  Commit: `deploy(production): configure dns and deploy to vercel`

  Depends: M14-T02

**M14 Verification Checklist**
- [ ] LAUNCH-CHECKLIST.md reviewed and signed off
- [ ] Worker deployed and tested in production
- [ ] DNS configured at ola.cv; Vercel shows "Valid Configuration"
- [ ] `https://rakshittrivedi.cv` live and working
- [ ] `https://www.rakshittrivedi.cv` redirects to non-www
- [ ] HTTPS certificate issued by Vercel
- [ ] Security headers present in production response
- [ ] Owner performs final walkthrough on mobile device
- [ ] Owner gives written go-ahead

---

## R1 Revision — Direction, Typography, Language & Reference Visuals (`revision/r1-direction`)

### Milestone goal
Align visuals with the `eightythree-design.de` first-person railway direction, establish a refined type pairing (sans + serif + HUD mono), broaden copy beyond "signal and noise" under the Neighbourhood Express framing, and resolve M4 screenshot layout issues behind `VITE_REV=r1` without altering M4 baseline when unset.

- [x] **R1-T01** Safety baseline tag, branch, and M4 screenshot archive

  Files: `TASK.md`, `PROGRESS.md`, `qa/baseline-m4/*.png`

  Do: Verify clean git tree; create and push tag `m4-baseline` from `main`; create branch `revision/r1-direction`; capture baseline screenshots of all 6 implemented M4 screens (`loader`, `prologue-billboard`, `act1-dusk`, `act1-night`, `act2-workshop`, `act2-panel`) across `390`, `768`, `1280`, and `1920` widths under `/qa/baseline-m4/`; append `R1 Revision` block to `TASK.md` and log in `PROGRESS.md`.

  Accept: Tag `m4-baseline` pushed; branch `revision/r1-direction` active; 24 PNG baselines saved in `/qa/baseline-m4/`.

  Commit: `chore(r1): capture m4 baselines and record revision plan`

  Depends: M4-T06

- [x] **R1-T02** Codebase audit for tokens, copy, and hard-coded bypasses

  Files: `AUDIT-R1.md`

  Do: Audit every module, stylesheet, content file, and hard-coded colour/type/spacing/radius/shadow/motion/copy value bypassing central tokens; document a minimal tokens-first refactor plan behind `VITE_REV=r1`. Stop for owner approval before Step 2.

  Accept: `AUDIT-R1.md` accurately maps all files and bypasses with zero code modifications.

  Commit: `docs(r1): add codebase audit and token centralization plan`

  Depends: R1-T01

- [x] **R1-T03** Reference visual study of eightythree-design.de

  Files: `VISUAL-REVISION.md`

  Do: Study `https://www.eightythree-design.de/` (and `/reference/eightythree/` if present) on desktop and mobile widths; extract visual, typographic, composition, lighting, camera, pacing, and UI furniture principles; map adopt/adapt/skip decisions alongside Indian-railway distinctions; stop for owner approval before Step 3.

  Accept: `VISUAL-REVISION.md` approved by owner with zero copied assets/copy/code.

  Commit: `docs(r1): add eightythree-design reference study and adaptation map`

  Depends: R1-T02

- [x] **R1-T04** Typography exploration route `/dev/type` and token swap

  Files: `src/dev/type.ts`, `src/styles/typography.css`, `src/styles/tokens.css`, `src/lib/tokens.ts`

  Do: Build dev-only `/dev/type` route showcasing three self-hosted open-licence type systems (`Bricolage Grotesque + Instrument Serif`, `Inter Tight + Fraunces`, `Barlow + Newsreader`, plus HUD mono) with fluid `clamp()` scales, metric-matched fallbacks (`size-adjust`), and real portfolio specimens; stop for owner pick, then apply chosen system via tokens only.

  Accept: Dev route renders all 3 pairings cleanly on desktop/mobile; selected pairing active solely via tokens.

  Commit: `feat(r1): add /dev/type typography specimen route and tokens`

  Depends: R1-T03

- [x] **R1-T05** Centralize visual & motion tokens and add `VITE_REV=r1` gate

  Files: `src/lib/revision.ts`, `src/styles/tokens.css`, `src/lib/tokens.ts`

  Do: Add `isR1Enabled()` (`import.meta.env.VITE_REV === 'r1'`); extend `tokens.css` and `src/lib/tokens.ts` with semantic colour, spacing, radii, z-index, elevation shadow, and GSAP/Canvas motion constants so components have zero inline magic values; verify M4 renders unchanged when `VITE_REV` is unset.

  Accept: All tokens centralized; unset `VITE_REV` produces pixel-identical M4 behaviour.

  Commit: `refactor(r1): centralize design tokens and add VITE_REV gate`

  Depends: R1-T04

- [x] **R1-T06** Language & voice guide revision (Neighbourhood Express)

  Files: `content/voice-guide.md`, `content/story.md`, `content/navigator-kb.json`, `src/lib/content.ts`, `tests/voice-guide.test.ts`

  Do: After owner approves `/content/story-v2.md`, apply copy revisions exclusively via the content layer and KB (Neighbourhood Express, retired signal/noise wording outside the workshop "tingle" motif); author `content/voice-guide.md`; add a build/unit test failing on banned words (`noise`, `signal`, `instrument`) outside allowed workshop files while preserving facts and no-invented-numbers constraints.

  Accept: Approved copy active via content layer; banned-word scan test passes.

  Commit: `feat(content): apply r1 voice guide and neighbourhood express copy`

  Depends: R1-T05

- [x] **R1-T07** Revisit components behind `VITE_REV=r1` (HUD, Loader, Chrome)

  Files: `src/components/Loader/*`, `src/components/HUD/*`, `src/components/Workshop/plaques.ts`

  Do: Behind `VITE_REV=r1`, source Loader ticket copy from content files ("Neighbourhood Express", "Passenger: you", "Class: window seat"); replace floating HUD card + `"illustrative data"` + dashes with an integrated slim rail showing accurate station names, km, and km/h derived from scroll; restyle shelf plaques as brass/enamel plates.

  Accept: HUD integrated without content overlap, dashes, or "Everywhere"; Loader & plaques updated under `VITE_REV=r1`.

  Commit: `feat(r1): revise loader copy, integrated hud rail, and enamel plaques`

  Depends: R1-T06

- [x] **R1-T08** Revisit scenes behind `VITE_REV=r1` (Billboard, Transit, Workshop)

  Files: `src/components/Billboard/*`, `src/components/TransitEngine/*`, `src/components/Workshop/*`, `src/scenes/*`

  Do: Behind `VITE_REV=r1`, recompose Home Base as a 2.5D lit hoarding (large portrait layered in front of name, large 2-sentence lead + parallax depth captions, ambient light falloff); upgrade Act I / station transit toward first-person window perspective, atmospheric haze, platform lamps, and camera sway; replace Workshop wireframes with layered painted room props and object hotspots with hover/focus glow + label.

  Accept: Known M4 issues resolved under `VITE_REV=r1`; M4 baseline preserved when unset.

  Commit: `feat(r1): upgrade home base, transit perspective, and workshop visuals`

  Depends: R1-T07

- [ ] **R1-T09** Optional Three.js first-person transit spike (`spike/transit-3d`)

  Files: `spike/transit-3d` branch only

  Do: On isolated unmerged branch `spike/transit-3d`, prototype a minimal Three.js rail-spline transit pass (stylised low-poly world, fog, directional dusk light, instanced props, window camera) and measure mid-range phone fps, bundle delta, and screenshots for owner decision.

  Accept: Comparative report and screenshots delivered; branch kept unmerged.

  Commit: `chore(spike): evaluate optional threejs transit scene`

  Depends: R1-T08

- [x] **R1-T10** R1 regression verification, baseline diff, and Lighthouse report

  Files: `qa/r1/*`, `PROGRESS.md`, `TASK.md`

  Do: Run all unit tests, Playwright checks, `prefers-reduced-motion`, accessibility checks, Lighthouse mobile before/after, and capture `390/768/1280/1920` screenshots under `VITE_REV=r1`; compare against `/qa/baseline-m4/` explaining every diff; stop for owner sign-off before removing `VITE_REV` flag.

  Accept: Zero regressions; diff report, Lighthouse delta, and screenshots delivered.

  Commit: `test(r1): complete visual regression diff and lighthouse comparison`

  Depends: R1-T08

**R1 Verification Checklist**
- [x] `m4-baseline` tag and `/qa/baseline-m4/` screenshots preserved untouched
- [x] `AUDIT-R1.md` and `VISUAL-REVISION.md` approved at gates
- [x] Unset `VITE_REV` keeps M4 rendering intact
- [x] Home Base billboard, integrated HUD, typography, voice, and painted Workshop verified at 390, 768, 1280, 1920
- [x] Banned-word content test, reduced-motion, accessibility, and Lighthouse regressions pass
