import {mix,smooth} from './pixel.js'

const ink='#100f23',seal='#24223b',leather='#393753',edge='#666180'
const shadow='#883d49',skin='#dd7956',warm='#ffac70',sun='#ffdda0'

// Project the palm and magazine in the gun's space. The wrist, thumb and
// curled fingertips are drawn on the near side of the grip, like sprite cels.
function brush(p,x,y,turn,side) {
  const a=Math.cos(turn),b=Math.sin(turn)*side
  const point=(u,v)=>[x+u*side*a-v*b,y+u*side*b+v*a]
  function fill(c,...xy) {
    for(let i=0;i<xy.length;i+=2){
      const u=xy[i]*side,v=xy[i+1]
      xy[i]=x+u*a-v*b
      xy[i+1]=y+u*b+v*a
    }
    p.poly(xy,c)
  }
  const seam=(c,u,v,s,t)=>p.line(...point(u,v),...point(s,t),c)
  return {point,fill,seam}
}

// The loose flight jacket gathers at the cuff, leaving a tapered bare wrist.
function arm(p,[x,y],side) {
  const end=side===1?46:269
  const {fill:f,seam:l}=brush(p,x,y,Math.atan2((x-end)*side,488-y),side)
  f(ink,-11,-7,10,-6,10,5,14,15,18,20,15,26,20,36,15,47,-21,42,-17,16,-11,10)
  f(shadow,-9,-4,8,-3,9,7,14,21,-16,24,-12,12,-9,7)
  f(skin,-9,-4,6,-4,5,6,11,20,-15,19,-10,12)
  f(warm,-9,1,-3,3,-8,12,-8,17,-14,18,-10,10)
  f(shadow,-9,3,9,0,10,7,6,5,1,6)
  l(sun,-9,5,-12,15)
  f(ink,-17,11,6,14,14,11,18,17,17,23,24,31,21,38,27,54,26,73,41,210,-51,210,-37,82,-34,61,-26,48,-27,39,-21,29,-22,22)
  f('#26233d',-17,14,8,17,14,14,16,22,9,26,-17,23,-20,20)
  f('#56516d',-16,14,6,17,12,15,1,20,-15,17,-20,20)
  l('#9b91a2',-15,13,5,16)
  f('#16203d',-19,25,1,29,15,23,21,31,16,37,24,52,24,74,38,209,-46,209,-34,81,-31,62,-23,48,-24,39)
  f('#374362',-19,26,1,31,16,26,7,34,-11,35,4,39,-17,42,-23,49,-23,38)
  f('#515d7b',-17,26,-4,29,-10,32,-17,31,-22,39)
  f('#293753',-22,52,-4,43,11,39,1,49,-17,55,-26,69,-16,67,-32,84,-32,65)
  f('#48506f',-21,53,-12,49,-25,61,-30,68)
  f('#0b142c',14,39,21,51,17,70,5,51,-8,53)
  l('#95b6cc',-18,26,-22,32)
  l('#53758a',-24,53,-31,64)
}

function hand(p,x,y,turn,open,accent) {
  const {fill:f,seam:l,point}=brush(p,x,y,turn,1)
  arm(p,point(-1,11),1)
  // The outer knuckles descend towards the little finger. Each tip folds
  // over the grip independently, with the index extending first.
  for(let i=0;i<4;i++){
    const reach=.14+.86*smooth(open*1.36-(3-i)*.14)
    const length=[10,15,17,15][i]
    const base=-11+i*7
    const h=[5,8,10,9][i]
    const end=base+(i-1.35)*4*reach+3-reach*3
    const top=-h-5-length*reach
    const bend=base+2+(end-base)*.52
    const mid=top+4+6*reach
    f(ink,base-5,1,base-5,-h,bend-4,mid,end-4,top+3,end-2,top,end+2,top,end+4,top+3,bend+5,mid,base+4,1)
    f(shadow,base-3,-h+2,bend-3,mid,end-3,top+3,end-2,top+1,end+2,top+1,end+3,top+3,bend+3,mid,base+3,-h+3)
    f(skin,base-3,-h+2,bend-3,mid,end-3,top+3,end-1,top+1,end+2,top+2,end+1,top+6,bend+1,mid,base+1,-h+2)
    f(warm,end-3,top+4,end-1,top+1,end+2,top+2,end+1,top+4,bend-1,mid+1,bend-3,mid)
    l(sun,end-2,top+2,end,top+2)
    if(reach>.18)l(shadow,bend-2,mid,bend+1,mid-1)
    f(ink,base-5,1,base-4,-h-1,base+3,-h-2,base+4,2)
    f(edge,base-3,-h,base+2,-h-1,base+2,-h+2,base-2,-h+3)
    f(leather,base-3,-h+2,base+1,-h+1,base+3,0,base-3,2)
  }
  f(ink,-16,-4,-9,-7,5,-9,14,-7,15,0,12,8,8,16,-11,16,-16,5)
  f(seal,-14,-4,-7,-6,5,-8,12,-6,13,0,8,12,-9,14,-14,6)
  f(leather,-14,-3,-7,-5,5,-7,10,-6,5,2,-1,7,-10,8,-14,4)
  f(edge,-14,-3,-6,-5,6,-7,3,-4,-9,-1,-13,4)
  for(let i=0;i<3;i++){
    const u=-13+i*7,v=-4-i*2
    f(ink,u-1,v+2,u,v-2,u+4,v-3,u+6,v+1)
    l('#958892',u+1,v-1,u+4,v-2)
  }
  f(ink,-10,-1,4,-4,7,-2,2,3,-6,5,-10,3)
  f('#56607b',-9,0,3,-3,5,-2,0,1,-6,3)
  l(accent,-9,0,-2,-2)
  l('#8aa2bc',-14,-3,-13,3)
  l('#151832',-9,7,-4,9)
  f(ink,-13,8,1,10,11,8,10,14,-4,17,-11,14)
  f('#544662',-11,10,1,12,9,10,7,12,-5,15,-10,13)
  l('#ca8254',-9,12,-5,13)

  // Opposing thumb, set lower than the fingers, with its own saddle joint.
  const a=open,tx=5+20*a,ty=-22+15*a,bx=14+6*a,by=-9+8*a
  f(ink,3,6,8,0,bx-5,by+1,tx-4,ty+2,tx-2,ty-2,tx+2,ty-2,tx+5,ty+1,bx+4,by-1,bx+4,by+4,15+4*a,7,9,11)
  f(shadow,9,4,bx-3,by,tx-3,ty+2,tx-1,ty-1,tx+2,ty-1,tx+4,ty+2,bx+3,by,bx+3,by+3,15+4*a,5,11,7)
  f(skin,9,4,bx-3,by,tx-3,ty+2,tx,ty-1,tx+3,ty+1,bx+2,by,bx+1,by+3,14+4*a,3)
  f(warm,bx-3,by,tx-3,ty+3,tx,ty,tx+2,ty+1,bx,by)
  l(sun,tx-1,ty+1,tx+2,ty+2)
  l(shadow,bx-2,by+2,bx+1,by+1)
  f(ink,4,5,9,-2,16+3*a,1,16+3*a,5,10,10,6,10)
  f(leather,6,5,10,0,15+2*a,2,14+2*a,5,9,9)
  l(edge,10,0,14+2*a,2)
}

// The receiver pin anchors the grip. The wrist and palm sit on its far
// side. Only the pads curling around the front strap reach the near face.
export function triggerHand(p,[x,y],angle,press,accent) {
  const {point,fill:f,seam:l}=brush(p,x,y,angle,1)
  arm(p,point(33,33),-1)
  f(ink,0,8,16,2,26,7,37,21,41,30,36,41,21,44,2,40,-8,23)
  f(seal,1,10,17,5,24,8,35,22,39,30,34,39,17,41,4,36)
  f(leather,12,9,23,9,31,17,36,26,32,33,21,34,14,27)
  f('#29263f',19,16,29,16,35,24,26,20,33,30,27,33)
  l(edge,25,14,33,23)
  l('#615874',30,36,36,31)

  // The index bends inside the guard, behind the grip and its front lip.
  f(ink,-30,-5,3,-6,3,16,-4,21,-25,21,-31,15)
  f('#17172e',-27,0,-3,0,-3,17,-24,17,-27,14)
  const tip=-20+9*press,bend=7-4*press
  f('#b3562a',-18,-3,-11,-3,tip+7,7,tip+6,13,tip+2,17,tip-1,16,tip+2,12,tip+2,7)
  f('#ffc544',-17,-2,-13,-2,tip+5,6,tip+5,12,tip+1,16,tip,15,tip+3,11,tip+3,7)
  l('#fff8b9',-15,0,tip+4,6)
  l('#ffde72',tip+4,13,tip+2,15)
  l('#8395b4',-17,-2,-15,-3)
  f(ink,tip,6,tip+3,7,-4,bend-3,8,5,12,14,-5,bend+4,tip,15,tip-5,13,tip-5,9)
  f(shadow,tip,7,-5,bend-2,6,6,7,12,-5,bend+3,tip,14,tip-4,12,tip-4,9)
  f(warm,tip-3,9,tip,7,-5,bend-2,1,7,-5,bend+2,tip+1,12,tip-3,12)
  l(sun,tip-2,9,tip+1,8)
  l(shadow,tip-3,12,tip,13)
  f('#516184',-31,-3,-28,-3,-27,13,-23,17,-5,17,-5,20,-25,20,-30,15)
  l('#b7cbea',-30,2,-29,13)
  l('#a7b8d2',-28,14,-24,18)
  l('#8799b7',-24,18,-9,18)
  l(accent,-27,-4,-16,-4)

  // Bevels, inset rubber and the flared heel remain visible between fingers.
  f(ink,-8,-5,14,-6,19,3,16,11,18,19,28,40,31,43,30,48,5,49,3,44,4,41,-6,17)
  f('#506283',-6,-3,13,-4,15,4,13,11,16,20,26,41,6,43,-4,16)
  f('#293753',-2,1,12,0,12,13,23,41,10,42,0,17)
  f('#0e172d',1,11,10,9,11,17,21,39,10,40,3,23)
  for(let i=0;i<5;i++)l('#415274',4+i*2,20+i*4,10+i*2,18+i*4)
  l('#92a9c5',15,20,24,39)
  l('#1b2642',-4,1,-3,15)
  l('#b3ccdd',-5,1,-4,8)
  f('#405479',5,44,28,42,28,46,6,47)
  l(accent,8,44,21,43)
  l('#889bb2',14,38,16,37)

  // Shorten each fingertip towards the little finger and tuck the thumb
  // under the receiver. The palm never crosses the textured grip panel.
  for(let i=0;i<3;i++){
    const u=-9+i*3,v=21+i*7,w=13-i*2+press
    l('#080d1f',u+4,v+5,u+w+2,v+3)
    f(ink,u,v+1,u+4,v-2,u+w,v-2,u+w+2,v+2,u+w,v+5,u+3,v+6,u,v+4)
    f(shadow,u+1,v+1,u+5,v-1,u+w-1,v-1,u+w+1,v+2,u+w-1,v+4,u+3,v+4)
    f(skin,u+3,v,u+w-1,v-1,u+w,v+2,u+5,v+3,u+3,v+2)
    l(warm,u+4,v,u+w-3,v)
    l(shadow,u+4,v+2,u+5,v+3)
    l(sun,u+w-3,v+1,u+w-2,v+1)
  }
  f(ink,-1,2,2,-2,11,-2,20,2,27,11,22,19,16,15,13,9,3,7)
  f(shadow,1,2,4,-1,11,-1,18,3,15,8,4,6)
  f(warm,2,2,4,0,10,0,15,3,14,5,5,4)
  l(sun,4,1,8,1)
  f(leather,17,3,24,9,24,14,20,15,14,8)
  l(edge,17,4,15,7)
}

export function supportHand(p,front,mag,{progress,to,weight},grip,hide) {
  const release=smooth((progress-.03)/.29)*(1-smooth((progress-.5)/.3))
  const open=Math.max(smooth(progress/.25)*(1-smooth((progress-.55)/.31)),2.8*grip*(1-grip))
  const accent=weight>.5?'#ffc65c':'#78f0ff'
  const bottom=hide?432:368
  const x=mix(front[0]-7,mag[0]-10,grip)-37*release
  const y=mix(front[1]+11,mag[1]+7,grip)+(to?9:-7)*release
  const turn=mix(.43+.3*weight+.52*grip,to?.82:.33,release)
  hand(p,x,Math.min(bottom,y),turn,open,accent)
}
