import {letters} from './pixel.js'
import {pads,padY,plateStart,plateX,rapid} from './game.js'
import {ring} from './guns.js'

const faces={
  hold:['HOLD','#ffbd44','#784024'],
  tap:['FIRE','#4cecff','#154883'],
  swipe:['RELOAD','#ff76c6','#72255c']
}

function magazine(p,x,y,c){
  const {box,poly}=p
  poly([x-7,y-11,x+6,y-11,x+6,y+1,x+9,y+9,x-4,y+9,x-7,y+1],'#0b0924')
  poly([x-6,y-10,x+5,y-10,x+5,y+1,x+8,y+8,x-3,y+8,x-6,y+1],c)
  for(const d of [-3,1]){
    box(x+d,y-8,2,9,'#351337')
    p.line(x+d+1,y+1,x+d+3,y+6,'#351337')
  }
  box(x-5,y+8,15,3,'#0b0924')
  box(x-4,y+9,13,1,c)
  box(x-5,y-12,9,2,'#ffcf65')
}

function arrows(p,x,y,c){
  for(const d of [-1,1]){
    const u=x+19*d
    p.box(u-1,y-5,3,11,c)
    p.poly([u-6,y+d*3,u,y+d*10,u+6,y+d*3],c)
  }
}

export function reloadCue(p,progress,hide) {
  const {box,poly}=p,x=135,y=259
  const ready=progress===1,c=ready?'#ffffff':'#ff76c6'
  const gap=Math.round((1-progress)*23)
  if(ready)p.light(x,y,36,'#ff40bce8')
  if(!hide){
    poly([x-31,y-20,x-25,y-26,x+31,y-26,x+31,y-15,x+25,y-11,x-31,y-11],ready?'#ffffff':'#090725f5')
    letters(p,'RELOAD',x,y-22,ready?'#3e103e':c,1,2)
  }
  for(const d of [-1,1]){
    box(x+d*10-2,y-10,5,gap+7,'#100b29')
    box(x+d*10-1,y-10,3,gap+7,ready?c:'#a04281')
    box(x+d*10-2,y-10,5,4,c)
    box(x+d*19-6,y-5,13,21,'#090725de')
  }
  arrows(p,x,y+5,c)
  magazine(p,x,y+3+gap,c)
  box(x-12,y-13,25,5,'#0c0827')
  box(x-11,y-12,23,3,c)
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
    magazine(p,x,y,c)
    arrows(p,x,y,c)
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
  const progress=g.approach(t)
  for(const [i,type] of pads.entries()){
    const [name,glow,shade]=faces[type]
    const x=45+90*i
    const held=type==='hold' && g.hold
    const dt=g.next.time-t+(held?g.next.duration:0)
    const active=type===g.next.type && dt<=1.35
    const touch=g.contact?.type===type && t-g.contact.time<.075
    const hit=fx?.note.type===type && fx.result!=='MISS' && t-fx.time<.08
    const pressed=hit||touch||held
    const ready=active && progress===1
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
      const span=Math.round(31*(1-progress))
      box(x-31,z-27,32-span,3,c)
      box(x+span,z-27,32-span,3,c)
      const count=type==='swipe'?0:rapid(g.index)?(rapid(g.index+1)?3:2):1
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
