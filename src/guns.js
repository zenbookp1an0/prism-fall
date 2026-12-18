import {pen,surface} from './pixel.js'

export const guns=[
  {name:'棱镜音叉炮',price:0,colors:['#bfffff','#22efff','#3585ff','#7358f3','#322899']},
  {name:'过载电吉他加农炮',price:160,colors:['#fff6ba','#ffbb36','#f04727','#da245c','#61143c']},
  {name:'管风琴激光双管炮',price:320,colors:['#ffffd5','#ffdf65','#ed962f','#8f56df','#582876']},
  {name:'黑曜石共振重炮',price:480,colors:['#ffd9ff','#ed62ff','#993cfe','#6025b2','#231354']}
]

// Local (u,v) frame tapers towards the muzzle. Both cannons share one silhouette.
function sprite(model) {
  const p=pen(surface(120,137))
  const [white,neon,blue,purple,shadow]=guns[model].colors
  const ink='#040824',steel='#303365',pale=model===3?'#847aa9':'#ddeaff',rim='#829eda'
  const xy=(u,v)=>[80-.66*v+u*(.68+.005*v),26+v+u*(.42+.003*v)]
  function panel(color,...a) {
    const pts=[]
    for(let i=0;i<a.length;i+=2) pts.push(...xy(a[i],a[i+1]))
    p.poly(pts,color)
  }
  function strip(u,v,a,b,color) {
    p.line(...xy(u,v),...xy(a,b),color)
  }
  function band(x,y,w,h,c) {panel(c,x,y,x+w,y,x+w,y+h,x,y+h)}
  function collar(y,w,h) {
    panel(ink,-w+4,y,-w+10,y-4,w-10,y-4,w,y+1,w,y+h,w-6,y+h+4,-w+2,y+h+4,-w,y+5)
    band(-w+2,y,w+4,h,steel)
    band(5,y,w-8,h,'#141843')
    band(-w+5,y,w,h*.4,rim)
    band(-w+5,y,w,1,pale)
    band(-w+4,y+h-2,w+6,2,blue)
    band(w-8,y,4,h,shadow)
    strip(w-3,y+1,w-3,y+h-1,neon)
  }
  const barrels=model===2?[-16,0,16]:model===3?[-19,-7,7,19]:[-12,12]
  for(const x of barrels){
    const y=(model===2 && x===0)?-16:-7
    const w=model===3?6:8
    band(x-w,y,2*w,51,ink)
    band(x-w+2,y+2,w,45,blue)
    band(x-w+3,y+2,3,44,neon)
    band(x-w+2,y+1,w*2-4,3,white)
    band(x+2,y+4,w-3,43,shadow)
    for(const v of [y+6,y+10]) band(x-w,v,w*2,2,steel)
    strip(x+w-1,y+3,x+w-1,32,blue)
    p.star(...xy(x-3,y+1),2,white)
  }
  collar(18,24,8)
  band(-22,28,46,64,ink)
  band(-19,29,30,59,shadow)
  band(-15,29,21,57,blue)
  band(-12,29,14,57,neon)
  band(-8,29,6,56,white)
  band(11,29,10,54,purple)
  for(let i=0;i<4;i++){
    panel(steel,5,28+i*5,20,30+i*5,20,33+i*5,5,31+i*5)
    strip(8,28+i*5,16,29+i*5,neon)
  }
  panel(ink,-29,27,-18,23,-14,29,-14,67,-32,76)
  panel(pale,-28,29,-20,25,-17,31,-19,52,-29,62)
  panel(rim,-28,33,-24,34,-23,53,-29,62)
  strip(-29,31,-29,62,neon)
  if(model===1){
    panel(ink,-30,64,-42,17,-17,55,15,55,40,11,35,67)
    panel(blue,-31,62,-39,26,-11,58,20,58,37,21,30,66)
    for(let i=-2;i<3;i++) strip(i*3,23,i*4,64,white)
  }
  collar(54,31,10)
  band(-27,64,54,76,ink)
  band(-21,66,34,65,purple)
  band(-19,67,29,61,blue)
  band(-16,67,19,63,neon)
  band(-13,67,6,60,white)
  panel(ink,12,66,24,61,33,65,38,94,25,125,8,118)
  panel(shadow,19,67,25,65,31,68,34,92,24,117,12,112)
  panel(purple,15,74,25,65,28,68,26,99,14,111)
  panel(pale,12,71,22,65,25,66,13,81,4,88)
  strip(30,67,34,93,blue)
  for(let i=0;i<4;i++) {
    panel(ink,14,84+i*6,25,75+i*6,25,79+i*6,14,89+i*6)
    strip(16,84+i*6,23,79+i*6,neon)
  }
  panel(ink,-35,67,-24,61,-15,65,-17,123,-41,119)
  panel(steel,-34,69,-24,64,-20,67,-20,111,-32,111)
  band(-26,68,5,42,blue)
  collar(100,34,12)
  if(model===3) for(const x of [2,17,24,-20]) {
    for(let i=0;i<6;i++) strip(x+(i%2)*5,64+i*7,x+5-(i%2)*5,71+i*7,white)
  }
  return p.ctx.canvas
}
const sprites=guns.map((_,i)=>sprite(i))
export function cannon(p,side,model,kick,charge,tier,t) {
  const {ctx}=p
  ctx.save()
  if(side) {ctx.translate(270,0); ctx.scale(-1,1)}
  const y=Math.round(225+kick*12+Math.sin(2*t+side)*1.5)
  const x=Math.round(-3-kick*8)
  const c=guns[model].colors
  p.light(x+71,y+47,49,c[1]+(tier?'66':'22'))
  ctx.drawImage(sprites[model],x,y)
  const u=x+83,v=y+20
  p.light(u,v,14+charge*19,charge?'#ffbf48bd':c[1]+'70')
  if(kick>.15) {
    const r=kick*18
    p.poly([u-9,v+6,u+r,v-r*2,u+7,v+7,u-r,v-r,u+13,v+4],c[0])
    p.star(u,v,6,'#ffffff')
    p.light(u,v,25,'#ffffffb0')
  }
  if(tier===2||model===1||charge>.1){
    for(let j=0;j<10;j++) {
      const dx=i=>u-i*6+6*Math.sin(i*7+t*45)
      p.line(dx(j),v+j*9,dx(j+1),v+(j+1)*9,c[0])
    }
  }
  ctx.restore()
  return [side?270-u:u,v]
}
