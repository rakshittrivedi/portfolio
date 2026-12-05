<!--
ASSUMPTIONS
-----------
LC1  "Confirmed" means the owner has explicitly provided the information in writing before the item is removed from this list.
LC2  DNS steps assume ola.cv uses a standard registrar panel; exact UI may differ.
LC3  Vercel project must be linked to the GitHub repo before DNS steps.
-->

# Launch Checklist — Signal Express

This document gates public launch. Every item must be ticked or explicitly waived by the owner before `rakshittrivedi.cv` goes live.

---

## Section 1 — TO CONFIRM: Content

- [ ] **C-01** Stock Return Predictor — confirm model type and feature list (currently labelled "concept")
- [ ] **C-02** Stock Return Predictor — confirm whether backtesting results may be shown and in what form
- [ ] **C-03** LendIQ — confirm what the NLP component extracts (field list)
- [ ] **C-04** LendIQ — confirm output format of the NLP stage
- [ ] **C-05** UrbanIQ — confirm scoring factors and their default weights
- [ ] **C-06** UrbanIQ — confirm whether any real city/zone data may be shown or only synthetic
- [ ] **C-07** Geo AI — confirm input data type (imagery source, record format)
- [ ] **C-08** Geo AI — confirm mapping method used
- [ ] **C-09** Act III (Control Room) — confirm lever list against actual repos; remove or add levers as needed
- [ ] **C-10** Act IV (Concourse) — "And a good deal more" stall — owner to list what goes here
- [ ] **C-11** Navigator — confirm suggested chips are accurate and appropriate
- [ ] **C-12** Narration lines — owner to read and approve all lines from `content/story.md`

---

## Section 2 — TO CONFIRM: Concept-Labelled Demos

The following interactive demos contain data labelled "illustrative data" or "concept". Each must either be:
(a) replaced with confirmed data, or
(b) explicitly approved by the owner to remain as illustrative, or
(c) removed.

- [ ] **D-01** Stock Return Predictor — chart values
- [ ] **D-02** Stock Return Predictor — model accuracy display (if any)
- [ ] **D-03** LendIQ — NLP field extraction preview
- [ ] **D-04** UrbanIQ — scoring factors and weights
- [ ] **D-05** UrbanIQ — zone/coverage sample data
- [ ] **D-06** Geo AI — parcel sample data and anomaly examples

---

## Section 3 — Owner-Supplied Assets

- [ ] **A-01** `assets/source/people/sunglasses.png` — transparent cutout, black suit and sunglasses
- [ ] **A-02** `assets/source/people/open-face.png` — transparent cutout, olive blazer, no sunglasses
- [ ] **A-03** `assets/sound/ambient.mp3` — optional; if not supplied the sound toggle is hidden
- [ ] **A-04** Event photos — owner places originals in `assets/events/<Event Name Year>/`
- [ ] **A-05** Illustrated/AI-generated layer art (M12) — owner approves each layer against the generation prompts in `design.md § 11.4`
- [ ] **A-06** Autograph: placeholder in use; generator task pending (`assets/autograph.svg`)

---

## Section 4 — Legal and Content Review

- [ ] **L-01** Footer footnote for Spider-Man present and readable: "Spider-Man is a Marvel character, mentioned here as a personal symbol. No affiliation or endorsement implied."
- [ ] **L-02** No Marvel artwork, logos, or costume imagery anywhere in the site
- [ ] **L-03** No roll numbers, student IDs, or other private identifiers in any output file, KB, or deployed asset
- [ ] **L-04** EEG-RL client identity not mentioned anywhere
- [ ] **L-05** EEG-RL mandatory disclaimer present on the panel: "Benchmarked on synthetic data only — not clinically validated. Built for a freelance client whose identity is not disclosed."
- [ ] **L-06** All demo values carry "illustrative data" or "concept" labels
- [ ] **L-07** Event photo consent — owner has confirmed people in photos are fine to publish (confirmed in brief; tick when photos are uploaded and reviewed)

---

## Section 5 — Technical QA

- [ ] **Q-01** Lighthouse mobile score: LCP ≤ 2.5 s (slow-4G, Moto G Power simulation)
- [ ] **Q-02** Lighthouse Accessibility score ≥ 90
- [ ] **Q-03** `npm audit --audit-level=moderate` passes with zero findings
- [ ] **Q-04** Cross-browser visual QA: Chrome, Safari, Firefox at 390, 768, 1280, 1920 px widths
- [ ] **Q-05** `prefers-reduced-motion` mode: plain list renders with zero animations
- [ ] **Q-06** "Skip the journey" button present and functional from page load
- [ ] **Q-07** Skip link (first focusable element) works in all tested browsers
- [ ] **Q-08** All hotspots and levers keyboard-operable (Tab, Enter/Space, Escape)
- [ ] **Q-09** Navigator Turnstile validation tested (block forged tokens)
- [ ] **Q-10** Navigator Tier 3 fallback tested by exhausting quota in staging environment
- [ ] **Q-11** Rate limiting tested: 21st request in 1 minute returns HTTP 429
- [ ] **Q-12** EXIF/GPS strip confirmed: `exiftool public/events/**/*.webp` returns no GPS tags
- [ ] **Q-13** CSP headers verified with Mozilla Observatory (target: A or higher)
- [ ] **Q-14** HSTS header present in production response

---

## Section 6 — DNS at ola.cv

- [ ] **DNS-01** Add Vercel DNS records at ola.cv registrar panel:
  - Type: `A`     Name: `@`    Value: `76.76.21.21`
  - Type: `CNAME` Name: `www`  Value: `cname.vercel-dns.com`
- [ ] **DNS-02** Add domain `rakshittrivedi.cv` in Vercel project settings → Domains
- [ ] **DNS-03** Verify Vercel shows "Valid Configuration" for both `rakshittrivedi.cv` and `www.rakshittrivedi.cv`
- [ ] **DNS-04** Confirm HTTPS certificate issued by Vercel (Let's Encrypt)
- [ ] **DNS-05** Test redirect: `http://www.rakshittrivedi.cv` → `https://rakshittrivedi.cv` (non-www canonical)

---

## Section 7 — Navigator Worker

- [ ] **W-01** Workers AI free-plan model confirmed and pinned (re-verify at build time against Cloudflare free-tier model list)
- [ ] **W-02** Worker deployed to `workers.dev` subdomain and tested end-to-end
- [ ] **W-03** CORS origin set to `https://rakshittrivedi.cv` only (not `*`)
- [ ] **W-04** Turnstile site key and secret key added to Worker env vars (not in code)
- [ ] **W-05** Worker secrets in Cloudflare dashboard (not in `wrangler.toml` or committed files)
- [ ] **W-06** Daily quota behaviour confirmed: Tier 3 fallback activates cleanly on error 3036

---

## Section 8 — Final Sign-Off

- [ ] **S-01** Owner has read and approved `content/story.md` in full
- [ ] **S-02** Owner has read and approved `content/navigator-kb.json` in full
- [ ] **S-03** All Section 1 (C-*) items resolved or waived
- [ ] **S-04** All Section 3 (A-*) assets supplied or waived
- [ ] **S-05** All Section 4 (L-*) legal items ticked
- [ ] **S-06** All Section 5 (Q-*) QA items ticked
- [ ] **S-07** All Section 6 (DNS-*) items ticked
- [ ] **S-08** All Section 7 (W-*) items ticked
- [ ] **S-09** Owner performs final walkthrough on a real mobile device
- [ ] **S-10** Owner gives written go-ahead for public launch
