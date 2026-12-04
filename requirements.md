<!--
ASSUMPTIONS
-----------
A1  Domain is rakshittrivedi.cv; DNS lives at ola.cv; exact registrar UI steps are TBC (noted in LAUNCH-CHECKLIST).
A2  "Vercel" means the free Hobby tier unless the owner upgrades.
A3  Cloudflare Workers free plan limit is 100,000 requests/day and 10,000 Neurons/day for Workers AI; these figures must be re-verified at build time.
A4  The autograph SVG paths come verbatim from APPENDIX A; no artistic interpretation.
A5  "Mobile" means 390 px wide; "tablet" 768 px; "desktop" 1280+ px.
A6  Optional ambient sound is off by default and never auto-plays.
A7  People in event photos have been confirmed by the owner as fine to publish.
A8  LendIQ, UrbanIQ, Geo AI, and Stock Return Predictor have no confirmed public numbers; all demo values are labelled "illustrative data" or "concept".
A9  Roll numbers, student IDs, and the EEG-RL client identity are never published anywhere.
A10 The Spider-Man reference appears in text only; no Marvel artwork, logos, or costume imagery.
-->

# Requirements — Signal Express Portfolio

## 1  Vision

A personal portfolio for Rakshit Trivedi at **rakshittrivedi.cv** that tells a story first and showcases work second. It must feel built by a very experienced creative developer, not assembled from a template.

---

## 2  User Stories

### US-L  Loader

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| L-1 | As a first-time visitor I want to see a boarding ticket so I feel the journey metaphor immediately. | WHEN the page loads THEN a full-screen boarding ticket is displayed reading "Signal Express, Train 00101, Udaipur → Everywhere" before any other content is visible. |
| L-2 | As a visitor I want to watch the autograph draw itself so the site feels handcrafted. | WHEN the ticket appears THEN the SVG autograph animates path-by-path using a draw (stroke-dashoffset) animation in under 2 s; WHEN the animation completes THEN a "Board the train" button becomes interactive. |
| L-3 | As a visitor who has already boarded I want the loader to not reappear on soft navigation. | WHEN a session-storage flag `boarded=true` is set THEN the loader is skipped on subsequent route visits within the same session. |

---

### US-P  Prologue — Home Base billboard

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| P-1 | As a visitor I want to see a billboard-style hero rather than a card so the Indian-railway identity is clear. | WHEN the prologue section is in view THEN a layered 2.5D parallax billboard occupies the full viewport with a platform-wall texture background, a hoarding frame, and large name type. |
| P-2 | As a visitor on desktop I want mouse movement to shift the layers so the scene feels alive. | WHEN the pointer moves over the prologue on a non-touch device THEN each parallax layer translates at its assigned depth coefficient; the coefficient range is defined in the motion spec in design.md. |
| P-3 | As a visitor on mobile I want device tilt or drag to trigger the same parallax. | WHEN a touch device reports DeviceOrientation or a touch-drag THEN the parallax layers respond within one animation frame. |
| P-4 | As a visitor I want to read the owner's bio without it feeling like a résumé. | WHEN the prologue is rendered THEN the bio text is loaded from `content/story.md` prologue section verbatim, set at multiple Z-depths, with a light-sweep animation. |
| P-5 | As a visitor I want to see the owner's photo integrated into the billboard. | WHEN the prologue renders THEN `assets/source/people/sunglasses.png` appears as a transparent cutout within the hoarding frame; lenses have a reflection animation keyed to scroll position. |

---

### US-A1  Act I — The Narrated Ride

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| A1-1 | As a visitor I want to feel like I am on a moving train as I scroll. | WHEN the user scrolls through Act I THEN the 2.5D scene layers move at different speeds (parallax) and the sky arc transitions from dusk to night. |
| A1-2 | As a visitor I want to read narration that sets up the story. | WHEN each narration waypoint enters the viewport THEN the corresponding line from the narration section of `content/story.md` fades in, stays readable for a minimum scroll distance, then fades out. |
| A1-3 | As a visitor I want to see a live-ish train HUD. | WHEN Act I is active THEN an LED-style HUD displays labels NOW, NEXT, KM, KM/H; values update as scroll progresses; all values are clearly labelled "illustrative data". |
| A1-4 | As a visitor I want radar-pulse moments to feel like intuition flashes. | WHEN a pulse trigger scroll position is reached THEN an expanding circular pulse animates from a fixed origin; thin line-art outlines are progressively revealed within the pulse radius. |
| A1-5 | As a visitor I want colour to arrive when a station is reached. | WHEN a station scroll position is reached THEN painted colour floods over the line-art within the pulse area using a masked composite animation; WHEN the flood is complete THEN the HUD NEXT label updates to the next station. |
| A1-6 | As a visitor I want time-of-day to feel authentic. | WHEN Act I begins THEN the sky is dusk; WHEN mid-Act I THEN sky is night; sky-arc direction and colour stops are defined in design.md. |

---

### US-A2  Act II — The Workshop

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| A2-1 | As a visitor I want to explore a single interactive room rather than a project grid. | WHEN Act II is entered THEN a single painted workshop room fills the viewport with six hotspot objects visible. |
| A2-2 | As a visitor I want clicking a hotspot to feel cinematic. | WHEN a hotspot is clicked THEN the camera (viewport transform) pushes in toward the object; WHEN the panel is open THEN the rest of the room is dimmed. |
| A2-3 | As a keyboard user I want full access to all hotspots. | WHEN Tab focus reaches a hotspot THEN it has a visible focus ring and Enter/Space opens the panel; Escape closes it. |
| A2-4 | As a visitor I want two non-interactive plaques for minor projects. | WHEN the workshop renders THEN two shelf plaques are visible: "Mentaify — AI student wellness app, SIH 2025" and "Prashikshan — Smart India Hackathon, ~1,000 active users"; clicking them has no interaction beyond a hover state. |

---

### US-A2-P  Architecture Panels (shared)

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| AP-1 | As a visitor I want clickable nodes in every architecture diagram. | WHEN a node is clicked THEN a detail panel slides in with a description sourced from the architecture data file. |
| AP-2 | As a visitor I want to see signal flow animated. | WHEN a panel is open THEN data flow between nodes animates along connector lines. |
| AP-3 | As a visitor I want to toggle noise/clean view where it makes sense. | WHEN a toggle exists on a panel THEN activating it switches between the noisy-input and clean-output visual states; the toggle is not present on panels where this is not meaningful. |

---

### US-NS  NeuroSpeak Architecture

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| NS-1 | As a visitor I want to simulate a blink event. | WHEN I click "Trigger Blink" THEN the diagram animates a signal from the EOG node through conditioning → ESP32 → voice/alert → dashboard. |
| NS-2 | As a visitor I want to explore the noise slider. | WHEN I drag the noise slider THEN the signal-conditioning node updates its visual filter shape. |
| NS-3 | As a visitor I want to toggle between blink and touch input modes. | WHEN I click the input toggle THEN the active input path highlights and the inactive path dims. |
| NS-4 | As a visitor I want to see confirmed facts displayed. | WHEN the NeuroSpeak panel is open THEN it shows: cost target < ₹5,500 vs ₹1 lakh+ market; 2 working prototypes; 3rd place at hackathon. No other numeric claims. |

---

### US-EEG  EEG-RL Architecture

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| EEG-1 | As a visitor I want to switch between the three paradigms. | WHEN I click a paradigm chip (Classical ML / Deep EEG Nets / RL Agents) THEN the diagram redraws to show the selected pipeline. |
| EEG-2 | As a visitor I want the leakage-guard explained visually. | WHEN I click the leakage-guard toggle THEN a diagram shows subject-disjoint split; no accuracy scores are shown anywhere. |
| EEG-3 | As a visitor I want band-power hover details. | WHEN I hover a frequency-band node THEN a tooltip shows the band name and typical range; no claim about model performance is made. |
| EEG-4 | As a visitor I want the mandatory disclaimer always visible. | WHEN the EEG panel is open THEN the text "Benchmarked on synthetic data only — not clinically validated. Built for a freelance client whose identity is not disclosed." is displayed in a visually prominent notice. |
| EEG-5 | As a visitor I want to see confirmed facts. | WHEN the EEG panel is open THEN it shows: 96 tests, 88% test coverage. No other numeric claims. |

---

### US-ST  Stock Return Predictor Architecture

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| ST-1 | As a visitor I want to see the from-scratch NumPy model highlighted. | WHEN the panel is open THEN a note states "Model written from scratch in NumPy — no scikit-learn in the core pipeline." |
| ST-2 | As a visitor I want all demo values clearly labelled. | WHEN any chart or metric is shown THEN it carries the label "concept / illustrative data". |
| ST-3 | As a visitor I want model type and feature list to be confirmed before launch. | IF model details are not confirmed THEN placeholder nodes are shown with a "concept" label; the item is listed in LAUNCH-CHECKLIST. |

---

### US-LQ  LendIQ Architecture

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| LQ-1 | As a visitor I want the rule engine simulation to be the centrepiece. | WHEN I interact with the LendIQ panel THEN sliders/fields for income, debt, and credit-score trigger pass/fail rule evaluations in real time. |
| LQ-2 | As a visitor I want to understand the CIBIL-protection purpose. | WHEN the panel loads THEN explanatory text reads "Check eligibility before applying — a soft check that never touches your CIBIL score." |
| LQ-3 | As a visitor I want no ML probability score shown. | WHEN the demo runs THEN output is PASS or FAIL per rule, never a probability score. |
| LQ-4 | As a visitor I want the hackathon achievement shown correctly. | WHEN the panel is open THEN it states "Global top 25, MUJ HackX 3.0 — first international hackathon; led the team." No other numeric claim. |
| LQ-5 | As a visitor I want unconfirmed NLP details clearly marked. | IF NLP extraction fields are not confirmed THEN they show placeholder labels with "concept" and are listed in LAUNCH-CHECKLIST. |

---

### US-UQ  UrbanIQ Architecture

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| UQ-1 | As a visitor I want to see the 3 km coverage filter in action. | WHEN I interact with the diagram THEN zones within 3 km of an existing hospital are excluded and visually dimmed. |
| UQ-2 | As a visitor I want adjustable weights for scoring. | WHEN I drag a weight slider THEN the ranked list reorders; all scores are labelled "concept". |
| UQ-3 | As a visitor I want unconfirmed scoring factors clearly marked. | IF scoring factors are not confirmed THEN placeholder factor names are used with "concept" labels; listed in LAUNCH-CHECKLIST. |

---

### US-GA  Geo AI Architecture

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| GA-1 | As a visitor I want to see the three anomaly types. | WHEN the panel is open THEN three anomaly categories are selectable: boundary mismatch, size/shape mismatch, new construction/land-use change. |
| GA-2 | As a visitor I want all input data details to be confirmed. | IF input data is not confirmed THEN placeholder labels are used with "concept"; listed in LAUNCH-CHECKLIST. |

---

### US-A3  Act III — Control Room

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| A3-1 | As a visitor I want to pull a lever and see something happen. | WHEN I click a lever THEN it animates to the pulled position; a track segment lights up and a project list panel slides in. |
| A3-2 | As a visitor I want all skills represented. | WHEN the Control Room renders THEN levers exist for: Machine Learning, Reinforcement Learning, Signal Processing, NLP, Embedded Systems (ESP32), Geospatial AI, Python & NumPy, Full-Stack Web, Research Writing, Public Speaking. |
| A3-3 | As a keyboard user I want to operate levers. | WHEN focus is on a lever THEN Enter/Space toggles it; focus moves to the panel on open. |
| A3-4 | As a visitor I want levers confirmed against repos before launch. | WHEN the Control Room ships THEN LAUNCH-CHECKLIST notes that the lever list must be confirmed by the owner. |

---

### US-A4  Act IV — The Concourse

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| A4-1 | As a visitor I want four stalls, no invented content. | WHEN Act IV renders THEN: Loudspeaker stall (public speaking); Reading Room stall (research papers); Notice Board stall (GDG AI/ML Lead, Google Student Ambassador Gemini 2026, Infyntrek ML internship); "And a good deal more" stall (content TBC, listed in LAUNCH-CHECKLIST). |
| A4-2 | As a visitor I want stall interactivity. | WHEN I click a stall THEN it expands to show its content without full-page navigation. |

---

### US-A5  Act V — Moments

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| A5-1 | As a visitor I want to browse event photos in a station-hoarding wall. | WHEN Act V is in view THEN photos from `public/events.json` are displayed in a grid styled as station hoardings. |
| A5-2 | As a visitor I want captions that come from folder metadata. | WHEN a photo is shown THEN its caption is "{Event Name}, {Year}" derived from the source folder name; no manually typed captions. |
| A5-3 | As a visitor I want EXIF/GPS data stripped. | WHEN optimized images are built THEN `scripts/build-photos.mjs` strips all EXIF/GPS metadata before writing output files. |

---

### US-EP  Epilogue

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| EP-1 | As a visitor I want a dawn platform reveal to close the journey. | WHEN the Epilogue section enters view THEN the sky transitions to dawn colours and `assets/source/people/open-face.png` fades in as a reveal. |
| EP-2 | As a visitor I want the autograph to draw again. | WHEN the cutout is fully visible THEN the autograph SVG replays its draw animation. |
| EP-3 | As a visitor I want the closing line displayed. | WHEN the Epilogue is fully visible THEN the text "Just be kind. That's all." is the last piece of content before the contact links. |
| EP-4 | As a visitor I want contact links. | WHEN the Epilogue renders THEN links to LinkedIn, GitHub, and email are present; URLs match section 6 of the brief. |

---

### US-N  Navigator

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| N-1 | As a visitor I want to ask questions about Rakshit. | WHEN I open the Navigator THEN a chat panel appears with suggestion chips and a text input. |
| N-2 | As a visitor I want answers that come from the portfolio KB only. | WHEN I submit a question THEN the Worker sends only content from `navigator-kb.json` and the system prompt; it refuses off-topic requests. |
| N-3 | As a visitor I want to navigate by voice command. | WHEN I type "take me to LendIQ" THEN the Navigator returns a structured action that scrolls/navigates to the LendIQ panel. |
| N-4 | As a visitor I want to see a clear disclaimer. | WHEN the Navigator panel opens THEN the text "AI answers about Rakshit, based on his portfolio notes. It can be wrong." is permanently visible. |
| N-5 | As a visitor I want the Navigator to never go dark. | WHEN Workers AI quota is exhausted (error 3036) OR the API fails THEN the fallback tier (retrieval-only intent + fuzzy KB search) responds with no visible error; the tier in use is logged server-side. |
| N-6 | As a visitor I want streaming responses. | WHEN a response is generated THEN tokens stream into the UI rather than arriving all at once. |
| N-7 | As a visitor I want spam protection. | WHEN I submit a message THEN a Cloudflare Turnstile token is validated server-side before the Worker calls the AI model. |

---

### US-ACC  Accessibility & Modes

| ID | Story | EARS Acceptance Criteria |
|----|-------|--------------------------|
| ACC-1 | As a visitor with motion sensitivity I want a plain list fallback. | WHEN `prefers-reduced-motion: reduce` is detected THEN the full scroll-journey is replaced by a plain accessible list of all content; no animations run. |
| ACC-2 | As a visitor I want to skip the journey manually. | WHEN I click "Skip the journey" THEN the same plain accessible list is shown immediately. |
| ACC-3 | As a keyboard user I want a skip link. | WHEN the page loads THEN the first focusable element is a skip link to the main content landmark. |
| ACC-4 | As a screen-reader user I want meaningful alt text. | WHEN any image or canvas renders THEN a non-empty alt attribute or aria-label describes its content. |
| ACC-5 | As a visitor I want sufficient colour contrast. | WHEN any text is rendered THEN it meets WCAG 2.1 AA contrast ratio against its background. |

---

## 3  Non-Functional Requirements

### Performance

| NFR-ID | Requirement |
|--------|-------------|
| NFR-P1 | LCP ≤ 2.5 s on a Moto G Power (Lighthouse mobile simulation, slow-4G throttle). |
| NFR-P2 | Total initial JS bundle ≤ 150 KB gzipped (excluding GSAP, which is deferred). |
| NFR-P3 | Canvas animations pause when the section is not intersecting the viewport (IntersectionObserver). |
| NFR-P4 | Images served as WebP with AVIF fallback; no unoptimized JPEG/PNG served to browsers. |
| NFR-P5 | 60 fps target on a mid-range Android device; measured with Chrome DevTools Performance panel. |

### Security

| NFR-ID | Requirement |
|--------|-------------|
| NFR-S1 | No secrets or API keys in client-side code; all secrets in Cloudflare Worker env vars. |
| NFR-S2 | CORS on the Worker restricted to `https://rakshittrivedi.cv`. |
| NFR-S3 | Per-IP rate limit on the Worker: 20 requests/minute, 200 requests/day. |
| NFR-S4 | Input to the Navigator capped at 500 characters; excess is rejected with HTTP 400. |
| NFR-S5 | Turnstile token validated before any AI call. |
| NFR-S6 | Strict CSP headers served by Vercel; `script-src` limited to self + GSAP CDN hash. |
| NFR-S7 | HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy headers set. |
| NFR-S8 | Navigator system prompt separated from user text in the Worker; output filtered for prompt-injection attempts. |
| NFR-S9 | No personal data (IP, chat logs) stored; only anonymous request counts for rate limiting. |
| NFR-S10 | `npm audit --audit-level=moderate` runs in CI; failing audit blocks merge. |
| NFR-S11 | No third-party analytics trackers. |

### Content integrity

| NFR-ID | Requirement |
|--------|-------------|
| NFR-C1 | Roll numbers, student IDs, and the EEG-RL client identity never appear in any output. |
| NFR-C2 | All demo figures for LendIQ, UrbanIQ, Stock Predictor, Geo AI carry a visible "illustrative data" or "concept" label. |
| NFR-C3 | Spider-Man is mentioned in text only; no Marvel artwork, logo, or costume imagery. |
| NFR-C4 | Footer footnote: "Spider-Man is a Marvel character, mentioned here as a personal symbol. No affiliation or endorsement implied." |

### Browser & device compatibility

| NFR-ID | Requirement |
|--------|-------------|
| NFR-B1 | Passes visual QA in Chrome, Safari, Firefox at widths 390, 768, 1280, 1920 px. |
| NFR-B2 | No layout breakage or missing animations at 390 px (iPhone 14 dimensions). |
