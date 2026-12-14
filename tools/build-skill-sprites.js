/* YFDX P1c: source for original raster manuals and authored pixel FX frames.
   No external libraries; node tools/build-skill-sprites.js > skill-sprites-p1c.js */
'use strict';
const ids=['fist','spring','break','breath','iron','step'];
const cloth=[
 ['#483029','#74452f','#965c3c','#b67a4d','#dca772','#f8d49c'],
 ['#283c31','#395541','#55775a','#7b9970','#a6ba88','#e7e8b5'],
 ['#30333e','#485567','#64768d','#879aab','#b5c6ca','#e5e9d6'],
 ['#243a3e','#3c5b60','#587f80','#81a5a0','#b2d0be','#e5e9c9'],
 ['#463525','#675237','#90764e','#b49a65','#dbc68c','#f6e0ae'],
 ['#3e303e','#58465f','#7b6483','#a38ea9','#cbb9c7','#f0dfe5']
];
const fx=[
 ['#5f3029','#9e4c2c','#d37936','#f7b551','#ffe099','#fff6cc'],
 ['#275849','#408d5c','#6abb70','#a2df94','#d3f5a9','#f5ffd4'],
 ['#35435c','#5b7898','#8eb4c2','#b9d7d7','#e5e9d0','#fff6df'],
 ['#345b61','#4e9291','#80bab1','#b5dfcc','#e0f4d8','#fff8de'],
 ['#5d4227','#9a703c','#c59d54','#ecd086','#fff0b4','#fff9db'],
 ['#463653','#695779','#9980b0','#c3abd1','#ebd7ec','#fff1f6']
];
const rgba=s=>{const n=parseInt(s.slice(1),16);return [n>>16,n>>8&255,n&255,255]};
const mix=(a,b,t)=>a.map((x,i)=>i===3?Math.round(x+(b[i]-x)*t):Math.round(x+(b[i]-x)*t));
function palette(arr){
 const c=[[0,0,0,0]];for(let i=0;i<arr.length-1;i++){const a=rgba(arr[i]),b=rgba(arr[i+1]);c.push(a,mix(a,b,.33),mix(a,b,.66))}c.push(rgba(arr.at(-1)));return c
}
const hash=(x,y,s=0)=>{let n=Math.imul(x+87,374761393)+Math.imul(y+51,668265263)+Math.imul(s+23,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function board(w,h){return {w,h,p:new Uint8Array(w*h)}}
function pixel(b,x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&x<b.w&&y>=0&&y<b.h)b.p[y*b.w+x]=c}
function rect(b,x,y,w,h,c){for(let yy=Math.max(0,Math.round(y));yy<Math.min(b.h,Math.round(y+h));yy++)for(let xx=Math.max(0,Math.round(x));xx<Math.min(b.w,Math.round(x+w));xx++)b.p[yy*b.w+xx]=c}
function ellipse(b,x,y,rx,ry,c){
 if(rx<=0||ry<=0)return;
 for(let yy=Math.max(0,Math.floor(y-ry));yy<=Math.min(b.h-1,Math.ceil(y+ry));yy++)for(let xx=Math.max(0,Math.floor(x-rx));xx<=Math.min(b.w-1,Math.ceil(x+rx));xx++)if(((xx-x)/rx)**2+((yy-y)/ry)**2<=1)pixel(b,xx,yy,c)
}
function poly(b,pts,c){
 const min=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1])))),max=Math.min(b.h-1,Math.ceil(Math.max(...pts.map(p=>p[1]))));
 for(let y=min;y<=max;y++){let xs=[];for(let i=0;i<pts.length;i++){let a=pts[i],d=pts[(i+1)%pts.length];if((a[1]<=y&&d[1]>y)||(d[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(d[0]-a[0])/(d[1]-a[1]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.ceil(xs[i]);x<=Math.floor(xs[i+1]);x++)pixel(b,x,y,c)}
}
function line(b,x1,y1,x2,y2,c,w=1){const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n;if(w<=1)pixel(b,x,y,c);else ellipse(b,x,y,w/2,w/2,c)}}
function stroke(b,pts,c,w=1){for(let i=1;i<pts.length;i++)line(b,...pts[i-1],...pts[i],c,w)}
function arc(b,x,y,rx,ry,a,d,c,w=1){let n=Math.ceil((Math.abs(d-a)*Math.max(rx,ry))*1.3),last;for(let i=0;i<=n;i++){const t=a+(d-a)*i/n,p=[x+Math.cos(t)*rx,y+Math.sin(t)*ry];if(last)line(b,...last,...p,c,w);last=p}}
function leaf(b,x,y,dx,dy,size,c){const l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,vx=-uy,vy=ux;const p=[[x,y],[x+ux*size*.45+vx*size*.26,y+uy*size*.45+vy*size*.26],[x+ux*size,y+uy*size],[x+ux*size*.48-vx*size*.23,y+uy*size*.48-vy*size*.23]];poly(b,p,c);line(b,x,y,x+ux*size*.8,y+uy*size*.8,Math.min(16,c+3),1)}
function star(b,x,y,r,c=16){line(b,x-r,y,x+r,y,c,1);line(b,x,y-r,x,y+r,c,1);pixel(b,x,y,16)}
function fist(b,x,y,k,base=5){
 const P=(pts,c)=>poly(b,pts.map(([u,v])=>[x+u*k,y+v*k]),c);
 P([[-27,-8],[-13,-11],[-13,-19],[-9,-22],[-3,-21],[-1,-25],[6,-25],[9,-22],[15,-21],[18,-16],[24,-14],[28,-7],[29,9],[25,17],[14,23],[-4,22],[-11,17],[-25,14]],base);
 P([[-24,-5],[-11,-7],[-10,-16],[-6,-19],[-1,-18],[1,-21],[6,-22],[8,-18],[14,-18],[17,-13],[22,-12],[25,-6],[25,8],[21,15],[13,19],[-3,18],[-9,13],[-23,11]],base+4);
 P([[-8,-17],[-3,-17],[-1,-11],[-1,3],[-5,5],[-8,1]],base+8);
 P([[2,-20],[7,-20],[9,-14],[9,-2],[5,2],[2,-3]],base+9);
 P([[12,-16],[16,-15],[19,-10],[19,0],[14,4],[11,0]],base+7);
 P([[22,-10],[25,-5],[25,7],[20,12],[18,8],[19,1]],base+7);
 P([[-8,5],[-1,1],[8,3],[15,8],[11,14],[4,17],[-6,13]],base+5);
 stroke(b,[[x-22*k,y-3*k],[x-12*k,y-4*k],[x-10*k,y+11*k],[x-21*k,y+11*k]],base+2,Math.max(1,k*1.4));
 stroke(b,[[x-4*k,y-15*k],[x-3*k,y-5*k],[x+2*k,y+1*k],[x+9*k,y+3*k]],base+1,Math.max(1,k));
}
function book(idx){
 const pal=palette(cloth[idx]);pal.push(...['#382820','#634731','#a07c50','#c2a174','#e0c79a','#fae6bc','#d5b383','#f2d8a7'].map(rgba));
 // Local 56×69 cloth front, rotated by an affine pixel transform below.
 const a=board(56,69);
 for(let y=0;y<69;y++)for(let x=0;x<56;x++){
  const edge=Math.min(x,55-x,y,68-y);
  let c=edge===0?1:edge===1?3:Math.round(6.8+(55-x)*.035+(68-y)*.022+((x%3===0&&y%2===0)?1.2:0)+(hash(x,y,idx)-.5)*2.3);
  if(x<7)c=Math.max(1,c-3);if(y<4||x>52)c=Math.min(15,c+2);
  pixel(a,x,y,clamp(c,1,15))
 }
 // Fine textile stitches, embossed corner ornaments, gold binding.
 for(let y=5;y<65;y+=2){pixel(a,8,y,y%4===1?11:6);if(y%6===1)pixel(a,47,y,10)}
 for(let y of [13,29,46,61]){line(a,0,y,9,y,18,2);line(a,1,y-1,7,y-1,24);pixel(a,3,y+2,17)}
 for(let y=6;y<=62;y++){pixel(a,12,y,4);pixel(a,13,y,12);pixel(a,50,y,4);pixel(a,49,y,12)}
 for(let x=13;x<50;x++){pixel(a,x,6,12);pixel(a,x,62,4);if(x%3===0)pixel(a,x,61,12)}
 for(let x of [14,48])for(let y of [8,60]){rect(a,x-1,y-1,3,3,19);pixel(a,x,y,23)}
 ellipse(a,31,33,16,21,4);ellipse(a,31,32,15,20,10);ellipse(a,31,32,13,18,5);
 const col=15,hi=16,low=11;
 switch(idx){
 case 0:fist(a,31,31,.43,3);stroke(a,[[18,45],[23,42],[27,46],[31,43],[34,48],[42,43]],15,1);break;
 case 1:
   stroke(a,[[30,46],[31,38],[30,28],[33,18]],15,2);
   leaf(a,30,34,-9,-8,12,12);leaf(a,32,29,9,-8,12,13);leaf(a,31,39,9,-6,10,11);
   for(let i=0;i<5;i++)leaf(a,31,20,Math.cos(i*1.257),Math.sin(i*1.257),6,15);ellipse(a,31,20,2,2,23);break;
 case 2:
   poly(a,[[21,44],[25,35],[41,15],[44,12],[43,20],[27,43]],12);
   line(a,24,40,43,15,16,2);line(a,20,37,29,43,21,3);line(a,22,41,18,48,18,3);
   stroke(a,[[37,34],[41,31],[44,34],[42,39],[47,43]],15,1);break;
 case 3:
   for(let k=0;k<3;k++){const t=k*2.094;arc(a,31,32,11-k,13-k,t,t+2.5,13+k,2);star(a,31+Math.cos(t)*10,32+Math.sin(t)*11,2,15)}ellipse(a,31,32,3,3,16);break;
 case 4:
   poly(a,[[31,16],[43,21],[42,36],[37,44],[31,48],[24,43],[20,36],[19,21]],11);
   poly(a,[[31,20],[40,24],[39,35],[35,41],[31,44],[25,39],[23,34],[22,24]],6);
   stroke(a,[[31,20],[40,24],[39,35],[35,41],[31,44],[25,39],[23,34],[22,24],[31,20]],16,1);
   line(a,31,23,31,39,14,3);line(a,26,30,36,30,14,2);break;
 case 5:
   poly(a,[[24,21],[29,18],[33,22],[31,29],[26,34],[23,32]],14);poly(a,[[35,34],[40,31],[43,35],[41,42],[36,47],[33,44]],16);
   for(let i=0;i<3;i++){line(a,18,23+i*5,24,23+i*5,12,1);line(a,40,22+i*4,46,22+i*4,13,1)}break;
 }
 for(let i=0;i<3;i++){let x=25+i*6;rect(a,x,53,2,2,14);pixel(a,x+1,54,16)}
 // Paper block and book spine painted with fine horizontal edges.
 const b=board(96,96);const T=(u,v)=>[18+u+.19*v,16-.16*u+v];
 const P=(pts,c)=>poly(b,pts.map(p=>T(...p)),c);
 P([[0,0],[56,0],[58,69],[56,75],[0,75],[-3,68]],17);
 P([[0,68],[56,68],[56,74],[0,74]],21);P([[56,0],[59,2],[59,68],[56,74],[56,68]],20);
 for(let y=69;y<74;y++){const p=T(1,y),q=T(55,y);line(b,...p,...q,y%2?22:20)}
 // Inverse map avoids holes and preserves pixel clusters.
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  const X=x-18,Y=y-16,u=(X-.19*Y)/1.0304,v=Y+.16*u;
  if(u>=0&&u<56&&v>=0&&v<69)pixel(b,x,y,a.p[Math.floor(v)*56+Math.floor(u)])
 }
 return {b,pal}
}
function flame(b,x,y,k,angle,seed){
 const vx=Math.cos(angle),vy=Math.sin(angle),nx=-vy,ny=vx,pt=(u,v)=>[x+(u*vx+v*nx)*k,y+(u*vy+v*ny)*k];
 const shape=[[-32,0],[-20,-6],[-25,-11],[-6,-9],[4,-15],[20,-9],[29,0],[20,9],[4,14],[-6,7],[-25,10],[-17,4]];
 poly(b,shape.map(q=>pt(...q)),3);poly(b,[[-25,0],[-8,-4],[-12,-8],[6,-7],[23,0],[6,8],[-13,6],[-8,3]].map(q=>pt(...q)),7);
 poly(b,[[-14,0],[1,-4],[17,0],[3,5]].map(q=>pt(...q)),12);
 line(b,...pt(-5,0),...pt(12,0),16,Math.max(1,k*2));
}
function burst(b,x,y,r,n,seed,t,theme){
 for(let i=0;i<n;i++){
  const angle=i*6.283/n+(hash(i,seed)-.5)*.34,rr=r*(.65+hash(i,seed+8)*.36),x0=x+Math.cos(angle)*rr*.55,y0=y+Math.sin(angle)*rr*.55;
  const x1=x+Math.cos(angle)*rr,y1=y+Math.sin(angle)*rr;
  line(b,x0,y0,x1,y1,5,3);line(b,x0,y0,x1,y1,10,1.5);star(b,x1,y1,1+hash(i,seed+11)*2,14);
 }
}
function dust(b,x,y,r,n,seed,t,full){
 for(let i=0;i<n;i++){
  const a=hash(i,seed,2)*6.283,d=r*(.55+hash(i,seed,3)*.5),xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d*.65+(1-t)*5;
  const k=hash(i,seed,4)*3+1;ellipse(b,xx,yy,k*1.5,k,4);ellipse(b,xx-1,yy-1,k*.7,k*.6,8);if(full&&i%4===0)star(b,xx,yy,3,15)
 }
}
function frame(idx,rank,j,n){
 const b=board(144,144),z=j/(n-1),p=1+rank*.09,full=rank===3,cx=72,cy=72;
 const charge=z<.32,fly=z>=.32&&z<.52,hit=z>=.52,progress=clamp((z-.52)/.48,0,1),power=charge?z/.32:1;
 if(j===n-1)return b;
 if(charge){
  const r=(29-16*power)*p;
  for(let i=0;i<8+rank;i++){const t=i*6.283/(8+rank)+z*6;let x=cx+Math.cos(t)*r,y=cy+Math.sin(t)*r*.8;star(b,x,y,2+(i%3===0?2:0),10+i%5);line(b,x,y,x+Math.cos(t)*7,y+Math.sin(t)*7,6,1)}
  for(let k=0;k<2;k++)arc(b,cx,cy,r+k*7,r*.72+k*4,z*4+k*2,z*4+k*2+1.9,7+k*3,2);
  ellipse(b,cx,cy,5+power*4,5+power*4,8);ellipse(b,cx,cy,3+power*2,3+power*2,15);
 }
 if(idx===0){
  if(fly){flame(b,cx-9,cy,1.05*p,0,j);fist(b,cx+11,cy,.81*p,4);for(let i=0;i<5;i++)line(b,10+i*5,cy-13+i*6,45+i*5,cy-13+i*6,8+i,1)}
  if(hit){let r=(12+progress*45)*p;
   if(progress<.55){fist(b,cx-6,cy,.94*p*(1-progress*.3),4);burst(b,cx+11,cy,r,12+rank*2,33+j,progress,idx)}
   arc(b,cx,cy,r,r*.68,0,6.26,5,5);arc(b,cx,cy,r-1,r*.68-1,0,6.26,12,2);
   dust(b,cx,cy+25,r,18,81,progress,full);
   if(full&&progress>.22){for(let i=0;i<7;i++){let x=24+i*15,y=110;poly(b,[[x-9,y],[x-6,y-13-progress*10],[x+2,y-18-progress*14],[x+8,y]],4);poly(b,[[x-4,y-3],[x+1,y-13-progress*13],[x+4,y-7]],10);stroke(b,[[x,y+2],[x-6,y+8],[x+2,y+11]],7,2)}}
  }
 }else if(idx===1){
  const r=(18+power*19+progress*12)*p;
  for(let k=0;k<2;k++){arc(b,cx,cy+34,r+k*5,11+k*3,0,6.283,6+k*6,2)}
  for(let i=0;i<8+rank*2;i++){let a=i*2.399+z*2,x=cx+Math.cos(a)*r,y=cy+29-(i%5)*13-z*18;leaf(b,x,y,Math.cos(a),-.8,8+rank,10+i%3);star(b,x-3,y-5,2,15)}
  if(z>.35){line(b,cx,cy-18,cx,cy+12,9,7);line(b,cx-15,cy-3,cx+15,cy-3,9,7);line(b,cx,cy-18,cx,cy+12,15,3);line(b,cx-15,cy-3,cx+15,cy-3,15,3)}
  if(full&&hit){for(let i=0;i<8;i++){let t=i*.785;leaf(b,cx,cy+20,Math.cos(t),Math.sin(t)*.55,(16+progress*29)*p,12+i%3)}ellipse(b,cx,cy+20,8,5,16)}
 }else if(idx===2){
  if(z>.30&&progress<.8){
   const r=43*p,phase=clamp((z-.3)/.30,0,1),a=-2+phase*2.9;
   arc(b,cx-8,cy+4,r,r*.9,a-1.6,a+.8,4,9);arc(b,cx-8,cy+4,r-2,r*.9-2,a-1.6,a+.8,9,5);arc(b,cx-8,cy+4,r-4,r*.9-4,a-1.35,a+.65,15,2);
   line(b,cx-35,cy+35,cx+36,cy-33,7,6);line(b,cx-32,cy+33,cx+35,cy-32,15,2)
  }
  if(hit){const r=(15+progress*45)*p;for(let i=0;i<10+rank*2;i++){let a=i*2.399,d=r*(.4+hash(i,42)*.6),x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;poly(b,[[x-4,y-3],[x+5,y-6],[x+7,y+2],[x-2,y+6]],4);poly(b,[[x-2,y-2],[x+5,y-5],[x+3,y+2]],12);if(full)line(b,x,y,x+Math.cos(a)*11,y+Math.sin(a)*11,15)}burst(b,cx,cy,r,7,19,progress,idx)}
 }else if(idx===3){
  let r=(23+power*13+progress*14)*p;
  for(let i=0;i<3+rank;i++){let a=i*6.283/(3+rank)+z*8;arc(b,cx,cy,r,r*.7,a,a+1.15,5,5);arc(b,cx,cy,r-1,r*.7-1,a+.1,a+1,13,2);star(b,cx+Math.cos(a)*r,cy+Math.sin(a)*r*.7,2,15)}
  if(hit){burst(b,cx,cy,18+progress*46,8,27,progress,idx);if(full){arc(b,cx,cy,r+7,r*.6,0,6.283,13,3);arc(b,cx,cy,r*.55,r*.4,0,6.283,15,2);ellipse(b,cx,cy,7,7,15)}}
 }else if(idx===4){
  let w=(26+power*8+progress*5)*p,h=(40+power*6)*p;
  const pts=[[cx,cy-h],[cx+w,cy-h*.58],[cx+w*.88,cy+h*.35],[cx+w*.5,cy+h*.75],[cx,cy+h],[cx-w*.5,cy+h*.75],[cx-w*.88,cy+h*.35],[cx-w,cy-h*.58],[cx,cy-h]];
  stroke(b,pts,4,8);stroke(b,pts,9,5);stroke(b,pts,15,1.5);
  for(let i=0;i<6;i++){const a=i*1.047;let x=cx+Math.cos(a)*w*.7,y=cy+Math.sin(a)*h*.65;poly(b,[[x,y-5],[x+5,y],[x,y+5],[x-5,y]],10);pixel(b,x,y,16)}
  if(hit){arc(b,cx,cy,w+progress*12,h+progress*9,-1.5,4.8,9,2);if(full){for(let i=0;i<6;i++){let a=i*1.047;star(b,cx+Math.cos(a)*(w+9),cy+Math.sin(a)*(h+7),4,15)}}}
 }else{
  const r=(14+power*12)*p;
  for(let i=0;i<4;i++){let x=cx-22+i*12,y=cy-6+i*4;flame(b,x,y,.48*p,-.25,j+i);line(b,x-14,y+12,x+15,y+12,7+i*2,1)}
  if(z>.30){arc(b,cx,cy,29*p,20*p,-2.8,.9,8,3);arc(b,cx+9,cy-5,34*p,25*p,-2.5,.5,14,2)}
  if(hit){burst(b,cx,cy,17+progress*43,7,47,progress,idx);if(full){line(b,cx-40,cy+25,cx+42,cy-24,7,7);line(b,cx-40,cy+25,cx+42,cy-24,15,2);line(b,cx-33,cy-21,cx+34,cy+25,12,3)}}
 }
 // Natural pixel edge dispersal in late frames; discrete alpha, no soft blur.
 if(z>.78){const fade=(1-z)/.22;for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const k=y*b.w+x;if(b.p[k]&&hash(x,y,idx+rank*11)>fade*.85+.15)b.p[k]=0}}
 return b
}
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64(a){let s='';for(let i=0;i<a.length;i+=3){const v=(a[i]<<16)|((a[i+1]||0)<<8)|(a[i+2]||0);s+=ABC[v>>18]+ABC[v>>12&63]+(i+1<a.length?ABC[v>>6&63]:'=')+(i+2<a.length?ABC[v&63]:'=')}return s}
function pack(a){const out=[];for(let i=0;i<a.length;){let k=a[i],n=1;while(i+n<a.length&&a[i+n]===k&&n<255)n++;out.push(n,k);i+=n}return b64(out)}
function build(){const data={version:'p1c',bookSize:96,fxSize:144,books:{},effects:{}},raw={books:[],effects:[]};
 for(let i=0;i<ids.length;i++){const id=ids[i],{b,pal}=book(i);data.books[id]={palette:pal,rle:pack(b.p)};raw.books.push({b,pal});let sets=[];const fpal=palette(fx[i]);for(let r=0;r<4;r++){const n=r===3?16:12,frames=[];for(let j=0;j<n;j++){const f=frame(i,r,j,n);frames.push(pack(f.p));if(r===3&&[2,7,10,13].includes(j))raw.effects.push({b:f,pal:fpal,id,rank:r,j})}sets.push(frames)}data.effects[id]={palette:fpal,sets}}
 return {data,raw}}
if(typeof module!=='undefined')module.exports={build};
if(typeof require!=='undefined'&&require.main===module)process.stdout.write('/* Original raster art, P1c; generated by tools/build-skill-sprites.js */\\nwindow.YFDXSkillSprites='+JSON.stringify(build().data)+';\\n');
