import test from 'node:test'
import assert from 'node:assert/strict'
import {chart,grade,rank,Round,notes,finale,plateStart,flickDirection,flightTime,padY,padAt,songDuration,speed,reloadTiming,reloadPrompt,perfect,great,cueStart} from '../src/game.js'
import {cueColor} from '../src/pixel.js'

const round=(charges=0)=>new Round(charges,false,()=>{})

test('inclusive judgement edges and grade thresholds',()=>{
  for(const sign of [-1,1]){
    assert.equal(grade(sign*.090),'PERFECT')
    assert.equal(grade(sign*.091),'GREAT')
    assert.equal(grade(sign*.18),'GREAT')
    assert.equal(grade(sign*.181),'MISS')
  }
  assert.deepEqual([100,96,90,80,65,64].map(rank),['SSS','SS','S','A','B','C'])
})

test('chart leaves enough room for each gesture, including release and finale',()=>{
  assert.equal(notes.length-finale,4)
  assert.ok(plateStart>notes[finale-1].time)
  assert.ok(songDuration>notes.at(-1).time && songDuration<=60)
  assert.equal(chart.notes.length,108)
  assert.equal(notes.length,75)
  assert.equal(speed*chart.bpm,108)
  assert.equal(notes.filter(n=>n.type==='swipe').length,10)
  for(const n of notes)assert.ok(chart.notes.some(m=>Math.abs(m.time/speed-n.time)<.00001&&m.pitch===n.pitch))
  for(let i=1;i<notes.length;i++){
    const n=notes[i-1]
    const gap=notes[i].time-n.time-(n.duration||0)
    if(gap<.55){
      assert.equal(n.type,'tap')
      assert.equal(notes[i].type,'tap')
      assert.ok(Math.abs(gap*speed-.25)<1e-6)
    }
  }
})

test('each next cue appears before the current tap, reload or release locks',()=>{
  for(let i=1;i<finale;i++){
    const prev=notes[i-1],end=prev.time+(prev.duration||0)
    assert.ok(cueStart(i)<=end-.4)
    if(prev.type==='hold')assert.ok(cueStart(i)>prev.time)
    if(notes[i].type==='swipe')assert.ok(cueStart(i)<=notes[i].time-1)
  }
})

test('tap, press and release count down through orange and only lock at the ready edge',()=>{
  for(const [i,n] of notes.slice(0,finale).entries()){
    const g=round()
    g.index=i
    const color=t=>cueColor(n.time+(g.hold?n.duration:0)-t,n.type==='swipe'?reloadPrompt(n,t).ready:g.approach(t)===1)
    for(const end of n.duration?[n.time,n.time+n.duration]:[n.time]){
      assert.equal(color(end-.26),'#ffe034')
      assert.equal(color(end-.16),'#ff801b')
      assert.equal(color(end-perfect-.001),'#ff801b')
      assert.equal(color(end-perfect),'#ff2438')
      if(n.duration&&!g.hold)g.down(1,n.time)
    }
  }
})

test('all gestures through the manual path clear the tower',()=>{
  const g=round()
  for(const n of notes){
    g.tick(n.time)
    if(n.type==='plate') {
      g.swipe(n.time,1,265,145)
      g.swipe(n.time+.17,1,265,5)
    } else if(n.type==='swipe')g.swipe(n.time)
    else {
      g.down(1,n.time)
      g.up(1,n.time+(n.duration||0))
    }
  }
  assert.equal(g.accuracy,100)
  assert.equal(g.combo,notes.length)
  assert.equal(g.cleared,24)
  assert.equal(g.tier,2)
  assert.equal(g.coins,288)
})

test('three quick taps resolve separately and a late miss cannot steal the next beat',()=>{
  const g=round()
  const i=notes.findIndex(n=>n.time*speed===15.5)
  const [a,b,c]=notes.slice(i,i+3)
  g.index=i
  g.down(1,a.time)
  g.down(1,a.time+.11)
  assert.equal(g.index,i+1)
  g.down(1,b.time)
  g.down(1,c.time)
  assert.equal(g.combo,3)
  const late=round()
  late.index=i
  late.tick(b.time-.12)
  late.down(1,b.time-.12)
  assert.equal(late.counts.MISS,1)
  assert.equal(late.counts.GREAT,1)
  assert.equal(late.next,c)
})

test('a hold uses both ends and ignores other fingers',()=>{
  const g=round()
  g.index=notes.findIndex(n=>n.type==='hold')
  const n=g.next
  g.down('A',n.time-.13)
  g.up('B',n.time)
  assert.equal(g.hold.id,'A')
  g.up('A',n.time+n.duration)
  assert.equal(g.counts.GREAT,1)
  g.index=notes.indexOf(n)
  g.down('A',n.time)
  g.up('A',n.time+.1)
  assert.equal(g.counts.MISS,1)
})

test('shield spends at most two charges without disguising lost accuracy',()=>{
  const g=round(2)
  g.tick(notes[1].time+.19)
  assert.equal(g.combo,2)
  assert.equal(g.charges,0)
  assert.equal(g.accuracy,70)
  g.tick(notes[2].time+.19)
  assert.equal(g.counts.MISS,1)
  assert.equal(g.combo,0)
  assert.equal(g.best,2)
})
test('partial swipe plays only crossed plates, full next swipe clears one floor',()=>{
  const events=[]
  const g=new Round(0,false,e=>events.push(e))
  g.index=finale
  g.swipe(g.next.time,1,5,110)
  g.up(1,g.next.time+.1)
  assert.equal(events[0].count,2)
  assert.equal(g.cleared,0)
  g.swipe(g.next.time)
  assert.equal(g.cleared,1)
})
test('the three controls are level with fixed touch boundaries',()=>{
  for(const y of [padY-36,padY,padY+36]){
    assert.deepEqual([45,135,225].map(x=>padAt({x,y})),['hold','tap','swipe'])
  }
  for(const y of [200,350,475])assert.equal(padAt({x:135,y}),null)
  const g=round(),t=g.next.time
  for(const x of [45,225])g.down(1,t,{x,y:padY})
  g.down(1,t,{x:110,y:166})
  g.down(1,t-.20,{x:135,y:padY})
  assert.equal(g.index,0)
  g.down(1,t,{x:135,y:padY})
  assert.equal(g.index,1)
  assert.equal(g.counts.PERFECT,1)
})

test('only a vertical flick on the right pad throws a magazine',()=>{
  const start={x:225,y:padY}
  assert.equal(flickDirection({x:113,y:170},start),0)
  assert.equal(flickDirection({x:135,y:padY},{x:135,y:360}),0)
  assert.equal(flickDirection(start,{x:169,y:padY}),0)
  assert.equal(flickDirection(start,{x:225,y:padY+7}),0)
  for(const sign of [-1,1]){
    const events=[]
    const g=new Round(0,false,e=>events.push(e))
    g.index=notes.findIndex(n=>n.type==='swipe')
    const t=g.next.time
    g.swipe(t,1,0,0,0)
    assert.equal(events.length,0)
    const direction=flickDirection(start,{x:230,y:padY+sign*22})
    g.swipe(t,1,0,0,direction)
    assert.equal(events[0].direction,sign)
    assert.equal(flightTime(events[0]),sign===1?.62:.47)
    assert.equal(g.hits,2)
  }
})

test('the reload lights up during the last action, travels for one second and hits the beat',()=>{
  const events=[]
  const demo=new Round(0,true,e=>{if(e.note.type==='swipe')events.push(e)})
  let direction=-1
  for(const [i,n] of notes.entries()){
    if(n.type!=='swipe')continue
    const cue=dt=>reloadPrompt(notes[i-1],n.time+dt)
    const start=cueStart(i)
    assert.equal(reloadPrompt(notes[i-1],start-.01),undefined)
    assert.equal(reloadPrompt(notes[i-2],start),undefined)
    assert.equal(reloadPrompt({...notes[i-1]},start).age,0)
    assert.equal(reloadPrompt(notes[i-1],start).offset,-direction)
    assert.equal(cue(-1).offset,-direction)
    assert.equal(cue(-1).direction,direction)
    assert.equal(cue(-.5).offset,-.5*direction)
    assert.equal(cue(-perfect-.001).ready,false)
    assert.equal(cue(-perfect).ready,true)
    assert.equal(Math.abs(reloadPrompt(n,n.time).offset),0)
    assert.equal(cue(perfect).ready,true)
    assert.equal(cue(perfect+.001).ready,false)
    assert.equal(cue(great+.001),undefined)
    demo.tick(n.time)
    assert.equal(events.at(-1).direction,direction)
    assert.equal(reloadPrompt(demo.next,n.time),undefined)
    direction*=-1
  }
  assert.equal(events.length,10)
})

test('the rifle tilts by the perfect window and the magazine seats before the next input',()=>{
  for(const [index,n] of notes.entries()){
    if(n.type!=='swipe')continue
    const g=round()
    g.index=index
    const prev=notes[index-1]
    const start=prev.time+(prev.duration||0)
    assert.equal(g.approach(start),0)
    assert.ok(g.approach(n.time-perfect-.01)<1)
    assert.equal(g.approach(n.time-perfect),1)
    assert.equal(g.approach(n.time),1)
    for(const direction of [-1,1]){
      for(const offset of [-great,0,great]){
        const time=n.time+offset
        const {eject,seated,duration}=reloadTiming({index,time,direction})
        assert.ok(eject>0 && eject<seated && seated<duration)
        assert.ok(time+seated<notes[index+1].time-perfect)
      }
    }
  }
})

test('the thrown magazine does double damage but scores only once',()=>{
  const g=round()
  g.index=notes.findIndex(n=>n.type==='swipe')
  const t=g.next.time
  g.down(1,t)
  assert.equal(g.hits,0)
  g.swipe(t,1,40,205)
  g.up(1,t)
  assert.equal(g.hits,2)
  assert.equal(g.combo,1)
})

test('cannon fire chips away during contact without farming combo or replaying pulses',()=>{
  const events=[]
  const g=new Round(0,false,e=>events.push(e))
  g.index=notes.findIndex(n=>n.type==='hold')
  const n=g.next
  g.down(1,n.time,{x:135,y:padY})
  assert.equal(g.hold,null)
  g.down(1,n.time,{x:45,y:padY})
  g.tick(n.time+.45)
  g.tick(n.time+.45)
  assert.equal(events.length,4)
  assert.ok(g.hits>1)
  assert.equal(g.combo,0)
  g.up(1,n.time+n.duration)
  assert.equal(events.filter(e=>e.pulse).length,6)
  assert.equal(g.hits,3)
  assert.equal(g.combo,1)
})

test('contact feedback is immediate but extra presses earn no hits',()=>{
  const events=[]
  const g=new Round(0,false,e=>events.push(e))
  const t=g.next.time
  const point={x:135,y:padY}
  g.down(1,t-.24,point)
  assert.deepEqual(g.contact,{type:'tap',time:t-.24})
  assert.equal(events.length,0)
  g.down(1,t,point)
  g.down(2,t+.055,point)
  assert.equal(events.length,1)
  assert.equal(events[0].time,t)
  assert.equal(flightTime(events[0]),.033)
  assert.equal(g.combo,1)
  assert.equal(g.hits,1)
})

test('early and late holds start with one immediate pulse and keep the same release',()=>{
  for(const offset of [-.17,0,.17]){
    const events=[]
    const g=new Round(0,false,e=>events.push(e))
    g.index=notes.findIndex(n=>n.type==='hold')
    const n=g.next,t=n.time+offset
    g.down(1,t,{x:45,y:padY})
    g.tick(t+.05)
    assert.equal(events.length,1)
    assert.equal(events[0].time,t)
    g.up(1,n.time+n.duration)
    assert.equal(events.filter(e=>e.pulse).length,6)
    assert.equal(events.at(-1).result,offset?'GREAT':'PERFECT')
    assert.equal(g.combo,1)
    assert.equal(g.hits,3)
  }
})

test('a missed shot never demolishes a floor or earns currency',()=>{
  const g=round()
  for(let i=0;i<3;i++)g.down(1,g.next.time)
  const before=[g.cleared,g.coins]
  g.tick(g.next.time+.2)
  assert.deepEqual([g.cleared,g.coins],before)
})

test('skipped frames resolve every single note exactly once',()=>{
  const g=round()
  g.tick(100)
  assert.equal(g.counts.MISS,notes.length)
  assert.equal(g.coins,0)
  const auto=new Round(0,true,()=>{})
  auto.tick(100)
  auto.tick(101)
  assert.equal(auto.best,notes.length)
  assert.equal(auto.cleared,24)
})
