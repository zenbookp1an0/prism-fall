import {icon,button,wallet} from './ui.js'
import {guns,weapon} from './guns.js'
import {pen} from './pixel.js'
import {rank} from './game.js'

const panel=body=>`<div class="overlay"><section class="panel">${body}</section></div>`
const primary=(action,text)=>`<button class="play cut" data-act="${action}">${text}</button>`
const option=(action,text,symbol)=>`<button class="option" data-act="${action}">${symbol?icon(symbol):''}${text}</button>`
const row=(...a)=>'<div class="row">'+a.join('')+'</div>'
const title=(s,extra='')=>`<div class="heading"><h2>${s}</h2>${extra}${button('back','返回','close')}</div>`

export function hud(hide) {
  return hide?'':`<div class="hud">${button('hide','纯净画面 H','eye')}${button('pause','暂停 Esc')}</div>`
}

export function shop(ui,s,warning) {
  const price=s.shield===0?80:180
  const cost=n=>icon('coin')+n
  ui.innerHTML=panel(title('双形态涂装',wallet(s.coins))+
    guns.map(({name,price},i)=>`<button data-act="gun${i}" class="item ${i===s.gun?'equipped':''}">
      <canvas width="108" height="108"></canvas><span><small>MK-${['I','II','III','IV'][i]}</small>${name}</span>
      <span class="price">${i===s.gun?'已装备':s.owned.includes(i)?'装备':cost(price)}</span></button>`).join('')+
    `<h3>保连击模块</h3><button class="item" data-act="shield">${icon('shield')}
     <span><small>AUTO SAVE × ${s.shield}</small>${s.shield<2?'升级至每局 '+(s.shield+1)+' 次':'自动补射已满级'}</span>
     <span class="price">${s.shield<2?cost(price):'已装备'}</span></button>
     <p class="hint" role="status">${warning||'永久生效，每局首次失误时自动补射。'}</p>`)
  ui.querySelectorAll('canvas').forEach((el,i)=> {
    const p=pen(el.getContext('2d'))
    p.ctx.scale(.57,.57)
    p.ctx.translate(-95,-290)
    weapon(p,i,0,[135,204])
  })
}

export function settings(s) {
  return panel(title('延迟校准')+
    `<p>跟着节拍点击 6 次，自动估算偏移。<br>也可以每次手动调整 10 毫秒。</p>
    <div class="row">${option('minus','− 10')}<span class="value">${s.offset>0?'+':''}${s.offset} ms</span>${option('plus','+ 10')}</div>
    <button id="tap" class="option wide" data-act="calibrate">开始打拍校准</button>
    <p id="calStatus" aria-live="polite">建议戴上耳机，听到鼓点就点。</p>`+
    primary('back','保存并返回'))
}

const rules=`<div class="rules">
  <div style="--c:#33edff"><i>▼</i><b>点射</b>点击亮框内的枪手　F / J</div>
  <div style="--c:#ffc343"><i>Ⅱ</i><b>长按</b>按住，再次合拢时松开　空格</div>
  <div style="--c:#ff6cc7"><i>➜</i><b>换弹</b>划一下，投出爆破弹匣　W / ↑ / →</div></div>`
export function guide() {
  return panel(title('击退楼上枪手')+`<p>左右交替，头顶两道光弧合拢时出手。<br>暗弧预告下一拍。漏拍时枪手会还击。</p>`+rules+
    `<p>终奏时等白线合拢，横扫楼顶四块玻璃。</p>`+primary('play','进入演奏'))
}
export function paused(auto,s,hide) {
  return panel('<h2>'+(auto?'演示暂停':'演奏暂停')+'</h2>'+rules+
    '<p>按 H 切换纯净模式，轻触顶部可恢复</p>'+
    primary('resume','继续')+
    row(option('sound',s.mute?'开启声音':'静音',s.mute?'mute':'sound'),option('hide',hide?'显示界面':'纯净画面','eye'))+
    row(option('shop','武装库','shop'),option('home','返回主页','back')))
}

export function results(g) {
  const {PERFECT,GREAT,MISS}=g.counts
  const stat=(value,name,style='')=>`<div><b class="${style}">${value}</b>${name}</div>`
  return panel(`<h2>${g.auto?'演示结束':g.cleared===24?'拆楼成功':'挑战结束'}</h2>
    <div class="grade">${rank(g.accuracy)}</div>
    <div class="stats">${stat(g.cleared+' / 24','已拆楼层')}${stat(g.accuracy.toFixed(1)+'%','准确率')}
    ${stat(g.best,'最大连击')}${stat(g.auto?'—':'+'+g.coins,g.auto?'演示不发币':'碎片币','earned')}</div>
    <p>完美 ${PERFECT}　良好 ${GREAT}　失误 ${MISS}　补射 ${g.counts['AUTO SAVE!']}</p>`+
    primary('start',g.auto?'亲自挑战':'再来一次')+row(option('shop','武装库','shop'),option('home','返回主页','back')))
}
