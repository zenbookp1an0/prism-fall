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
