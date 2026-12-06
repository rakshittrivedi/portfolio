# R1 Codebase Audit & Token Centralization Plan (`AUDIT-R1.md`)

**Branch:** `revision/r1-direction` (branched from `m4-baseline` @ `6dbcdeb`)
**Scope:** Mapping of modules, styling/motion tokens, content/copy locations, hard-coded bypasses, and a minimal tokens-first refactor plan behind `VITE_REV=r1`. Zero source code was modified during this audit.

---

## 1. Module Inventory

### Core App & Libraries
| Module | Responsibility | Key Exports |
|--------|-----------------|-------------|
| [index.html](file:///d:/portfolio/index.html) | Document shell, dark `color-scheme`, inline SVG favicon, entry script | `#app` mount root |
| [src/main.ts](file:///d:/portfolio/src/main.ts) | Skip-link creation (`a.skip-link` → `#main-content`), mounts Loader, mounts Prologue/Act I/Workshop/HUD on `boarded` | `SITE_TITLE`, `mountApp` |
| [src/lib/tokens.ts](file:///d:/portfolio/src/lib/tokens.ts) | TS mirror of design tokens for Canvas 2D & GSAP | `PALETTE`, `DURATIONS_MS`, `EASINGS`, `DEPTH_COEFFICIENTS` |
| [src/lib/content.ts](file:///d:/portfolio/src/lib/content.ts) | Schema validation (`ArchData`, `KBEntry`) & async fetchers (`/content/*`) | `parseArchData`, `parseKB`, `loadStory`, `loadKB`, `loadArchitecture` |
| [src/lib/gsap.ts](file:///d:/portfolio/src/lib/gsap.ts) | Registers `ScrollTrigger` & `MotionPathPlugin`, sets `ignoreMobileResize: true` | `gsap`, `ScrollTrigger`, `MotionPathPlugin` |
| [src/lib/parallax.ts](file:///d:/portfolio/src/lib/parallax.ts) | Pointer / `DeviceOrientation` / touch-drag depth displacement driver | `computeLayerOffset`, `initMouseParallax`, `initTiltParallax`, `initDragParallax` |
| [src/lib/canvas.ts](file:///d:/portfolio/src/lib/canvas.ts) | High-DPI canvas (`dpr <= 2`) & `IntersectionObserver` off-screen pauser | `createDPICanvas`, `pauseOffScreen` |
| [src/lib/reduced-motion.ts](file:///d:/portfolio/src/lib/reduced-motion.ts) | Reduced-motion media query helper & duration clamping | `prefersReducedMotion`, `onMotionPreferenceChange`, `safeDuration` |

### Global Styles & Fonts
| File | Responsibility |
|------|-----------------|
| [src/styles/tokens.css](file:///d:/portfolio/src/styles/tokens.css) | Root CSS custom properties (palette, font stacks, durations, easings, depths) |
| [src/styles/typography.css](file:///d:/portfolio/src/styles/typography.css) | Self-hosted `@font-face` rules for `.woff2` assets in `src/fonts/` |
| [src/styles/global.css](file:///d:/portfolio/src/styles/global.css) | Box-sizing, resets, body background/font/colour, `:focus-visible`, `.skip-link`, reduced-motion overrides |

### Components & Scenes
| Scene / Component | Files |
|-------------------|-------|
| **Loader** | [Loader.ts](file:///d:/portfolio/src/components/Loader/Loader.ts), [loader.css](file:///d:/portfolio/src/components/Loader/loader.css), [assets/autograph.svg](file:///d:/portfolio/assets/autograph.svg) |
| **Prologue (Home Base)** | [Billboard.ts](file:///d:/portfolio/src/components/Billboard/Billboard.ts), [billboard.css](file:///d:/portfolio/src/components/Billboard/billboard.css), [prologue.ts](file:///d:/portfolio/src/scenes/prologue.ts), [sunglasses.png](file:///d:/portfolio/assets/source/people/sunglasses.png) |
| **HUD** | [HUD.ts](file:///d:/portfolio/src/components/HUD/HUD.ts), [hud.css](file:///d:/portfolio/src/components/HUD/hud.css) |
| **Act I (Transit Engine)** | [act1.ts](file:///d:/portfolio/src/scenes/act1.ts), [stations.ts](file:///d:/portfolio/src/data/stations.ts), [sky.ts](file:///d:/portfolio/src/components/TransitEngine/sky.ts), [silhouettes.ts](file:///d:/portfolio/src/components/TransitEngine/silhouettes.ts), [silhouettes.css](file:///d:/portfolio/src/components/TransitEngine/silhouettes.css), [pulse.ts](file:///d:/portfolio/src/components/TransitEngine/pulse.ts), [paintFlood.ts](file:///d:/portfolio/src/components/TransitEngine/paintFlood.ts), [particles.ts](file:///d:/portfolio/src/components/TransitEngine/particles.ts), [Narration.ts](file:///d:/portfolio/src/components/TransitEngine/Narration.ts), [narration.css](file:///d:/portfolio/src/components/TransitEngine/narration.css), [window.ts](file:///d:/portfolio/src/components/TransitEngine/window.ts), [window.css](file:///d:/portfolio/src/components/TransitEngine/window.css) |
| **Act II (Workshop)** | [Workshop.ts](file:///d:/portfolio/src/components/Workshop/Workshop.ts), [workshop.css](file:///d:/portfolio/src/components/Workshop/workshop.css), [hotspots.ts](file:///d:/portfolio/src/components/Workshop/hotspots.ts), [hotspot.css](file:///d:/portfolio/src/components/Workshop/hotspot.css), [plaques.ts](file:///d:/portfolio/src/components/Workshop/plaques.ts), [camera.ts](file:///d:/portfolio/src/components/Workshop/camera.ts), [Panel.ts](file:///d:/portfolio/src/components/Workshop/Panel.ts), [panel.css](file:///d:/portfolio/src/components/Workshop/panel.css) |

### Content & Build Pipeline
| File | Role |
|------|------|
| [content/story.md](file:///d:/portfolio/content/story.md) | Current Story Bible v1 (Prologue paragraphs, narration lines, footer footnote) |
| [content/navigator-kb.json](file:///d:/portfolio/content/navigator-kb.json) | 25 structured Navigator QA entries |
| `content/architectures/*.json` | 6 architecture skeletons (`neurospeak`, `eeg-rl`, `stock`, `lendiq`, `urbaniq`, `geoai`) |
| `content/story-v2.md` | Untracked draft file present on disk (pending Step 4 approval) |
| [vite.config.ts](file:///d:/portfolio/vite.config.ts) | Validates `story.md`, `navigator-kb.json`, and `architectures/*.json` at build start; copies `content/` into `dist/content/`; splits `gsap` chunk |

---

## 2. Current Token Surface & Structural Gaps

### Existing Tokens (`tokens.css` & `src/lib/tokens.ts`)
- **Palette (7):** `--color-ink-navy` (`#0d1117`), `--color-station-yellow` (`#ffcf2e`), `--color-led-amber` (`#ffaa00`), `--color-signal-red` (`#e63946`), `--color-signal-green` (`#2dc653`), `--color-ticket-cream` (`#f5f0e8`), `--color-white` (`#ffffff`).
- **Fonts (3):** `--font-board` (`'Bebas Neue', sans-serif`), `--font-body` (`'DM Sans', sans-serif`), `--font-mono` (`'JetBrains Mono', monospace`).
- **Motion (5 durations + 3 easings):** `80ms`, `200ms`, `400ms`, `800ms`, `1400ms`; `--ease-out-expo`, `--ease-in-expo`, `--ease-spring`.
- **Depths (5):** `--depth-bg` (`0.02`), `--depth-mid1` (`0.06`), `--depth-mid2` (`0.12`), `--depth-near` (`0.22`), `--depth-frame` (`0.00`).

### Missing Token Categories
1. **No semantic colour tokens** for surfaces, elevated scrims, border hairlines, dimmer backdrops, atmospheric/sky stops, or muted text inks.
2. **No typographic scale tokens** (`--text-*`, line-heights, tracking/letter-spacing, prose measure `ch`).
3. **No fallback font metric-override `@font-face` rules** (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`) in `typography.css`.
4. **No spacing, border-radius, z-index layer, or elevation shadow tokens.**
5. **No GSAP easing string constants or Canvas/Scroll duration tokens** in `src/lib/tokens.ts` (GSAP calls hardcode `'expo.out'`, `'expo.in'`, `'sine.inOut'`).

---

## 3. Hard-Coded Values Bypassing Tokens

### A. Colours (Hex & RGBA Literals)
| Location | Hard-Coded Values |
|----------|-------------------|
| `index.html` | `<meta name="theme-color" content="#0d1117">`, inline SVG favicon (`#0d1117`, `#ffaa00`) |
| `loader.css` | `rgba(255, 207, 46, 0.08/0.35)`, `rgba(13, 17, 23, 0/0.25/0.35/0.78)`, `rgba(0, 0, 0, 0.55)` |
| `Billboard.ts` | Brick pattern rects (`#1b1714`, `#2a221d`, `#251e1a`, `#27201b`, `#2c231e`, `#241d19`) |
| `billboard.css` | Portrait fallback `#2f3542`; hoarding gradients `rgba(22, 26, 34, 0.9)`, `rgba(13, 17, 23, 0.94/0.75)`, `rgba(18, 22, 30, 0.92)`; sweep `rgba(255, 255, 255, 0.06/0.35)`; shadows `rgba(0, 0, 0, 0.65/0.7/0.72)` |
| `sky.ts` | Dusk stops `['#1a0533', '#c06c3a', '#f4a261']` |
| `silhouettes.ts` | Far fill `#1a2535`, mid fill `#111824`, near fill `#080c12`, white strokes `rgba(255, 255, 255, 0.4/0.45/0.55/0.6)` |
| `pulse.ts` | Night veil `'rgba(0, 0, 0, 0.78)'`, echo ring `rgba(255, 170, 0, ...)` |
| `paintFlood.ts` | `DEFAULT_FLOOD_COLOR = '#f4a261'`, `STATION_FLOOD_COLORS` |
| `particles.ts` | White particle fills `rgba(255, 255, 255, ...)` |
| `hud.css` | `rgba(13, 17, 23, 0.92)`, amber opacity steps `rgba(255, 170, 0, 0.1/0.2/0.28/0.32/0.4/0.68/0.72/0.85)`, white glint `0.06`, shadow `0.45` |
| `narration.css` | Text shadow `rgba(13, 17, 23, 0.92/0.96)` |
| `window.css` | Reflection white gradients `rgba(255, 255, 255, 0.85/0.9)` at `0.04` opacity; bezel border `rgba(8, 12, 18, 0.72)`; shadow `rgba(0, 0, 0, 0.48)` |
| `Workshop.ts` & `workshop.css` | Room palette `#1a1210`, `#140e0c`, `#0f0a09`, `rgba(255, 170, 0, 0.14)`, `rgba(244, 162, 97, 0.05)`, `rgba(255, 207, 46, 0.18)`, `rgba(10, 7, 6, 0.72)`, `rgba(255, 255, 255, 0.02..0.3)`, plaque shadow/border `rgba(13, 17, 23, 0.25)`, `rgba(0, 0, 0, 0.4/0.85)` |
| `hotspot.css` | `rgba(13, 17, 23, 0.72/0.9)`, `rgba(255, 255, 255, 0.22/0.86)`, `rgba(255, 207, 46, 0.65)` |
| `panel.css` | Dimmer `rgba(0, 0, 0, 0.6)`, surface `rgba(13, 17, 23, 0.96)`, border `rgba(255, 207, 46, 0.35)`, close button `rgba(255, 255, 255, 0.06/0.28)` |

### B. Typography Sizes, Measures, Case & Spacing / Radii / Z-Index
- **Font sizes / line-heights / tracking:** Ad-hoc `clamp(...)`, `rem`, and tracking values in every component CSS file (`global.css`, `loader.css`, `billboard.css`, `hud.css`, `narration.css`, `workshop.css`, `hotspot.css`, `panel.css`).
- **Case rules:** `.billboard__name` and `#panel-title` transform display text to uppercase (`Bebas Neue`), while R1 restricts uppercase strictly to small labels and station plates.
- **Border radii:** Hard-coded `0.25rem`, `0.375rem`, `0.5rem`, `0.75rem`, `6` (SVG `rx`) across CSS and SVG builders.
- **Z-index layers:** Hard-coded integers (`0` sky, `1..3` silhouettes, `4` pulse, `5` flood, `6` particles, `7` narration, `8` window; Billboard `0..7`; Workshop `1..5`; HUD `100`; Dimmer `140`; Panel `150`; Loader `1000`; Skip link `2000`).
- **Shadows & filters:** Component-local `box-shadow`, `text-shadow`, `drop-shadow`, and `backdrop-filter: blur(4px / 8px)` literals.

### C. Motion & Scene Timing Parameters Bypassing `tokens.ts`
| File | Hard-Coded Motion / Physics Constants |
|------|---------------------------------------|
| `Loader.ts` | `AUTOGRAPH_PATH_MS = 400`, `BUTTON_FADE_MS = 300`, GSAP `'sine.inOut'`, `'expo.out'` |
| `prologue.ts` | GSAP `'expo.out'`, entrance offset `y: 40` |
| `Billboard.ts` & `billboard.css` | Glint tween (`xPercent: 180, opacity: 0.45`), `billboard-sweep 3s linear infinite` |
| `parallax.ts` | `MAX_DISPLACEMENT_PX = 24`, `LERP_FACTOR = 0.08`, `SETTLE_THRESHOLD = 0.001`, `MAX_TILT_DEG = 25` |
| `pulse.ts` | `DEFAULT_PULSE_CONFIG.durationMs = 1800`, `revealWidth = 80` |
| `paintFlood.ts` | `FLOOD_DURATION_MS = 1200`, `peak alpha = 0.28` |
| `particles.ts` | `DESKTOP_PARTICLE_COUNT = 60`, `MOBILE_PARTICLE_COUNT = 20`, `MOBILE_BREAKPOINT_PX = 768` |
| `Narration.ts` | `NARRATION_FADE_IN_MS = 600`, `NARRATION_HOLD_MIN_MS = 2000`, `NARRATION_FADE_OUT_MS = 400`, `'expo.out'` / `'expo.in'` |
| `window.ts` | `WINDOW_REFLECTION_RANGE_PX = 3` |
| `act1.ts` | `ACT1_SCROLL_VIEWPORTS = 6`, inline station thresholds |
| `HUD.ts` | `KM_PER_VIEWPORT = 12.5`, `MAX_DISPLAY_KMH = 160` |
| `Workshop.ts` | Narration fade `0.6s`, `'expo.out'` |
| `camera.ts` | `CAMERA_ARRIVED_RATIO = 0.6`, default `scale: 1.55`, `'expo.out'` |
| `Panel.ts` | `PANEL_FADE_MS = 400`, `'expo.out'` / `'expo.in'` |

---

## 4. Copy & Language Inventory (and R1 Banned-Word Hits)

### Copy Inside `content/`
- `content/story.md`: Uses **Signal Express**, `"noise is a language"`, `"where to point the instrument"`, `"When the noise gets too loud"`, and `"signal cabin"`. (Untracked `content/story-v2.md` is present on disk for Step 4 approval.)
- `content/navigator-kb.json`: Entries `who`, `neurospeak`, `interests` (`"When the noise gets too loud"`), and `tagline` (`"signal"`, `"noise"`, `"instrument"`, `"I build instruments that find the signal."`) contain R1-retired terminology.

### Hard-Coded Copy Living in Code (Must Move to Content Layer)
| File | Hard-Coded Copy / Labels |
|------|--------------------------|
| `index.html` & `src/main.ts` | `<title>Signal Express — Rakshit Trivedi</title>`, `'Skip to main content'` |
| `src/components/Loader/Loader.ts` | `'SIGNAL EXPRESS'`, `'Boarding Pass'`, `'Train 00101 · Udaipur → Everywhere'`, `'RAKSHIT TRIVEDI'`, `'SIGNAL CLASS · 01'`, `'Board the train'` |
| `src/components/Billboard/Billboard.ts` | `'Rakshit Trivedi'`, `'Loading story...'` |
| `src/data/stations.ts` | Station names `'Noise Junction'`, `'Signal Pass'`, `'The Workshop'`, `'Everywhere'` |
| `src/components/HUD/HUD.ts` | `'NOW'`, `'NEXT'`, `'KM'`, `'KM/H'`, `'── '`, `'illustrative data'`, `'Route telemetry indicator'`, `'Open route navigator'` |
| `src/scenes/act1.ts` | `'Act I — The Night Ride'` |
| `src/components/Workshop/Workshop.ts` | `WORKSHOP_FALLBACK_NARRATION`, `'Act II — The Workshop'`, `'Project'`, `'The Workshop'`, `'Everywhere'` |
| `src/components/Workshop/hotspots.ts` | Display names (`NeuroSpeak`, `EEG-RL`, `Stock Predictor`, `LendIQ`, `UrbanIQ`, `Geo AI`) + `'Open ${spot.name} architecture'` |
| `src/components/Workshop/plaques.ts` | `'Mentaify — AI student wellness app · SIH 2025'`, `'Prashikshan — Smart India Hackathon · ~1,000 active users'` |
| `src/components/Workshop/Panel.ts` | `'Close panel'`, `'Architecture'`, `'Loading ${name}...'` |

---

## 5. Minimal Refactor Plan (Tokens First, Flag-Gated behind `VITE_REV=r1`)

1. **Add Revision Flag Helper (`src/lib/revision.ts`):** Expose `isR1Enabled(): boolean` checking `import.meta.env.VITE_REV === 'r1'` and apply `document.documentElement.dataset.rev = 'r1'` at bootstrap when active. Unset env leaves M4 identical.
2. **Centralize Tokens First (`src/styles/tokens.css`, `src/lib/tokens.ts`, `src/styles/typography.css`):**
   - Add CSS variables for semantic surfaces, borders, scrims, sky/atmosphere stops, spacing scale (`--space-*`), radius scale (`--radius-*`), z-index layer tokens (`--z-*`), shadows, fluid typography scale (`--text-*`, `--leading-*`, `--tracking-*`, `--measure-prose`), and metric-matched `@font-face` fallbacks.
   - Mirror GSAP easing identifiers (`GSAP_EASINGS`), canvas/scroll timing constants, and R1 palette overrides in `src/lib/tokens.ts` and `[data-rev="r1"]` CSS scope so typography swaps happen in **one token block** (`Step 3`).
3. **Centralize Copy in Content Layer (`src/lib/content.ts` + content JSON/Markdown):**
   - Extract Chrome/UI strings (site title, train name `"Neighbourhood Express"`, boarding ticket metadata, HUD labels, station roster, fallback narration lines, shelf plaque text, workshop labels) into typed content files validated in `vite.config.ts` and enforce the Step 4 banned-word scanner test.
4. **Migrate Components & Scenes Module-by-Module behind `VITE_REV=r1` (`Step 5`):**
   - **Components:** Loader copy binding, integrated slim HUD rail (removing `"illustrative data"`, dashes, and `"Everywhere"`), brass/enamel shelf plates, unified button/panel/focus tokens.
   - **Scenes:** Home Base 2.5D billboard recomposition (portrait over name, large 2-sentence lead + staggered depth captions, hoarding lighting), upgraded first-person transit corridor + station platforms, painted/illustrated Workshop room (`6` object hotspots with hover/focus glow + label).
   - Remove the `VITE_REV=r1` gate only after full visual regression approval in `Step 6`.
