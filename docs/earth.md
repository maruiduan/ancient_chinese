# Earth & Weather

## Coverage for ages 6–10

This audit uses the [K–2 and 3–5 Earth and Space Science progression](https://www.nextgenscience.org/sites/default/files/resource/files/AppendixE-ProgressionswithinNGSS-061617.pdf#page=2) as a breadth check. The questions also explore how machines work and how we measure the world. Each fragment opens an experiment under `www/earth/index.html`. The original four were `#volcano`, `#quake`, `#rain` and `#fossils`.

| Question | Starting coverage | Experiment added | A next question |
| --- | --- | --- | --- |
| What is below our feet? | `#volcano` shows a subducting plate, uplift and separation. The deeper layers were missing. | `#layers` lets a probe travel through rock and metal. Compare the enlarged crust with its true thickness. | How can waves tell us about a liquid layer? |
| How can we tell rocks apart? | `#fossils` includes a rock press and the rock cycle. Mineral properties were missing. | `#minerals` compares three crystals. Swap the scratching tool and sample to test the opposite prediction. | Can two specimens of the same mineral have different colors? |
| How do we reconstruct the past? | `#fossils` uses the order of undisturbed layers and fossil finds. | No new dating activity. | How much time is missing at a gap between layers? |
| Why do landforms change? | Uplift, volcanism and weathering were present. Transport and deposition were missing. | `#river` compares opposite banks as a bend grows and measures how the channel length changes. | How do ice, wind and plant roots reshape land? |
| Where does rain go? | `#rain` follows evaporation, mountain rainfall, runoff and water storage. Underground paths were missing. | `#water` connects rainfall, infiltration, groundwater, pumping and recovery. | How much fresh water is in ice, rivers and aquifers? |
| Where do clouds form? | Mountain rain demonstrated cooling without a way to explore individual droplets. | `#clouds` lets a parcel rise and sink. Change moisture and compare the height at which droplets appear. | What distinguishes fog, snow and hail? |
| What is above the weather? | No vertical profile. | `#air` pairs an altitude ruler with a temperature trace through five layers. | How does pressure change on the way up? |
| Why does the same date feel different around the world? | Solar belts and climate were missing. | `#climate` compares noon shadows and polar daylight at different latitudes and seasons. The illustrated habitats are examples. | What do decades of local rainfall and temperature tell us beyond latitude? |
| What moves the ocean? | No tidal model. | `#tides` connects lunar position and Earth’s rotation to the water level and range in a harbor. | How do winds and density differences drive currents? |
| How does life change with depth? | No underwater profile. | `#depths` connects pressure, sunlight and animal adaptations. Try turning off the submersible’s lamps. | Where does food come from far below the sunlit zone? |
| How can we describe a place? | No hands-on map, direction or scale. | `#maps` couples a compass, scale bar and topographic contours. Rotate the map and compare readings. | How do latitude, longitude and projections work? |
| How do we live with hazards and use resources? | `#quake` compares shaking and isolation. `#rain` shows water power. | The well demonstrates how withdrawing water affects nearby levels. | How can communities protect water, prepare for floods and limit damage? |
| Where does Earth fit in space? | The site's astronomy and astrophysics sections cover orbits, eclipses and seasons. | Tides and solar belts connect orbital geometry to local observations. | How can we use a month of Moon observations to predict changes? |

The largest remaining topics are long-term weather records and climate change, the frozen water cycle, ocean circulation, soil and ecosystems, and human impacts. Geologic time and sliding plate boundaries also warrant dedicated experiments.

## Models and verification

The cutaway, minerals and well use the existing Three.js bench. The seven plan views, sections and diagrams use a shared canvas and remain usable without WebGL. The Earth surface reuses the local [Solar System Scope Earth Day Map](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The layer guide credits the artist and processing. The remaining new art is procedural. Each station cites its data or scientific reference in the source, with the groundwater solver documented in `stations/aquifer.js`.

Run `node --test tests/earth-*.test.js` for the models, `node tests/e2e/earth.cjs` for the four original experiments and `node tests/e2e/earth-explore.cjs` for the additions. Set `EARTH_SHOTS` to an output directory to capture both screen sizes in the last run.
