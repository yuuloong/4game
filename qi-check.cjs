// Run with node qi-check.cjs from the preview directory.
const a=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const html=fs.readFileSync('qi-q1.html','utf8'),src=fs.readFileSync('qi-core-q1.js','utf8');
const ctx=vm.createContext({document:{documentElement:{style:{setProperty(){}}}}});
vm.runInContext(src+';globalThis.q=Qi',ctx);
vm.runInContext(html.match(/<script>\s*(\/\* 一斧登仙 · P1a[\s\S]*?)<\/script>/)[1],ctx);
const q=ctx.q,m=ctx.YFDXSkills.migrate;
const dist={},types=['金木水火土','金木水火','金木水','金木','金','雷'];
for(let j=0;j<10000;j++){
 let first=true;const r=q.roll(()=>{if(first){first=false;return (j+.5)/10000}return Math.random()});a.ok(q.valid(r));let g=q.traits(r).grade;dist[g]=(dist[g]||0)+1
}
a.deepEqual(Object.values(dist),[3500,3000,2000,1000,400,100]);
for(const [i,root] of types.entries()){
 const s={realm:1,root,cult:0,qiLayer:1};
 for(let k=0;k<50;k++)q.add(s,1);
 a.equal(s.cult*100+s.qiPart,50*[100,108,116,125,140,140][i]);
 a.equal(q.scale(s,{attack:100,hp:100,def:100}).attack,[112,109,106,103,100,100][i]);
 a.equal(q.traits(root).chance,[50,55,60,70,85,85][i]);
 let x=s;
 for(let j=1;j<=13;j++){
  a.equal(x.qiLayer,j);a.equal(q.promote(x),null);q.add(x,9999);a.equal(x.cult,q.needs[j-1]);a.equal(q.add(x,1),0);
  x=q.promote(x);if(j<13){a.equal(x.cult,0);a.equal(x.root,root)}
 }
 a.equal(x,null)
}
for(let realm=0;realm<=16;realm++){
 const s={realm,cult:15,road:{clear:30},tower:{best:40,tokens:186},gear:[{s:0,id:2},null,null,null,null,null,null,{s:7,id:3,name:'旧拳谱',chapter:0}],bag:[{s:7,id:4,name:'旧书',chapter:2},{s:2,id:1}],pending:[],gongfa:{owned:{iron:2},passive:['iron']}};
 const x=q.prepare(m(s));a.equal(JSON.stringify(x),JSON.stringify(q.prepare(m(x))));
 a.equal(x.tower.tokens,186);a.equal(x.gear[0].id,2);a.equal(x.bag[0].id,1);a.equal(x.gongfa.archive.length,2);a.equal(x.gongfa.owned.iron,2);a.equal(x.gongfa.owned.fist,0);a.equal(x.realm,realm);
 if(realm>=1&&realm<=4)a.equal(x.qiLayer,1+(realm-1)*4);
}
console.log(dist,'17 legacy stages, gear archive, skills, tower and 13 layers OK')
