import {pen,clamp,smooth,logo,letters,jewel,ice,rose,random,mix} from './pixel.js'
import {city,glassTower,camera,step} from './city.js'
import {guns,weapon,weaponState,ring,flyingMagazine,electric} from './guns.js'
import {chart,reloadPrompt,reloadTiming,flightTime,speed,songDuration,great} from './game.js'
import {target,targets,sight} from './targets.js'
import {cabin} from './cabin.js'
import {controls,reloadCue} from './controls.js'
import {guard,shatter,counterfire} from './guards.js'

const rnd=random(983)
const wordmark=logo()
const colors={PERFECT:'#76ffff',GREAT:'#ffda6b',MISS:'#ff79aa','AUTO SAVE!':'#fff2ac'}
function cracks(p,x,y,r,k) {
  for(let i=0;i<7;i++) {
    let a=x,b=y
    for(let j=1;j<=3;j++) {
      const f=i*3.59+Math.sin(i*j*17)*.32
      const u=x+Math.cos(f)*r*j/3,v=y+Math.sin(f)*k*r*j/3
      p.line(a,b,u,v,'#fffaff')
      a=u;b=v
    }
  }
}

function note(p,x,y) {
  p.box(x-4,y+1,5,4,'#ffffff')
  p.box(x,y-6,2,10,'#ffffff')
  p.box(x+1,y-6,4,2,'#ffffff')
  p.box(x+4,y-5,2,3,'#ffffff')
}

// On tall floors hit the far-left edge of the base so the controls never
// obscure the detonation. Move to the near edge as the view pitches down.
function landing(cam,h) {
  const a=cam.yaw,z=17-36*clamp((h-70)/60)
  return cam.project(-48*Math.cos(a)+z*Math.sin(a),48*Math.sin(a)+z*Math.cos(a),1)
}

export class Scene {
  constructor(canvas) {
    this.p=pen(canvas.getContext('2d',{alpha:false}))
    this.reset()
  }
  reset() {
    this.levels=24
    this.wall={broken:new Set(),impacts:[]}
    this.particles=[]
    this.shots=[]
    this.feedback=null
    this.aim=[135,226]
    this.reload={time:-2,duration:.4}
    this.shake=0
    this.sinking=null
    this.remaining=24
    this.last=0
    this.freeze=-1
  }
  menu(time,gun) {
    const p=this.p,cam=camera(time,168)
    city(p,cam,time)
    glassTower(p,cam,time,24,0,0,0,0)
    for(let i=0;i<2;i++){
      p.ctx.save()
      p.ctx.translate(i?105:165,39)
      p.ctx.scale(i?.69:-.69,.69)
      weapon(p,gun,time,[135,200],0,-1,0,{type:1-i,progress:1})
      p.ctx.restore()
    }
    for(let j=0;j<12;j++){
      const x=(j*73+14)%268,y=330-(time*7+j*133)%205
      if(Math.abs(x-135)<45)continue
      jewel(p,x+Math.sin(j+time)*3,y,2+j%2,3+j%3,j%3?ice:rose)
    }
    p.ctx.drawImage(wordmark,0,0)
  }
  fire(e) {
    if(!e.pulse)this.feedback=e
    if(e.result==='MISS'){
      if(e.note.type==='tap'||e.note.type==='swipe')this.shots.push({...e,flight:.082})
      return
    }
    const mag=e.note.type==='swipe'
    const shot={...e,mag,base:mag&&e.direction===1,flight:flightTime(e)}
    if(mag){
      Object.assign(shot,reloadTiming(e))
      this.reload=shot
    }
    this.shots.push(shot)
  }
  burst(x,y,e,gun) {
    const perfect=e.result!=='GREAT'
    const final=e.collapse&&this.levels===1
    const count=final?640:e.collapse?146:e.pulse?22:e.mag?122:perfect?48:25
    const palette=e.base?['#ff6b38','#ff394f','#ffcd58','#fff9cc','#e486ff']:[...ice,...rose,'#ffffff','#ffd890',guns[gun].colors[1]]
    this.shake=Math.max(this.shake,final?4:e.pulse?1.1:perfect?2.25:1.3)
    const at=e.time+e.flight
    if(!e.pulse)this.freeze=at+(perfect?.04:.032)
    if(e.collapse) {
      this.remaining=Math.min(this.remaining,24-e.cleared)
      this.sinking=at+.03
    }
    if(e.mag) this.shake=Math.max(this.shake,3)
    for(let i=0;i<count;i++){
      const angle=rnd()*6.283
      const speed=(final?245:e.collapse?180:110)*(.3+rnd())
      const pane=e.pane && i%2
      this.particles.push({x:(pane?e.pane.x:x)+rnd()*9-5,y:(pane?e.pane.y:y)+rnd()*8-4,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed-50,
        rot:angle,spin:rnd()*14+3,age:0,life:final?1.75:.36+rnd()*.55,size:1+rnd()*(e.collapse?5:3),
        color:palette[Math.floor(rnd()*palette.length)],square:rnd()<.3})
    }
  }
  fragments(dt) {
    const {box,poly,line}=this.p
    this.particles=this.particles.filter(a=>{
      a.x+=a.dx*dt; a.dy+=320*dt; a.y+=a.dy*dt
      a.age+=dt; a.rot+=dt*a.spin
      if(a.age>a.life||a.y>480||a.x<-10||a.x>280)return false
      const w=a.size*(1-a.age/a.life),v=Math.cos(a.rot)*w,u=Math.sin(a.rot)*w
      if(w<1)box(a.x,a.y,1,1,a.color)
      else {
        const {x,y}=a
        const pts=[x+v,y+u,x-u,y+v,x-v,y-u]
        if(a.square)pts.push(x+u,y-v)
        poly(pts,a.color)
        if(v>0)line(x+v,y+u,x-u,y+v,'#ffffff')
      }
      return true
    })
  }
  play(g,t,gun,hide,reduced=false) {
    const p=this.p, {ctx,box,line,light,star}=p
    const dt=clamp(t-this.last,0,.06)
    this.last=t
    const tier=g.tier,fx=this.feedback
    const charge=g.hold?clamp((t-g.next.time)/g.next.duration,.12,1):0
    const overload=t*speed>=44||tier===2
    const slow=this.levels===0||t*speed>=50.8
    const freeze=t<this.freeze
    const sink=this.sinking===null?0:clamp((t-this.sinking)/.135)
    if(sink===1){
      this.levels=this.remaining
      this.sinking=null
    }
    const h=step*(this.levels-(sink===1?0:sink))
    const cam=camera((freeze?this.freeze-.034:t)*speed,h,chart.camera,reduced)
    const base=landing(cam,h)
    this.aim=target(cam,h,g.index)
    const look=sight(cam,h,g,t)
    const firing=fx && fx.note.type==='tap' && fx.result!=='MISS' && t-fx.time<.044
    const barrel=firing?target(cam,h,fx.index):look
    let kick=0
    this.wall.impacts.length=0
    for(const s of this.shots){
      if(!s.hit && t-s.time>=s.flight && s.result!=='MISS' && s.note.type!=='plate'){
        const [x,y,scale]=target(cam,h,s.index)
        const [u,v]=cam.project(0,0,h)
        s.pane=s.base?{x:base[0]+17,y:base[1]-8,radius:33}:
          {x:mix(x,u,.18),y:scale?y+27*scale+4:v+(s.pulse?8*Math.sin(s.pulse*2):3),radius:s.mag?28:s.collapse?21:13}
        this.wall.impacts.push(s.pane)
      }
      if(!s.mag&&s.result!=='MISS')kick=Math.max(kick,clamp(1-(t-s.time)/.135)*(s.pulse?.46:1))
    }
    ctx.save()
    if(!reduced)ctx.translate(Math.round(this.shake*Math.sin(t*97)),Math.round(this.shake*Math.cos(t*141)))
    this.shake*=Math.exp(-dt*17)
    city(p,cam,t)
    glassTower(p,cam,t,this.levels,sink===1?0:sink*step,charge,tier,g.damage,this.wall)
    ctx.restore()
    // Quiet the city and tower before drawing the weapons, targets and HUD.
    ctx.save()
    ctx.globalCompositeOperation='saturation'
    box(0,0,270,480,'rgba(119,119,119,.19)')
    ctx.restore()
    box(0,0,270,480,'#07102915')
    const tint=guns[gun].colors[1]
    const pose=weaponState(t,this.reload)
    cabin(p,t,cam.tilt,reduced)
    const load=t-this.reload.time
    const cue=reloadPrompt(g.next,t)
    const pending=g.next?.type==='swipe' && g.next.time-t<=1.35
    const prep=pending?g.approach(t):0
    const age=fx?.note.type==='tap' && fx.result!=='MISS'?t-fx.time:1
    const press=g.hold?1:smooth(age/.037)*(1-smooth((age-.085)/.115))
    const {muzzle,port}=weapon(p,gun,t,barrel,reduced?kick*.3:kick,load,charge,pose,
      {reduced,hide,press,tilt:cam.tilt,prep,reload:this.reload})
    if(g.hold) {
      const [x,y]=this.aim,[u,v]=muzzle
      for(let j=-2;j<=2;j++)line(u+j,v,x+j,y,j===0?'#fffdf2':'#ffb542bb')
      electric(p,u-6,v,x-9,y,t,'#fffa9c')
      electric(p,u+6,v,x+9,y,t+.4,'#fff5b5')
      cracks(p,x,y,charge*48,.6)
      for(let j=0;j<3;j++){
        const a=t*18+j*2.094
        const bx=x+Math.cos(a)*20,by=y+Math.sin(a)*19
        electric(p,u,v,bx,by,t+j,'#ffbb56')
        star(bx,by,3,'#ffdb85')
      }
      light(x,y,14+charge*15,'#ffe773b6')
    }
    this.shots=this.shots.filter(s=>{
      const age=t-s.time
      const progress=clamp(age/s.flight)
      const roof=target(cam,h,s.index)
      const pos=s.base?base:roof
      const [x,y]=pos
      const enemy=!s.base && (s.note.type==='tap'||s.note.type==='swipe')
      if(enemy && progress<1)guard(p,pos,1,Math.round(progress*2))
      if(s.base && age<.21)guard(p,roof,0,0,1-age/.21)
      if(s.result==='MISS'){
        counterfire(p,pos,age)
        return age<.34
      }
      if(s.mag && age<s.eject)return true
      s.origin??=s.mag?port:muzzle
      const [u,v]=s.origin
      if(progress<1) {
        if(s.mag){
          const q=clamp((age-s.eject)/(s.flight-s.eject))
          const path=k=>[mix(u,x,k)-Math.sin(k*Math.PI)*(s.base?43:26),mix(v,y,k)-4*k*(1-k)*(s.base?57:76)]
          for(let j=1;j<=7;j++){
            const f=clamp(q-j*.026)
            line(...path(f),...path(Math.min(q,f+.026)),j>4?'#ff6eae99':'#ffb4e1')
          }
          flyingMagazine(p,gun,...path(q),q)
        } else {
          const bx=mix(u,x,progress),by=mix(v,y,progress)
          const tail=clamp(progress-(tier?.84:.56))
          line(mix(u,x,tail),mix(v,y,tail),bx,by,tint)
          line(mix(u,x,tail)+1,mix(v,y,tail),bx+1,by,'#f1ffff')
          light(bx,by,14,tint+'d0')
          if(!s.pulse)note(p,Math.round(bx),Math.round(by))
        }
        return true
      }
      const elapsed=age-s.flight
      if(s.note.type==='tap' && elapsed<.04){
        const tail=elapsed/.04
        line(mix(u,x,tail),mix(v,y,tail),x,y,tint+'a8')
      }
      if(!s.hit) {
        s.hit=true
        this.burst(x,y,s,gun)
      }
      if(enemy)shatter(p,x,y+9*pos[2],elapsed)
      if(s.base && elapsed<.32){
        const k=elapsed/.32
        light(x,y,60*(1-k),'#ff7526db')
        star(x,y,30*(1-k),'#fff18b')
        for(let j=0;j<3;j++){
          const a=clamp(k*1.4-j*.18)
          if(a===0||a===1)continue
          const [u,v]=cam.project(0,0,h*a)
          ring(p,u,v,58-16*a,j?'#ff8f35':'#fff392',.32)
        }
      }
      if(elapsed<.033)cracks(p,x,y,s.collapse?60:32,.55+cam.tilt*.25)
      if(s.pane && elapsed<.135) {
        const {x:u,y:v}=s.pane
        ctx.globalAlpha=1-elapsed/.135
        cracks(p,u,v,s.collapse?56:28,.85)
        light(u,v,32,'#64eeffc3')
        ctx.globalAlpha=1
      }
      if(elapsed<.06) {
        light(x,y,s.mag?52:32,'#f8faffbf')
        star(x,y,s.mag?20:10,'#ecffff')
      }
      if((s.mag||s.pulse||s.collapse)&&elapsed<.19){
        const r=(s.mag?91:s.pulse?30:52)*Math.sqrt(elapsed/.19)
        ctx.globalAlpha=clamp(1-elapsed/.19)
        ring(p,x,y,r,s.mag?'#ff9dd8':s.pulse?'#ffcf63':'#aeffff',.62)
        ring(p,x,y,r*.84,'#ffffff',.63)
        ctx.globalAlpha=1
      }
      if(!s.pulse && elapsed<(s.note.type==='tap'?.18:.33)) {
        const c=s.note.pitch.replace('b','♭')
        const px=clamp(x+(x>135 && !cue?45:-45),32,238), py=y-23-elapsed*65
        letters(p,c,px,py+1,'#111537',2)
        letters(p,c,px,py,'#ffffda',2)
      }
      return elapsed<(s.pulse?.19:.34)
    })
    this.fragments(freeze?0:dt*(slow?.58:1))
    if(overload) {
      for(let i=0;i<480;i+=4)box(0,i,270,1,'#24104c1d')
      for(let i=0;i<3;i++)box(i?270-i:0,0,1,480,'#fe5dce')
      for(let i=0;i<2;i++){
        const side=i?269:0
        for(let j=0;j<20;j++) {
          const dx=k=>side+(i?-1:1)*(1+Math.sin(k*75+t*25))*4
          line(dx(j),j*24,dx(j+1),(j+1)*24,'#cb90ff')
        }
      }
    }
    if(!hide) {
      box(0,0,270,69,p.ramp(0,69,['#050827ee','#05092790','#06093200']))
      letters(p,'FLOORS',31,14,'#9fd5ff')
      letters(p,String(24-this.levels).padStart(2,'0')+'/24',32,26,'#ffffff',2)
      if(g.auto)letters(p,'DEMO',135,12,'#ffbbee',1,2)
      if(g.combo) {
        letters(p,g.combo,135,29,'#24255b',3,2,.55)
        letters(p,g.combo,135,27,'#ffffff',3,2,.55)
        letters(p,'COMBO',135,52,'#aafcff',1,2)
      }
      if(fx && t-fx.time<.45){
        const yy=78+Math.floor(Math.max(0,.08-(t-fx.time))*40)
        p.poly([61,yy+18,70,yy-4,209,yy-4,200,yy+18],'#080e33c4')
        letters(p,fx.result,135,yy+2,'#151037',2,2,.4)
        letters(p,fx.result,135,yy,colors[fx.result],2,2,.4)
      }
      if(g.charges)letters(p,'SAVE X'+g.charges,31,47,'#ffed9f')
    }
    if(!g.next && t*speed>51.75) {
      p.poly([49,148,58,140,221,140,221,186,212,194,49,194],'#070b2ee3')
      line(58,140,221,140,'#61faff')
      line(49,194,212,194,'#f17aff')
      const msg=g.cleared===24?'CLEAR':'FINISH'
      letters(p,msg,135,151,'#4747b5',3,3,.6)
      letters(p,msg,135,149,'#e3ffff',3,3,.6)
      letters(p,g.cleared+'/24 FLOORS',135,179,'#87ffff',1,2)
    }
    targets(p,g,t,cam,h,hide,this.shots,reduced)
    if(cue)reloadCue(p,cue,hide,reduced)
    else if(fx?.note.type==='swipe' && t-fx.time<.23){
      const direction=fx.note.direction
      const offset=clamp(fx.time-fx.note.time,-great,great)*direction
      const ready=fx.result==='PERFECT'||fx.result==='AUTO SAVE!'
      reloadCue(p,{direction,offset,ready},hide,reduced,t-fx.time)
    }
    if(!hide){
      const accent=pose.type?'#ffcf6c':tint
      controls(p,g,t,fx,cue)
      letters(p,pose.type?'CANNON':'RIFLE',27,465,accent)
      const fill=pose.type?charge:clamp(load/this.reload.duration)
      for(let i=0;i<10;i++)box(51+i*5,466,4,4,fill*10>i?accent:'#333857')
      box(0,478,270*clamp(t/songDuration),2,accent)
    }
  }
}
