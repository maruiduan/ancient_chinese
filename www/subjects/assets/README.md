# Science Halls models

All 70 GLBs in `models/` are original Blender models made for this project. Each exhibit ID below names both its Meshopt-compressed binary glTF file and its matching local WebP thumbnail in `previews/`. Preserve node names, hierarchy and pivot coordinates when re-exporting. The Knowledge Tree is an original SVG illustration.

## Batch 1 · Physics

- forces — newtons_cradle, gyroscope, moon_drop, lever_elephant
- light — prism_rainbow, bent_chopstick, blue_sky_sunset, magnifying_lens
- sound — chladni_plate, doppler_ambulance, water_glasses
- em — magnet_field, compass_earth, simple_circuit
- heat_fluid — hot_air_balloon, airplane_wing
- wonders — rooly_poly, maglev_train

## Batch 2 · Chemistry

- matter — water_lego, periodic_explorer, states_molecules
- color — cabbage_ph, iodine_starch, flame_test
- bubbles — soda_volcano, elephant_toothpaste, coke_mentos
- fire — fire_triangle, candle_jar
- crystals — salt_crystal, snowflake_hex, diamond_graphite
- daily — iron_rust, soap_oil
- glow — glow_stick, radium_curie

## Batch 3 · Physics

These 12 models bring Physics Hall to 30 exhibits. All animation uses the original local coordinates.

- heat_fluid — ship_buoyancy, surface_tension_coin, vortex_tornado, heat_conduction
- wonders — egg_in_bottle
- forces — ice_skater_spin, pendulum_clock, gear_pulley
- light — pinhole_camera, color_mixing
- em — static_hair, lightning_cloud

Keep the cargo under SteelShip, the arms under SkaterPivot, each pendulum on its own pivot, and the teeth under their respective gears. Keep the lamp lenses, pinhole, screen and rod tip aligned with their parent models. The scenes add light paths, projected images, charge markers and particles at runtime.

## Batch 4 · Chemistry

These 12 models bring Chemistry Hall to 30 exhibits and Science Halls to 60.

- fire — fire_extinguisher
- daily — apple_browning, lemon_battery, photosynthesis_leaf, oil_water_emulsion
- bubbles — yeast_balloon
- glow — firefly_glow, black_powder, lavoisier_oxygen
- matter — mendeleev_table, sugar_dissolve
- color — density_rainbow

Keep the balloon aligned with its neck, the predicted tiles in front of their matching slots and the liquid layers centred in their containers. The scenes add particles, glow and series wiring at runtime.

## Batch 5 · Physics

These 10 models bring Physics Hall to 40 exhibits and Science Halls to 70.

- light — mirage_desert, sundial_shadow, eye_lens_focus
- forces — inertia_tablecloth, tightrope_balance
- em — hand_generator
- sound — vacuum_bell_jar, resonance_glass, echo_canyon
- heat_fluid — siphon_water

Keep the walker aligned with the rope at y = 0.98 and the crank centred on RotorAxle. Preserve the transparent surfaces and the positions of the lenses, retina, tube ends and water surfaces. The scenes add the moving pivots, light paths, wires, particles and sound waves at runtime.

## Refined optical bench, cradle, density tower and lemon battery

Run `blender -b -P scripts/science_models.py` from the repository root with Blender 4.2.9. For each of the four generated files, run `gltf-transform meshopt /tmp/science-refinement/ID.glb www/subjects/assets/models/ID.glb` with glTF Transform 4.5.1. Preserve the named parent nodes when compressing. The browser adds the studio reflections, wood grain, citrus pores, light rays, moving samples and wiring. Capture the default browser canvas for the matching 680 × 480 WebP and bump the corresponding revision in `www/subjects/assets.js` for both files.
