// Local architectural coordinates match the two projections in the exterior atlas.
// Each footprint is [centre X, centre Y, width, depth, slab elevation, wall height].
const plans=[
  [[-2,-13,87,57,9,30],[8,-14,68,49,45,30]],
  [[-3,-7,84,68,10,27],[-3,-10,74,58,43,25],[-3,-10,70,56,73,24]],
  [[0,-2,77,75,10,27],[-6,-3,67,63,43,23],[5,2,63,60,72,23],[-6,-7,59,57,101,23],[4,-6,55,54,130,23]],
  [[-2,-10,102,62,9,27],[4,-10,86,48,43,27]],
  [[0,0,65,62,17,22],[0,0,55,52,46,22],[0,0,49,46,75,25]],
  [[0,0,117,79,8,21],[0,0,103,68,37,21]]
]

export function rooms(id,floor,part) {
  if(id===5 && floor>2){
    for(const x of [-43,43])suite([x,0,30,39,67+27*(floor-3),20],id,floor,part)
  }else suite(plans[id][floor-1],id,floor,part)
}

function suite([cx,cy,w,d,z,h],id,floor,part) {
  const tech=id>=3,small=w===30
  const point=(x,y,a)=>{
    x+=cx-w/2; y+=cy-d/2
    return tech?[135+x-y*.8,309+x*.29+y*.45-z-a]:[135+x-y*.95,307+x*.435+y*.465-z-a]
  }
  const metal=['#adc0d8','#466185','#253655']
  const timber=['#ffcf93','#b9754a','#80482f']
  const wall=tech?['#f0faff','#8295bc','#586797']:['#fffce3','#f9d9a2','#dc9c74']
  const trim=tech?metal:timber
  const cloth=tech?['#ffd279','#d27236','#7c3c40']:['#6bd0c8','#268994','#21586c']
  const linen=['#ffffeb','#dde5df','#97abb8']
  const ink=tech?'#192444':'#533b40'
  function piece(kind,paint) {
    part(kind,({poly,line,box})=>{
      // Draw from the rear corner. The two cut faces have different values.
      const edge=(x,y,a,u,v,b,c)=>line(...point(x,y,a),...point(u,v,b),c)
      function block(x,y,a,width,depth,height,[top,front,side]){
        const u=x+width,v=y+depth,b=a+height
        const A=point(x,y,b),B=point(x,v,b),C=point(u,v,b),D=point(u,y,b)
        if(height){
          poly([...B,...C,...point(u,v,a),...point(x,v,a)],front)
          poly([...D,...C,...point(u,v,a),...point(u,y,a)],side)
          edge(x,v,a,u,v,a,ink);edge(u,v,a,u,y,a,ink)
          edge(u,v,a,u,v,b,side)
        }
        poly([...A,...B,...C,...D],top)
        line(...B,...C,top);line(...D,...C,top)
      }
      paint(block,edge,box)
    })
  }
  piece('slab',(block,line,box)=>{
    if(id===4){
      const r=w-1
      for(let i=-r;i<=r;i++){
        const a=Math.round(.402*Math.sqrt(r*r-i*i))
        box(135+i,309-z-a,1,a*2+3,'#35456e')
        box(135+i,309-z-a,1,a*2+1,'#859bca')
        box(135+i,309-z+a,1,1,'#cfecff')
      }
    }else block(0,0,-3,w,d,3,tech?['#849cc3','#475782','#263d67']:['#eab278','#966354','#754746'])
    for(let x=6;x<w;x+=tech?12:6)line(x,0,0,x,d,0,tech?'#657ca8':'#ce905d')
    if(tech)for(let y=10;y<d;y+=10)line(0,y,0,w,y,0,'#657ca8')
    line(0,d,0,w,d,0,wall[0]);line(w,d,0,w,0,0,wall[0])
  })
  const mid=small?w:Math.round(w*.49)
  for(const [x,width] of small?[[0,w]]:[[0,mid],[mid,w-mid]]){
    piece('wall',(block,line)=>{
      block(x,0,0,width,3,h,wall)
      block(x,3,0,width,1,2,trim)
      const u=x+5,v=x+width-4
      if(x===0){
        // Exterior windows with a sill and a sunshade.
        block(u,3,7,v-u,1,h-11,metal)
        for(let j=u+1;j<v;j++){
          line(j,4,8,j,4,h-5,(j-u)%8===0?ink:tech?'#26427b':'#3d7898')
          if((j-u)%8!==0)line(j,4,h-6,j,4,h-5,'#99e6ec')
        }
        block(u-1,3,6,v-u+2,3,1,linen)
      }else if(tech){
        block(u,3,8,v-u,1,h-11,metal)
        for(let j=u+2;j<v-1;j+=2)line(j,4,10,j,4,11+Math.abs(Math.sin(j))*(h-16),'#7df7ed')
      }else{
        block(u,3,9,14,1,10,timber)
        block(u+1,4,10,12,1,8,metal)
        line(u+3,5,12,u+8,5,16,'#ffd378')
        line(u+8,5,16,u+11,5,12,'#fff7df')
      }
    })
  }
  const length=Math.floor(d*.55)
  for(const [y,depth] of [[3,length-3],[length,d-length]]){
    piece('wall',(block,line)=>{
      block(0,y,0,3,depth,h,wall)
      block(3,y,0,1,depth,2,trim)
      if(y===3){
        block(3,y+3,8,1,depth-6,h-12,metal)
        for(let i=y+5;i<y+depth-4;i++){
          line(4,i,9,4,i,h-5,i%7===0?ink:tech?'#263570':'#4b94b5')
          if(i%7===2)line(4,i,12,4,i,h-6,'#b5f0fa')
        }
      }else{
        for(let i=y+2;i<d;i+=4)line(3,i,2,3,i,h-3,tech?'#8ba9db':'#bd7956')
      }
    })
  }
  function desk(x,y,width) {
    piece('furniture',(block,line)=>{
      for(const u of [x+1,x+width-4])block(u,y,0,3,8,7,trim)
      block(x,y,7,width,10,2,linen)
      block(x+width/2-2,y+2,9,4,2,3,metal)
      block(x+2,y+1,11,width-4,2,8,metal)
      for(let i=3;i<width-3;i++)line(x+i,y+3,12,x+i,y+3,18,tech?'#223d61':'#367195')
      for(let i=4;i<width-5;i+=4)line(x+i,y+3,16,x+i+2,y+3,16,tech?'#5ef5dc':'#a5f4ff')
      block(x+width/2-5,y+6,9,10,3,0,metal)
    })
    piece('furniture',block=>{
      const u=x+width/2-4
      block(u+2,y+14,0,4,4,5,metal)
      block(u,y+11,5,8,8,2,cloth)
      block(u,y+18,6,8,2,8,cloth)
    })
  }
  function bed(x,y,width){
    piece('furniture',block=>{
      block(x,y,0,width,3,11,trim)
      block(x,y+3,0,width,28,3,trim)
      block(x,y+3,3,width,28,3,linen)
      for(const u of [x+1,x+width/2+1])block(u,y+4,6,width/2-2,6,2,linen)
      block(x,y+13,3,width,18,4,cloth)
      block(x,y+13,7,width,3,1,linen)
    })
  }
  function lamp(x,y){
    piece('furniture',(block,line,box)=>{
      block(x-2,y-2,0,5,5,1,metal)
      line(x,y,1,x,y,14,ink)
      box(...point(x-3,y,17),7,5,'#ffb352')
      box(...point(x-4,y,14),9,3,'#fff6bc')
    })
  }
  function plant(x,y){
    piece('furniture',(block,line)=>{
      block(x-3,y-3,0,6,6,6,linen)
      for(const j of [-6,5,-3,2,0]){
        line(x,y,6,x+j,y,14-Math.abs(j),j<0?'#287371':'#276052')
        for(let a=-2;a<=2;a++)line(x+j+a,y,12-Math.abs(j),x+j+a,y,17-Math.abs(j)-a*a,j<0?'#57b56a':'#428457')
      }
    })
  }
  if(small){
    desk(6,6,21)
    piece('furniture',(block,line)=>{
      block(4,25,0,10,11,16,metal)
      for(let a=3;a<16;a+=3)line(14,27,a,14,34,a,a===6?'#ffaf4b':'#87e6ff')
    })
    return
  }
  const bedroom=!tech && floor>1 && (floor%2===1||id===0)
  if(bedroom){
    bed(5,6,mid-8)
    lamp(7,d-7)
  }else if(tech){
    desk(6,7,mid-9)
    lamp(7,d-6)
  }else{
    // Upholstered sofa, rug and raised coffee table.
    piece('furniture',block=>{
      block(6,16,0,mid-8,d-21,0,['#b47151'])
      block(8,18,0,mid-12,d-25,0,['#ffd388'])
      block(4,14,0,4,30,11,cloth)
      for(let j=0;j<3;j++)block(8,15+j*9,0,10,8,5,cloth)
      for(const y of [13,42])block(5,y,0,13,3,8,cloth)
      block(8,16,5,4,7,5,linen)
    })
    lamp(8,9)
    piece('furniture',block=>{
      block(22,22,0,5,13,4,trim)
      block(20,20,4,9,17,2,linen)
      block(22,24,6,5,6,1,cloth)
    })
  }
  // Separate wall sections leave a walk-through opening under the lintel.
  const end=Math.round(d*.7),door=end-17
  piece('wall',block=>{
    block(mid-2,3,0,3,door-3,h-2,wall)
    block(mid-2,door-1,0,4,2,h-3,trim)
  })
  piece('wall',block=>{
    block(mid-2,end-6,0,3,6,h-2,wall)
    block(mid-2,end-7,0,4,2,h-3,trim)
    block(mid-2,door,h-6,3,11,4,wall)
  })
  if(tech){
    const x=mid+5
    for(let i=0;i<2;i++)piece('furniture',(block,line)=>{
      const u=x+i*12
      block(u,5,0,11,8,h-5,metal)
      for(let a=3;a<h-6;a+=3){
        line(u+1,13,a,u+9,13,a,ink)
        line(u+2,13,a,u+3+i,13,a,a===6?'#ffd47a':'#87fcfa')
      }
    })
    desk(mid+5,d-26,w-mid-8)
  }else{
    if(bedroom)desk(mid+4,8,w-mid-7)
    else if(floor>1)bed(mid+4,7,w-mid-7)
    else{
      piece('furniture',block=>{
        block(mid+5,5,0,w-mid-9,8,9,trim)
        block(mid+4,5,9,w-mid-7,9,1,linen)
        block(mid+9,7,10,9,5,1,metal)
      })
      desk(mid+7,25,w-mid-12)
    }
    plant(w-7,d-8)
  }
}
