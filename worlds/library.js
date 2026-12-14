(() => {
'use strict';
const $ = id => document.getElementById(id);
const groups = window.STAR_LIBRARY;
const directory=createWorldIndex(groups,window.STAR_OTHER,window.STAR_COUNT);
const {entries,featured,themes,slot}=directory;
const A = window.Observatory;
const aw=1672, ah=941, ratio=aw/ah;
const art=name=>'art/'+name+'.webp';
const cabinURL='../examples/cabin/index.html?library=star';
// A public permalink, never a visitor-supplied "return to" URL.
const libraryHome='https://thestarlibrary.com/';
const project='https://github.com/cocofoxfox/Star-Library';
const viewport=$('viewport'), place=$('place'), spots=$('hotspots'), extras=$('extras');
const pad=(x,n=2)=>String(x).padStart(n,'0');
const number=id=>pad(id+1,3);
const safe=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const icon=(id,flip=false)=>'<svg aria-hidden="true"'+(flip?' class="mirror"':'')+'><use href="#'+id+'"/></svg>';
const attr=(element,label)=>{element.setAttribute('aria-label',label);return element;};
const button=(id,sign,label,flip=false)=>{
  const el=attr($(id),label);
  el.innerHTML=icon(sign,flip);
  return el;
};
const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
const pct=(val,base)=>val*100/base+'%';
const box=(x,y,w,h)=>'left:'+pct(x,aw)+';top:'+pct(y,ah)+';width:'+pct(w,aw)+';height:'+pct(h,ah);
const mobile=()=>innerWidth/innerHeight<=1.1;
const hover=matchMedia('(hover:hover)');
const mod=(v,n=10)=>(v%n+n)%n;
const storage={
  get(k,backup){try{return JSON.parse(localStorage.getItem('star-library.v1.'+k))??backup;}catch{return backup;}},
  set(k,val){try{localStorage.setItem('star-library.v1.'+k,JSON.stringify(val));return true;}catch{return false;}}
};
const routeLanguage=code=>code==='zh'?'zh':'en';
let lang=routeLanguage(location.hash.slice(1).split('/')[0]);
const tr=(zh,en)=>lang==='zh'?zh:en;
function readIds(key){
  const ids=storage.get(key,[]);
  return new Set(Array.isArray(ids)?ids.filter(n=>Number.isInteger(n)&&n>=0&&(!directory.ready()||entries[n])):[]);
}
const saved=readIds('saved'),visited=readIds('opened');
let hints=storage.get('hints',true),scene='hall',shelf=0,sky=2,star=0;
let book=null,catalog=false,favourites=false,query='',filter=-1,scroll=0,readingList=[];
let pageNo=1,tableView=false,newest=false,loadFailed=false;
let timer, animating=false, walkLock=0, lastFocus=null, dialogFocus=null, closeFocus=null;
const covers = id=>{
  if(id>=100)return '<span class="plate letterpress" aria-hidden="true" style="--tone:'+((id*47)%360)+'">'+icon('hints')+'<b>'+number(id)+'</b></span>';
  const vi=id%10;
  return '<span class="plate" aria-hidden="true" style="--strip:url('+art('strip-'+(Math.floor(id/10)+1))+');--x:'+(vi%5*25)+'%;--y:'+(vi<5?0:100)+'%"></span>';
};
const host=id=>entries[id].host;
const postName=id=>entries[id].handle==='i'?tr('相关帖子','Related post'):'@'+entries[id].handle;
const plain=(tag,cls,label)=>{
  const el=document.createElement(tag);
  el.className=cls;
  if(label)attr(el,label);
  return el;
};
function toast(msg){
  const box=$('notice');
  clearTimeout(timer);
  box.textContent=msg;
  box.classList.add('on');
  timer=setTimeout(()=>box.classList.remove('on'),2400);
}
function animate(element,frames,options){
  if(!A.motion.matches && element?.animate)return element.animate(frames,{duration:335,easing:'cubic-bezier(.2,.75,.35,1)',...options});
}
function labels(){
  document.documentElement.lang=tr('zh-CN','en');
  document.title=tr('星夜图书馆','Star Library')+' · LinkOurWorlds';
  pressed($('zh'),lang==='zh'); pressed($('en'),lang==='en');
  attr($('logo'),tr('星夜图书馆 · 回到主厅','Star Library · Return to the hall'));
  pressed(button('hintsBtn','hints',tr('显示入口标记','Show hints')),hints);
  document.body.classList.toggle('hiddenHints',!hints);
  pressed(button('audioBtn',A.audible?'sound':'quiet',tr('环境声与音乐','Ambience and music')),A.audible);
  $('audioBtn').hidden=typeof window.AudioContext!=='function';
  button('infoBtn','info',tr('参观指南、回馆图标与外链说明','Visitor guide, library icon and external links'));
  const fs=!!document.fullscreenElement;
  button('fullBtn',fs?'shrink':'expand',fs?tr('退出全屏','Exit full screen'):tr('全屏','Full screen')).hidden=!document.fullscreenEnabled;
  for(const id of ['readClose','catClose','infoClose'])button(id,'close',tr('关闭','Close'));
  button('panLeft','next',tr('向左看','Look left'),true);
  button('panRight','next',tr('向右看','Look right'));
  button('before','next',tr('上一本','Previous book'),true);
  button('after','next',tr('下一本','Next book'));
  renderDock();
}
const names=()=>({
  hall:tr('主厅','Hall'),stair:tr('旋梯','Stairs'),gallery:tr('书廊','Gallery'),shelf:tr('书架','Shelf'),
  lens:tr('望远镜','Telescope'),all:tr('图录','Index'),saved:tr('收藏','Saved')
});
function renderDock(){
  const n=names();
  $('dock').innerHTML=[['hall','house'],[scene==='lens'?'shelf':'gallery','shelves'],['lens','scope'],['all','index'],['saved','save']].map(([v,i])=>
    '<button data-go="'+v+'"'+(scene===v?' aria-current="page"':'')+'>'+icon(i)+'<span>'+n[v]+'</span>'+
    (v==='saved'&&saved.size?'<em>'+saved.size+'</em>':'')+'</button>').join('');
}
const preloadCache = new Map();
function preload(name){
  if(preloadCache.has(name))return;
  const img=new Image();img.decoding='async';img.src=art(name);preloadCache.set(name,img);
}
// Scale in one coordinate system. Tall screens let visitors pan inside the room.
function resize(center=null){
  const vw=viewport.clientWidth,vh=viewport.clientHeight,r=vw/vh;
  // Preserve the entire horizontal sweep in landscape. In portrait, pan
  // between the objects instead of making the windows too small to tap.
  let w=r<=1.1?vh*ratio*(r<.9?1:.9):Math.min(vw,vh*1.86);
  if(scene==='shelf'){
    const top=mobile()||vw<=790&&vh>550?141:0;
    w=Math.min(Math.max(vw,760),Math.max(780,(vh-top-12)*ratio));
    if(mobile())w=Math.max(w,Math.min(1160,(vh-230)*ratio));
    if(vh<520)w=Math.max(640,Math.min(vw,(vh-12)*ratio));
  }else if(scene==='lens'){
    w=r<=1.3?Math.min(vw*1.74,Math.max(406,(vh-300)*ratio)):Math.min(vw,vh*ratio);
  }else if(scene==='gallery'){
    w=Math.max(w,Math.min(1040,vh*ratio));
  }
  place.classList.toggle('letterbox',vh-w/ratio>60);
  place.classList.toggle('pillarbox',vw-w>50);
  place.style.width=w+'px';
  place.style.height=w/ratio+'px';
  place.style.setProperty('--sw',w+'px');
  place.style.setProperty('--sh',w/ratio+'px');
  const focus=center??(scene==='hall'?660:scene==='stair'?1110:scene==='gallery'&&mobile()?324:scene==='shelf'&&mobile()?325:836);
  viewport.scrollLeft=(scene==='lens'?836:focus)/aw*w-vw/2;
  arrows();
}
function arrows(){
  $('panLeft').hidden=scene==='lens'||viewport.scrollLeft<12;
  $('panRight').hidden=scene==='lens'||viewport.scrollLeft+viewport.clientWidth>viewport.scrollWidth-12;
}
function pan(d){
  viewport.scrollBy({left:viewport.clientWidth*d*.72,behavior:A.motion.matches?'instant':'smooth'});
  if(A.motion.matches)arrows();
}
function centerSpot(x){
  const pos=x*place.clientWidth/aw;
  if(pos<viewport.scrollLeft+26||pos>viewport.scrollLeft+viewport.clientWidth-26)viewport.scrollLeft=pos-viewport.clientWidth/2;
}
viewport.addEventListener('scroll',arrows,{passive:true});
$('panLeft').onclick=()=>pan(-1);
$('panRight').onclick=()=>pan(1);
window.addEventListener('resize',()=>resize((viewport.scrollLeft+innerWidth/2)*aw/(place.clientWidth||innerWidth)));
function tip(x,y,title,subtitle=''){
  if(!hover.matches||book!==null||catalog)return;
  const t=$('tip');
  t.innerHTML=safe(title)+(subtitle?'<small>'+safe(subtitle)+'</small>':'');
  t.hidden=false;
  t.style.left=Math.max(9,Math.min(x+16,innerWidth-t.offsetWidth-9))+'px';
  t.style.top=Math.max(9,Math.min(y+19,innerHeight-t.offsetHeight-10))+'px';
}
function hideTip(){$('tip').hidden=true;}
const rooms=['hall','stair','gallery','shelf','lens'];
function dissolve(to){
  if(to===scene||A.motion.matches||!place.clientWidth||!$('scenery').naturalWidth)return;
  const rect=place.getBoundingClientRect();
  const previous=$('scenery').cloneNode(false);
  previous.removeAttribute('id');previous.className='afterimage';
  previous.style.cssText='left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px';
  $('stage').querySelector('.afterimage')?.remove();
  $('stage').append(previous);
  const fade=animate(previous,[{opacity:.93},{opacity:0}],{duration:490,easing:'ease-in-out'});
  if(fade)fade.onfinish=fade.oncancel=()=>previous.remove();else previous.remove();
}
function jumpToRoom(to,focusX,turn=false){
  if(!rooms.includes(to))return;
  const oldRoom=scene;
  dissolve(to);
  scene=to;
  hideTip();
  document.body.dataset.room=scene;
  $('sceneName').textContent=names()[scene];
  $('ambient').style.backgroundImage='url("'+art(scene)+'")';
  $('scenery').src=art(scene);
  spots.replaceChildren();
  extras.replaceChildren();
  if(scene==='hall')hall();
  if(scene==='stair')landing();
  if(scene==='gallery')gallery();
  if(scene==='shelf')bookcase();
  if(scene==='lens')telescope();
  renderDock();
  resize(focusX);
  A.set(scene,book!==null||catalog);
  if(oldRoom!==to||turn){
    $('sceneName').focus({preventScroll:true});
    if(oldRoom!==to)A.cue(to);
    animate(viewport,[{opacity:.24},{opacity:1}],{duration:460,easing:'ease-in-out'});
    animate(extras,[{opacity:0},{opacity:1}],{duration:420,delay:80,fill:'backwards'});
  }
}
function visit(to,g){
  if(to==='all'||to==='saved'){showIndex(to==='saved');return;}
  remember();
  if(to==='shelf'&&g!==undefined)shelf=g;
  else if(to==='shelf'&&scene==='lens')shelf=sky;
  if(to==='lens'&&g!==undefined){sky=g;star=0;}
  else if(to==='lens'&&scene==='shelf'){
    sky=shelf;
    const last=[...visited].reverse().find(n=>entries[n]?.featured&&entries[n].gi===sky);
    star=last===undefined?0:entries[last].vi;
  }
  jumpToRoom(to,undefined,to===scene);
  remember('push');
}
function mark(title,sub,rect,at,action,style='',tab=true){
  const [x,y,w,h]=rect, [mx,my]=at;
  const el=plain(typeof action==='string'?'a':'button','hot '+style,title+(sub?' · '+sub:''));
  el.style.cssText=box(x,y,w,h);
  if(!tab)el.tabIndex=-1;
  if(typeof action==='string'){
    el.href=action;el.referrerPolicy='no-referrer';el.dataset.crossing='frost';
  }else el.onclick=action;
  el.innerHTML='<span class="mark" style="left:'+pct(mx-x,w)+';top:'+pct(my-y,h)+'"><i class="jewel" data-origin></i><strong>'+safe(title)+'</strong></span>';
  el.onfocus=()=>{if(el.matches(':focus-visible'))centerSpot(mx);};
  spots.append(el);
  return el;
}
function windowTo(position,rect,at,title,style='arch'){
  const id=slot(position);
  if(id!==position)title=entries[id][lang];
  const el=mark(title,host(id),rect,at,()=>openBook(id),style);
  el.dataset.window=id;
  if(id<100)el.onpointerenter=()=>preload('strip-'+(Math.floor(id/10)+1));
}
function hall(){
  windowTo(0,[319,82,196,514],[416,536],tr('东京夜站','Kōenji'));
  windowTo(10,[562,83,195,511],[660,536],tr('姑苏园林','Suzhou'));
  windowTo(30,[804,82,198,512],[904,536],tr('潜入深蓝','Slopwater'));
  const stairs=mark(tr('上楼','Go upstairs'),tr('前往书廊','To the shelves'),[1016,279,386,377],[1211,547],()=>visit('stair'),'steps');
  stairs.style.clipPath='polygon(55% 0,94% 10%,85% 45%,100% 100%,0 100%,18% 52%,58% 30%)';
  mark(names().lens,'',[1365,242,296,460],[1517,470],()=>visit('lens'),'telescope');
  const local=mark(tr('极光小屋','Aurora Cabin'),tr('试走一趟，点左上角的图标回馆','Try the round trip. Select the star and book to return'),[432,676,739,200],[944,793],
    cabinURL+'#'+lang,'cabin');
  local.style.clipPath='polygon(0 100%,10% 30%,43% 0,85% 19%,100% 100%)';
  mark(tr('偶遇一册','Surprise me'),tr('星象仪','Armillary'),[45,464,249,326],[180,649],surprise,'sphere quiet');
  windowTo(20,[1192,9,160,194],[1260,147],tr('木星云海','Jupiter'),'quiet');
  windowTo(24,[1370,0,193,123],[1458,85],tr('星尘之梦','Stardust'),'quiet');
  mark(tr('世界图录','World index'),directory.total+tr(' 本藏书',' books'),[56,805,359,97],[300,834],()=>showIndex(false),'quiet');
  mark(tr('书廊','Gallery'),'', [4,75,163,379],[93,345],()=>visit('gallery'),'quiet spineDoor');
  // Each shelf has independent bindings. Foreground geometry follows the irregular spine widths.
  bindings([0,16,27,51,73,93,113,132],76,243,0,41);
  bindings([19,49,76,106,134,164],257,472,10,53);
  bindings([0,19,45,70,96],476,683,20,14);
  bindings([4,36,63,86],682,733,31);
  bindings([1354,1670],709,775,41,19);
  bindings([1343,1672],776,842,42,22);
  bindings([1196,1352],206,255,66,0,14,2);
  bindings([1413,1664],293,550,39,-36,20,5,true);
  bindings([1340,1660],146,238,50,-97,24,3);
  bindings([1553,1671],99,181,81,-52,10,2);
  // The desk contains a visitor's own bookmarks.
  mark(tr('书签','Bookmarks'),'', [314,705,138,99],[391,768],()=>showIndex(true),'quiet');
}
function landing(){
  mark(tr('进入书廊','Enter the gallery'),tr('十架藏书','10 shelves'),[1085,90,272,381],[1216,340],()=>visit('gallery'),'passage');
  mark(tr('继续上楼','Climb the stairs'),'', [682,470,682,470],[1034,658],()=>visit('gallery'),'carpet quiet');
  mark(tr('阅读椅','Reading chair'),tr('继续上次阅读','Read again'),[699,244,213,188],[806,372],()=>openBook([...visited].at(-1)??slot(0)),'chair');
  mark(tr('回主厅','Hall'),'', [3,670,603,267],[241,789],()=>visit('hall'),'return');
  mark(tr('偶遇一册','Surprise me'),'', [476,156,126,122],[541,212],surprise,'quiet');
  windowTo(0,[0,218,75,392],[38,360],tr('东京','Tokyo'),'quiet arch');
  windowTo(10,[105,188,142,424],[171,400],tr('姑苏','Suzhou'),'quiet arch');
  windowTo(30,[271,179,151,385],[340,419],tr('深蓝','Ocean'),'quiet arch');
  windowTo(20,[605,0,183,204],[700,137],tr('木星云海','Jupiter'),'quiet');
  windowTo(21,[790,0,108,178],[842,98],tr('空间站','Orbit'),'quiet');
  windowTo(23,[904,3,102,134],[949,81],tr('虚空','Void'),'quiet');
  bindings([1363,1467],23,429,40,-48,8,3);
  bindings([1525,1672],7,462,60,5,7,3);
  bindings([651,1004],223,343,5,-40,27,4,true);
  mark(tr('书廊','Gallery'),'', [1422,480,247,222],[1550,552],()=>visit('gallery'),'quiet');
}
function advisory(v){
  return v.notice?.[lang==='zh'?0:1]||'';
}
function surprise(){
  const choices=featured.filter(v=>!advisory(v));
  if(!choices.length)return showIndex();
  const possible=choices.filter(v=>!visited.has(v.id));
  const pool=possible.length?possible:choices;
  openBook(pool[Math.floor(Math.random()*pool.length)].id);
}

// The overview's miniature bindings use perspective lines. Keyboard users have
// the complete set of large, individually focusable spines in the gallery.
function bindings(edges,y0,y1,start,slope=0,columns=0,rows=1,behind=false){
  const left=edges[0],width=edges.at(-1)-left,height=y1-y0,offset=Math.min(slope,0);
  if(columns)edges=Array.from({length:columns+1},(_,i)=>left+i*width/columns);
  const bank=plain('button','hot bookbank',tr('近看书脊','Inspect bindings'));
  bank.tabIndex=-1;
  bank.style.cssText=box(left,y0+offset,width,height+Math.abs(slope));
  const y=x=>pct(slope*x-offset,height+Math.abs(slope));
  const y2=x=>pct(slope*x-offset+height,height+Math.abs(slope));
  bank.style.clipPath='polygon(0 '+y(0)+',100% '+y(1)+',100% '+y2(1)+',0 '+y2(0)+')';
  const line=document.createElement('i');
  line.className='glint';line.hidden=true;bank.append(line);
  function identify(e,glow){
    const rect=bank.getBoundingClientRect();
    const u=Math.min(.999999,Math.max(0,(e.clientX-rect.left)/rect.width));
    const v=((e.clientY-rect.top)/rect.height*(height+Math.abs(slope))+offset-u*slope)/height;
    const col=edges.findIndex(x=>x>left+u*width)-1;
    const row=Math.min(rows-1,Math.max(0,Math.floor(v*rows)));
    const id=slot((start+col+row*(edges.length-1))%featured.length);
    if(glow&&e.pointerType!=='touch'){
      line.style.cssText='left:'+pct(edges[col]-left,width)+';width:'+pct(edges[col+1]-edges[col],width)+
       ';top:'+pct(height*row/rows+u*slope-offset,height+Math.abs(slope))+';height:'+pct(height/rows,height+Math.abs(slope));
      line.hidden=false;
      tip(e.clientX,e.clientY,entries[id][lang],number(id)+' · '+groups[entries[id].gi][lang]);
    }
    return id;
  }
  bank.onpointermove=e=>identify(e,true);
  bank.onpointerleave=()=>{hideTip();line.hidden=true;};
  bank.onclick=e=>{line.hidden=true;openBook(identify(e,false));};
  if(behind)spots.prepend(bank);else spots.append(bank);
}
// Surveyed shelf corners. Interpolate the height of each row at the pointer
// so that a distant binding is still selectable on a receding shelf.
function gallery(){
  const wall=[
    // outer edge, inner edge, top at both ends, base at both ends, brass plate
    [75,265,63,172,724,681,170,783,69],
    [300,407,198,261,666,647,355,728,55],
    [428,496,273,313,639,627,461,697,45],
    [507,555,320,345,621,612,531,669,39],
    [560,606,346,371,610,603,582,640,33]
  ];
  const note=plain('div','galleryGuide');
  const idle=()=>{note.textContent=tr('点铜牌走近书架，点书脊翻书','Select a plaque for a shelf or a spine for a book');};
  idle();extras.append(note);
  for(let group=0;group<10;group++){
    const right=group>=5;
    const depth=right?9-group:group;
    const [outer,inner,topL,topR,baseL,baseR,px,py,size]=wall[depth];
    const x=right?aw-inner:outer, width=inner-outer, height=baseL-topL;
    const tag=pad(group+1)+' · '+groups[group][lang];
    const volume=group*10;
    const panel=plain('button','bay',tag);
    panel.dataset.bay=group;
    panel.style.cssText=box(x-6,topL,width+12,py+66-topL);
    const plaque=plain('span','plaque');
    plaque.textContent=pad(group+1);
    plaque.style.cssText='left:'+pct((right?aw-px:px)-x+6,width+12)+';top:'+pct(py-topL,py+66-topL)+';--plateW:'+size/aw;
    panel.append(plaque);spots.append(panel);
    const highlight=()=>{note.textContent=tag;panel.classList.add('lit');preload('strip-'+(group+1));};
    const clear=()=>{panel.classList.remove('lit');idle();};
    panel.onpointerenter=highlight;panel.onpointerleave=clear;
    panel.onfocus=()=>{if(panel.matches(':focus-visible')){centerSpot(right?aw-px:px);highlight();}};
    panel.onblur=clear;
    panel.onclick=()=>visit('shelf',group);
    const bank=plain('button','hot bookbank sideBay',tr('翻一本书','Open a volume')+' · '+tag);
    bank.tabIndex=-1;
    bank.dataset.case=group;
    bank.style.cssText=box(x,topL,width,height);
    const cuts=['0%',pct(topR-topL,height),pct(baseR-topL,height),'100%'];
    if(right)cuts.reverse();
    bank.style.clipPath=right?'polygon(0 '+cuts[2]+',100% 0,100% 100%,0 '+cuts[1]+')':
      'polygon(0 0,100% '+cuts[1]+',100% '+cuts[2]+',0 100%)';
    const line=plain('i','glint');
    line.hidden=true;bank.append(line);
    function hit(e,glow){
      const r=bank.getBoundingClientRect();
      const u=Math.max(0,Math.min(.999999,(e.clientX-r.left)/r.width)),d=right?1-u:u;
      const top=(topR-topL)*d,span=height+((baseR-baseL)-(topR-topL))*d;
      const v=Math.max(0,Math.min(.999999,((e.clientY-r.top)/r.height*height-top)/span));
      const row=Math.floor(v*4), col=Math.floor(u*10);
      const id=slot(volume+(col+row*3)%10);
      if(glow){
        line.style.cssText='left:'+col*10+'%;width:10%;top:'+pct(top+row*span/4,height)+';height:'+pct(span/4,height);
        line.hidden=false;
        tip(e.clientX,e.clientY,entries[id][lang],number(id)+' · '+groups[group][lang]);
      }
      return id;
    }
    bank.onpointerenter=highlight;
    bank.onpointermove=e=>{if(e.pointerType!=='touch')hit(e,true);};
    bank.onpointerleave=()=>{line.hidden=true;hideTip();clear();};
    bank.onclick=e=>{line.hidden=true;openBook(hit(e,false));};
    spots.append(bank);
  }
  mark(tr('观星','Look closer'),names().lens,[675,165,324,502],[836,584],()=>visit('lens',2),'arch observatory');
  const down=attr(plain('button','downstairs'),tr('返回楼梯','Back to the stairs'));
  down.innerHTML=icon('stairs')+tr('下楼','Stairs');
  down.onclick=()=>visit('stair');extras.append(down);
}
const spines=[
  // left, right, head, inset left, inset right, measured from the master
  [175,324,127,189,305],[324,456,125,336,438],[456,585,144,467,573],
  [585,716,129,601,702],[716,853,139,730,840],[853,986,142,870,973],
  [986,1111,140,1000,1099],[1111,1233,129,1125,1224],[1233,1361,130,1249,1351],
  [1361,1513,131,1383,1498]
];
function rail(parent,group){
  const label=scene==='lens'?tr('星图 '+pad(group+1),'SKY '+pad(group+1)):tr('第 '+pad(group+1)+' 架','SHELF '+pad(group+1));
  parent.innerHTML='<button class="round" id="lastRoute">'+icon('next',true)+'</button>'+
    '<button class="routeName" id="whichRoute"><small>'+label+'　/　10</small><strong>'+
    safe(groups[group][lang])+'</strong></button><button class="round" id="nextRoute">'+icon('next')+'</button>';
  attr($('lastRoute'),tr('上一组','Previous group')).onclick=()=>changeGroup(-1);
  attr($('nextRoute'),tr('下一组','Next group')).onclick=()=>changeGroup(1);
  attr($('whichRoute'),tr('打开这组的图录','Open this group in the index')).onclick=()=>showIndex(false,group);
}
function bookcase(){
  extras.innerHTML='<div class="shelfNav"></div><div class="browseLabel"></div>';
  rail(extras.firstElementChild,shelf);
  const readout=extras.lastElementChild;
  const showTitle=id=>{
    if(id===null)readout.textContent=tr('选一本书，翻开它','Choose a book to open');
    else readout.innerHTML='<span>'+number(id)+'</span>'+safe(entries[id][lang]);
  };
  showTitle(null);
  spines.forEach(([left,right,top,inside,end],i)=>{
    const id=slot(shelf*10+i);
    const el=plain('button','leaf',number(id)+' · '+entries[id][lang]);
    el.dataset.id=id;
    el.style.cssText=box(left,top,right-left,782-top)+';--bx:calc(var(--sw) * '+(-left/aw)+');--by:calc(var(--sh) * '+(-top/ah)+')';
    el.innerHTML='<span class="inset" style="left:'+pct(inside-left,right-left)+';top:'+pct(332-top,782-top)+
      ';width:'+pct(end-inside,right-left)+';height:'+pct(191,782-top)+'">'+covers(id)+'<small>'+number(id)+
      '</small></span><span class="ribbon" '+(saved.has(id)?'':'hidden')+'></span>';
    el.onpointerenter=()=>showTitle(id);
    el.onpointerleave=()=>showTitle(null);
    el.onfocus=()=>{if(el.matches(':focus-visible')){showTitle(id);centerSpot((left+right)/2);}};
    el.onblur=()=>showTitle(null);
    el.onclick=()=>openBook(id);
    spots.append(el);
  });
  // Left and right pilasters also work as page controls.
  for(const dir of [-1,1]){
    const b=plain('button','hot pilaster',dir===1?tr('下一架','Next shelf'):tr('上一架','Previous shelf'));
    b.style.cssText=box(dir===-1?8:1526,180,130,572);
    b.onclick=()=>changeGroup(dir);
    b.innerHTML=icon('next',dir===-1);spots.append(b);
  }
}
// Logical instruments are grouped into ten skies. Every selectable point maps
// to a real volume. The dial changes focus and the arrows switch the sky.
const path=[[619,395],[694,250],[827,182],[891,342],[1080,328],[998,484],[1108,601],[890,693],[781,542],[611,602]];
function constellation(group){
  const a=(group-2)*.55;
  return path.map(([x,y],i)=>{
    const dx=x-832,dy=y-444,w=group===2?1:.86+.15*Math.cos(i*group+i);
    return [832+w*(dx*Math.cos(a)-dy*Math.sin(a)),444+w*(dx*Math.sin(a)+dy*Math.cos(a))];
  });
}
function telescope(){
  const map=constellation(sky);
  const title=plain('div','scopeTitle');
  const nav=plain('div','scopeNav');
  extras.append(nav,title);
  rail(nav,sky);
  const shell=nav.querySelector('.routeName');
  nav.prepend(shell);
  const line=plain('div','line');line.append($('lastRoute'),$('nextRoute'));nav.append(line);
  const text=plain('p','');
  text.textContent=tr('点一颗星，翻开它对应的书。','Select a star to open its book.');
  nav.append(text);
  spots.innerHTML='<svg viewBox="0 0 1672 941" class="skyMap" aria-hidden="true"><path d="M'+map.map(p=>p.join(' ')).join(' L')+'"/></svg>';
  map.forEach(([x,y],i)=>{
    const id=slot(sky*10+i), el=plain('button','star',number(id)+' · '+entries[id][lang]);
    el.dataset.id=id;
    el.innerHTML='<i></i>';
    el.style.cssText='left:'+pct(x,aw)+';top:'+pct(y,ah)+';--pace:'+(1.3+i*.17)+'s;--tint:'+['#76c7fd','#ac9fff','#ffe1a0'][i%3];
    el.onpointerenter=e=>{if(e.pointerType!=='touch')chooseStar(i,true);};
    el.onfocus=()=>{if(el.matches(':focus-visible'))chooseStar(i,true);};
    el.onclick=()=>{chooseStar(i);openBook(id);};
    spots.append(el);
  });
  const dial=plain('button','dial',tr('转动调焦轮，寻找下一颗星','Turn the dial to find the next star'));
  dial.onclick=()=>{chooseStar(mod(star+1),true);remember();};
  spots.append(dial);
  chooseStar(star);
}
function chooseStar(i,sound=false){
  if(sound&&star!==i)A.cue('bell',i);
  star=i;
  const id=slot(sky*10+i),title=extras.querySelector('.scopeTitle');
  spots.querySelectorAll('.star').forEach((el,j)=>pressed(el,j===i));
  title.innerHTML='<small class="miniLabel">'+tr('星位','STAR')+'　'+number(id)+'</small><button>'+
   covers(id)+'<span>'+safe(entries[id][lang])+'</span><span class="line">'+tr('翻开这本书','Open book')+icon('next')+'</span></button>';
  title.querySelector('button').onclick=()=>openBook(id);
}
function changeGroup(direction){
  if(scene!=='shelf'&&scene!=='lens')return;
  const focus=document.activeElement?.id;
  if(scene==='shelf'){
    shelf=mod(shelf+direction);
    A.cue('shelf');
  }else{sky=mod(sky+direction);star=0;A.cue('bell',sky);}
  jumpToRoom(scene);
  animate(spots,[{opacity:.34},{opacity:1}],{duration:290});
  remember();
  if(focus==='nextRoute'||focus==='lastRoute')$(focus).focus({preventScroll:true});
}
function pin(id,withTitle=false){
  const now=saved.has(id);
  const lab=now?tr('移除收藏','Remove bookmark'):tr('加入收藏','Bookmark');
  return '<button class="pin" data-pin="'+id+'" aria-label="'+safe(lab+' · '+entries[id][lang])+'" aria-pressed="'+now+'">'+
    icon('save')+(withTitle?'<span>'+(now?tr('已收藏','Saved'):tr('收藏','Save'))+'</span>':'')+'</button>';
}
function toggle(id){
  const existing=saved.has(id);
  if(existing)saved.delete(id);else saved.add(id);
  if(!storage.set('saved',[...saved]))toast(tr('当前浏览器无法保存，请在关闭前导出。','Storage is unavailable. Export your picks before leaving.'));
  else if(!existing)A.cue('bell',entries[id].vi??id%10);
  if(book!==null){
    const focused=$('pages').querySelector('.pin').matches(':focus-visible');
    $('pages').querySelector('.pin').outerHTML=pin(id,true);
    if(focused)$('pages').querySelector('.pin').focus();
  }
  if(catalog){
    updateCollection();
    if(book===null)$('volumes').querySelector('[data-pin="'+id+'"]')?.focus({preventScroll:true});
  }
  const ribbon=spots.querySelector('.leaf[data-id="'+id+'"] .ribbon');
  if(ribbon)ribbon.hidden=existing;
  renderDock();
}
// Render just one page. The hall never requests the larger directory.
const pageSize=()=>tableView?50:24;
function loadDirectory(){
  loadFailed=false;
  return directory.load().then(()=>{
    for(const set of [saved,visited])for(const id of set)if(!entries[id])set.delete(id);
    renderDock();
    return true;
  }).catch(()=>{
    loadFailed=true;
    toast(tr('暂时只能打开精选书架。请重试。','Only featured books are available. Please retry.'));
    return false;
  });
}
function showIndex(only=false,group=-1){
  lastFocus=document.activeElement;
  catalog=true;favourites=only;filter=group;query='';scroll=0;pageNo=1;
  tableView=storage.get('table',false)===true;
  newest=storage.get('newest',false)===true;
  A.cue('paper');renderIndex();remember('push');
}
function searchHint(){
  const q=$('query');
  q.placeholder=innerWidth<=480?tr('搜索','Search'):innerWidth<=960?
    tr('书名、标签、编号或 @','Title, tag, # or @'):q.getAttribute('aria-label');
}
window.addEventListener('resize',()=>{if(catalog)searchHint();});
function renderIndex(){
  $('catalog').hidden=false;
  keepFocus();
  const q=$('query');
  attr(q,tr('搜索书名、标签、编号、域名或 X 账号','Search title, tags, number, domain or X handle'));
  searchHint();
  q.value=query;
  const sel=attr($('category'),tr('筛选作品','Filter worlds'));
  sel.innerHTML='<option value="-1">'+tr('全部主题','All themes')+'</option>'+
    '<option value="-3">'+tr('只看游戏','Games only')+'</option>'+
    '<option value="-2">'+tr('馆藏精选','Featured')+'</option>'+themes.map((g,i)=>
    '<option value="'+i+'">'+safe(g[lang])+'</option>').join('');
  sel.value=filter;
  attr($('export'),tr('导出收藏','Export saved')).innerHTML=icon('download')+'<span>'+tr('导出收藏','Export saved')+'</span>';
  const downloadLabel=tr('下载全部世界的 CSV 总表','Download the full CSV catalog');
  attr($('csvFile'),downloadLabel).innerHTML=icon('download');
  $('csvFile').title=downloadLabel;
  button('pagePrev','next',tr('上一页','Previous page'),true);
  button('pageNext','next',tr('下一页','Next page'));
  attr($('pageNo'),tr('输入页码','Page number'));
  $('catalog').querySelector('.catNote').textContent=tr('部分作品含闪光、战斗或惊悚画面。进入前请看书页提示和目标域名。','Some works include flashes, combat or frightening scenes. Check the notes and domain before you enter.');
  if(!directory.ready()){
    loadDirectory().then(()=>{if(catalog){updateCollection();$('volumes').scrollTop=scroll;}});
  }
  updateCollection();
  $('volumes').scrollTop=scroll;
  $('catClose').focus({preventScroll:true});
}
function results(){
  return directory.find(query,filter,favourites?saved:null,newest);
}
function referenceLabel(v){
  if(v.x)return postName(v.id);
  if(v.video)return ({'www.youtube.com':'YouTube','www.bilibili.com':'Bilibili','vimeo.com':'Vimeo','x.com':'X'})[new URL(v.video).hostname]||tr('演示','Video');
  return v.source?tr('出处','Source'):'—';
}
function tableRow(v){
  const id=v.id;
  return '<div class="record"><button data-open="'+id+'"><span class="serial">'+number(id)+'</span>'+
    '<span class="recordTitle">'+safe(v[lang])+'<small>'+safe(v.host)+'</small></span>'+
    '<span class="theme">'+safe(themes[v.gi][lang])+'</span>'+
    '<span class="credit">'+safe(referenceLabel(v))+'</span></button>'+pin(id)+'</div>';
}
function card(v){
  const id=v.id;
  return '<div class="card"><button data-open="'+id+'">'+covers(id)+
    '<span class="num">'+number(id)+'</span><span class="caption">'+safe(v[lang])+
    '</span><small>'+safe(v.host)+'</small></button>'+pin(id)+'</div>';
}
function updateCollection(){
  const selected=results(),size=pageSize(),pages=Math.max(1,Math.ceil(selected.length/size));
  const ready=directory.ready();
  $('catTitle').textContent=favourites?tr('我的收藏','Bookmarks'):tableView?tr('世界总表','All worlds'):tr('世界图录','World index');
  $('total').textContent=ready?selected.length+' / '+directory.total:
    loadFailed?tr('仅精选','Featured only'):tr('载入中…','Loading…');
  const savedBtn=$('onlySaved');
  savedBtn.innerHTML=icon('save')+'<span>'+tr('只看收藏','Saved only')+'</span>';
  attr(savedBtn,tr('只看收藏','Saved only'));pressed(savedBtn,favourites);
  const viewText=tableView?tr('封面','Covers'):tr('总表','Table');
  attr($('viewMode'),viewText).innerHTML=icon(tableView?'grid':'rows')+'<span>'+viewText+'</span>';
  $('sortBy').textContent=newest?tr('编号 ↓','ID ↓'):tr('编号 ↑','ID ↑');
  attr($('sortBy'),newest?tr('按编号升序排列','Sort by ID in ascending order'):tr('按编号降序排列','Sort by ID in descending order'));
  $('export').hidden=!favourites||saved.size===0||!ready;
  if(ready||loadFailed)pageNo=Math.max(1,Math.min(pages,pageNo));
  const start=(pageNo-1)*size;
  $('pagePrev').disabled=pageNo<=1;
  $('pageNext').disabled=pageNo>=pages;
  $('pageNo').value=pageNo;$('pageNo').max=pages;
  $('pageCount').textContent='/ '+pages;
  $('pageNo').parentElement.hidden=pages<2;
  $('catalog').querySelector('.pageBar').hidden=pages<2&&$('export').hidden;
  const list=$('volumes'),pos=list.scrollTop;
  list.classList.toggle('records',tableView);
  list.innerHTML=selected.slice(start,start+size).map(tableView?tableRow:card).join('');
  list.hidden=!selected.length;
  list.scrollTop=pos;
  $('empty').hidden=!!selected.length;
  $('empty').textContent=!ready&&!loadFailed?tr('正在打开总表…','Opening the catalog…'):
    favourites&&!saved.size?tr('点书上的书签，就能把它留在这里。','Use the bookmark on a book to save it here.'):
    tr('没有匹配的世界。换个词，或切换到全部主题。','No matches. Try another word or choose all themes.');
}
function changePage(next){
  const target=Math.max(1,Math.min(Number($('pageNo').max),Math.trunc(Number(next))||1));
  // Enter commits the number. A later blur must not remove the link being clicked.
  if(target===pageNo){$('pageNo').value=pageNo;return;}
  pageNo=target;
  $('volumes').scrollTop=scroll=0;updateCollection();remember();
}
$('pagePrev').onclick=()=>changePage(pageNo-1);
$('pageNext').onclick=()=>changePage(pageNo+1);
$('pageNo').onchange=e=>changePage(e.target.value);
$('pageNo').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();changePage(e.target.value);e.target.select();}};
$('viewMode').onclick=()=>{
  const offset=(pageNo-1)*pageSize();
  tableView=!tableView;
  pageNo=Math.floor(offset/pageSize())+1;
  storage.set('table',tableView);
  $('volumes').scrollTop=scroll=0;updateCollection();remember();
};
$('sortBy').onclick=()=>{newest=!newest;storage.set('newest',newest);updateFilter();};
function updateFilter(){
  query=$('query').value;filter=Number($('category').value);scroll=0;pageNo=1;
  $('volumes').scrollTop=0;updateCollection();remember();
}
$('query').oninput=updateFilter;
$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur();};
$('category').onchange=updateFilter;
$('onlySaved').onclick=()=>{favourites=!favourites;updateFilter();};
$('catClose').onclick=()=>back();
$('volumes').onclick=e=>{
  const a=e.target.closest('[data-pin]'),b=e.target.closest('[data-open]');
  if(a)toggle(Number(a.dataset.pin));else if(b)openBook(Number(b.dataset.open));
};

$('export').onclick=()=>{
  if(!saved.size)return;
  const records=[...saved].map(id=>number(id)+' · ['+entries[id].zh+' / '+entries[id].en+']('+entries[id].url+')'+((entries[id].x||entries[id].video||entries[id].source)?' · ['+referenceLabel(entries[id])+']('+(entries[id].x||entries[id].video||entries[id].source)+')':''));
  const text='# LinkOurWorlds · '+tr('我的收藏','Bookmarks')+'\n\n'+tr('外部站点由各自作者维护。打开前请核对域名。','External sites are independent. Check each domain before visiting.')+'\n\n'+records.join('\n\n')+'\n';
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));
  link.download='LinkOurWorlds-'+saved.size+'.md';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
};

function keepFocus(){
  const about=!$('about').hidden;
  $('app').inert=about||catalog||book!==null;
  $('catalog').inert=about||book!==null;
  $('reader').inert=about;
  A.set(scene,about||catalog||book!==null);
}
function openBook(id){
  if(!entries[id]&&!directory.ready()){
    const before=location.href;
    loadDirectory().then(ok=>{if(ok&&location.href===before&&entries[id])openBook(id);});
    return;
  }
  if(!entries[id])return;
  hideTip();
  if(catalog)scroll=$('volumes').scrollTop;
  remember();
  dialogFocus=document.activeElement;
  readingList=(catalog?results():entries[id].featured?featured:directory.all).map(b=>b.id);
  book=id;showPages(true);remember('push');
}
function pageContent(book){
  const v=entries[book];
  const effect=({2:'orbit',3:'frost',5:'frost',7:'orbit',9:'orbit'})[v.gi]||'lantern';
  const url=v.url;
  const ref=v.x||v.video||v.source;
  const caption=v.x?'X · '+postName(book):v.video?tr('演示','Video')+' · '+referenceLabel(v):tr('出处','Source');
  const source=ref?'<i class="divider"></i><a class="src" rel="noopener noreferrer" target="_blank" referrerpolicy="no-referrer" href="'+safe(ref)+'">'+safe(caption)+icon('out')+'</a>':'';
  const tag=advisory(v)?'<p class="warning">'+advisory(v)+'</p>':'';
  return '<div class="leftPage">'+covers(book)+'<p>'+(book<100?tr('情境插画 · 非实景截图','Original illustration'):tr('星夜图书馆 · 馆藏编号','Star Library · Catalog number'))+'</p></div>'+
   '<div class="rightPage"><span class="folioNo">'+safe(themes[v.gi][lang])+'　·　'+number(book)+'</span>'+
   '<h2 id="bookTitle">'+safe(v[lang])+'</h2><div class="ornament">'+icon('hints')+'</div>'+
   '<p class="quote">'+safe(v.guide[lang==='en'?1:0]||v.tags)+'</p>'+tag+
   '<div class="entryLinks"><a class="go" id="destination" href="'+safe(url)+'" rel="noreferrer noopener" referrerpolicy="no-referrer" data-crossing="'+effect+'">'+
   tr('进入世界','Enter world')+icon('next')+'</a>'+
   '<a id="newTab" class="separate" href="'+safe(url)+'" rel="noopener noreferrer" referrerpolicy="no-referrer" target="_blank" title="'+
   tr('保留这本书，在新标签页打开作品','Keep this book open and visit in a new tab')+'">'+tr('新标签页','New tab')+icon('out')+'</a></div>'+
   '<span class="domain">'+tr('外站','External')+' · '+safe(host(book))+'</span>'+
   '<div class="bookActions">'+pin(book,true)+source+'</div></div>';
}
function showPages(fresh=false){
  $('reader').hidden=false;
  keepFocus();
  $('pages').innerHTML=pageContent(book);
  visited.delete(book);visited.add(book);
  storage.set('opened',[...visited]);
  $('before').hidden=$('after').hidden=readingList.length<2;
  if(fresh){
    $('reader').scrollTop=0;
    $('readClose').focus({preventScroll:true});
    A.cue('paper');
    animate($('atlas'),[{opacity:.2,transform:'translateY(13px)'},{opacity:1,transform:'translateY(0)'}]);
  }
  const idx=readingList.indexOf(book);
  const next=readingList[mod(idx+1,readingList.length)];
  if(idx>=0&&readingList.length>1&&next<100)preload('strip-'+(Math.floor(next/10)+1));
}
function flip(dir){
  if(animating||book===null||readingList.length<2||document.querySelector('[data-world-fx]'))return;
  const id=readingList[mod(readingList.indexOf(book)+dir,readingList.length)];
  const sheet=$('turning');
  const switchBook=()=>{book=id;showPages();remember();};
  A.cue('paper');
  if(A.motion.matches||!sheet.animate||mobile()){
    switchBook();
    animate($('pages'),[{opacity:.25},{opacity:1}],{duration:250});
    return;
  }
  animating=true;
  // Print both faces of the turning sheet. The newly exposed half stays
  // on the desk. Only the settled spread contains interactive links.
  const spread=$('pages'), next=document.createElement('template');
  next.innerHTML=pageContent(id);
  function copy(root,side){
    const part=root.querySelector(side).cloneNode(true);
    part.inert=true;
    part.querySelectorAll('[id],[href]:not(use)').forEach(el=>{
      el.removeAttribute('id');el.removeAttribute('href');
    });
    return part;
  }
  const right=dir>0?spread:next.content,left=dir>0?next.content:spread;
  const front=plain('div','paperFace'),rear=plain('div','paperFace backFace');
  front.append(copy(right,'.rightPage'));rear.append(copy(left,'.leftPage'));
  sheet.replaceChildren(front,rear);
  const moving=dir>0?'.rightPage':'.leftPage';
  const old=spread.querySelector(moving),waiting=copy(next.content,moving);
  old.style.visibility='hidden';
  spread.append(waiting);spread.inert=true;
  sheet.style.visibility='visible';
  const page=sheet.animate([
    {transform:'rotateY(0deg)'},
    {transform:'rotateY(-86deg)',offset:.48},
    {transform:'rotateY(-180deg)'}
  ],{duration:590,easing:'cubic-bezier(.37,.15,.28,1)',direction:dir>0?'normal':'reverse',fill:'both'});
  const start=book;
  const end=e=>{
    const done=e.type==='finish'&&book===start&&old.isConnected;
    page.onfinish=page.oncancel=null;
    waiting.remove();old.style.visibility='';spread.inert=false;
    sheet.style.visibility='';sheet.replaceChildren();page.cancel();
    animating=false;
    if(done)switchBook();
  };
  page.onfinish=end;page.oncancel=end;
}
$('pages').onclick=e=>{if(e.target.closest('.pin'))toggle(book);};
$('readClose').onclick=()=>back();
$('before').onclick=()=>flip(-1);$('after').onclick=()=>flip(1);
for(const id of ['catalog','reader','about']){
  $(id).addEventListener('click',e=>{if(e.target===$(id))back();});
}
let finger;
$('pages').addEventListener('touchstart',e=>{finger=e.touches.length===1?e.touches[0]:null;},{passive:true});
$('pages').addEventListener('touchend',e=>{
  const end=e.changedTouches[0];
  if(!finger||!end||e.target.closest('a,button'))return;
  const dx=finger.clientX-end.clientX,dy=finger.clientY-end.clientY;
  if(Math.abs(dx)>Math.max(60,Math.abs(dy)*1.65))flip(Math.sign(dx));
  finger=null;
},{passive:true});
function returnLink(){
  const title=tr('回到星夜图书馆','Return to Star Library');
  const home=libraryHome+'#'+lang+'/hall';
  const snippet='<a href="'+home+'" referrerpolicy="no-referrer">\n'+
    '  <img src="'+libraryHome+'worlds/insignia.svg" width="48" height="48"\n'+
    '       alt="'+title+'" referrerpolicy="no-referrer">\n</a>';
  const local=!location.href.startsWith(libraryHome);
  const panel=document.createElement('details');
  panel.className='bringHome';
  panel.innerHTML='<summary><img width="40" height="40" alt="">'+tr('把回馆图标放进你的世界','Add the library icon to your world')+icon('next')+'</summary>'+
    '<p>'+tr('在你的世界里，挑一扇门，连到你喜欢的作品。也欢迎你在菜单或场景里放上这枚图标，让访客随时回到主厅。','Give a door in your world a link to a world you love. You can also put this icon in your scene or menu so visitors can always reach the hall.')+'</p>'+
    '<p>'+tr('把这段 HTML 放在你想显示图标的地方。也可以下载图标，给它加上代码里的链接。','Paste this HTML where you want the icon. Or download the icon and link it to the same address.')+'</p>'+
    (local?'<p class="draftNote">'+tr('本机预览。图标链接到 thestarlibrary.com，分享前请先确认网站可以访问。','Local preview. The icon links to thestarlibrary.com. Check that the site is live before sharing.')+'</p>':
      '<p><a href="'+project+tr('/blob/main/docs/README.zh-CN.md#prompt-zh','#prompt-en')+'" target="_blank" rel="noopener noreferrer">'+tr('在 GitHub 复制开门提示词','Get the prompt on GitHub')+'</a> · '+
      '<a href="'+project+'/issues/new?template=suggest-world'+tr('.zh-CN','')+'.md" target="_blank" rel="noopener noreferrer">'+tr('推荐一个世界','Suggest a world')+'</a></p>')+
    '<textarea id="badgeCode" readonly spellcheck="false" aria-label="'+title+' · HTML"></textarea>'+
    '<div class="line"><button id="copyHome">'+tr('复制 HTML','Copy HTML')+'</button>'+
    '<a id="getIcon" download="insignia.svg">'+tr('下载图标','Download icon')+'</a></div><div role="status"></div>';
  const code=panel.querySelector('textarea');
  code.value=snippet;
  code.onfocus=()=>code.select();
  const src=$('logo').querySelector('img').src;
  panel.querySelector('img').src=src;
  panel.querySelector('#getIcon').href=src;
  panel.querySelector('button').onclick=async()=>{
    const status=panel.querySelector('[role=status]');
    try {
      await navigator.clipboard.writeText(snippet);
      status.textContent=tr('已复制 HTML。','HTML copied.');
    } catch {
      code.focus();code.select();
      status.textContent=tr('已选中代码。请用设备的复制命令。','The code is selected. Use Copy on your device.');
    }
  };
  return panel;
}
function about(){
  closeFocus=document.activeElement;
  $('infoTitle').textContent=tr('参观指南','Visitor guide');
  const report=project+'/issues/new?template=broken-link'+tr('.zh-CN.md','.md');
  const issueLink='<a href="'+report+'" target="_blank" rel="noopener noreferrer">GitHub Issues</a>';
  $('guide').innerHTML=tr(
   '<p><b>试走一趟</b>　点主厅桌上的雪山书，走进极光小屋。点左上角的图标，或推开灯笼旁的木门，就能回到主厅。</p>'+
   '<p><b>去别人的世界</b>　点窗户或书脊翻书。点「进入世界」后，可用浏览器后退。想把原书留在这里，选「新标签页」，逛完关掉新标签页。如果作者放了回馆图标，点它就能直接回到主厅。</p>'+
   '<p><b>主厅</b>　星象仪会随机挑一本，羽毛笔旁可以看收藏。点右上角的星光可以开关标记。</p>'+
   '<p><b>上楼</b>　点楼梯，再点拱门。也可以滚动滚轮，或按上下键。书廊有十架书。点铜牌走近，点书脊翻开。左右键换架、翻页。窄屏可左右滑动。</p>'+
   '<p><b>观星</b>　点书廊尽头的行星或主厅里的望远镜。每张星图有十本书。点一颗星翻书，点右下方的调焦轮换一颗星。书架和望远镜之间可以切换，主题会保留。</p>'+
   '<p><b>手边的工具</b>　按 / 搜索，Esc 返回。声音默认关闭。收藏和翻阅记录保存在本浏览器，在「收藏」中可以导出书签。</p>'+
   '<p><b>外部作品</b>　图为本站原创情境插画。各站独立运营，作品权利归各自权利人，收录不代表合作或安全担保。公开链接的内容、隐私规则和可用性可能变化。X 帖子可能来自分享者。请先核对域名。可疑时退出，不要安装软件或输入敏感信息。第 08 架含战争和恐怖场景。</p>'+
   '<p>部分作品需要电脑或 WebGPU，可能自带声音。</p>'+
   '<p>发现可疑或失效的链接，请在 '+issueLink+' 公开报告，提醒其他访客。写明世界编号和现象即可，请勿贴出网址或个人信息。我们可以暂停、修正或移除链接。</p>',
   '<p><b>Try a round trip</b>　Select the snowy book on the desk to visit Aurora Cabin. Select the star and book at the top left, or open the door by the lantern to return to the hall.</p>'+
   '<p><b>Visit another world</b>　Select a window or a book. Choose Enter world, then use Back in your browser. To keep your book open, choose New tab and close that tab when you finish. The library icon appears only where the creator adds it.</p>'+
   '<p><b>Hall</b>　The brass sphere picks a book. The quill opens your bookmarks. Toggle hints with the star in the top bar.</p>'+
   '<p><b>Upstairs</b>　Select the stairs, then the arch. Or use the mouse wheel or the up and down keys. Select a brass plate to see a shelf. Select a spine to open a book. Use the left and right keys to change shelves or turn pages. Swipe on narrow screens.</p>'+
   '<p><b>Telescope</b>　Select the planet at the end of the gallery or the telescope in the hall. Each sky has ten stars. Select a star to open its book. The brass dial selects the next star. Switch between a shelf and its sky to explore the same group.</p>'+
   '<p><b>Controls</b>　Press / to search and Esc to return. Sound starts off. History and bookmarks stay in this browser. Open Bookmarks to export your saved worlds.</p>'+
   '<p><b>External works</b>　We made the illustrations. Independent sites and creators retain their rights. A link does not imply a partnership or safety guarantee. Content, privacy terms and availability can change. X posts can come from other people. Check the domain. Leave suspicious sites without installing software or sharing sensitive information. Shelf 08 includes war and horror.</p>'+
   '<p>Some sites require a computer or WebGPU. They may play audio.</p>'+
   '<p>Report unsafe or broken links in '+issueLink+' to warn other visitors. Share the world ID and a brief description. Omit URLs and personal details. We can disable, fix or remove the link.</p>');
  const codeLink=document.createElement('a');
  codeLink.href=project+tr('/blob/main/docs/README.zh-CN.md','');
  codeLink.target='_blank';
  codeLink.rel='noopener noreferrer';
  codeLink.textContent=tr('在 GitHub 查看源码','View source on GitHub');
  const credit=document.createElement('p');
  credit.append(codeLink);
  // A standalone copy has no sibling community directory.
  const base=location.protocol!=='file:' && /\/worlds\/(?:index\.html)?$/.test(location.pathname)
    ? '../community/' : libraryHome+'community/';
  for (const [path,label] of [['discord','Discord'],['wechat',tr('微信交流群','WeChat group')]]) {
    const link=codeLink.cloneNode(false);
    link.href=base+path+'/'+tr('#zh','');
    link.textContent=label;
    credit.append(' · ',link);
  }
  $('guide').append(credit);
  $('guide').firstElementChild.after(returnLink());
  $('about').hidden=false;keepFocus();
  $('guide').parentElement.scrollTop=0;
  $('infoClose').focus({preventScroll:true});
}
$('infoClose').onclick=()=>back();
$('infoBtn').onclick=about;
$('logo').onclick=()=>visit('hall');
$('dock').onclick=e=>{
  const b=e.target.closest('[data-go]');if(b)visit(b.dataset.go);
};
$('hintsBtn').onclick=()=>{
  hints=!hints;storage.set('hints',hints);labels();
  toast(hints?tr('已显示入口标记','Hints on'):tr('标记已隐藏，仍可点选物件','Hints off. Objects still work.'));
};
$('fullBtn').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
  }catch{toast(tr('此浏览器无法进入全屏','Full screen is unavailable here.'));}
};
document.addEventListener('fullscreenchange',labels);
$('audioBtn').onclick=async()=>{
  try{await A.audio();labels();}
  catch{toast(tr('当前浏览器无法播放环境声','Audio is unavailable here.'));}
};
function setLang(v){
  if(v===lang)return;
  const center=(viewport.scrollLeft+innerWidth/2)*aw/(place.clientWidth||innerWidth);
  lang=v;
  labels();jumpToRoom(scene,center);
  remember();
}
$('zh').onclick=()=>setLang('zh');$('en').onclick=()=>setLang('en');

// History is local to the room. Never put destination URLs in the hash.
let depth=0;
function remember(mode='replace'){
  const state={library:1,lang,scene,shelf,sky,star,book,catalog,favourites,query,filter,pageNo,tableView,newest,
    scroll:$('volumes').scrollTop,x:(viewport.scrollLeft+innerWidth/2)*aw/(place.clientWidth||innerWidth)};
  const hash='#'+lang+'/'+scene+((scene==='shelf'||scene==='lens')?'/'+(scene==='lens'?sky+1:shelf+1):'')+
    (catalog?'/'+(favourites?'saved':'index')+(tableView?'/table':'')+(filter===-3?'/game':''):'')+(book!==null?'/book/'+number(book):'');
  if(mode==='push'&&location.hash!==hash)depth++;
  else mode='replace';
  state.depth=depth;
  try{history[mode+'State'](state,'',hash);}catch{depth=0;}
}
function restore(state){
  const from=location.hash.slice(1).split('/');
  const s=state?.library===1?state:{};
  const bounded=(v,lim)=>Number.isInteger(v)&&v>=0&&v<lim;
  const previousBook=book, previousIndex=catalog, previousRoom=scene;
  depth=s.depth||0;
  lang=s.lang||routeLanguage(from[0]);
  const token=s.scene||from[1];
  const target=rooms.includes(token)?token:'hall';
  const section=Number(from[2])-1;
  shelf=s.shelf??(target==='shelf'&&bounded(section,10)?section:0);
  sky=s.sky??(target==='lens'&&bounded(section,10)?section:2);
  star=s.star??0;
  catalog=s.catalog??(from.includes('index')||from.includes('saved'));
  favourites=s.favourites??from.includes('saved');query=s.query||'';filter=s.filter??(from.includes('game')?-3:-1);scroll=s.scroll||0;
  tableView=s.tableView??from.includes('table');pageNo=s.pageNo||1;newest=s.newest??false;
  const pos=from.indexOf('book'),ix=pos===-1?-1:Number(from[pos+1])-1;
  book=Number.isInteger(s.book)&&entries[s.book]?s.book:Number.isInteger(ix)&&entries[ix]?ix:null;
  $('about').hidden=true;$('catalog').hidden=!catalog;$('reader').hidden=book===null;
  $('turning').getAnimations?.().forEach(a=>a.cancel());
  keepFocus();labels();jumpToRoom(target,s.x);
  if(catalog)renderIndex();
  if(book!==null){
    readingList=(catalog?results():entries[book].featured?featured:directory.all).map(v=>v.id);
    if(!readingList.includes(book))readingList=directory.all.map(v=>v.id);
    showPages(true);
  }else if(previousBook!==null){
    const selector=catalog?'[data-open="'+previousBook+'"]':'[data-id="'+previousBook+'"],[data-window="'+previousBook+'"]';
    const focus=catalog?document.querySelector(selector)||$('query'):
      dialogFocus?.isConnected&&dialogFocus!==document.body?dialogFocus:document.querySelector(selector);
    if(focus)focus.focus({preventScroll:true});
  }else if(previousIndex){
    const focus=lastFocus?.isConnected?lastFocus:lastFocus?.id?$(lastFocus.id):
      $('dock').querySelector('[data-go="'+(lastFocus?.dataset?.go||'all')+'"]');
    focus?.focus({preventScroll:true});
  }
  else if(previousRoom!==scene)$('sceneName').focus({preventScroll:true});
  keepFocus();
}
function back(){
  if(!$('about').hidden){
    $('about').hidden=true;keepFocus();closeFocus?.focus({preventScroll:true});return;
  }
  if(depth>0){history.back();return;}
  // Also support opening a deep link directly or on file systems with no history API.
  if(book!==null){book=null;$('reader').hidden=true;dialogFocus?.focus({preventScroll:true});}
  else if(catalog){catalog=false;$('catalog').hidden=true;}
  else jumpToRoom(({shelf:'gallery',gallery:'stair'})[scene]||'hall');
  keepFocus();remember();
}
function restoreLink(state,initial=false){
  const link=location.href;
  const id=Number(location.hash.match(/\/book\/(\d+)/)?.[1])-1;
  const finish=()=>{if(link===location.href){restore(state);if(initial)remember();}};
  if(!directory.ready()&&Number.isInteger(id)&&!entries[id])loadDirectory().then(finish);
  else finish();
}
window.addEventListener('popstate',e=>restoreLink(e.state));
window.addEventListener('pagehide',()=>{remember();A.set(scene,true);});
window.addEventListener('pageshow',()=>{keepFocus();hideTip();});
function walk(dir){
  if(catalog||book!==null||!$('about').hidden||performance.now()<walkLock)return;
  const move=()=>{walkLock=performance.now()+740;};
  if(scene==='hall'&&dir>0){move();visit('stair');}
  else if(scene==='stair'){move();visit(dir>0?'gallery':'hall');}
  else if(scene==='gallery'){move();visit(dir>0?'shelf':'stair');}
  else if(scene==='shelf'&&dir<0){move();visit('gallery');}
  else if(scene==='lens'){move();changeGroup(dir);}
}
let wheel=0,wheelAt=0;
viewport.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  if(performance.now()-wheelAt>270)wheel=0;
  wheel+=e.deltaY*(e.deltaMode===1?16:1);wheelAt=performance.now();
  if(Math.abs(wheel)>=64){walk(Math.sign(wheel));wheel=0;}
},{passive:true});
document.addEventListener('keydown',e=>{
  const modal=[ $('about'),$('reader'),$('catalog') ].find(el=>!el.hidden);
  if(e.key==='Tab'&&modal){
    const focusables=[...modal.querySelectorAll('button:enabled,a[href],input,select,textarea,summary')].filter(el=>el.getClientRects().length);
    const i=focusables.indexOf(document.activeElement);
    if(i===-1||i===0&&e.shiftKey||i===focusables.length-1&&!e.shiftKey){
      e.preventDefault();focusables[e.shiftKey?focusables.length-1:0]?.focus();return;
    }
  }
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    if(document.querySelector('[data-world-fx]'))return;
    if(modal||scene!=='hall'){e.preventDefault();back();}
    return;
  }
  if(!e.target.matches?.('input,select,textarea')){
    if(e.key==='/'&&(!modal||modal===$('catalog'))){e.preventDefault();if(!catalog)showIndex();$('query').focus();return;}
    if(modal&&modal!==$('reader'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      const dir=e.key==='ArrowLeft'?-1:1;
      if(book!==null)flip(dir);
      else if(scene==='lens'||scene==='shelf')changeGroup(dir);
      else pan(dir);
    }
    if(!modal&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
      e.preventDefault();walk(e.key==='ArrowUp'?1:-1);
    }
  }
});
restoreLink(history.state,true);
const startLoading=()=>{
  for(const filename of ['stair','gallery','shelf','lens','folio','strip-1','strip-2','strip-4'])preload(filename);
};
if(document.readyState==='complete')startLoading();
else window.addEventListener('load',startLoading,{once:true});
})();
