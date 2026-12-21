import {mix,smooth} from './pixel.js'

const ink='#100f23',seal='#24223b',leather='#393753',edge='#666180'
const shadow='#883d49',skin='#dd7956',warm='#ffac70',sun='#ffdda0'

// Project the palm and magazine in the gun's space. The wrist, thumb and
// curled fingertips are drawn on the near side of the grip, like sprite cels.
export function brush(p,x,y,turn,side=1) {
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

// Fingers fold behind the grip before curling around its front edge. The
// middle, ring and little fingers release and return at staggered times.
export function triggerPalm(p,{point,fill:f,seam:l,open,weight}) {
  arm(p,point(31+3*weight,32),-1)
  f(ink,0,8,13,1,23,4,34,14,41,27,38,37,27,43,8,42,-6,31,-8,20)
  f(seal,1,10,14,4,22,6,32,15,38,27,36,35,26,41,9,40,-4,31,-6,20)
  f(leather,6,14,19,7,31,16,36,26,30,32,19,36,4,28)
  f('#24243c',19,16,29,16,35,24,26,20,33,30,27,33)
  l(edge,25,14,33,23)
  l('#615874',30,36,36,31)
  for(let i=2;i>=0;i--){
    const spread=smooth(open*1.32-i*.16)
    const x=-9+i*3-4*weight-spread*(12-i*2)
    const y=21+i*7+spread*(4*i-6)
    const b=16+i*2,v=20+i*6
    f(ink,x-1,y-2,x+6,y-5,b,v-5,b+5,v+1,b+2,v+6,x+3,y+5,x-2,y+2)
    f(shadow,x,y-1,x+7,y-4,b,v-3,b+2,v+3,x+3,y+4,x,y+2)
    f(skin,x,y,x+7,y-3,3,v-2,3,v+1,x+4,y+2)
    f(warm,x,y,x+6,y-3,x+10,y-2,x+5,y,x+1,y+1)
    f(ink,1,v-4,b,v-4,b+3,v+3,3,v+4)
    f(leather,3,v-3,b,v-3,b+1,v+1,4,v+2)
    l(edge,4,v-3,9,v-3)
    if(spread>.38)l(shadow,x+7,y-2,x+6,y+2)
  }
}

export function triggerIndex({fill:f,seam:l,press,safe,open}) {
  // Straight along the receiver during a reload, clear of the trigger bow.
  const tip=mix(-20+8*press,-26,safe)+5*open,y=mix(10,-8,safe)+12*open
  const bend=mix(7-3*press,-4,safe)+7*open
  f(ink,tip-5,y-2,tip,y-5,-4,bend-4,12,3,12,13,-4,bend+4,tip+1,y+5,tip-5,y+2)
  f(shadow,tip-4,y-1,tip,y-4,-5,bend-3,10,4,10,11,-5,bend+3,tip+1,y+4,tip-4,y+2)
  f(warm,tip-3,y-1,tip,y-3,-5,bend-2,3,6,-5,bend+1,tip+1,y+2,tip-3,y+1)
  l(sun,tip-2,y-1,tip+2,y-2)
  l(shadow,tip+6,y-2,tip+7,y+1)
}

export function triggerTips({fill:f,seam:l,open,safe,press,weight}) {
  for(let i=0;i<3;i++){
    const curl=1-smooth(open*2.2-i*.12)
    if(curl<.25)continue
    const u=-9+i*3-4*weight-(1-curl)*3,v=21+i*7
    const w=(13-i*2+press+2*weight)*curl
    f(ink,u,v+1,u+4,v-2,u+w,v-2,u+w+2,v+2,u+w,v+5,u+3,v+6,u,v+4)
    f(shadow,u+1,v+1,u+5,v-1,u+w-1,v-1,u+w+1,v+2,u+w-1,v+4,u+3,v+4)
    f(skin,u+3,v,u+w-1,v-1,u+w,v+2,u+5,v+3,u+3,v+2)
    l(warm,u+4,v,u+w-3,v)
    l(shadow,u+4,v+2,u+5,v+3)
    l(sun,u+w-3,v+1,u+w-2,v+1)
  }
  // The thumb opposes the other fingers and lifts from the safety first.
  const x=-1-4*open+3*safe,y=2-12*open-2*safe
  const bx=14-6*open,by=2-8*open
  f(ink,x,y,x+3,y-4,x+9,y-4,bx+5,by-3,23,3,29,10,23,18,16,15,bx-1,by+6,x+4,y+5)
  f(shadow,x+2,y,x+5,y-3,x+9,y-3,bx+4,by-2,21,4,17,9,bx,by+5,x+5,y+4)
  f(warm,x+3,y,x+6,y-2,x+9,y-2,bx+3,by,16,5,bx,by+2,x+6,y+2)
  l(sun,x+5,y-1,x+9,y-1)
  l(shadow,bx-3,by,bx-4,by+3)
  f(ink,14,3,21,2,28,9,27,14,20,19,14,12)
  f(leather,16,4,20,3,26,9,25,13,21,16,16,11)
  l(edge,17,4,21,5)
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
