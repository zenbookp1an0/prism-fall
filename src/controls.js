import {letters,smooth,cueColor,cueStep} from './pixel.js'
import {pads,padY,plateStart,plateX,rapid,notes,cueStart} from './game.js'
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

function arrow(p,x,tip,d,c){
  const y=tip-12*d
  p.poly([x,tip,x+13,y,x+5,y,x+5,y-12*d,x-5,y-12*d,x-5,y,x-13,y],c)
}

// 上划 / 下划 on the key, legible even when the player watches the tower.
function swipeLabel(p,x,y,d,c){
  const {box,line}=p
  if(d<0){
    box(x,y+13,15,2,c)
    box(x+6,y,2,14,c)
    box(x+7,y+5,7,2,c)
  }else{
    box(x,y+1,15,2,c)
    box(x+6,y+2,2,13,c)
    line(x+8,y+5,x+13,y+9,c)
    line(x+8,y+6,x+13,y+10,c)
  }
  x+=17
  line(x,y+5,x+9,y+3,c)
  line(x,y+6,x+9,y+4,c)
  for(const a of [0,1]){
    line(x+2+a,y,x+4+a,y+10,c)
    line(x+4+a,y+10,x+7+a,y+14,c)
    line(x+7+a,y+14,x+8+a,y+12,c)
    line(x+7+a,y+6,x+a,y+13,c)
  }
  line(x+6,y,x+8,y+1,c)
  box(x+10,y+3,1,8,c)
  box(x+13,y,2,15,c)
  box(x+11,y+13,3,2,c)
}

export function reloadCue(p,cue,hide,reduced,closed=0) {
  const {ctx,box,light}=p
  const x=hide?234:225,y=hide?196:183
  const boot=reduced?1:cue.age??1
  const dim=boot<.025 || (boot>.06 && boot<.105) || (boot>.145 && boot<.17)
  ctx.save()
  if(reduced)ctx.globalAlpha=1-smooth(closed/.12)
  else if(closed>.03 && closed<.12){
    // Collapse the whole display vertically before pulling in its ends.
    ctx.translate(x,y)
    ctx.scale(1,1-smooth((closed-.03)/.09))
    ctx.translate(-x,-y)
  }else if(boot<.19){
    // Two uneven sputters before the neon settles. Keep the cue readable.
    ctx.globalAlpha=dim?.32:1
    if(!dim){
      light(234,196,52,'#ff3fb386')
      if(!hide)light(225,126,38,'#ff43bbcb')
    }
  }
  if(closed<.12)drawRail(p,cue,hide,dim)
  ctx.restore()
  if(reduced || closed<=.077)return
  const width=Math.round((hide?26:39)*(1-smooth((closed-.12)/.07)))
  ctx.save()
  ctx.globalAlpha=smooth((closed-.077)/.04)*(1-smooth((closed-.19)/.04))
  light(x,y,18,'#ff2bbfe6')
  box(x-width,y-2,width*2+1,5,'#ff3896a0')
  box(x-width,y,width*2+1,1,'#fffaff')
  p.star(x,y,2,'#ffd4fb')
  ctx.restore()
}

function drawRail(p,{direction:d,offset,ready},hide,dim) {
  const {box,poly}=p,x=234,y=d<0?164:229
  const tip=y+Math.round(62*offset)
  const c=ready?'#ffffff':'#ff6cbb'
  const timing=!ready && offset*d>0?c:cueColor(-offset*d,ready)
  // The arrow tip travels towards the stationary white strike line.
  poly([212,139,256,139,256,246,249,253,212,253],'#070822ed')
  for(const side of [-1,1]){
    box(x+side*20,139,1,108,'#a34586')
    for(let j=1;j<=4;j++)box(x+side*16-2,y-15*j*d,5,2,'#73366b')
  }
  box(214,251,35,2,'#a34586')
  p.line(248,252,254,246,'#ff76c6')
  box(x-2,145,4,102,'#39183f')
  if(!hide){
    poly([186,119,192,113,264,113,264,133,258,139,186,139],ready?'#fffaff':'#230c32')
    box(193,113,71,2,timing)
    letters(p,'RELOAD',225,119,ready?'#530b40':c,2,2)
  }
  if(dim)p.ctx.globalAlpha=.8
  box(x-21,y-6,43,13,ready?'#ff329fde':'#99326b88')
  box(x-25,y-1,51,3,'#ffffff')
  for(const side of [-1,1])box(x+side*25-2,y-5,5,11,'#ffffff')
  if(ready){
    p.light(x,y,34,'#ff43c4b0')
    for(const side of [-1,1])arrow(p,x+side*2,tip,d,'#fffaff')
  }
  arrow(p,x,tip,d,timing)
  box(x-3,tip-11*d,7,2,'#fffaff')
}

function icon(p,type,x,y,c,direction){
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
  }else if(direction){
    arrow(p,x-19,y+12*direction,direction,c)
    swipeLabel(p,x-2,y-7,direction,c)
  }else magazine(p,x,y,c)
}

export function controls(p,g,t,fx,cue) {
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
  const progress=g.approach(t),next=notes[g.index+1]
  for(const [i,type] of pads.entries()){
    const [name,glow,shade]=faces[type]
    const x=45+90*i
    const held=type==='hold' && g.hold
    const dt=g.next.time-t+(held?g.next.duration:0)
    const active=type===g.next.type && (held || t>=cueStart(g.index))
    const touch=g.contact?.type===type && t-g.contact.time<.075
    const hit=fx?.note.type===type && fx.result!=='MISS' && t-fx.time<.08
    const pressed=hit||touch||held
    const ready=active && (type==='swipe'?cue?.ready:progress===1)
    const z=y+(pressed?3:0)
    const c=ready?'#ffffff':glow
    const face=(w,h,v,color)=>poly([x-w+7,v-h,x+w,v-h,x+w,v+h-7,x+w-7,v+h,x-w,v+h,x-w,v-h+7],color)
    if(active)p.light(x,y,53,glow+'92')
    face(40,31,y+3,'#02051a')
    face(39,30,y+3,active?shade:'#243051')
    face(39,30,z,active||pressed?c:'#445172')
    face(37,28,z,pressed?glow:active?shade:'#101730')
    face(35,26,z,hit?glow:pressed?shade:'#070e2ece')
    if(!active && type===next?.type && t>=cueStart(g.index+1)){
      for(const d of [-1,1])box(x+d*12-6,z-30,13,2,'#ffe67c')
    }
    if(active && type!=='swipe'){
      const {color:timing,radius}=cueStep(dt,ready)
      const span=2*(radius-13)
      box(x-31,z-27,32-span,3,timing)
      box(x+span,z-27,32-span,3,timing)
      const count=rapid(g.index)?(rapid(g.index+1)?3:2):1
      for(let j=0;j<count;j++){
        const u=x+14*(j-(count-1)/2)
        poly([u-6,z-39,u+6,z-39,u,z-33],timing)
      }
    }
    const ink=hit?'#09142a':pressed?'#ffffff':c
    icon(p,type,x,z-7,ink,hit?fx.direction:cue?.direction)
    letters(p,held?'LIFT':name,x,z+12,pressed?ink:active?'#ffffff':'#c0c9ef',1,2)
    box(x-34,z+22,7,1,glow)
    box(x+27,z-24,7,1,glow)
  }
}
