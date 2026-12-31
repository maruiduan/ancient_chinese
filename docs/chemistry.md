# Molecules & Chemistry

The four stations in `www/chemistry/` share a front-facing orthographic camera. Dragging a molecule rotates the specimen while its tray stays put. The piston moves vertically, the dropper follows the pointer and the spectrum uses a flat wavelength scale. The station fragments are `#build`, `#thermal`, `#acid` and `#flame`.

Use `?lang=en` for English and `?renderer=2d` for the Canvas painter. Software WebGL uses direct lights to avoid the cost of filtering an HDR environment on the CPU. If WebGL is unavailable or loses its context, Canvas draws the same models and keeps the current experiment.

## What the models show

- The four recipes constrain the geometry. Free play lets children arrange up to five spheres and recognizes a recipe by its atom counts. It does not predict whether arbitrary arrangements form stable compounds.
- The chamber illustrates relative pressure and uses fixed phase boundaries. The two sheets of hexagons show the order of ice. The model is designed for qualitative comparisons.
- Each drop represents a fresh indicator test. The balloon uses a separate flask.
- The strip shows selected features. Wavelengths in `chemistry-core.js` use the NIST strong-line tables for [Na](https://physics.nist.gov/PhysRefData/Handbook/Tables/sodiumtable2.htm), [Cu](https://physics.nist.gov/PhysRefData/Handbook/Tables/coppertable2.htm), [Sr](https://physics.nist.gov/PhysRefData/Handbook/Tables/strontiumtable2.htm) and [K](https://physics.nist.gov/PhysRefData/Handbook/Tables/potassiumtable2.htm), converted from ångströms to nanometers. The wider orange mark for calcium represents a [CaOH emission band](https://pubs.acs.org/doi/10.1021/ed4008149). Nearby doublets can merge on small displays.

## Static background

The built-in image generation tool produced the stationary background in `www/chemistry/workbench.webp`. The moving instruments, models, reflections and controls are drawn locally in code.

> Wide 2.2:1 photoreal background plate for a miniature chemistry museum. Empty honey oak tabletop across the lower 42%, delicate horizontal grain in focus, sunlight from upper left, soft diagonal leaf shadows. Upper 58% is shallow focus warm cream linen wall with luminous window light. Keep the middle 70% entirely clear and bright for a 3D model. At the far left edge a blurred sunlit window and cropped green plant, at the far right edge two softly blurred small amber apothecary bottles with glass stoppers and a clear flask. Front view angled slightly down. Calm, airy, nostalgic. No text, labels, graphics, people, or foreground objects.
