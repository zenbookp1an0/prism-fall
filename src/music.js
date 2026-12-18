import { Frequency } from 'tone'
import { chart,speed,songDuration,flightTime,reloadTiming } from './game.js'
import { random,clamp } from './pixel.js'

export const rate=32000
const {sin,exp,PI,tanh}=Math
const cache=new Map()

// Short synthetic instrument samples. No remote recordings or sample packs.
export function sound(name,pitch='C3') {
  const key=name+pitch
  if(cache.has(key))return cache.get(key)
  const freq=Frequency(pitch||'C3').toFrequency()
  const w=2*PI*freq
  const rnd=random(42)
  const a=new Float32Array(rate*({kick:.38,snare:.32,hat:.12,crash:1.3,piano:1.75,glass:.37,boom:.7,click:.1}[name]||1))
  let last=0,lp=0
  for(let i=0;i<a.length;i++){
    const t=i/rate, x=w*t, noise=rnd()*2-1
    const high=(noise-last)*.5
    last=noise
    let y
    switch(name) {
      case 'piano':
        y=(.56*sin(x)+.21*sin(x*1.0016)+.12*sin(x*.9981))*exp(-2.6*t)
        y+=(.33*sin(x*2.0006)+.19*sin(x*3.002)+.09*sin(x*4.006))*exp(-5.7*t)
        y+=(.13*sin(x*5.015)+.09*sin(x*7.04)+.08*noise)*exp(-28*t)
        y*=Math.min(1,t*360)
        break
      case 'guitar': {
        const a=x*.502+sin(t*27)*.043, b=x*.747
        const wave=sin(a)+.6*sin(b)+.32*sin(a*2.01)+.28*sin(b*3)+.22*sin(a*4.99)
        const drive=tanh((wave+noise*.17*exp(-t*160))*4)-.35*tanh(wave)
        lp+=(drive-lp)*.54
        y=lp*exp(-2*t)*Math.min(1,t*660)
        break
      }
      case 'bass': y=tanh(1.4*sin(x/4)+.52*sin(x/2)+.21*sin(x))*exp(-2.4*t)*Math.min(1,t*220); break
      case 'kick': y=tanh(1.7*sin(310*t+9*(1-exp(-46*t))))*exp(-10*t)+noise*.34*exp(-260*t); break
      case 'snare':
        lp+=.6*(noise-lp)
        y=(lp+high*.47)*exp(-15*t)+sin(1180*t+3*(1-exp(-79*t)))*.66*exp(-26*t)
        break
      case 'hat': y=high*exp(-52*t); break
      case 'crash': y=(high+.24*noise)*exp(-3.7*t); break
      case 'boom': y=(.6*noise+.68*sin(255*t+4*sin(44*t)))*exp(-6*t); break
      case 'latch':
        y=(high*.72+sin(t*5318)*.23+sin(t*7757)*.16)*exp(-65*t)
        if(t>.043)y+=noise*.58*exp(-80*(t-.043))
        break
      case 'flux':
        y=(.7*sin(t*(850+9600*t))+.28*sin(t*(1000+12000*t)))*sin(Math.min(PI,t*PI/.16))
        break
      case 'blast':
        y=(.48*noise+.6*sin(365*t+9*(1-exp(-55*t))))*exp(-15*t)
        break
      case 'glass':
        y=(high*.55+.23*sin(t*13021)+.21*sin(t*17763)+.19*sin(t*22116))*exp(-16*t)
        if(t>.04)y+=.19*sin(t*24573)*exp(-18*(t-.04))
        break
      case 'click': y=sin(x*t**.005)*exp(-42*t); break
    }
    a[i]=y*clamp((a.length-i)/200)
  }
  cache.set(key,a)
  return a
}

export function layer(track,at,name,pitch,gain,duration=2) {
  const sample=sound(name,pitch), start=Math.round(at*rate)
  const n=Math.min(sample.length,Math.floor(duration*rate),track.length-start)
  for(let i=0;i<n;i++)track[start+i]+=gain*sample[i]*clamp((n-i)/560)
}

export function backing() {
  const data=new Float32Array(Math.ceil(rate*songDuration))
  const add=(at,...args)=>layer(data,at/speed,...args)
  for(let i=0;i<4;i++)add(.25+.5*i,'click',i===0?'G6':'C6',.22)
  for(const n of chart.notes) {
    if(n.type==='plate')continue
    add(n.time,'piano',n.pitch,.255,n.duration?n.duration+.62:1.17)
    add(n.time+.375,'piano',n.pitch,.042)
    if(n.time>=27)add(n.time,'piano',n.pitch.replace(/\d/,d=>d-1),.095)
  }
  for(const [at,pitch] of chart.lead)add(at,'piano',pitch,.27)
  chart.chords.forEach((bar,k)=>{
    const at=chart.downbeat+k*2
    const final=k===24
    const force=k>=12?1:k>=4?.76:.42
    if(k%4===0 || k===21)add(at,'crash',null,.23*force)
    const roots=bar.split(' ')
    for(let i=0;i<(final?1:8);i++) {
      const t=at+i*.25, root=roots[i>>2]
      const arp=Frequency(root).transpose([0,7,12,7][i%4]).toNote()
      add(t,'piano',arp,.104)
      if(i%2===0 || (k>=8 && i===3))add(t,'bass',root,.243,final?1:.46)
      if(!i||i===4||i===3&&k>=2||k>=12&&(i===7||i===1))add(t,'kick',null,.48)
      if(i===2||i===6)add(t,'snare',null,.4*force)
      if(k>=1)add(t,'hat',null,i%2?.096:.17)
      if(k>=4 && (i%4===0 || (k>=8&&i%4!==1))) {
        add(t,'guitar',root,.164*force,final?1:i%4===0?.46:.137)
      }
      if(k%4===3 && i>4) {
        add(t+.125,'snare',null,.24)
        add(t,'snare',null,.22)
      }
    }
  })
  return data
}

export function accents(event) {
  const {note:n,count,result,collapse}=event
  if(result==='MISS')return n.type==='plate'?[]:[['blast',null,.15,0],['latch',null,.19,.14]]
  const mag=n.type==='swipe'||n.type==='plate'
  const flight=flightTime(event)
  const list=[['glass',null,collapse?.19:event.pulse?.055:.106,flight]]
  if(collapse||mag)list.push(['boom',null,event.direction===1?.39:.28,flight])
  if(event.direction===-1)list.push(['latch',null,.27,flight])
  if(n.type==='swipe')list.push(['latch',null,.32,0],['latch',null,.26,reloadTiming(event).seated])
  if(event.pulse) {
    list.push(['blast',null,.24,0])
    if(event.pulse===1)list.push(['flux',null,.087,0],['latch',null,.18,.06])
    return list
  }
  if(n.type==='hold')list.push(['blast',null,.4,0],['flux',null,.075,.016],['latch',null,.23,.174])
  if(n.type==='tap')list.push(['blast',null,.125,0])
  const pitches=n.chord?.slice(0,count)||[n.pitch]
  pitches.forEach((pitch,i)=>list.push(['piano',pitch,n.chord?.235:.175,i*.012]))
  if(n.type==='swipe') for(let i=1;i<4;i++)
    list.push(['piano',Frequency(n.pitch).transpose([0,3,7,12][i]).toNote(),.098,.034*i])
  return list
}
