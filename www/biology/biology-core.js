// Traits and approximate lengths describe the individual examples on display.
// A bacterium or a protist of another species can feed quite differently.
export const species = [
  { id: 'animal', group: ['动物', 'Animal'], name: ['金鱼', 'Goldfish'], microns: 100000,
    food: false, nucleus: true, cells: true,
    voice: ['金鱼摆动尾巴向前游，用鳃吸收水里的氧气。', 'A goldfish swishes its tail to swim and uses gills to breathe oxygen from water.'] },
  { id: 'plant', group: ['植物', 'Plant'], name: ['向日葵', 'Sunflower'], microns: 1500000,
    food: true, nucleus: true, cells: true,
    voice: ['向日葵的绿叶用阳光、水和二氧化碳做糖，还放出氧气。', 'Sunflower leaves use sunlight, water and carbon dioxide to make sugar and release oxygen.'] },
  { id: 'fungi', group: ['真菌', 'Fungi'], name: ['蘑菇', 'Mushroom'], microns: 80000,
    food: false, nucleus: true, cells: true,
    voice: ['蘑菇会撒出小小的孢子，遇到合适的环境就能长出菌丝。', 'A mushroom releases tiny spores that can grow into threads in the right conditions.'] },
  { id: 'bacteria', group: ['细菌', 'Bacteria'], name: ['大肠杆菌', 'E. coli'], microns: 2,
    food: false, nucleus: false, cells: true,
    voice: ['这条小细菌甩着鞭毛游动，还能从一个分成两个。', 'This bacterium spins a little tail to swim and can split into two cells.'] },
  { id: 'protist', group: ['原生生物', 'Protist'], name: ['草履虫', 'Paramecium'], microns: 200,
    food: false, nucleus: true, cells: true,
    voice: ['草履虫只有一个细胞，靠一排排小纤毛划水找食物。', 'A paramecium is one cell that rows with tiny hairs to find food.'] },
  { id: 'virus', group: ['病毒', 'Virus'], name: ['生命边缘', 'Edge of life'], microns: .1,
    food: false, nucleus: false, cells: false,
    voice: ['病毒没有细胞，得借用活细胞里的小机器才能复制自己。', 'A virus has no cells and needs a living cell’s machines to make copies.'] },
];

export const organelles = [
  { id: 'nucleus', name: ['细胞核', 'Nucleus'], role: ['保存 DNA', 'Stores DNA'],
    voice: ['细胞核保存着 DNA，细胞照着里面的指令工作。', 'The nucleus holds DNA with instructions for the cell.'] },
  { id: 'mitochondria', name: ['线粒体', 'Mitochondria'], role: ['产生 ATP', 'Makes ATP'],
    voice: ['线粒体把食物里的能量装进叫 ATP 的小电池。', 'Mitochondria pack energy from food into tiny batteries called ATP.'] },
  { id: 'ribosome', name: ['核糖体', 'Ribosomes'], role: ['合成蛋白质', 'Builds proteins'],
    voice: ['这些核糖体在内质网上把小积木串成蛋白质。', 'These ribosomes sit on the ER and string little building blocks into proteins.'] },
  { id: 'membrane', name: ['细胞膜', 'Membrane'], role: ['控制物质进出', 'Controls entry and exit'],
    voice: ['细胞膜像一道门，让一些小分子通过，把另一些挡在外面。', 'The membrane lets some things pass and keeps others out.'] },
  { id: 'chloroplast', plantOnly: true, name: ['叶绿体', 'Chloroplast'], role: ['利用阳光做糖', 'Makes sugar in light'],
    voice: ['叶绿体接住阳光，帮植物做糖。', 'Chloroplasts catch sunlight to help the plant make sugar.'] },
  { id: 'vacuole', plantOnly: true, name: ['细胞壁和液泡', 'Wall & vacuole'], short: ['壁和液泡', 'Vacuole'],
    role: ['支撑细胞', 'Supports the cell'],
    voice: ['大液泡吸水鼓起来，和外面的细胞壁一起撑住植物。', 'The big vacuole fills with water and presses against the wall to hold the plant up.'] },
];
export function cellParts(kind) {
  return organelles.filter(part => kind === 'plant' || !part.plantOnly);
}

export const complements = Object.freeze({ A: 'T', T: 'A', C: 'G', G: 'C' });
export const sequence = 'ACGT';
export function matches(base, candidate) {
  return Object.hasOwn(complements, base) && complements[base] === candidate;
}

// Two independent, fictional loci with complete dominance, one allele per
// parent per locus. Keep the actual gametes to show the exact draw on stage.
export const loci = { coat: ['BB', 'Bb', 'bb'], ears: ['EE', 'Ee', 'ee'] };
export function traits({ coat, ears }) {
  return { ginger: coat.includes('B'), pointed: ears.includes('E') };
}
export function inherit(a, b, random = Math.random) {
  const gametes = [a, b].map(parent => Object.keys(loci).map(key => parent[key][random() < .5 ? 0 : 1]));
  const child = {};
  Object.keys(loci).forEach((key, i) => {
    child[key] = gametes.map(genes => genes[i]).sort().join('');
  });
  return { child, gametes: gametes.map(pair => pair.join('')) };
}

export const defense = [
  { id: 'dock', name: ['对接病毒', 'Dock virus'], role: ['受体门锁', 'Receptor lock'],
    voice: ['病毒表面的突起，刚好能扣住细胞上的受体。', 'A spike on the virus fits a receptor on the cell like a key in a lock.'] },
  { id: 'invade', name: ['观察入侵', 'Watch invasion'], role: ['细胞被劫持', 'Cell hijacked'],
    voice: ['病毒把自己的指令送进细胞，借细胞里的机器造出更多病毒。', 'The virus sends in instructions that make the cell build more viruses.'] },
  { id: 'antibody', name: ['结合抗体', 'Bind antibodies'], role: ['抗体锁定', 'Antibody lock'],
    voice: ['这些丫形抗体抱住病毒的突起，挡住它们去开下一扇门。', 'Y-shaped antibodies cover the spikes so the viruses can’t unlock another cell.'] },
  { id: 'macrophage', name: ['派出白细胞', 'Send white cell'], role: ['巨噬细胞', 'Macrophage'],
    voice: ['巨噬细胞是一种白细胞，能吞掉贴了抗体标签的病毒。', 'A macrophage is a white blood cell that gobbles up viruses tagged with antibodies.'] },
  { id: 'clear', name: ['重置再玩', 'Play again'], role: ['清除成功！', 'All clear!'],
    voice: ['周围的病毒清除了，细胞的伙伴们安全啦！', 'The nearby viruses are gone and the other cells are safe!'] },
];
export function advance(step, action) {
  if (action === 'reset') return 0;
  return step < defense.length - 1 && defense[step]?.id === action ? step + 1 : step;
}
