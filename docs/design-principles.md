# lucca.top Design Principles

These principles guide autonomous design and engineering decisions for `lucca.top` (Lucca, age 6–7, Grade 1, learning with his dad). Every principle is grounded in merged PRs, repository code, or explicit owner corrections.

## 1. Light rice-paper backgrounds and dark high-contrast ink
- **Rule:** Use warm light rice-paper surfaces (`#f7f2e7` / `#fbf8f1`) with dark high-contrast ink text and clear structural lines; never ship dark-toned reading UI.
- **Why:** Owner standing preference (memory 2026-11-22: dark-toned designs are hard to see) and visual language established across `www/history/` (PR #336, #337) and `www/astro/`.
- **How to check:** Page background luminance > 0.85, body text contrast >= 7:1 (WCAG AAA) or >= 4.5:1 for secondary badges; verify in live iPad + phone screenshots.
- **When it does not apply:** Inside a 3D WebGL canvas where a dark stage is physically required (e.g. space in `/astro/`, light rays / flames / fluorescence in science exhibits).

## 2. Graphic-first, never text-heavy
- **Rule:** Lead with interactive 3D models, visual diagrams, and tactile controls; keep child-facing text to short read-aloud sentences, tucking deeper explanations into a separate 「讲给孩子听」 parent note.
- **Why:** Owner standing preference (2026-11-22, 2026-12-29): Lucca is 6–7 with low interest in passive reading; knowledge must feel more fun than plasticine.
- **How to check:** Every exhibit opens directly to a visual question + interactive 3D stage; child copy is 1–3 short sentences; parent note is clearly separated/expandable.
- **When it does not apply:** Reference documentation in `docs/` or attribution footnotes.

## 3. Question first → hands-on 3D → reveal answer & light a star
- **Rule:** Every learning exhibit follows the discovery loop: pose a 「为什么？」 curiosity hook, let the child drag/tap/slide a 3D model to test it themselves (like `/astro/` moon phases), then reveal the answer and award a persisted star.
- **Why:** Owner praised `/astro/` moon phases (2026-12-29: 「让我惊艳到了，这就是我想要的」) and approved this loop for 学科馆 (2026-12-30).
- **How to check:** Each exhibit has a visible question before reveal, at least one real interactive control besides orbit camera, a reveal step, and a persisted star in `localStorage`.
- **When it does not apply:** Pure navigation/index views or static timeline overviews.

## 4. iPad landscape and portrait first, then phone
- **Rule:** Design touch targets, 3D stage proportions, and typography for iPad landscape (`1180×820`) and iPad portrait (`820×1180`) first, then verify iPhone (`390×844`) without overlap, clipping, or broken swipe gestures.
- **Why:** Owner explicit priority (2026-12-29 13:37) and touch regressions fixed in PR #338, #339, #340, #342.
- **How to check:** Automated e2e + screenshot review at all three viewports (`1180×820`, `820×1180`, `390×844`), including synthetic touch drag/tap/slider tests.
- **When it does not apply:** Server-side or CLI scripts.

## 5. Bilingual zh + en everywhere
- **Rule:** Every user-facing string, exhibit title, question, explanation, experiment, and button supports both Chinese (`zh`, default) and English (`en`), persisted via `lucca-lang` and `?lang=`.
- **Why:** Owner request (2026-12-29 11:19: astro and history in English) and bilingual architecture in PR #337, #340, #342.
- **How to check:** Toggle `zh` ↔ `en` in automated verification; 0 untranslated placeholders or missing keys in unit tests.
- **When it does not apply:** Proper names of Chinese-only classics or internal code comments.

## 6. First screen loads zero GLB models
- **Rule:** Landing screens (`/`, `/history/index.html`, `/subjects/index.html`) must load 0 `.glb` files; 3D models lazy-load only when an exhibit opens, with a byte progress bar and idle prefetch for the next exhibit.
- **Why:** Owner complained 3D loading felt slow (2026-12-29 21:00); solved in PR #341 (-58% GLB bytes, 0 GLB on first screen).
- **How to check:** `node scripts/perf_check.cjs` asserts `glbCount === 0` on landing pages.
- **When it does not apply:** `/astro/index.html` whose first screen IS the interactive 3D solar system.

## 7. Compressed 3D assets and long-lived caching
- **Rule:** Optimize every GLB with `EXT_meshopt_compression` + `KHR_mesh_quantization` + WebP textures (<= 1024 px). Typical budget < 600 KB per GLB; justify any > 1.5 MB. Serve immutable/versioned or asset directories (`history/assets/`, `astro/assets/`, `subjects/assets/`, `shared/three/`) with `public, max-age=604800, stale-while-revalidate=2592000`.
- **Why:** PR #341 cut 24 history GLBs from 34.89 MB to 14.64 MB (-58%) and halved Fast 4G/3G load times.
- **How to check:** `tests/test_oss_headers.py` verifies cache headers; asset audit checks GLB sizes before PR merge.
- **When it does not apply:** HTML entry points (`index.html`) which must stay `no-cache, must-revalidate`.

## 8. Strict Content Security Policy with minimal route scoping
- **Rule:** Never weaken `WWW_CSP` on the homepage or add third-party CDN script origins. Only routes that run Meshopt WASM + GLTFLoader (`history/index.html`, `subjects/index.html`) receive `'wasm-unsafe-eval'` and `blob:`.
- **Why:** Security architecture enforced by `scripts/oss_headers.py` and `tests/test_oss_headers.py`.
- **How to check:** `python3 -m unittest discover -s tests` + live browser console check for 0 CSP violations.
- **When it does not apply:** Local dev servers that do not inject OSS headers (always verify live after publish).

## 9. Clean licensing and honest empty slots
- **Rule:** Only ship self-created 3D models (Blender) or verified CC0/CC BY assets with attribution. Never use original Mojang/Minecraft assets (redraw pixel art instead). Leave an exhibit slot empty (like 郑和宝船 / 梁龙 in `/history/`) rather than shipping an unlicensed scan.
- **Why:** Owner rules (2026-11-24 Mojang rule; PR #336/#341 licensing discipline).
- **How to check:** Every model has a recorded provenance (own Blender script or CC0/CC BY license entry) in repo data/docs.
- **When it does not apply:** Never — licensing is a hard constraint.

## 10. Conservative, accurate facts and child-safe home experiments
- **Rule:** Never invent historical dates or scientific claims (保守口径 — mark disputed dates like 夏朝, distinguish physical nucleation like Coke+Mentos from chemical reactions). Every 「在家也能做」 home experiment must be safe for a 6–7 year old and explicitly flag `adultNeeded` (大人陪同) whenever heat, glass, scissors, or household chemicals are involved.
- **Why:** PR #337 historical accuracy discipline + child-safety requirement for 学科馆.
- **How to check:** Self-review every exhibit explanation and experiment; unit tests assert `adultNeeded` boolean is present on every home experiment.
- **When it does not apply:** Purely playful curiosity hooks clearly framed as questions.

## 11. Self-review generated assets visually before shipping
- **Rule:** Render and inspect a preview image of every generated 3D model / visual deliverable before committing; never ship placeholder, clipped, or unrecognizable geometry.
- **Why:** Owner rule (2026-11-20: self-review costly generated deliverables rigorously for likeness and accuracy).
- **How to check:** Render preview PNGs from Blender or headless Chrome and visually inspect each one before PR merge.
- **When it does not apply:** Trivial icon/CSS tweaks verified in full-page screenshots.

## 12. Orchestrator coding workflow: Codex CLI via US-only guard
- **Rule (for the orchestrator, not for Codex itself):** The orchestrator routes substantial code changes through local Codex CLI wrapped in `/home/box/.local/bin/codex-us` (model `gpt-6.3-astra`, `service_tier = "fast"`), never plain `codex` and never from a non-US exit IP. If you are the Codex worker already running inside `codex-us`, implement changes directly and never invoke `codex` or `codex-us` recursively.
- **Why:** Owner standing instruction (2026-12-28, 2026-12-29): Codex does the main coding; China/non-US exit risks ChatGPT account ban.
- **How to check:** Orchestrator verifies `codex-us` exit check passes (all three OpenAI endpoints `loc=US`) before invoking Codex, and reviews/tests all Codex diffs before PR merge.
- **When it does not apply:** Inside a Codex worker session (which is already guarded), non-coding tasks (Blender modeling, screenshot inspection, docs), or if `codex-us` refuses for > 60 minutes continuously.

## Science Halls · boutique exhibits

- Keep the collection small. Each exhibit should reward a second experiment with a different outcome. Review the actual tablet and phone renders, including the glass, reflections, shadows and label readability.
- Let the child grab the object first. Reserve empty space for orbiting, keep reset and zoom within reach, and offer tap controls for small touch targets. Keep the dark studio inside the light rice-paper page.
- Where contact and momentum decide the outcome, simulate rigid bodies and check their motion. For optics, trace the light through the actual faces and show when it misses the screen or reflects internally.
- Start chemistry with two named substances. Connect a visible change to an atom-conserving model, a word equation, an adult explanation and familiar examples. Label partial models, lab-only substances and pairs outside the simulation.
