import {letters,clamp,ice,rose,jewel,mix,smooth} from './pixel.js'
import {notes,plateStart,plateX} from './game.js'
import {ring} from './guns.js'
import {guard} from './guards.js'
import {orbit,roofWidth} from './city.js'

const gold=['#fff6cb','#ffcb4d','#dd6b1d']
// Fix a spawn to the roof in world space using the camera heading on its beat.
// The hero, input test, and projectile all use this same projected visor.
export function target(cam,h,index) {
  const n=notes[index]
  if(n?.type!=='tap' && n?.type!=='swipe')return cam.project(0,0,h).slice(0,2)
  const w=roofWidth(h),a=orbit(n.time)
  const side=(index%2?1:-1)*w*.78, near=w*.38
  const [x,y,depth]=cam.project(side*Math.cos(a)+near*Math.sin(a),near*Math.cos(a)-side*Math.sin(a),h)
  const scale=clamp(106/depth,.64,1.02)*(1-.23*smooth((cam.tilt-.5)/.67))
  return [x,y-27*scale,scale]
}

export function sight(cam,h,g,t) {
  const i=g.index,n=g.next
  const dest=target(cam,h,i)
  if(!n || n.type==='plate' || g.hold)return dest
  const prev=notes[i-1]
  const start=Math.max(prev?prev.time+(prev.duration||0)+.06:0,n.time-.72)
  const from=prev?target(cam,h,i-1):[172,254]
  const k=smooth((t-start)/(n.time-.05-start))
  return [mix(from[0],dest[0],k),mix(from[1],dest[1],k)-Math.sin(k*Math.PI)*9]
}
function label(p,s,x,y,c) {
  const w=s.length*6+10
  p.box(x-w/2,y-2,w,11,'#040723eb')
  letters(p,s,x,y,c)
}
function crosshair(p,[x,y],locked) {
  const c=locked?'#ff263d':'#ecffff'
  if(locked)p.light(x,y,17,'#ff133fdb')
  for(const d of [-1,1]){
    p.box(x+(d<0?-16:6),y-1,11,3,'#060822')
    p.box(x-1,y+(d<0?-16:6),3,11,'#060822')
    p.line(x+d*7,y,x+d*15,y,c)
    p.line(x,y+d*7,x,y+d*15,c)
    if(locked)for(const f of [-1,1]){
      p.box(x+10*d-2,y+11*f-1,5,2,c)
      p.box(x+11*d-1,y+10*f-2,2,5,c)
    }
  }
  p.box(x-1,y-1,3,3,locked?'#ff1936':'#59f6ff')
  p.box(x,y,1,1,'#fff9cc')
}

function core(p,[x,y],remain,holding,hide) {
  const c=remain<=.05?'#fffde5':'#ffc431'
  const r=17+Math.round(clamp((remain-.05)/.81)*25)
  for(const a of [16,r]){
    ring(p,x,y,a+1,'#120d25')
    ring(p,x,y,a,c)
    ring(p,x,y,a-1,'#fff7bd')
  }
  for(const d of [-1,1])p.box(x+d*r-2,y-2,4,4,c)
  // Release timing remains visible above a held finger.
  if(!hide)label(p,holding?'LIFT':'HOLD',x,y-57,'#ffe88a')
  if(holding){
    p.box(x-25,y-46,51,5,'#120d25')
    const w=Math.round(clamp(remain)*23)
    p.box(x-w-1,y-45,w*2+3,3,c)
  }
}
function reloadCue(p,[x,y],wait,hide) {
  const c=wait<=.065?'#ffffff':'#ff55af'
  p.light(x,y,35,'#ff22857d')
  for(const d of [-1,1]){
    const v=y+d*(20+18*clamp(wait/.6))
    for(let k=0;k<2;k++){
      const a=v+d*k*7
      p.poly([x-11,a,x,a+7*d,x+11,a,x+11,a-4*d,x,a+3*d,x-11,a-4*d],k?c:'#ff429d')
    }
    p.box(x+d*17-1,y-12,3,24,c)
  }
  if(!hide)label(p,'FLICK',x-39,y-3,c)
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

export function targets(p,g,t,cam,h,hide,shots,look,mag) {
  if(t>=plateStart)return finale(p,g,t,cam.project(0,0,h)[1],hide)
  for(let i=g.index+1;i>=g.index;i--){
    const n=notes[i]
    if(!n || n.time-t>1.05 || n.type==='plate')continue
    const pos=target(cam,h,i),[x,y]=pos
    const active=i===g.index,holding=active&&g.hold
    const wait=n.time-t+(holding?n.duration:0)
    const swipe=n.type==='swipe'
    if(swipe && (active||wait<.58))reloadCue(p,mag,wait,hide)
    if(n.type==='hold'){
      if(active)core(p,pos,wait,holding,hide)
      else if(wait<.62)label(p,'II',x,y-46,gold[1])
      continue
    }
    const old=shots.findLast(s=>s.index===i-2 && (s.note.type==='tap'||s.mag&&!s.base))
    const age=old?t-old.time-old.flight:1
    const rise=active?1:clamp(Math.min(age-.06,1.05-wait)/.115)
    if(age>=0 && rise>0)guard(p,pos,clamp((.38-wait)/.23),0,rise)
    const c=swipe?'#ff59bc':active?(wait<=.05?'#ff3149':'#ffdf92'):'#68dffc'
    p.poly([x-6,y-23,x+6,y-23,x,y-16],'#060522')
    p.poly([x-5,y-23,x+5,y-23,x,y-18],c)
  }
  const fired=shots.findLast(s=>s.note.type==='tap' && s.result!=='MISS' && t-s.time<.064)
  if(fired)crosshair(p,target(cam,h,fired.index),true)
  else if(g.next?.type==='tap' && g.next.time-t<=1.05)crosshair(p,look,g.next.time-t<=.05)
}
