# Astronomy and spaceflight for ages 6–10

The [astronomy atlas](../www/astro/index.html) introduces objects, their sizes and where to find them. [Astrophysics](../www/astrophysics/index.html) lets a child change one thing and see the result. The atlas’s 航天任务 link opens the flight activities. Add the fragment below to `/astrophysics/index.html` to open a particular experiment. The English version uses `?lang=en` before the fragment.

## Coverage audit

| Question | Starting coverage | Gap addressed in this expansion |
| --- | --- | --- |
| What changes in the sky tonight? | The atlas shows named stars and constellation depth. | `#nightsky` turns a Shanghai sky through the night. Four seasonal views, star names, trails and guide lines help a child find patterns. |
| Why do we see phases, eclipses and seasons? | The atlas shows the Moon from Earth. `#eclipses-seasons` lets a child move the Moon, vary orbital and axial tilt, and measure daylight. | The existing controls already cover this question. |
| What orbits our Sun? | Planets, moons, dwarfs, belts, Halley, the Oort cloud, surface features, interiors and size comparisons. | `#comet` compares 67P and Eros at the same solar distance. Follow two tails and change sunlight along the orbit. |
| How do stars change? What happens near a black hole? | Stellar interiors and remnants in `#stars`, light deflection and clock rates in `#black-hole`. The atlas adds nearby stars and nebulae. | Both experiments already support varying the mass. |
| How far can we see? Are there other worlds? | Galaxies, cosmic history and structure in the atlas, light travel in `#cosmic-scale`, transit detection in `#exoplanet`. | `#webb` unfolds both mirror wings and stacks the separate images of one star. |
| What gets a rocket off the pad and keeps a satellite up? | `#rocket` models fuel, stages and pitch. `#orbits` has Newton’s cannon and a Mars transfer. | `#thrust` compares force with weight, then changes flight direction at a fixed orbital speed. |
| How do we get a booster back? | The atlas compares rocket sizes. | `#falcon` follows separation and landing on a drone ship. `#starship` lets a child stack the ship, watch hot staging and catch Super Heavy with the tower arms. |
| How can two fast spacecraft meet? | ISS and Tiangong models in the atlas. | `#docking` matches Dragon with the ISS and Shenzhou with Tiangong. Adjust sideways error and closing speed. |
| How do we land and communicate on the Moon? | Apollo, Chang’e landers, sample returns and mission locations in the atlas. | `#apollo` follows Saturn V staging, finds Eagle inside the adapter and turns Columbia to dock. `#relay` routes Chang’e 4’s signal around the Moon with Queqiao. |
| How do robots explore farther away? | Mars landers and deep-space probes in the atlas, gravity assists in `#slingshot`. | `#rovers` compares Perseverance with Tianwen-1’s Zhurong on slopes and level ground. `#voyager` aims the dish and times signals at real mission milestones for both probes. |

Future hands-on topics include tides, meteors and impacts, auroras and solar weather, astronaut free fall, atmospheric entry, stellar parallax and spectra.

## Model boundaries and sources

Station files in [labs](../www/astrophysics/labs/) give the source URLs, units and assumptions for their data. The parent panels distinguish dated mission events from simplified motions, scale changes and practice limits. The Falcon 9 clock follows a January 2020 flight plan. The Starship replay is specific to Flight 5. The sky chart uses 2026 positions near Shanghai and four selected nights.

The moving hardware is built locally from geometry. Selected scenes reuse the atlas’s [Solar System Scope](https://www.solarsystemscope.com/textures/) maps under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and the NASA LRO/SVS Moon map. The sky chart contains selected numerical measurements from the [Yale Bright Star Catalogue](https://heasarc.gsfc.nasa.gov/W3Browse/all/bsc5p.html). The six WebGL activities have Canvas alternatives. The charts and force diagrams use Canvas throughout.

Run `node --test tests/astro*.test.js` for the mathematical and registry checks. Run `node tests/e2e/astro-missions.cjs` for mobile and desktop Chrome checks. Set `ASTRO_SHOTS` to a directory to save the scenes and their responses.
