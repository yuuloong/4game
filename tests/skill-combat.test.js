/* Run: node tests/skill-combat.test.js */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const api=require('../skill-combat.js');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const foeSource=html.match(/const foes=\[\[.*?\]\],stages=.*?;/s)[0];
const foes=new Function(foeSource+'return foes')();
const original=html.slice(html.indexOf('function encounter('),html.indexOf('function settleStage('));
const legacy=new Function('foes',original+'return encounter')(foes);
let checks=0;
function ok(x,msg){assert.ok(x,msg);checks++}
function equal(x,y,msg){assert.deepEqual(x,y,msg);checks++}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const profiles=[
 {a:22,h:90,d:12,s:35,crit:0,blood:0,evade:0,extra:0,riposte:0,daze:0},
 {a:75,h:410,d:65,s:76,crit:18,blood:12,evade:15,extra:18,riposte:12,daze:9},
 {a:180,h:900,d:115,s:22,crit:50,blood:30,evade:35,extra:35,riposte:35,daze:20}
];
function run(gen,select=()=> 'normal'){
 let r=gen.next(),choices=[],batches=[],guard=0;
 while(!r.done){
   if(++guard>500)throw Error('generator stalled');
   if(r.value.kind==='choice'){choices.push(r.value);r=gen.next(select(r.value))}
   else {if(r.value.kind==='events')batches.push(...r.value.events);r=gen.next()}
 }
 equal(batches,r.value.events,'stream agrees with result');
 return {...r.value,choices};
}
for(const p of profiles)for(let idx=0;idx<18;idx++)for(let seed=1;seed<=20;seed++){
 const stage=seed%30+1, initial=Math.floor(p.h*(seed%3===0?.55:1));
 const a=legacy(p,idx,stage,initial,rng(seed)),b=run(api.encounter(p,idx,stage,foes,initial,rng(seed)));
 delete b.choices;equal(b,a,'legacy parity '+idx+' '+seed);
}
const p={a:100,h:1000,d:0,s:100,crit:0,blood:0,evade:0,extra:0,riposte:0,daze:0};
const dummy=Array.from({length:18},()=>['木桩',10,100000,0,1,'']);
const cfg=(id,rank,realm=0,auto=false)=>({owned:{[id]:rank},active:api.skills[id].type==='active'?[id]:[],passive:api.skills[id].type==='passive'?[id]:[],realm,auto});
const zero=()=>.99;
for(const [id,def] of Object.entries(api.skills))for(let rank=0;rank<4;rank++){
 const r=run(api.encounter(p,0,1,dummy,600,zero,cfg(id,rank)),q=>q.options.includes(id)?id:'normal');
 ok(r.round===30,id+' 30-round cap');ok(r.hp>=0&&r.hp<=p.h,id+' hp bounds');
 ok(api.describe(id,rank).length>5,id+' description');
 if(def.type==='active')ok(r.events.some(x=>x.label.includes(def.name)),id+' cast');
}
let r=run(api.encounter(p,0,1,dummy,p.h,zero,cfg('fist',0)),()=> 'fist');
equal(r.events.filter(e=>e.label==='崩山拳').slice(0,3).map(e=>[e.round,e.dmg]),[[1,180],[6,180],[11,180]],'cooldown counts four further turns');
equal(r.events.filter(e=>e.hero&&e.round===1).length,1,'replaces normal');
r=run(api.encounter(p,0,1,dummy,500,zero,cfg('spring',3)),()=> 'spring');
equal(r.events[0].heal,300,'heal max HP');
r=run(api.encounter(p,0,1,dummy,1000,zero,cfg('spring',3)),()=> 'spring');
equal(r.events[0].heal,0,'no overheal');
r=run(api.encounter(p,0,1,dummy,1000,zero,cfg('breath',3)));
equal(r.events.filter(e=>e.hero).slice(0,5).map(e=>e.dmg),[100,100,145,100,100],'breath full rank');
r=run(api.encounter(p,0,1,dummy,1000,zero,cfg('step',3)));
equal(r.events.filter(e=>!e.hero).slice(0,4).map(e=>e.dmg),[10,10,10,3],'step fourth hit');
ok(r.events.some(e=>e.label==='游身反击'&&e.dmg===50),'step counter');
r=run(api.encounter(p,0,1,dummy,1000,zero,cfg('iron',3)));
equal(r.events.filter(e=>!e.hero).slice(24,27).map(e=>e.dmg),[0,7,10],'shield breaks then guard');
const armor=dummy.map(x=>[...x]);armor[0][3]=100;
r=run(api.encounter(p,0,1,armor,1000,zero,cfg('break',3)),()=> 'break');
equal(r.events.filter(e=>e.hero).slice(0,6).map(e=>e.dmg),[80,61,61,61,50,50],'armor lasts four enemy turns');
r=run(api.encounter(p,0,1,dummy,1000,()=>0,cfg('fist',3)),()=> 'fist');
ok(r.events.some(e=>!e.hero&&e.label==='眩晕'&&e.round===1),'fist stun');
const manual=api.encounter(p,0,1,dummy,1000,zero,cfg('fist',0));manual.next();let q=manual.next();
equal(q.value.kind,'choice');const invalid=manual.next('missing');
equal(invalid.value,q.value,'invalid action waits at identical decision');
const passed=manual.next('normal');equal(passed.value.events[0].dmg,100,'skip is normal attack');
const auto=run(api.encounter(p,0,1,dummy,1000,zero,cfg('fist',0,1,true)));
equal(auto.choices.length,0,'auto unlock');ok(auto.events.some(e=>e.label==='崩山拳'),'auto cast');
ok(!api.normalize(cfg('fist',0,0,true)).auto,'mortal auto locked');
const norm=api.normalize({realm:0,owned:{fist:0,break:1,breath:0,iron:3,bogus:0,spring:4},active:['fist','break','fist'],passive:['iron','breath'],auto:true});
equal(norm.active,['fist']);equal(norm.passive,['iron']);ok(!Object.hasOwn(norm.owned,'bogus')&&!Object.hasOwn(norm.owned,'spring'),'invalid ranks and unknown IDs filtered');
const carried=run(api.encounter(p,0,1,dummy,1000,zero,cfg('iron',3),{barrier:0,guard:false}));
equal(carried.events.filter(e=>!e.hero)[0].dmg,10,'carry does not refill shield');
const boss=dummy.map(x=>[...x]);boss[17][1]=20;
const slow={...p,s:0};
let clean=run(api.encounter(slow,17,1,boss,600,()=>0,cfg('spring',3)),q=>q.status==='眩晕'?'spring':'normal');
ok(clean.events.some(e=>e.label==='回春诀'&&e.sub==='解除眩晕'),'mastered heal can cleanse stun');
clean=run(api.encounter(slow,17,1,boss,600,()=>0,cfg('spring',2)),q=>'normal');
ok(clean.events.some(e=>e.hero&&e.label==='眩晕'),'non-mastered heal cannot cleanse');

const oldGear=(id,name,chapter=0)=>({id,s:7,name,chapter,lv:3,q:2,form:0,a:6,h:12,d:3,aff:[],locked:true});
const worn=oldGear(1,'旧拳谱'),dupe=oldGear(2,'旧拳谱'),book=oldGear(3,'竹简'),high=oldGear(4,'引气诀',1),pending=oldGear(5,'采药图');
const physical={id:6,s:0,name:'旧铁斧',chapter:0,lv:1,q:0,form:0,a:9,h:1,d:0,aff:[],locked:false};
const oldSave={v:1,realm:0,gear:[physical,null,null,null,null,null,null,worn],bag:[dupe,book,high],pending:[pending],stones:100,uid:6,road:{clear:8}};
const migrated=api.migrate(oldSave);
equal(migrated.gear[0],physical,'physical gear unchanged');
equal(migrated.gear[7],null,'retired slot cleared');
equal(migrated.bag,[]);equal(migrated.pending,[]);
equal(migrated.gongfa.archive,[worn,dupe,book,high,pending],'preserve all retired originals');
equal(Object.keys(migrated.gongfa.owned).sort(),['breath','fist','spring']);
equal(migrated.gongfa.active,['fist'],'worn manual becomes equipped skill');
equal(migrated.stones,100);equal(migrated.road,oldSave.road);
equal(api.migrate(migrated),migrated,'idempotent');
equal(oldSave.gear[7],worn,'original object untouched');
const newSave=api.migrate({realm:0,gear:Array(8).fill(null),bag:[],pending:[]});
equal(Object.keys(newSave.gongfa.owned),[],'new saves not granted unearned skills');
console.log('PASS: '+checks+' assertions; 1080 legacy seeded encounters; all 24 skill stages');
