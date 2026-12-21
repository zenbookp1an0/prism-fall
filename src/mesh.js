import {clamp,surface} from './pixel.js'

// A small depth buffer keeps the separated parts, sight opening and vents properly occluded.
const w=270,h=480
const ctx=surface(w,h), image=ctx.createImageData(w,h)
const color=new Uint32Array(image.data.buffer)
const depth=new Float32Array(w*h)
function triangle([x,y,z],[a,b,c],[u,v,q],rgb) {
  const area=(a-x)*(v-y)-(b-y)*(u-x)
  if(area<.02)return
  const x0=Math.max(0,Math.ceil(Math.min(x,a,u))), x1=Math.min(w-1,Math.max(x,a,u))
  const y0=Math.max(0,Math.ceil(Math.min(y,b,v))), y1=Math.min(h-1,Math.max(y,b,v))
  if(x1<x0||y1<y0)return
  const dx=(v-y)/area,dy=(x-u)/area,ex=(y-b)/area,ey=(a-x)/area
  for(let j=y0;j<=y1;j++) {
    let r=(x0-x)*dx+(j-y)*dy,s=(x0-x)*ex+(j-y)*ey
    for(let i=x0;i<=x1;i++,r+=dx,s+=ex){
      if(r<-.002||s<-.002||s+r>1.002)continue
      const k=i+j*w,d=z+r*(c-z)+s*(q-z)
      if(d>depth[k]) {depth[k]=d;color[k]=rgb}
    }
  }
}

export function material(hex,glow=false) {
  const n=parseInt(hex.slice(1),16)
  return Array.from({length:16},(_,i)=>{
    const f=glow?.93+i*.01:.3+.052*i, spec=glow?0:Math.max(0,i-12)*10
    const channel=(bit,extra)=>Math.round(clamp(((n>>bit)&255)*f+spec+extra,0,255))
    return (255<<24)|(channel(16,0))|(channel(8,1)<<8)|(channel(0,glow?0:9)<<16)
  })
}

export function part(name,offset) {
  const solids=[]
  function prism(x,y,z,l,path,mat) {
    const front=path.map(([u,v])=>[x+u,y+v,z])
    const back=front.map(([u,v])=>[u,v,z+l])
    const normals=path.map(([u,v],i)=>{
      const [a,b]=path[(i+1)%path.length]
      return Math.atan2(u-a,b-v)
    })
    solids.push({front,back,normals,mat})
  }
  function box(x,y,z,w,h,l,mat,b=0){
    const a=w/2,d=h/2
    b=Math.min(a*.95,d*.95,b)
    prism(x,y,z,l,b?[[-a+b,-d],[a-b,-d],[a,-d+b],[a,d-b],[a-b,d],[-a+b,d],[-a,d-b],[-a,-d+b]]:
      [[-a,-d],[a,-d],[a,d],[-a,d]],mat)
  }
  function tube(x,y,z,r,l,mat,n=12){
    prism(x,y,z,l,Array.from({length:n},(_,i)=>{
      const a=(i+.5)*2*Math.PI/n
      return [Math.cos(a)*r,Math.sin(a)*r]
    }),mat)
  }
  return {name,offset,solids,box,tube}
}
export function beginModel() {
  color.fill(0)
  depth.fill(0)
}
export function drawPart(group,project,roll) {
  for(const {front,back,normals,mat} of group.solids) {
    const a=front.map(project), b=back.map(project)
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length
      const n=normals[i]+roll
      const l=Math.round(7.5-5.5*Math.sin(n)-2.5*Math.cos(n)+2*Math.cos(4*n+.3))
      const rgb=mat[clamp(l,0,15)]
      triangle(a[i],b[j],a[j],rgb)
      triangle(a[i],b[i],b[j],rgb)
      if(i>0&&j!==0) {
        triangle(a[0],a[i],a[j],mat[6])
        triangle(b[0],b[j],b[i],mat[3])
      }
    }
  }
}
// Sweep a bevelled section along a joint chain. Screen-space depth is shared
// with the receiver, so a finger can pass both behind and in front of it.
const bevel=[[-.56,-1],[.56,-1],[1,-.56],[1,.56],[.56,1],[-.56,1],[-1,.56],[-1,-.56]]
export function sweep(project,path,axis,mat) {
  const [a,b,c]=axis
  let prev
  for(let k=0;k<path.length;k++){
    const [x,y,z,w,h,paint=mat]=path[k]
    const p=path[Math.max(0,k-1)],q=path[Math.min(k+1,path.length-1)]
    const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
    const i=dy*c-dz*b,j=dz*a-dx*c,l=dx*b-dy*a
    const m=1/(Math.hypot(i,j,l)||1)
    const section=bevel.map(([u,v])=>project(x+w*u*a+h*v*i*m,y+w*u*b+h*v*j*m,z+w*u*c+h*v*l*m))
    if(prev)for(let n=0;n<8;n++){
      const next=(n+1)%8
      const u=(bevel[n][0]+bevel[next][0])*.5,v=(bevel[n][1]+bevel[next][1])*.5
      const light=u*(4*a+5*b+3*c)+v*m*(4*i+5*j+3*l)
      const rgb=paint[clamp(Math.round(7-light),0,15)]
      triangle(prev[n],section[next],prev[next],rgb)
      triangle(prev[n],section[n],section[next],rgb)
    }
    if(!k||k===path.length-1)for(let n=1;n<7;n++){
      triangle(section[0],section[k?n+1:n],section[k?n:n+1],paint[9])
    }
    prev=section
  }
}

export function composite(p) {
  // Ink the silhouette and the larger depth steps between overlapping components.
  for(let i=w;i<color.length-w;i++){
    const d=depth[i]
    if(!d)continue
    if(!depth[i-1])color[i-1]=0xff200a05
    if(!depth[i+1])color[i+1]=0xff200a05
    if(!depth[i-w])color[i-w]=0xff200a05
    if(!depth[i+w])color[i+w]=0xff200a05
    if(depth[i-1]>d*1.09||depth[i-w]>d*1.09)color[i]=0xff291009
  }
  ctx.putImageData(image,0,0)
  p.ctx.drawImage(ctx.canvas,0,0)
}
