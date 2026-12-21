import test from 'node:test'
import assert from 'node:assert/strict'
import {Round,notes,rapid,perfect} from '../src/game.js'
import {cueStep} from '../src/pixel.js'

const yellow={color:'#ffe034',radius:23}
const orange={color:'#ff801b',radius:18}
const red={color:'#ff2438',radius:13}

test('the reticle jumps at 240 ms and only turns red on lock',()=>{
  assert.deepEqual(cueStep(.240001,false),yellow)
  assert.deepEqual(cueStep(.24,false),orange)
  assert.deepEqual(cueStep(0,false),orange)
  assert.deepEqual(cueStep(perfect,true),red)
})

function checkSteps(g,start,end){
  for(let t=start;t<end;t+=.005){
    const step=cueStep(end-t,g.approach(t)===1)
    assert.deepEqual(step,t>=end-perfect?red:end-t<=.24?orange:yellow)
  }
}

test('each quick tap starts yellow again when the previous one fires',()=>{
  const g=new Round(0,false,()=>{})
  g.index=notes.findIndex((n,i)=>rapid(i))
  for(let i=0;i<3;i++){
    const end=g.next.time
    checkSteps(g,notes[g.index-1].time,end)
    g.down(1,end)
    assert.equal(g.combo,i+1)
  }
})

test('pressing HOLD restarts the three steps for release',()=>{
  const g=new Round(0,false,()=>{})
  g.index=notes.findIndex(n=>n.type==='hold')
  const {time,duration}=g.next
  checkSteps(g,time-1,time)
  g.down(1,time)
  checkSteps(g,time,time+duration)
})
