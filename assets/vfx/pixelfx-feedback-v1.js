/* PixelFX adapter. MIT asset attribution in pixelfx-feedback-data.js.
Damage number ballistic hop, health bar hold/drain, disintegration inspired by original PixelFX.
No gameplay, input or save writes. */
(function(global){
"use strict";
if(!global.VFX32DATA)return;
const {assets:A,spirit:SPIRIT,numbers:NUM,manifest}=global.VFX32DATA;
const cache=new Map(), whiteCache=new WeakMap(), deathCache=new WeakMap(), hpCache=new WeakMap();
const clip=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const hash=(a,b)=>{let n=Math.imul(a+17,374761393)^Math.imul(b+53,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const realmLeaf=[['#48651c','#7caa2d','#bfce36','#fbde65'],['#183b2b','#285c43','#56b77b','#98ce6b'],['#285a28','#4d9a37','#a0da45','#ffe383'],['#843c18','#df7623','#ffb91f','#fff298'],['#544581','#9672e8','#d9a1fa','#ffe9ff']];
const stats={atlases:0,pixels:0,draws:0};
function rgb(css){const v=parseInt(css.slice(1),16);return ((v>>16)|((v>>8&255)<<8)|((v&255)<<16)|0xff000000)>>>0}
function sheet(name,realm=0){
 const key=name==='leaf'?'leaf'+realm:name;if(cache.has(key))return cache.get(key);
 const a=A[name],cols=Math.min(a.n,6),rows=Math.ceil(a.n/cols),c=document.createElement('canvas');c.width=a.w*cols;c.height=a.h*rows;
 const g=c.getContext('2d'),im=g.createImageData(a.w,a.h),data=new Uint32Array(im.data.buffer),pal=a.palette.map(v=>name==='leaf'&&v?rgb((realmLeaf[realm]||realmLeaf[0])[clip(Math.round((v&255)/16)-1,0,3)]):v);
 for(let j=0;j<a.n;j++){const raw=atob(a.frames[j]);let pos=0;for(let k=0;k<raw.length;k+=4){const len=raw.charCodeAt(k)|(raw.charCodeAt(k+1)<<8),id=raw.charCodeAt(k+2)|(raw.charCodeAt(k+3)<<8);data.fill(pal[id],pos,pos+len);pos+=len}if(pos!==data.length)throw Error('PixelFX frame length');g.putImageData(im,(j%cols)*a.w,Math.floor(j/cols)*a.h)}
 if(name==='leaf')for(const k of cache.keys())if(k.startsWith('leaf')&&k!==key){const old=cache.get(k);stats.pixels-=old.c.width*old.c.height;old.c.width=old.c.height=1;cache.delete(k)}
 const s={a,c,cols};cache.set(key,s);stats.atlases=cache.size;stats.pixels+=c.width*c.height;return s
}
function draw(g,name,ms,x,y,scale,flip=false,realm=0){const a=A[name],i=Math.floor(Math.max(0,ms)*a.fps/1000);if(ms<0||i>=a.n)return;const s=sheet(name,realm);g.save();g.translate(Math.round(x),Math.round(y));g.scale(flip?-1:1,1);g.imageSmoothingEnabled=false;g.drawImage(s.c,(i%s.cols)*a.w,Math.floor(i/s.cols)*a.h,a.w,a.h,Math.round(-a.ox*scale),Math.round(-a.oy*scale),Math.round(a.w*scale),Math.round(a.h*scale));g.restore();stats.draws++}
function hp(bar,pct,hero,reset,calm){pct=clip(pct,0,100);let s=hpCache.get(bar);if(!s){const ghost=document.createElement('b');ghost.setAttribute('aria-hidden','true');Object.assign(ghost.style,{position:'absolute',display:'block',top:'0',bottom:'0',width:pct+'%',background:'linear-gradient(#fff8d8,#e6b978)',pointerEvents:'none',zIndex:'0',[hero?'left':'right']:'0'});bar.parentNode.insertBefore(ghost,bar);bar.style.position='relative';bar.style.zIndex='1';bar.style.transition='none';const label=bar.parentNode.querySelector('span');if(label)label.style.zIndex='2';s={ghost,last:pct,anim:null};hpCache.set(bar,s)}
 if(reset||calm||pct>s.last){if(s.anim)s.anim.cancel();s.anim=null;s.ghost.style.width=pct+'%'}else if(pct<s.last){let from=s.last;if(s.anim){const pw=bar.parentNode.clientWidth;if(pw)from=Math.max(from,s.ghost.getBoundingClientRect().width/pw*100);s.anim.cancel()}s.ghost.style.width=pct+'%';if(typeof s.ghost.animate==='function')s.anim=s.ghost.animate([{width:from+'%'},{width:from+'%',offset:.30},{width:pct+'%'}],{duration:390,easing:'ease-in-out'})}
 s.last=pct;bar.style.width=pct+'%'
}
function flashEnemy(g,img,w,h,ms){if(ms<0||ms>=80)return;let c=whiteCache.get(img);if(!c){c=document.createElement('canvas');c.width=img.width;c.height=img.height;const q=c.getContext('2d');q.drawImage(img,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#fff4d4';q.fillRect(0,0,c.width,c.height);whiteCache.set(img,c)}g.save();g.globalAlpha=ms<30?.85:.48*(1-(ms-30)/50);g.drawImage(c,-w/2,-h,w,h);g.restore()}
function death(g,img,w,h,z){let q=deathCache.get(img);if(!q){const sw=img.width,sh=img.height,choices=[];try{const p=img.getContext('2d').getImageData(0,0,sw,sh).data;for(let y=4;y<sh-4;y+=6)for(let x=4;x<sw-4;x+=6)if(p[(y*sw+x)*4+3]>180)choices.push({x,y,key:y/sh+(hash(x,y)-.5)*.12,score:hash(y,x)})}catch{}q=choices.sort((a,b)=>a.score-b.score).slice(0,24);deathCache.set(img,q)}
 const sw=img.width,sh=img.height,front=-.06+1.14*(.5-.5*Math.cos(Math.PI*clip((z-.035)/.69)));
 for(let j=0;j<10;j++){const x0=Math.floor(j*sw/10),x1=Math.floor((j+1)*sw/10),top=clip(front+(hash(j,44)-.5)*.12),y0=Math.round(top*sh);if(y0<sh&&x1>x0){const dw=w*(x1-x0)/sw;g.drawImage(img,x0,y0,x1-x0,sh-y0,-w/2+x0*w/sw,-h+y0*h/sh,dw,(sh-y0)*h/sh)}}
 for(const b of q){const age=(front-b.key)*1.55;if(age<=0||age>=1)continue;const d=hash(b.x,b.y),px=-w/2+b.x*w/sw+(16+d*35)*age,py=-h+b.y*h/sh-(20+d*45)*age,sz=Math.max(2,Math.round((3+d*4)*(1-age*.5)));g.save();g.globalAlpha=(1-age)*clip((1-z)/.25);if(age<.14){g.fillStyle='#fff3cd';g.fillRect(Math.round(px),Math.round(py),sz,sz)}else g.drawImage(img,b.x-2,b.y-2,4,4,Math.round(px),Math.round(py),sz,sz);g.restore()}
}
function floating(g,label,x,y,color,u,dir=1){u=clip(u);const t=u*1.05,n=NUM[Math.min(NUM.length-1,Math.floor(t*30))],out=clip((t-.84)/.17),s=1+.7*Math.exp(-t*22)*Math.cos(t*30);let sx=s*(1+.18*n[2]),sy=s*(1-.2*n[2]);if(n[3]&&!n[2]){sx*=.92;sy*=1.1}g.save();g.translate(clip(x+n[0]*dir*.45,95,534),Math.max(69,y+(n[1]+8)*1.35-6*out*out));g.scale(sx,sy);g.globalAlpha=1-out;g.font='900 34px system-ui';g.textAlign='center';g.lineWidth=6;g.lineJoin='round';g.strokeStyle='#2a180e';g.strokeText(label,0,0);g.fillStyle=t<.035?'#fffdf0':color;g.fillText(label,0,0);g.restore()}
function aura(g,clock,grove,vitality,realm){const frame=SPIRIT[Math.floor(((clock%12+12)%12)*8)%SPIRIT.length];g.save();for(const [x,y,v] of frame){if(v<12)continue;const px=Math.round(grove.branch[0]+x*.85),py=Math.round(grove.branch[1]+(y+70)*1.05);g.globalAlpha=v/100*vitality*.40;g.fillStyle=grove.tone;g.fillRect(px-3,py-3,7,7);g.globalAlpha=Math.min(1,v/65)*vitality*.8;g.fillStyle=realm===0?'#fff1aa':'#fffde8';g.fillRect(px-1,py-1,3,3);if(v>76){g.fillRect(px-3,py,7,1);g.fillRect(px,py-3,1,7)}}g.restore()}
function tree(g,point,grove,elapsed,realm){draw(g,'tree',elapsed*.95,point.x,point.y,1.65);draw(g,'leaf',elapsed,grove.branch[0],grove.branch[1],2.05,false,realm)}
global.VFX32={draw,hp,flashEnemy,death,floating,aura,tree,stats,manifest,prewarm(){sheet('hit');sheet('tree');sheet('leaf',0)}};
})(window);
