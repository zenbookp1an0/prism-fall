import {letters,clamp,ice,rose,jewel} from './pixel.js'
import {notes,plateStart,plateX,enemyPosition} from './game.js'
import {ring} from './guns.js'
import {guard} from './guards.js'

const gold=['#fff6cb','#ffcb4d','#dd6b1d']
const colors={tap:ice,swipe:rose,hold:gold,plate:rose}
export function target(cam,h,index) {
  if(notes[index] && notes[index].type!=='plate')return enemyPosition(index)
  return cam.project(0,0,h).slice(0,2)
}
function label(p,s,x,y,c) {
  const w=s.length*6+10
  p.box(x-w/2,y-2,w,11,'#040723eb')
  letters(p,s,x,y,c)
}

// Only the soldier is touchable. Both countdowns stay above the thumb, even
// while a cannon hold covers the active soldier and the other side is loading.
function cue(p,x,y,type,remain,active,holding,hide) {
  const [light,main]=colors[type]
  const {box,line,poly}=p
  const cy=y-70
  const r=18+Math.round(19*Math.sqrt(remain))
  const c=remain===0?'#ffffff':main
  const arc=(radius,color)=>ring(p,x,cy,radius,color,1,Math.PI,2*Math.PI)
  arc(16,'#060820')
  arc(17,main)
  arc(18,main)
  arc(r+2,'#0a0b33')
  arc(r+1,c)
  arc(r,active?light:main)
  if(active)arc(r-1,c)
  for(const d of [-1,1]){
    box(x+d*r-1,cy-1,3,3,light)
    line(x+d*18,cy+1,x,cy+13,'#070722')
    line(x+d*18,cy+2,x,cy+14,main)
  }
  const word=holding?'LIFT':type==='swipe'?'FLICK':type==='hold'?'HOLD':'TAP'
  if(!hide){
    box(x-17,cy-9,35,13,'#050924')
    if(active)box(x-16,cy-8,33,11,c)
    letters(p,word,x,cy-6,active?'#040927':light)
  }else {
    box(x-11,cy-9,23,13,'#070929ec')
    if(type==='swipe'){
      for(const a of [-6,1])poly([x+a-2,cy-7,x+a+2,cy-7,x+a+7,cy-2,x+a+2,cy+3,x+a-2,cy+3,x+a+3,cy-2],main)
    }else if(holding||type==='tap') {
      const d=holding?-1:1
      poly([x-7,cy-2-4*d,x+7,cy-2-4*d,x,cy-2+5*d],main)
    }else for(const a of [-4,1])box(x+a,cy-7,3,10,main)
  }
  if(active){
    line(x,cy+14,x,cy+30,main)
    poly([x-9,cy+25,x+9,cy+25,x,cy+36],'#050924')
    poly([x-8,cy+25,x+8,cy+25,x,cy+34],c)
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const a=x+dx*(22+Math.round(6*remain)),b=y+dy*(22+Math.round(6*remain))
      box(a-(dx>0?8:0),b-1,9,3,'#060820')
      box(a-1,b-(dy>0?8:0),3,9,'#060820')
      box(a-(dx>0?9:0),b-(dy>0?1:0),10,2,c)
      box(a-(dx>0?1:0),b-(dy>0?9:0),2,10,c)
      box(a-1,b-1,3,3,light)
    }
  }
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

export function targets(p,g,t,cam,h,hide,shots) {
  if(t>=plateStart)return finale(p,g,t,cam.project(0,0,h)[1],hide)
  for(let i=g.index+1;i>=g.index;i--){
    const n=notes[i]
    if(!n || n.time-t>1.1 || n.type==='plate')continue
    const [x,y]=enemyPosition(i)
    const active=i===g.index, holding=active&&g.hold
    const wait=n.time-t+(holding?n.duration:0)
    const remain=clamp((wait-.05)/((holding?n.duration:1.1)-.05))
    const main=colors[n.type][1]
    p.ctx.globalAlpha=active?1:.68
    // Let the outgoing soldier take the shot before the next one occupies
    // this ledge. Its cue already previews the beat during the explosion.
    const old=shots.findLast(s=>s.index===i-2&&!s.pulse)
    const age=old?t-old.time-old.flight:1
    const rise=active?1:clamp(Math.min(age-.065,1.1-wait)/.1)
    if(age>=0 && rise>0){
      const aim=holding?1:clamp((.38-wait)/.23)
      p.light(x,y,36,main+(active?'9b':'47'))
      guard(p,x,y,main,aim,holding?Math.round(3*((t-n.time)*8%1)):0,rise)
      if(active&&!holding&&wait<.08){
        const u=x+(x<135?26:-26)
        p.star(u,y+2,6,'#ffda8a')
        p.light(u,y+2,12,'#ff5625c0')
      }
    }
    cue(p,x,y,n.type,remain,active,holding,hide)
    p.ctx.globalAlpha=1
  }
}
