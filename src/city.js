import {pen,surface,mix,clamp,smooth,random} from './pixel.js'

const sin=Math.sin, cos=Math.cos
export const step=7
export const tower=[ [5,36], [10,32], [15,27], [19,23], [22,18], [24,13] ]

export const orbit=t=>.59+t*.164+smooth((t-41)/10)*1.8
export const roofWidth=h=>tower.find(([limit])=>h<=limit*step)[1]

export function camera(time,h,shots,reduced=false) {
  let yaw=.59+sin(time*.34)*.08, tilt=.052, dist=222, y=238, focus=85
  if(shots) {
    const fly=smooth((time-.45)/1.66)
    const last=shots.findLastIndex(s=>time>=s[0])
    const a=shots[last], b=shots[last+1]||a
    const t=a===b?0:smooth((time-a[0])/(b[0]-a[0]))
    tilt=mix(a[1],b[1],t)
    dist=mix(a[2],b[2],t)
    yaw=orbit(time)
    tilt=mix(tilt,Math.max(.32,tilt),fly)
    const bob=reduced?0:3.1*sin(time*2.6)+.65*sin(time*11)
    y=mix(301,202,fly)+smooth((tilt-.63)/.6)*20+bob
    const clearance=18*smooth((h-70)/80)
    dist=mix(dist*.79,Math.min(dist*.88,115+Math.max(0,roofWidth(h)-13)*1.8)+clearance,fly)
    focus=mix(85,h-Math.min(10,h*.18)*(1-smooth(tilt)),fly)
  }
  const C=cos(yaw), S=sin(yaw), V=cos(tilt), U=sin(tilt), focal=257
  const project=(x,z,high)=>{
    const dz=x*S+z*C, dy=high-focus, depth=dist-dz*V-dy*U
    const k=focal/Math.max(4,depth)
    return [135+(x*C-z*S)*k,y+(dz*U-dy*V)*k,depth]
  }
  return {project,yaw,tilt,dist,horizon:y-focal*U/V}
}

function makeSky() {
  const p=pen(surface(1080,368)), {box,line,ramp,light,star}=p
  const rnd=random(164)
  box(0,0,1080,281,ramp(0,281,['#060d2a','#091649','#182787','#4242bc','#b95fe1','#ffaf9d']))
  box(0,281,1080,87,ramp(281,87,['#c676aa','#201559','#090f2a']))
  for(let i=0;i<1250;i++) {
    const x=rnd()*1080, y=rnd()*238
    if(i%26===1) star(x,y,i%3?1:2,'#99caff')
    else box(x,y,1,1,rnd()<.6?'#608fe3':'#f2fbff')
  }
  for(let i=0;i<13;i++) {
    const x=rnd()*1080, y=45+rnd()*145
    for(let j=0;j<29;j++) box(x+j,y-j*.48,1,1,j<6?'#cffaff':'#6aa0ff80')
    star(x,y,1)
  }
  for(const [x,y,r] of [[217,188,24],[743,181,18]]) {
    light(x,y,r*2.4,'#ffb9fa8f')
    for(let j=-r;j<=r;j++){
      const w=Math.round(Math.sqrt(r*r-j*j))
      box(x-w,y+j,2*w+1,1,j<-r*.25?'#fffceb':j<r*.3?'#fff1dc':'#ffd7dc')
      if(j>3 || rnd()>.7) box(x-w,y+j,Math.floor(w*(rnd()*.23+.18)),1,'#ffbde1')
    }
    for(let i=0;i<18;i++){
      const dx=rnd()*1.2-.6, dy=rnd()*1.2-.6
      box(x+dx*r,y+dy*r,1+rnd()*4,1+rnd()*2,'#ffcfde')
    }
  }
  // Wind-sheared cloud banks with stair-stepped sunlit edges.
  for(let layer=0;layer<3;layer++) for(let i=0;i<36;i++){
    const x=rnd()*1080, y=167+layer*32+rnd()*43
    const shade=['#4838ab','#904bcc','#df72bd'][layer]
    const edge=['#7762df','#ee8ce6','#ffb599'][layer]
    const n=6+Math.floor(rnd()*15)
    if(Math.abs(x-217)<n*4+15 && y<197) continue
    for(let j=-n;j<n;j++){
      const h=Math.floor((1+cos(j/n*3))*(1+rnd()*2+sin(i)*1.2))*2
      box(x+4*j,y-h,6,h+1,shade)
      if(h>3) box(x+4*j,y-h,4,1,edge)
    }
    box(x-24,y+4,16+rnd()*58,1,edge)
    box(x-5,y+6,5+rnd()*34,1,edge)
  }
  for(let x=0;x<1080;x+=2) {
    const h=12+Math.floor(5*sin(x*.04)+rnd()*4)
    box(x,283-h,2,h+16,'#9c59a6')
  }
  for(let l=0;l<2;l++) for(let i=0;i<190;i++) {
    const x=rnd()*1080,w=4+rnd()*8,h=10+rnd()*30+l*11
    const c=l?'#352877':'#7943a5'
    box(x,302-h+l*9,w,h+20,c)
    if(i%3) box(x+1,298-h+l*9,w*.58,7,c)
    if(!(i%4)) line(x+2,288-h+l*9,x+2,302-h+l*9,c)
    for(let j=0;j<h-4;j+=4) if(rnd()<.45) box(x+1,304-h+l*9+j,w*.37,1,l?'#c561ae':'#ffadbd')
  }
  return p.ctx.canvas
}

const sky=makeSky()
export function scenery(canvas) {
  const p=pen(canvas.getContext('2d'))
  const w=canvas.width
  p.ctx.drawImage(sky,0,0,w,320,0,0,w,480)
  p.box(0,0,w,480,p.ramp(0,480,['#0205187a','#04061cae','#020417eb']))
}

const blocks=[]
const rnd=random(83)
for(let i=-7;i<=7;i++) for(let j=-7;j<=7;j++){
  const d=Math.hypot(i,j)
  if(d<1.8 || d>7.5) continue
  const x=i*66, z=j*66, w=13+rnd()*11
  const h=d<3?10+rnd()*24:d<4.6?24+rnd()*45:35+rnd()*117
  blocks.push({x,z,w,h,id:blocks.length})
}
const corners=[[-1,1],[1,1],[1,-1],[-1,-1]]
function quad(p,a,b,c,d,color) {
  p.poly([a[0],a[1],b[0],b[1],c[0],c[1],d[0],d[1]],color)
}
function edge(p,a,b,c) {
  p.line(a[0],a[1],b[0],b[1],c)
}
function skyline(p,cam,time) {
  const {project:P}=cam
  const visible=[]
  for(const b of blocks) {
    const [x,y,d]=P(b.x,b.z,b.h)
    if(d<68 || x<-9400/d || x>270+9400/d || y>485 || (d<cam.dist && Math.abs(x-135)<98+6300/d)) continue
    if(P(b.x,b.z,0)[1]<-5) continue
    visible.push({...b,d})
  }
  visible.sort((a,b)=>b.d-a.d)
  for(const {x,z,w,h,id,d} of visible) {
    const fog=d>470?2:d>295?1:0
    const cols=[['#0a1031','#142052','#29387b'],['#201948','#28205e','#463793'],['#472570','#56368c','#8054b9']][fog]
    const lit=[['#4884cc','#ffab85','#6ec9ea'],['#7157b7','#f98caa','#8481d9'],['#8550af','#ff9cbe','#b478cb']][fog]
    function tier(width,y0,y1,windows) {
      const top=corners.map(([i,j])=>P(x+i*width,z+j*width,y1))
      const low=corners.map(([i,j])=>P(x+i*width,z+j*width,y0))
      for(let i=0;i<4;i++){
        const a=top[i],b=top[(i+1)%4],c=low[(i+1)%4],e=low[i]
        if((b[0]-a[0])*(e[1]-a[1])<(e[0]-a[0])*(b[1]-a[1])) continue
        quad(p,a,b,c,e,cols[i%2])
        if(windows && b[0]-a[0]>4) {
          const n=Math.min(9,Math.floor((b[0]-a[0])/3))
          const rows=Math.min(18,Math.floor((e[1]-a[1])/4))
          const rand=random(id*43+i)
          for(let k=1;k<n;k++) {
            const u=k/n
            const ax=mix(a[0],b[0],u),ay=mix(a[1],b[1],u),bx=mix(e[0],c[0],u),by=mix(e[1],c[1],u)
            if(id%7===0 && k===1) p.line(ax,ay,bx,by,id%2?'#ff488c':'#517df7')
            for(let j=1;j<rows;j++) if(rand()>.67) {
              p.box(mix(ax,bx,j/rows),mix(ay,by,j/rows),id%3?1:2,1,lit[rand()<.22?1:id%3===1?2:0])
            }
          }
        }
        edge(p,a,b,cols[2])
      }
      if(P(x,z,y1)[1]>cam.horizon) quad(p,...top,cols[2])
    }
    tier(w,0,h,true)
    tier(w*.65,h,h+5,false)
    if(id%3) {
      const a=P(x,z,h+5),b=P(x,z,h+12+id%16)
      edge(p,a,b,cols[1])
      if(sin(time*4+id)>.05) p.box(...b.slice(0,2),1,1,'#ff546d')
    }
  }
}
function streets(p,{project:P},time) {
  for(let i=-3;i<=3;i++) for(let j=-3;j<=3;j++){
    if(!i&&!j)continue
    const x=i*66,z=j*66, [u,v,d]=P(x,z,0)
    if(d<42||u<-300||u>580||v>800||v<-200)continue
    quad(p,...corners.map(([a,b])=>P(x+a*26,z+b*26,0)),'#19204c')
    for(const side of [-1,1]){
      const at=(k,off)=>P(x+side*30+k*(1-side)/2,z+side*30+k*(1+side)/2,off)
      edge(p,at(-35,0),at(35,0),'#88547f')
      for(let l=-30;l<35;l+=8) edge(p,at(l,0),at(l+2,0),'#ffc486')
      const pos=(time*19+37*i+j*59+800)%66-33
      edge(p,at(pos,1),at(pos+3,1),side>0?'#ffffd7':'#ff436e')
    }
  }
}

export function city(p,cam,time) {
  const y=Math.round(cam.horizon-279)
  p.box(0,0,270,480,'#0a0e2d')
  if(y>-367) {
    const x=Math.round(((cam.yaw-.59)*1080/(2*Math.PI)+1080)%1080)
    p.ctx.drawImage(sky,x,y)
    p.ctx.drawImage(sky,x-1080,y)
  }
  streets(p,cam,time)
  skyline(p,cam,time)
}

function rim(p,P,h,w,c) {
  let a=P(w,0,h)
  for(let k=1;k<=32;k++){
    const b=P(w*cos(k*Math.PI/16),w*sin(k*Math.PI/16),h)
    edge(p,a,b,c)
    a=b
  }
}
const faces=[
  ['#182c8f','#2358cd','#4597f2','#64d8fa','#bddfff'],
  ['#1f185f','#4c2aaa','#7442cb','#ad6afc','#fd9fea'],
  ['#0e358a','#0a75bd','#15c1e4','#75f8ff','#edffff']
]
const outline=[[-.78,1],[.78,1],[1,.78],[1,-.78],[.78,-1],[-.78,-1],[-1,-.78],[-1,.78]]
function platform(p,P,time) {
  const point=(a,r,h=0)=>P(r*cos(a),r*sin(a),h)
  const plate=(a,b,r,s,c)=>quad(p,point(a,r),point(b,r),point(b,s),point(a,s),c)
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,b=a+.19
    plate(a,b,0,61,'#070d28')
    plate(a,b,49,56,i%2?'#232452':'#202456')
    plate(a,b,40,47,'#18204a')
    plate(a,b,11,38,i%2?'#181842':'#111637')
    if(i%2) {
      plate(a+.04,b-.05,51,54,'#0a0f2b')
      edge(p,point(a+.03,55),point(b-.04,55),i%4===1?'#ffb471':'#7f8bff')
    } else {
      edge(p,point(a,46),point(a,51),'#7f90e6')
      plate(a+.03,b-.03,59,60,'#46629d')
    }
    if(i%8===Math.floor(time*4)%8)plate(a,b,42,44,'#4bfcff')
  }
}

// Select panes in screen space at impact, then keep the hole on that exact
// face as it rotates away. Each floor has its own facade and roof cells.
function brokenPane(p,wall,id,a,b,c,d) {
  const x=(a[0]+c[0])*.5, y=(a[1]+c[1])*.5
  for(const hit of wall.impacts) {
    if((x-hit.x)**2+(y-hit.y)**2<hit.radius**2)wall.broken.add(id)
  }
  if(!wall.broken.has(id))return false
  quad(p,a,b,c,d,'#0a0a28')
  p.poly([a[0],a[1],b[0],b[1],x,y],'#353577')
  edge(p,b,[x,y],'#9beafa')
  edge(p,d,c,'#8069df')
  return true
}

function glassDeck(p,P,w,h,damage,time,tilt,wall,levels) {
  const size=w*.225,at=(i,j)=>P(i*size,j*size,h+.14)
  for(let i=-4;i<4;i++) for(let j=-4;j<4;j++){
    const a=at(i+.04,j+.04), b=at(i+.96,j+.04), c=at(i+.96,j+.96), d=at(i+.04,j+.96)
    if(wall && brokenPane(p,wall,levels*256+160+(i+4)*8+j+4,a,b,c,d))continue
    const v=Math.sin((i+j*.7)*1.1+time*.7)
    const cracked=(i+4)+(j+4)*8<damage*64
    quad(p,a,b,c,d,cracked?'#27306d':v<-.4?'#28418e':v>.73?'#4363d3':'#344fb1')
    edge(p,a,b,'#5eaaf5')
    edge(p,a,d,'#6070d2')
    if(v>.65)quad(p,a,b,at(i+.97,j+.33),at(i+.03,j+.78),'#8fcffd6b')
    if(cracked && (i+j)%2===0)edge(p,b,d,'#accdff')
  }
  const [x,y]=P(0,0,h)
  p.light(x,y,tilt*30,'#e540ff77')
}

export function glassTower(p,cam,time,levels,sink,charge,tier,damage,wall) {
  const {project:P}=cam
  if(P(0,0,0)[1]<535) {
    platform(p,P,time)
    for(const r of [61,57,49,44,18]) rim(p,P,.5,r,r===57?'#fe5bb9':r===49?'#547dea':'#35327e')
  }
  const h=levels*step-sink
  const [tx,ty]=P(0,0,h)
  p.light(tx,ty,56,'#3f8aff77')
  if(!levels) {
    p.light(tx,ty,35,'#d143ff93')
    return [tx,ty]
  }
  const crown=levels===24 && cam.tilt<.26
  let roof
  for(let n=1;n<=levels;n++){
    const [bound,w]=tower.find(([limit])=>limit>=n)
    const high=n*step-(n===levels?sink:0)
    const low=(n-1)*step
    const lip=bound===n || n===levels
    const top=outline.map(([i,j])=>P(i*w,j*w,high))
    const bottom=outline.map(([i,j])=>P(i*w,j*w,low))
    const rail=n%5===0
    for(let k=0;k<8;k++){
      const a=top[k], b=top[(k+1)%8], e=bottom[k], f=bottom[(k+1)%8]
      if((b[0]-a[0])*(e[1]-a[1])<=(b[1]-a[1])*(e[0]-a[0])) continue
      if(Math.min(a[1],b[1])>481 || Math.max(e[1],f[1])<0) continue
      const c=faces[k%2?0:k%4===2?1:2]
      const point=(u,v)=>[mix(mix(a[0],b[0],u),mix(e[0],f[0],u),v),
        mix(mix(a[1],b[1],u),mix(e[1],f[1],u),v)]
      quad(p,a,b,f,e,c[0])
      const cols=k%2?2:Math.ceil(w*.32)
      const seed=random(n*17+k*123)
      for(let j=0;j<cols;j++){
        const u=j/cols, v=(j+.94)/cols
        const q=point(u,.08), r=point(v,.08), s=point(v,.86), t=point(u,.86)
        if(wall && brokenPane(p,wall,n*256+k*16+j,q,r,s,t))continue
        const shine=sin(j*.9+n*.33+cam.yaw*2)>.56
        quad(p,q,r,s,t,c[shine?2:1])
        quad(p,q,r,point(v,.33),point(u,.7),c[shine?3:2]+'b8')
        edge(p,q,t,c[seed()<.22?4:3])
        if(seed()<.38) edge(p,point(u,.68),point((u+v)/2,.68),seed()<.25?'#ffdeaa':c[4])
        if(n===levels && damage>(j+1)/(cols+1)) edge(p,q,s,'#fffaff')
      }
      edge(p,a,b,lip?'#efffff':rail?'#ff79c6':c[3])
      edge(p,a,e,c[4])
      if(k%2) {
        const neon=k%4===3?'#ff59c7':'#98ffff'
        edge(p,point(.5,0),point(.5,1),neon)
        if(lip) p.star(a[0],a[1],2,neon)
      } else if(cols>=5){
        for(const j of [1,cols-1]){
          const u=j/cols
          edge(p,point(u,0),point(u,1),'#101859')
          edge(p,point(u+.025,0),point(u+.025,1),k%4?'#ff79df':'#aaffff')
        }
      }
    }
    if(lip) {
      const overhead=ty>=cam.horizon
      if(overhead || high<h-(cam.horizon-ty)*cam.dist/257)
        p.poly(top.flatMap(a=>a.slice(0,2)),'#273593')
      for(let i=0;i<8;i++) {
        edge(p,top[i],top[(i+1)%8],i%2?'#fff5ff':'#80faff')
        if(n===levels && overhead) edge(p,top[i],[tx,ty],'#6591ff')
      }
      roof=w
    }
  }
  if(cam.tilt>.28 && roof>14)glassDeck(p,P,roof,h,damage,time,cam.tilt,wall,levels)
  if(ty>=cam.horizon) for(const s of [.88,.72,.43,.31]){
    const v=outline.map(([i,j])=>P(i*s*roof,j*s*roof,h+.3))
    for(let i=0;i<8;i++) edge(p,v[i],v[(i+1)%8],s===.72?'#e659dd':'#69eaff')
  }
  if(crown) {
    for(const [x,dh] of [[-8,9],[8,13],[0,24]]) {
      const a=P(x,0,h),b=P(x,0,h+dh)
      edge(p,a,b,'#cbfbff')
      p.box(a[0]-1,b[1]+dh*.46,3,dh*.68,'#91dfff')
      p.light(b[0],b[1],7,'#ff4fc58f'); p.star(b[0],b[1],x?1:2,'#ff8dd9')
    }
  } else {
    const r=4+charge*5+sin(time*6)
    p.light(tx,ty,20+r,charge?'#ffc644bf':'#ff29a995')
    p.poly([tx-r,ty,tx,ty-r,tx+r,ty,tx,ty+r],charge?'#fff5a4':'#ff71e6')
    p.star(tx,ty,3)
  }
  if(tier) rim(p,P,h-1,roof+4+sin(time*6)*2,tier===2?'#ff83e1':'#7dfaff')
  return [tx,ty]
}
