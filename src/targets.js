import {letters,clamp,ice,rose,jewel,mix,smooth,cueColor} from './pixel.js'
import {notes,plateStart,plateX,perfect,great,speed,cueStart} from './game.js'
import {ring} from './guns.js'
import {guard} from './guards.js'
import {orbit,roofWidth} from './city.js'

const gold=['#fff6cb','#ffcb4d','#dd6b1d']
// Fix a spawn to the roof in world space using the camera heading on its beat.
// The hero, input test, and projectile all use this same projected visor.
export function target(cam,h,index,run=1) {
  const n=notes[index]
  if(n?.type!=='tap' && n?.type!=='swipe')return cam.project(0,0,h).slice(0,2)
  // Leave room for the next reload rail on the widest lower decks.
  const w=Math.min(roofWidth(h),26),a=orbit(n.time*speed)
  const side=(index%2?1:-1)*w*mix(.86,.78,run), near=w*mix(-.5,.38,run)
  const [x,y,depth]=cam.project(side*Math.cos(a)+near*Math.sin(a),near*Math.cos(a)-side*Math.sin(a),h)
  const scale=clamp(106/depth,.64,1.02)*(1-.23*smooth((cam.tilt-.5)/.67))
  return [x,y-27*scale,scale]
}

export function sight(cam,h,g,t) {
  const i=g.index,n=g.next
  const dest=n?.type==='swipe'?[135,205]:target(cam,h,i)
  if(!n || n.type==='plate' || g.hold)return dest
  const prev=notes[i-1]
  const start=Math.max(prev?prev.time+(prev.duration||0)+.045:0,n.time-1)
  const from=prev?.type==='swipe'?[135,205]:prev?target(cam,h,i-1):[172,254]
  const k=smooth((t-start)/(n.time-perfect-start))
  return [mix(from[0],dest[0],k),mix(from[1],dest[1],k)-Math.sin(k*Math.PI)*9]
}
function label(p,s,x,y,c) {
  const w=s.length*6+10
  p.box(x-w/2,y-2,w,11,'#040723eb')
  letters(p,s,x,y,c)
}
// Both frames contract on the same clock. Only the current one can lock.
function lockFrame(p,[x,y],wait,active,locked) {
  const r=locked?13:15+Math.round(8*clamp((wait-perfect)/.62))
  const ink='#060718',white='#fffffa',color=cueColor(wait,locked)
  // Keep the inside corners apart on the narrow top floors.
  const width=Math.min(r,Math.max(13,Math.floor(Math.abs(x-135))-4))
  const len=active?10:7
  const layers=active?[[3,ink],[2,white],[1,color]]:[[2,ink],[1,'#ffe67c']]
  for(const dx of [-1,1])for(const dy of [-1,1]){
    const u=x+dx*width,v=y+dy*r
    for(const [s,c] of layers){
      const w=2*s+(active?1:0)
      p.box(u-s-(dx>0?len-1:0),v-s,len-1+w,w,c)
      p.box(u-s,v-s-(dy>0?len-1:0),w,len-1+w,c)
    }
  }
  if(locked)for(const [d,c] of [[6,ink],[5,color],[2,white]]){
    p.poly([x,y-d,x+d,y,x,y+d,x-d,y],c)
  }
}

function core(p,[x,y],remain,holding,hide,active,locked) {
  if(!active){
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2
      for(const r of [17,16,15,14])ring(p,x,y,r,r===16||r===15?'#ffe67c':'#120d25',1,a-.48,a+.48)
    }
    if(!hide)label(p,'HOLD',x,y-57,'#ffe67c')
    return
  }
  const c=cueColor(remain,locked)
  const r=16+Math.round(clamp((remain-perfect)/1.05)*26)
  for(const a of [16,r]){
    ring(p,x,y,a+1,'#120d25')
    ring(p,x,y,a,c)
    ring(p,x,y,a-1,c)
    ring(p,x,y,a-2,'#fff7bd')
  }
  for(const d of [-1,1])p.box(x+d*r-2,y-2,4,4,c)
  // Release timing remains visible above a held finger.
  if(!hide){
    p.box(x-19,y-61,38,15,c)
    label(p,holding?'LIFT':'HOLD',x,y-57,'#fffdec')
  }
  if(holding){
    p.box(x-25,y-46,51,5,'#120d25')
    const w=Math.round(clamp(remain)*23)
    p.box(x-w-1,y-45,w*2+3,3,c)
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

export function targets(p,g,t,cam,h,hide,shots,reduced) {
  if(t>=plateStart)return finale(p,g,t,cam.project(0,0,h)[1],hide)
  for(let i=g.index+1;i>=g.index;i--){
    const n=notes[i]
    if(!n || n.type==='plate' || t<cueStart(i))continue
    const active=i===g.index,holding=active&&g.hold
    const wait=n.time-t+(holding?n.duration:0)
    const locked=active && g.approach(t)===1
    if(n.type==='hold'){
      core(p,target(cam,h,i),wait,holding,hide,active,locked)
      continue
    }
    // A replacement runs forward from the far roof edge after the last hit.
    const old=shots.findLast(s=>s.index===i-2 && (s.note.type==='tap'||s.mag&&!s.base))
    const start=Math.max(cueStart(i),old?old.time+old.flight:0)
    if(t<start)continue
    const run=reduced?1:clamp((t-start)/clamp(n.time-start-great,.1,.3))
    const pos=target(cam,h,i,smooth(run))
    if(active && n.type==='tap')p.light(pos[0],pos[1],42,'#060a21e6')
    const visor=guard(p,pos,clamp((.38-wait)/.23),0,1,run)
    if(n.type==='tap')lockFrame(p,visor,wait,active,locked)
  }
}
