/* Q1M2 alchemy playable visual prototype. All material, mastery and outcome values are test-only. */
(function(g){
"use strict";
const recipes=[
 {name:"回春丹",desc:"药性温和，灵胚缓游",color:"#83bb79",ramp:["#17382b","#335b3e","#4f8a51","#86bb67","#b9df8e","#e8f4bf","#ffffdb","#ffffff"],ingredients:["凝露花","聚灵草","清心叶"],motion:0,span:.34,gain:.145},
 {name:"聚灵丹",desc:"灵力起伏，周期游移",color:"#5bb3b4",ramp:["#103339","#205765","#328a8e","#5cbcb1","#8be0cc","#c1f4db","#e8fff1","#ffffff"],ingredients:["聚灵草","清心叶","凝露花"],motion:1,span:.31,gain:.135},
 {name:"筑基丹",desc:"丹胚突进，考验控火",color:"#f0c364",ramp:["#48291b","#854621","#ba6a28","#e49e3c","#ffd064","#ffeaa0","#fff6d0","#ffffff"],ingredients:["青玉参","聚灵草","妖兽内丹"],motion:2,span:.29,gain:.13}
];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), hash=n=>{const x=Math.sin(n*127.1+91.7)*43758.5453;return x-Math.floor(x)}, smooth=x=>x*x*(3-2*x);
function targetAt(t,mode,seed){
 const sec=Math.max(0,t);
 if(mode===0)return .50+.22*Math.sin(sec*1.15)+.055*Math.sin(sec*2.8+.5);
 if(mode===1)return .50+.28*Math.sin(sec*1.75)+.075*Math.sin(sec*3.3);
 const period=1.35,k=Math.floor(sec/period),u=(sec/period)-k;
 const a=k===0?.50:.11+.78*hash(seed+k-1),b=.11+.78*hash(seed+k);
 return a+(b-a)*smooth(clamp(u/.65));
}
function fresh(i,master=0,seed=1){return{recipe:i,master,seed,t:0,pos:.50,vel:0,target:targetAt(0,recipes[i].motion,seed),span:Math.min(.49,recipes[i].span+Math.min(master,8)*.015),progress:.20,covered:0,missed:0,loss:0,overlap:true,done:false,success:false,perfect:true}}
function step(s,dt,held,auto=false){
 if(s.done)return;
 const r=recipes[s.recipe];dt=clamp(dt,0,.04);s.t+=dt;
 s.target=targetAt(s.t,r.motion,s.seed);
 if(auto){held=s.target-s.pos>s.vel*.18;s.span=Math.max(s.span,.40)}
 s.vel+=(held?1.85:-1.65)*dt;s.vel*=Math.exp(-2.9*dt);s.vel=clamp(s.vel,-.60,.60);
 s.pos+=s.vel*dt;const h=s.span/2;
 if(s.pos<h){s.pos=h;s.vel=held?Math.max(0,s.vel):0}
 if(s.pos>1-h){s.pos=1-h;s.vel=held?0:Math.min(0,s.vel)}
 s.overlap=Math.abs(s.target-s.pos)<=h;
 if(s.overlap){s.covered+=dt;s.progress+=r.gain*dt}
 else{s.missed+=dt;s.loss+=dt;s.perfect=false;s.progress-=Math.max(.075,.105-s.master*.003)*dt}
 s.progress=clamp(s.progress);
 if(s.progress>=1){s.done=true;s.success=true}
 else if(s.t>=32||(s.t>2&&s.progress<=0)){s.done=true;s.success=false}
}
function result(s){const a=s.covered/Math.max(.001,s.t);return {accuracy:a,quality:!s.success?"下品":s.perfect?"极品":a>=.9?"上品":a>=.73?"中品":"下品",perfect:s.success&&s.perfect}}
g.AlchemyQ1M2Model={recipes,fresh,step,result,targetAt};
if(!g.document)return;
const d=g.document,$=id=>d.getElementById(id),key="yfdx_alchemy_q1m2_visual_mastery_1";
let mastery=[0,0,0],counts=[0,0,0];try{let p=JSON.parse(g.localStorage.getItem(key)||"null");if(p&&Array.isArray(p.mastery)&&Array.isArray(p.counts)&&p.mastery.length===3&&p.counts.length===3){mastery=p.mastery.map(x=>clamp(Number(x)||0,0,99));counts=p.counts.map(x=>clamp(Number(x)||0,0,9999))}}catch{}
let sel=0,round=null,mode="idle",hold=false,automatic=false,last=0,raf=0,settledAt=0,outcome=null,serial=0,visible=false,clock=0;
const root=()=> $("alchQ"), room=()=> $("alchCanvas");
const sound=(type)=>{try{if(typeof play==="function")play(type)}catch{}};
function store(){try{g.localStorage.setItem(key,JSON.stringify({mastery,counts}))}catch{}}
function fbox(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function poly(c,pts,color){c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()}
function oval(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
function createCanvas(w,h){const c=d.createElement("canvas");c.width=w;c.height=h;return c}
function buildRoom(){
 const b=createCanvas(320,244),c=b.getContext("2d");c.imageSmoothingEnabled=false;
 fbox(c,0,0,320,244,"#3b3025");
 // wood walls, beams and paper lattice window; the palette is sampled from Q1M2 warm timber UI.
 for(let x=0;x<320;x+=20){fbox(c,x,8,19,156,x%40?"#624631":"#6d4c34");fbox(c,x,8,1,156,"#36261d");for(let j=0;j<7;j++){let y=13+Math.floor(hash(x*2+j)*143);fbox(c,x+3,y,12,1,j%2?"#78553b":"#553d2d")}}
 for(const y of [4,13,158,165]){fbox(c,0,y,320,5,"#33251b");fbox(c,0,y+1,320,1,"#a57949")}
 for(const x of [3,208,314]){fbox(c,x,8,7,160,"#37251b");fbox(c,x+1,9,2,149,"#95623b")}
 // window: distant mountain silhouettes and bamboo outside, wood lattice
 fbox(c,66,24,97,85,"#30241c");fbox(c,69,27,91,79,"#b8b294");fbox(c,73,31,83,71,"#c4cbb1");
 poly(c,[[73,83],[92,51],[110,70],[127,42],[156,77],[156,102],[73,102]],"#87998a");
 poly(c,[[73,91],[95,71],[115,91],[142,65],[156,86],[156,102],[73,102]],"#687e6d");
 for(let i=0;i<5;i++){let x=80+i*17;fbox(c,x,31,2,71,"#735137");for(let j=0;j<3;j++)fbox(c,x+2,44+j*19,14,2,"#735137")}
 fbox(c,70,100,89,4,"#d1ac74");fbox(c,64,108,101,4,"#402b20");
 // medicine cabinet, bottles, drawers, tiny brass handles
 fbox(c,12,58,47,94,"#32251c");fbox(c,15,61,41,88,"#936941");fbox(c,18,64,35,43,"#392e22");
 for(let y of [85,106]){fbox(c,17,y,37,4,"#bd9156");fbox(c,17,y+3,37,2,"#553921")}
 for(let j=0;j<6;j++){let x=21+(j%3)*11,y=j<3?82:103;const color=["#74886b","#b78b56","#648d83"][j%3];fbox(c,x+2,y-13,5,4,"#c3a778");fbox(c,x,y-9,9,10,"#302a22");fbox(c,x+1,y-8,7,8,color);fbox(c,x+2,y-7,2,5,"#d5caa3")}
 for(let j=0;j<4;j++){let y=111+j*9;fbox(c,18,y,35,8,"#6b4b31");fbox(c,19,y,33,1,"#be955f");fbox(c,33,y+3,5,2,"#d5ad61")}
 // hanging scroll and lamp
 fbox(c,174,28,25,67,"#3b281e");fbox(c,177,31,19,59,"#ddc08b");fbox(c,175,29,23,3,"#a77e48");fbox(c,175,91,23,3,"#a77e48");c.fillStyle="#785135";c.font="bold 12px serif";c.textAlign="center";c.fillText("丹",186,49);c.fillText("道",186,64);c.fillText("静",186,79);
 // wooden floor with perspective grain
 fbox(c,0,169,320,75,"#795638");
 for(let y=170;y<244;y+=12){fbox(c,0,y,320,2,"#4f3828");fbox(c,0,y+2,320,1,"#987044");for(let j=0;j<5;j++){const x=(j*77+(y%24)*2)%320;fbox(c,x,y+3,1,9,"#523a29");fbox(c,x+6,y+7,20,1,"#8a633e")}}
 // circular stone dais beneath the furnace
 oval(c,113,224,83,11,"#443328");oval(c,113,219,76,13,"#a18761");oval(c,113,216,70,11,"#c0aa7e");oval(c,113,216,54,8,"#827053");
 for(let i=0;i<16;i++){const a=i*Math.PI/8;fbox(c,113+Math.cos(a)*62,216+Math.sin(a)*9,3,2,"#d9c18b")}
 // bundled scroll and herb mortar at foreground
 fbox(c,22,200,34,15,"#4a3525");fbox(c,23,200,32,3,"#bd925b");fbox(c,27,204,24,7,"#81613e");
 fbox(c,163,208,30,4,"#3c2f24");oval(c,179,204,12,7,"#342c24");oval(c,179,202,11,5,"#829077");fbox(c,178,191,4,11,"#bda477");fbox(c,180,191,4,3,"#e4c892");
 return b
}
function buildFurnace(){
 const b=createCanvas(166,155),c=b.getContext("2d");c.imageSmoothingEnabled=false;
 // large bronze vessel, faceted raster metal, engraved band and jade seal
 const dark="#332d23",gold="#ac8a4c",light="#dfbf77";
 for(const x of [38,112]){poly(c,[[x,105],[x+17,105],[x+15,138],[x+21,143],[x+21,148],[x-5,148],[x-5,143],[x,138]],dark);poly(c,[[x+3,109],[x+12,109],[x+11,138],[x+16,143],[x-1,143],[x+4,137]],"#827248");fbox(c,x+5,112,3,25,"#b29a61");fbox(c,x-1,144,17,2,light)}
 for(const x of [4,132]){fbox(c,x,63,30,25,dark);fbox(c,x+3,60,25,5,gold);fbox(c,x+3,65,5,19,gold);fbox(c,x+8,81,19,4,gold);fbox(c,x+3,65,2,15,light);fbox(c,x+8,66,15,14,"#00000000");c.clearRect(x+8,66,15,14)}
 const ramps=["#30392d","#3e4b38","#53634b","#65785b","#80916b","#9fac7b","#b6b18a"];
 for(let y=58;y<=117;y++){const u=(y-87)/32,hw=Math.floor(65*Math.sqrt(Math.max(0,1-u*u)));for(let x=83-hw;x<=83+hw;x++){const xx=(x-83)/Math.max(hw,1),edge=Math.abs(x-83)>=hw-1||y===58||y===117;let v=(.6+.32*Math.cos((xx+.25)*2.2))*(1-.24*Math.abs(u));let k=Math.floor(clamp(v+((x+y)%2?.025:-.025))*6);fbox(c,x,y,1,1,edge?dark:ramps[k])}}
 for(const [y,w] of [[60,119],[69,133],[104,116],[112,100]]){const x=83-w/2;fbox(c,x,y,w,4,dark);fbox(c,x+2,y,w-4,2,gold);fbox(c,x+3,y,Math.floor(w*.6),1,light)}
 for(let x=26;x<141;x+=9){fbox(c,x,65,3,3,"#e1c78a");fbox(c,x,66,1,2,"#604c2e")}
 for(const x of [36,112]){fbox(c,x,78,18,16,"#3d503d");fbox(c,x+2,78,2,12,"#a69865");fbox(c,x+3,89,10,2,"#a69865");fbox(c,x+10,82,2,9,"#a69865");fbox(c,x+6,82,4,2,"#a69865")}
 poly(c,[[68,75],[98,75],[104,83],[104,98],[97,104],[69,104],[62,98],[62,83]],dark);
 poly(c,[[70,78],[96,78],[101,84],[101,96],[95,101],[71,101],[65,96],[65,84]],gold);
 poly(c,[[83,79],[98,89],[83,101],[68,89]],"#446d58");poly(c,[[83,83],[93,89],[83,96],[73,89]],"#79a889");fbox(c,80,85,5,5,"#d6e6ac");
 // lid separate for opening animation
 return b
}
function buildLid(){
 const b=createCanvas(166,64),c=b.getContext("2d");const dark="#302c22";
 poly(c,[[20,59],[20,50],[33,44],[43,33],[59,25],[72,21],[72,13],[67,11],[67,6],[73,2],[93,2],[99,6],[99,11],[94,13],[94,21],[107,25],[123,33],[133,44],[146,50],[146,59]],dark);
 poly(c,[[24,54],[37,47],[47,36],[62,29],[77,24],[89,24],[104,29],[119,36],[129,47],[142,54]],"#7b8864");
 poly(c,[[37,47],[47,36],[62,29],[77,24],[82,24],[67,35],[56,47]],"#a6ad7d");
 poly(c,[[92,26],[104,30],[119,38],[130,48],[111,46],[102,34]],"#52664d");
 fbox(c,23,53,121,5,"#ad9255");fbox(c,26,53,106,2,"#e1c27c");fbox(c,41,43,84,3,"#b4a66d");
 fbox(c,72,5,22,5,"#b8a068");fbox(c,76,5,12,2,"#f1ce84");fbox(c,77,12,12,9,"#9e8653");
 for(let x=37;x<135;x+=12)fbox(c,x,55,2,2,"#654c2e");return b
}
let bg=null,furnace=null,lid=null,fx=null,fireFx=null,spiritFx=null,burstFx=null,fxReady=false;
function fxSurface(m,opts={}){const C=fx.C,[w,h]=m.meta.size,[x,y]=m.meta.origin,f=C.createFrame(w,h),can=createCanvas(w,h),ctx=can.getContext("2d"),im=ctx.createImageData(w,h),inst=C.createFx(m,{...opts,x,y});return{m,f,can,ctx,im,inst,x,y,t:0}}
function updateFx(o,dt){o.inst.update(dt);o.t+=dt;fx.C.clearFrame(o.f);o.inst.draw(o.f);fx.C.composite(o.f,o.im.data,null);o.ctx.putImageData(o.im,0,0)}
function drawFx(c,o,x,y,scale=1,a=1){if(!o)return;c.save();c.globalAlpha=a;c.drawImage(o.can,Math.round(x-o.x*scale),Math.round(y-o.y*scale),Math.round(o.can.width*scale),Math.round(o.can.height*scale));c.restore()}
function initArt(){if(bg)return;bg=buildRoom();furnace=buildFurnace();lid=buildLid();try{const R=g.PIXELFX_NATIVE.require;fx={C:R("src/core/index.js"),fire:R("src/fx/fire/brazier.js"),spirit:R("src/fx/fire/spirit-flame.js"),burst:R("src/fx/pickups/collect-burst.js")};fireFx=fxSurface(fx.fire);spiritFx=fxSurface(fx.spirit,{palette:recipes[sel].ramp.concat("#ffffff")});fxReady=true}catch(e){console.warn("Alchemy native FX unavailable",e)}}
function pill(c,x,y,color,quality=0){c.save();c.translate(Math.round(x),Math.round(y));poly(c,[[-7,-12],[7,-12],[12,-7],[12,7],[7,12],[-7,12],[-12,7],[-12,-7]],"#39271e");poly(c,[[-6,-10],[6,-10],[10,-6],[10,6],[6,10],[-6,10],[-10,6],[-10,-6]],color);fbox(c,-6,-7,7,3,"#ffefc0");fbox(c,-7,-4,3,6,"#fff2d0");fbox(c,4,5,5,3,"#78513c");if(quality){fbox(c,-3,-1,6,1,"#fff5c7");fbox(c,-2,1,4,1,"#fff5c7")}c.restore()}
function draw(dt){
 const can=room();if(!can)return;const h=Math.max(180,Math.min(720,Math.round(320*can.clientHeight/Math.max(1,can.clientWidth))));if(can.height!==h)can.height=h;const c=can.getContext("2d");c.imageSmoothingEnabled=false;c.clearRect(0,0,320,h);c.drawImage(bg,0,0,320,h);const dy=Math.round(h*.88)-215;
 const hot=mode==="running"?(hold||automatic?.95:.66):mode==="result"?.88:.35;
 if(fxReady){try{updateFx(fireFx,dt);drawFx(c,fireFx,113,218+dy,1.45,hot)}catch(e){fxReady=false;console.warn(e)}}
 if(!fxReady){for(let i=0;i<8;i++)fbox(c,89+i*6,196+dy-12*hash(i+Math.floor(clock*12)),5,14, i%2?"#f4b650":"#c75426")}
 c.drawImage(furnace,30,65+dy);
 const open=mode==="result",z=open?clamp((clock-settledAt)/.4):0;
 c.drawImage(lid,30,65+dy-Math.round(32*smooth(z)));
 if(fxReady&&mode==="running"){try{updateFx(spiritFx,dt);drawFx(c,spiritFx,113,127+dy,.72,round.overlap?.95:.48)}catch(e){console.warn(e)}}
 if(open){const p=clamp((clock-settledAt)/.65);if(outcome?.success){c.save();c.globalAlpha=clamp(p*2);pill(c,113,95+dy-23*smooth(p)+Math.sin(clock*3)*2,recipes[sel].color,1);c.restore()}if(burstFx&&burstFx.t<burstFx.m.meta.duration){updateFx(burstFx,dt);drawFx(c,burstFx,113,121+dy,1.6)}}
 if(mode==="running"&&round.overlap){for(let i=0;i<8;i++){let t=(clock*.5+i*.113)%1;fbox(c,96+Math.sin(t*8+i)*23,124+dy-t*56,1+(i%3===0?1:0),2,recipes[sel].color)}}
}
function pick(i){if(mode==="running"||mode==="paused")return;sel=i;mode="idle";round=null;outcome=null;hold=false;automatic=false;burstFx=null;if(fxReady)spiritFx=fxSurface(fx.spirit,{palette:recipes[i].ramp.concat("#ffffff")});refresh()}
function begin(auto=false){if(mode==="running"||mode==="paused"||auto&&mastery[sel]<3)return;automatic=auto;round=fresh(sel,mastery[sel],++serial+5);mode="running";hold=false;outcome=null;burstFx=null;sound("hit");refresh()}
function end(){const v=result(round);outcome={...v,success:round.success};mode="result";hold=false;settledAt=clock;if(round.success){mastery[sel]++;counts[sel]++;store();sound("rare");if(fxReady)burstFx=fxSurface(fx.burst,{palette:recipes[sel].ramp})}else sound("hit");refresh()}
function refresh(){
 if(!root())return;
 const r=recipes[sel],busy=mode==="running"||mode==="paused";
 $("alchRecipes").innerHTML=recipes.map((r,i)=>'<button data-alch-recipe="'+i+'" '+(busy?'disabled':'')+' aria-pressed="'+(sel===i)+'" style="--pill:'+r.color+'"><i></i><b>'+r.name+'</b><small>'+['易','中','难'][i]+' · '+(mastery[i]>=3?'精通':mastery[i]?'研习':'初学')+'</small></button>').join('');
 $("alchName").textContent=r.name;$("alchDesc").textContent=r.desc;$("alchMaster").textContent=mastery[sel]>=3?'已精通 · 自动开放': '熟练度 '+mastery[sel]+'/3';
 $("alchMat").innerHTML=r.ingredients.map((x,i)=>'<span><i class="herb h'+i+'"></i>'+x+'</span>').join('');
 $("alchStart").hidden=busy;$("alchAuto").hidden=busy||mastery[sel]<3;
 $("alchStart").textContent=mode==="result"?"再炼一炉":"开炉炼丹";
 $("alchPause").hidden=!busy;$("alchPause").textContent=mode==="paused"?"继续":"暂停";
 $("alchHold").hidden=mode!=="running"||automatic;$("alchAutoText").hidden=!(mode==="running"&&automatic);
 $("alchIdle").hidden=busy;$("alchIdle").textContent=mode==="result"?(outcome.success?(outcome.perfect?"完美凝丹 · 极品":outcome.quality+" "+r.name+" · 追踪 "+Math.round(outcome.accuracy*100)+"%"):"本炉未凝 · 可直接重试"):"长按使灵火上升 · 松手自然下降";
 $("alchTip").textContent=mode==="paused"?"已暂停":mode==="result"?(outcome.success?"成丹！":"炼制结束"):mode==="running"?(automatic?"自动炼制":round.overlap?"灵火包覆":"丹胚游离"):"待开炉";
 $("alchPills").textContent="试炼成丹 "+counts.reduce((a,b)=>a+b,0)+" 颗";
}
function paintTrack(){
 const s=round||fresh(sel,mastery[sel]);const bar=$("alchZone"),target=$("alchTarget"),fill=$("alchFill");
 bar.style.height=s.span*100+"%";bar.style.bottom=(s.pos-s.span/2)*100+"%";bar.classList.toggle("on",s.overlap);target.style.bottom=s.target*100+"%";target.style.setProperty("--pill",recipes[sel].color);
 fill.style.height=s.progress*100+"%";$("alchPercent").textContent=Math.round(s.progress*100)+"%";
 $("alchTip").textContent=mode==="running"?(automatic?"自动炼制":s.overlap?"灵火包覆":"丹胚游离"):mode==="paused"?"已暂停":mode==="result"?(outcome.success?"成丹！":"炼制结束"):"待开炉";
 $("alchHold").classList.toggle("pressed",hold);
}
function loop(now){if(!visible){raf=0;return}raf=g.requestAnimationFrame(loop);if(d.hidden){last=now;return}const dt=last?Math.min(.04,(now-last)/1000):0;last=now;if(mode!=="paused"){clock+=dt;if(mode==="running"){step(round,dt,hold,automatic);if(round.done)end()}draw(dt)}paintTrack()}
function open(){if(visible)return;initArt();root().hidden=false;$("garden").inert=true;visible=true;mode="idle";hold=false;round=null;outcome=null;last=0;refresh();paintTrack();if(!raf)raf=g.requestAnimationFrame(loop)}
function close(){visible=false;hold=false;mode="idle";round=null;outcome=null;root().hidden=true;$("garden").inert=false;if(raf)g.cancelAnimationFrame(raf);raf=0}
function pause(){hold=false;if(mode==="running")mode="paused";else if(mode==="paused")mode="running";refresh()}
d.addEventListener("click",e=>{const el=e.target.closest("[data-alch-recipe],#alchStart,#alchAuto,#alchExit,#alchPause,#alchemyEntry");if(!el||el.disabled)return;if(el.id==="alchemyEntry")return open();if(el.id==="alchExit")return close();if(el.id==="alchStart")return begin();if(el.id==="alchAuto")return begin(true);if(el.id==="alchPause")return pause();pick(Number(el.dataset.alchRecipe))});
function press(e){if(!visible||mode!=="running"||automatic||!e.target.closest("#alchHold,#alchScene"))return;if(e.target.closest("button")&&e.target.id!=="alchHold")return;e.preventDefault();hold=true;try{e.target.setPointerCapture(e.pointerId)}catch{}}
d.addEventListener("pointerdown",press,{passive:false});for(const name of ["pointerup","pointercancel","lostpointercapture"])d.addEventListener(name,()=>hold=false,true);
g.addEventListener("blur",()=>{hold=false;if(visible&&mode==="running")pause()});d.addEventListener("visibilitychange",()=>{if(d.hidden&&visible&&mode==="running")pause()});
d.addEventListener("keydown",e=>{if(!visible)return;if(e.code==="Space"&&mode==="running"&&!automatic){e.preventDefault();hold=true}else if(e.code==="Escape"){e.preventDefault();if(mode==="running"||mode==="paused")pause();else close()}});
d.addEventListener("keyup",e=>{if(e.code==="Space")hold=false});
g.AlchemyQ1M2={open,close};
})(window);
