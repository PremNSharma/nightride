'use strict';
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const random=(a,b)=>a+(b-a)*Math.random();
const carNames=['taxi','pearl','cargo','rosso'];
class Highway {
  constructor(canvas){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');
    this.scale=1;this.images={};this.lights=new Map();
    for(const key of ['towers','k86',...carNames]){
      const im=this.images[key]=new Image();if(key==='towers')im.onload=()=>this.buildCity();im.src=key+'.webp';
    }
    this.rain=Array.from({length:170},()=>[Math.random(),Math.random(),random(.4,1.5)]);
    this.sparks=[];
    this.surface=Array.from({length:580},()=>[random(-1.5,1.5),Math.random(),random(.002,.03),Math.random()]);
    this.resize();
  }
  resize(){
    const w=this.w=this.canvas.clientWidth,h=this.h=this.canvas.clientHeight;
    const ratio=clamp(Math.sqrt(1900000/(w*h)),.65,Math.min(2,devicePixelRatio||1))*this.scale;
    this.canvas.width=Math.round(w*ratio);this.canvas.height=Math.round(h*ratio);
    this.ctx.setTransform(ratio,0,0,ratio,0,0);
    this.small=w/h<1;
    this.horizon=h*(this.small?.375:.405);
    this.foot=h*(this.small?.79:(h<580?.765:.84));
    this.lane=Math.min(w*.311,h*.5);
    this.depth=this.small?24:17;
    this.center=w*.5;
    this.buildCity();
    this.roadGradient=this.ctx.createLinearGradient(0,this.horizon,0,h);
    for(const [y,col] of [[0,'#834273'],[.045,'#433359'],[.2,'#252647'],[.5,'#181d38'],[1,'#0c1125']])this.roadGradient.addColorStop(y,col);
  }
  // Pre-render the skyline with the near towers continuing below the vanishing point.
  buildCity(){
    const image=this.images.towers;
    if(!image.naturalWidth||!this.w)return;
    const w=this.w,h=this.h,cw=Math.ceil(w*1.14),ch=Math.ceil(h*1.02);
    const scene=this.city=document.createElement('canvas');
    scene.width=cw;scene.height=ch;
    const c=scene.getContext('2d'),iw=image.naturalWidth,ih=image.naturalHeight;
    const sh=this.small?h*.52:clamp(cw/2.5,h*.54,h*.75);
    const sw=Math.max(cw,sh*2.1);
    const x=(cw-sw)/2, y=Math.min(0,this.horizon-sh*.71);
    const split=Math.floor(ih*.69),bottom=Math.floor(y+sh*split/ih);
    c.drawImage(image,0,0,iw,split,x,y,sw,bottom-y);
    // Expand the lower facade gradually, preserving the disk and rooftops.
    for(let j=bottom;j<ch;j+=3){
      const p=(j-bottom)/(ch-bottom),q=(j+3-bottom)/(ch-bottom);
      const src=split+(ih-split)*(1-(1-p)**2.4);
      const next=split+(ih-split)*(1-Math.max(0,1-q)**2.4);
      c.drawImage(image,0,Math.min(src,ih-1),iw,Math.max(.7,next-src),x,j,sw,3.4);
    }
    const shade=c.createLinearGradient(0,h*.27,0,h*.84);
    shade.addColorStop(0,'#080c2100');shade.addColorStop(.48,'#06091d66');shade.addColorStop(1,'#080b1dfd');
    c.fillStyle=shade;c.fillRect(0,0,cw,ch);
  }
  projection(z){
    const p=this.depth/(this.depth+z),k=Math.max(0,1-p);
    return {x:this.center+this.curve*k*k, y:this.horizon+(this.foot-this.horizon)*p,l:this.lane*p,p};
  }
  line(x,y,x2,y2,c,w=1){
    const ctx=this.ctx;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  }
  quad(ax,ay,bx,by,cx,cy,dx,dy,c){
    const ctx=this.ctx;
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineTo(cx,cy);ctx.lineTo(dx,dy);ctx.closePath();
    ctx.fillStyle=c;ctx.fill();
  }
  glow(x,y,rx,ry,rgb,a){
    const c=this.ctx;
    if(rx<1||ry<1||x+rx<0||x-rx>this.w||y+ry<0||y-ry>this.h)return;
    let light=this.lights.get(rgb);
    if(!light){
      light=document.createElement('canvas');light.width=light.height=128;
      const lc=light.getContext('2d'),grad=lc.createRadialGradient(64,64,0,64,64,64);
      grad.addColorStop(0,'rgba('+rgb+',1)');grad.addColorStop(.45,'rgba('+rgb+',.42)');grad.addColorStop(1,'rgba('+rgb+',0)');
      lc.fillStyle=grad;lc.fillRect(0,0,128,128);this.lights.set(rgb,light);
    }
    const old=c.globalAlpha;c.globalAlpha=a*old;c.drawImage(light,x-rx,y-ry,rx*2,ry*2);c.globalAlpha=old;
  }
  // Project paint, guard rails and reflections in lane-width coordinates.
  ribbon(a,b,left,right,paint,height=0,top=height){
    this.quad(a.x+left*a.l,a.y-height*a.l,a.x+right*a.l,a.y-top*a.l,b.x+right*b.l,b.y-top*b.l,b.x+left*b.l,b.y-height*b.l,paint);
  }
  asphalt(d){
    const c=this.ctx,w=this.w,h=this.h,hz=this.horizon;
    this.glow(this.center+this.curve,hz,w*.28,h*.18,'254,30,120',.34);
    const path=[];
    for(let i=0;i<=24;i++){
      const p=1.85*(i/24)**1.45;
      path.push(this.projection(i?this.depth*(1/p-1):100000));
    }
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1],overlap={...b,y:b.y+.7};
      this.ribbon(a,overlap,-1.59,1.59,this.roadGradient);

      for(const s of [-1,1]){
        const x=s*1.59;
        this.ribbon(a,b,s*1.24,x,s<0?'#006cff18':'#ff1f650f');
        this.ribbon(a,b,s*1.47,s*1.49,'#bcc8f5');
        this.ribbon(a,b,s*1.515,s*1.53,'#6576bb');
        this.ribbon(a,b,s*.492,s*.508,'#7b8ed328');
        this.ribbon(a,b,x,x,'#161e39',-.012,.195);
        this.ribbon(a,b,x,x,'#343f60',.135,.2);
        this.ribbon(a,b,x,x,s<0?'#0fb2ff':'#ff225b',.125,.158);
        this.ribbon(a,b,x,x,'#777c95',.19,.197);
        this.ribbon(a,b,x,x,s<0?'#114ba9':'#9f173e',.008,.033);
        this.ribbon(a,b,x,x,'#080f25',.227,.246);
        this.ribbon(a,b,x,x,'#6375b1',.246,.25);
        this.ribbon(a,b,x,x,'#080d21',.285,.299);
        this.ribbon(a,b,x,x,'#7a75a1',.299,.302);
      }
    }
    this.glow(this.center+this.curve*.67,hz+h*.08,w*.125,h*.34,'255,43,105',.19);
    // Moving grit, wet paint and pools of reflected neon on the road.
    for(let i=0;i<this.surface.length;i+=this.scale<1?3:1){
      const [offset,phase,len,shine]=this.surface[i];
      const z=((phase*83-d%83+83)%83)-7,a=this.projection(z),b=this.projection(z+len*34);
      const edge=Math.abs(offset)>1.24;
      this.line(a.x+a.l*offset,a.y,b.x+b.l*offset,b.y,edge?(offset<0?'#2c97ff60':'#fd38774a'):(shine>.73?'#a7baff26':'#01051445'),Math.max(.38,a.l*len*.19));
    }
    for(let z=-(d%11)-11;z<350;z+=11){
      if(z+4.7<-this.depth*.39)continue;
      const a=this.projection(Math.max(z,-this.depth*.39)),b=this.projection(z+4.7);
      for(const s of [-1,1]){
        const x=s*.5;
        this.ribbon(a,b,x-.014,x+.014,'#8e9acc');
        this.ribbon(a,b,x-.009,x+.009,'#d1ddf9');
        const y=s*1.589;
        this.ribbon(a,b,y,y,'#0c1022',.03,.125);
        this.ribbon(a,b,y,y,s<0?'#a6faff':'#ffdbe6',.133,.15);
        this.ribbon(a,b,y,y,'#04091b',.06,.069);
      }
    }
    for(let z=-(d%6);z<148;z+=6){
      const v=this.projection(z);
      for(const side of [-1,1]){
        const x=v.x+side*1.594*v.l;
        this.line(x,v.y-v.l*.19,x,v.y-v.l*.303,'#0a0d1b',v.l*.015);
        this.line(x,v.y-v.l*.195,x,v.y-v.l*.206,side<0?'#73e7ff':'#ff6682',v.l*.041);
      }
    }
    for(let z=230-(d%23);z>-8;z-=23){
      const a=this.projection(z);
      for(const s of [-1,1])this.pole(a,s);
    }
    this.glow(this.center+this.curve,hz,w*.31,h*.135,'255,40,117',.27);
  }
  pole(a,s){
    const x=a.x+s*a.l*1.62,y=a.y-.18*a.l,l=a.l;
    if(x<-.6*l||x>this.w+.6*l)return;
    const rgb=s<0?'21,150,255':'255,32,101',neon=s<0?'#67dfff':'#ff437a';
    const xx=x-s*l*.24,yy=y-1.15*l;
    this.line(x,y,x,y-.99*l,'#070a19',.036*l);
    this.line(x-s*.015*l,y,x-s*.015*l,y-.99*l,'#4d5271',.007*l);
    this.line(x,y-.98*l,xx,yy,'#111429',.033*l);
    this.line(xx,yy,xx-s*.26*l,yy,'#090e23',.04*l);
    this.line(xx,yy+.01*l,xx-s*.25*l,yy+.01*l,neon,.023*l);
    this.line(xx,yy+.014*l,xx-s*.245*l,yy+.014*l,'#fff4f9',.009*l);
    this.line(x,y,x,y-.23*l,neon,.021*l);
    this.glow(xx-s*.12*l,yy,.43*l,.17*l,rgb,.55);
    this.glow(x,y,.21*l,.23*l,rgb,.5);
    this.glow(x-s*l*.27,a.y+l*.16,.25*l,.56*l,rgb,.24);
  }
  charge(a,lane,t){
    const c=this.ctx,x=a.x+lane*a.l,unit=clamp(a.l*.118,4,65),y=a.y-a.l*.18+Math.sin(t*4)*unit*.11;
    this.glow(x,a.y,unit*1.9,unit*.42,'32,235,255',.61);
    this.glow(x,y,unit*2.5,unit*2.5,'0,239,255',.53);
    c.save();c.translate(x,y);c.scale(unit,unit);
    c.beginPath();
    for(let i=0;i<6;i++)c.lineTo(Math.sin(i*Math.PI/3),Math.cos(i*Math.PI/3));
    c.closePath();c.fillStyle='#073254ee';c.fill();c.lineWidth=.095;c.strokeStyle='#51f7ff';c.stroke();
    c.beginPath();c.moveTo(.17,-.72);c.lineTo(-.47,.1);c.lineTo(-.09,.1);c.lineTo(-.19,.72);c.lineTo(.49,-.16);c.lineTo(.11,-.16);c.closePath();
    c.fillStyle='#ccffff';c.fill();c.restore();
  }
  vehicle(asset,x,y,width,aspect,lean=0,boost=0,immune=false){
    const c=this.ctx,im=this.images[asset],player=asset==='k86',height=width*aspect;
    const rgb=boost?'52,239,255':'255,10,49';
    c.save();
    if(immune)c.globalAlpha=.68;
    this.glow(x,y,width*.84,width*.18,'0,0,9',.97);
    this.glow(x,y,width*.58,width*.09,rgb,player?.55:.32);
    for(const sign of [-1,1]){
      this.glow(x+width*.32*sign,y+.08*width,width*.19,width*.26,rgb,.36);
    }
    if(boost){
      for(const s of [-1,1]){
        const tx=x+s*.25*width,ty=y-.065*width,tail=width*random(.22,.38);
        this.quad(tx-width*.043,ty,tx+width*.043,ty,tx+width*.087,ty+tail,tx-width*.087,ty+tail,'#09c6ff66');
        this.glow(tx,ty+tail*.6,width*.095,tail,'25,217,255',.96);
      }
    }
    c.translate(x,y);c.rotate(lean*.034);c.transform(1,0,-lean*.13,1,0,0);
    if(im.naturalWidth)c.drawImage(im,-width*.5,-height,width,height);
    else {c.fillStyle='#2c3572';c.fillRect(-width*.5,-height,width,height)}
    for(const sign of [-1,1]){
      const ly=-height*(player?.465:asset==='cargo'?.5:.43);
      this.glow(sign*width*(asset==='cargo'?.38:.24),ly,width*.22,height*.115,'255,9,36',.39);
      if(player){
        this.glow(sign*width*.25,ly,width*.34,height*.017,'255,35,40',.54);
        if(boost)this.glow(sign*width*.247,-height*.104,width*.078,width*.094,'167,255,255',1);
      }
    }
    c.restore();
  }
  burst(lane,kind,reduced){
    if(reduced)return;
    for(let i=0;i<27;i++){
      this.sparks.push({x:this.center+lane*this.lane,y:this.foot-.15*this.lane,dx:random(-1,1)*this.lane*1.35,dy:random(-1,.6)*this.lane,life:random(.25,.65),color:kind==='car'?(i%2?'#ff2659':'#ffc55e'):'#62fafa'});
    }
  }
  particles(dt){
    for(const p of this.sparks){
      p.life-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*this.lane*1.4;
      this.line(p.x,p.y,p.x-p.dx*.035,p.y-p.dy*.035,p.color,clamp(p.life*6,.25,2.5));
    }
    this.sparks=this.sparks.filter(p=>p.life>0);
  }
  menu(t,reduce){
    const c=this.ctx,w=this.w,h=this.h;c.clearRect(0,0,w,h);
    if(reduce)return;
    for(const [x,y,k] of this.rain){
      const xx=((x+1-(t*k*.043)%1)%1)*w,yy=(y+t*k*.4)%1*h;
      this.line(xx,yy,xx-2.3*k,yy+10*k,x<.4?'#a2bcff12':'#c6dfff28',.82);
    }
    if(w/h>1.4&&w/h<=2){
      this.glow(w*.858,h*.667,w*.153,h*.046,'255,0,39',.19+Math.sin(t*2)*.045);
      this.glow(w*.871,h*.92,w*.146,h*.08,'255,8,43',.13+Math.sin(t*3)*.06);
    }
  }
  draw(g,dt,reduce){
    const c=this.ctx,w=this.w,h=this.h,d=g.d;
    c.save();
    const curve=reduce?0:Math.sin(d/156)*.083+Math.sin(d/77)*.027;
    this.curve=curve*w;
    if(g.hit>1.25&&!reduce)c.translate(random(-3,3),random(-3,3));
    c.fillStyle='#101635';c.fillRect(-4,-4,w+8,h+8);
    if(this.city)c.drawImage(this.city,Math.round((w-this.city.width)/2+this.curve*.55),-3);
    this.asphalt(d);
    for(const obj of g.objects){
      const a=this.projection(obj.z);
      if(obj.used)continue;
      if(obj.kind==='bolt'){
        this.charge(a,obj.lane,g.time);
      } else {
        const x=a.x+obj.lane*a.l;
        this.vehicle(carNames[obj.model],x,a.y,a.l*[.54,.54,.59,.57][obj.model],[.67,.61,.88,.51][obj.model]);
        c.globalAlpha=1;
      }
    }
    if(g.boost&&!reduce){
      const cy=this.horizon;
      for(const [rx,ry,k] of this.rain.slice(0,66)){
        const a=(ry+g.time*2.5*k)%1;
        const xx=(rx-.5)*w*2.8,yy=(k-.78)*h*1.8,r=.36+a*.74;
        this.line(this.center+xx*r,cy+yy*r,this.center+xx*(r+.12),cy+yy*(r+.12),'#6ef7ff55',1.8);
      }
    }
    const x=this.center+g.x*this.lane;
    const wobble=reduce||!g.speed?0:Math.sin(g.d*.57)*.69;
    this.vehicle('k86',x,this.foot+wobble,this.lane*(this.small?.71:.615),.536,reduce?0:g.lean,g.boost,g.hit>0);
    if(g.boost>0)this.glow(x,this.foot,this.lane*.48,this.lane*.19,'0,240,255',.39);
    this.particles(dt);
    c.restore();
  }
}
