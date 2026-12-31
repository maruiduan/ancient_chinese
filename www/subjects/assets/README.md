# Science Halls models

The gallery uses seventeen Blender models, fourteen of them in Basic Physics. Preserve their names, pivots and Y-up transforms. Ten more physics experiments draw their own apparatus in code. Each active exhibit has a 560 × 396 WebP preview captured from its live canvas in Chrome. Capture the experiment in action so the ropes, water, light and reactions appear as they do on the bench. Both languages share one thumbnail. Hide translated labels during capture and exclude the HTML readout and camera controls. Update the exhibit revision in `../assets.js` when replacing a preview or model.

- [Studio Small 09](https://polyhaven.com/a/studio_small_09) by Poly Haven, CC0. The local `env/studio_small_09_256.hdr` is a reduced copy of `studio_small_09_1k.hdr`.
- [cannon-es](https://github.com/pmndrs/cannon-es), MIT. The coaster imports `/shared/physics/cannon-es.js`. The license is in `www/shared/physics/LICENSE`.
- The Knowledge Tree is an original SVG illustration.

## Procedural physics experiments

Run `node scripts/experiment_previews.cjs www` to capture the six illustrated experiments and four working mechanisms. Append an experiment ID to regenerate one preview. See the [physics coverage map](../../../docs/physics.md) for the IDs and comparisons. The mechanisms share `../scenes/hardware.js` and the existing studio light. The new geometry, wood grain and illustrations are generated locally.

## Wave 5 · Friction, buoyancy, light and circuits

Run from the repository root with Blender 4.2.3 and glTF Transform 4.5.1 on `PATH`. The second command uses the local Chrome test harness. Append one exhibit ID to capture just its preview.

```sh
blender -b -t 4 --python-exit-code 1 -P scripts/wave5_workshops.py
node scripts/wave5_previews.cjs www
```

* `inclined_plane` pivots at the centre of the brass hinge. The viewer moves the legs and swaps the deck finish. Keep the block, hook, coil, pin and red indicator separate. The preview shows the spring scale pulling a 1 kg load.
* `buoyancy_tank` replaces the previous tank in place. The clear interior measures 16 × 8 cm, with 5 cm per world unit. The graduations start at y = 0.20. The water mesh has an open top for the animated surface. The viewer weighs the two clay shapes equally and drops one sample per trial. The preview shows the duck.
* `optical_prism` uses an equilateral prism of circumradius 0.81. Keep the lamp rail aimed at its centre at y = 1.09. The white card and lens share a normal. The preview shows the spread at 34° incidence.
* `circuit_lab_v2` has independent pivots for the switch blade, sockets, threaded bulbs and filaments. The viewer builds the copper paths and animates beads according to the current in each branch. The preview shows both bulbs in parallel.

## Wave 4 · Pulleys, sound and plant growth

Run these commands from the repository root with Blender 4.2.9 and glTF Transform 4.5.1 on `PATH`.

```sh
blender -b -t 4 --python-exit-code 1 -P scripts/wave4_workshops.py
node scripts/wave4_previews.cjs www
```

The builder reuses the walnut and brass bench, exports each GLB and compresses it with Meshopt. To capture one preview, append its exhibit ID to the second command.

* `pulley_system` has two pairs of sheaves in the plane z = 0.12. The rope follows the 0.38 radius grooves. Keep the spring and indicator on separate pivots. The preview shows four supporting strands and the 12 N crate.
* `sound_waves` has a maple soundboard, slanted bridge, four tuning pegs and two fork tines. The viewer adds the vibrating strings and air particles. The preview catches the 440 Hz fork in motion with audio muted.
* `seed_sprout` opens Biology Hall. Preserve the `BorosilicateGlass` material and the pivots of the seed halves and watering can. The scene grows the roots and leaves in front of the soil and emits drops from the shower head. The preview shows day 14.

## Magnets, gears and shadow theatre

From the repository root with Blender 4.2.9 and glTF Transform 4.5.1 on `PATH`, run

```sh
blender -b -t 4 --python-exit-code 1 -P scripts/physics_workshops.py
node scripts/physics_previews.cjs www
```

The first command exports and compresses `magnet_field`, `gear_train` and `light_shadows`. The second captures their live canvases at twice the preview resolution. Pass one of those IDs after `www` to recapture a single exhibit.

Keep the magnetic poles and compass needles on independent pivots. All gear variants use a common module of 0.16, with the rotation axis along Y. The projection screen faces +Z at −1.16. The lamp travels along the two brass rails, and the viewer projects the selected puppet and pedestal onto the screen and table.

The following batch notes document the historical collection, including retired models.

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
