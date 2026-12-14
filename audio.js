'use strict';
// Sixteenth-note sequencer. Every sound, including road noise, is synthesized locally.
class Radio {
  constructor(options) {
    this.options=options;
    this.tracks=[
      {name:'Midnight Pulse',tempo:111,bass:[38,34,41,36],melody:[12,19,22,24,26,24,22,19]},
      {name:'Chrome Rain',tempo:98,bass:[33,36,29,31],melody:[19,24,27,26,19,15,14,12]},
      {name:'Afterburn',tempo:129,bass:[40,36,38,35],melody:[24,19,15,12,14,17,19,22]}
    ];
    this.index=0;
    this.on=false;
    this.ducked=false;
  }
  unlock() {
    if(!this.ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      const c=this.ctx=new Audio();
      const master=c.createDynamicsCompressor();
      master.connect(c.destination);
      this.music=c.createGain();this.effects=c.createGain();
      this.music.connect(master);this.effects.connect(master);
      const echo=c.createDelay();echo.delayTime.value=.32;
      const wash=c.createGain();wash.gain.value=.24;
      echo.connect(wash);wash.connect(echo);wash.connect(this.music);
      this.echo=echo;
      this.noiseBuf=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const a=this.noiseBuf.getChannelData(0);
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      this.motor=c.createGain();this.motor.gain.value=0;
      const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=330;
      this.rotors=[0,1,2].map((n)=>{
        const o=c.createOscillator();o.type=n===2?'triangle':'sawtooth';
        o.connect(filter);o.start();return o;
      });
      filter.connect(this.motor);this.motor.connect(this.effects);
      this.music.gain.value=this.effects.gain.value=0;
      this.mix();setInterval(()=>this.schedule(),40);
    }
    if(this.ctx.state==='suspended'&&!document.hidden)this.ctx.resume().catch(()=>{});
  }
  mix(){
    const c=this.ctx;if(!c)return;
    const s=this.options;
    this.music.gain.setTargetAtTime(this.on&&!s.muted?s.music*.006*(this.ducked?.45:1):0,c.currentTime,.05);
    this.effects.gain.setTargetAtTime(s.muted?0:s.effects*.006,c.currentTime,.025);
  }
  engine(speed){
    if(!this.ctx)return;
    const t=this.ctx.currentTime;
    this.motor.gain.setTargetAtTime(speed?.059:0,t,.09);
    const rpm=36+speed*.27+(speed%56)*.38;
    this.rotors.forEach((o,i)=>o.frequency.setTargetAtTime(rpm*[1,1.025,2][i],t,.09));
  }
  tone(hz,time,seconds,gain,type='sine',dest=this.effects,slide=0,attack=.006,delay=false) {
    const c=this.ctx;if(!c)return;
    const s=c.createOscillator(),v=c.createGain();
    s.type=type;s.frequency.setValueAtTime(hz,time);
    if(slide)s.frequency.exponentialRampToValueAtTime(slide,time+seconds*.72);
    v.gain.setValueAtTime(.0001,time);v.gain.linearRampToValueAtTime(gain,time+attack);
    v.gain.exponentialRampToValueAtTime(.0001,time+seconds);
    s.connect(v);v.connect(dest);if(delay)v.connect(this.echo);
    s.start(time);s.stop(time+seconds+.01);
  }
  noise(t,len,volume,cutoff,dest){
    const c=this.ctx;if(!c)return;
    const s=c.createBufferSource(),v=c.createGain(),f=c.createBiquadFilter();
    s.buffer=this.noiseBuf;f.type='bandpass';f.frequency.value=cutoff;
    v.gain.setValueAtTime(volume,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);
    s.connect(f);f.connect(v);v.connect(dest);s.start(t);s.stop(t+len);
  }
  play(enabled){
    this.unlock();this.on=enabled;
    if(enabled&&this.ctx){this.step=0;this.next=this.ctx.currentTime+.045}
    this.mix();
  }
  schedule(){
    const c=this.ctx;
    if(!this.on||c.state!=='running')return;
    const track=this.tracks[this.index],beat=15/track.tempo;
    if(this.next<c.currentTime-.1)this.next=c.currentTime;
    const hz=n=>440*2**((n-69)/12);
    while(this.next<c.currentTime+.14){
      const t=this.next,n=this.step%16,bar=Math.floor(this.step/16),root=track.bass[bar%4],bus=this.music;
      const third=(bar%4===0||this.index===2&&bar%4===3)?3:4;
      if(n===0){
        for(const v of [0,7,12+third,19])
          this.tone(hz(root+12+v),t,beat*22,.074,'triangle',bus,0,.22,true);
      }
      if(n%4===0)this.tone(140,t,.36,.67,'sine',bus,40);
      if(n%8===4){this.noise(t,.25,.33,1550,bus);this.tone(175,t,.16,.16,'triangle',bus,90)}
      if(n%2===0||this.index===2)this.noise(t,n%4===2?.14:.052,n%4===2?.105:.055,7800,bus);
      if(n%2===0||(n===11||n===15)){
        const note=hz(root+(n===6||n===11?12:0));
        this.tone(note,t,beat*2,.26,'triangle',bus);
        this.tone(note*2,t,beat*1.45,.048,'sawtooth',bus);
      }
      if(n%2===1){
        const k=(n-1)/2,pitch=hz(root+12+[0,7,12,7,third,12,7,19][(k+this.index)%8]);
        this.tone(pitch,t,beat*2,.078,'triangle',bus,0,.007,true);
      }
      if([2,6,9,14].includes(n)&&(bar%8>=2)){
        const note=track.bass[0]+12+track.melody[((bar%2)*4+[2,6,9,14].indexOf(n))%8];
        this.tone(hz(note),t,beat*4,.086,'sine',bus,0,.03,true);
      }
      this.next+=beat;this.step++;
    }
  }
  fx(type){
    if(!this.ctx||this.options.muted)return;
    const t=this.ctx.currentTime,bus=this.effects;
    if(type==='tick')this.tone(510,t,.125,.17,'triangle',bus,740);
    if(type==='count')this.tone(392,t,.22,.35);
    if(type==='go')this.tone(784,t,.48,.35);
    if(type==='shift')this.noise(t,.26,.19,1350,bus);
    if(type==='charge'||type==='ready'){
      (type==='ready'?[523,659,784,1046]:[659,988]).forEach((f,i)=>this.tone(f,t+i*.072,.33,.24));
    }
    if(type==='hit'||type==='end'){
      this.noise(t,.55,.9,370,bus);this.tone(122,t,.58,.58,'sawtooth',bus,27);
      if(type==='end')[392,330,293,196].forEach((f,i)=>this.tone(f,t+.17+i*.12,.65,.23,'triangle'));
    }
    if(type==='boost'){
      this.noise(t,.96,.58,950,bus);this.tone(65,t,.86,.25,'triangle',bus,440);
      this.tone(130,t,.72,.17,'triangle',bus,880);
    }
  }
}
