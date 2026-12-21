import floorURL from './art/floors.png?inline'
import nightURL from './art/night.png?inline'
import {surface,pen,clamp,mix,smooth} from './pixel.js'
import {notes} from './game.js'

// Each row above the pier has two facade anchors and a roof or core anchor.
// Coordinates are in the unscaled 270 x 480 artwork, bottom floor first.
export const sites=[
  {id:'B1',name:'泳池别墅',rows:[[91,281,175,293,139,258],[94,239,175,247,138,212]]},
  {id:'B2',name:'玻璃坡屋',rows:[[95,286,171,299,132,262],[92,252,172,262,135,231],[102,209,171,201,135,193]]},
  {id:'B3',name:'空中庭院',rows:[[91,288,174,295,135,258],[90,256,172,262,135,229],[94,226,172,236,135,204],[92,199,171,206,135,172],[99,171,171,177,133,140]]},
  {id:'C1',name:'星环别墅',rows:[[91,282,174,299,135,264],[89,247,173,258,143,186]]},
  {id:'C2',name:'星轨天文馆',rows:[[90,297,175,298,135,259],[94,262,174,263,135,233],[99,217,170,217,135,197]]},
  {id:'C3',name:'音叉双塔',rows:[[87,292,174,309,135,267],[87,262,174,274,135,232],[88,222,173,249,135,232],[88,195,173,222,135,232],[88,164,173,190,135,192]]}
]
const tiles=new Image(),sky=new Image()
tiles.src=floorURL
sky.src=nightURL
function layer(ctx,id,row) {
  ctx.drawImage(tiles,id*270,row*272,270,272,0,96,270,272)
}
function night(p,x,y) {
  p.box(0,0,270,480,'#090e29')
  p.ctx.drawImage(sky,x-4,y,278,490)
}
export function showcase(p,id,t) {
  night(p,0,0)
  const n=sites[id].rows.length,ctx=p.ctx
  ctx.save()
  const scale=n===5?.83:n===3?.94:1
  ctx.translate(135,316+Math.round(1.4*Math.sin(1.6*t)))
  ctx.scale(scale,scale)
  ctx.translate(-135,-354)
  for(let i=0;i<=n;i++)layer(ctx,id,i)
  ctx.restore()
}

export class Building {
  constructor(id) {
    this.id=id
    this.rows=sites[id].rows
    this.floor=this.rows.length
    this.cleared=0
    this.x=this.y=0
    this.zoom=1
    this.top=pen(surface())
  }
  get row() {
    return this.rows[this.floor-1]||[86,300,173,300,135,302]
  }
  project(x,y) {
    return [Math.round(this.x+135+(x-135)*this.zoom),Math.round(this.y+y*this.zoom)]
  }
  point(i) {
    const n=notes[i],row=this.row
    if(n?.type==='plate'||!n)return this.project(135,this.floor?row[5]:302)
    if(n.type!=='tap')return this.project(row[4],row[5])
    const j=i%2*2
    const [dx,dy]=[[0,0],[9,6],[-8,-6],[6,-9],[-10,4]][Math.floor(i/2)%5]
    let x=row[j]+dx,y=row[j+1]+dy
    // Give the adjacent HOLD circle its own space, even in the preview.
    if((notes[i-1]?.type==='hold'||notes[i+1]?.type==='hold') && Math.abs(y-row[5])<50){
      x=row[4]+(j?48:-48)
      y=row[j+1]
    }
    if(j && (notes[i-1]?.type==='swipe'||notes[i+1]?.type==='swipe'))x=Math.min(x,174)
    return this.project(x,y)
  }
  hit(shot,x,y) {
    const {ctx,poly,line}=this.top
    this.cleared=Math.max(this.cleared,shot.cleared)
    if(!this.floor)return
    // Cut through the glass, leaving backlit strips of the steel frame.
    const r=shot.mag?22:shot.pulse?7:shot.collapse?18:12
    const u=shot.base?this.row[0]:Math.round(135+(x-135-this.x)/this.zoom)
    const v=shot.base?this.row[1]:Math.round((y-this.y)/this.zoom)
    const seed=shot.index+(shot.pulse||0)
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    const pts=[]
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=r*(.65+.4*Math.sin(i*19.5+seed))
      const dx=Math.cos(a),dy=Math.sin(a)*.75
      pts.push(u+dx*b,v+dy*b)
      if(i%2)line(u,v,u+dx*r*1.4,v+dy*r*1.4,'#ccfbff')
    }
    poly(pts,'#0a1027')
    line(u-r*.6,v-r*.4,u+r*.6,v+r*.4,'#495678')
    line(u-r*.5,v+r*.4,u+r*.4,v-r*.5,'#8ec1d4')
    for(let i=0;i<4;i++) {
      const a=seed*2+i*1.57
      const x=u+r*.56*Math.cos(a),y=v+r*.46*Math.sin(a)
      line(x,y,x+2,y-1,i%2?'#94ecff':'#627096')
    }
    ctx.globalCompositeOperation='destination-out'
    poly([u-r*.45,v-1,u+r*.43,v-r*.38,u+r*.1,v+r*.4],'#000')
    ctx.restore()
  }
  expose() {
    const {ctx,line,poly,box}=this.top
    layer(ctx,this.id,this.floor)
    // Broken conduits and an open shaft on the newly exposed roof.
    if(this.id===5 && this.floor>1)return
    const x=this.row[4],y=this.row[5]
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    for(const d of [-1,1]){
      line(x-50,y-20*d,x+50,y+20*d,'#425573')
      line(x-50,y-20*d+1,x+50,y+20*d+1,'#ffffff66')
    }
    for(const [w,c] of [[30,'#243052'],[26,'#859bc3'],[24,'#0a122d'],[18,'#354563'],[15,'#121933']]){
      poly([x-w,y,x,y-w*.42,x+w,y,x,y+w*.42],c)
    }
    for(let j=-1;j<=1;j++){
      line(x-6+j*6,y-3,x+6+j*6,y+2,'#6a80ad')
      for(const d of [-1,1]){
        const a=x+j*17,b=y+d*(12-5*Math.abs(j))
        box(a-2,b-6,5,7,'#2a3756')
        box(a-2,b-6,4,2,this.id<3?'#a9faff':'#ffbc79')
        box(a-1,b-4,1,4,'#8292bd')
      }
    }
    ctx.restore()
  }
  update(t,g,reduced) {
    if(!this.loaded && tiles.naturalWidth){
      layer(this.top.ctx,this.id,this.floor)
      this.loaded=true
    }
    // Never move the deck under a held beam or during a quick run of taps.
    // Leave 200 ms to settle before the next orange frame.
    const busy=g.hold || (g.next && g.next.time-t<.45)
    const next=this.rows.length-Math.floor(this.rows.length*Math.min(20,this.cleared)/20)
    if(next<this.floor && !busy){
      this.fall={start:t,sheet:this.top.ctx.canvas,y:this.y}
      this.top=pen(surface())
      this.floor=next
      if(next)this.expose()
    }
    if(this.cleared===24 && !this.gone){
      this.gone=true
      layer(this.top.ctx,this.id,0)
      this.fall={start:t,sheet:this.top.ctx.canvas,y:this.y}
    }
    const start=reduced?1:smooth(t/1.7)
    const motion=reduced?0:1
    this.zoom=1+motion*start*(.06+.12*smooth((t-35)/15))
    this.x=Math.round(motion*2*Math.sin(t*1.34))
    const focus=(this.row[1]+this.row[3])/2
    let y=mix(-24,Math.min(8,202-focus*this.zoom),start)
    if(this.fall){
      y=mix(this.fall.y,y,smooth((t-this.fall.start)/.2))
      if(t-this.fall.start>.34)this.fall=null
    }
    this.y=Math.round(y+motion*1.5*Math.sin(t*2.7))
  }
  draw(p,t,reduced) {
    const {ctx}=p
    night(p,Math.round(this.x*.4),Math.round(this.y*.22)-3)
    p.box(0,0,270,480,'#050c294d')
    ctx.save()
    ctx.translate(135+this.x,this.y)
    ctx.scale(this.zoom,this.zoom)
    ctx.translate(-135,0)
    if(!this.gone){
      for(let i=0;i<this.floor;i++)layer(ctx,this.id,i)
      if(this.floor)ctx.drawImage(this.top.ctx.canvas,0,0)
      else {
        layer(ctx,this.id,0)
        for(let i=0;i<4;i++){
          const x=78+i*38,y=302,burnt=i<this.cleared-20
          p.poly([x-16,y,x,y-9,x+16,y,x,y+9],'#0c1333')
          if(!burnt){
            p.light(x,y,19,'#55ceffa0')
            p.poly([x-10,y,x,y-6,x+10,y,x,y+6],'#7af4ff')
            p.star(x,y,3,'#ffffff')
          }
        }
      }
    }
    if(this.fall){
      const k=clamp((t-this.fall.start)/.34)
      ctx.globalAlpha=1-smooth((k-.1)/.88)
      for(let j=0;j<15;j++){
        const x=j*18,d=reduced?0:k*k
        const dy=d*(56+32*Math.sin(j*12.1))
        ctx.drawImage(this.fall.sheet,x,96,18,272,Math.round(x+(j-7)*d*4),96+Math.round(dy),18,272)
      }
    }
    ctx.restore()
  }
}
