/* Pixel book art P1e. Indexed raster frames; no runtime vector drawing.
   node tools/build-book-p1e.js > book-sprites-p1e.js */
'use strict';
const W=256,H=320;
const colors=['#000000','#30291f','#4f3926','#755133','#a57c48','#d7b67b','#edcf94','#f5e5bd','#f0dbad','#e7cc9c','#dbbb88','#c7a371','#ac8959','#927044','#526277','#37465e','#27354b','#7488a0','#cda565','#f6e1ac','#9e5241','#71382e','#f8edcf','#ceb48b','#c0c9a0','#5f7250','#d4b08a','#a18564','#b99b71','#b98a57','#efdbc0'];
const palette=colors.map((c,i)=>{const n=parseInt(c.slice(1),16);return [n>>16,n>>8&255,n&255,i?255:0]});
const B=()=>new Uint8Array(W*H),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash(x,y,s=0){let n=Math.imul(x+53,374761393)+Math.imul(y+37,668265263)+Math.imul(s+19,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
function px(b,x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&x<W&&y>=0&&y<H)b[y*W+x]=c}
function rect(b,x,y,w,h,c){for(let yy=Math.max(0,Math.ceil(y));yy<Math.min(H,Math.ceil(y+h));yy++)for(let xx=Math.max(0,Math.ceil(x));xx<Math.min(W,Math.ceil(x+w));xx++)px(b,xx,yy,c)}
function line(b,x,y,X,Y,c,width=1){const n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)));for(let i=0;i<=n;i++){let xx=x+(X-x)*i/n,yy=y+(Y-y)*i/n;rect(b,Math.round(xx-width/2),Math.round(yy-width/2),width,width,c)}}
function poly(b,p,c){let min=Math.max(0,Math.floor(Math.min(...p.map(t=>t[1])))),max=Math.min(H-1,Math.ceil(Math.max(...p.map(t=>t[1]))));for(let y=min;y<=max;y++){let xs=[];for(let i=0;i<p.length;i++){let a=p[i],d=p[(i+1)%p.length];if((a[1]<=y&&d[1]>y)||(d[1]<=y&&a[1]>y))xs.push(a[0]+(y-a[1])*(d[0]-a[0])/(d[1]-a[1]))}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2)rect(b,Math.ceil(xs[i]),y,Math.floor(xs[i+1])-Math.ceil(xs[i])+1,1,c)}}
function stroke(b,p,c,w=1){for(let i=1;i<p.length;i++)line(b,...p[i-1],...p[i],c,w)}
// A single sheet has a curled edge; linework and shading are rasterized.
function edge(u,side){return Math.round(6*Math.sin(Math.PI*u)*side)}
function paper(b,x0,x1,y0,y1,side,shade=0){
 const l=Math.round(Math.min(x0,x1)),r=Math.round(Math.max(x0,x1)),w=Math.max(1,r-l);
 for(let x=l;x<=r;x++){
  const u=(x-l)/w,curve=side===1?Math.round(5*Math.sin(Math.PI*u)):Math.round(-5*Math.sin(Math.PI*u));
  const t=Math.round(y0+curve),end=Math.round(y1+curve);
  rect(b,x,t,1,end-t,8);
  // Soft warm paper rendered as discrete fine pixel clusters (no CSS gradients).
  const dist=side===1?u:1-u;
  let base=dist<.024?13:dist<.06?12:dist<.12?10:dist<.20?9:dist>.97?10:dist>.92?8:7;
  if(shade)base=base===7?8:base===8?9:base;
  for(let y=t+2;y<end-1;y++){
    let c=base;
    const h=hash(Math.floor(x/3),Math.floor(y/3),3);
    if(h>.981&&c===7)c=8;
    if(h<.011&&c===7)c=22;
    px(b,x,y,c);
  }
  px(b,x,t,11);px(b,x,t+1,22);px(b,x,end-2,10);px(b,x,end-1,12);
 }
 // fine sewn border and corner motif in the page margin only
 for(let y=y0+12;y<y1-10;y+=3){px(b,l+4,y,23);px(b,r-4,y,23)}
}
function cover(b,l,r,top,bottom){
 poly(b,[[l,top+3],[l+3,top],[r-3,top],[r,top+3],[r,bottom-3],[r-3,bottom],[l+3,bottom],[l,bottom-3]],1);
 rect(b,l+2,top+2,r-l-3,bottom-top-3,15);
 rect(b,l+4,top+4,r-l-7,bottom-top-7,14);
 for(let y=top+7;y<bottom-6;y+=3)for(let x=l+7;x<r-6;x+=3)if(hash(x,y,7)>.82)px(b,x,y,17);
 stroke(b,[[l+5,top+6],[r-6,top+6],[r-6,bottom-6],[l+5,bottom-6],[l+5,top+6]],18,1);
}
function pagesEdge(b,l,r,top,bottom){
 rect(b,l+4,top+9,r-l-7,bottom-top-14,11);
 rect(b,l+5,top+10,r-l-9,bottom-top-19,8);
 for(let y=bottom-14;y<bottom-5;y+=2)line(b,l+4,y,r-4,y, y%4===0?10:12);
}
function spread(){
 const b=B();cover(b,4,251,5,312);pagesEdge(b,7,248,7,309);
 paper(b,9,127,13,298,-1);paper(b,128,246,13,298,1);
 for(let y=16;y<300;y++){px(b,126,y,11);px(b,127,y,13);px(b,128,y,12);px(b,129,y,10)}
 // Binding at the head and tail; not a dark center divider.
 for(let y of [14,296]){rect(b,125,y,7,3,2);rect(b,126,y+1,5,1,18)}
 // Tiny diamond ornaments at each page midpoint, replacing card borders.
 for(let x of [68,188]){
  line(b,x-18,151,x-5,151,23);line(b,x+5,151,x+18,151,23);
  poly(b,[[x,147],[x+3,151],[x,155],[x-3,151]],12);px(b,x,151,22)
 }
 return b
}
function closed(){
 const b=B(),l=67,r=189;cover(b,l,r,5,312);pagesEdge(b,l+4,r+3,7,309);cover(b,l,r-6,5,301);
 // Existing menu book is indigo with gold binding and a pale name slip.
 for(let y of [31,115,201,279]){rect(b,l-1,y,12,6,2);rect(b,l+1,y,10,4,5);rect(b,l+2,y,8,1,19)}
 rect(b,108,65,44,111,2);rect(b,110,67,40,107,8);rect(b,112,69,36,103,7);
 // Embroidered emblem, deliberately no rasterized unreadable Chinese characters.
 for(let y=83;y<157;y+=18){line(b,119,y,141,y,12,2);line(b,130,y-5,130,y+6,4,2)}
 return b
}
const N=15,base=spread();
function opening(k){
 if(k===0)return closed();if(k===N-1)return base.slice();
 const t=k/(N-1),b=B(),l=Math.round(67-63*t),r=Math.round(189+62*t),sp=128;
 cover(b,l,r,5,312);pagesEdge(b,l+2,r-2,7,309);
 paper(b,sp,r-5,13,298,1);
 // The moving cover follows a pixel-quantized arc across the spine.
 const theta=t*Math.PI,proj=Math.cos(theta),edgeX=Math.round(sp+proj*(r-sp));
 const top=13-Math.round(Math.sin(theta)*10),bottom=298+Math.round(Math.sin(theta)*3);
 if(t>.50)paper(b,l+5,sp,13,298,-1);
 if(proj>0){
   cover(b,sp,Math.max(sp+3,edgeX),top,bottom);
   if(edgeX-sp>24){rect(b,sp+5,top+9,edgeX-sp-12,bottom-top-18,14);
    for(let y=top+15;y<bottom-12;y+=3)for(let x=sp+8;x<edgeX-8;x+=3)if(hash(x,y,8)>.8)px(b,x,y,17);
    if(edgeX-sp>48){rect(b,sp+(edgeX-sp)*.46,top+50,(edgeX-sp)*.30,80,7)}
   }
 }else{
   paper(b,Math.min(sp-3,edgeX),sp,top,bottom,-1,1);
   line(b,edgeX,top,edgeX,bottom,12,2);
 }
 // Fabric spine and visible page edges, continuous from closed to opened.
 line(b,sp,16,sp,298,13,1);
 return b
}
// Transparent page turn overlay; curved edge grows then retreats. Static spread stays behind.
function turn(k){
 const b=B(),t=k/(N-1),sp=128;if(k===N-1)return b;
 const theta=t*Math.PI,p=Math.cos(theta),x=Math.round(sp+p*118),lift=Math.round(11*Math.sin(theta));
 if(Math.abs(x-sp)<3){line(b,sp,13-lift,sp,298+lift,12,2);return b}
 paper(b,Math.min(sp,x),Math.max(sp,x),13-lift,298+lift,p>=0?1:-1,1);
 const lo=Math.min(sp,x),hi=Math.max(sp,x),w=hi-lo;
 for(let y=17;y<291;y++){let dx=Math.round(Math.sin((y-17)/274*Math.PI)*4*Math.sin(theta));px(b,p>=0?hi-dx:lo+dx,y,12)}
 if(w>26){let cx=Math.round((lo+hi)/2);for(let y of [65,76,87,98,190,201,212])line(b,cx-w*.22,y,cx+w*.22,y,23,1)}
 return b
}
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64(a){let s='';for(let i=0;i<a.length;i+=3){const v=a[i]<<16|(a[i+1]||0)<<8|(a[i+2]||0);s+=ABC[v>>18]+ABC[v>>12&63]+(i+1<a.length?ABC[v>>6&63]:'=')+(i+2<a.length?ABC[v&63]:'=')}return s}
function pack(a){const out=[];for(let i=0;i<a.length;){let v=a[i],n=1;while(n<255&&a[i+n]===v)n++;out.push(n,v);i+=n}return b64(out)}
function build(){return {w:W,h:H,palette,spread:pack(base),opening:Array.from({length:N},(_,i)=>pack(opening(i))),turn:Array.from({length:N},(_,i)=>pack(turn(i)))}}
if(typeof module!=='undefined')module.exports={build,spread,opening,turn,palette,W,H,N};
if(typeof require!=='undefined'&&require.main===module)process.stdout.write('window.YFDXBookArt37='+JSON.stringify(build())+';\n');
