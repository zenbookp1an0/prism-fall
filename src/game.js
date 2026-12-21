import chart from './pathetique.json' with { type: 'json' }
import {clamp} from './pixel.js'

// Keep the backing track intact. Bring out short runs from the piano line
// only where the player can keep the same finger on FIRE.
const accents=new Set([15.75,16.75,23.75,27.75,31.75,35.75,40.75,41.75])
export {chart}
export const speed=108/chart.bpm
export const songDuration=chart.duration/speed
export const perfect=.09,great=.18
export const notes=chart.notes.filter((n,i,all)=>{
  if(n.type!=='tap' || accents.has(n.time))return true
  const prev=all[i-1]
  return n.time%.5===0 && !(prev?.type==='hold' && n.time-prev.time-prev.duration<.5)
}).map((n,i,beats)=>{
  const note={...n,time:n.time/speed}
  if(n.duration)note.duration=Math.min(n.duration,beats[i+1].time-n.time-.5)/speed
  return note
})
export const rapid=i=>notes[i+1]?.time-notes[i]?.time<2*great
const midpoint=i=>(notes[i].time+notes[i+1].time)/2
export const finale=notes.findIndex(n=>n.type==='plate')
export const plateStart=notes[finale].time-1.65
export const plateX=[78,116,154,192]
export const pads=['hold','tap','swipe']
export const padY=423
// Show the next action during the previous beat (or its release).
export function cueStart(i) {
  const n=notes[i],prev=notes[i-1]
  return Math.max(n.time-1.55,prev?prev.time+(prev.duration||0)-.55:0)
}
export function padAt({x,y}) {
  if(y<padY-42 || y>padY+42 || x<0 || x>=270)return null
  return pads[Math.floor(x/90)]
}
export function flickDirection(start,end) {
  const dx=end.x-start.x,dy=end.y-start.y
  if(padAt(start)!=='swipe'||Math.abs(dy)<11||Math.abs(dy)<Math.abs(dx))return 0
  return Math.sign(dy)
}
// The hand and latch sound use the same magazine timing.
export function reloadTiming(e) {
  const duration=clamp(notes[e.index+1].time-e.time-.035,.16,.47)
  const up=e.direction===-1
  const eject=duration*(up?.4:.25)
  return {duration,eject,seated:eject+duration*(up?.24:.48)}
}
export function flightTime(e) {
  if(e.note.type==='swipe'){
    if(e.direction===1)return .62
    // Let the blast settle before the next impact on this side.
    return Math.min(.47,notes[e.index+2].time-e.time-.12)
  }
  return e.note.type==='plate'?.286:.033
}
const reloads=notes.filter(n=>n.type==='swipe')
for(const [i,n] of reloads.entries())n.direction=i%2?1:-1

// Preview across the preceding input. The arrow crosses the line on the
// written beat, independently of the earlier PERFECT window opening.
export function reloadPrompt(next,t) {
  if(!next)return
  const n=reloads.find(r=>r.time>=next.time)
  if(!n)return
  const i=notes.indexOf(n)
  if(next.time<notes[i-1].time)return
  const age=t-cueStart(i)
  if(age<0 || t-n.time>great+1e-6)return
  // Power up early enough to see the direction, then travel for one second.
  return {direction:n.direction,age,offset:Math.max(-1,t-n.time)*n.direction,ready:grade(t-n.time)==='PERFECT'}
}
const power=n=>n.type==='hold'?3:n.type==='swipe'?2:1
const total=notes.slice(0,finale).reduce((sum,n)=>sum+power(n),0)
export const grade=error=>Math.abs(error)<=perfect+1e-6?'PERFECT':Math.abs(error)<=great+1e-6?'GREAT':'MISS'
export const rank=percent=>percent>=99?'SSS':percent>=96?'SS':percent>=90?'S':percent>=80?'A':percent>=65?'B':'C'

export class Round {
  constructor(shield,auto,fire) {
    this.auto=auto
    this.fire=fire
    this.charges=shield
    this.combo=this.best=this.index=this.points=this.cleared=this.hits=0
    this.progress=this.pulses=0
    this.counts={PERFECT:0,GREAT:0,MISS:0,'AUTO SAVE!':0}
    this.hold=null
    this.plates=null
  }
  get next() {return notes[this.index]}
  approach(t) {
    const prev=notes[this.index-1]
    const start=this.hold?this.hold.start:prev?prev.time+(prev.duration||0):0
    const end=this.next.time+(this.hold?this.next.duration:0)-perfect
    return 1-clamp((end-t)/Math.min(1-perfect,end-start))
  }
  get accuracy() {return this.index?100*this.points/this.index:100}
  get tier() {return this.combo>=50?2:this.combo>=20?1:0}
  get coins() {
    // Preserve a perfect run's payout when the chart has fewer inputs.
    const units=this.counts.PERFECT*2+this.counts.GREAT+this.counts['AUTO SAVE!']
    return this.cleared*3+Math.round(units*chart.notes.length/notes.length)
  }
  get damage() {return (this.hits*20/total)%1}

  strike(units,hit) {
    this.progress+=units
    if(!hit)return false
    this.hits+=units
    const floors=Math.min(Math.floor(20*this.progress/total+1e-7),Math.floor(20*this.hits/(total-7)))
    if(floors<=this.cleared)return false
    this.cleared=floors
    return true
  }
  bombard(t) {
    const n=this.next
    const steps=Math.round(n.duration*8*speed)
    // Fire on contact. Space the remaining pulses out to the written release.
    const start=this.hold.start
    const interval=(n.time+n.duration-start)/steps
    while(this.pulses<steps && t>=start+this.pulses*interval){
      const time=start+this.pulses++*interval
      const collapse=this.strike(2/steps,true)
      this.fire({note:n,index:this.index,time,pulse:this.pulses,collapse,cleared:this.cleared,combo:this.combo})
    }
  }

  down(id,t,point) {
    const n=this.next
    if(!n)return
    const type=point?padAt(point):n.type
    if(type)this.contact={type,time:t}
    if(this.hold || type!==n.type || grade(t-n.time)==='MISS')return
    if(rapid(this.index-1) && t<=midpoint(this.index-1)+1e-6)return
    if(n.type==='tap')this.finish(grade(t-n.time),t)
    else if(n.type==='hold'){
      this.hold={id,start:t,error:Math.abs(t-n.time)}
      this.bombard(t)
    }
  }
  up(id,t) {
    if(this.hold?.id===id) {
      this.bombard(t)
      const end=this.next.time+this.next.duration
      this.finish(grade(Math.max(this.hold.error,Math.abs(t-end))),t)
    }
    if(this.plates?.id===id) this.release(t)
  }
  swipe(t,id=0,from=0,to=270,direction=-1) {
    const n=this.next
    if(!n || this.hold)return
    const hit=grade(t-n.time)
    if(n.type==='swipe' && direction && hit!=='MISS')this.finish(hit,t,4,direction)
    if(n.type!=='plate') return
    if(!this.plates && hit!=='MISS') this.plates={id,hit,at:t,mask:0}
    const action=this.plates
    if(action?.id!==id) return
    for(let i=0;i<4;i++) if(Math.min(from,to)<=plateX[i]+15 && Math.max(from,to)>=plateX[i]-15) action.mask|=1<<i
    if(action.mask===15) this.release(t)
  }
  release(t) {
    const {mask,hit}=this.plates
    const count=mask.toString(2).split('1').length-1
    this.finish(count===4?hit:'GREAT',t,count)
  }
  tick(t) {
    while(this.next) {
      const n=this.next
      if(this.hold)this.bombard(t)
      if(this.auto) {
        if(t<n.time)break
        if(n.type==='hold') {
          this.hold??={id:-1,start:n.time,error:0}
          this.bombard(t)
          if(t<n.time+n.duration)break
        }
        this.finish('PERFECT',n.time+(n.duration||0))
      } else if(this.plates) {
        if(t<this.plates.at+.4)break
        this.release(t)
      } else {
        // Split overlapping tap windows at the midpoint so a missed first
        // shot never steals the following press.
        const end=rapid(this.index)?midpoint(this.index):n.time+(this.hold?n.duration:0)+great
        if(t<=end+1e-6)break
        this.finish('MISS',t)
      }
    }
  }
  finish(result,t,count=4,direction) {
    const n=this.next
    const before=this.cleared
    if(result==='MISS' && this.charges) {
      result='AUTO SAVE!'
      this.charges--
    }
    this.counts[result]++
    this.lastMask=this.plates?.mask ?? (n.type==='plate' && result!=='MISS'?15:0)
    if(n.type!=='plate') {
      const paid=this.pulses?2*this.pulses/Math.round(n.duration*8*speed):0
      this.pulses=0
      this.strike(power(n)-paid,result!=='MISS')
    }
    this.hold=this.plates=null
    this.index++
    if(result==='MISS') this.combo=0
    else {
      this.best=Math.max(this.best,++this.combo)
      this.points+=result==='PERFECT'?1:.7
      if(n.type==='plate' && count===4)this.cleared++
    }
    if(n.type==='swipe')direction??=n.direction
    this.fire({note:n,index:this.index-1,result,time:t,count,direction,collapse:this.cleared>before,cleared:this.cleared,combo:this.combo})
  }
}

export function loadSave() {
  let data
  try {data=JSON.parse(localStorage.getItem('prism-fall-v1'))} catch {}
  return {coins:0,site:0,owned:[0],gun:0,shield:0,offset:0,mute:false,...data}
}

export function saveGame(data) {
  try { localStorage.setItem('prism-fall-v1', JSON.stringify(data)) } catch {}
}
