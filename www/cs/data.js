'use strict';

// Keep each translation beside the passage it accompanies. The small plates
// use a shared 200 × 136 drawing area and the same inks as the interactive bench.
window.CSReading = (() => {
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const museum = 'https://www.computerhistory.org/';
  const stops = [
    {
      date: ['约前 2500 年', 'c. 2500 BCE'],
      name: ['算盘与结绳', 'Abacus & knots'],
      title: ['算盘与结绳', 'The abacus and knotted cords'],
      plate: `<g transform="rotate(-6 95 62)">
        <rect x="20" y="20" width="151" height="87" rx="3" class="brass"/>
        <path d="M26 26h139v75H26z" class="paper"/>
        ${repeat(8, i => `<g transform="translate(${39 + i * 16} 0)">
          <path d="M0 26v75"/>
          ${[i % 3 ? 31 : 41, ...[0, 1, 2, 3].map(j => 66 + j * 9 - (j < i % 5 ? 10 : 0))]
            .map(y => `<ellipse rx="7" ry="4" cy="${y}" class="${y === 41 || y < 31 ? 'red' : 'brass'}"/>`).join('')}
        </g>`)}
        <path d="M26 47h139v5H26z" class="brass"/>
        </g><path d="M17 114q88 23 157-8m-8 2q-7-6-2-7t2 7q6 8 1 8t-1-8m-25 6q-8-9-3-10t3 10q6 9 1 9t-1-9" class="copper"/>`,
      story: ['每来一只羊，就拨一颗珠子。羊跑远了，珠子还记得它来过。', 'Slide a bead for every sheep that trots by. Long after the flock is gone, the beads remember.'],
      notes: [
        ['约公元前 2500 年，两河流域的人已经用泥板记账。这个年代标记的是早期记数。带框的算盘和安第斯地区的结绳记事，出现在不同的地方和年代。', 'By about 2500 BCE, people in Mesopotamia kept accounts on clay tablets. This date marks early record keeping. Framed abacuses and knotted records from the Andes belong to different places and periods.'],
        ['在十进制算盘上，同一颗下珠移到相邻的高一档，代表的量就变成十倍。绳结的位置也能表示数位。把“东西放在哪里”当作信息，开关灯板也用了这一招，往左一格就翻倍。', 'On a decimal abacus, a lower bead counts ten times as much one column to the left. The position of a knot can also mark a place value. Try moving one lit lamp to the left. Here, position doubles its value.'],
      ],
      source: ['The Met', 'https://www.metmuseum.org/art/collection/search/322447'],
    },
    {
      date: ['1837–1843', '1837–1843'],
      name: ['分析机', 'The Engine'],
      title: ['巴贝奇的分析机与艾达·洛夫莱斯', 'Babbage’s Analytical Engine and Ada Lovelace'],
      plate: `<path class="brass" d="M23 107h152v9H23zm8-82h106v8H31zm4 8h5v74h-5zm94 0h5v74h-5z"/>
        ${repeat(4, i => `<g transform="translate(${53 + i * 22} 0)"><path d="M0 16v91"/>
          ${repeat(7, j => `<rect x="-9" y="${40 + j * 9}" width="18" height="6" rx="2" class="${j === i ? 'red' : 'brass'}"/>`)}
        </g>`)}
        <g transform="rotate(12 155 65)"><rect class="paper" x="125" y="53" width="59" height="41" rx="3"/>
        ${repeat(5, i => `<path d="M${132 + i * 11} 59v4m0 20v4"/>`)}
        <path class="copper" d="M132 70h3m6 5h3m5-5h3m7 5h3m7-5h3"/></g>`,
      story: ['要是给齿轮一叠穿孔卡，它会照着卡片一步一步算吗？艾达为这台还在图纸上的大机器写下了步骤。', 'Could gears follow a stack of punched cards? Ada wrote down the steps for a machine that still lived on paper.'],
      notes: [
        ['到 1837 年，查尔斯·巴贝奇已经设计出分析机的主要结构。“仓库”存放数，“磨坊”负责运算，穿孔卡控制操作。整机在他生前没有建成。', 'By 1837 Charles Babbage had designed the main parts of a programmable engine. A “store” held numbers, a “mill” did arithmetic, and punched cards directed the work. The full machine was never built in his lifetime.'],
        ['1843 年，艾达在译文的附注 G 中列出计算伯努利数的步骤，因而常被称为第一位程序员。巴贝奇也写过更早的未发表程序。艾达还看到了更远的一步，数字可以代表音符，机器就有可能处理音乐。', 'In 1843 Ada’s Note G to her translation laid out a plan to compute Bernoulli numbers. Often called the first programmer, she worked alongside Babbage, who had earlier unpublished programs. She also saw how numbers could stand for musical notes, extending computation beyond arithmetic.'],
      ],
      source: ['Computer History Museum', museum + 'babbage/adalovelace'],
    },
    {
      date: ['1854', '1854'],
      name: ['布尔代数', 'Boole'],
      title: ['布尔代数', 'Boolean algebra'],
      plate: `<path class="paper" d="M16 27q47-10 84 8 36-18 84-8v83q-43-9-84 7-38-16-84-7z"/>
        <path d="M100 35v82m-77-14q34-6 70 6m14 0q35-12 70-6"/>
        <circle cx="48" cy="64" r="21" class="brass"/><circle cx="69" cy="64" r="21"/>
        <path class="red" d="M58.5 46a21 21 0 0 0 0 36 21 21 0 0 0 0-36z"/>
        <path class="copper" d="M109 53h24m-24 20h24m25-10h17"/>
        <path class="wash" d="M133 44h9a19 19 0 0 1 0 38h-9z"/><path d="M39 92h38m43 0h37"/>`,
      story: ['“有票，而且到了开门时间。”布尔发现，这样的规矩也能拿来算。', '“You have a ticket AND the doors are open.” Boole saw that you could do maths with rules like this.'],
      notes: [
        ['乔治·布尔在 1854 年的《思维规律研究》中用代数研究逻辑。今天我们常用 1 表示真，0 表示假。用与、或、非组合条件，就可以列出每种输入的结果。', 'In 1854 George Boole published The Laws of Thought, treating logic with algebra. Today we often represent true by 1 and false by 0. Combining AND, OR and NOT gives a rule whose result can be listed for every input.'],
        ['1937 年，克劳德·香农在硕士论文中把这种逻辑与继电器开关电路联系起来。让孩子试试把两个开关串联，再换成并联。改变接线，等于改写了规则。', 'In his 1937 master’s thesis Claude Shannon connected this logic to relay circuits. Try two switches in series, then in parallel. Rewiring changes the rule, even though the switches are the same.'],
      ],
      source: ['Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/boole/'],
    },
    {
      date: ['1936', '1936'],
      name: ['图灵机', 'Turing'],
      title: ['纸带上的图灵机', 'Turing’s paper machine'],
      plate: `<rect x="14" y="56" width="172" height="42" rx="2" class="paper"/>
        ${repeat(7, i => `<g transform="translate(${28 + 24 * i} 0)"><path d="M-12 56v42m0-36h3m-3 30h3"/>
          ${i % 3 ? '<path d="M-3 73l4-3v14m-4 0h7"/>' : '<ellipse cy="77" rx="5" ry="8"/>'}</g>`)}
        <path d="M21 27h158m-158 5h158m-155 77h151"/><path class="brass" d="M80 16h40v25l-20 15-20-15z"/>
        <circle class="red" cx="100" cy="29" r="6"/><path class="copper" d="M88 56h24v42H88z"/>`,
      story: ['一支笔每次只看一个格子。读一读，改一改，再挪一步，它就能给一串数字加 1。', 'A pencil sees just one square. Read, write, move. With a few rules it can add one to a long number.'],
      notes: [
        ['1936 年，艾伦·图灵用一台假想的机器追问，哪些问题能用明确的步骤算出来？每次操作只由当前状态和读到的符号决定，纸带可以按需延伸。', 'In 1936 Alan Turing asked which problems could be solved by a precise procedure. His abstract machine chooses an action from just its state and the symbol under its head. Its tape can extend as far as needed.'],
        ['通用图灵机可以读另一台机器的规则描述并模拟它。同一台设备能换程序做不同的事，这一点在手机上很熟悉。下面的小机器只铺出 11 格，留两端的空白给读写头。', 'A universal Turing machine reads a description of another machine and simulates it. A phone running different apps shares that flexibility. Our model below has just 11 squares and reserves a blank at each end.'],
      ],
      source: ['Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/turing-machine/'],
    },
    {
      date: ['1945', '1945'],
      name: ['真空管', 'ENIAC'],
      title: ['ENIAC 的真空管', 'ENIAC and vacuum tubes'],
      plate: `${repeat(3, i => `<g transform="translate(${48 + 52 * i} ${i === 1 ? -6 : 4})">
        <path class="${i === 1 ? 'brass' : 'paper'}" d="M-18 90V46q0-13 13-18l5-8 5 8q13 5 13 18v44z"/>
        <path d="M-9 89V48h18v41M-10 53h20m-20 21h20M-9 109v9m9-9v9m9-9v9"/>
        <path class="copper" d="M-5 84V61l5 5 5-5v23"/>
        <rect class="wash" x="-20" y="88" width="40" height="21" rx="3"/><path d="M-20 94h40"/>
        </g>`)}<path class="copper" d="M69 25l-6-7m68 7 6-7m-63 21h-7m59 0h7"/>`,
      story: ['一排排大柜子围成了机房。想换道算术题，程序员得走过去，拨开关，改接线。', 'Rows of cabinets filled a room. To change the problem, the programmers walked over and moved switches and cables.'],
      notes: [
        ['宾夕法尼亚大学的 ENIAC 在 1945 年末投入试算，1946 年公开亮相。它用近 18,000 只真空管高速处理电脉冲。它做的是十进制运算，这说明电子计算机也可以采用其他进制。', 'ENIAC at the University of Pennsylvania ran calculations in late 1945 and was unveiled in 1946. Nearly 18,000 vacuum tubes handled electrical pulses. Its arithmetic was decimal, a reminder that electronic computers can use different bases.'],
        ['早期的六位女程序员要把问题拆成步骤，安排各个部件何时传递结果。后来，指令也能存进存储器。今天点一下就能切换程序，当年往往要重新布线。', 'Six pioneering women programmers broke problems into steps and timed the transfer of results between units. Later computers could store instructions in memory. Switching tasks, once a matter of rewiring, now takes a tap.'],
      ],
      source: ['Computer History Museum', museum + 'revolution/birth-of-the-computer/4/78'],
    },
    {
      date: ['1947', '1947'],
      name: ['晶体管', 'Transistor'],
      title: ['小小的晶体管', 'The tiny transistor'],
      plate: `<path class="wash" d="M24 99h152v16H24z"/><path class="paper" d="M44 82h112v17H44z"/>
        <path class="brass" d="M56 26h88l-44 55z"/><path d="M65 30h70l-35 43z"/>
        <path class="copper" d="M94 82L49 26H23m84 56 44-56h26M62 90h76"/>
        <path d="M100 10v30m-10-24h20m-20 6h20M24 107h8m136 0h-8"/>
        <circle cx="94" cy="82" r="3" class="red"/><circle cx="107" cy="82" r="3" class="red"/>`,
      story: ['两只金属尖脚轻轻碰到一块晶体。给一边一个小信号，另一边的电流就跟着变了。', 'Two tiny metal tips touched a crystal. A small signal on one side changed the current on the other.'],
      notes: [
        ['1947 年 12 月，贝尔实验室的约翰·巴丁和沃尔特·布拉顿在锗上演示了点接触晶体管的放大作用。此后的晶体管逐渐取代了许多真空管，省下空间和电力。', 'In December 1947 John Bardeen and Walter Brattain demonstrated amplification with a point-contact transistor on germanium at Bell Labs. Transistors eventually replaced many bulky, power-hungry tubes.'],
        ['晶体管既能放大信号，也能用作开关。今天的数字芯片大多用场效应晶体管，靠电场控制通路。形状和最初的两只尖脚已经大不一样了。', 'A transistor can amplify a signal or act as a switch. Most digital chips today use field-effect transistors, which control a channel with an electric field. Their shape has changed radically since those two metal tips.'],
      ],
      source: ['Computer History Museum', museum + 'siliconengine/invention-of-the-point-contact-transistor/'],
    },
    {
      date: ['1958', '1958'],
      name: ['集成电路', 'Microchip'],
      title: ['把电路装进一块芯片', 'The integrated circuit'],
      plate: `<g transform="rotate(-10 100 68)">
        ${repeat(6, i => `<path class="brass" d="M${54 + i * 17} 39V17h6v22m0 58v22h-6V97"/>`)}
        <rect x="37" y="36" width="126" height="64" rx="5" class="wash"/>
        <path d="M37 61a7 7 0 1 1 0 14"/><rect x="84" y="51" width="32" height="34" class="brass"/>
        <path class="copper" d="M84 60H69L57 48M84 70H60m24 8H72L60 90m56-30h18l12-13m-30 22h29m-29 9h15l12 12"/>
        <path d="M90 57h19v22H90zM90 66h19m-8 0v13"/></g>`,
      story: ['以前要把零件一个个接起来。后来大家想，能不能让它们一起长在一小片材料上？', 'People used to wire up the parts one by one. Could they make the parts together on one tiny slice?'],
      notes: [
        ['1958 年，得州仪器的杰克·基尔比在一片锗上做出能工作的集成电路，元件之间仍用细线相连。1959 年，仙童半导体的罗伯特·诺伊斯提出用硅平面工艺把金属连线也做在片上。', 'In 1958 Jack Kilby at Texas Instruments demonstrated a working circuit on one piece of germanium, with fine wires joining its parts. In 1959 Robert Noyce at Fairchild proposed building metal connections on the chip with the planar silicon process.'],
        ['把接线也变成能成批复制的图案，才有了今天的生产规模。晶圆上可以排满相同的电路，切开、测试、封装，就得到一颗颗芯片。', 'Once the wiring was a pattern that could be copied in batches, manufacturing could scale. A wafer carries many copies of a circuit that can be separated, tested and packaged as chips.'],
      ],
      source: ['Computer History Museum', museum + 'siliconengine/timeline/'],
    },
    {
      date: ['今天', 'Today'],
      name: ['手机与 AI', 'Phone & AI'],
      title: ['口袋里的手机与 AI', 'Chips and AI in your pocket'],
      plate: `<rect x="63" y="9" width="74" height="118" rx="11" class="wash"/>
        <rect x="69" y="16" width="62" height="103" rx="7" class="paper"/>
        <path d="M90 21h20m-21 91h22M18 47h18l9 11h18m0 18H38l-9 11H16m121-29h20l11-13h13m-44 32h20l9 13h15"/>
        <path class="copper" d="M81 45l19 12-19 12 19 12-19 12m38-49-19 13 19 12-19 12 19 12M81 45l19 36m19-37-19 37"/>
        ${[[81,45],[81,69],[81,93],[100,57],[100,81],[119,44],[119,69],[119,93]].map(([x,y]) =>
          `<circle cx="${x}" cy="${y}" r="5" class="${x === 100 ? 'red' : 'brass'}"/>`).join('')}`,
      story: ['手机给小猫拍照，连胡须也能看清。小小的芯片把一格格像素交给模型，让它猜照片里有什么。', 'Take a photo of a kitten. You can see every whisker. A chip gives the pixels to a model that guesses what is in the picture.'],
      notes: [
        ['手机的系统级芯片把 CPU、图形处理器和专门做机器学习运算的单元放在一起。光是一张照片，就要反复读写大量像素，计算亮度和颜色。', 'A phone’s system on a chip brings together a CPU, graphics processors and specialised units for machine learning. Even one photo needs many reads, writes and calculations for brightness and colour.'],
        ['训练时，模型根据许多样本调整内部的数。使用时，芯片拿这些数和新像素做许多乘法、加法，算出各种答案的分数。让孩子想想，照片只拍到尾巴时，还能猜准吗？', 'During training a model adjusts numbers using many examples. At inference time the chip multiplies and adds those numbers and new pixel values to score possible answers. What if only the tail is in the picture?'],
      ],
      source: ['Apple · A16 Bionic', 'https://www.apple.com/uk/newsroom/2022/09/apple-debuts-iphone-14-pro-and-iphone-14-pro-max/'],
    },
  ];
  const library = [
    {
      title: ['为什么计算机用二进制而不是十进制？', 'Why do computers use binary instead of decimal?'],
      sections: [
        {
          title: ['先试一盏不太听话的灯', 'Start with a flickering lamp'],
          body: ['把台灯调暗一点，问孩子它还亮着吗？再请他分辨它是十分之六亮，还是十分之七亮。要稳定地分清十档，眼睛要精细得多。在相同的电压范围里，电路也面临类似的取舍。', 'Dim a lamp a little. Can you tell whether it is on? Now try to tell six-tenths brightness from seven-tenths. Ten levels demand much finer discrimination. Circuits face a similar choice within a given voltage range.'],
        },
        {
          title: ['给电压留一点余地', 'Room for electrical noise'],
          body: ['芯片用一段低电压表示 0，一段高电压表示 1。中间留出不保证能判断的区域。设计时，上一道门保证输出的高电平要高于下一道门认定为高的门槛，低电平也留有余量。这个差距叫噪声容限。导线上的小扰动没有吃光余量，下一道门就能读对，再输出清楚的高或低。', 'A low voltage range means 0, a high range means 1, and the region between them is uncertain. The guaranteed high output of one gate exceeds the minimum high input of the next. Low signals get a margin too. These gaps are noise margins. A small disturbance along a wire can fit inside the margin, so the next gate can read the bit and restore a clean signal.'],
        },
        {
          title: ['开和关怎样变成数', 'From switches to numbers'],
          body: ['晶体管容易做出导通和截止两种状态，组合成布尔逻辑门也简单。代价是写同一个数要用更多位。请孩子点亮 8、4、1 三盏灯，再从右往左读每一列的分量。六个二选一正好给出 64 种图样，连全灭的 0 也算。闪存有时会用多档电荷换取更高密度，同时需要更精细的读出和纠错。', 'Transistors work well as conducting or nonconducting switches, making Boolean gates simple to build. The trade-off is more digits. Light 8, 4 and 1, then read the place values from the right. Six two-way choices give 64 patterns, including all-off zero. Some flash memory uses several charge levels for density, with more precise sensing and error correction.'],
        },
      ],
      source: ['MIT · The Digital Abstraction', 'https://web.mit.edu/6.111/volume2/www/f2018/handouts/TheDigitalWorld.pdf'],
    },
    {
      title: ['从布尔逻辑到加法器，再到能运行程序的 CPU', 'From logic gates to adders to a programmable CPU'],
      sections: [
        {
          title: ['把 1 + 1 拆成两盏灯', 'Two lamps for 1 + 1'],
          body: ['恰好有一个输入为 1 时，异或门 XOR 点亮本位。两个输入都是 1 时，与门 AND 点亮进位。合起来就是半加器。把进位写在左边，本位写在右边，得到二进制的 10，也就是十进制的 2。', 'XOR lights the sum lamp if exactly one input is 1. AND lights the carry lamp if both are 1. Together they form a half-adder. Write the carry on the left and the sum on the right. Binary 10 means decimal 2.'],
        },
        {
          title: ['接住右边递来的 1', 'Accepting a carry from the right'],
          body: ['多位相加还要接收低位的进位。第一个半加器算 A 加 B，第二个再把本位与传来的进位相加。把两次产生的进位用或门合起来，就是全加器的进位输出。把全加器排成一行，就能看到 0111 + 1 时，进位怎样一路传到左边。', 'For several columns we need a carry input. One half-adder adds A and B, then a second adds the incoming carry to their sum bit. OR combines their carry outputs. That gives a full adder. Chain several and follow a carry all the way left in 0111 + 1.'],
        },
        {
          title: ['谁告诉电路下一步做什么', 'Who chooses the next operation?'],
          body: ['算术逻辑单元 ALU 能加、减、比较和做按位运算。寄存器暂存操作数，控制电路选择要做的事。在经典的冯·诺依曼存储程序结构里，指令和数据同存于内存。程序计数器指向下一条指令，CPU 取指、译码、执行，遇到跳转就改去别处取指。', 'An arithmetic logic unit (ALU) adds, subtracts, compares and operates on bits. Registers hold operands and control circuits select an operation. In the classic von Neumann stored-program architecture, memory holds instructions and data. A program counter points to the next instruction. The CPU fetches, decodes and executes it. A branch can change where it looks next.'],
        },
        {
          title: ['一条纸带和一台通用机器', 'A tape and a universal machine'],
          body: ['如果一种计算系统在时间和存储足够的理想条件下能模拟任意图灵机，就称它图灵完备。它描述的是能表达哪些计算，不保证程序会停，也不保证算得快。请孩子给同一条纸带换一张规则表，观察相同的输入怎样产生不同的结果。', 'A system is Turing complete if, given enough time and unbounded storage, it can simulate any Turing machine. This says which computations it can express. Speed and guaranteed termination are separate questions. Switch the rules on the same paper tape and watch identical input produce a different result.'],
        },
      ],
      source: ['Computer History Museum', museum + 'timeline/computers/'],
    },
    {
      title: ['一粒沙子怎么变成几百亿个开关？', 'How does sand become billions of switches?'],
      sections: [
        {
          title: ['从石英到镜面', 'From quartz to a mirror finish'],
          body: ['石英砂富含二氧化硅。工厂先从中制得硅，再经过化学提纯，把杂质降到极低。让一小块籽晶带着熔融的硅按同样的晶格生长，拉成单晶硅棒。把棒切成薄片，研磨、抛光，就有了像镜子一样的晶圆。', 'Quartz sand is rich in silicon dioxide. Manufacturers extract silicon and purify it chemically to remove nearly all impurities. A seed crystal guides atoms in molten silicon into a single orderly lattice as a large ingot grows. Slicing, grinding and polishing it produces mirror-smooth wafers.'],
        },
        {
          title: ['用光画图，再一层层建起来', 'Draw with light and build in layers'],
          body: ['给晶圆涂上感光的光刻胶，用光刻机把掩模上的图案投到胶上，显影后留下可保护部分区域的图形。刻蚀能移去露出的材料，掺杂能改变局部的导电性质。反复沉积、光刻、加工、对齐，最后再用多层金属把器件接起来。', 'A light-sensitive resist coats the wafer. A lithography system projects a mask pattern onto it. Developing the resist leaves selected areas protected. Etching removes exposed material and doping changes local electrical properties. Layers are deposited, patterned, processed and aligned again and again. Metal layers connect the devices.'],
        },
        {
          title: ['没有小手也能拨动的开关', 'A switch with no moving handle'],
          body: ['常见的 MOSFET（金属氧化物半导体场效应晶体管）有源极、漏极和栅极。栅极隔着绝缘层，改变它的电压，就能用电场控制源漏之间的导电通道。用手指悬在纸带上方，想象下面的一段路随着手指靠近而接通。', 'In a MOSFET, a metal-oxide-semiconductor field-effect transistor, the gate is insulated from a channel between the source and drain. Changing gate voltage controls that path with an electric field. Hover a finger over a paper road and imagine a bridge opening or closing below it.'],
        },
        {
          title: ['摩尔定律在数什么', 'What does Moore’s law count?'],
          body: ['1965 年，戈登·摩尔观察到，按每个元件成本较低的设计来算，一块集成电路上能放的元件数增长很快。他后来把预期的翻倍周期调整为约两年。这是产业趋势，受工艺、发热和成本制约。晶体管翻倍也不保证每个程序快一倍。', 'In 1965 Gordon Moore observed rapid growth in the number of components on an integrated circuit at low cost per component. He later revised the projected doubling interval to about two years. Manufacturing, heat and cost constrain the trend. Doubling the transistor count does not guarantee twice the speed for every program.'],
        },
      ],
      source: ['ASML · How microchips are made', 'https://www.asml.com/en/technology/all-about-microchips/how-microchips-are-made'],
    },
    {
      title: ['适合和一年级孩子晚饭后聊的 8 个趣味问题', 'Eight after-dinner questions for a first grader'],
      sections: [
        {
          title: ['一只手怎么数到 31？', 'Can one hand count to 31?'],
          body: ['从大拇指到小指，依次值 1、2、4、8、16。伸开算上，弯下跳过。握拳是 0，五指全伸开就是 31。用哪两根手指能拼出 9？', 'Assign 1, 2, 4, 8 and 16 from thumb to little finger. Count raised fingers and skip folded ones. A fist is 0. Raise all five for 31. Which two make 9?'],
        },
        {
          title: ['为什么电脑卡住了，重启经常就好了？', 'Why does restarting often fix a freeze?'],
          body: ['像把打了结的游戏重新开一局。重启会停掉卡住的程序，重新安排临时内存。记得先保存，没存的画也会跟着消失。', 'It starts a fresh round. Stuck programs stop and temporary memory gets set up again. Save your drawing first, or the unfinished version may disappear too.'],
        },
        {
          title: ['照片放大了，为什么会变成小方块？', 'Why can a zoomed photo look blocky?'],
          body: ['照片是一格格颜色，叫像素。放大时，一格要铺到屏幕上许多格。有的软件会帮你把边缘抹平。试着在像素画板上只改一格，笑脸还在笑吗？', 'A photo is a grid of coloured pixels. Zoom in and one pixel can cover many screen squares. Some apps smooth the edges. Can you change the smile with just one pixel?'],
        },
        {
          title: ['计算机真的“认识”汉字吗？', 'Does a computer recognise Chinese characters?'],
          body: ['大家约好给每个字一个编号，比如 Unicode 里“山”是 U+5C71。电脑按编号去字体里找字形。找到字形和知道爬山有多累，是两件事。', 'Unicode gives characters numbers. The character for mountain has the code U+5C71. A computer looks up its shape in a font. Looking up a shape is quite different from knowing how tiring a climb feels.'],
        },
        {
          title: ['为什么有人说 1 KB 是 1024 字节？', 'Why do people say 1 KB means 1,024 bytes?'],
          body: ['从 1 翻倍十次就是 1024，和 1000 很近。早期人们常把它也叫一 K。现在写清楚，1 KiB 是 1024 字节，1 kB 是 1000 字节。', 'Double 1 ten times and you get 1,024, very close to 1,000. People used “K” for both. The precise labels are 1 KiB for 1,024 bytes and 1 kB for 1,000 bytes.'],
        },
        {
          title: ['芯片里的开关一秒能拨多少次？', 'How fast can a chip’s switches flip?'],
          body: ['有的开关一秒能变几十亿次。把 3 GHz 的时钟想成每秒敲 30 亿下的小鼓。轮到哪一队工作，哪些开关才需要动。', 'Some can switch billions of times a second. Imagine a 3 GHz clock as a drum beating three billion times a second. Only switches needed for the work have to change.'],
        },
        {
          title: ['什么是算法？菜谱也算吗？', 'Is a recipe an algorithm?'],
          body: ['算法是一套能照着做完的明确步骤。“搅三圈”很清楚，“搅得差不多”就要先说好怎么算差不多。请爸爸当机器人，试试你写的菜谱。', 'An algorithm gives clear steps that finish a job. “Stir three times” is precise. “Stir enough” needs a rule for enough. Ask Dad to play the robot and try your recipe.'],
        },
        {
          title: ['AI 和传统程序有什么不一样？', 'How is AI different from a traditional program?'],
          body: ['找红积木，可以直接写下怎样算红。认小猫却很难写完所有规矩。机器学习程序会从很多例子中调出一套判断办法，遇到新照片也可能猜错。', 'To find red blocks we can write a rule for red. Writing every rule for spotting a kitten is harder. A machine-learning program tunes its guesses using examples, and it can still get a new photo wrong.'],
        },
      ],
      source: ['NIST · Binary prefixes', 'https://pml.nist.gov/cuu/Units/binary.html'],
    },
    {
      title: ['精选延伸书单与免费科普资源', 'Books and free activities to explore together'],
      sections: [
        {
          title: ['Charles Petzold《编码：隐匿在计算机软硬件背后的语言》', 'Charles Petzold · Code: The Hidden Language of Computer Hardware and Software'],
          url: 'https://www.microsoftpressstore.com/store/code-the-hidden-language-of-computer-hardware-and-software-9780137909384',
          body: ['爸爸先读手电筒和电报的部分，再关掉房间的灯，和孩子约定一套闪光暗号。', 'Read the flashlight and telegraph chapters, then agree on a code and send flashes across a dark room.'],
        },
        {
          title: ['CS Unplugged · 免费二进制纸牌活动', 'CS Unplugged · Free binary card activities'],
          url: 'https://www.csunplugged.org/en/topics/binary-numbers/',
          body: ['在五张纸上分别画 1、2、4、8、16 个点。翻面藏起一些，和开关灯板对照。', 'Draw 1, 2, 4, 8 and 16 dots on five cards. Turn some face down and compare them with the lamps.'],
        },
        {
          title: ['Linda Liukas《Hello Ruby》', 'Linda Liukas · Hello Ruby'],
          url: 'https://www.helloruby.com/en/play',
          body: ['读完故事，到作者网站挑一张免费的活动纸，剪出自己的纸电脑。', 'After the story, pick a free printable activity from the author’s site and cut out a paper computer.'],
        },
        {
          title: ['David Macaulay《The Way Things Work Now》', 'David Macaulay · The Way Things Work Now'],
          url: 'https://books.google.com/books/about/The_Way_Things_Work_Now.html?id=A2EbDAAAQBAJ',
          body: ['从大机器的剖面图入手，沿着一条传动路线找下去，看第一个动作怎样传到最后。', 'Choose a cutaway of a machine and follow the moving parts from the first action to the last.'],
        },
        {
          title: ['Carlos Bueno《Lauren Ipsum》', 'Carlos Bueno · Lauren Ipsum'],
          url: 'https://www.penguinrandomhouse.com/books/565562/lauren-ipsum-by-carlos-bueno/',
          body: ['和迷路的主人公一起找回家的路。读到岔路先停一停，让孩子说说会怎样选。', 'Find a way home with Lauren. Pause at a fork and ask your child how they would choose a path.'],
        },
      ],
    },
    {
      title: ['栅极隔着一层玻璃，怎么让硅导电？', 'How does a gate switch a silicon channel?'],
      sections: [
        {
          title: ['找一找发光的细线', 'Find the glowing line'],
          body: ['让孩子拨动红柄，看看哪一小段变亮了。这个模型里，栅极和硅之间隔着绝缘的二氧化硅。栅极相对源极的电压升得足够高，电场就会把电子吸引到硅表面，形成一条沟道。有了源漏之间的电压，电子就能从源极移向漏极。', 'Flip the red lever and look for the narrow strip that lights up. Insulating silicon dioxide separates the gate from the silicon. In this model, raising the gate voltage high enough relative to the source attracts electrons to the surface. They form a channel. A voltage across that channel moves electrons from source to drain.'],
        },
        {
          title: ['一个亮点，三个空圈', 'One bead and three rings'],
          body: ['发送 8，按 8、4、2、1 的顺序读灯。金色亮点代表高电平，蓝色空圈标出低电平占的那一拍。四拍合起来就是 1000。再试试 5。小圈是帮助我们看时间的标记，真实导线上传递的是电压的变化。', 'Send 8 and read the lamps in order of weight, 8, 4, 2, 1. Gold marks a high voltage. A blue ring marks a time slot at low voltage. Together they spell 1000. Try 5 next. The rings help us count time. A real wire carries changes in voltage.'],
        },
      ],
    },
    {
      title: ['芯片里面，谁来算 3 + 5？', 'Who adds 3 + 5 inside the chip?'],
      sections: [
        {
          title: ['跟着金线走', 'Follow the gold wires'],
          body: ['掀开散热盖，找一找连接硅片和封装的细金线。放大到功能分区，控制单元 CU 取来指令，寄存器 REG 提供 3 和 5，算术逻辑单元 ALU 算出 8。再放大一次，看看搭起这些电路的小开关。每个分区里都有许多晶体管。', 'Lift the heat spreader and find the fine gold bonds between the die and its package. Zoom in. The control unit (CU) fetches the instruction, registers (REG) supply 3 and 5, and the arithmetic logic unit (ALU) adds them to make 8. Zoom again to see a sample of the tiny switches that make up every block.'],
        },
        {
          title: ['为什么还要高速缓存？', 'Why keep a cache?'],
          body: ['请孩子把最常用的两支笔留在手边，其他笔放回抽屉。哪支拿得最快？L1 和 L2 是两级高速缓存，保存近期可能用到的指令或数据。L1 通常更小、更快。这里的小程序把加法结果存起来，让我们看见数据经过缓存的过程。', 'Leave two favourite pencils on the desk and put the rest away. Which can you reach fastest? L1 and L2 caches keep instructions or data that the processor may need soon. L1 is usually smaller and faster. Our little program stores the sum after adding, so we can see the result reach the cache.'],
        },
      ],
    },
    {
      title: ['冯·诺依曼的电脑和 CPU、GPU 赛车', 'Von Neumann’s computer and the CPU–GPU race'],
      sections: [
        {
          title: ['先开机，再换图案', 'Power up and change the picture'],
          body: ['在冯·诺依曼的存储程序模型里，内存既能放指令，也能放数据。开机时，主板上的固件先运行，启动程序把操作系统从硬盘装进内存，CPU 读取并执行指令。点“换图案”模拟一次按键，跟着光点看程序怎样改变内存里的图案，让显示器画出爱心。这里省略了中断和显示控制器等细节。', 'In the von Neumann model, memory holds both instructions and data. At power-up, firmware on the board runs first. A loader brings the operating system from disk into RAM. The CPU reads and executes instructions. Tap Picture to simulate a keystroke and follow the change in memory and on the screen. Our model leaves out details such as interrupts and the display controller.'],
        },
        {
          title: ['哪一步必须等？', 'Which step has to wait?'],
          body: ['画 64 格时，每格的颜色都已给出。模型里的 64 个 GPU 小核心可以同时动笔。换成连环加 1，下一步必须等上一步的答案，一个快速的 CPU 核心就占了优势。这里的核心数和速度是演示用的，真实比赛还会受数据搬运、程序写法和硬件影响。', 'All 64 pixel colours are known in advance, so the 64 little GPU cores can paint together. In the chain of additions, each new +1 needs the preceding answer. That gives one fast CPU core the advantage. The core counts and speeds are illustrative. Real timings also depend on data transfers, software and hardware.'],
        },
      ],
    },
  ];

  return { stops, library };
})();
