// Drawing primitives shared by the flat experiments. Positions use CSS pixels.
export {tau} from './chemistry-core.js';
export const ink='#29251f', jade='#245e52', brass='#875729', paper='#fffdf8';
export const sans='"PingFang SC","Noto Sans CJK SC","Microsoft YaHei","Lucca Han",system-ui,sans-serif';

function paint(c,fill,stroke,width) {
  if (fill) { c.fillStyle=fill; c.fill(); }
  if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
}

export function ellipse(c,x,y,rx,ry,fill,stroke=null,width=1) {
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  paint(c,fill,stroke,width);
}

export function disc(c,x,y,r,fill,stroke=null,width=1) {
  ellipse(c,x,y,r,r,fill,stroke,width);
}

export function box(c,x,y,w,h,radius,fill,stroke=null,width=1) {
  c.beginPath();
  c.roundRect(x,y,w,h,radius);
  paint(c,fill,stroke,width);
}

export function line(c,x1,y1,x2,y2,stroke,width=1) {
  c.beginPath();
  c.moveTo(x1,y1);
  c.lineTo(x2,y2);
  paint(c,null,stroke,width);
}

export function label(c,text,x,y,color=ink,size=16,weight=600,align='center') {
  c.font=weight+' '+size+'px '+sans;
  c.textBaseline='middle';
  c.textAlign=align;
  c.fillStyle=color;
  c.fillText(text,x,y);
}
