import {clamp} from './pixel.js'

// An open helicopter door. The airframe rocks a little against the horizon,
// while the sight stays in world space.
export function cabin(p,t,tilt,reduced) {
  const {box,ctx,poly,line}=p
  const sway=reduced?0:Math.sin(t*2.6)
  const bank=reduced?0:Math.sin(t*1.18)
  ctx.save()
  ctx.translate(135,240)
  ctx.rotate(.012*bank)
  ctx.translate(-135,-240+Math.round(2*sway))
  const rim='#090c1d',wall='#202943',edge='#505a73'
  // A passing rotor blade just visible above the open door.
  if(!reduced && tilt<.9){
    const x=(t*1130)%650-190
    poly([x-173,30,x,41,x+23,40,x-91,24],'#060a26a8')
    poly([x-83,32,x+9,42,x+25,40,x-76,27],'#10163472')
  }
  // Overhead spar, seals and grab handle.
  box(-9,-12,288,40,rim)
  box(-9,5,288,14,wall)
  box(34,18,203,3,'#383f55')
  box(42,26,186,2,edge)
  box(83,20,104,10,rim)
  for(let i=0;i<12;i++)box(88+i*8,22,5,3,'#343d54')
  for(const d of [-1,1]){
    ctx.save()
    ctx.translate(d===1?0:270,0)
    ctx.scale(d,1)
    const inset=clamp(tilt)*7
    poly([-8,0,77,0,77,27,42,46,16,105,9,176,5,298,18,381,66,465,65,495,-8,495],rim)
    poly([-6,18,68,18,68,26,34,46,10,103,4,174,-6,195],wall)
    poly([0,73,24,31,48,26,29,45,6,108,0,158],'#343f59')
    line(76,28,42,47,edge)
    line(42,47,16,105,'#6c7995')
    line(16,105,9,177,'#343953')
    line(38,55,16,108,d>0?'#65aac9':'#9b7697')
    line(9,177,5,298,'#303858')
    box(6,103,6,32,'#0d1022')
    box(7,107,2,24,'#788694')
    for(let i=0;i<3;i++)poly([23+i*4,78-i*9,26+i*4,72-i*9,18+i*4,69-i*9,15+i*4,75-i*9],'#e7a257')
    for(const [x,y] of [[11,53],[48,33],[9,94],[8,371],[23,409],[37,438]]){
      box(x-2,y-2,5,5,'#080a1c')
      box(x-1,y-1,3,3,'#788095')
      box(x-1,y,3,1,wall)
    }
    line(5,298,18,381,edge)
    line(18,381,66,465,'#63758a')
    poly([-8,301,13,382,60,466,57,490,-8,490],wall)
    poly([-7,384,4,384,44,464,29,464],'#10152b')
    box(-8,460-inset,108,34,wall)
    box(-8,460-inset,108,2,edge)
    for(let i=0;i<5;i++)box(8+15*i,466-inset,9,4,rim)
    ctx.restore()
  }
  box(-8,469,286,27,rim)
  box(-8,468,286,2,'#333e57')
  // Clipped safety line at the side of the door.
  const a=18+Math.round(2*bank)
  line(12,112,a,147,'#11162a')
  line(14,112,a+2,147,'#53657d')
  box(a-2,145,7,16,rim)
  box(a-1,146,5,13,'#c18c46')
  box(a,148,3,9,rim)
  line(a,160,5,195,'#0f1426')
  ctx.restore()
}
