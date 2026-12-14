'use strict';
// Official channel and distributor releases. The game never requests media bytes itself.
const lineup=[
  ['Sidhu Moose Wala',[
    ['So High','GgmFC8y8q3k'],['295','C9OmyNRyz4E'],['The Last Ride','6xoB4ZiKKn0']
  ]],
  ['Karan Aujla',[
    ['Winning Speech','vsWxs1tuwDk'],['Softly','U4qD41gPQMU'],['52 Bars','4DfVxVeqk2o']
  ]],
  ['Imran Khan',[
    ['Amplifier','uuCFRaFWjwY'],['Satisfya','pfVODjDBFxU'],['Bewafa','JYodEWUdIso']
  ]],
  ['Amrinder Gill',[
    ['Dildarian','fZJAXopLX2o'],['Mera Deewanapan','O2WsSIk3ORQ'],['Yaarian','Mp95smyVY68']
  ]],
  ['Dhanda Nyoliwala',[
    ['Up To U','T0H_LWLiOGk'],['Russian Bandana','1OAjeECW90E'],['Dil De Baithi','ZPa9YPL60Tw']
  ]]
];
const releases=lineup.flatMap(([artist,tracks])=>tracks.map(([name,id])=>({artist,name,id})));
let youtubeReady;
function loadYouTube(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(youtubeReady)return youtubeReady;
  youtubeReady=new Promise((resolve,reject)=>{
    window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
    const script=document.createElement('script');
    script.src='https://www.youtube.com/iframe_api';
    script.onerror=()=>{youtubeReady=null;script.remove();reject(new Error('Player API unavailable'))};
    document.head.appendChild(script);
  });
  return youtubeReady;
}

class MusicShelf{
  constructor(){
    this.source='originals';
    this.bank='hits';
    this.index=0;
    this.files=[];
    this.queue=releases;
    this.local=new Audio();
    this.generation=0;
    this.deviceHint=$('deviceFiles').querySelector('p');
    this.defaultHint=this.deviceHint.textContent;
    this.local.addEventListener('ended',()=>{if(this.source==='device'&&!document.hidden)this.next(true)});
    for(const e of ['pause','playing'])this.local.addEventListener(e,()=>audioUi());
    for(const [artist] of lineup)$('artist').add(new Option(artist,artist));
    $('artist').onchange=()=>this.render();
    for(const tab of document.querySelectorAll('[data-bank]'))tab.onclick=()=>{this.bank=tab.dataset.bank;this.render()};
    $('chooseFiles').onclick=()=>$('localTracks').click();
    $('localFallback').onclick=()=>$('localTracks').click();
    $('localTracks').onchange=e=>{
      const files=Array.from(e.target.files);e.target.value='';
      if(!files.length)return;
      this.files=files.map(file=>({file,name:file.name.replace(/\.[^.]+$/,'')||file.name,artist:'This device'}));
      this.select('device',0);
    };
    $('deckClose').onclick=()=>this.stop();
    $('deckNext').onclick=()=>this.next();
    $('deckBrowse').onclick=()=>openMusic();
  }
  get active(){return this.source!=='originals'}
  get online(){return this.source==='hits'}
  get current(){return this.online?releases[this.index]:this.source==='device'?this.files[this.index]:radio.tracks[radio.index]}
  get playing(){return this.online?this.streaming:this.source==='device'?!this.local.paused:radio.on}
  row(parent,track,bank,index,withArtist=false){
    const b=document.createElement('button'),title=document.createElement('span');
    b.className='songBtn';title.textContent=track.name;
    if(withArtist){const artist=document.createElement('small');artist.textContent=track.artist;title.append(artist)}
    const current=this.source===bank&&this.current===track;
    b.setAttribute('aria-current',String(current));
    const pause=current&&bank!=='hits'&&this.playing&&!options.muted&&options.music>0;
    b.setAttribute('aria-label',(pause?'Pause ':'Play ')+track.name+(track.artist?' by '+track.artist:''));
    b.append(title);
    b.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#'+(pause?'pause':current&&bank==='hits'?'notes':'play')+'"/></svg>');
    b.onclick=()=>{
      if(bank!=='hits'&&this.source===bank&&this.current===track){
        tune();exitPanel();return;
      }
      if(bank==='hits'&&parent===$('songs')){
        const filter=$('artist').value;
        this.queue=filter?releases.filter(item=>item.artist===filter):releases;
      }
      this.select(bank,index);
    };
    parent.append(b);
  }
  render(){
    const bank=this.bank,list=$('songs');
    for(const btn of document.querySelectorAll('[data-bank]'))btn.setAttribute('aria-pressed',String(btn.dataset.bank===bank));
    $('artistFilter').hidden=bank!=='hits';
    $('deviceFiles').hidden=bank!=='device';
    $('musicHint').hidden=bank!=='hits';
    list.replaceChildren();
    if(bank==='hits'){
      let heading='';
      releases.forEach((song,i)=>{
        if($('artist').value&&song.artist!==$('artist').value)return;
        if(heading!==song.artist){
          heading=song.artist;
          const h=document.createElement('h3');h.textContent=heading;list.append(h);
        }
        this.row(list,song,bank,i);
      });
    }else{
      const tracks=bank==='originals'?radio.tracks:this.files;
      tracks.forEach((song,i)=>this.row(list,song,bank,i));
    }
    list.scrollTop=0;
  }
  renderQueue(){
    const list=$('upcoming');
    list.replaceChildren();
    const start=this.queue.indexOf(this.current);
    for(let i=1;i<this.queue.length;i++){
      const track=this.queue[(start+i)%this.queue.length];
      this.row(list,track,'hits',releases.indexOf(track),true);
    }
    list.scrollTop=0;
  }
  setStatus(text,fallback=false){
    $('streamStatus').textContent=text;
    $('localFallback').hidden=!fallback;
  }
  teardown(){
    this.generation++;this.streaming=false;this.ready=false;this.wantsPlay=false;
    clearTimeout(this.check);
    this.player?.destroy?.();this.player=null;
    $('video').replaceChildren();$('deck').hidden=true;
    if(this.localURL){
      this.local.pause();this.local.removeAttribute('src');this.local.load();
      URL.revokeObjectURL(this.localURL);this.localURL=null;
    }
  }
  stop(){
    this.teardown();this.source='originals';options.autoPlay=false;
    radio.play(false);save();audioUi();
    if(view==='jukebox')this.render();
  }
  select(bank,index,automatic=false){
    if(!automatic&&view==='jukebox')exitPanel();
    this.teardown();radio.unlock();radio.play(false);
    this.source=bank;
    this.index=index;
    if(!automatic){
      this.bank=bank;
      options.muted=false;if(!options.music)options.music=52;
    }
    if(bank==='originals'){
      options.track=index;radio.index=index;options.autoPlay=true;radio.play(true);
    }else if(bank==='device'){
      this.localURL=URL.createObjectURL(this.current.file);
      this.local.src=this.localURL;this.mix();this.playFile();
    }else this.stream();
    save();audioUi();
    if(!automatic&&!panel.open)document.activeElement?.blur();
  }
  playFile(){
    const generation=this.generation;
    this.deviceHint.textContent=this.defaultHint;
    this.local.play().catch(error=>{
      if(this.generation!==generation||error.name==='AbortError')return;
      openMusic();
      this.deviceHint.textContent='This file could not play. Try another audio file.';
      this.render();
    });
  }
  stream(){
    const track=this.current,generation=this.generation;
    $('deck').hidden=false;$('deckTitle').textContent=track.name;$('deckArtist').textContent=track.artist;
    $('watch').href='https://www.youtube.com/watch?v='+track.id;
    this.setStatus('Loading…');this.renderQueue();
    this.wantsPlay=true;
    // Keep a native, visible iframe even when a content blocker prevents API controls.
    const iframe=document.createElement('iframe');
    iframe.id='youtube-player';
    iframe.title=track.name+' by '+track.artist+' on YouTube';
    iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; web-share';
    iframe.allowFullscreen=true;
    iframe.referrerPolicy='strict-origin-when-cross-origin';
    const url=new URL('https://www.youtube.com/embed/'+track.id);
    url.searchParams.set('playsinline','1');url.searchParams.set('enablejsapi','1');
    if(location.protocol.startsWith('http'))url.searchParams.set('origin',location.origin);
    iframe.src=url.href;$('video').append(iframe);
    const valid=()=>generation===this.generation;
    const status=(label,fallback)=>{if(valid()){clearTimeout(this.check);this.setStatus(label,fallback)}};
    this.check=setTimeout(()=>status('Try the link',true),9500);
    loadYouTube().then(api=>{
      if(!valid())return;
      this.player=new api.Player(iframe,{events:{
        onReady:ev=>{
          if(!valid())return;
          this.ready=true;this.mix();status('Tap play to start');
          if(this.wantsPlay&&!document.hidden)ev.target.playVideo();
        },
        onStateChange:ev=>{
          if(!valid())return;
          const state=ev.data;
          this.streaming=state===1;
          if(state===0){if(!document.hidden)this.next(true);else status('Ended');return}
          if(state===1){
            if(document.hidden){ev.target.pauseVideo();return}
            status('Playing');
          }
          if(state===2)status('Paused');
          if(state===3){
            status('Buffering…');
            this.check=setTimeout(()=>status('Still loading',true),12000);
          }
          audioUi();
        },
        onAutoplayBlocked:()=>status('Tap play to start'),
        onError:()=>{
          if(!valid())return;
          this.streaming=false;status('Unavailable',true);audioUi();
        }
      }});
    }).catch(()=>status('Tap player',true));
  }
  mix(){
    if(this.ready){
      this.player.setVolume(options.music);
      if(options.muted)this.player.mute();else this.player.unMute();
    }
    this.local.volume=options.music/100;this.local.muted=options.muted;
  }
  next(automatic=false){
    if(this.online){
      const next=this.queue[(this.queue.indexOf(this.current)+1)%this.queue.length];
      this.select('hits',releases.indexOf(next),automatic);
    }else if(this.source==='device')this.select('device',(this.index+1)%this.files.length,automatic);
  }
  toggle(){
    if(options.muted||!options.music){
      options.muted=false;if(!options.music)options.music=52;
      this.mix();save();audioUi();if(this.playing)return;
    }
    if(this.online){
      if(this.ready){
        if(this.streaming)this.player.pauseVideo();else this.player.playVideo();
      }else this.setStatus('Use the player or link');
    }else if(this.local.paused)this.playFile();
    else this.local.pause();
  }
  background(){
    if(this.online){
      this.wantsPlay=false;
      if(this.ready)this.player.pauseVideo();
    }
    if(this.source==='device')this.local.pause();
  }
}
