// Identity, order and long-form layout (57–71 and 89–103 set below the table):
// https://iupac.org/what-we-do/periodic-table-of-elements/
// https://www.chemsoc.org.cn/a2613.html
// Mandarin readings: https://zh.xdf.cn/zhongxue/201809/8447486.html
// https://www.unicode.org/wg2/docs/n4830-SC2n4540-China3UNCs.pdf
// Last field = electrons per principal shell in a neutral ground-state atom.
// H–U: https://math.nist.gov/DFTdata/atomdata/configuration.html
// Np–No: https://periodic-table.rsc.org/ (individual fact boxes).
// Lr: https://pml.nist.gov/cgi-bin/Elements/elInfo.pl?context=text&element=103
// Rf–Og are predictions, including the 6d⁹ 7s¹ prediction for Ds. WebElements
// “properties of free atoms”, e.g. https://www.webelements.com/darmstadtium/atoms.html
// and https://www.webelements.com/oganesson/atoms.html
const rows = `
H 氢 qīng Hydrogen 1
He 氦 hài Helium 2

Li 锂 lǐ Lithium 2.1
Be 铍 pí Beryllium 2.2
B 硼 péng Boron 2.3
C 碳 tàn Carbon 2.4
N 氮 dàn Nitrogen 2.5
O 氧 yǎng Oxygen 2.6
F 氟 fú Fluorine 2.7
Ne 氖 nǎi Neon 2.8

Na 钠 nà Sodium 2.8.1
Mg 镁 měi Magnesium 2.8.2
Al 铝 lǚ Aluminium 2.8.3
Si 硅 guī Silicon 2.8.4
P 磷 lín Phosphorus 2.8.5
S 硫 liú Sulfur 2.8.6
Cl 氯 lǜ Chlorine 2.8.7
Ar 氩 yà Argon 2.8.8

K 钾 jiǎ Potassium 2.8.8.1
Ca 钙 gài Calcium 2.8.8.2
Sc 钪 kàng Scandium 2.8.9.2
Ti 钛 tài Titanium 2.8.10.2
V 钒 fán Vanadium 2.8.11.2
Cr 铬 gè Chromium 2.8.13.1
Mn 锰 měng Manganese 2.8.13.2
Fe 铁 tiě Iron 2.8.14.2
Co 钴 gǔ Cobalt 2.8.15.2
Ni 镍 niè Nickel 2.8.16.2
Cu 铜 tóng Copper 2.8.18.1
Zn 锌 xīn Zinc 2.8.18.2
Ga 镓 jiā Gallium 2.8.18.3
Ge 锗 zhě Germanium 2.8.18.4
As 砷 shēn Arsenic 2.8.18.5
Se 硒 xī Selenium 2.8.18.6
Br 溴 xiù Bromine 2.8.18.7
Kr 氪 kè Krypton 2.8.18.8

Rb 铷 rú Rubidium 2.8.18.8.1
Sr 锶 sī Strontium 2.8.18.8.2
Y 钇 yǐ Yttrium 2.8.18.9.2
Zr 锆 gào Zirconium 2.8.18.10.2
Nb 铌 ní Niobium 2.8.18.12.1
Mo 钼 mù Molybdenum 2.8.18.13.1
Tc 锝 dé Technetium 2.8.18.13.2
Ru 钌 liǎo Ruthenium 2.8.18.15.1
Rh 铑 lǎo Rhodium 2.8.18.16.1
Pd 钯 bǎ Palladium 2.8.18.18
Ag 银 yín Silver 2.8.18.18.1
Cd 镉 gé Cadmium 2.8.18.18.2
In 铟 yīn Indium 2.8.18.18.3
Sn 锡 xī Tin 2.8.18.18.4
Sb 锑 tī Antimony 2.8.18.18.5
Te 碲 dì Tellurium 2.8.18.18.6
I 碘 diǎn Iodine 2.8.18.18.7
Xe 氙 xiān Xenon 2.8.18.18.8

Cs 铯 sè Caesium 2.8.18.18.8.1
Ba 钡 bèi Barium 2.8.18.18.8.2
La 镧 lán Lanthanum 2.8.18.18.9.2
Ce 铈 shì Cerium 2.8.18.19.9.2
Pr 镨 pǔ Praseodymium 2.8.18.21.8.2
Nd 钕 nǚ Neodymium 2.8.18.22.8.2
Pm 钷 pǒ Promethium 2.8.18.23.8.2
Sm 钐 shān Samarium 2.8.18.24.8.2
Eu 铕 yǒu Europium 2.8.18.25.8.2
Gd 钆 gá Gadolinium 2.8.18.25.9.2
Tb 铽 tè Terbium 2.8.18.27.8.2
Dy 镝 dī Dysprosium 2.8.18.28.8.2
Ho 钬 huǒ Holmium 2.8.18.29.8.2
Er 铒 ěr Erbium 2.8.18.30.8.2
Tm 铥 diū Thulium 2.8.18.31.8.2
Yb 镱 yì Ytterbium 2.8.18.32.8.2
Lu 镥 lǔ Lutetium 2.8.18.32.9.2
Hf 铪 hā Hafnium 2.8.18.32.10.2
Ta 钽 tǎn Tantalum 2.8.18.32.11.2
W 钨 wū Tungsten 2.8.18.32.12.2
Re 铼 lái Rhenium 2.8.18.32.13.2
Os 锇 é Osmium 2.8.18.32.14.2
Ir 铱 yī Iridium 2.8.18.32.15.2
Pt 铂 bó Platinum 2.8.18.32.17.1
Au 金 jīn Gold 2.8.18.32.18.1
Hg 汞 gǒng Mercury 2.8.18.32.18.2
Tl 铊 tā Thallium 2.8.18.32.18.3
Pb 铅 qiān Lead 2.8.18.32.18.4
Bi 铋 bì Bismuth 2.8.18.32.18.5
Po 钋 pō Polonium 2.8.18.32.18.6
At 砹 ài Astatine 2.8.18.32.18.7
Rn 氡 dōng Radon 2.8.18.32.18.8

Fr 钫 fāng Francium 2.8.18.32.18.8.1
Ra 镭 léi Radium 2.8.18.32.18.8.2
Ac 锕 ā Actinium 2.8.18.32.18.9.2
Th 钍 tǔ Thorium 2.8.18.32.18.10.2
Pa 镤 pú Protactinium 2.8.18.32.20.9.2
U 铀 yóu Uranium 2.8.18.32.21.9.2
Np 镎 ná Neptunium 2.8.18.32.22.9.2
Pu 钚 bù Plutonium 2.8.18.32.24.8.2
Am 镅 méi Americium 2.8.18.32.25.8.2
Cm 锔 jū Curium 2.8.18.32.25.9.2
Bk 锫 péi Berkelium 2.8.18.32.27.8.2
Cf 锎 kāi Californium 2.8.18.32.28.8.2
Es 锿 āi Einsteinium 2.8.18.32.29.8.2
Fm 镄 fèi Fermium 2.8.18.32.30.8.2
Md 钔 mén Mendelevium 2.8.18.32.31.8.2
No 锘 nuò Nobelium 2.8.18.32.32.8.2
Lr 铹 láo Lawrencium 2.8.18.32.32.8.3
Rf 𬬻 lú Rutherfordium 2.8.18.32.32.10.2
Db 𬭊 dù Dubnium 2.8.18.32.32.11.2
Sg 𬭳 xǐ Seaborgium 2.8.18.32.32.12.2
Bh 𬭛 bō Bohrium 2.8.18.32.32.13.2
Hs 𬭶 hēi Hassium 2.8.18.32.32.14.2
Mt 鿏 mài Meitnerium 2.8.18.32.32.15.2
Ds 𫟼 dá Darmstadtium 2.8.18.32.32.17.1
Rg 𬬭 lún Roentgenium 2.8.18.32.32.18.1
Cn 鿔 gē Copernicium 2.8.18.32.32.18.2
Nh 鿭 nǐ Nihonium 2.8.18.32.32.18.3
Fl 𫓧 fū Flerovium 2.8.18.32.32.18.4
Mc 镆 mò Moscovium 2.8.18.32.32.18.5
Lv 𫟷 lì Livermorium 2.8.18.32.32.18.6
Ts 鿬 tián Tennessine 2.8.18.32.32.18.7
Og 鿫 ào Oganesson 2.8.18.32.32.18.8`;

// One-based periods and groups. Detached rows have a series, no assigned group.
function address(z) {
  const ends=[0,2,10,18,36,54,86,118];
  const period=ends.findIndex(end=>z<=end);
  const n=z-ends[period-1];
  if (period>=6 && n>=3 && n<=17)
    return {period,group:null,row:period+2,column:n+1};
  const group=n===1 || n===2 && period>1?n:18+z-ends[period];
  return {period,group,row:period,column:group};
}

export const table=rows.trim().split(/\n+/).map((entry,i)=>{
  const [symbol,zh,pinyin,en,counts]=entry.split(' ');
  return {z:i+1,symbol,zh,pinyin,en,shells:counts.split('.').map(Number),...address(i+1)};
});

export function peers(atom) {
  return table.filter(other=>atom.group ? other.group===atom.group : other.row===atom.row);
}

export function neighbors(z) {
  const start=Math.min(Math.max(z-3,0),table.length-5);
  return table.slice(start,start+5);
}
