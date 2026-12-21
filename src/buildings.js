import floorURL from './art/floors.png?inline'
import nightURL from './art/night.png?inline'
import {surface,pen,clamp,mix,smooth} from './pixel.js'
import {notes} from './game.js'
import {rooms} from './rooms.js'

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
    if(!this.cells)return this.project(row[4],row[5])
    if(this.locks[i])return this.project(...this.locks[i])
    const tap=n.type==='tap'
    const j=tap?i%2*2:4
    const [dx,dy]=tap?[[0,0],[9,6],[-8,-6],[6,-9],[-10,4]][Math.floor(i/2)%5]:[0,0]
    let x=row[j]+dx,y=row[j+1]+dy
    // Let a new beat seek intact material, then keep its preview and HOLD
    // still as adjacent panes are blasted out from under the reticle.
    const nearHold=notes[i-1]?.type==='hold'||notes[i+1]?.type==='hold'
    if(tap && nearHold && Math.abs(y-row[5])<50){
      x=row[4]+(j?48:-48)
      y=row[j+1]
    }
    if(j===2 && (notes[i-1]?.type==='swipe'||notes[i+1]?.type==='swipe'))x=Math.min(x,174)
    let best=Infinity,lock=[x,y]
    const shift=tap?(nearHold?8:19):16
    // Every other tap returns to the same side. Avoid reusing a tile
    // already in the path of that shot, and favour walls backed by flooring.
    const previous=this.locks[i-2]
    const pending=previous && this.visible[(previous[1]-96)*270+previous[0]]
    for(const cell of this.cells)for(const k of cell.indices){
      if(this.visible[k]!==cell)continue
      const u=k%270,v=Math.floor(k/270)+96
      const d=(u-x)**2+(v-y)**2+(tap && cell.stage===1 && !this.baseTiles[k]?900:0)
      if(d>=best)continue
      // Stay in the beat's lane when aiming at a narrow surviving wall.
      const cost=d+20*Math.max(0,Math.abs(u-x)-shift)**2+cell.stage*900+(cell===pending && cell.stage===2?12000:0)
      if(cost<best){
        best=cost
        lock=[tap?u:clamp(u,x-shift,x+shift),v]
      }
    }
    this.locks[i]=lock
    return this.project(...lock)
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
    }
    return sheet
  }
  openFloor() {
    this.top=this.below||this.deck(this.floor)
    this.below=this.floor?this.deck(this.floor-1):null
    this.locks=[]
    this.cells=[]
    this.removed=0
    this.face=this.top.ctx.getImageData(0,96,270,272)
    this.pixels=new Uint32Array(this.face.data.buffer)
    this.baseTiles=new Uint8Array(this.pixels.length)
    const shell=this.pixels.slice()
    const scratch=pen(surface(270,368))
    // Identically coloured surfaces in consecutive atlas rows are stored
    // only once. Recover the shared pixels before clipping internal walls.
    for(let i=0;i<this.floor;i++)layer(scratch.ctx,this.id,i)
    const under=new Uint32Array(scratch.ctx.getImageData(0,96,270,272).data.buffer)
    if(this.floor)rooms(this.id,this.floor,(kind,draw)=>{
      scratch.ctx.clearRect(0,96,270,272)
      draw(scratch)
      const part=new Uint32Array(scratch.ctx.getImageData(0,96,270,272).data.buffer)
      this.partition(kind,part,shell,under)
    })
    this.partition('shell',shell,shell)
    this.visible=new Array(shell.length)
    this.brace()
    const area=[0,0,0]
    for(const c of this.cells)area[c.stage]+=c.indices.length
    for(const c of this.cells)c.mass=c.indices.length/area[c.stage]*[.48,.34,.18][c.stage]
  }
  partition(kind,colors,shell,under) {
    const bays=new Map(),stage=kind==='shell'?0:kind==='slab'?2:1
    for(let i=0;i<colors.length;i++){
      if(!colors[i])continue
      if(!shell[i])shell[i]=under[i]
      if(!shell[i])continue
      if(stage===2)this.baseTiles[i]=1
      const x=i%270,y=Math.floor(i/270)+96
      // Stagger glass joints along the eaves. Floor tiles follow both
      // diagonals of the floor plan. Indoor objects have their own outlines.
      let key=0
      if(stage===0){
        const v=Math.floor((y+Math.abs(x-135)*.38+Math.sin(x*1.1))/10)
        key=v*32+Math.floor((x+Math.sin(y*.7)*1.4+(v%2)*5)/10)
      }else if(stage===2){
        key=64*Math.floor((y-.4*x)/10)+Math.floor((y+.46*x)/10)
      }
      if(!bays.has(key))bays.set(key,{x,y,r:x,b:y,indices:[],colors,stage,kind})
      const c=bays.get(key)
      c.x=Math.min(c.x,x);c.y=Math.min(c.y,y)
      c.r=Math.max(c.r,x);c.b=Math.max(c.b,y)
      c.indices.push(i)
    }
    this.cells.push(...bays.values())
  }
  brace() {
    // A roof fragment can hang from an adjacent panel or rest on an
    // interior wall. A severed overhang must fall with its last support.
    const contacts=this.visible
    const level=Math.min(this.row[1],this.row[3])
    for(const c of this.cells){
      if(c.stage){
        for(const i of c.indices)contacts[i]=c
        continue
      }
      c.neighbors=new Set()
      for(const i of c.indices){
        if(contacts[i] || Math.floor(i/270)+96>=level)c.support=true
        contacts[i]=c
        for(const k of [i-1,i+1,i-270,i+270]){
          const other=contacts[k]
          if(other?.neighbors && other!==c){
            c.neighbors.add(other)
            other.neighbors.add(c)
          }
        }
      }
    }
  }
  shed() {
    const shell=this.cells.filter(c=>!c.stage && !c.loose)
    const held=new Set(shell.filter(c=>c.support))
    for(const c of held)for(const a of c.neighbors)if(!a.loose)held.add(a)
    for(const c of shell)if(!held.has(c))this.breakPanel(c,.07)
  }
  compose() {
    this.pixels.fill(0)
    this.visible.fill(null)
    for(const c of this.cells)for(const i of c.indices){
      this.visible[i]=c
      this.pixels[i]=c.colors[i]
    }
    // Highlight only the surviving lip of a cut. The opening itself
    // shows the next actual object, lower storey or sky.
    if(this.floor)for(const c of this.cells){
      if(c.stage===1)continue
      for(const i of c.indices){
        if(this.visible[i]!==c)continue
        if(c.colors[i-270] && (this.visible[i-270]?.stage??3)>c.stage)this.pixels[i]=0xffe8faff
        else if(c.colors[i+270] && (this.visible[i+270]?.stage??3)>c.stage)this.pixels[i]=0xff845742
      }
    }
    this.top.ctx.putImageData(this.face,0,96)
  }
  detach(sheet,x,y,w,h,delay) {
    const u=x+w/2,v=y+h/2,a=u*71+v*53
    const wave=Math.sin(a)
    const dx=(u-135)*.36+wave*59
    this.flying.push({sheet,w,h,u,v,dx,spin:wave*5,
      start:this.time+delay,water:Math.max(v+4,331-Math.abs(u-135)*.23+18*Math.cos(a)),
      lift:(this.floor?42:81)+17*Math.sin(a*3)})
  }
  breakPanel(cell,delay) {
    cell.loose=true
    const {x,y,r,b,indices,colors}=cell,w=r-x+1,h=b-y+1
    const ctx=surface(w,h),chip=ctx.createImageData(w,h)
    const data=new Uint32Array(chip.data.buffer)
    for(const i of indices)data[(Math.floor(i/270)+96-y)*w+i%270-x]=colors[i]
    ctx.putImageData(chip,0,0)
    this.detach(ctx.canvas,x,y,w,h,delay)
    this.removed+=cell.mass
  }
  hit(shot,x,y) {
    this.cleared=Math.max(this.cleared,shot.cleared)
    if(!this.cells || (shot.note.type==='plate'&&!shot.collapse))return
    const u=shot.base?this.row[0]:135+(x-135-this.x)/this.zoom
    const v=shot.base?this.row[1]:(y-this.y)/this.zoom
    if(this.floor){
      const n=this.rows.length
      const from=Math.ceil(20*(n-this.floor)/n),to=Math.ceil(20*(n-this.floor+1)/n)
      const last=this.cleared>=to
      const damage=.96*clamp((this.cleared+this.partial-from)/(to-from))
      // Attack the closest surviving pieces of the exposed layer.
      // Sort a copy so the rest stay in the original painter's order.
      const order=this.cells.slice()
      for(const c of order){
        c.distance=Infinity
        for(const i of c.indices)if(this.visible[i]===c){
          const d=(i%270-u)**2+(Math.floor(i/270)+96-v)**2
          c.distance=Math.min(c.distance,d)
        }
      }
      order.sort((a,b)=>a.stage-b.stage || a.distance-b.distance)
      // The first contact of a tap is exactly what the player sees
      // in the opening. The surrounding blast peels back the exterior.
      if(shot.note.type==='tap' && order.length){
        const first=order.reduce((a,b)=>a.distance<=b.distance?a:b)
        order.splice(order.indexOf(first),1)
        order.unshift(first)
      }
      // Both the active beat and its yellow preview may already be marked.
      if(!last)for(const j of [shot.index+1,shot.index+2]){
        const preview=this.locks[j]
        if(!preview || notes[j]?.type!=='tap')continue
        const tile=this.visible[(preview[1]-96)*270+preview[0]]
        if(tile?.stage===2 && tile!==order[0]){
          order.splice(order.indexOf(tile),1)
          order.push(tile)
        }
      }
      for(let i=0;i<order.length;i++){
        if(!last && (i===order.length-1 || (i>0 && this.removed>=damage)))break
        this.breakPanel(order[i],Math.min(last?.19:.075,i*.009))
      }
      this.shed()
    }else{
      // One complete sweep shears away one section of the pier.
      const edge=[97,135,173,270][this.cleared-21]
      for(const c of this.cells)if((c.x+c.r)/2<edge){
        this.breakPanel(c,(c.x%7)*.016)
      }
    }
    this.cells=this.cells.filter(c=>!c.loose)
    this.compose()
  }
  update(t,g,reduced) {
    this.time=t
    this.partial=g.damage||0
    if(!this.cells && tiles.naturalWidth)this.openFloor()
    // The next roof was already visible through the removed floor tiles.
    // Promote that very canvas only after the last tile has broken free.
    if(this.floor && this.cells?.length===0){
      this.floor--
      this.openFloor()
      this.pan={start:t,y:this.y}
    }
    this.gone=!this.floor && !this.cells.length
    const start=reduced?1:smooth(t/1.7)
    const motion=reduced?0:1
    this.zoom=1+motion*start*(.06+.12*smooth((t-35)/15))
    this.x=Math.round(motion*2*Math.sin(t*1.34))
    const focus=(this.row[1]+this.row[3])/2
    let y=mix(-24,Math.min(8,202-focus*this.zoom),start)
    if(this.pan)y=mix(this.pan.y,y,smooth((t-this.pan.start)/.36))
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
        ctx.drawImage(a.sheet,-Math.floor(a.w/2),-Math.floor(a.h/2))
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
    if(this.top&&!this.gone)ctx.drawImage(this.top.ctx.canvas,0,0)
    this.debris(p,t,reduced)
    ctx.restore()
  }
}
