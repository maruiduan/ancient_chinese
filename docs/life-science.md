# Life science for ages 6–10

This map covers the biology and human body pages. It uses the life science strands in [NGSS grades K–5 by topic](https://www.nextgenscience.org/sites/default/files/K-5Topic.pdf) as a breadth check and adds the site's microscopy, genetics and human health topics. The station names below are URL fragments on `/biology/` or `/body/`.

## What was missing

| Topic | Starting point | What a child can now investigate |
| --- | --- | --- |
| Living things and scale | `#tree` compares major groups and sizes. `#cell` compares cell structures. | Pan `#scope` and change focus to compare a ciliate, filamentous alga and diatom. Does the scale bar change when you zoom? |
| Plant needs and transport | A green cell has chloroplasts. The route from roots to leaves was missing. | Change light, water or carbon dioxide in `#leaf`. Follow water through a root hair, stem, leaf vein and pore. |
| Plant growth | No whole plant life history | Scrub `#seed` from a white oak acorn to a mature tree. Compare dry, flooded and moist soil. |
| Flowers, reproduction and mutual dependence | Inheritance appeared in `#dna`. There was no example of pollen transfer. | Carry pollen between compatible sweet cherry flowers in `#flower`. Find the difference between a cherry pit and the seed inside it. |
| Animal diversity and adaptations | `#tree` has one animal representative. | Compare the breathing, body coverings and movement of four swimmers in `#animals`. Why can’t swimming alone tell us which are fish? |
| Animal development | No comparison across life stages | Play `#cycles` for both a monarch butterfly and a common frog. Find the pupa in one and the shrinking tail in the other. |
| Food and ecosystems | Nutrition badges for individual organisms | Build two paths from grass to a red fox in `#foodweb`. Remove a species and see which paths remain. |
| Life in the past | No direct fossil observation | Brush and magnify the Berlin Archaeopteryx photograph in `#fossil`. Compare feather impressions, clawed fingers and a bony tail. |
| Nutrition and anatomy | `#heart` and `#lungs` cover circulation and breathing. Digestion was missing. | Open the three lower teeth in `#teeth`. In `#digestion`, follow rice from mouth to rectum and see glucose enter blood at a villus. |
| Structure, motion and information | `#eye` demonstrates focus. `#motion` covers bones, muscles and a knee reflex. | Compare vision, hearing and touch on `#brain`. Reverse the direction of investigation by choosing a voluntary hand movement. |
| Microbes and everyday health | `#immune` models a virus and the immune response. | In `#hygiene`, rub only the palm and rinse. Find missed spots on the back, fingers and nails. The marks show practice coverage. |

## Still open

- **Structure and function.** A whole skeleton, joint types, smell, taste, balance, kidneys and human growth would extend the organ examples.
- **Life cycles and behavior.** Seed dispersal, parental care, migration and group behavior would connect reproduction to survival.
- **Inheritance and change.** The simplified gene exercise leaves room for observations of variation within a species, environmental effects on traits and change across generations.
- **Ecology.** The food web concentrates on energy transfer. Decomposition and nutrient cycling, comparisons between habitats, biodiversity and responses to habitat change merit their own investigations.

## Assets and checks

- [Human Brain](https://sketchfab.com/3d-models/human-brain-c9c9d4d671b94345952d012cc2ea7a24) by AH (agher08), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The local 4.38 MB model preserves the cortical folds while using fewer textures and repacked indices. The viewer rotates and tints it, with an original procedural fallback.
- [Berlin Archaeopteryx photograph](https://commons.wikimedia.org/wiki/File:Berlin_Archaeopteryx_-_Museum_fur_Naturkunde,_Berlin_-_DSC00067.JPG) by Daderot, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The brush and outlines appear on separate drawing layers.
- Other new artwork and tooth geometry are drawn in code. Science references are in the corresponding station files. The folded parent notes describe important simplifications, including scale, time, pathways and illustrative markers.
- Use `?lang=en` for English and `?renderer=2d` to exercise the anatomy fallback. Run `node tests/e2e/life.cjs` for Chrome interaction and layout tests. Append a writable directory to capture desktop and mobile screenshots.
