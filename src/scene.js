import {pen,clamp,logo,letters,jewel,ice,rose,random} from './pixel.js'
import {city,glassTower,camera,step} from './city.js'
import {guns,cannon} from './guns.js'
import {chart} from './game.js'
import {track} from './track.js'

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

export class Scene {
  constructor(canvas) {
    this.p=pen(canvas.getContext('2d',{alpha:false}))
    this.reset()
  }
  reset() {
    this.levels=24
    this.particles=[]
    this.shots=[]
    this.feedback=null
    this.left=0
    this.shake=0
    this.sinking=null
    this.last=0
    this.freeze=-1
    this.flash=0
  }
  menu(time,gun) {
    const p=this.p,cam=camera(time,168)
    city(p,cam,time)
    glassTower(p,cam,time,24,0,0,0,0)
    for(let i=0;i<2;i++)cannon(p,i,gun,0,0,0,time)
    for(let j=0;j<12;j++){
      const x=(j*73+14)%268,y=330-(time*7+j*133)%205
      if(Math.abs(x-135)<45)continue
      jewel(p,x+Math.sin(j+time)*3,y,2+j%2,3+j%3,j%3?ice:rose)
    }
    p.ctx.drawImage(wordmark,0,0)
  }
  fire(e) {
    this.feedback=e
    if(e.result==='MISS')return
    const rapid=e.note.type==='swipe'||e.note.type==='plate'
    const sides=e.note.type==='tap'?[this.left++%2]:[0,1]
    for(let i=0;i<(rapid?3:1);i++)
      this.shots.push({...e,sides,time:e.time+i*.048,collapse:e.collapse&&i===0,echo:i>0})
  }
  burst(x,y,e,gun) {
    const perfect=e.result!=='GREAT'
    const final=e.collapse&&this.levels===1
    const count=final?540:e.echo?15:e.collapse?125:perfect?49:25
    const palette=[...ice,...rose,'#ffffff','#ffd890',guns[gun].colors[1]]
    this.shake=Math.max(this.shake,final?4:e.echo?1:perfect?2.25:1.3)
    if(!e.echo)this.freeze=e.time+.108+(perfect?.04:.032)
    if(e.collapse)this.sinking=e.time+.14
    this.flash=e.time+.155
    for(let i=0;i<count;i++){
      const angle=rnd()*6.283
      const speed=(final?245:e.collapse?180:110)*(.3+rnd())
      this.particles.push({x:x+rnd()*9-5,y:y+rnd()*8-4,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed-50,
        rot:angle,spin:rnd()*14+3,age:0,life:final?1.75:.36+rnd()*.55,size:1+rnd()*(e.collapse?5:3),
        color:palette[Math.floor(rnd()*palette.length)],square:rnd()<.3})
    }
  }
  fragments(dt) {
    const {box,poly,line}=this.p
    this.particles=this.particles.filter(a=>{
      a.x+=a.dx*dt; a.dy+=320*dt; a.y+=a.dy*dt
      a.age+=dt; a.rot+=dt*a.spin
      if(a.age>a.life||a.y>368||a.x<-10||a.x>280)return false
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
    const overload=t>=44||tier===2
    const slow=this.levels===0||t>=50.8
    const freeze=t<this.freeze
    const sink=this.sinking===null?0:clamp((t-this.sinking)/.135)
    if(sink===1){
      this.levels--
      this.sinking=null
    }
    const h=step*(this.levels-(sink===1?0:sink))
    const cam=camera(freeze?this.freeze-.034:t,h,chart.camera)
    const recoil=[0,0]
    for(const s of this.shots) {
      const age=t-s.time
      if(age>=0) for(const side of s.sides)recoil[side]=Math.max(recoil[side],clamp(1-age/.16))
    }
    ctx.save()
    ctx.beginPath();ctx.rect(0,0,270,360);ctx.clip()
    if(!reduced)ctx.translate(Math.round(this.shake*Math.sin(t*97)),Math.round(this.shake*Math.cos(t*141)))
    this.shake*=Math.exp(-dt*17)
    city(p,cam,t)
    const [x,y]=glassTower(p,cam,t,this.levels,sink===1?0:sink*step,charge,tier,g.damage)
    const tint=guns[gun].colors[1]
    const muzzles=[0,1].map(i=>cannon(p,i,gun,recoil[i],charge,overload?2:tier,t))
    if(charge) {
      for(const [u,v] of muzzles){
        line(u-1,v,x-1,y,'#ffa530');line(u,v,x,y,'#fffccb')
        line(u+1,v,x+1,y,'#ffce59')
      }
      cracks(p,x,y,charge*39,.6)
      light(x,y,14+charge*15,'#ffe773b6')
    }
    this.shots=this.shots.filter(s=>{
      const age=t-s.time
      if(age<0)return true
      if(age<.108) {
        for(const side of s.sides) {
          const [u,v]=muzzles[side],k=age/.108
          const bx=u+(x-u)*k, by=v+(y-v)*k
          const tail=clamp(k-(tier?.83:.42))
          line(u+(x-u)*tail,v+(y-v)*tail,bx,by,tint)
          line(u+(x-u)*tail+1,v+(y-v)*tail,bx+1,by,'#f1ffff')
          light(bx,by,14,tint+'d0')
          note(p,Math.round(bx),Math.round(by))
        }
      } else if(!s.hit) {
        s.hit=true
        this.burst(x,y,s,gun)
      }
      if(age>=.108 && age<.149)cracks(p,x,y,s.collapse?60:32,.55+cam.tilt*.25)
      if(!s.echo && age>.105) {
        const c=s.note.pitch.replace('b','♭')
        const px=x+(s.combo%2?63:-63), py=y-age*57
        letters(p,c,px,py+1,'#111537',2)
        letters(p,c,px,py,'#ffffda',2)
      }
      return age<(s.echo?.18:.44)
    })
    this.fragments(freeze?0:dt*(slow?.58:1))
    if(t<this.flash && t>.1) {
      light(x,y,44,'#f8faffbf')
      star(x,y,14,'#ecffff')
    }
    ctx.restore()
    if(overload) {
      for(let i=0;i<360;i+=4)box(0,i,270,1,'#24104c1d')
      for(let i=0;i<3;i++)box(i?270-i:0,0,1,360,'#fe5dce')
      for(let i=0;i<2;i++){
        const side=i?269:0
        for(let j=0;j<15;j++) {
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
        const yy=328+Math.floor(Math.max(0,.08-(t-fx.time))*40)
        p.poly([61,yy+18,70,yy-4,209,yy-4,200,yy+18],'#080e33c4')
        letters(p,fx.result,135,yy+2,'#151037',2,2,.4)
        letters(p,fx.result,135,yy,colors[fx.result],2,2,.4)
      }
      if(g.charges)letters(p,'SAVE X'+g.charges,31,47,'#ffed9f')
    }
    if(!g.next && t>51.75) {
      p.poly([49,148,58,140,221,140,221,186,212,194,49,194],'#070b2ee3')
      line(58,140,221,140,'#61faff')
      line(49,194,212,194,'#f17aff')
      const msg=g.cleared===24?'CLEAR':'FINISH'
      letters(p,msg,135,151,'#4747b5',3,3,.6)
      letters(p,msg,135,149,'#e3ffff',3,3,.6)
      letters(p,g.cleared+'/24 FLOORS',135,179,'#87ffff',1,2)
    }
    track(p,g,t,hide,fx)
  }
}
