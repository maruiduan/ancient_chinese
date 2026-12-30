The WOFF2 files are modified subsets under the SIL Open Font License 1.1.
The accompanying copyright and license texts are in licenses/.

* Lucca Title uses [Noto Serif SC 2.003](https://raw.githubusercontent.com/google/fonts/8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf),
  (c) 2017-2024 Adobe (http://www.adobe.com/), instantiated at 400.
  Lucca Title Extra uses the same source for characters missing from the
  shared subset in the titles of Astrophysics Lab, Computing Hall, Music
  and Rhythm Math, Geometry Hall, Life & Biology, Civics Sandbox, Hanzi and Pinyin
  Workshop, Engineering Workshop, Human Body & Senses 3D Workshop, and
  Earth & Weather Workshop.
  Only the homepage loads this file. Previous subsets
  `title-extra.55fbdc23aaad.woff2`, `title-extra.74a61a815136.woff2`,
  `title-extra.643445f0a4b7.woff2`, `title-extra.5d7e4f9c408f.woff2`,
  `title-extra.abf82aa3e323.woff2`, `title-extra.1bffddd68314.woff2`,
  `title-extra.8560f6a54233.woff2` and `title-extra.82de81d83caa.woff2`
  remain available for cached homepages.
* Lucca Pinyin uses [Andika Bold 6.101](https://github.com/silnrsi/font-andika/releases/download/v6.101/Andika-6.101.zip),
  Copyright (c) 2004-2022 SIL International. The subset retains the default
  single-storey a and g, tone marks and combining mark positioning.

All families have new internal names. To rebuild offline, supply the two
upstream TTFs to `python3 scripts/build_www_fonts.py NotoSerifSC.ttf Andika-Bold.ttf`
with fonttools 4.65.0 and brotli 1.2.0. Source digests are checked before
subsetting. After changing the shared stylesheet alone, run
`python3 scripts/build_www_fonts.py --stamp`. Then regenerate the game entry
with `python3 tools/pinyin/scripts/build_site.py --ui-only`.
