import * as T from '../../shared/three/three.module.js'

export function readRGBE(bytes) {
  let index=0
  function byte() {
    if (index>=bytes.length) throw Error('Truncated HDR image')
    return bytes[index++]
  }
  function line() {
    const begin=index
    while(byte()!==10) {}
    return new TextDecoder().decode(bytes.subarray(begin,index-1)).trim()
  }
  if (!/^#\?(RADIANCE|RGBE)/.test(line())) throw Error('Invalid HDR header')
  while(line()) {}
  const [,h,w]=line().match(/^-Y (\d+) \+X (\d+)$/).map(Number)
  const row=new Uint8Array(4*w), pixels=new Uint16Array(4*w*h)
  for(let y=0;y<h;y++) {
    if(w>=8 && bytes[index]===2 && bytes[index+1]===2 && (bytes[index+2]<<8|bytes[index+3])===w) {
      index+=4
      for(let c=0;c<4;c++) for(let x=0;x<w;) {
        const code=byte(), count=code>128 ? code-128 : code
        if(!count || x+count>w) throw Error('Invalid HDR run')
        const repeated=code>128 ? byte() : null
        for(let i=0;i<count;i++) row[4*(x++)+c]=repeated ?? byte()
      }
    } else for(let i=0;i<row.length;i++) row[i]=byte()
    for(let x=0;x<w;x++) {
      const k=4*x, dst=4*((h-1-y)*w+x)
      const scale=row[k+3] ? 2**(row[k+3]-136) : 0
      for(let c=0;c<3;c++) pixels[dst+c]=T.DataUtils.toHalfFloat(Math.min(65504,row[k+c]*scale))
      pixels[dst+3]=T.DataUtils.toHalfFloat(1)
    }
  }
  const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.needsUpdate=true
  return tex
}
