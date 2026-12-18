import {clamp,letters} from './pixel.js'
import {pads,padY,plateStart,plateX,perfect,notes,rapid} from './game.js'
import {ring} from './guns.js'

const faces={
  hold:['HOLD','#ffbd44','#784024'],
  tap:['FIRE','#4cecff','#154883'],
  swipe:['FLICK','#ff76c6','#72255c']
}

function icon(p,type,x,y,c){
  if(type==='tap'){
    ring(p,x,y,9,c)
    for(const d of [-1,1]){
      p.box(x+(d<0?-13:6),y-1,8,2,c)
      p.box(x-1,y+(d<0?-13:6),2,8,c)
    }
    p.box(x-2,y-2,4,4,c)
  }else if(type==='hold'){
    for(const a of [-7,2]){
      p.box(x+a,y-9,5,18,c)
      p.box(x+a,y-9,1,15,'#fff4bd')
    }
  }else{
    for(const d of [-1,1]){
      p.poly([x-10,y+d*4,x,y+d*12,x+10,y+d*4,x+5,y+d*4,x,y+d*8,x-5,y+d*4],c)
      p.box(x-2,y-4,4,8,c)
    }
  }
}

export function controls(p,g,t,fx) {
  const {poly,box}=p,y=padY
  box(0,y-56,270,113,p.ramp(y-56,113,['#04082100','#04061cbc','#070b1ff2']))
  if(!g.next)return
  if(t>=plateStart){
    const mask=g.plates?.mask||0
    for(const [i,x] of plateX.entries()){
      const c=mask&(1<<i)?'#ffffff':['#4cecff','#ff76c6','#ffbd44','#4cecff'][i]
      box(x-17,y-14,34,28,'#091331')
      box(x-16,y-13,32,26,c+'49')
      box(x-16,y+13,32,2,c)
      poly([x-5,y-7,x,y-7,x+7,y,x,y+7,x-5,y+7,x+2,y],c)
    }
    letters(p,'SWEEP',135,y-31,'#ffffff',1,3)
    return
  }
  for(const [i,type] of pads.entries()){
    const [name,glow,shade]=faces[type]
    const x=45+90*i
    const held=type==='hold' && g.hold
    const dt=g.next.time-t+(held?g.next.duration:0)
    const active=type===g.next.type && dt<=1.35
    const touch=g.contact?.type===type && t-g.contact.time<.075
    const hit=fx?.note.type===type && fx.result!=='MISS' && t-fx.time<.08
    const pressed=hit||touch||held
    const ready=active && dt<=perfect
    const z=y+(pressed?3:0)
    const c=ready?'#ffffff':glow
    const face=(w,h,v,color)=>poly([x-w+7,v-h,x+w,v-h,x+w,v+h-7,x+w-7,v+h,x-w,v+h,x-w,v-h+7],color)
    if(active)p.light(x,y,53,glow+'92')
    face(40,31,y+3,'#02051a')
    face(39,30,y+3,active?shade:'#243051')
    face(39,30,z,active||pressed?c:'#445172')
    face(37,28,z,pressed?glow:active?shade:'#101730')
    face(35,26,z,hit?glow:pressed?shade:'#070e2ece')
    if(active){
      const prev=notes[g.index-1]
      const start=held?g.hold.start:prev?prev.time+(prev.duration||0):0
      const lead=Math.min(1,g.next.time+(held?g.next.duration:0)-start)
      const span=Math.round(31*clamp((dt-perfect)/(lead-perfect)))
      box(x-31,z-27,32-span,3,c)
      box(x+span,z-27,32-span,3,c)
      const count=rapid(g.index)?(rapid(g.index+1)?3:2):1
      for(let j=0;j<count;j++){
        const u=x+14*(j-(count-1)/2)
        poly([u-6,z-39,u+6,z-39,u,z-33],c)
      }
    }
    const ink=hit?'#09142a':pressed?'#ffffff':c
    icon(p,type,x,z-7,ink)
    letters(p,held?'LIFT':name,x,z+12,pressed?ink:active?'#ffffff':'#c0c9ef',1,2)
    box(x-34,z+22,7,1,glow)
    box(x+27,z-24,7,1,glow)
  }
}
