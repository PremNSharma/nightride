'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const storeKey='nightshift.v1';
let options={music:52,effects:68,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,muted:false,best:0,track:0,autoPlay:true};
try {Object.assign(options,JSON.parse(localStorage.getItem(storeKey)||'{}'))}catch{}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(options))}catch{}}
const radio=new Radio(options),road=new Highway($('game'));
radio.index=options.track;
const shelf=new MusicShelf();
const panel=$('panel'),shields=Array.from(document.querySelectorAll('.shields i')),cells=Array.from(document.querySelectorAll('.cells i'));
let mode='menu',view='',game,pausedFrom,clock=0,lastTime=0,redraw=true,noticeLife=0;
let touch=null,slowFrames=0;
const digits=$('distance'),speedText=document.querySelector('#speed b'),boostText=$('boost').querySelector('b');
const formatDistance=new Intl.NumberFormat('en-US');
function setLabel(element,value){if(element.textContent!==value)element.textContent=value}

function icon(id,pic,name,title=name){
  const b=$(id);b.querySelector('use').setAttribute('href','#'+pic);b.setAttribute('aria-label',name);b.title=title;
}
function audioUi(){
  const playing=shelf.playing&&!options.muted&&options.music>0;
  icon('audio',options.muted?'muted':'volume',options.muted?'Unmute sound':'Mute sound');
  icon('music',playing?'pause':'play',playing?'Pause music':'Play music');
  $('track').textContent=shelf.current.name;
  $('browse').title='Music • '+shelf.current.name+' (R)';
  $('bars').classList.toggle('live',playing);
  radio.mix();
}
function tune(next=false){
  if(shelf.active){if(next)shelf.next();else shelf.toggle();return}
  radio.unlock();
  if(next){radio.index=(radio.index+1)%radio.tracks.length;options.track=radio.index}
  const play=next||!radio.on||options.muted||!options.music;
  if(play){options.muted=false;if(!options.music)options.music=52}
  options.autoPlay=play;radio.play(play);
  audioUi();save();
}
function mute(){radio.unlock();options.muted=!options.muted;shelf.mix();audioUi();save()}
function selectMode(next){
  mode=next;
  const menu=next==='menu';
  $('app').dataset.screen=next;
  $('menu').hidden=!menu;$('hud').hidden=menu;
  $('raceMusic').hidden=menu;$('settings').hidden=!menu;$('pauseBtn').hidden=menu;
  $('best').textContent=fmt(options.best);
  radio.ducked=next==='paused'||next==='over';
  if(next!=='drive')radio.engine(0);
  radio.mix();redraw=true;
  if(menu){$('flash').style.opacity=0;road.sparks=[]}
}
function openMusic(){
  if(mode==='count'||mode==='drive')pause();
  if(!shelf.active)shelf.bank='hits';
  show('jukebox');
}
function closePanel(){
  $('app').inert=false;$('shade').hidden=true;
  panel.close();view='';
}
function show(page){
  view=page;panel.dataset.view=page;
  if(page==='jukebox')shelf.render();
  for(const id of ['options','instructions','summary','jukebox'])$(id).hidden=id!==page;
  $('panel-title').textContent=page==='jukebox'?'Music':page==='options'?'Settings':page==='instructions'?'How to play':mode==='paused'?'Paused':'Run over';
  if(page==='options'){
    $('musicLevel').value=options.music;$('sfxLevel').value=options.effects;$('reduced').checked=options.reduced;
    $('vol1').value=options.music+'%';$('vol2').value=options.effects+'%';
  }
  if(page==='summary'){
    const live=mode==='paused';
    $('result').textContent=fmt(game.d)+' m';
    $('record').textContent=fmt(options.best)+' m';
    $('newBest').hidden=live||!game.record;
    $('resume').hidden=!live;$('closeBtn').hidden=!live;
    $('restart').className='action '+(live?'secondary':'primary');
    $('restart').querySelector('span').textContent=live?'Restart':'Run again';
  } else $('closeBtn').hidden=false;
  if(!panel.open){$('app').inert=true;$('shade').hidden=false;panel.show()}
  panel.scrollTop=0;
  $(page==='summary'?(mode==='paused'?'resume':'restart'):'closeBtn').focus({preventScroll:true});
}
function exitPanel(){
  if(view!=='summary'&&['paused','over'].includes(mode)){show('summary');return}
  if(mode==='paused'){resume();return}
  if(mode==='over'){home();return}
  closePanel();
}
function home(){
  closePanel();selectMode('menu');touch=null;
  document.activeElement.blur();
}
function pause(){
  if(!['drive','count'].includes(mode))return;
  pausedFrom=mode;selectMode('paused');show('summary');
}
function resume(){
  if(mode!=='paused')return;
  closePanel();selectMode(pausedFrom);
  lastTime=performance.now();touch=null;document.activeElement.blur();
}
function pushRow(g,z,forced){
  const difficulty=clamp((g.d-180)/2200,0,1);
  const lanes=[-1,0,1],pick=()=>lanes.splice(Math.floor(Math.random()*lanes.length),1)[0];
  const car=lane=>g.objects.push({z,kind:'car',lane,model:Math.floor(Math.random()*4)});
  const fuel=lane=>g.objects.push({z,kind:'bolt',lane});
  if(forced){
    if(forced.car!==undefined)car(forced.car);
    if(forced.bolt!==undefined)fuel(forced.bolt);
    return;
  }
  car(pick());
  if(Math.random()<.14+.58*difficulty)car(pick());
  if(g.dry>=2||Math.random()<.53){
    fuel(pick());g.dry=0;
  }else g.dry++;
}
function fillRoad(g){
  // Spawn whole rows with at least one clear lane. The minimum spacing permits two lane changes.
  while(g.next<325){
    pushRow(g,g.next);
    g.next+=random(63,81)-clamp(g.d/160,0,14);
  }
  g.objects.sort((a,b)=>b.z-a.z);
}
function newGame(){
  closePanel();document.activeElement.blur();
  radio.unlock();
  if(!shelf.active&&options.autoPlay&&!radio.on)radio.play(true);
  audioUi();road.sparks=[];noticeLife=0;touch=null;
  game={d:0,x:0,lane:0,lean:0,time:0,speed:0,health:3,hit:0,boost:0,charge:0,
    objects:[],dry:0,next:260,count:1.95,num:0,record:false};
  pushRow(game,43,{bolt:0});
  pushRow(game,109,{car:-1,bolt:1});
  pushRow(game,182,{car:0,bolt:1});
  fillRoad(game);selectMode('count');
  $('notice').textContent='';$('center-text').textContent='3';
  updateHud();lastTime=performance.now();
}
function end(){
  game.record=Math.floor(game.d)>options.best;
  options.best=Math.max(options.best,Math.floor(game.d));save();
  radio.fx('end');selectMode('over');show('summary');
}
function notify(text,ttl=1.2,red=false){
  $('notice').textContent=text;$('notice').style.color=red?'#ff5c73':'var(--cyan)';noticeLife=ttl;
}
function shift(delta){
  if(mode!=='drive'&&mode!=='count')return;
  const nx=clamp(game.lane+delta,-1,1);
  if(nx!==game.lane){game.lane=nx;radio.fx('shift')}
}
function boost(){
  if(mode!=='drive'||game.boost>0)return;
  if(game.charge<3){notify('Collect '+(3-game.charge)+' more '+(game.charge===2?'bolt':'bolts'));return}
  game.charge=0;game.boost=4;radio.fx('boost');notify('Boost active',1.15);
}
function updateHud(){
  const g=game;
  setLabel(digits,formatDistance.format(Math.floor(g.d)));
  setLabel(speedText,String(Math.round(g.speed)));
  if(g.shownHealth!==g.health){
    $('shields').setAttribute('aria-label',g.health+(g.health===1?' shield point':' shield points'));
    g.shownHealth=g.health;
  }
  shields.forEach((e,i)=>e.classList.toggle('lost',i>=g.health));
  cells.forEach((e,i)=>{
    const amount=g.boost?clamp(g.boost/4*3-i,0,1):+(g.charge>i);
    e.classList.toggle('charged',amount>0);
    e.style.transform='skewX(-19deg) scaleX('+(amount||1)+')';e.style.transformOrigin='left';
  });
  $('boost').classList.toggle('ready',g.charge===3);
  if(g.displayCharge!==g.charge){
    $('boost').setAttribute('aria-disabled',String(g.charge!==3));
    g.displayCharge=g.charge;
  }
  setLabel(boostText,g.boost?g.boost.toFixed(1)+' s':g.charge===3?'Ready':'Boost');
  $('flash').style.opacity=clamp((g.hit-1.16)*2,0,1)*(options.reduced?.35:1);
}
function advance(dt){
  const g=game;
  g.time+=dt;
  const dx=clamp(g.lane-g.x,-dt*5.75,dt*5.75);
  g.x+=dx;
  g.lean+=(clamp(dx/Math.max(.001,dt)*.16,-1,1)-g.lean)*(1-Math.exp(-dt*16));
  if(mode==='count'){
    g.count=Math.max(0,g.count-dt);
    const number=Math.ceil(g.count/.65);
    if(g.num!==number){
      g.num=number;$('center-text').textContent=number||'GO';
      radio.fx(number?'count':'go');
    }
    if(!g.count){selectMode('drive');g.time=0}
    return;
  }
  if(g.time>.58&&g.time<.7)setLabel($('center-text'),'');
  if(noticeLife>0){noticeLife-=dt;if(noticeLife<=0)$('notice').textContent=''}
  g.hit=Math.max(0,g.hit-dt);
  g.boost=Math.max(0,g.boost-dt);
  const speedCap=Math.min(274,122+g.d*.068);
  const goal=g.boost>0?Math.min(385,speedCap*1.78):speedCap;
  g.speed+=(goal-g.speed)*(1-Math.exp(-dt*(g.boost?6:3.8)));
  const dist=g.speed*dt/3.6;
  g.d+=dist;g.next-=dist;
  for(const o of g.objects){
    o.z-=dist;
    if(o.used||o.z>4.2||o.z<-.7||Math.abs(g.x-o.lane)>.49)continue;
    if(o.kind==='bolt'&&o.z<3.2){
      o.used=true;road.burst(o.lane,o.kind,options.reduced);
      if(g.boost>0||g.charge===3)continue;
      g.charge++;radio.fx(g.charge===3?'ready':'charge');
      if(g.charge===3)notify('Boost ready',1.7);
      continue;
    }
    if(o.kind!=='car')continue;
    o.used=true;
    if(g.boost>0||g.hit>0){road.burst(o.lane,'bolt',options.reduced);continue}
    g.health--;g.hit=1.65;g.speed*=.54;road.burst(o.lane,o.kind,options.reduced);
    if(!g.health){end();break}
    notify('Shield lost',1,true);radio.fx('hit');
  }
  g.objects=g.objects.filter(o=>o.z>-6.4);
  fillRoad(g);

}
let lastMenuFrame=0;
function render(now){
  const dt=clamp((now-lastTime)/1000,0,.09);
  lastTime=now;clock+=dt;
  if(mode==='menu'){
    if(redraw||(!options.reduced&&!panel.open&&now-lastMenuFrame>33)){
      road.menu(clock,options.reduced);lastMenuFrame=now;
    }
  }else if(mode==='drive'||mode==='count'){
    // Ease the graphics load after sustained slow frames. Keep simulation and controls at full resolution.
    slowFrames=dt>.048?slowFrames+1:Math.max(0,slowFrames-2);
    if(slowFrames>=18&&road.scale>.71){
      road.scale=.7;road.resize();slowFrames=0;
    }
    let left=dt;
    while(left>0&&mode!=='over'){
      const increment=Math.min(left,1/90);advance(increment);left-=increment;
    }
    if(mode==='drive')radio.engine(game.speed);
    updateHud();road.draw(game,dt,options.reduced);
  }else if(redraw)road.draw(game,0,options.reduced);
  redraw=false;requestAnimationFrame(render);
}
function updateFullscreen(){
  const full=!!document.fullscreenElement;
  icon('fullscreen',full?'collapse':'expand',full?'Exit full screen':'Full screen');
}
async function fullscreen(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('fullscreen').hidden=true}
}
if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
document.addEventListener('fullscreenchange',updateFullscreen);
const commands={
  browse:openMusic,raceMusic:openMusic,pausedMusic:openMusic,optionsMusic:openMusic,
  start:newGame,how:()=>show('instructions'),gotIt:exitPanel,
  audio:mute,music:()=>tune(),next:()=>tune(true),settings:()=>show('options'),
  fullscreen,done:exitPanel,closeBtn:exitPanel,pauseBtn:pause,resume,restart:newGame,
  back:home,raceHow:()=>show('instructions'),raceSettings:()=>show('options'),
  left:()=>shift(-1),right:()=>shift(1),boost
};
for(const [id,run] of Object.entries(commands)){
  $(id).addEventListener('click',()=>{
    radio.unlock();
    if(!['left','right','boost','audio','music','next','start','restart'].includes(id))radio.fx('tick');
    run();
  });
}
$('shade').onclick=()=>{if(mode!=='over')exitPanel()};
panel.addEventListener('cancel',e=>{e.preventDefault();exitPanel()});
panel.addEventListener('click',e=>{if(e.target===panel&&mode!=='over')exitPanel()});
for(const [id,key,out] of [['musicLevel','music','vol1'],['sfxLevel','effects','vol2']]){
  $(id).addEventListener('input',e=>{
    options[key]=Number(e.target.value);$(out).value=options[key]+'%';
    if(options[key]>0)options.muted=false;
    if(key==='music'&&!shelf.active&&!radio.on&&options.music>0){radio.play(true);options.autoPlay=true}
    shelf.mix();audioUi();save();
  });
}
$('sfxLevel').addEventListener('change',()=>radio.fx('tick'));
$('reduced').addEventListener('change',e=>{
  options.reduced=e.target.checked;document.body.classList.toggle('reduce',options.reduced);save();redraw=true;
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
  const key=e.key.toLowerCase();
  if(panel.open){
    if(key==='escape'&&e.target.tagName!=='SELECT'){e.preventDefault();exitPanel();return}
    if(key==='p'&&mode==='paused'&&view==='summary'){resume();e.preventDefault()}
    return;
  }
  if(key==='r'){e.preventDefault();openMusic();return}
  if(key==='m'){mute();return}
  if(key==='f'&&!$('fullscreen').hidden){fullscreen();return}
  if(mode==='menu'){
    if((key==='enter'||key===' ')&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();newGame()}
    return;
  }
  if(key==='escape'||key==='p'){e.preventDefault();pause()}
  if(key==='arrowleft'||key==='a'){e.preventDefault();shift(-1)}
  if(key==='arrowright'||key==='d'){e.preventDefault();shift(1)}
  if(key===' '||key==='shift'){e.preventDefault();boost()}
});
$('app').addEventListener('pointerdown',e=>{
  if(!['count','drive'].includes(mode)||e.target.closest('button'))return;
  touch={x:e.clientX,y:e.clientY,id:e.pointerId};
});
$('app').addEventListener('pointermove',e=>{
  if(!touch||e.pointerId!==touch.id)return;
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y;
  if(Math.abs(dx)>26&&Math.abs(dx)>Math.abs(dy)){shift(Math.sign(dx));touch=null}
  else if(dy<-45&&Math.abs(dx)<25){boost();touch=null}
});
for(const evt of ['pointerup','pointercancel'])window.addEventListener(evt,()=>{touch=null});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();shelf.background();if(radio.ctx)radio.ctx.suspend().catch(()=>{})}
  else if(radio.ctx)radio.unlock();
});
new ResizeObserver(()=>{road.resize();redraw=true}).observe($('stage'));
document.body.classList.toggle('reduce',options.reduced);
selectMode('menu');audioUi();requestAnimationFrame(render);
