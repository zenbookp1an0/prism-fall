import {mix,smooth} from './pixel.js'
import {material,sweep} from './mesh.js'

const black=material('#151a31'),cloth=material('#374466'),leather=material('#546688')
const pad=material('#7d8cad'),edge=material('#c9d1df'),tab=material('#ffad4a',true)
const hide=material('#ac6844'),tan=material('#e79e57'),cocoa=material('#744333')
const xAxis=[1,0,0],yAxis=[0,1,0],zAxis=[0,0,1]

// The cloth fans out towards the shoulders. Keep its top underneath the
// projected wrist so the cuff and glove can turn with the weapon.
function sleeve(p,[x,y,s],d) {
  const angle=Math.atan2((d>0?296:-8)-x,466-y)
  const a=Math.cos(angle),b=Math.sin(angle)
  function panel(color,...verts) {
    for(let i=0;i<verts.length;i+=2){
      const u=verts[i]*d*s,v=verts[i+1]
      verts[i]=x+u*a+v*b
      verts[i+1]=y-u*b+v*a
    }
    p.poly(verts,color)
  }
  panel('#080e23',-13,-7,12,-8,16,2,16,12,23,18,22,30,27,37,32,81,48,270,-44,270,-24,59,-27,39,-22,27,-23,19,-16,12)
  panel('#1b2847',-13,-3,12,-5,14,9,11,14,-12,14)
  panel('#435578',-14,4,10,0,14,4,10,7,-14,10)
  panel('#53688a',-16,14,-8,10,11,13,17,18,8,20,-6,17,-17,20)
  panel('#263656',-20,20,-5,17,19,20,19,31,25,41,29,83,38,245,-40,245,-22,58,-25,42,-19,32)
  panel('#405579',-20,21,-7,19,10,22,-3,25,-13,34,-21,36,-14,27)
  panel('#101932',15,21,19,31,9,28,18,36,24,40,35,152,-3,160,12,64,4,42,-9,39,6,36,-5,31)
  panel('#162343',-24,40,-8,35,7,38,-12,43,-19,58)
  panel('#6681a0',-22,37,-13,34,-18,37,-23,46)
  panel('#45587b',-21,64,-20,52,-4,40,-12,55)
  panel('#839bb2',-18,18,-9,13,-5,14,-13,17)
}

// Grip origin is the mounting rail. The heel sits behind the backstrap,
// three fingers curl over the front, and the thumb lies on the near face.
export function triggerHand(p,mount,weight,open,press,safe) {
  const w=weight,shift=31*open
  const hand=(x,y,z)=>mount(x+shift-open*(.1*z+.25*(y-20)),y+open*(.15*x-9),z-open*(.5*x+13))
  const heel=-22-4*w
  sleeve(p,hand(19,25,heel),1)
  sweep(hand,[[24,27,heel-5,12,12],[20,26,heel-3,13,13,leather],[18,25,heel-1,14,13,black],
    [17,24,heel,14,13,edge],[16,23,heel+3,12,12]],yAxis,cloth)
  sweep(hand,[[21,25,heel,10,10],[11,22,heel+5,16,12],[12+w,20,-7,16,8,leather],
    [12+w,18,1,13,6,cloth]],yAxis,cloth)
  sweep(hand,[[15,31,heel-6,2,3],[14,25,heel-5,3,3],[14,21,heel-4,3,3,tab]],zAxis,black)
  sweep(hand,[[6,12,heel+1,3,1.3],[8,17,heel-2,4,1.6],[12,24,heel-4,3,2,leather]],xAxis,black)
  sweep(hand,[[2,16,heel-2,1.4,1.5],[9,20,heel-4,1.4,1.5]],yAxis,tab)
  for(let i=0;i<3;i++){
    const a=smooth(open*1.34-i*.15)
    const y=20+i*7-press*.75,front=5-i*(2-1.3*w)
    const r=3.75-i*.26
    sweep(hand,[[13+w,y,-4,r+1,5],[10+w,y,front+1,r,4.6,leather],
      [3-i*a,y+i*a,front+5-10*a,r,4.3,leather],
      [-6-2*w-4*a,y+(2*i-3)*a,front+4-14*a,r,4.2,black],
      [-10-2*w-(10-3*i)*a,y+(2*i-3)*a,front-1-12*a,r-.2,4.4,hide],
      [-11-2*w-(16-3*i)*a,y+1+(3*i-4)*a,front-5-10*a,r-.55,4.1,tan],
      [-10-2*w-(22-4*i)*a,y+1+(4*i-4)*a,front-7-11*a,r-1,3,leather]],yAxis,cloth)
  }
  const tip=21-8*press
  const rest=safe*(1-open)
  // The index straightens onto the receiver during a magazine change.
  sweep(hand,[[13+w,8,-5,5,5],[14+w,7,6,4.7,5,leather],
    [10+rest*4-11*open,7-9*rest,tip+3-32*open,4.4,4.5,cocoa],
    [3+rest*8-15*open,7-11*rest,tip+5+6*rest-39*open,4.3,4,hide],
    [-5+16*rest-16*open,8-12*rest,tip+3+12*rest-40*open,4,4.5,tan],
    [-9+20*rest-17*open,9-13*rest,tip+1+16*rest-42*open,3,3.8,hide]],yAxis,cloth)
  sweep(hand,[[14,15,heel+1,9,8],[5,10,heel+4,8,8,leather],[-4,7,heel+7,6.7,7,cloth],
    [-10-2*w+14*open,6-5*open,-12,5.5,6,leather],[-11-2*w+14*open,5-11*open,-7+2*safe-9*open,5,5,black],
    [-11-2*w+9*open,4-14*open,-2+3*safe-14*open,4.3,5,hide],[-10-2*w+3*open,4-17*open,1+4*safe-19*open,3.7,4,tan]],yAxis,cloth)
  sweep(hand,[[-5,5,heel+5,2,3],[1,9,heel+3,2,3,edge],[9,12,heel,2,3,leather]],yAxis,pad)
}

// A single pose tracks the underside of the barrel, then rotates to the
// magazine axis. The thumb stays on the opposite side of the finger pads.
export function supportHand(p,local,mag,weight,grip,open) {
  const radius=mix(11+3*weight,9,grip)
  const away=4*grip*(1-grip)
  const spread=Math.max(open,away*.56)
  function hand(x,y,z) {
    const u=x-40*open-17*away-z*.28*open,v=y+13*open+9*away+z*.37*open
    const a=local(u-9*weight,v+16*weight,42+z+open*(y-7)*.45)
    if(!grip)return a
    const b=mag(u,33-z,17+v)
    return [mix(a[0],b[0],grip),mix(a[1],b[1],grip),mix(a[2],b[2],grip)]
  }
  const bottom=radius+4
  const left=-radius-6
  sleeve(p,hand(left-5,bottom+13,-16),-1)
  sweep(hand,[[left-6,bottom+15,-17,14,12],[left-5,bottom+11,-14,15,13,pad],
    [left-4,bottom+6,-10,14,12,black],[left-3,bottom+5,-9,14,12,edge],
    [left-2,bottom+2,-7,12,10,cloth]],xAxis,black)
  sweep(hand,[[left-1,bottom+6,-10,10,10],[left,bottom-2,-5,11,14,leather],
    [left+5,bottom,3,8,16,cloth],[0,bottom,3,6,14,leather]],yAxis,cloth)
  for(let i=0;i<4;i++){
    const s=smooth(spread*1.3-i*.1)
    const z=13-i*7.6,r=4.15-i*.22
    const bend=bottom-3-i*.35
    sweep(hand,[[left+4,bottom-1,z,r,5],[left+10,bottom+2,z,r,5,leather],
      [1,bottom+2,z+z*.15*s,r,4.6,black],
      [radius-2-8*s,bend,z+z*.31*s,r,4.4,hide],
      [radius+3-(8+i)*s,bend-10,z+z*.56*s,r-.1,4.3,cocoa],
      [radius+3-5*s,bend-16+2*i-6*s,z+z*.74*s,r-.3,4,hide],
      [radius+3-6*s,bend-19+2*i-9*s,z+z*.88*s,r-1,3,pad]],zAxis,cloth)
  }
  sweep(hand,[[left+1,bottom-3,-10,8,8],[left,bottom-10,-4,7,6,cloth],[left-2,1,4,6,6,leather],
    [left,-2,10,5,5,black],[left+1-5*spread,-6,17,5,5,hide],[left+3-8*spread,-7,22,4,4,tan]],xAxis,black)
  sweep(hand,[[left-7,bottom+1,-14,5,3],[left-9,bottom-3,-8,7,3,pad],
    [left-8,bottom-4,3,6,3,leather],[left-7,bottom-3,6,4,3,black]],yAxis,black)
  sweep(hand,[[left-13,bottom-4,-10,1.9,1.5],[left-13,bottom-5,0,1.9,1.5,tab]],xAxis,tab)
}
