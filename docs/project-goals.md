# lucca.top Project Goals

**Overall Mission:** Give Lucca (age 6–7) an inviting, fast, bilingual interactive 3D world of history, astronomy, and science that feels more fun than plasticine and works smoothly on iPad and phone.

Measurement script: `node scripts/perf_check.cjs <https://lucca.top | staged-dir>`

### Merge and release checks

lucca.top is a personal site. Keep the merge and release gate lightweight. Build and validate the site, check the core reader, and confirm that pages open without errors on mobile and desktop. The only browser commands in `.github/workflows/audit-content.yml` are

- `node tests/e2e/browser.cjs site`
- `node tests/e2e/directory.cjs`

Per-hall browser suites, including `node tests/e2e/subjects.cjs www`, are optional local checks. Keep them out of CI and never require them in unit tests.

---

## 1. Homepage (`/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen usable (Fast 4G, iPad landscape) | <= 3.0 s | `node scripts/perf_check.cjs https://lucca.top` | 2.16 s (2026-12-30 live) |
| P0 | First-screen usable (Fast 3G, phone) | <= 3.5 s | `node scripts/perf_check.cjs https://lucca.top` | 2.88 s (2026-12-30 live) |
| P0 | First-screen GLB count | 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 (2026-12-30 live) |
| P0 | Broken images & console/CSP errors | 0 / 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 / 0 (2026-12-30 live) |
| P1 | First-screen transfer size | <= 550 KB | `node scripts/perf_check.cjs https://lucca.top` | 496 KB (2026-12-30 live) |

## 2. 3D 天文馆 (`/astro/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen usable (Fast 4G, iPad landscape) | <= 6.0 s | `node scripts/perf_check.cjs https://lucca.top` | 5.10 s (2026-12-30 live) |
| P0 | Broken images & console/CSP errors | 0 / 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 / 0 (2026-12-30 live) |
| P1 | Texture & model cache header | `max-age=604800` | `python3 -m unittest tests.test_oss_headers` + live `curl -sI` | `max-age=604800` (2026-12-30 live) |

## 3. 时间长河 (`/history/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen GLB count | 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 (2026-12-30 live) |
| P0 | First-screen transfer size | <= 750 KB | `node scripts/perf_check.cjs https://lucca.top` | 698 KB (2026-12-30 live) |
| P0 | First-screen usable (Fast 4G iPad / Fast 3G phone) | <= 3.5 s / <= 4.0 s | `node scripts/perf_check.cjs https://lucca.top` | 3.33 s / 3.74 s (2026-12-30 live) |
| P0 | 3D assets & Three.js cache header | `max-age=604800` | `tests/test_oss_headers.py` + live `curl -sI` | `max-age=604800` (2026-12-30 live) |
| P0 | Touch pan/zoom & dynasty images | 0 stuck gestures, 0 broken images | `node tests/e2e/history-touch.cjs` + live crawl | Pass, 0 broken (PR #342, 2026-12-30) |
| P1 | Total GLB footprint (24 models) | <= 16 MB | `du -ch www/history/assets/models/*.glb` | 14.64 MB (PR #341, 2026-12-29) |

## 4. 学科馆 — Science Halls (`/subjects/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen GLB count (landing & hall menu) | 0 | Live headless Chrome resource check | 0 (2026-12-30 live, PR #350) |
| P0 | First-screen usable (Fast 4G iPad / Fast 3G phone) | <= 3.0 s / <= 3.5 s | Live throttled Chrome check | 1.89 s / 1.22 s (55 KB, 2026-12-30 live) |
| P0 | Curated exhibits | Eight curated exhibits (six physics and two chemistry) | Check catalog order and room filters | Milestone B |
| P0 | Exhibit assets | ≤ 1.5 MB per exhibit | Check GLB bytes and transferred exhibit-specific files | Largest GLB is 641,144 bytes |
| P0 | iPad rendering | Target 60 fps while dragging | Profile sustained frame times on a physical iPad in both orientations | Device check pending |
| P0 | Direct manipulation | Prism angle follows a drag, the marble moves after release, bottles reach the beaker | Chrome pointer tests and manual touch checks | Milestone A |
| P0 | Physical outcomes | Seven dispersive paths, internal reflection, hill clearance and rollback | Run the Snell and rigid-body tests with changed inputs | Self-hosted cannon-es loads only on the coaster |
| P0 | Chemistry outcomes | 18 substances and 24 reactions, matching visual changes, conserved atoms and lab warnings | Check reaction data, then inspect macro and molecular views in both languages | Milestone B |
| P0 | Cache header on `subjects/assets/` | `max-age=604800` | `tests/test_oss_headers.py` + live `curl -sI` | `public, max-age=604800, stale-while-revalidate=2592000` (2026-12-30 live) |
| P0 | Strict CSP compliance (no violations) | 0 CSP / console errors | Live headless Chrome check | 0 / 0 (2026-12-30 live, PR #350) |
| P0 | Responsive & bilingual | No text overlap or clipping at `390×844`, `430×932`, `820×1180` and `1180×820` in Chinese and English | `node tests/e2e/subjects.cjs www` | All eight exhibits passed locally in both languages |
| P0 | Interactive 3D, OrbitControls drag & star persistence | Every exhibit renders non-blank canvas, rotates on drag, responds to controls, persists star | `node tests/e2e/subjects.cjs www` + live sweep | Eight exhibits in the local suite |

We chose cannon-es after testing a rolling sphere against segmented tracks. At a 1.85 m start, the test checks that the sphere clears a 1.70 m crest and reverses at 1.81 m. Refining contacts in tight curves reduces artificial energy loss. The engine runs locally as an ES module and adds no download to the hall menu.

## 5. Repository Test Suites (All Subsystems)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | Python unit tests | 100% pass | `python3 -m unittest discover -s tests` | 72/72 pass (2026-12-30) |
| P0 | JS unit tests | 100% pass | `node --test tests/*.test.js` | Pass (2026-12-30) |
| P0 | Server unit tests | 100% pass | `node --test server/test/*.test.js` | 19/19 pass (2026-12-30) |
| P0 | Staged browser E2E | 100% pass | `python3 scripts/stage_site.py /tmp/stage && node tests/e2e/browser.cjs /tmp/stage` | Pass (2026-12-30) |
| P0 | Directory and learning pages | Open without errors on mobile and desktop | `node tests/e2e/directory.cjs` | See the audit workflow |
| Optional local | Science Halls E2E (incl. OrbitControls drag guard) | 100% pass | `node tests/e2e/subjects.cjs www` | Eight exhibits across tablet and phone |
