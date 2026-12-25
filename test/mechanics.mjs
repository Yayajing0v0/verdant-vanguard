import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
const reset = async () => {
  await ev(`window.__VERDANT_DEBUG__.start('normal')`);
  await sleep(80);
  await ev(`(() => { const r=window.__VERDANT_DEBUG__.state.run; r.prepTimer = 99999; window.__VERDANT_DEBUG__.state.lastNow=performance.now(); })()`);
};

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(300);

  // 1. nut guard blocks and kills a basic zombie
  await reset();
  let r = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.gold(5000); const t=d.build(10,'nut',false);
    d.upgrade(t.id,'iron',false); d.upgrade(t.id,'iron',false);
    const g=t.guards[0]; const near=D.nearestOnPaths(g.homeX,g.homeY);
    const e=d.spawn('basic', near.route, Math.max(0, near.d-70));
    const log=[];
    for(let i=0;i<18;i++){ d.tick(0.25); log.push({t:(i+1)*0.25, hp:e.hp, dead:e.dead, blocker:e.blocker, gh:g.hp, x:+e.x.toFixed(0), y:+e.y.toFixed(0)}); if(e.dead) break; }
    return {guardHome:{x:g.homeX,y:g.homeY,route:near.route,d:+near.d.toFixed(0)}, log, kills:r.kills, effects:r.effects.length};
  })()`);
  console.log('1 NUT', JSON.stringify(r));

  // 1b. spiky nut L3 reflects damage and slams
  await reset();
  r = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.gold(5000); const t=d.build(10,'nut',false);
    d.upgrade(t.id,'spiky',false); d.upgrade(t.id,'spiky',false);
    const g=t.guards[1]; const near=D.nearestOnPaths(g.homeX,g.homeY);
    const e1=d.spawn('bucket', near.route, Math.max(0, near.d-70));
    const e2=d.spawn('bucket', near.route, Math.max(0, near.d-60));
    for(let i=0;i<16;i++){ d.tick(0.25); }
    return {guardHp:+g.hp.toFixed(0), guardMax:g.maxHp, e1:{hp:+e1.hp.toFixed(0),max:e1.maxHp,dead:e1.dead,blocker:e1.blocker}, e2:{hp:+e2.hp.toFixed(0),max:e2.maxHp,dead:e2.dead,blocker:e2.blocker}, kills:r.kills, effects:r.effects.map(e=>e.type)};
  })()`);
  console.log('1b SPIKY', JSON.stringify(r));

  // 2. balloon pops at 50%, falls, can then be blocked by guard
  await reset();
  r = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.gold(5000); const t=d.build(10,'nut',false); const g=t.guards[0]; const near=D.nearestOnPaths(g.homeX,g.homeY);
    const e=d.spawn('balloon', near.route, Math.max(0, near.d-95));
    const airBefore=e.air; d.tick(0.2); const airStill=e.air;
    d.hurt(e.id, 45);
    const airAfter=e.air;
    for(let i=0;i<20;i++){ d.tick(0.25); if(e.dead) break; }
    return {airBefore, airStill, airAfter, hp:+e.hp.toFixed(0), dead:e.dead, kills:r.kills, blocker:e.blocker};
  })()`);
  console.log('2 BALLOON', JSON.stringify(r));

  // 3. snow pea slows, fire pea burns, sunflower earns
  await reset();
  r = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.gold(5000);
    const snow=d.build(7,'snow',false);
    const near=D.nearestOnPaths(D.SLOTS[7].x, D.SLOTS[7].y);
    const e1=d.spawn('cone', near.route, Math.max(0, near.d-100));
    for(let i=0;i<18;i++){ d.tick(0.25); if(e1.slowT>0) break; }
    const snowRes={slowT:+e1.slowT.toFixed(2), slowMul:e1.slowMul, hp:+e1.hp.toFixed(0), alive:!e1.dead};
    d.sell(snow.id);
    const fire=d.build(7,'pea',false); d.upgrade(fire.id,'fire',false); d.upgrade(fire.id,'fire',false);
    const e2=d.spawn('bucket', near.route, Math.max(0, near.d-120));
    for(let i=0;i<24;i++){ d.tick(0.25); if(e2.burnT>0) break; }
    const fireRes={burnT:+e2.burnT.toFixed(2), burnDps:e2.burnDps, hp:+e2.hp.toFixed(0), alive:!e2.dead};
    d.sell(fire.id);
    const sun=d.build(14,'sun',false); d.gold(0); d.tick(8.2);
    const sunRes={gold:r.gold, earned:r.goldEarned, coinCd:+sun.coinCd.toFixed(1)};
    return {snowRes, fireRes, sunRes};
  })()`);
  console.log('3 STATUS', JSON.stringify(r));

  // 4. vine roots, cherry detonates
  await reset();
  r = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    const p=D.pointOnPath('A', 700);
    const es=[0,1,2].map(i=>d.spawn('basic','A',690+i*10));
    const cast1=d.cast('vine', p.x, p.y); d.tick(0.4);
    const afterVine={cast:cast1, root:es.map(e=>+e.rootT.toFixed(2)), vine:es.map(e=>+e.vineT.toFixed(2)), hp:es.map(e=>+e.hp.toFixed(0)), cd:+r.skills.vine.cd.toFixed(1)};
    d.tick(2.2);
    const mids={alive:es.map(e=>!e.dead), hp:es.map(e=>+e.hp.toFixed(0)), root:es.map(e=>+e.rootT.toFixed(2)), effects:r.effects.map(e=>e.type)};
    const alive=es.filter(e=>!e.dead); const cx=alive.length?alive[0].x:es[0].x; const cy=alive.length?alive[0].y:es[0].y;
    const beforeKills=r.kills;
    const cast2=d.cast('cherry', cx, cy); d.tick(0.25);
    const charging={effects:r.effects.map(e=>e.type), kills:r.kills};
    d.tick(0.35);
    const afterCherry={cast:cast2, kills:r.kills, killsGained:r.kills-beforeKills, alive:es.map(e=>!e.dead), effects:r.effects.map(e=>e.type), cd:+r.skills.cherry.cd.toFixed(1), shot:'x'};
    return {afterVine, mids, charging, afterCherry};
  })()`);
  console.log('4 SKILLS', JSON.stringify(r));

  // 5. boss summons imps at thresholds and switches on its shockwave timer
  await reset();
  r = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run;
    const b=d.spawn('boss','A',620);
    b.shockCd=0.4; b.hp=b.maxHp*0.74;
    d.tick(0.5);
    const first={stage:b.summonStage, enemies:r.enemies.length, imps:r.enemies.filter(e=>e.type==='imp').length, waveTotal:r.waveTotal, shockCd:+b.shockCd.toFixed(1), effects:r.effects.map(e=>e.type)};
    b.hp=b.maxHp*0.49; d.tick(0.2);
    const second={stage:b.summonStage, imps:r.enemies.filter(e=>e.type==='imp').length, waveTotal:r.waveTotal};
    b.hp=b.maxHp*0.24; d.tick(0.2);
    const third={stage:b.summonStage, imps:r.enemies.filter(e=>e.type==='imp').length, waveTotal:r.waveTotal};
    b.hp=b.maxHp*0.10; d.tick(0.2);
    const fourth={stage:b.summonStage, imps:r.enemies.filter(e=>e.type==='imp').length, waveTotal:r.waveTotal};
    return {first, second, third, fourth, bossAlive:!b.dead};
  })()`);
  console.log('5 BOSS', JSON.stringify(r));

  // 6. building menu shows affordability: set gold to 0, click slot and click a locked option
  await reset();
  r = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run;
    d.gold(0);
    const evt=new PointerEvent('pointerdown',{clientX:0,clientY:0,bubbles:true,button:0});
    return {gold:r.gold, prep:r.phase};
  })()`);
  console.log('6', JSON.stringify(r));

  console.log('ERRORS', JSON.stringify(session.errors));
  await session.screenshot('screenshots/15-mechanics-end.png');
} catch (e) {
  console.error('MECHANICS FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
