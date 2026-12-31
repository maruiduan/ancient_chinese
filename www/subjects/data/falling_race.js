// Apollo 15 demonstration, 1971. The experiment below uses its own test masses.
// https://science.nasa.gov/image-article/apod-2011-november-1-hammer-versus-feather-on-the-moon/
export default {
  id:'falling_race', room:'mechanics', renderer:'flat',
  name:{zh:'羽毛和锤子', en:'Feather and hammer'},
  question:{zh:'重重的锤子，一定比羽毛先落地吗？', en:'Will the heavy hammer always land first?'},
  tryPrompt:{zh:'点“一起落下”，谁先到地面？', en:'Tap Drop both. Which lands first?'},
  answer:{
    zh:'空气挡着它们，轻轻的羽毛受的影响更大，落得慢。抽走空气，再从同样高的地方一起松手，它们就一起落地了！月球的引力小，比起地球上抽走空气的那次，它们都要落得久一点。',
    en:'Air holds the light feather back much more than the hammer. Take away the air and let go of both at the same height. They land together! With weaker gravity on the Moon, both take longer than in a vacuum on Earth.'
  },
  parentNote:{
    zh:'伽利略发现，没有空气阻力时，轻重不同的物体下落的加速度相同。1971 年，阿波罗 15 号宇航员在月球上做了这个实验。地球和月球表面重力加速度分别约为 9.8 m/s² 和 1.62 m/s²。这里用 1 克和 1 千克做示例，假设两者在空气中同速时阻力相等，阻力与速度的平方成正比。物体放大显示，每隔 0.1 秒留一个点。慢放不改变计时。',
    en:'Galileo found that without air drag, objects of different masses fall with the same acceleration. An Apollo 15 astronaut tried this on the Moon in 1971. Surface gravity is about 9.8 m/s² on Earth and 1.62 m/s² on the Moon. Our example uses 1 g and 1 kg, with equal drag at equal speed in air. Drag grows as speed squared. Objects are enlarged. Dots mark 0.1 s intervals. Slow motion leaves the timers in experiment time.'
  },
  homeLab:{
    adultNeeded:false,
    title:{zh:'两张纸的比赛', en:'A paper race'},
    steps:{
      zh:'找两张一样的纸，把一张揉成团。从胸前一样高的地方同时松手。把另一张也揉成团，再比一次。',
      en:'Take two identical sheets of paper. Crumple one into a ball. Drop them together from chest height. Crumple the other one too and try again.'
    }
  },
  controls:[
    {key:'air', type:'button', value:true, label:{zh:'地球有空气', en:'In air'}},
    {key:'vacuum', type:'button', value:false, label:{zh:'地球真空', en:'Vacuum'}},
    {key:'moon', type:'button', value:false, label:{zh:'月球', en:'Moon'}},
    {key:'height', type:'range', min:40, max:200, value:160, unit:' cm', label:{zh:'高度', en:'Height'}},
    {key:'drop', type:'button', label:{zh:'一起落下', en:'Drop both'}},
    {key:'slow', type:'button', value:false, label:{zh:'慢放 ½', en:'Half speed'}}
  ]
}
