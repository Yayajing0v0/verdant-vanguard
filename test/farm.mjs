import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

// v1.4 regression: hero 150 HP + 25% triple shot, unified 8s squad respawn,
// scene towers, level select / second level, slime split, dancer boss, cabbage splash+stun.
const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
const clearTutorial = `(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run; d.state.settings.tutorialSeen=true; r.tutorialStep=0; r.prepTimer=99999; document.getElementById('coach').classList.add('hidden'); return true; })()`;

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(320);

  // ---------- 1. data-level v1.4 assertions ----------
  const data = await ev(`(() => {
    const D=window.VGData;
    const respawns={};
    ['nut','bokchoy'].forEach(function(type){
      respawns[type]=[];
      if(type==='nut') { ['rapid','fire','shroom','melon','gold','solar','iron','spiky'].forEach(function(){ }); }
      for(let tier=1;tier<=3;tier++){
        const branches = tier===1?[null]:D.TOWERS[type].branches.map(b=>b.id);
        branches.forEach(function(b){ respawns[type].push(D.getTowerStats(type,b,tier).guardRespawn); });
      }
    });
    return {
      cards: D.LEVEL_CARDS,
      hero: { hp: D.HERO.maxHp, chance: D.HERO.tripleChance, count: D.HERO.tripleCount },
      respawns: respawns,
      enemies: Object.keys(D.ENEMIES),
      hp: Object.fromEntries(Object.keys(D.ENEMIES).map(k=>[k,D.ENEMIES[k].hp])),
      cherry: D.SKILLS.cherry.damage,
      sceneSlots: D.LEVELS.farm.slots.filter(s=>s.scene).map(s=>({type:s.sceneType,x:s.x,y:s.y,slot:D.LEVELS.farm.slots.indexOf(s)})),
      slime: D.ENEMIES.slime, slimelet: D.ENEMIES.slimelet, dancer: D.ENEMIES.dancer,
      costs: { bok: D.TOWERS.bokchoy.branches[0].levels.map(l=>l.cost), cab: D.TOWERS.cabbage.branches[0].levels.map(l=>l.cost) },
      scene: [D.getTowerStats('bokchoy',null,1), D.getTowerStats('bokchoy','path',2), D.getTowerStats('bokchoy','path',3),
              D.getTowerStats('cabbage',null,1), D.getTowerStats('cabbage','path',2), D.getTowerStats('cabbage','path',3)]
    };
  })()`);
  console.log('v14 data', JSON.stringify({cards: data.cards, hero: data.hero, respawns: data.respawns, enemies: data.enemies}));
  assert.equal(data.cards.length, 2);
  assert.equal(data.cards[1].id, 'farm');
  assert.equal(data.cards[1].totalWaves, 12);
  assert.equal(data.cards[1].buildable, 12);
  assert.equal(data.cards[1].scene, 2);
  assert.deepEqual(data.hero, { hp: 150, chance: 0.25, count: 3 });
  assert.ok(Object.values(data.respawns).flat().length >= 8);
  assert.ok(Object.values(data.respawns).flat().every(v => v === 8), 'every guard respawn should be 8s');
  assert.ok(data.enemies.includes('slime') && data.enemies.includes('slimelet') && data.enemies.includes('dancer'));
  assert.equal(data.enemies.length, 11);
  assert.equal(data.slime.hp, 200); assert.equal(data.slime.speed, 50); assert.equal(data.slime.leak, 3); assert.equal(data.slime.gold, 8);
  assert.equal(data.slimelet.hp, 100); assert.equal(data.slimelet.speed, 80); assert.equal(data.slimelet.leak, 1); assert.equal(data.slimelet.gold, 8); assert.deepEqual(data.slimelet.melee, { damage: 20, interval: 1.0 });
  assert.deepEqual(data.slimelet.deathBlast, { radius: 52, damage: 20, trueDamage: true });
  assert.deepEqual(data.hp, { basic:80, cone:150, runner:100, bucket:300, balloon:100, allstar:500, imp:60, boss:5200, slime:200, slimelet:100, dancer:6000 });
  assert.equal(data.cherry, 200);
  assert.equal(data.dancer.hp, 6000); assert.equal(data.dancer.speed, 22); assert.equal(data.dancer.armor, 6); assert.equal(data.dancer.gold, 120); assert.equal(data.dancer.leak, 30);
  assert.deepEqual(data.dancer.melee, { damage: 38, interval: 0.9 });
  assert.equal(data.dancer.danceInterval, 6); assert.equal(data.dancer.dancePause, 1);
  assert.deepEqual(data.dancer.danceSummons, [{ type:'allstar', count:3 }, { type:'slime', count:3 }]);
  assert.deepEqual(data.sceneSlots, [{type:'bokchoy',x:1000,y:345,slot:12},{type:'cabbage',x:312,y:362,slot:13}]);
  assert.deepEqual([data.scene[0].guardMaxHp, data.scene[0].guardDamage, data.scene[0].guardInterval, data.scene[0].guardArmor, data.scene[0].range], [50,4,0.6,0,135]);
  assert.deepEqual([data.scene[1].guardMaxHp, data.scene[1].guardDamage, data.scene[1].guardInterval, data.scene[1].guardArmor, data.scene[1].comboChance], [80,6,0.5,2,0]);
  assert.deepEqual([data.scene[2].guardMaxHp, data.scene[2].guardDamage, data.scene[2].guardInterval, data.scene[2].guardArmor, data.scene[2].comboChance], [120,9,0.5,2,0.4]);
  assert.deepEqual([data.scene[3].range, data.scene[3].damage, data.scene[3].interval, data.scene[3].splash], [200,40,2,60]);
  assert.deepEqual([data.scene[4].range, data.scene[4].damage, data.scene[4].interval, data.scene[4].splash], [225,65,2,70]);
  assert.deepEqual([data.scene[5].range, data.scene[5].damage, data.scene[5].interval, data.scene[5].splash, data.scene[5].bigChance, data.scene[5].bigDamage, data.scene[5].bigStun], [250,90,2,80,0.2,100,0.5]);
  assert.deepEqual(data.costs, { bok: [160,260], cab: [200,300] });

  // ---------- 2. Level select UI, then start level 2 via a real click ----------
  await ev(`document.getElementById('btn-levels').click()`); await sleep(220);
  const modal = await ev(`(() => { const p=document.getElementById('modal-card'); return {kind:window.__VERDANT_DEBUG__.state.modal&&window.__VERDANT_DEBUG__.state.modal.kind, cards:Array.from(p.querySelectorAll('[data-level]')).map(b=>({level:b.getAttribute('data-level'), text:b.innerText.replace(/\\s+/g,' '), bg:b.querySelector('.level-card-thumb').style.backgroundImage})), title:p.querySelector('.modal-title').textContent}; })()`);
  console.log('level select', JSON.stringify(modal));
  assert.equal(modal.kind, 'levels');
  assert.equal(modal.title, '选择关卡');
  assert.deepEqual(modal.cards.map(c => c.level), ['forest', 'farm']);
  assert.ok(modal.cards[1].text.includes('金穗农庄') && modal.cards[1].text.includes('新关卡'));
  assert.ok(modal.cards[1].bg.includes('13-farm-gameplay.png'));
  await session.screenshot('screenshots/level-select.png');
  await ev(`document.querySelector('[data-level="farm"]').click()`); await sleep(420);
  const started = await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData; return {mode:d.state.mode, level:d.state.level, levelId:r.levelId, map:D.MAP_META.name, waves:D.WAVES.length, hud:document.getElementById('hud-wave').textContent, heroHp:r.hero.hp, heroMax:r.hero.maxHp, buildable:D.SLOTS.filter(s=>!s.scene).length, scene:D.SLOTS.filter(s=>s.scene).map(s=>s.sceneType), towers:r.towers.map(t=>({type:t.type,slot:t.slot,fixed:t.fixed,level:t.level,guards:(t.guards||[]).length})), tutorial:r.tutorialStep}; })()`);
  console.log('farm started', JSON.stringify(started));
  assert.equal(started.mode, 'game'); assert.equal(started.level, 'farm'); assert.equal(started.levelId, 'farm');
  assert.equal(started.map, '金穗农庄'); assert.equal(started.waves, 12); assert.equal(started.hud, '第 1 / 12 波');
  assert.equal(started.heroHp, 150); assert.equal(started.heroMax, 150);
  assert.equal(started.buildable, 12); assert.deepEqual(started.scene, ['bokchoy', 'cabbage']);
  assert.deepEqual(started.towers.map(t => [t.type, t.fixed, t.level]), [['bokchoy', true, 1], ['cabbage', true, 1]]);
  assert.equal(started.towers[0].guards, 3);
  await ev(clearTutorial); await sleep(80);

  // ---------- 3. Scene tower upgrade UI: single linear upgrade, auto-close, no sell ----------
  await ev(`window.__VERDANT_DEBUG__.gold(1000)`);
  const bokSlot = await ev(`window.VGData.SLOTS[12]`);
  await session.clickLogical(bokSlot.x, bokSlot.y); await sleep(180);
  const scenePop1 = await ev(`(() => { const p=document.getElementById('popover'); const r=p.getBoundingClientRect(); return {hidden:p.classList.contains('hidden'), cls:p.className, text:p.innerText.replace(/\\s+/g,' '), opts:Array.from(p.querySelectorAll('[data-opt]')).map(b=>b.innerText.replace(/\\s+/g,' ')), sell:!!p.querySelector('.pop-sell'), width:p.offsetWidth, sub:p.querySelector('.pop-sub')?p.querySelector('.pop-sub').textContent:''}; })()`);
  console.log('bokchoy pop L1', JSON.stringify(scenePop1));
  assert.equal(scenePop1.hidden, false);
  assert.ok(scenePop1.cls.includes('is-tower'));
  assert.equal(scenePop1.opts.length, 1);
  assert.ok(scenePop1.opts[0].includes('二阶') && scenePop1.opts[0].includes('160'));
  assert.equal(scenePop1.sell, false, 'scene towers must not expose a sell button');
  assert.equal(scenePop1.sub, '场景塔');
  assert.equal(scenePop1.width, 244, 'single-option scene tower popover should use the narrow 244px width');
  assert.ok(scenePop1.cls.includes('is-narrow'));
  await ev(`document.querySelector('#popover [data-opt="0"]').click()`); await sleep(180);
  const sceneAfter1 = await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run, t=r.towers.find(t=>t.type==='bokchoy'); return {hidden:document.getElementById('popover').classList.contains('hidden'), level:t.level, branch:t.branch, gold:r.gold, hp:t.guards[0].maxHp, dmg:d.state.run.towers.find(t=>t.type==='bokchoy').guards.length?window.VGData.getTowerStats('bokchoy',t.branch,t.level).guardDamage:0, g:t.guards.map(g=>({hp:g.hp,maxHp:g.maxHp})), nextCost:window.VGData.getTowerStats('bokchoy',t.branch,t.level)&&window.VGData.TOWERS.bokchoy.branches[0].levels[1].cost}; })()`);
  console.log('bokchoy after L2', JSON.stringify(sceneAfter1));
  assert.equal(sceneAfter1.hidden, true, 'upgrade click should auto-close the popover');
  assert.equal(sceneAfter1.level, 2); assert.equal(sceneAfter1.branch, 'path'); assert.equal(sceneAfter1.gold, 840);
  assert.equal(sceneAfter1.hp, 80); assert.ok(sceneAfter1.g.every(g => g.maxHp === 80 && g.hp === 80));
  await session.clickLogical(bokSlot.x, bokSlot.y); await sleep(160);
  const scenePop2 = await ev(`(() => { const p=document.getElementById('popover'); return {hidden:p.classList.contains('hidden'), opts:Array.from(p.querySelectorAll('[data-opt]')).map(b=>b.innerText.replace(/\\s+/g,' ')), sell:!!p.querySelector('.pop-sell'), width:p.offsetWidth}; })()`);
  console.log('bokchoy pop L2', JSON.stringify(scenePop2));
  assert.equal(scenePop2.hidden, false); assert.equal(scenePop2.opts.length, 1); assert.ok(scenePop2.opts[0].includes('260') && scenePop2.opts[0].includes('三阶'));
  assert.equal(scenePop2.width, 244);
  await ev(`document.querySelector('#popover [data-opt="0"]').click()`); await sleep(180);
  const sceneAfter2 = await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run, t=r.towers.find(t=>t.type==='bokchoy'), D=window.VGData; const st=D.getTowerStats(t.type,t.branch,t.level); return {hidden:document.getElementById('popover').classList.contains('hidden'), level:t.level, gold:r.gold, st:{hp:st.guardMaxHp,dmg:st.guardDamage,interval:st.guardInterval,armor:st.guardArmor,comboChance:st.comboChance,respawn:st.guardRespawn,range:st.range}, guards:t.guards.map(g=>({hp:g.hp,maxHp:g.maxHp})), sell:d.sell(t.id), count:r.towers.length, buildScene:d.build(12,'pea',true)}; })()`);
  console.log('bokchoy after L3', JSON.stringify(sceneAfter2));
  assert.equal(sceneAfter2.hidden, true); assert.equal(sceneAfter2.level, 3); assert.equal(sceneAfter2.gold, 580);
  assert.deepEqual(sceneAfter2.st, {hp:120,dmg:9,interval:0.5,armor:2,comboChance:0.4,respawn:8,range:135});
  assert.ok(sceneAfter2.guards.every(g => g.maxHp === 120 && g.hp === 120));
  assert.equal(sceneAfter2.sell, 0); assert.equal(sceneAfter2.count, 2); assert.equal(sceneAfter2.buildScene, null);
  await session.clickLogical(bokSlot.x, bokSlot.y); await sleep(160);
  const scenePopMax = await ev(`(() => { const p=document.getElementById('popover'); return {hidden:p.classList.contains('hidden'), text:p.innerText.replace(/\\s+/g,' '), sell:!!p.querySelector('.pop-sell'), footer:!!p.querySelector('.pop-footer'), width:p.offsetWidth}; })()`);
  console.log('bokchoy max pop', JSON.stringify(scenePopMax));
  assert.equal(scenePopMax.hidden, false); assert.ok(scenePopMax.text.includes('已达最高形态')); assert.equal(scenePopMax.sell, false); assert.equal(scenePopMax.footer, false);
  assert.equal(scenePopMax.width, 228, 'final-form popover should use the 228px final width');
  await session.key('Escape', 'Escape', 27); await sleep(80);

  // Cabbage scene tower upgrades (debug, same upgradeTower path): 200 / 300, range/damage/splash/big stun.
  const cabUp = await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData, t=r.towers.find(t=>t.type==='cabbage'); d.gold(3000); const c1=D.TOWERS.cabbage.branches[0].levels[0].cost, c2=D.TOWERS.cabbage.branches[0].levels[1].cost; const ok1=d.upgrade(t.id,'path',false); const mid={level:t.level,gold:r.gold,range:D.getTowerStats(t.type,t.branch,t.level).range,damage:D.getTowerStats(t.type,t.branch,t.level).damage}; const ok2=d.upgrade(t.id,'path',false); const st=D.getTowerStats(t.type,t.branch,t.level); return {ok1,ok2,c1,c2,mid,level:t.level,gold:r.gold,st:{range:st.range,damage:st.damage,interval:st.interval,splash:st.splash,bigChance:st.bigChance,bigDamage:st.bigDamage,bigStun:st.bigStun}, sell:d.sell(t.id), fixed:t.fixed}; })()`);
  console.log('cabbage upgrades', JSON.stringify(cabUp));
  assert.equal(cabUp.ok1, true); assert.equal(cabUp.ok2, true); assert.equal(cabUp.c1, 200); assert.equal(cabUp.c2, 300);
  assert.equal(cabUp.mid.level, 2); assert.deepEqual([cabUp.mid.range, cabUp.mid.damage, cabUp.mid.gold], [225, 65, 2800]);
  assert.equal(cabUp.level, 3); assert.equal(cabUp.gold, 2500);
  assert.deepEqual(cabUp.st, {range:250,damage:90,interval:2,splash:80,bigChance:0.2,bigDamage:100,bigStun:0.5});
  assert.equal(cabUp.sell, 0, 'scene cabbage cannot be sold'); assert.equal(cabUp.fixed, true);

  // ---------- 4. Hero 150 HP and 25% triple-pea attack ----------
  await ev(`window.__VERDANT_DEBUG__.start('normal','farm')`); await sleep(350); await ev(clearTutorial); await sleep(80);
  const triple = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData, h=r.hero;
    r.prepTimer=99999; r.towers.forEach(t=>{ t.cd=999; (t.guards||[]).forEach(g=>{g.dead=true; g.respawnT=99999;}); });
    r.enemies=[]; r.projectiles=[]; r.waveStates=[]; r.waveTotal=0; r.waveResolved=0;
    h.dead=false; h.hp=h.maxHp; h.moving=false; h.target=null; h.attackCd=0; h.stunT=0; h.respawnT=0;
    const route='B';
    const hd=D.pointOnPath(route,1250); h.x=hd.x; h.y=hd.y;
    const e=d.spawn('bucket',route,1160); e.hp=e.maxHp=5000;
    const oldRandom=Math.random; let tripleProj=0, before=e.hp;
    Math.random=function(){ return 0.1; };
    d.tick(0.02);
    tripleProj=r.projectiles.filter(p=>p.hero).length;
    Math.random=oldRandom;
    d.tick(0.5);
    const after=e.hp;
    return {maxHp:r.hero.maxHp, hp:r.hero.hp, tripleChance:D.HERO.tripleChance, tripleCount:D.HERO.tripleCount, tripleProj, before, after, alive:!e.dead, eArmor:e.armor, eHp:e.hp, eMax:e.maxHp, targetBlocked:e.blocker};
  })()`);
  console.log('hero triple', JSON.stringify(triple));
  assert.equal(triple.maxHp, 150); assert.equal(triple.hp, 150);
  assert.equal(triple.tripleChance, 0.25); assert.equal(triple.tripleCount, 3);
  assert.equal(triple.tripleProj, 3, 'forced 25% roll should launch three hero projectiles');
  assert.equal(Math.round(triple.before - triple.after), 69, 'three normal peas should deal 3 × (26 − 3 armor) = 69');
  assert.equal(triple.alive, true);

  // ---------- 4b. Bok choy L3 combo: forced positive roll adds one extra normal attack ----------
  const combo = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    r.prepTimer=99999; r.enemies=[]; r.projectiles=[]; r.waveStates=[]; r.waveTotal=0; r.waveResolved=0;
    r.towers.forEach(t=>{ t.cd=999; (t.guards||[]).forEach(g=>{ g.dead=true; g.respawnT=99999; }); });
    const h=r.hero; h.dead=true; h.respawnT=99999; h.hp=0;
    const bok=r.towers.find(t=>t.type==='bokchoy');
    d.gold(3000); d.upgrade(bok.id,'path',false); d.upgrade(bok.id,'path',false);
    const g=bok.guards[0];
    bok.guards.forEach((gg,i)=>{ if(i!==0){ gg.dead=true; gg.respawnT=99999; } });
    g.dead=false; g.respawnT=0; g.hp=g.maxHp; g.cd=0; g.targetId=null; g.x=g.homeX; g.y=g.homeY;
    const near=D.nearestOnPaths(g.homeX,g.homeY);
    const e=d.spawn('bucket',near.route,near.d); e.hp=e.maxHp=1000;
    const st=D.getTowerStats(bok.type,bok.branch,bok.level);
    const before=e.hp;
    const oldRandom=Math.random; Math.random=function(){ return 0; };
    d.tick(0.05);
    Math.random=oldRandom;
    return {level:bok.level, atkDamage:st.guardDamage, comboChance:st.comboChance, guardDmg:st.guardDamage, before, after:e.hp, delta:before-e.hp, blocked:e.blocker, guardCount:bok.guards.length};
  })()`);
  console.log('bokchoy combo', JSON.stringify(combo));
  assert.equal(combo.level, 3); assert.equal(combo.atkDamage, 9); assert.equal(combo.comboChance, 0.4);
  assert.equal(combo.guardCount, 3);
  assert.equal(combo.delta, 12, 'one normal hit 9 + one forced combo hit 9 − 3 armor each = 12');
  assert.ok(typeof combo.blocked === 'string' && combo.blocked.indexOf('_0') > 0);

  // ---------- 5. Slime: death splits into two small slimes with half HP / double damage ----------
  const slime = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    r.prepTimer=99999; r.enemies=[]; r.projectiles=[]; r.waveStates=[]; r.waveTotal=0; r.waveResolved=0; r.kills=0; r.gold=1000;
    r.towers.forEach(t=>{ t.cd=999; (t.guards||[]).forEach(g=>{g.dead=true; g.respawnT=99999;}); });
    const h=r.hero; h.dead=true; h.respawnT=99999; h.hp=0;
    const e=d.spawn('slime','B',1100);
    const eid=e.id, parentD=e.d;
    const before={gold:r.gold, total:r.waveTotal, resolved:r.waveResolved};
    const killed=d.hurt(eid,999999);
    const kids=r.enemies.filter(x=>!x.dead && x.type==='slimelet');
    return {killed, parentDead:e.dead, kids:kids.length, child:kids.map(k=>({hp:k.hp,maxHp:k.maxHp,melee:k.meleeDmg,gold:k.goldValue,leak:k.leakValue,speed:D.ENEMIES[k.type].speed,armor:k.armor,d:k.d})), parentD, before, after:{gold:r.gold,total:r.waveTotal,resolved:r.waveResolved,kills:r.kills}, deadCount:r.enemies.filter(x=>x.dead).length};
  })()`);
  console.log('slime split', JSON.stringify(slime));
  assert.equal(slime.killed > 0, true); assert.equal(slime.parentDead, true); assert.equal(slime.kids, 2);
  for (const k of slime.child) {
    assert.equal(k.hp, 100); assert.equal(k.maxHp, 100); assert.equal(k.melee, 20); assert.equal(k.gold, 8); assert.equal(k.leak, 1); assert.equal(k.speed, 80); assert.equal(k.armor, 0);
  }
  assert.equal(slime.after.gold, slime.before.gold + 8, 'killing the parent slime should pay 8 gold');
  assert.equal(slime.after.total, slime.before.total + 2, 'two summoned slimelets must be added to the tracked count');
  assert.equal(slime.after.kills, 1);

  // ---------- 5b. Small slime death blast: 20 true damage to nearby guard + hero (ignores armor) ----------
  const blast = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    r.prepTimer=99999; r.enemies=[]; r.projectiles=[]; r.waveStates=[]; r.waveTotal=0; r.waveResolved=0; r.kills=0;
    r.towers.forEach(t=>{ t.cd=999; (t.guards||[]).forEach(g=>{ g.dead=true; g.respawnT=99999; }); });
    const bok=r.towers.find(t=>t.type==='bokchoy');
    const g=bok.guards[0];
    const st=D.getTowerStats(bok.type,bok.branch,bok.level);
    const e=d.spawn('slimelet','B',1150);
    const h=r.hero;
    h.dead=false; h.hp=h.maxHp=150; h.respawnT=0; h.moving=false; h.target=null; h.stunT=0;
    h.x=e.x-18; h.y=e.y;
    g.dead=false; g.respawnT=0; g.hp=80; g.maxHp=st.guardMaxHp; g.x=e.x+10; g.y=e.y; g.cd=999; g.stunT=0;
    const before={hero:h.hp,guard:g.hp,guardArmor:st.guardArmor,guardMax:g.maxHp};
    d.hurt(e.id,999999);
    return {before, after:{hero:h.hp,guard:g.hp,guardDead:g.dead,heroDead:h.dead}, blast:D.ENEMIES.slimelet.deathBlast, radius:D.ENEMIES.slimelet.deathBlast.radius};
  })()`);
  console.log('slimelet blast', JSON.stringify(blast));
  assert.deepEqual(blast.blast, {radius:52,damage:20,trueDamage:true});
  assert.equal(blast.radius, 52);
  assert.equal(blast.before.guardArmor, 2);
  assert.equal(blast.after.guard, 60, '20 true damage ignores the guard armor (80 → 60, not 78)');
  assert.equal(blast.after.hero, 130, 'hero also takes 20 true damage within 52px');
  assert.equal(blast.after.guardDead, false); assert.equal(blast.after.heroDead, false);

  // ---------- 6. Dancer boss: 6000 HP / 6 armor; every 6s of walking stops 1s to summon 3 allstars + 3 slimes ----------
  const dancer = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    r.prepTimer=99999; r.enemies=[]; r.projectiles=[]; r.waveStates=[]; r.waveTotal=0; r.waveResolved=0; r.kills=0;
    r.towers.forEach(t=>{ t.cd=999; (t.guards||[]).forEach(g=>{g.dead=true; g.respawnT=99999;}); });
    const h=r.hero; h.dead=true; h.respawnT=99999; h.hp=0;
    const boss=d.spawn('dancer','A',0); const cfgHp=boss.maxHp; boss.hp=boss.maxHp=200000;
    d.tick(6.1);
    const stop={d:+boss.d.toFixed(2), danceT:+boss.danceT.toFixed(2), danceCd:+boss.danceCd.toFixed(2), enemies:r.enemies.filter(e=>!e.dead).length, total:r.waveTotal, types:r.enemies.filter(e=>!e.dead && e.id!==boss.id).map(e=>e.type)};
    const d0=boss.d;
    d.tick(0.5);
    const during={d:+boss.d.toFixed(2), danceT:+boss.danceT.toFixed(2), delta:+(boss.d-d0).toFixed(2)};
    d.tick(0.8);
    const after={d:+boss.d.toFixed(2), danceT:+boss.danceT.toFixed(2), danceCd:+boss.danceCd.toFixed(2), delta:+(boss.d-d0).toFixed(2)};
    return {stop, during, after, bossId:r.bossId === boss.id, armor:boss.armor, maxHp:cfgHp, summons:D.ENEMIES.dancer.danceSummons, cfg:{interval:D.ENEMIES.dancer.danceInterval,pause:D.ENEMIES.dancer.dancePause}};
  })()`);
  console.log('dancer', JSON.stringify(dancer));
  assert.equal(dancer.cfg.interval, 6); assert.equal(dancer.cfg.pause, 1);
  assert.equal(dancer.maxHp, 6000); assert.equal(dancer.armor, 6);
  assert.deepEqual(dancer.summons, [{type:'allstar',count:3},{type:'slime',count:3}]);
  assert.equal(dancer.bossId, true);
  assert.equal(dancer.stop.enemies, 7, 'boss + 3 allstars + 3 slimes');
  assert.deepEqual(dancer.stop.types.slice().sort(), ['allstar','allstar','allstar','slime','slime','slime']);
  assert.ok(dancer.stop.danceT > 0.5, 'boss should be in a 1s dance/summon stop');
  assert.ok(dancer.stop.d > 115 && dancer.stop.d < 145, 'boss should have walked about 6 seconds before the stop');
  assert.equal(dancer.stop.total, 6, 'six summoned minions must count toward the wave total');
  assert.ok(Math.abs(dancer.during.delta) < 0.2, 'boss must not move while dancing');
  assert.ok(dancer.during.danceT > 0, 'dance stop should last about one second');
  assert.ok(dancer.after.delta > 3, 'boss should resume walking after the pause');
  assert.ok(dancer.after.danceT === 0);

  // ---------- 7. Cabbage-pult L3: 2s interval; forced 20% big cabbage does 100 dmg, splash and 0.5s stun ----------
  const cabbage = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    r.prepTimer=99999; r.enemies=[]; r.projectiles=[]; r.waveStates=[]; r.waveTotal=0; r.waveResolved=0; r.kills=0;
    r.towers.forEach(t=>{ t.cd=999; (t.guards||[]).forEach(g=>{g.dead=true; g.respawnT=99999;}); });
    const h=r.hero; h.dead=true; h.respawnT=99999; h.hp=0;
    const cab=r.towers.find(t=>t.type==='cabbage');
    d.gold(3000); d.upgrade(cab.id,'path',false); d.upgrade(cab.id,'path',false);
    cab.cd=0; cab.coinCd=0;
    const cabSlot=r.towers.find(t=>t.type==='cabbage')?D.SLOTS.find(s=>s.scene && s.sceneType==='cabbage'):null;
    const near=D.nearestOnPaths(cabSlot.x,cabSlot.y);
    const e1=d.spawn('bucket',near.route,near.d-8), e2=d.spawn('bucket',near.route,near.d+8);
    e1.hp=e1.maxHp=1000; e2.hp=e2.maxHp=1000;
    const before={e1:e1.hp,e2:e2.hp};
    const oldRandom=Math.random; Math.random=function(){ return 0.05; };
    d.tick(0.5);
    Math.random=oldRandom;
    return {near:{route:near.route,d:+near.d.toFixed(1),dist:+Math.hypot(near.x-cabSlot.x,near.y-cabSlot.y).toFixed(1)}, tower:{level:cab.level,range:D.getTowerStats(cab.type,cab.branch,cab.level).range,bigChance:D.getTowerStats(cab.type,cab.branch,cab.level).bigChance,interval:D.getTowerStats(cab.type,cab.branch,cab.level).interval,cd:+cab.cd.toFixed(2)}, before, after:{e1:e1.hp,e2:e2.hp,stun1:e1.stunT,stun2:e2.stunT,dead1:e1.dead,dead2:e2.dead}, enemies:r.enemies.filter(e=>!e.dead).length};
  })()`);
  console.log('cabbage big', JSON.stringify(cabbage));
  assert.equal(cabbage.tower.level, 3);
  assert.equal(cabbage.tower.range, 250);
  assert.equal(cabbage.tower.bigChance, 0.2);
  assert.equal(cabbage.tower.interval, 2);
  assert.ok(cabbage.tower.cd > 1.2, 'a 2s attack interval should leave the tower on cooldown after 0.5s');
  assert.ok(cabbage.after.e1 < cabbage.before.e1 && cabbage.after.e2 < cabbage.before.e2, 'both clustered buckets should take splash damage');
  assert.equal(Math.round(cabbage.before.e1 - cabbage.after.e1) + Math.round(cabbage.before.e2 - cabbage.after.e2) > 100, true);
  assert.ok(cabbage.after.stun1 > 0 && cabbage.after.stun2 > 0, 'the big cabbage should stun every enemy it splashes');
  assert.ok(cabbage.after.stun1 <= 0.5 && cabbage.after.stun2 <= 0.5, 'the big-cabbage AoE stun is 0.5s, not 1s');

  // ---------- 8. Back to camp -> level select can switch to level 1 ----------
  await ev(`(() => { const d=window.__VERDANT_DEBUG__; d.camp(); localStorage.removeItem('verdant_save_v5'); d.state.pendingSave=null; d.refreshMenu(); return true; })()`); await sleep(250);
  const menu = await ev(`(() => ({startText:document.getElementById('start-main').textContent, pill:document.getElementById('menu-pill-waves').textContent, menuHidden:document.getElementById('menu-layer').classList.contains('hidden'), record:document.getElementById('menu-record').textContent}))()`);
  console.log('menu after camp', JSON.stringify(menu));
  assert.equal(menu.menuHidden, false); assert.ok(menu.startText.includes('金穗农庄')); assert.ok(menu.pill.includes('12 波'));
  await ev(`document.getElementById('btn-levels').click()`); await sleep(200);
  await ev(`document.querySelector('[data-level="forest"]').click()`); await sleep(400);
  const switched = await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData; return {mode:d.state.mode, level:d.state.level, levelId:r.levelId, map:D.MAP_META.name, hud:document.getElementById('hud-wave').textContent, slots:D.SLOTS.length, waves:D.WAVES.length}; })()`);
  console.log('switched to forest', JSON.stringify(switched));
  assert.equal(switched.level, 'forest'); assert.equal(switched.levelId, 'forest'); assert.equal(switched.map, '晨露小径'); assert.equal(switched.hud, '第 1 / 10 波'); assert.equal(switched.slots, 17);

  assert.equal(session.errors.length, 0, JSON.stringify(session.errors));
  console.log('FARM V14 OK');
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('FARM V14 FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
