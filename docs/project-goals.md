# lucca.top Project Goals

**Overall Mission:** Give Lucca (age 6–7) an inviting, fast, bilingual interactive 3D world of history, astronomy, and science that feels more fun than plasticine and works smoothly on iPad and phone.

Measurement script: `node scripts/perf_check.cjs <https://lucca.top | staged-dir>`
Test suites (all 4 must pass before every merge):
1. `python3 -m unittest discover -s tests`
2. `node --test tests/*.test.js`
3. `node --test server/test/*.test.js`
4. `python3 scripts/stage_site.py /tmp/lucca-stage && node tests/e2e/browser.cjs /tmp/lucca-stage`

---

## 1. Homepage (`/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen usable (Fast 4G, iPad landscape) | <= 3.0 s | `node scripts/perf_check.cjs https://lucca.top` | 3.13 s (2026-12-30 baseline) |
| P0 | First-screen usable (Fast 3G, phone) | <= 3.5 s | `node scripts/perf_check.cjs https://lucca.top` | 2.49 s (2026-12-30 baseline) |
| P0 | First-screen GLB count | 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 (2026-12-30) |
| P0 | Broken images & console/CSP errors | 0 / 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 / 0 (2026-12-30) |
| P1 | First-screen transfer size | <= 550 KB | `node scripts/perf_check.cjs https://lucca.top` | 496 KB (2026-12-30) |

## 2. 3D 天文馆 (`/astro/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen usable (Fast 4G, iPad landscape) | <= 6.0 s | `node scripts/perf_check.cjs https://lucca.top` | 5.32 s (2026-12-30) |
| P0 | Broken images & console/CSP errors | 0 / 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 / 0 (2026-12-30) |
| P1 | Texture & model cache header | `max-age=604800` | `python3 -m unittest tests.test_oss_headers` + live `curl -sI` | `no-cache` (2026-12-30 → fixing in Phase 0) |

## 3. 时间长河 (`/history/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen GLB count | 0 | `node scripts/perf_check.cjs https://lucca.top` | 0 (2026-12-30) |
| P0 | First-screen transfer size | <= 750 KB | `node scripts/perf_check.cjs https://lucca.top` | 698 KB (2026-12-30) |
| P0 | First-screen usable (Fast 4G iPad / Fast 3G phone) | <= 3.5 s / <= 4.0 s | `node scripts/perf_check.cjs https://lucca.top` | 3.30 s / 3.44 s (2026-12-30) |
| P0 | 3D assets & Three.js cache header | `max-age=604800` | `tests/test_oss_headers.py` + live `curl -sI` | `max-age=604800` (2026-12-30) |
| P0 | Touch pan/zoom & dynasty images | 0 stuck gestures, 0 broken images | `node tests/e2e/history-touch.cjs` + live crawl | Pass, 0 broken (PR #342, 2026-12-30) |
| P1 | Total GLB footprint (24 models) | <= 16 MB | `du -ch www/history/assets/models/*.glb` | 14.64 MB (PR #341, 2026-12-29) |

## 4. 学科馆 — Science Halls (`/subjects/index.html`)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | First-screen GLB count (landing & hall menu) | 0 | `node scripts/perf_check.cjs https://lucca.top` | Not yet shipped (2026-12-30) |
| P0 | First-screen usable (Fast 4G iPad / Fast 3G phone) | <= 3.0 s / <= 3.5 s | `node scripts/perf_check.cjs https://lucca.top` | Not yet shipped (2026-12-30) |
| P0 | Exhibit count & quality | >= 15 Physics + >= 15 Chemistry, all interactive 3D | `node --test tests/subjects*.test.js` + live audit | 0 / 0 (2026-12-30) |
| P0 | Per-GLB size budget | Typical < 600 KB; 0 unjustified > 1.5 MB | `ls -lh www/subjects/assets/models/*.glb` | Not yet shipped (2026-12-30) |
| P0 | Cache header on `subjects/assets/` | `max-age=604800` | `tests/test_oss_headers.py` | Adding in Phase 0 (2026-12-30) |
| P0 | Strict CSP compliance (no violations) | 0 CSP / console errors | Live headless Chrome check | Not yet shipped (2026-12-30) |
| P0 | Responsive & bilingual | Verified at `1180×820`, `820×1180`, `390×844`; zh+en | Live headless Chrome verification + screenshots | Not yet shipped (2026-12-30) |
| P0 | Interactive 3D & star persistence | Every exhibit renders non-blank canvas, responds to touch/slider, persists star | Live headless Chrome verification | Not yet shipped (2026-12-30) |

## 5. Repository Test Suites (All Subsystems)

| Priority | Metric / Check | Target | How to Measure | Current Value (Date) |
|---|---|---|---|---|
| P0 | Python unit tests | 100% pass | `python3 -m unittest discover -s tests` | Pass (2026-12-30) |
| P0 | JS unit tests | 100% pass | `node --test tests/*.test.js` | Pass (2026-12-30) |
| P0 | Server unit tests | 100% pass | `node --test server/test/*.test.js` | 19/19 pass (2026-12-30) |
| P0 | Staged browser E2E | 100% pass | `python3 scripts/stage_site.py /tmp/stage && node tests/e2e/browser.cjs /tmp/stage` | Pass (2026-12-30) |
