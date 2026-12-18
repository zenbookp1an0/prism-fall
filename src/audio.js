import {getContext,start,Gain} from 'tone'
import {rate,backing,accents,sound} from './music.js'

const samples=new Map()
let ctx,output,music,buffer
let origin=0,base=0,wall=0,previous=0,lastChange=0
let sources=new Set()
function makeBuffer(data) {
  const b=ctx.createBuffer(1,data.length,rate)
  b.copyToChannel(data,0)
  return b
}
export function enable(mute) {
  try {
    start().catch(()=>{})
    if(!ctx) {
      ctx=getContext().rawContext
      output=new Gain().toDestination()
    }
    output.gain.value=mute?0:.46
  } catch { ctx=null }
}

function play(b,at,volume,offset=0) {
  if(!ctx)return
  const s=ctx.createBufferSource(), v=ctx.createGain()
  v.gain.value=volume
  s.buffer=b
  s.connect(v)
  v.connect(output.input)
  s.onended=()=>sources.delete(s)
  s.start(at,offset)
  sources.add(s)
  return s
}

function sampleBuffer(name,pitch) {
  const sample=sound(name,pitch||'C3')
  if(!samples.has(sample))samples.set(sample,makeBuffer(sample))
  return samples.get(sample)
}
export function effect(name,pitch,gain,wait=0) {
  if(ctx)play(sampleBuffer(name,pitch),ctx.currentTime+wait,gain)
}

export function hitSound(e) {
  for(const params of accents(e))effect(...params)
}
export function stop() {
  for(const s of sources)s.stop()
  sources.clear()
  music=null
}
export function begin(offset=0,metronome=false) {
  stop()
  if(ctx && !metronome && !buffer){
    buffer=makeBuffer(backing())
    for(const name of ['glass','blast','boom','latch','flux'])sampleBuffer(name)
  }
  origin=previous=ctx?.currentTime||0
  wall=lastChange=performance.now()
  base=offset
  if(ctx && !metronome)music=play(buffer,origin,1,offset)
}

export function clock() {
  const now=performance.now(),current=ctx?.currentTime||0
  if(current!==previous) {
    if(now-lastChange>175 && current-previous<(now-lastChange)*.0005) {
      const lost=(now-wall)/1000-(current-origin)
      origin-=lost
      if(music && base+current-origin<buffer.duration) {
        music.stop()
        music=play(buffer,current,1,base+current-origin)
      }
    }
    previous=current
    lastChange=now
  }
  return base+((!ctx||now-lastChange>120)?(now-wall)/1000:current-origin)
}
