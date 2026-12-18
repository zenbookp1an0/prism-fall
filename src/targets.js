import {letters,clamp,ice,rose,jewel,mix,smooth} from './pixel.js'
import {notes,plateStart,plateX} from './game.js'
import {ring} from './guns.js'
import {step,tower} from './city.js'

const gold=['#fff6cb','#ffcb4d','#dd6b1d']
const colors={tap:ice,swipe:rose,hold:gold,plate:rose}
const points=[[-1,.48],[0,.02],[1,.49],[0,.99],[-1,.53],[0,.07],[1,.5],[0,.97]]
// Follow the visible upper storeys. As the camera pitches down the same pattern
// travels across the roof, keeping the next beat close to the actual impact.
export function target(cam,h,index) {
  const [x,y]=cam.project(0,0,h)
  const n=notes[index]
  if(!n||n.type==='plate')return [x,y]
  const [a,b]=points[index%points.length]
  const depth=smooth((cam.tilt-.42)/.66)
  const level=Math.max(1,h/step-2-6*b)
  const width=tower.find(([bound])=>level<=bound)[1]*257/cam.dist
  const spread=clamp(width*.83,24,56)
  const extent=clamp(257*h/cam.dist*.75,54,96)
  return [Math.round(x+a*spread),Math.round(y+mix(11+b*extent,(b-.5)*spread*1.5,depth))]
}
function disc(p,x,y,r,c){
  for(let j=-r;j<=r;j++){
    const dx=Math.round(Math.sqrt(r*r-j*j))
    p.box(x-dx,y+j,dx*2+1,1,c)
  }
}
function label(p,s,x,y,c) {
  const w=s.length*6+10
  p.box(x-w/2,y-2,w,11,'#040723eb')
  letters(p,s,x,y,c)
}
function reticle(p,n,i,pos,t,order,holding,hide) {
  const [x,y]=pos
  const [light,main,dark]=colors[n.type]
  const dt=n.time-t, span=holding?n.duration:.87
  const remain=clamp((dt+(holding?n.duration:0))/span)
  const r=holding?20:order===0?15:12
  const radius=r+Math.round((holding?24:25)*remain)
  const bright=remain*span<.106
  const {ctx,box,poly}=p
  ctx.save()
  ctx.globalAlpha=order===0?1:order===1?.77:.42
  p.light(x,y,r+11,main+'94')
  if(!holding){
    disc(p,x,y,r+2,'#080a2b')
    disc(p,x,y,r,dark)
    disc(p,x,y,r-3,'#070d2dee')
  }else {
    ring(p,x,y,r+1,'#1a0b19')
    ring(p,x,y,r-2,'#1a0b19')
  }
  ring(p,x,y,r,bright?'#ffffff':main)
  ring(p,x,y,r-1,light)
  if(!order || dt<.41){
    ring(p,x,y,radius+1,'#121131ec')
    ring(p,x,y,radius,order?main:bright?'#ffffff':light)
    if(!order)ring(p,x,y,radius-1,main)
  }
  if(!order)for(const d of [-1,1]){
    box(x+radius*d-1,y-1,3,3,light)
    box(x-1,y+radius*d-1,3,3,light)
  }
  if(n.type==='swipe'){
    for(const a of [-5,2])poly([x+a-3,y-6,x+a+1,y-6,x+a+7,y,x+a+1,y+6,x+a-3,y+6,x+a+2,y],main)
  }else if(n.type==='hold'){
    if(holding) {
      ring(p,x,y,r-4,main,1,-Math.PI/2,Math.PI*(1.5-2*remain))
      p.star(x,y,6,light)
    }else for(const k of [-4,1]) box(x+k,y-5,3,11,main)
  }else letters(p,i%4+1,x,y-(order?3:7),'#ffffff',order?1:2)
  if(!order && !hide)label(p,holding?'RELEASE':n.type==='swipe'?'FLICK':n.type==='hold'?'HOLD':'TAP',x,y-radius-15,light)
  ctx.restore()
}

function finale(p,g,t,y,hide) {
  const n=g.next
  const elapsed=t-notes[g.index-1].time
  if(!n && elapsed>.44)return
  const smashed=elapsed<.44 && notes[g.index-1].type==='plate'
  const mask=smashed?g.lastMask:g.plates?.mask||0
  const wait=n?n.time-t:0
  const r=clamp(wait/1.45)*31
  for(const [i,x] of plateX.entries()){
    if(mask & (1<<i)){
      const k=clamp(elapsed/.41)
      for(let j=0;j<12;j++)jewel(p,x+Math.sin(j*43)*25*k,y+Math.cos(j*17)*29*k,2,3,j%2?rose:ice)
      continue
    }
    const [l,c,d]=[ice,rose,gold,ice][i]
    p.box(x-17,y-19,34,38,'#0c0b39')
    p.box(x-15,y-17,30,34,c)
    p.box(x-13,y-15,26,30,d)
    p.poly([x-13,y-15,x+12,y-15,x+12,y-8,x-13,y+4],c)
    p.poly([x-7,y-7,x,y-7,x+8,y,x,y+7,x-7,y+7,x,y],'#ffffff')
    p.box(x-15,y-17-r,30,2,l)
    p.box(x-15,y+15+r,30,2,l)
    if(Math.abs(wait)<.105)p.light(x,y,26,'#ffffffca')
  }
  if(!hide&&n&&!smashed)label(p,'SWEEP',135,y-65,'#fffff1')
}

export function targets(p,g,t,cam,h,hide) {
  if(t>=plateStart)return finale(p,g,t,cam.project(0,0,h)[1],hide)
  for(let i=g.index+2;i>=g.index;i--){
    const n=notes[i]
    if(!n || n.time-t>.87 || n.type==='plate')continue
    reticle(p,n,i,target(cam,h,i),t,i-g.index,i===g.index&&g.hold,hide)
  }
}
