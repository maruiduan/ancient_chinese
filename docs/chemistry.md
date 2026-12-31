# Molecules & Chemistry

The 14 stations in `www/chemistry/` share a workbench. The desktop row shows every experiment. On a phone, tap **全部 14** to switch groups. Each experiment has a URL fragment, a reset button and a collapsed parent guide. The ten additions load individually on first use. The experiment keeps its state when switching languages.

## Coverage for ages 6–10

The main chemistry page originally had four stations. The older `www/subjects/` reaction table also has 24 substance pairs and a candle demonstration. That collection introduces precipitation, gas formation, metal displacement and corrosion. Its pair picker and old links remain available. The audit below distinguishes those demonstrations from experiments where a child can change one variable and compare outcomes.

| Question a child can investigate | Starting coverage or gap | Where to try it |
| --- | --- | --- |
| What makes an atom oxygen? | Atom names on the tray, no map of the elements | **#elements** · slide through all 118 elements, compare shells and find atoms in familiar objects |
| How do particles fit together? | Water, carbon dioxide, methane, salt and free play | #build · turn the model and compare bonds and angles |
| What changes when ice melts or steam is compressed? | Particles, heat and relative pressure | #thermal · move the piston and heat or cool the sample |
| Can a solid disappear and still be there? | No quantitative solution model | **#solution** · add salt, move the water level, compare dissolved and excess salt and inspect hydrated ions |
| Can we separate a mixture? | No hands-on separation | **#ink** · drag washable pens onto paper and match the separated colors of a mystery sample |
| Does mixing make a new substance? | Reaction pairs in Subjects, no atom tracking in the main hall | **#reaction** · mark one atom, vary the starting amounts and replay bond changes |
| What can a color change or bubbles tell us? | Indicator colors, pH, vinegar and baking soda | #acid · test fresh samples, then inflate a balloon |
| How can light identify a substance? | Salts and emission spectra | #flame · compare selected wavelengths |
| Does a flame use up all the oxygen? | Single candle demonstration in Subjects | **#candle** · lower different bells over identical candles and compare oxygen meters |
| Why do some nails rust faster? | A metal and salt water in Subjects, no controls | **#rust** · compare three samples over the same time, changing moisture, oxygen, salt or paint |
| How can a solid grow a regular shape? | Fixed salt lattice, no crystal growth | **#crystal** · evaporate water, redissolve alum and turn an octahedron to find each face |
| How does structure affect the way materials behave? | No polymer model | **#rubber** · stretch two networks with the same force and release them |
| How can oil and water stay mixed in a sauce? | No kitchen emulsion comparison | **#kitchen** · shake both jars and follow droplets with and without lecithin |
| How can I stay safe? | Warnings, no chance to practise decisions | **#safety** · choose protection, put away food and report a spill |

Further investigations could compare filtration with evaporation, measure heat released or absorbed during reactions, explore battery chemistry and compare how materials are recycled.

## Rendering and checks

Use `?lang=en` for English and `?renderer=2d` for the Canvas painter. Molecules, glassware and the turning crystal share a front-facing orthographic camera. Software WebGL uses direct lights to avoid the cost of filtering an HDR environment on the CPU. If WebGL is unavailable or loses its context, Canvas draws the same models and keeps the current experiment. The new flat diagrams use a separate Canvas surface so the WebGL context can be reused. The studio caps pixel density and pauses its frame loop while the document is hidden.

All new instruments, solids and illustrations are generated locally in code. The supplemental 57-character font is a renamed subset of Noto Sans CJK SC 2.004 (Adobe, SIL OFL 1.1, see `www/chemistry/fonts/OFL.txt`). It covers chemistry terms missing from the shared face, including the Chinese name of element 116. Only the chemistry page links this supplement. The font audit checks the file hash, character ranges, glyph outlines and directory scope.

Run `node --test tests/chem*.test.js` for the chemistry models. Run `node tests/e2e/chemistry.cjs` for desktop and phone CDP checks, or `node tests/e2e/chemistry-experiments.cjs` for the ten additions. Set `CHEMISTRY_SHOTS` to an output directory for a PNG of each new experiment at both sizes.

## What the models show

- The four recipes constrain the geometry. Free play lets children arrange up to five spheres and recognizes a recipe by its atom counts. It does not predict whether arbitrary arrangements form stable compounds.
- The chamber illustrates relative pressure and uses fixed phase boundaries. The two sheets of hexagons show the order of ice. The model is designed for qualitative comparisons.
- Each drop represents a fresh indicator test. The balloon uses a separate flask.
- The new stations cite sources in their station or model files. The atomic diagrams count electrons by shell, including labeled predictions for heavy elements. The hydrogen and oxygen animation follows the same atoms through the net equation. It omits intermediate reaction steps. The salt model rounds solubility at 20 °C to 36 g per 100 g water. Its percentage excludes solid salt.
- Candle extinction, corrosion, dye separation, crystal growth, elastic force and emulsion stability illustrate comparisons. Rates, times, colors and sizes depend on conditions in real experiments. The parent guides explain what is being held fixed. Fire, gas reactions, sharp objects and the spill drill stay on screen.
- The strip shows selected features. Wavelengths in `chemistry-core.js` use the NIST strong-line tables for [Na](https://physics.nist.gov/PhysRefData/Handbook/Tables/sodiumtable2.htm), [Cu](https://physics.nist.gov/PhysRefData/Handbook/Tables/coppertable2.htm), [Sr](https://physics.nist.gov/PhysRefData/Handbook/Tables/strontiumtable2.htm) and [K](https://physics.nist.gov/PhysRefData/Handbook/Tables/potassiumtable2.htm), converted from ångströms to nanometers. The wider orange mark for calcium represents a [CaOH emission band](https://pubs.acs.org/doi/10.1021/ed4008149). Nearby doublets can merge on small displays.

## Static background

The built-in image generation tool produced the stationary background in `www/chemistry/workbench.webp`. The moving instruments, models, reflections and controls are drawn locally in code.

> Wide 2.2:1 photoreal background plate for a miniature chemistry museum. Empty honey oak tabletop across the lower 42%, delicate horizontal grain in focus, sunlight from upper left, soft diagonal leaf shadows. Upper 58% is shallow focus warm cream linen wall with luminous window light. Keep the middle 70% entirely clear and bright for a 3D model. At the far left edge a blurred sunlit window and cropped green plant, at the far right edge two softly blurred small amber apothecary bottles with glass stoppers and a clear flask. Front view angled slightly down. Calm, airy, nostalgic. No text, labels, graphics, people, or foreground objects.
