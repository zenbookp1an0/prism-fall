import {mix,smooth} from './pixel.js'
import {material,part,drawPart} from './mesh.js'

const {sin,cos}=Math
const ink=material('#10152c'),rubber=material('#243151'),fabric=material('#47577a')
const metal=material('#afc9de'),rim=material('#d9f1fb',true),bronze=material('#f09b55',true)
const palm=part('glove')
palm.box(0,0,-6,27,25,14,ink,5)
palm.box(0,0,-7,25,23,13,fabric,5)
palm.box(0,8,-6,21,15,12,rubber,3)
palm.box(0,0,-8,24,15,4,ink,4)
palm.box(0,-1,-9,22,13,3,rubber,4)
palm.box(0,-1,-10,17,9,3,fabric,3)
palm.box(0,-2,-11,13,5,2,metal,1)
palm.box(0,-4,-12,9,1,2,rim)
palm.box(0,4,-11,7,2,2,bronze)
for(const d of [-1,1])palm.box(d*10,3,-10,2,5,3,metal,1)

// Each segment starts at its joint and points along local -Y before curling.
function segment(length,width,armor) {
  const g=part('finger')
  g.box(0,-length*.48,-3,width,length+2,6.5,ink,1.7)
  g.box(0,-length*.52,-3.5,width-.8,length,5,fabric,1.5)
  if(armor){
    g.box(0,-4,-4.5,width-.8,7,4,metal,1.2)
    g.box(0,-6,-5,width-2,1.5,2,rim)
  }else g.box(0,-length+1,-4,width-1.7,2,1.5,metal)
  return {g,length}
}

const fingers=[8,10,11,10,11].map((length,i)=>{
  const w=i===0?5.9:i===4?8:6.6
  return [segment(length,w,true),segment(length*.73,w-.2),segment(length*.55,w-.6)]
})

function sleeve(p,[x,y],end,light) {
  const {ctx,box,poly}=p
  const angle=Math.atan2(x-end,Math.max(40,480-y))
  ctx.save()
  ctx.translate(Math.round(x),Math.round(y))
  ctx.rotate(angle)
  poly([-12,-5,12,-5,21,43,31,103,36,300,-35,300,-27,80,-20,44],'#070921')
  poly([-10,0,10,0,19,44,29,104,33,296,-33,296,-25,81,-18,47],'#243052')
  poly([-9,2,4,4,-3,49,-22,79,-17,42],'#455880')
  poly([9,12,16,40,24,97,6,62,-9,57,10,53],'#121932')
  for(let i=0;i<3;i++){
    const v=27+i*17
    poly([-16,v,13,v+6,-3,v+7,-11,v+14],'#101733')
  }
  poly([-17,18,16,18,17,27,-17,24],'#080d25')
  box(-16,20,31,2,'#b86436')
  poly([-15,3,11,0,16,4,16,16,12,20,-15,17],'#090e23')
  box(-14,5,28,9,'#526988')
  box(-12,8,26,6,'#273556')
  box(-9,4,19,12,'#090e24')
  box(-7,6,15,8,'#1b3c58')
  for(let i=0;i<3;i++)box(-6+i*4,8,3,4,light)
  box(6,8,1,2,'#ffffff')
  box(-15,25,2,16,'#748dab')
  ctx.restore()
}

function glove(p,project,x,y,z,turn,yaw,open,side,light,kick) {
  const a=cos(turn),b=sin(turn),c=cos(yaw),d=sin(yaw)
  const place=([u,v,w])=>{
    const h=u*c+w*d
    return project(x+h*a-v*b,y+h*b+v*a,z+w*c-u*d)
  }
  sleeve(p,place([0,10,0]),side>0?20:304,light)
  drawPart(palm,place,turn)
  for(let i=0;i<5;i++){
    const thumb=i===4,index=i===3,trigger=side<0 && index
    const reach=side<0?0:smooth(open*1.24-(thumb?0:(3-i)*.08))
    const fan=side*(thumb?.51+.3*reach:(i-1.5)*.19*reach)
    const co=cos(fan),si=sin(fan)
    let u=side*(thumb?10:(i-1.5)*6.55),v=thumb?4:i===0?-7:index?-9:-10,w=thumb?-4:0
    const bend=thumb?[.28,.92,1.53]:trigger?[1.25,1.59+kick*.5,2.4+kick*.4]:[.73,1.69,2.69]
    for(const [j,{g,length}] of fingers[i].entries()){
      const angle=trigger?mix(bend[j],1.53,open):mix(bend[j],.08+.22*j,reach)
      const f=cos(angle),s=sin(angle)
      drawPart(g,([dx,dy,dz])=>{
        const h=dy*f+dz*s
        return place([u+dx*co-h*si,v+dx*si+h*co,w+dz*f-dy*s])
      },turn+fan)
      u+=length*f*si;v-=length*f*co;w+=length*s
    }
  }
}

export function hands(p,project,roll,{weight,progress,to},{grip,lift,pocket},kick,charge) {
  const co=cos(roll),si=sin(roll)
  const pull=smooth((progress-.07)/.31)*(1-smooth((progress-.46)/.31))
  const open=Math.max(smooth(progress/.29)*(1-smooth((progress-.55)/.29)),2.4*grip*(1-grip))
  const light=weight>.5?'#ffbd46':'#58ecff'
  // Keep the trigger hand planted while the support hand clears the moving rails.
  const rear=17+weight*4
  const height=22+weight*5
  glove(p,project,rear*co-height*si,rear*si+height*co,-24-12*weight,
    roll-.58-.11*pull,-1.02+.34*pull,pull,-1,light,kick)
  // Scoop under the heavier cannon. Reach forward along the rail for the rifle.
  const x=mix(-23-11*weight,-17,grip)
  const y=mix(11+8*weight,32+lift,grip)
  const z=mix(46-7*weight,17,grip)-(to?34:21)*pull
  const turn=mix(roll+.17+.38*weight+.07*charge,to?.77:.27,pull)
  glove(p,project,x*co-y*si-48*pull,x*si+y*co+pocket*grip+(to?7:-8)*pull,z,
    turn,.92-.58*pull+.16*grip,open,1,light,kick)
}
