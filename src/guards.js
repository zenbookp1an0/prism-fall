import {surface,pen,clamp} from './pixel.js'

// The helmet, armour and rifle are separate so they can recoil and fly apart.
const metal={k:'#080920',d:'#222350',b:'#4f558c',v:'#929bcd',i:'#c6e4ff',w:'#fffdf6',
  r:'#eb204e',o:'#ff7336',y:'#fff096'}
function sprite(rows) {
  const c=surface(rows[0].length*2,rows.length*2)
  const {box}=pen(c)
  rows.forEach((row,y)=>[...row].forEach((s,x)=>{
    if(metal[s])box(2*x,2*y,2,2,metal[s])
  }))
  return c.canvas
}
const helmet=sprite([
  '...kkkkkk...',
  '..kwwiiivk..',
  '.kwiivvbibk.',
  '.kiibdddvvk.',
  'kbbkkkkkkkkk',
  'kvdkryyyorkk',
  '.kbddkrkkbk.',
  '..kvbkkdbk..',
  '...kkkkkk...'
])
const suit=sprite([
  '..kkkkkkkkk...',
  '.kwiibkbbvik..',
  'kwibdkkdkiivk.',
  'kvrkbiivbkbbk.',
  'kbbkdvvbdkrbk.',
  '.kddkdddkddk..',
  '..kkbbybbkk...',
  '..kbbkkkbbk...',
  '.kivbk.kbvik..',
  '.kbdk...kdbk..',
  'kbbdk...kdbbk.',
  'kkkkk...kkkkk.'
])
const rifle=sprite([
  '....kkkkk..........',
  '...kbviyk....kk....',
  '...kkkkkkkkkkkk.kk.',
  'kkkwiivvvvibkdbkvbk',
  'kvkbddorkddkkkkkkrk',
  'kdkkkbbkkkbbkdkkkrk',
  '.kkbikkdkkiik..kbvk',
  '...kbk.kdkbk....kk.',
  '....k..kkk.........'
])

export function guard(p,x,y,main,aim,stun=0,rise=1) {
  const {ctx,box,line}=p
  const d=x<135?1:-1
  // Glass ledge anchored into the front wall, including at narrow upper tiers.
  const inner=x+35*d
  p.poly([x-19*d,y+18,inner,y+18,inner,y+24,x-15*d,y+24], '#151638')
  line(x-d*13,y+24,inner,y+34,'#232968')
  line(x-d*13,y+25,inner,y+35,'#7984bf')
  line(x-d*18,y+18,inner,y+18,'#ffffff')
  line(x-d*18,y+19,inner,y+19,main)
  for(let j=-12;j<28;j+=7)box(x+j*d,y+21,3,1,main)
  const crouch=Math.round((1-aim)*4)
  ctx.save()
  if(rise<1){
    ctx.beginPath()
    ctx.rect(x-30,y-22,60,40)
    ctx.clip()
  }
  ctx.translate(x,y+Math.round((1-rise)*35))
  ctx.scale(d,1)
  ctx.drawImage(suit,-14,-6)
  ctx.drawImage(helmet,-11,-19+crouch-stun)
  ctx.drawImage(rifle,-11-stun,-7+crouch)
  ctx.restore()
  if(rise<1)return
  p.light(x+3*d,y-9+crouch-stun,8,'#ff264b81')
  if(aim>.4 && !stun)p.light(x+26*d,y+2,3+6*aim,'#ff402cb8')
}

export function shatter(p,x,y,age) {
  if(age>.31)return
  const {ctx}=p
  const d=x<135?1:-1
  const k=age/.31
  ctx.save()
  ctx.globalAlpha=clamp(1.22-k*1.4)
  function part(sprite,u,v,spin){
    ctx.save()
    ctx.translate(Math.round(x+u*d*k),Math.round(y+v*k+42*k*k))
    ctx.rotate(spin*d*k)
    ctx.scale(d*(1-k*.6),1-k*.6)
    ctx.drawImage(sprite,-sprite.width/2,-sprite.height/2)
    ctx.restore()
  }
  part(helmet,-50,-87,-4)
  part(suit,12,21,3)
  part(rifle,56,-47,6)
  ctx.restore()
  if(age<.085){
    const r=5+age*300
    for(const s of [-1,1]){
      p.line(x-r,y+s*r,x+r,y-s*r,'#ff4b79')
      p.line(x-r,y+s*r-1,x+r,y-s*r-1,'#fffad3')
    }
  }
}

export function counterfire(p,x,y,age) {
  const k=clamp(age/.15)
  const u=x+(x<135?26:-26),v=y+2
  if(age<.075) {
    p.star(u,v,10,'#ffffc5')
    p.light(u,v,24,'#ff633adc')
  }
  if(k<1){
    const a=k*k,b=Math.max(0,a-.32)
    const dx=(135-u)*1.42,dy=208
    for(let i=-2;i<=2;i++)p.line(u+dx*b+i,v+dy*b,u+dx*a+i,v+dy*a,i?'#ff324e':'#fff6ac')
    p.light(u+dx*a,v+dy*a,9+21*k,'#ff405cb4')
  } else {
    p.ctx.globalAlpha=clamp(1-(age-.15)/.19)
    p.box(0,335,270,145,p.ramp(335,145,['#ff114400','#fe1b4698']))
    for(const d of [-1,1])p.poly([135+d*136,210,135+d*118,406,135+d*136,480],'#ff5968')
    p.ctx.globalAlpha=1
  }
}
