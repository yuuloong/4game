/* 一斧登仙 · P1a 功法战斗内核
 * No DOM, storage or timers. UI consumes events then requests next action.
 * Browser: window.YFDXSkills; Node: require('./skill-combat.js').
 */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.YFDXSkills=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const stages=Object.freeze(['入门','小成','大成','圆满']);
  const slots=Object.freeze([[1,1],[1,2],[2,2],[2,3],[3,3]].map(Object.freeze));
  const freezeDef=x=>Object.freeze({...x,weaponTypes:Object.freeze(x.weaponTypes||[]),values:Object.freeze(x.values)});
  const skills=Object.freeze({
    fist:freezeDef({name:'崩山拳',type:'active',realm:0,cd:4,values:[1.8,2.1,2.4,2.6]}),
    spring:freezeDef({name:'回春诀',type:'active',realm:0,cd:5,values:[.15,.20,.25,.30]}),
    break:freezeDef({name:'破甲诀',type:'active',realm:0,cd:5,values:[1.3,1.4,1.5,1.6]}),
    breath:freezeDef({name:'观息术',type:'passive',realm:0,values:[.25,.35,.45,.45]}),
    iron:freezeDef({name:'铁布衫',type:'passive',realm:0,values:[.10,.15,.20,.25]}),
    step:freezeDef({name:'游身步',type:'passive',realm:0,values:[.50,.60,.70,.70]})
  });
  function normalize(config={}){
    const realm=Number.isInteger(config.realm)?Math.max(0,Math.min(4,config.realm)):0;
    const owned=Object.create(null);
    for(const [id,rank] of Object.entries(config.owned||{}))
      if(Object.prototype.hasOwnProperty.call(skills,id)&&Number.isInteger(rank)&&rank>=0&&rank<=3)owned[id]=rank;
    const allowed=(list,type,max)=>[...new Set(Array.isArray(list)?list:[])].filter(id=>{
      const s=Object.prototype.hasOwnProperty.call(owned,id)&&skills[id];
      return s&&s.type===type&&s.realm<=realm&&(!s.weaponTypes.length||s.weaponTypes.includes(config.weaponType));
    }).slice(0,max);
    return {realm,owned,active:allowed(config.active,'active',slots[realm][0]),passive:allowed(config.passive,'passive',slots[realm][1]),auto:realm>=1&&config.auto===true};
  }
  function describe(id,rank){
    const s=skills[id]; if(!s||!Number.isInteger(rank)||rank<0||rank>3)return '';
    const pct=Math.round(s.values[rank]*100),full=rank===3;
    switch(id){
      case 'fist':return '造成'+pct+'%攻击伤害'+(full?'；20%概率击晕一次行动':'');
      case 'spring':return '恢复'+pct+'%最大生命'+(full?'；解除一个负面状态':'');
      case 'break':return '造成'+pct+'%攻击伤害；降防'+[20,25,30,35][rank]+'%，持续'+(full?4:3)+'回合';
      case 'breath':return '每'+(full?2:3)+'次普攻后，下次普攻增伤'+pct+'%';
      case 'iron':return '开战获得'+pct+'%最大生命护盾'+(full?'；破盾后下次受击减伤30%':'');
      case 'step':return '每受击3次后，下次受击减伤'+pct+'%'+(full?'，反击造成50%攻击伤害':'');
    }
  }
  // One encounter = one enemy wave in ordinary adventure. For future tower,
  // runtime carries cooldown/counters/shield across waves when provided.
  function* encounter(p,idx,stage,foes,initial=p.h,rng=Math.random,config={},prior=null){
    if(!Array.isArray(foes)||!foes[idx])throw new RangeError('unknown enemy');
    if(!Number.isFinite(initial)||initial<=0||initial>p.h)throw new RangeError('invalid initial health');
    const kit=normalize(config),enabled=kit.active.length+kit.passive.length>0;
    const [name,a,h,d,s]=foes[idx],events=[];
    const rank=id=>kit.owned[id],has=id=>kit.passive.includes(id);
    const runtime={cd:Object.fromEntries(kit.active.map(id=>[id,Math.max(0,Math.floor(prior?.cd?.[id]||0))])),
      breath:has('breath')?Math.max(0,Math.floor(prior?.breath||0)):0,
      steps:has('step')?Math.max(0,Math.floor(prior?.steps||0)):0,
      barrier:has('iron')?(prior?Math.max(0,Math.floor(prior.barrier||0)):Math.max(1,Math.round(p.h*skills.iron.values[rank('iron')]))):0,
      guard:has('iron')&&rank('iron')===3&&prior?.guard===true};
    let hp=initial,ep=h,stun=false,lost=false,action=0,landed=false,round=0,armorTurns=0,armorRatio=0;
    let legacyShield=false,cursor=0;
    const chance=n=>n>0&&rng()*100<n;
    const hit=(atk,def,m=1)=>Math.max(1,Math.round(atk*m*100/(100+def)));
    const emit=(hero,label,dmg=0,heal=0,sub='',fast=false)=>{
      const e={hero,label,dmg,heal,sub,fast,hp,ep,round};
      if(enabled)e.shield=runtime.barrier;
      events.push(e);
    };
    function* flush(){if(cursor<events.length){const batch=events.slice(cursor);cursor=events.length;yield {kind:'events',events:batch}}}
    const add=(sub,x)=>sub?sub+' · '+x:x;
    function take(raw,sub='',isAttack=true){
      let counter=false;
      if(runtime.guard){raw=Math.max(1,Math.round(raw*.7));runtime.guard=false;sub=add(sub,'铁布衫·减伤')}
      if(isAttack&&has('step')){
        if(runtime.steps>=3){runtime.steps=0;raw=Math.max(1,Math.round(raw*(1-skills.step.values[rank('step')])));sub=add(sub,'游身步');counter=rank('step')===3}
        else runtime.steps++;
      }
      if(runtime.barrier>0){
        const used=Math.min(runtime.barrier,raw);runtime.barrier-=used;raw-=used;sub=add(sub,'护盾吸收'+used);
        if(!runtime.barrier&&rank('iron')===3)runtime.guard=true;
      }
      const diff=Math.min(hp,raw);hp-=diff;return {diff,sub,counter};
    }
    // Only direct actions may trigger equipment follow-ups; fast effects never
    // recursively cause a counter, combo, stun or further damage reflection.
    function strike(hero,m=1,tag='',fast=false,skillId=''){
      if(hp<=0||ep<=0)return;
      const evade=hero?(idx===0&&stage>1?5:idx===6?12:0):p.evade;
      let breath=false;
      if(hero&&!fast&&!skillId&&has('breath')){
        if(runtime.breath>=(rank('breath')===3?2:3)){runtime.breath=0;m*=1+skills.breath.values[rank('breath')];breath=true}
        else runtime.breath++;
      }
      if(chance(evade)){emit(hero,'闪避',0,0,tag,fast);return}
      const crit=!fast&&(hero?chance(p.crit):idx===14&&!landed||chance(idx===4?8:idx===9?15:0));
      if(crit)m*=1.5;
      let diff,heal=0,sub=breath?'观息术':'',counter=false;
      if(hero){
        diff=Math.min(ep,hit(p.a,d*(armorTurns>0?1-armorRatio:1),m));ep-=diff;
        if(p.blood&&hp<p.h){heal=Math.min(p.h-hp,Math.ceil(diff*p.blood/100));hp+=heal}
        if(!fast&&ep>0&&chance(p.daze)){stun=true;sub=add(sub,'击晕')}
        if(skillId==='fist'&&rank('fist')===3&&ep>0&&!stun&&chance(20)){stun=true;sub=add(sub,'击晕')}
        if(skillId==='break'&&ep>0){armorRatio=[.20,.25,.30,.35][rank('break')];armorTurns=rank('break')===3?4:3;sub=add(sub,'破甲'+Math.round(armorRatio*100)+'%')}
      }else{
        landed=true;
        if(idx===10&&ep<h*.5||idx===17&&ep<h*.3||idx===16&&ep<h*.4){m*=(idx===10?1.2:idx===16?1.25:1.15);sub='狂暴'}
        const out=take(hit(a,p.d,m),sub,true);diff=out.diff;sub=out.sub;counter=out.counter;
        if(idx===17&&action%3===0&&!fast&&!lost&&chance(15)){lost=true;sub='击晕'+(sub?' · '+sub:'')}
      }
      emit(hero,(crit?'暴击':'')+tag,diff,heal,sub,fast);
      // Skill counter uses raw damage formula with armor, but never procs
      // equipment blood/crit/daze, nor monster reflection/counter.
      if(counter&&hp>0&&ep>0){const n=Math.min(ep,hit(p.a,d*(armorTurns>0?1-armorRatio:1),.5));ep-=n;emit(true,'游身反击',n,0,'',true)}
      if(fast||!ep||!hp)return;
      if(hero){
        if(idx===11&&chance(20)){
          const reflected=take(Math.ceil(diff*.15),'',false);emit(false,'反伤',reflected.diff,0,reflected.sub,true)
        }else if(chance(idx===7?12:idx===13?25:0)&&!stun)strike(false,.5,'反击',true);
        if(!skillId&&chance(p.extra))strike(true,1,'连击',true)
      }else{
        if(!lost&&chance(p.riposte))strike(true,.65,'反击',true);
        if(idx===12&&action%3===0||idx===2&&chance(10))strike(false,.5,'连击',true)
      }
    }
    const cool=used=>{for(const id of kit.active)if(id!==used&&runtime.cd[id]>0)runtime.cd[id]--};
    const ready=()=>kit.active.filter(id=>runtime.cd[id]===0);
    function autoChoice(ids){
      if(ids.includes('spring')&&hp<=p.h*.6)return 'spring';
      return ids.find(id=>id!=='spring')||'normal';
    }
    if(enabled)yield {kind:'start',hp,ep,shield:runtime.barrier,cd:{...runtime.cd}};
    while(hp&&ep&&round<30){
      round++;
      const first=p.s>=s+(idx===1&&round===1?10:0);
      for(const hero of [first,!first]){
        if(!hp||!ep)break;
        if(hero){
          if(lost){
            // A mastered healing art may explicitly cleanse the existing
            // one-action stun. It consumes the stunned action, not a bonus turn.
            const canCleanse=kit.active.includes('spring')&&rank('spring')===3&&runtime.cd.spring===0;
            let cleanse=false;
            if(canCleanse){
              if(kit.auto)cleanse=true;
              else{
                let selected;
                do {selected=yield {kind:'choice',round,hp,maxHp:p.h,ep,shield:runtime.barrier,options:['normal','spring'],cooldowns:{...runtime.cd},status:'眩晕'};}
                while(selected!=='normal'&&selected!=='spring');
                cleanse=selected==='spring';
              }
            }
            lost=false;legacyShield=true;
            if(cleanse){
              runtime.cd.spring=skills.spring.cd;
              const heal=Math.min(p.h-hp,Math.round(p.h*skills.spring.values[3]));hp+=heal;
              emit(true,'回春诀',0,heal,'解除眩晕');cool('spring');
              legacyShield=false;
            }else{emit(true,'眩晕');cool('')}
          }else{
            const available=ready();
            let selected='normal';
            if(available.length){
              if(kit.auto)selected=autoChoice(available);
              else do {
                selected=yield {kind:'choice',round,hp,maxHp:p.h,ep,shield:runtime.barrier,options:['normal',...available],cooldowns:{...runtime.cd}};
              }while(selected!=='normal'&&!available.includes(selected));
            }
            if(selected==='normal'){strike(true);if(legacyShield){lost=false;legacyShield=false}}
            else{
              runtime.cd[selected]=skills[selected].cd;
              if(selected==='spring'){
                const heal=Math.min(p.h-hp,Math.round(p.h*skills.spring.values[rank('spring')]));hp+=heal;
                // Stun cleansing is handled in the explicit stunned-action branch above.
                // No negative status is invented when there is nothing to cleanse.
                emit(true,'回春诀',0,heal);
              }else strike(true,skills[selected].values[rank(selected)],skills[selected].name,false,selected);
              if(legacyShield){lost=false;legacyShield=false}
            }
            cool(selected);
          }
        }else{
          if(stun){stun=false;emit(false,'眩晕')}
          else{
            action++;
            if(idx===15&&action%3===2)emit(false,'蓄力');
            else if(action%3===0&&[8,15,17].includes(idx))strike(false,idx===8?1.3:idx===15?1.8:1.5,idx===15?'冲撞':'重击');
            else strike(false,idx===3&&action===1?1.1:1,idx===17&&action%3===2?'抬掌':'');
          }
          if(armorTurns>0)armorTurns--;
        }
        yield* flush();
      }
    }
    const result={hp,ep,won:ep===0,events,round};
    if(enabled)result.runtime={...runtime,cd:{...runtime.cd}};
    return result;
  }

  // Migration preserves every retired item (including duplicate and high-realm
  // manuals) verbatim in an archive. Only the three verified mortal names
  // grant skills; unknown/legacy forms remain available for later compensation.
  function migrate(save){
    if(!save||!Array.isArray(save.gear)||save.gear.length!==8||!Array.isArray(save.bag))throw new TypeError('invalid save');
    const old=save.gongfa&&typeof save.gongfa==='object'?save.gongfa:{};
    const realm=Math.min(4,Math.max(0,Math.ceil((Number.isInteger(save.realm)?save.realm:0)/4)));
    const kit=normalize({...old,realm});
    const archive=Array.isArray(old.archive)?old.archive.filter(x=>x&&x.s===7&&Number.isSafeInteger(x.id)&&x.id>0).map(x=>({...x})): [];
    const ids=new Set(archive.map(x=>x.id));
    const known=Object.freeze({'竹简':'breath','旧拳谱':'fist','采药图':'spring'});
    const convert=(i,worn=false)=>{
      if(!i||i.s!==7)return;
      if(!ids.has(i.id)){archive.push({...i});ids.add(i.id)}
      const id=i.chapter===0&&Object.prototype.hasOwnProperty.call(known,i.name)?known[i.name]:null;
      if(!id)return;
      if(!Object.prototype.hasOwnProperty.call(kit.owned,id))kit.owned[id]=0;
      if(worn){const list=kit[skills[id].type];if(!list.includes(id)&&list.length<slots[realm][skills[id].type==='active'?0:1])list.push(id)}
    };
    convert(save.gear[7],true);
    for(const i of save.bag)convert(i);
    const pending=Array.isArray(save.pending)?save.pending:[];
    for(const i of pending)convert(i);
    const gear=save.gear.slice();gear[7]=null;
    return {...save,gear,bag:save.bag.filter(i=>i.s!==7),pending:pending.filter(i=>i.s!==7),
      gongfa:{...normalize({...kit,realm}),archive}};
  }
  return Object.freeze({skills,stages,slots,normalize,describe,encounter,migrate});
});
