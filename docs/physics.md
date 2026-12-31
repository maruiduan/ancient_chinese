# Physics and engineering for ages 6–10

## Coverage audit

The four entry points started with 26 experiments. Basic Physics had 14, including two treatments each of prisms, circuits and pulleys. Machines & Bridges, Light & Vision and Flight & Sailing had four each. The ten additions below use the Basic Physics menu and share its language switch, narration and discovery stars.

| Topic | Already interactive | Gap addressed in this expansion | Further experiments |
| --- | --- | --- | --- |
| Observing and measuring | Scales, force and speed readouts | Make a prediction, change one variable and repeat. Compare elapsed times, distances, forces and temperatures. | Measurement uncertainty and repeated trials |
| Forces and motion | Ramp friction, levers, catapult | Compare mass and applied force, coasting, friction and braking. The parent note also identifies the equal push on the hand. | Two bodies pushing apart, collisions and momentum |
| Gravity and air | Trajectories and flight | Drop two masses from the same height in air, vacuum and lunar gravity | Pendulum length and period |
| Simple machines | Lever, pulley, inclined plane, gears | Compare wedges and combine a wheel and axle with a screw. This covers all six classical machines. | A compound machine designed by the child |
| Fluids and flight | Archimedes’ principle, clay boat, salt water, ballast submarine, sails, airfoil, hot-air balloon | Compare gauge pressure, exit speed and horizontal reach at different depths | Hydraulic pistons and air pressure |
| Energy and heat | Coaster, catapult and engine | Follow work into springs, turn motion into electricity and light, reverse the motor, and add or remove heat through phase changes | Insulation, conduction, convection and radiation |
| Sound and waves | String length, tuning fork, frequency and compressions | Existing stations cover the vibrating source and propagation | Echo, resonance and damping |
| Light and vision | Reflection, refraction, dispersion, recombination, shadows, additive colour, sundial, pinhole and illusions | Focus a projected real image and compare inversion and magnification | Virtual images and corrective lenses |
| Electricity and magnetism | Series and parallel circuits, switch, short circuit, permanent magnets, field lines and compasses | Vary coil turns, current and core. Explore induction, electrical load and motor reversal. | Static charge, conductors and insulators |
| Structures and transport | Bridge loads, gears, four-stroke engine, boats and aircraft | Predict a train’s braking distance at two speeds and two braking forces | Car steering, differential gears and bridge design |

## Experiments to try together

Open `/subjects/index.html#physics/<id>` or add `?lang=en` before the fragment. The folded 家长讲解 panel has a question, a separate answer reveal, the assumptions and a follow-up activity. Each scene file under `www/subjects/scenes/` cites the physics references and distinguishes example settings from measured data.

| ID | First comparison |
| --- | --- |
| `force_cart` | Push for one second. Double the load and repeat from rest. Enable friction and watch the sled slow down. |
| `falling_race` | Drag the feather and release both objects. Remove the air and compare the two timers. |
| `wedge_split` | Press the handle, then swap wedges while keeping the gap fixed. Compare force and distance. |
| `screw_jack` | Turn once with each wheel. Keep the pitch fixed, then try a finer thread. |
| `water_pressure` | Find the hole height that sends water farthest. Check whether it also gives the highest pressure. |
| `ice_steam` | Slide the heat control through melting and boiling. Look for changes while the thermometer is stationary. |
| `lens_focus` | Move the rocket and refocus the screen. Follow the rays from the nose and tail. |
| `coil_crane` | Power the coil, raise the box and switch off. Try again with fewer turns or without the iron core. |
| `motor_dynamo` | Spin the wheel with and without a bulb. Connect the cell, then reverse it. |
| `rail_brake` | Predict the stopping position with the green sign. Double the starting speed at the same brake setting. |

## Rendering and checks

Six side views use Canvas. The wedge, screw lift, crane and reversible motor use locally generated Three.js geometry, including machined parts and wood grain. All new artwork is original. No downloaded models or third-party textures were added. The menu previews come from the live scenes.

- `node scripts/experiment_previews.cjs www` regenerates the ten preview images.
- `node --test tests/subjects.test.js tests/physics-*.test.js` checks the catalogue, physical models and controls.
- `node tests/e2e/physics.cjs www /tmp/physics-shots` drives Chrome over CDP at 1280×800 and 390×844, checks both languages and saves one PNG per station and size.
- `node tests/e2e/subjects.cjs www` also checks menu filters, the other experiments, language persistence and stars.
