import {sites} from './buildings.js'

const paths={
  play:'M3 1h2v1h2v2h2v1h2v2h2v2h-2v2H9v1H7v2H5v1H3z',
  sound:'M1 6h3V5h2V3h2v10H6v-2H4v-1H1zM10 5h2v6h-2zM12 2h2v2h-2zM14 4h2v8h-2zM12 12h2v2h-2z',
  mute:'M1 6h3V5h2V3h2v10H6v-2H4v-1H1zM10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z',
  settings:'M6 0h4v2h2V1h2v2h1v2h-1v1h2v4h-2v2h1v2h-3v-1h-2v3H6v-3H4v1H1v-2h1v-2H0V6h2V4H1V2h3v1h2zM6 5v1H5v4h1v1h4v-1h1V6h-1V5z',
  shop:'M1 4h4V2h6v2h4v10H1zM6 4h4V3H6zM2 7v1h4V7zM10 7v1h4V7zM7 7v3h2V7z',
  demo:'M0 3h16v10H0zM2 5v6h12V5zM6 6v4l5-2z',
  pause:'M3 2h4v12H3zM10 2h4v12h-4z',
  back:'M1 7h2V5h2V3h2v4h8v2H7v4H5v-2H3V9H1z',
  close:'M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z',
  shield:'M1 2h4V1h6v1h4v7h-2v3h-2v2H9v1H7v-1H5v-2H3V9H1zM7 4v3H4v2h3v3h2V9h3V7H9V4z',
  eye:'M0 6h2V4h3V3h6v1h3v2h2v4h-2v2h-3v1H5v-1H2v-2H0zM5 5H4v6h8V5zM7 7h2v2H7z'
}
export const icon=id=>'<svg aria-hidden="true" viewBox="0 0 16 16">'+(id==='coin'?
  '<path fill="#ddffff" d="M0 6l4-4h8l4 4-8 9z"/><path fill="#24f8ff" d="M1 6h14l-7 8z"/><path fill="#596efa" d="M10 6h6l-8 9zM4 6l4-4 3 4z"/>':
  '<path fill-rule="evenodd" d="'+paths[id]+'"/>')+'</svg>'
export const button=(act,label,symbol)=>'<button class="icon" data-act="'+act+'" aria-label="'+label+'" title="'+label+'">'+icon(symbol||act)+'</button>'
export const wallet=n=>'<div class="wallet">'+icon('coin')+n+'</div>'
const bars='<div class="bars">'+[2,3.8,2.6,6,4.2,7.4,3.4].map(h=>'<i style="height:'+h+'cqw"></i>').join('')+'</div>'
export function home(save) {
  const site=sites[save.site]
  return '<header>'+wallet(save.coins)+'<div class="gap"></div>'+button('sound',save.mute?'开启声音':'静音',save.mute?'mute':'sound')+button('settings','设置与延迟校准')+'</header>'+
   `<div class="sites">
      <button data-act="prevSite" aria-label="上一栋建筑">${icon('back')}</button>
      <div aria-live="polite"><b>${site.id}</b> ${site.name} <span>${site.rows.length}F</span>
        <div>${sites.map(s=>'<i'+(s===site?' class="on"':'')+'></i>').join('')}</div>
      </div>
      <button data-act="nextSite" aria-label="下一栋建筑">${icon('back')}</button>
   </div>`+
   '<div class="console"><div class="song">'+bars+'<div><strong>悲怆 · 第三乐章</strong><small>贝多芬　/　24 个爆破点</small></div>'+bars+'</div>'+
   '<button class="play cut" data-act="start">'+icon('play')+'开始演奏</button>'+
   '<div class="links"><button data-act="shop">'+icon('shop')+'武装库</button><button data-act="demo">'+icon('demo')+'观看演示</button></div></div>'
}
