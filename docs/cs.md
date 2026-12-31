# Computing at ages 6–10

The audit uses the five concepts in the [K–12 Computer Science Framework](https://k12cs.org/framework-statements-by-grade-band/) through grades 2 and 5. It separates what a child can change on screen from what a parent can explain. Open **全部** in `/cs/index.html` to find all 17 stations. Each fragment below also works as a direct link, for example `/cs/index.html?lang=en#cpu`.

| Area | What the original seven stations covered | Gap and new experiment |
| --- | --- | --- |
| Computing systems | Switches, transistors, logic through a half-adder, chip blocks, PC boot and parallel work | Where does the extra 1 go? Try 15 + 1 in 逐位加法 `#adder`. Can one change in memory turn addition into multiplication? Change instruction 1 in 指令接力 `#cpu`. |
| Computing systems and feedback | A keystroke changes a picture | How does an input change the next action? In 感应小车 `#robot`, move the barrier closer than the target and predict which way the wheels will turn. |
| Data and analysis | Six-bit numbers, monochrome rows, punched cards | What does an address select? Copy row 3 to row 4 in 内存格子 `#memory`, save, cut power and restore. How many bits describe a color? Change one channel in 彩色像素 `#color` and watch its eight binary digits change. |
| Networks and the Internet | Four signal slots along a single line | Can a later piece arrive first? Interrupt a route in 网络送信 `#packets`, then resend the missing pieces. How does a shared rule change a message? Rotate 字母转盘 `#wheel` past Z. This historical letter game is unsuitable for private information. |
| Algorithms and programming | Binary search and preset Turing machine programs | Can two rules put the same cars in order? Compare swaps in 排队比大小 `#sort`. Build a detour in 迷宫寻路 `#maze` and watch a shortest path emerge. Change a block in 画笔编程 `#loops` and step through the first unexpected turn. |
| Impacts and history | Abacus, punched cards, Turing machine and chips | How did people change what a computer did? The CPU parent guide compares [programming early ENIAC](https://penntoday.upenn.edu/2015-04-09/latest-news/documentary-film-showcases-women-eniac) with changing a stored instruction. |

## Boundaries and remaining gaps

The CPU uses a teaching instruction set. The simulated disk survives the power button within the page and resets on reload. The packet timing and alternating paths are chosen to demonstrate reordering. The robot assumes perfect ranging and immediate stops. The parent notes explain these choices, and each module cites its sources. All new artwork is original SVG and CSS. Flat views keep addresses, paths and distances directly comparable.

Further topics for this age range include collecting and graphing observations, variables and branching in children's own programs, collaborative debugging, accessible design, and decisions about consent and sharing personal information.

## Checks

Run `node --test tests/cs*.test.js` for the models. Run `node tests/e2e/cs.cjs` for the original instruments and `node tests/e2e/cs-stations.cjs` for the new stations. Setting `CS_SHOTS` to an existing folder saves desktop and phone captures during the latter run.
