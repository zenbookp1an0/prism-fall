import {letters,clamp,ice,rose,jewel} from './pixel.js'
import {notes,plateStart} from './game.js'

const gold=['#fff6cb','#ffcb4d','#dd6b1d']
function slab(p,x,y,w,h,c) {
  const {box,poly,line}=p
  box(x-1,y-1,w+2,h+2,'#070c28')
  box(x,y,w,h,c[2])
  box(x+1,y+1,w-3,h-4,c[1])
  box(x,y,w,1,'#ffffff')
  box(x,y,1,h,c[0])
  box(x+1,y+2,w-3,1,c[0])
  poly([x+1,y+2,x+w-1,y+2,x+w-1,y+h*.32,x+1,y+h*.66],c[0]+'7d')
  line(x+2,y+h-3,x+w-3,y+h-3,c[0])
  box(x+2,y+2,2,2,'#ffffff')
}

function arrow(p,x,y,c) {
  p.poly([x-7,y-2,x-1,y-2,x-1,y-7,x+7,y,x-1,y+7,x-1,y+2,x-7,y+2],c)
}
function text(p,s,x,y,c='#e2eafa',size=9) {
  p.ctx.font='bold '+size+'px "Microsoft YaHei", sans-serif'
  p.ctx.fillStyle=c
  p.ctx.textAlign='center'
  p.ctx.fillText(s,x,y)
}

function plates(p,g,t,hide) {
  const n=g.next
  const delta=n?.time-t
  const last=g.index?notes[g.index-1].time:-1
  const elapsed=t-last
  const mask=elapsed<.52 && last>=plateStart?g.lastMask||0:g.plates?.mask||0
  if(!n && elapsed>.5){
    for(let i=0;i<49;i++){
      const h=3+Math.abs(Math.sin(i*11.2+t*4)*Math.cos(i*.09+t))*34
      p.box(14+i*5,420-h/2,3,h,i%5?'#365fb4':'#70b9fb')
    }
    return
  }
  const {box,star}=p
  const active=Math.abs(delta)<=.105
  for(let i=0;i<4;i++) {
    const x=10+i*64
    if(mask & 1<<i){
      const k=clamp(elapsed/.44)
      for(let j=0;j<16;j++)jewel(p,x+28+Math.sin(j*43)*36*k,416+Math.cos(j*17)*42*k,3,4,j%2?rose:ice)
      continue
    }
    const c=[ice,rose,gold,ice][i]
    const y=398
    slab(p,x,y,56,45,active?['#fffaff','#fffef0',c[1]]:c)
    arrow(p,x+28,420,'#12173d')
    star(x+47,y+5,2)
    const r=clamp(delta/1.45)*22
    if(n && !active) {
      box(x,y-2-r,56,2,c[0])
      box(x,y+45+r,56,2,c[0])
    }
  }
  if(!hide) {
    text(p,n?'横划四块玻璃　·　白光合拢时出手':'终奏',135,379,'#fff3b5',10)
    text(p,'横划　 /　 →　W',135,473)
  }
}
export function track(p,g,t,hide,feedback) {
  const {box,line,light,ramp,poly}=p
  box(0,360,270,120,ramp(360,120,['#131947','#060b28','#131b44']))
  box(0,360,270,1,'#85a1fa')
  box(0,360,270*clamp(t/53),2,'#4dffff')
  if(t>=plateStart)return plates(p,g,t,hide)
  const speed=220/1.45
  const bright=feedback && t-feedback.time<.16 && feedback.result!=='MISS'
  const color=bright?'#ffffff':'#8cfbff'
  box(0,393,270,50,'#050d2d')
  for(let k=-1;k<=4;k++) {
    const x=50+speed*(k*.5-t%.5)
    box(x,394,1,47,'#202854')
    box(x,389,1,4,'#6978a7')
    box(x,443,1,4,'#6978a7')
    for(let j=1;j<8;j++)box(x+j*speed/16,417,3,1,'#394b7b')
  }
  box(0,393,270,1,'#485492')
  box(0,442,270,1,'#485492')
  box(0,394,49,48,'#10122f')
  light(50,418,bright?41:26,bright?'#45efffb0':'#007dff70')
  box(49,391,2,54,color)
  for(const y of [388,448]){
    const d=y===388?1:-1
    poly([43,y,57,y,50,y+7*d],color)
    line(44,y-2*d,56,y-2*d,color)
  }
  for(let i=g.index;i<notes.length;i++){
    const n=notes[i]
    if(n.type==='plate')break
    const x=Math.round(50+(n.time-t)*speed)
    if(x>287)break
    if(n.type==='tap') {
      slab(p,x-10,408,21,21,ice)
      box(x-3,415,7,7,'#1163b1')
      box(x-2,416,4,4,'#d6ffff')
    } else if(n.type==='hold') {
      const end=x+Math.round(n.duration*speed), start=g.hold&&i===g.index?Math.min(50,end):x
      slab(p,start-5,407,end-start+11,23,gold)
      for(let j=start+3;j<end-6;j+=7)line(j,422,j+3,414,'#db821e')
      poly([end-5,407,end+5,407,end,413],'#090f32')
      poly([end-5,430,end+5,430,end,424],'#090f32')
      box(end-1,412,2,13,'#ffffff')
    } else {
      slab(p,x-12,406,25,25,rose)
      arrow(p,x,418,'#530e61')
    }
  }
  if(bright) {
    p.star(50,417,7)
    p.light(50,417,18,'#ffffffdd')
  }
  if(hide)return
  const next=g.next
  const label=t<2?'音符到达左侧亮线时出手':g.hold?'在缺口到达亮线时松开':next?.type==='plate'?'准备横划　·　四重和弦':
    next?.type==='hold'?'按住　→　松开':next?.type==='swipe'?'向任意方向划动':'点击'
  text(p,label,135,379,g.hold||next?.type==='hold'?gold[1]:next?.type==='swipe'?rose[1]:ice[0],10)
  slab(p,15,459,9,9,ice)
  text(p,'点按 F/J',49,467)
  slab(p,91,459,17,9,gold)
  text(p,'长按空格',137,467)
  slab(p,183,459,10,9,rose)
  text(p,'滑动 W/↑',224,467)
}
