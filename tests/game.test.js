import test from 'node:test'
import assert from 'node:assert/strict'
import {chart,grade,rank,Round,notes,finale,plateStart} from '../src/game.js'

const round=(charges=0)=>new Round(charges,false,()=>{})

test('inclusive judgement edges and grade thresholds',()=>{
  for(const sign of [-1,1]){
    assert.equal(grade(sign*.050),'PERFECT')
    assert.equal(grade(sign*.051),'GREAT')
    assert.equal(grade(sign*.105),'GREAT')
    assert.equal(grade(sign*.106),'MISS')
  }
  assert.deepEqual([100,96,90,80,65,64].map(rank),['SSS','SS','S','A','B','C'])
})

test('chart leaves enough room for each gesture, including release and finale',()=>{
  assert.equal(notes.length-finale,4)
  assert.ok(plateStart>notes[finale-1].time)
  assert.ok(chart.duration>notes.at(-1).time)
  for(let i=1;i<notes.length;i++){
    const n=notes[i-1]
    assert.ok(notes[i].time-n.time-(n.duration||0)>.21)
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

test('a hold uses both ends and ignores other fingers',()=>{
  const g=round()
  g.index=notes.findIndex(n=>n.type==='hold')
  const n=g.next
  g.down('A',n.time-.08)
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
  g.tick(notes[1].time+.14)
  assert.equal(g.combo,2)
  assert.equal(g.charges,0)
  assert.equal(g.accuracy,70)
  g.tick(notes[2].time+.14)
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
