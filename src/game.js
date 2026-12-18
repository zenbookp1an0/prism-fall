import chart from './pathetique.json' with { type: 'json' }
import {clamp} from './pixel.js'

export {chart}
export const notes=chart.notes
export const finale=notes.findIndex(n=>n.type==='plate')
export const plateStart=notes[finale].time-1.45
export const plateX=[78,116,154,192]
export function flickDirection(start,end,[x,y]) {
  const dx=end.x-start.x,dy=end.y-start.y
  if(Math.abs(dy)<12 || Math.abs(dy)<Math.abs(dx))return 0
  // The contact can start on the magazine, receiver or forward grip.
  if(Math.hypot((start.x-x)/49,(start.y-y+16)/54)>1)return 0
  return Math.sign(dy)
}
export function flightTime(e) {
  if(e.note.type==='swipe'){
    if(e.direction===1)return .62
    // Clear the roof before the next gunner can appear on this side.
    return Math.min(.47,notes[e.index+2].time-e.time-.12)
  }
  return e.note.type==='plate'?.286:e.pulse?.033:.084
}
const reloads=notes.filter(n=>n.type==='swipe')
const power=n=>n.type==='hold'?3:n.type==='swipe'?2:1
const total=notes.slice(0,finale).reduce((sum,n)=>sum+power(n),0)
export const grade=error=>Math.abs(error)<=.050001?'PERFECT':Math.abs(error)<=.105001?'GREAT':'MISS'
export const rank=percent=>percent>=99?'SSS':percent>=96?'SS':percent>=90?'S':percent>=80?'A':percent>=65?'B':'C'

export class Round {
  constructor(shield,auto,fire) {
    this.auto=auto
    this.fire=fire
    this.charges=shield
    this.combo=this.best=this.index=this.points=this.coins=this.cleared=this.hits=0
    this.progress=this.pulses=0
    this.counts={PERFECT:0,GREAT:0,MISS:0,'AUTO SAVE!':0}
    this.hold=null
    this.plates=null
  }
  get next() {return notes[this.index]}
  get accuracy() {return this.index?100*this.points/this.index:100}
  get tier() {return this.combo>=80?2:this.combo>=30?1:0}
  get damage() {return (this.hits*20/total)%1}

  strike(units,hit) {
    this.progress+=units
    if(!hit)return false
    this.hits+=units
    const floors=Math.min(Math.floor(20*this.progress/total+1e-7),Math.floor(20*this.hits/(total-7)))
    if(floors<=this.cleared)return false
    this.coins+=3*(floors-this.cleared)
    this.cleared=floors
    return true
  }
  bombard(t) {
    const n=this.next
    const steps=Math.round(n.duration*8)
    while(this.pulses<steps && t>=n.time+this.pulses/8){
      const time=n.time+this.pulses++/8
      const collapse=this.strike(2/steps,true)
      this.fire({note:n,index:this.index,time,pulse:this.pulses,collapse,cleared:this.cleared,combo:this.combo})
    }
  }

  down(id,t,point,aim) {
    const n=this.next
    if(!n || this.hold || grade(t-n.time)==='MISS')return
    if(point){
      if(!aim)return
      const [x,y,s]=aim
      if(Math.hypot(point.x-x,point.y-y-(s?8*s:0))>(s?21:25))return
    }
    if(n.type==='tap')this.finish(grade(t-n.time),t)
    else if(n.type==='hold'){
      this.hold={id,error:Math.abs(t-n.time)}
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
          this.hold??={id:-1,error:0}
          this.bombard(t)
          if(t<n.time+n.duration)break
        }
        this.finish('PERFECT',n.time+(n.duration||0))
      } else if(this.plates) {
        if(t<this.plates.at+.4)break
        this.release(t)
      } else if(t>n.time+(this.hold?n.duration:0)+.105001) this.finish('MISS',t)
      else break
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
      const paid=this.pulses?2*this.pulses/Math.round(n.duration*8):0
      this.pulses=0
      this.strike(power(n)-paid,result!=='MISS')
    }
    this.hold=this.plates=null
    this.index++
    if(result==='MISS') this.combo=0
    else {
      this.best=Math.max(this.best,++this.combo)
      this.points+=result==='PERFECT'?1:.7
      this.coins+=result==='PERFECT'?2:1
      if(n.type==='plate' && count===4) {
        this.cleared++
        this.coins+=3
      }
    }
    if(n.type==='swipe')direction??=reloads.indexOf(n)%2?1:-1
    this.fire({note:n,index:this.index-1,result,time:t,count,direction,collapse:this.cleared>before,cleared:this.cleared,combo:this.combo})
  }
}

export function loadSave() {
  let data
  try {data=JSON.parse(localStorage.getItem('prism-fall-v1'))} catch {}
  return {coins:0,owned:[0],gun:0,shield:0,offset:0,mute:false,...data}
}

export function saveGame(data) {
  try { localStorage.setItem('prism-fall-v1', JSON.stringify(data)) } catch {}
}
