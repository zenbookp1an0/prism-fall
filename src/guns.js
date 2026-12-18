import {clamp,mix,smooth} from './pixel.js'
import {material,part,beginModel,drawPart,composite} from './mesh.js'
import {notes} from './game.js'

export const guns=[
  {name:'极光棱镜',price:0,colors:['#cbffff','#18efff','#2687ff','#705afa','#29357c']},
  {name:'熔火电弦',price:160,colors:['#fff6ba','#ffbb36','#f04727','#da245c','#61143c']},
  {name:'鎏金圣堂',price:320,colors:['#ffffd5','#ffdf65','#ed962f','#8f56df','#582876']},
  {name:'黑曜共振',price:480,colors:['#ffd9ff','#ed62ff','#993cfe','#6025b2','#231354']}
]
const ink=material('#121730'),carbon=material('#283454'),slate=material('#63729b')
const steel=material('#b3ccdd'),brass=material('#ff9e39'),amber=material('#ffde6c',true)
const hot=material('#fff9d0',true),pink=material('#ff49ae',true)
const {sin,cos,PI}=Math

// Positions are local to the breech. The +Z axis runs towards the muzzle.
function rifle(parts,s) {
  const {plate,trim,light,arc}=s
  const body=parts('frame',[0,0,0])
  body.box(0,1,-48,21,24,88,ink,4)
  body.box(0,4,-62,22,27,18,carbon,4)
  body.box(0,2,-49,23,26,4,light,4)
  body.box(0,1,-45,24,26,11,slate,4)
  body.box(0,17,-24,13,22,16,ink,2)
  body.box(0,31,-27,14,19,16,carbon,2)
  body.box(0,21,-12,6,2,20,ink)
  body.box(0,15,-7,3,6,3,steel)
  body.box(0,0,-32,24,24,32,carbon,4)
  body.box(0,3,-40,18,20,9,trim,4)
  body.box(0,11,4,18,10,28,slate,2)
  body.box(0,16,4,17,3,28,ink)
  body.box(0,0,36,15,15,46,carbon,3)
  body.tube(0,0,78,4,29,slate)
  body.box(0,-12,-36,8,2,80,slate)
  for(let i=0;i<16;i++)body.box(0,-13,-34+i*5,10,2,3,ink)
  const barrel=parts('brake',[-16,2,46])
  barrel.tube(0,0,80,6,18,ink)
  barrel.tube(0,0,91,6.6,2,light)
  barrel.tube(0,0,96,7.6,20,carbon,8)
  barrel.tube(0,0,96,7.8,2,steel,8)
  for(let i=0;i<3;i++)barrel.tube(0,0,102+i*4,8.5,2,ink,8)
  barrel.tube(0,0,114,7.9,2,arc)
  barrel.tube(0,0,116,8.5,3,ink)
  for(let i=0;i<3;i++)barrel.box(-7.4,-2,101+i*4,2,4,2,steel)
  barrel.box(0,-7,96,5,3,17,carbon)
  barrel.box(0,-8,99,1,2,13,light)
  const shell=parts('shroud',[6,-19,22])
  shell.box(0,0,35,20,22,45,plate,4)
  shell.box(0,0,78,21,22,5,trim,4)
  shell.box(0,0,81,21,22,2,ink,4)
  shell.box(0,-11,45,8,3,31,carbon)
  for(let i=0;i<7;i++)shell.box(0,-13,45+i*4,9,2,2,slate)
  shell.box(0,-15,73,3,7,3,ink)
  shell.box(0,-19,73,2,2,3,light)
  for(const d of [-1,1]){
    const side=parts('fin',[d*29,-5,4])
    side.box(d*10,0,-26,5,22,57,plate,2)
    side.box(d*11,1,-23,5,12,20,trim,1)
    side.box(d*13,-2,0,2,10,25,ink,1)
    side.box(d*14,-4,3,1,2,19,light)
    side.box(d*14,0,3,1,2,12,slate)
    side.box(d*11,1,37,3,10,36,ink,1)
    for(let i=0;i<5;i++)side.box(d*12,1,40+i*6,2,6,3,i%3?arc:light)
    side.box(d*9,0,30,5,24,4,trim,1)
    side.box(d*12,-6,39,1,1.8,32,trim)
    side.box(d*13,8,0,1,2,26,slate)
    side.box(d*12,-7,-26,1.5,1.5,52,slate)
    side.box(d*14,2,-24,2,14,22,ink,1)
    side.box(d*15,1,-23,1,10,19,trim)
    side.box(d*15,-5,-23,1,1,19,light)
    for(let j=0;j<3;j++){
      side.box(d*10,-6,74+j*3,3,3,1,ink)
      side.box(d*12,2,-39+j*3,2,13,1,steel)
    }
    for(const z of [-25,26]) {
      side.box(d*13,0,z,2,18,3,carbon,1)
      for(const y of [-6,6])side.box(d*14,y,z,1.5,2,2,steel)
    }
    side.box(d*9,-10,-29,5,3,20,slate,1)
    side.tube(d*9,-10,-30,1.8,2,brass,8)
    for(let i=0;i<3;i++)side.box(d*16,1,-20+i*5,1,6,2,i===2?amber:light)
  }
  const sight=parts('optic',[0,-34,-6])
  sight.box(0,-15,-9,22,5,25,ink,1)
  sight.box(0,-18,-9,19,3,18,slate)
  for(const d of [-1,1]) {
    sight.box(d*9,-26,-7,4,16,11,carbon,1)
    sight.box(d*9,-25,-8,2,10,2,slate)
    sight.box(d*9,-22,-9,2,3,1,light)
  }
  sight.box(0,-34,-7,19,4,11,steel,1)
  sight.box(0,-34,-8,16,2,2,ink)
  sight.box(0,-26,-6,2,2,1,pink)
  sight.box(-11,-27,-5,1,5,7,slate)
  sight.box(-11,-28,-5,1,1.5,7,light)
  sight.box(-12,-19,-4,5,5,8,brass,1)
  const mag=parts('mag',[-11,32,7])
  mag.box(0,28,8,13,27,20,ink,2)
  mag.box(0,33,11,14,19,20,carbon,2)
  mag.box(0,42,13,14,12,20,trim,2)
  mag.box(0,47,13,16,4,21,ink,1)
  for(let i=0;i<4;i++)mag.box(0,22+i*5,7+i,8,2,2,light)
  for(let i=0;i<3;i++){
    mag.box(-7,31,12+i*6,1.8,19,4,ink)
    mag.box(-8,31,13+i*6,1,15,2,light)
  }
  mag.box(-7,42,13,2,3,20,brass)
  mag.box(0,48,13,17,2,21,slate)
}

function cannon(parts,s) {
  const {plate,trim,light,arc}=s
  const body=parts('frame',[0,0,0])
  body.tube(0,0,-18,15,45,ink)
  body.box(0,26,-27,24,23,34,ink,5)
  body.box(0,34,-42,22,13,41,slate,3)
  body.box(0,39,-52,20,11,39,trim,3)
  body.box(0,40,-67,22,13,22,carbon,3)
  body.box(0,40,-57,23,14,3,light,3)
  for(let i=0;i<4;i++)body.box(-11,33,-38+i*6,2,8,3,ink)
  body.tube(0,0,10,18,16,slate)
  body.tube(0,0,21,15,57,arc)
  body.tube(0,0,71,16,14,ink)
  body.tube(0,0,83,14,3,hot)
  const core=parts('core',[17,10,-26])
  core.tube(0,0,-22,24,42,carbon,12)
  core.tube(0,0,-25,25,5,plate)
  core.tube(0,0,-28,22,4,ink)
  core.tube(0,0,-29,17,4,trim)
  core.tube(0,0,-30,14,3,light)
  core.tube(0,0,-32,11,3,ink)
  core.tube(0,0,-34,7,3,arc,6)
  core.tube(0,0,-35,4,2,hot,6)
  for(const z of [-19,-13,1,7]){
    core.tube(0,0,z,24.5,3,slate)
    core.tube(0,0,z+2,25,1,light)
  }
  for(let i=0;i<12;i++){
    const a=i*PI/6
    core.tube(19*cos(a),19*sin(a),-30,1.4,3,i%3?slate:brass,6)
  }
  for(let i=0;i<4;i++){
    const coil=parts('coil',[10*(i%2?1:-1),-20,10+i*6])
    coil.tube(0,0,24+i*14,19,7,ink)
    coil.tube(0,0,25+i*14,19.5,3,brass)
    coil.tube(0,0,29+i*14,18,3,light)
  }
  for(let i=0;i<4;i++){
    const arm=parts('arm',[0,-23,24])
    arm.angle=PI/4+i*PI/2
    arm.box(0,-22,-14,19,12,36,plate,3)
    arm.box(0,-26,-6,13,6,28,trim,2)
    arm.box(0,-28,0,7,3,18,light)
    arm.box(0,-28,-11,12,2,5,ink)
    arm.box(0,-29,-10,7,1,3,steel)
    for(let k=0;k<3;k++)arm.box(0,-30,2+k*5,9,2,2,carbon)
    arm.box(0,-21,80,17,15,4,ink,2)
    arm.box(0,-21,82,17.4,15.5,2,brass,2)
    arm.box(0,-27,64,10,4,13,carbon,1)
    arm.box(0,-29,65,4,1,10,light)
    arm.box(0,-22,57,18,15,2,slate,2)
    arm.box(0,-22,20,13,6,58,carbon,2)
    arm.box(0,-23,34,9,7,23,brass,1)
    for(let j=0;j<3;j++)arm.box(0,-27,36+j*7,10,2,3,ink)
    arm.box(0,-21,57,16,14,34,plate,3)
    arm.box(0,-22,55,17,15,5,trim,3)
    arm.box(0,-21,87,16,14,7,ink,3)
    arm.box(0,-21,94,12,11,3,light,2)
    for(const d of [-1,1]) arm.box(d*7,-20,26,2,3,61,light)
  }
}

function assemble(build,skin){
  const chunks=[]
  const [,a,b,c]=guns[skin].colors
  build((name,v)=>{
    const g=part(name,v)
    chunks.push(g)
    return g
  },{plate:material(skin===3?'#52517f':skin===2?'#ffe3ac':'#e6f6ff'),trim:material(c),
    light:material(build===cannon?(skin===3?'#ff72fd':'#ffad2e'):a,true),arc:material(b,true)})
  return chunks
}

const rigs=guns.map((_,i)=>[assemble(rifle,i),assemble(cannon,i)])
// Schedule the unlock between beats. The firing event never waits for the animation.
const swaps=notes.flatMap((n,i)=>{
  if(n.type!=='hold')return []
  const prev=notes[i-1].time
  return [[Math.max(n.time-.43,prev+.023),n.time+.075,1],[n.time+n.duration+.015,notes[i+1].time,0]]
})
export function weaponState(t) {
  const swap=swaps.findLast(v=>v[0]<=t)
  if(!swap)return {type:0,progress:1}
  const [start,end,to]=swap, progress=clamp((t-start)/(end-start))
  return {type:progress<.39?1-to:to,progress}
}
export function electric(p,x,y,u,v,t,c) {
  let a=x,b=y
  for(let j=1;j<=7;j++){
    const k=j/7, r=j===7?0:sin(t*74+j*31.9)*2.7
    const m=mix(x,u,k)+r,n=mix(y,v,k)-r
    p.line(a,b,m,n,c)
    a=m;b=n
  }
}
export function ring(p,x,y,r,color,ratio=1,start=0,end=2*PI) {
  const count=Math.max(8,Math.ceil((end-start)*r/3))
  let a=x+r*cos(start),b=y+r*sin(start)*ratio
  for(let i=1;i<=count;i++){
    const f=mix(start,end,i/count),u=x+r*cos(f),v=y+r*sin(f)*ratio
    p.line(a,b,u,v,color)
    a=u;b=v
  }
}

// Both gloves are depth-tested with the gun. Fingers wrap the handguard and
// pistol grip, while the supporting wrist can travel to the magazine well.
const glove=material('#485473'), pad=material('#8295af')
function hand(support) {
  const h=part('hand')
  h.box(0,5,-9,13,19,19,ink,3)
  h.box(0,5,-8,14,17,16,glove,3)
  h.box(-6,6,-7,5,13,15,carbon,2)
  h.box(-8,6,-5,2,7,10,slate,1)
  h.box(-9,7,-4,1,2,7,steel)
  for(let i=0;i<4;i++){
    const a=support?i*5-8:0, b=support?-2:i*5-5
    h.box(4,b,a-2,12,5,5,ink,1)
    h.box(2,b-1,a-2,9,4,4,pad,1)
    if(support){
      h.box(-4,-2,a-2,8,8,4.9,ink,2)
      h.box(-4,-3,a-2,7,6,3.5,pad,1)
      h.box(-7,-1,a-2,2,4,3.5,glove,1)
    }
    h.box(10,b+1,a-2,5,5,4,glove,1)
  }
  h.box(-2,1,-12,8,9,10,ink,2)
  h.box(-2,-2,-12,7,8,10,glove,2)
  h.box(-1,-5,-11,7,4,8,pad,1)
  h.box(0,15,-7,15,6,16,carbon,2)
  h.box(0,15,-8,15,2,17,brass,1)
  return h
}
const fore=hand(true),rearGrip=hand(false)
function sleeve(p,[x,y],end) {
  const {ctx,box,poly}=p
  const angle=Math.atan2(x-end,501-y)
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.rotate(angle)
  poly([-12,-5,12,-5,20,42,28,93,28,190,-29,190,-25,80,-19,47],'#070921')
  poly([-10,0,10,0,18,48,26,100,25,188,-25,188,-23,85,-17,46],'#222947')
  poly([-7,0,0,0,-4,55,-20,99,-15,46],'#404a6a')
  poly([8,13,15,47,20,89,12,63,5,30],'#101637')
  for(let j=0;j<3;j++){
    const v=28+j*19
    poly([-11,v,10,v+5,-6,v+5,-11,v+12],'#0c122f')
  }
  poly([-18,54,16,49,20,66,-20,72],'#0c1227')
  poly([-18,56,16,51,17,58,-19,64],'#3c4a68')
  box(-13,54,14,11,'#0b1024')
  box(-12,55,12,8,'#62738a')
  box(-10,57,8,5,'#171937')
  box(-12,2,24,17,'#0c1025')
  box(-11,3,22,12,'#404c6a')
  box(-9,6,17,7,'#151d38')
  box(-9,8,9,2,'#68e2ec')
  box(-11,18,22,2,'#965332')
  ctx.restore()
}

export function weapon(p,skin,t,aim,kick=0,load=-1,charge=0,pose=weaponState(t),view) {
  const swap=view?.reload
  const reload=load>=0 && load<swap?.duration
  const {type,progress}=reload?{type:0,progress:1}:pose
  const k=reload?load/swap.duration:0,up=swap?.direction===-1
  const swing=sin(PI*k), lock=progress>.84?sin((progress-.84)*PI/.16):0
  const shift=view?.reduced?0:1
  const prep=shift*(reload?1-smooth(k/.35):view?.prep||0)
  const roll=view?.36+.28*prep+.5*swing+.06*kick+shift*(.025*sin(t*2)+(aim[0]-135)*.0014):.19+.014*sin(t*2)
  let yaw=-.49, pitch=.09
  let X=38-type*11+sin(t*1.7)*1.5,Y=110-type*11+cos(t*2)*1.1,Z=132+type*13
  if(view){
    // Aim the bore through the same screen ray as the reticle. Increasing
    // eye relief on wide shots leaves the floor and the hands in view.
    const dx=aim[0]-135,dy=215-aim[1]
    yaw=Math.atan2(dx,225)-swing*.26
    pitch=Math.atan2(dy,Math.hypot(225,dx))+kick*.07+swing*(up?.36:.13)
    Z=212+type*28+view.tilt*14-kick*9+lock*6
    X=(55+dx*.37+shift*4*sin(t*2.6)+7*swing)*Z/225
    Y=((view.hide?164:137)-type*13+shift*3*cos(t*2.6)+kick*6-14*prep-(up?30:21)*swing)*Z/225
  }
  function project(x,y,z) {
    const d=z*cos(pitch)+y*sin(pitch)
    const depth=Z+d*cos(yaw)-x*sin(yaw)
    const k=225/Math.max(25,depth)
    return [135+(X+x*cos(yaw)+d*sin(yaw))*k,215+(Y+y*cos(pitch)-z*sin(pitch))*k,k]
  }
  const muzzle=project(0,0,type?98:120)
  const body=project(0,0,15)
  const neon=type?'#ffc151':guns[skin].colors[1]
  const release=reload?swap.eject/swap.duration:.25
  const pull=up?0:23*smooth((k-.115)/.135)
  const seat=reload?smooth((load-swap.eject)/(swap.seated-swap.eject)):0
  const offset=k<release?pull:(up?28:54)*(1-seat)
  const grip=smooth(k/(up?.16:.12))*(1-smooth((k-.7)/.3))
  const lift=up&&k<release?mix(67,28,smooth((k-.16)/.24)):offset
  // Reach below the door sill before presenting the fresh magazine.
  const pocket=up?96*(1-smooth((k-.16)/.23)):
    86*smooth((k-release)/.14)*(1-smooth((k-.39)/.29))
  const port=project(-(32+pull)*sin(roll),(32+pull)*cos(roll),18)
  beginModel()
  if(view){
    const co=cos(roll),si=sin(roll)
    const mount=(hand,a,b,c,end,reach=0)=>{
      const transform=([x,y,z])=>project((a+x*1.18)*co-(b+y*1.2)*si,(a+x*1.18)*si+(b+y*1.2)*co+reach,c+z*1.18)
      sleeve(p,transform([0,13,0]),end)
      drawPart(hand,transform,roll)
    }
    mount(rearGrip,-8,type?32:25,type?-47:-20,243)
    mount(fore,mix(type?-23:-15,-12,grip),mix(type?13:4,32+lift,grip),mix(52,19,grip),93-31*grip,pocket*grip)
  }
  const arcs=[]
  for(const [i,g] of rigs[skin][type].entries()){
    const u=progress<.39?smooth(progress/.39):1-smooth((progress-.39-(i%4)*.047)/.39)
    let [dx,dy,dz]=g.offset.map(a=>a*u*1.32)
    let angle=roll+(g.angle||0)
    if(g.name==='arm'){
      dy-=charge*5
      angle+=charge*PI*.55
    }
    if(g.name==='core') angle+=charge*PI*1.7
    if(g.name==='brake')dz-=kick*8
    if(g.name==='mag' && reload) {
      if(up && k>=.16 && k<release){
        drawPart(g,([x,y,z])=>project(x*cos(roll)-(y+lift)*sin(roll),x*sin(roll)+(y+lift)*cos(roll)+pocket,z),roll)
      }
      if(!up && k>=release && k<.39)continue
      dy+=offset
      if(!up && k>=.39){
        dx+=pocket*sin(roll)
        dy+=pocket*cos(roll)
      }
    }
    const co=cos(angle),si=sin(angle)
    const transform=([x,y,z])=>project(co*(x+dx)-si*(y+dy),si*(x+dx)+co*(y+dy),z+dz)
    drawPart(g,transform,angle)
    if(u>.12 && i>0 && (i<=3||g.name==='arm'||g.name==='mag'||g.name==='optic'))arcs.push(transform(g.solids[0].front[0]))
  }
  composite(p)
  for(const [x,y] of arcs){
    electric(p,x,y,body[0],body[1],t+x,neon)
    p.star(x,y,2,neon)
  }
  if(reload && load>=swap.seated && load<swap.seated+.075){
    const flash=1-(load-swap.seated)/.075
    p.light(port[0],port[1],23*flash,'#ff54cadb')
    p.box(port[0]-8*flash,port[1],16*flash,2,'#fff0fa')
  }
  if(arcs.length)p.light(body[0],body[1],39,neon+'8f')
  if(lock>.02) {
    ring(p,body[0],body[1],15+(progress-.84)*285,neon,.56)
    p.light(body[0],body[1],42,neon+'66')
  }
  p.light(muzzle[0],muzzle[1],16+charge*16,neon+'60')
  if(type) {
    const rear=project(0,0,-35)
    if(progress===1)p.light(rear[0],rear[1],26,neon+'8f')
  }
  if(kick>.15) {
    const [x,y]=muzzle
    const k=kick*(type?23:16)
    p.poly([x-8,y+4,x-4,y-9,x-13,y-k,x,y-10,x+3,y-k*2,x+6,y-6,x+16,y-k,x+7,y+6],'#fff7c9')
    p.star(x,y,k,'#fffedd')
    p.light(x,y,28,'#fff3b8cc')
  }
  return {muzzle,port}
}

export function flyingMagazine(p,skin,x,y,u) {
  const mag=rigs[skin][0].find(g=>g.name==='mag')
  const s=mix(1.15,.42,u)
  const a=u*PI*2.35+.67, b=u*PI*1.5
  beginModel()
  drawPart(mag,([i,j,k])=>{
    j-=32;k-=18
    const side=i*cos(b)-k*sin(b)
    const depth=110+i*sin(b)+k*cos(b)
    return [x+(side*cos(a)-j*sin(a))*s,y+(side*sin(a)+j*cos(a))*s,1/depth]
  },a)
  composite(p)
  p.light(x,y,24,'#ff4c9c86')
  p.star(x+4*sin(a),y-4*cos(a),3,'#ffe6a2')
}
