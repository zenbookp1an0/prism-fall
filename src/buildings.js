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
    this.rubble=pen(surface())
    this.flying=[]
  }
  get row() {
    return this.rows[this.floor-1]||[86,300,173,300,135,302]
  }
  project(x,y) {
    return [Math.round(this.x+135+(x-135)*this.zoom),Math.round(this.y+y*this.zoom)]
  }
  point(i) {
    const n=notes[i],row=this.row
    if(n?.type==='plate'&&!this.floor)return this.project(78+38*clamp(this.cleared-20,0,3),302)
    if(n?.type==='plate'||!n)return this.project(135,this.floor?row[5]:302)
    if(n.type!=='tap'){
      // If the tower's spire is gone, lock the next beam lower down.
      // Never retarget an ongoing HOLD as the glass under it gives way.
      const x=row[4]
      if(!this.pixels)return this.project(x,row[5])
      if(!this.locks[i]){
        let y=row[5]
        while(y<row[5]+60 && !this.pixels.subarray(y*270+x-6,y*270+x+7).some(Boolean))y++
        this.locks[i]=y===row[5]+60?row[5]:y
      }
      return this.project(x,this.locks[i])
    }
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
  deck(floor) {
    const sheet=pen(surface())
    layer(sheet.ctx,this.id,floor)
    if(!floor){
      for(let i=0;i<4;i++){
        const x=78+i*38,y=302
        sheet.poly([x-16,y,x,y-9,x+16,y,x,y+9],'#0c1333')
        sheet.light(x,y,19,'#55ceffa0')
        sheet.poly([x-10,y,x,y-6,x+10,y,x,y+6],'#7af4ff')
        sheet.star(x,y,3,'#ffffff')
      }
    }else if(floor<this.rows.length)this.expose(sheet,floor)
    return sheet
  }
  openFloor() {
    this.top=this.below||this.deck(this.floor)
    this.below=this.floor?this.deck(this.floor-1):null

    // Follow the isometric eaves and stagger the joints. Each occupied pixel
    // belongs to exactly one panel, including the detached roofs on C3.
    this.locks=[]
    this.face=this.top.ctx.getImageData(0,0,270,368)
    this.pixels=new Uint32Array(this.face.data.buffer)
    const bays=new Map(),tags=new Uint16Array(this.pixels.length)
    this.frame=this.steel()
    this.area=this.removed=0
    for(let i=270*96;i<this.pixels.length;i++){
      if(!this.pixels[i])continue
      const x=i%270,y=Math.floor(i/270)
      const v=Math.floor((y+Math.abs(x-135)*.38+Math.sin(x*1.1))/12)
      const u=Math.floor((x+Math.sin(y*.7)*1.4+(v%2)*6)/12)
      const key=v*32+u
      if(!bays.has(key))bays.set(key,{x:270,y:480,r:0,b:0,indices:[],neighbors:new Set()})
      const cell=bays.get(key)
      cell.x=Math.min(cell.x,x);cell.y=Math.min(cell.y,y)
      cell.r=Math.max(cell.r,x);cell.b=Math.max(cell.b,y)
      cell.indices.push(i)
      if(this.frame[i])cell.mounted=true
      tags[i]=key
      for(const j of [i-1,i-270]){
        if(!tags[j]||tags[j]===key)continue
        const neighbor=bays.get(tags[j])
        cell.neighbors.add(neighbor)
        neighbor.neighbors.add(cell)
      }
      this.area++
    }
    this.cells=Array.from(bays.values())
  }
  steel() {
    // The beams are revealed only through missing panes of this floor.
    const {ctx,line,box}=pen(surface(270,368))
    const edge=this.id<3?'#96b6cc':'#898ac4'
    const y=Math.max(this.row[1],this.row[3])+18
    for(let j=-3;j<=3;j++){
      const x=135+25*j,b=y-10*Math.abs(j)
      box(x-2,b-61,5,66,'#10172e')
      box(x-1,b-61,2,65,'#485575')
      box(x-1,b-59,1,41,edge)
      if(j===3)break
      const end=y-10*Math.abs(j+1)
      line(x,b-3,x+25,end-29,'#2c395c')
      line(x+1,b-3,x+26,end-29,edge)
      for(const z of [0,29]){
        for(let d=0;d<5;d++)line(x,b-z-d,x+25,end-z-d,['#090f23','#1a2440','#425175','#425175',edge][d])
      }
    }
    return new Uint32Array(ctx.getImageData(0,0,270,368).data.buffer)
  }
  detach(sheet,x,y,w,h,delay=0,sx=x,sy=y) {
    const u=x+w/2,v=y+h/2,a=u*71+v*53
    const wave=Math.sin(a)
    const dx=(u-135)*.36+wave*59
    this.flying.push({sheet,x:sx,y:sy,w,h,u,v,dx,spin:wave*5,
      start:this.time+delay,water:Math.max(v+4,331-Math.abs(u-135)*.23+18*Math.cos(a)),
      lift:(this.floor?42:81)+17*Math.sin(a*3)})
  }
  breakPanel(cell) {
    const {x,y,r,b,indices}=cell,w=r-x+1,h=b-y+1
    const ctx=surface(w,h),chip=ctx.createImageData(w,h)
    const data=new Uint32Array(chip.data.buffer)
    for(const i of indices){
      data[(Math.floor(i/270)-y)*w+i%270-x]=this.pixels[i]
      this.pixels[i]=this.floor?this.frame[i]:0
    }
    this.removed+=indices.length
    cell.loose=true
    ctx.putImageData(chip,0,0)
    this.detach(ctx.canvas,x,y,w,h,this.floor?0:(x%7)*.016,0,0)
  }
  hit(shot,x,y) {
    this.cleared=Math.max(this.cleared,shot.cleared)
    if(!this.cells)return
    const u=shot.base?this.row[0]:135+(x-135-this.x)/this.zoom
    const v=shot.base?this.row[1]:(y-this.y)/this.zoom
    if(this.floor){
      // Spend damage by opaque area, so successive hits keep eating the
      // nearest intact panes instead of drawing over the same bullet hole.
      const n=this.rows.length
      const from=Math.ceil(20*(n-this.floor)/n),to=Math.ceil(20*(n-this.floor+1)/n)
      const fraction=clamp((this.cleared+this.partial-from)/(to-from))
      const damage=Math.max(this.removed+1,Math.round(.83*this.area*fraction))
      const distance=c=>(c.x+c.r-2*u)**2+(c.y+c.b-2*v)**2
      this.cells.sort((a,b)=>distance(b)-distance(a))
      while(this.cells.length && this.removed<damage)this.breakPanel(this.cells.pop())
      // A severed canopy or window must come down with its last support.
      const supported=new Set(this.cells.filter(c=>c.mounted))
      for(const cell of supported)for(const neighbor of cell.neighbors){
        if(!neighbor.loose)supported.add(neighbor)
      }
      this.cells=this.cells.filter(c=>{
        if(supported.has(c))return true
        this.breakPanel(c)
        return false
      })
    }else if(shot.collapse){
      // One complete sweep shears away one section of the pier.
      const edge=[97,135,173,270][this.cleared-21]
      this.cells=this.cells.filter(c=>{
        if((c.x+c.r)/2>=edge)return true
        this.breakPanel(c)
        return false
      })
    }
    this.top.ctx.putImageData(this.face,0,0)
  }
  expose({ctx,line,poly,box},floor) {
    // Broken conduits and an open shaft on the newly exposed roof.
    if(this.id===5 && floor>1)return
    const [,,,,x,y]=this.rows[floor-1]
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
    this.time=t
    this.partial=g.damage||0
    if(!this.cells && tiles.naturalWidth)this.openFloor()
    // Never move the deck under a held beam or during a quick run of taps.
    // Leave 200 ms to settle before the next orange frame.
    const busy=g.hold || (g.next && g.next.time-t<.45)
    const next=this.rows.length-Math.floor(this.rows.length*Math.min(20,this.cleared)/20)
    if(next<this.floor && !busy){
      // The last trusses buckle independently and land in the same water
      // as the earlier glass panels. No layer-wide transparency transition.
      const sheet=this.top.ctx.canvas
      for(let x=0;x<270;x+=18){
        let top=368,bottom=0
        for(let y=96;y<368;y++)for(let j=x;j<x+18;j++)if(this.pixels[y*270+j]){
          top=Math.min(top,y);bottom=y
          break
        }
        if(top<=bottom)this.detach(sheet,x,top,18,bottom-top+1,Math.abs(x-135)*.001)
      }
      this.pan={start:t,y:this.y}
      this.floor=next
      this.openFloor()
    }
    this.gone=this.cleared===24
    const start=reduced?1:smooth(t/1.7)
    const motion=reduced?0:1
    this.zoom=1+motion*start*(.06+.12*smooth((t-35)/15))
    this.x=Math.round(motion*2*Math.sin(t*1.34))
    const focus=(this.row[1]+this.row[3])/2
    let y=mix(-24,Math.min(8,202-focus*this.zoom),start)
    if(this.pan)y=mix(this.pan.y,y,smooth((t-this.pan.start)/.2))
    this.y=Math.round(y+motion*1.5*Math.sin(t*2.7))
  }
  wreckage(a,x) {
    const {line,poly}=this.rubble
    const y=a.water,w=Math.max(3,Math.round(a.w*.39)),h=Math.min(12,Math.round(a.h*.43))
    line(x-w-2,y+1,x+w+2,y+1,'#42617c')
    poly([x-w,y,x-w+1,y-h*.6,x+2,y-h,x+w,y-h*.5,x+w,y],'#101932')
    poly([x-w+1,y-h*.6,x+2,y-h,x+w,y-h*.5,x+1,y-h*.25],'#46567d')
    line(x-w+1,y-h*.6,x+2,y-h,'#8ca3be')
    if(a.h>24){
      const u=x+a.spin*2,v=y-h-8
      for(let i=0;i<4;i++)line(x+i,y-1,u+i,v,i===1?'#9db4c6':'#141932')
      line(u,v,u+2,v-1,'#e6b879')
    }
  }
  debris(p,t,reduced) {
    const {ctx,line}=p
    this.flying=this.flying.filter(a=>{
      const age=Math.max(t-a.start,0),k=reduced?0:1
      const x=Math.round(a.u+a.dx*age*k)
      const y=Math.round(a.v+415*age*age-a.lift*age*k)
      if(y<a.water){
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(a.spin*age*k)
        ctx.drawImage(a.sheet,a.x,a.y,a.w,a.h,-a.w/2,-a.h/2,a.w,a.h)
        ctx.restore()
        return true
      }
      if(!a.landed){
        a.landed=t;a.at=x
        if(Math.abs(x-135)<95 && (a.h>24||a.spin>3.7))this.wreckage(a,x)
      }
      const d=(t-a.landed)/.33
      if(d>1)return false
      for(const side of [-1,1]){
        const u=a.at+side*d*15
        line(u,a.water,u+side*4,a.water, d<.4?'#c0f5ff':'#57739c')
        if(!reduced)line(u,a.water-36*d*(1-d),u+side,a.water-32*d*(1-d),'#9cdefa')
      }
      return true
    })
  }
  draw(p,t,reduced) {
    const {ctx}=p
    night(p,Math.round(this.x*.4),Math.round(this.y*.22)-3)
    p.box(0,0,270,480,'#050c294d')
    ctx.save()
    ctx.translate(135+this.x,this.y)
    ctx.scale(this.zoom,this.zoom)
    ctx.translate(-135,0)
    ctx.drawImage(this.rubble.ctx.canvas,0,0)
    for(let i=0;i<this.floor-1;i++)layer(ctx,this.id,i)
    if(this.below)ctx.drawImage(this.below.ctx.canvas,0,0)
    if(!this.gone)ctx.drawImage(this.top.ctx.canvas,0,0)
    this.debris(p,t,reduced)
    ctx.restore()
  }
}
