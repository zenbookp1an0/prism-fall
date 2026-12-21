import './style.css'
import './panels.css'
import {scenery} from './city.js'
import {clamp} from './pixel.js'
import {guns} from './guns.js'
import {Scene} from './scene.js'
import {sites} from './buildings.js'
import {Round,songDuration,loadSave,saveGame,flickDirection,padAt} from './game.js'
import {home} from './ui.js'
import {hud,shop,settings,guide,paused,results} from './panels.js'
import {enable,effect,begin,clock,hitSound,stop} from './audio.js'

const canvas=document.querySelector('#stage')
const ui=document.querySelector('#ui')
const scene=new Scene(canvas)
scenery(document.querySelector('#wall'))
const save=loadSave()
const motion=matchMedia('(prefers-reduced-motion:reduce)')
const pointers=new Map()
let mode='home', previous, game, pauseTime, hide=false, calibration=null
const time=()=>Math.max(0,clock()-save.offset/1000)

function show(screen,message='') {
  mode=screen
  if(screen==='shop')return shop(ui,save,message)
  ui.innerHTML=({
    home:()=>home(save),settings:()=>settings(save),guide,
    playing:()=>hud(hide),paused:()=>paused(game.auto,save,hide),results:()=>results(game)
  })[mode]()
}
function enter(auto) {
  enable(save.mute)
  if(!auto) {
    save.deckTaught=true
    saveGame(save)
  }
  game=new Round(auto?0:save.shield,auto,e=>{
    scene.fire(e)
    hitSound(e)
  })
  scene.reset(save.site)
  hide=false
  pointers.clear()
  show('playing')
  begin()
}
function bank() {
  if(!game||game.auto)return
  save.coins+=game.coins-(game.paid||0)
  game.paid=game.coins
  saveGame(save)
}
function pause(){
  pauseTime=clock()
  stop()
  bank()
  show('paused')
}
function back() {
  if(mode==='playing')pause()
  else if(mode==='paused')action('resume')
  else if(mode==='shop')show(previous)
  else {
    stop()
    calibration=null
    show('home')
  }
}
function tapBeat() {
  if(!calibration) {
    enable(false)
    begin(0,true)
    calibration={samples:[],last:0,next:1}
    document.querySelector('#tap').textContent='听鼓点，点这里'
    return
  }
  const now=clock(), beat=Math.round(now/.6)
  if(beat<=calibration.last||Math.abs(now-beat*.6)>.25)return
  calibration.last=beat
  const arr=calibration.samples
  arr.push((now-beat*.6)*1000)
  document.querySelector('#tap').textContent='跟拍　'+arr.length+' / 6'
  if(arr.length===6) {
    arr.sort((a,b)=>a-b)
    save.offset=clamp(Math.round((arr[2]+arr[3])/2),-250,250)
    saveGame(save)
    stop()
    calibration=null
    show('settings')
    document.querySelector('#calStatus').textContent='已按中间两次的平均值校准'
  }
}
function action(act) {
  if(act==='back')return back()
  if(act==='play'||act==='demo'||act==='start'){
    if(act==='start'&&!save.deckTaught)return show('guide')
    return enter(act==='demo')
  }
  if(act==='prevSite'||act==='nextSite'){
    save.site=(save.site+(act==='nextSite'?1:-1)+sites.length)%sites.length
    saveGame(save)
    return show('home')
  }
  if(act==='sound'){
    save.mute=!save.mute
    enable(save.mute)
    effect('click','G5',.17)
    saveGame(save)
    return show(mode)
  }
  if(act==='shop') {
    previous=mode
    return show('shop')
  }
  if(act.startsWith('gun')||act==='shield') {
    const i=Number(act.slice(3))
    if(act==='shield'&&save.shield===2)return
    const cost=act==='shield'?(save.shield?180:80):save.owned.includes(i)?0:guns[i].price
    if(cost>save.coins)return show('shop','还差 '+(cost-save.coins)+' 碎片币，演奏即可获得。')
    save.coins-=cost
    if(act==='shield') {
      save.shield++
      if(previous==='paused'&&!game.auto)game.charges++
    } else {
      save.gun=i
      if(!save.owned.includes(i))save.owned.push(i)
    }
    saveGame(save)
    enable(save.mute)
    effect('piano','Eb5',.23)
    return show('shop')
  }
  if(act==='calibrate')return tapBeat()
  if(act==='minus'||act==='plus') {
    calibration=null
    stop()
    save.offset=clamp(save.offset+(act==='minus'?-10:10),-250,250)
    saveGame(save)
    return show('settings')
  }
  if(act==='pause')return pause()
  if(act==='resume') {
    enable(save.mute)
    if(game.hold&&!game.auto) {
      pauseTime=Math.min(pauseTime,game.next.time-.45+save.offset/1000)
      game.hold=null
    }
    pointers.clear()
    begin(pauseTime)
    return show('playing')
  }
  if(act==='hide'){
    hide=!hide
    return show(mode)
  }
  show(act)
}

ui.addEventListener('click',e=>{
  const act=e.target.closest('button')?.dataset.act
  if(act)action(act)
})
function input(fn) {
  if(mode!=='playing'||game.auto)return
  const t=time()
  game.tick(t)
  fn(t)
}
function point(e) {
  const r=canvas.getBoundingClientRect()
  return {x:270*(e.clientX-r.left)/r.width,y:480*(e.clientY-r.top)/r.height}
}
canvas.onpointerdown=e=>{
  if(mode!=='playing')return
  const a=point(e)
  if(a.y<45 && hide){
    if(a.x>230)pause()
    else action('hide')
    return
  }
  if(game.auto)return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,a)
  input(t=>game.down(e.pointerId,t,a))
}
canvas.onpointermove=e=>{
  const a=pointers.get(e.pointerId)
  if(!a)return
  const b=point(e)
  const dx=b.x-a.x, dy=b.y-a.y
  if(!a.swiped && Math.hypot(dx,dy)<9)return
  if(game.next?.type==='plate' && (Math.abs(dx)<Math.abs(dy)||(!padAt(a)&&Math.abs(a.y-scene.aim[1])>36)))return
  input(t=>{
    if(a.swiped && game.plates?.id!==e.pointerId)return
    const index=game.index
    game.swipe(t,e.pointerId,a.x,b.x,flickDirection(a,b))
    a.swiped=game.index!==index||!!game.plates
  })
}
canvas.onpointercancel=canvas.onpointerup=e=>{
  if(!pointers.has(e.pointerId))return
  if(e.type!=='pointercancel')canvas.onpointermove(e)
  pointers.delete(e.pointerId)
  input(t=>game.up(e.pointerId,t))
}
const keys=['KeyF','KeyJ','Space'],swipes=['KeyW','ArrowRight','ArrowUp','KeyS','ArrowDown']
window.onkeydown=e=>{
  if(e.repeat)return
  const code=e.code
  if(code==='Escape')return back()
  if(code==='KeyH'&&['playing','paused'].includes(mode))return action('hide')
  if(mode==='settings'&&code==='Space'){
    e.preventDefault()
    return tapBeat()
  }
  if(mode!=='playing')return
  if(keys.includes(code)||swipes.includes(code)) {
    e.preventDefault()
    input(t=>keys.includes(code)?game.down(code,t):game.swipe(t,0,0,270,code==='KeyS'||code==='ArrowDown'?1:-1))
  }
}
window.onkeyup=e=>{
  if(keys.includes(e.code))input(t=>game.up(e.code,t))
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&mode==='playing')pause()
})
function frame(now) {
  if(mode==='playing'){
    const t=time()
    game.tick(t)
    scene.play(game,t,save.gun,hide,motion.matches)
    if(t>=songDuration) {
      stop()
      bank()
      show('results')
    }
  } else if(mode==='home'||mode==='settings'||mode==='guide'||(mode==='shop'&&previous==='home')) {
    scene.menu(motion.matches?0:now*.001,save.site)
    if(calibration){
      const t=clock()
      const k=calibration.next
      if(t>k*.6-.18){
        effect('kick','C3',.58,Math.max(0,k*.6-t))
        effect('click','G5',.22,Math.max(0,k*.6-t))
        calibration.next++
      }
      document.querySelector('#tap').classList.toggle('pulse',t>.5&&t%.6<.105)
    }
  }
  requestAnimationFrame(frame)
}
show('home')
requestAnimationFrame(frame)
