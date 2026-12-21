export const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v))
export const mix = (a,b,t) => a+(b-a)*t
export function smooth(t) {
  t = clamp(t)
  return t*t*(3-2*t)
}
export function random(seed) {
  return () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)
}

export function surface(w=270,h=480) {
  const canvas = document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas.getContext('2d')
}

export function pen(ctx) {
  ctx.imageSmoothingEnabled=false
  function box(x,y,w,h,color) {
    ctx.fillStyle=color
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  const {width,height}=ctx.canvas
  function line(x,y,u,v,color) {
    if((x<0&&u<0)||(x>width&&u>width)||(y<0&&v<0)||(y>height&&v>height))return
    x=Math.round(x); y=Math.round(y); u=Math.round(u); v=Math.round(v)
    const dx=u-x, dy=v-y, n=Math.max(Math.abs(dx),Math.abs(dy))
    ctx.fillStyle=color
    if(!dx || !dy) return ctx.fillRect(Math.min(x,u), Math.min(y,v),Math.abs(dx)+1,Math.abs(dy)+1)
    // Emit long near-horizontal/vertical edges as pixel runs.
    if(n>5 && Math.abs(dy)<n*.4){
      let a=x
      const sign=Math.sign(dx)
      for(let j=0;j<=Math.abs(dy);j++){
        const b=j===Math.abs(dy)?u+sign:x+sign*Math.round(n*(j+.5)/Math.abs(dy))
        ctx.fillRect(a+(dx<0?1:0),y+j*Math.sign(dy),b-a,1)
        a=b
      }
      return
    }
    if(n>5 && Math.abs(dx)<n*.4){
      let a=y
      const sign=Math.sign(dy)
      for(let j=0;j<=Math.abs(dx);j++){
        const b=j===Math.abs(dx)?v+sign:y+sign*Math.round(n*(j+.5)/Math.abs(dx))
        ctx.fillRect(x+j*Math.sign(dx),a+(dy<0?1:0),1,b-a)
        a=b
      }
      return
    }
    for(let i=0;i<=n;i++)ctx.fillRect(Math.round(x+dx*i/n),Math.round(y+dy*i/n),1,1)
  }
  function poly(points,color) {
    ctx.fillStyle=color
    ctx.beginPath()
    for(let i=0;i<points.length;i+=2) ctx.lineTo(Math.round(points[i]),Math.round(points[i+1]))
    ctx.closePath()
    ctx.fill()
  }
  function light(x,y,r,color) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle=g
    ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  function star(x,y,size,color='#ffffff') {
    box(x-size,y,2*size+1,1,color); box(x,y-size,1,2*size+1,color)
    box(x,y,1,1,'#ffffff')
  }
  function ramp(y,h,colors) {
    const g=ctx.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  return {ctx,box,line,poly,light,star,ramp}
}

// Small bitmap lettering stays on the same grid as the glass.
const glyphs={
  A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
  E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
  I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
  M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',
  Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
  U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',
  Y:'11110a04040404',Z:'1f01020408101f','!':'04040404040004','/':'01010204081010',
  0:'0e11131519110e',1:'040c040404040e',2:'1e01010e10101f',3:'1e01010e01011e',
  4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',
  8:'0e11110e11110e',9:'0e11110f01010e','%':'19190204081313','♭':'0808080e090a0c',
  '.':'00000000000606','+':'0004041f040400','-':'0000001f000000'
}
export function letters(p,text,x,y,color='#ffffff',size=1,gap=1,slant=0) {
  const s=String(text)
  x-=Math.floor(((5*size+gap)*s.length-gap)/2)
  for(const char of s) {
    const rows=glyphs[char]
    if(rows) for(let j=0;j<7;j++){
      const bits=parseInt(rows.slice(j*2,j*2+2),16)
      for(let i=0;i<5;i++) if(bits & (16>>i))
        p.box(x+i*size+(3-j)*slant,y+j*size,size,size,color)
    }
    x+=size*5+gap
  }
}
export function jewel(p,x,y,w,h,c) {
  p.poly([x-w,y,x+1,y-h,x+w,y-1,x-1,y+h],c[1])
  p.poly([x-w,y,x+1,y-h,x,y+1],c[0])
  p.poly([x,y+1,x+w,y-1,x-1,y+h],c[2])
  p.line(x-w,y,x+1,y-h,'#e8ffff')
  p.line(x,y,x+w-1,y-1,c[0])
}
const prepare={color:'#ffe034',radius:23}
const approach={color:'#ff801b',radius:18}
const lock={color:'#ff2438',radius:13}
export const cueStep=(wait,ready)=>ready?lock:wait<=.24?approach:prepare
export const cueColor=(wait,ready)=>cueStep(wait,ready).color
export const ice=['#caffff','#12dffc','#3570ff']
export const rose=['#ffdafa','#ff62cf','#982cfb']

export function logo() {
  const c=surface(270,114), p=pen(c)
  const {box,line,star,light}=p
  light(135,63,75,'#593bffa0')
  for(const d of [-1,1]) {
    const a=d<0?ice:rose
    for(const [x,y,l] of [[61,55,23],[64,75,12],[68,68,38],[43,85,17],[86,89,28]]) {
      line(135+d*x,y,135+d*(x+l),y-2,a[2])
      box(135+d*x,y,3*d,2,a[1])
    }
    jewel(p,135+d*87,d<0?58:73,5,9,a)
    jewel(p,135+d*105,d<0?77:45,3,5,a)
    jewel(p,135+d*70,40,2,4,a)
    star(135+d*99,91,2,a[0])
    star(135+d*78,49,2)
  }
  const mask=surface(70,27)
  const q=pen(mask)
  const b=(x,y,w,h)=>q.box(x,y,w,h,'#fff')
  const f=(...xy)=>q.poly(xy,'#fff')
  // 碎
  b(2,3,11,3); f(5,5,10,5,4,15,0,17)
  b(3,11,9,3); b(3,12,3,12); b(9,12,3,10); b(4,20,8,3)
  b(14,4,18,3); f(20,0,25,0,26,5,21,5)
  for(let x of [16,25]){
    f(x,8,x+4,8,x+2,13,x-4,16,x-3,13)
    f(x+2,10,x+6,13,x+6,16,x+1,14)
  }
  b(12,17,21,3); b(21,15,4,12)
  // 奏
  b(39,3,26,3); b(41,7,22,2); b(36,10,32,3)
  f(50,0,55,0,51,12,43,18,34,20,41,15,47,9)
  f(57,11,62,11,65,15,70,18,62,18,56,14)
  b(46,14,12,2); b(41,18,22,3); b(50,15,4,5)
  f(50,20,55,20,51,24,44,26,36,27,43,24)
  f(51,20,56,20,62,23,68,27,59,26,53,24)
  const data=mask.getImageData(0,0,70,27).data
  function paint(dx,dy,color,pad=0) {
    for(let y=0;y<27;y++) for(let x=0;x<70;x++) if(data[(y*70+x)*4+3]>110){
      const shade=y<11?'#ffffff':y<14?'#d7fbff':y<18?'#90edff':y<22?'#58d2ff':'#3cb2ff'
      box(71+2*x-Math.floor(y*.43)+dx-pad,35+2*y+dy-pad,2+pad*2,2+pad*2,color||shade)
    }
  }
  paint(0,4,'#100c3e',3); paint(2,3,'#ff50cf',1); paint(-2,2,'#00bbff',1)
  paint(0,2,'#192385',1); paint(0,0)
  star(112,35,4); star(184,57,3); star(84,81,2)
  for(let i=0;i<3;i++){
    box(65+i*5,99,3,4,ice[2-i]); box(202-i*5,99,3,4,rose[2-i])
  }
  letters(p,'PRISM FALL',135,98,'#eefaff',1,6)
  return c.canvas
}
