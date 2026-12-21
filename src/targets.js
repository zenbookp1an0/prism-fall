import {letters,clamp,ice,rose,jewel,mix,smooth,cueStep} from './pixel.js'
import {notes,plateStart,plateX,perfect,great,cueStart} from './game.js'
import {ring} from './guns.js'
const gold=['#fff6cb','#ffcb4d','#dd6b1d']

export function sight(building,g,t) {
  const i=g.index,n=g.next
  const dest=n?.type==='swipe'?[135,205]:building.point(i)
  if(!n || n.type==='plate' || g.hold)return dest
  const prev=notes[i-1]
  const start=Math.max(prev?prev.time+(prev.duration||0)+.045:0,n.time-1)
  const from=prev?.type==='swipe'?[135,205]:prev?building.point(i-1):[172,254]
  const k=smooth((t-start)/(n.time-perfect-start))
  return [mix(from[0],dest[0],k),mix(from[1],dest[1],k)-Math.sin(k*Math.PI)*9]
}
function label(p,s,x,y,c) {
  const w=s.length*6+10
  p.box(x-w/2,y-2,w,11,'#040723eb')
  letters(p,s,x,y,c)
}
// A thin yellow preview can share the screen with the active beat.
// Only the weapon interpolates. All aim frames use three fixed sizes.
function lockFrame(p,[x,y],step,active,locked) {
  const {radius:r,color}=step
  const ink='#060718',white='#fffffa'
  const len=active?10:7
  const layers=active?[[3,ink],[2,white],[1,color]]:[[2,ink],[1,color]]
  for(const dx of [-1,1])for(const dy of [-1,1]){
    const u=x+dx*r,v=y+dy*r
    for(const [s,c] of layers){
      const w=2*s+(active?1:0)
      p.box(u-s-(dx>0?len-1:0),v-s,len-1+w,w,c)
      p.box(u-s,v-s-(dy>0?len-1:0),w,len-1+w,c)
    }
  }
  for(const [d,c] of locked?[[7,ink],[6,color],[2,white]]:[[3,ink],[2,color]]){
    p.poly([x,y-d,x+d,y,x,y+d,x-d,y],c)
  }
}

function core(p,[x,y],step,holding,hide,active) {
  const {radius:r,color:c}=step
  if(!active){
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2
      for(const d of [2,1,0,-1])ring(p,x,y,r+d,d===0||d===1?c:'#120d25',1,a-.45,a+.45)
    }
  }else{
    for(const [d,color] of [[3,'#120d25'],[2,'#fffdee'],[1,c],[0,c],[-1,c],[-2,'#120d25']]){
      ring(p,x,y,r+d,color)
    }
  }
  for(const d of [-1,1]){
    p.box(x+d*4-3,y-6,6,13,'#120d25')
    p.box(x+d*4-2,y-5,4,11,c)
  }
  if(!hide){
    const top=y<150?y+37:y-44
    if(active)p.box(x-19,top-4,38,15,c)
    label(p,holding?'LIFT':'HOLD',x,top,active?'#fffdec':c)
  }
  if(holding){
    const w=2*r-23
    p.box(x-25,y-32,51,5,'#120d25')
    p.box(x-w-1,y-31,w*2+3,3,c)
  }
}

function finale(p,g,t,y,hide) {
  const n=g.next
  const elapsed=t-notes[g.index-1].time
  if(!n && elapsed>.44)return
  const smashed=elapsed<.44 && notes[g.index-1].type==='plate'
  const mask=smashed?g.lastMask:g.plates?.mask||0
  const wait=n?n.time-t:0
  const r=clamp((wait-perfect)/1.56)*31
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
    if(Math.abs(wait)<great)p.light(x,y,26,'#ffffffca')
  }
  if(!hide&&n&&!smashed)label(p,'SWEEP',135,y-65,'#fffff1')
}

export function targets(p,g,t,building,hide) {
  if(t>=plateStart)return finale(p,g,t,building.point(g.index)[1],hide)
  for(let i=g.index+1;i>=g.index;i--){
    const n=notes[i]
    if(!n || (n.type!=='hold' && n.type!=='tap') || t<cueStart(i))continue
    const active=i===g.index,holding=active&&g.hold
    const wait=n.time-t+(holding?n.duration:0)
    const locked=active && g.approach(t)===1
    const step=cueStep(active?wait:Infinity,locked)
    const pos=building.point(i)
    if(active)p.light(...pos,37,'#060a21b0')
    if(n.type==='hold')core(p,pos,step,holding,hide,active)
    else lockFrame(p,pos,step,active,locked)
  }
}
