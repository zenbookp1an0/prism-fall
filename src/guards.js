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

export function guard(p,[x,y,s],aim,stun=0,rise=1,run=1) {
  const {ctx}=p,d=x<135?1:-1
  const crouch=Math.round((1-aim)*4)
  const step=run<1?Math.sin(run*2*Math.PI):0
  const bob=Math.round(2*Math.abs(step)),swing=Math.round(3*step)
  ctx.save()
  // Helmet visor is the aim point. The boots meet the projected roof at y+27s.
  ctx.translate(Math.round(x),Math.round(y+27*s))
  ctx.scale(d*s,s)
  ctx.fillStyle='#030622bf'
  ctx.beginPath()
  ctx.ellipse(0,0,15,3,0,0,Math.PI*2)
  ctx.fill()
  if(rise<1){
    ctx.beginPath()
    ctx.rect(-30,-42,60,42)
    ctx.clip()
  }
  ctx.translate(0,-18+Math.round((1-rise)*35))
  if(run<1){
    // Lift one boot while the other travels back along the roof.
    const reach=Math.round(7*Math.cos(run*2*Math.PI))
    for(const side of [-1,1]){
      const lift=Math.round(5*Math.max(0,-side*step))
      ctx.drawImage(suit,side<0?0:14,14,12,10,side*reach-6-lift,6-lift,12,12)
    }
    ctx.translate(0,-bob)
    ctx.drawImage(suit,0,0,28,14,-14,-6,28,14)
  }else ctx.drawImage(suit,-14,-6)
  ctx.drawImage(helmet,-11,-19+crouch-stun)
  // Foreshorten the barrel as it turns towards the player.
  if(run<1)ctx.translate(swing,-2)
  ctx.drawImage(rifle,-11-stun,-7+crouch,Math.round(36-13*aim),16)
  if(aim>.55){
    ctx.fillStyle='#14102a'
    ctx.fillRect(7-stun,-2,9,9)
    ctx.fillStyle='#929bcd'
    ctx.fillRect(8-stun,-1,7,7)
    ctx.fillStyle='#3d1936'
    ctx.fillRect(9-stun,0,5,5)
    ctx.fillStyle='#ff403e'
    ctx.fillRect(10-stun,1,3,3)
  }
  ctx.restore()
  if(rise<1)return
  p.light(x+3*d*s,y+(crouch-stun-bob)*s,7,'#ff264b81')
  if(aim>.55 && !stun)p.light(x+(11+swing)*d*s,y+(11-bob-(run<1?2:0))*s,3+6*aim,'#ff402cb8')
  return [x,y+(crouch-stun-bob)*s]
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

export function counterfire(p,[x,y,s],age) {
  const k=clamp(age/.15)
  const u=x+(x<135?11:-11)*s,v=y+11*s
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
