import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);

async function buildSet(list, moveHero) {
  return await ev(`(() => {
    const dbg=window.__VERDANT_DEBUG__, r=dbg.state.run;
    dbg.gold(30000);
    for (const [slot,type,branch,level] of ${JSON.stringify(list)}) {
      const t=dbg.build(slot,type,false);
      if (!t) continue;
      if (branch) for (let i=1;i<level;i++) dbg.upgrade(t.id,branch,false);
    }
    if (${JSON.stringify(!!moveHero)}) dbg.moveHero(556, 430);
    document.getElementById('toasts').innerHTML='';
    return r.towers.map(t=>({slot:t.slot,type:t.type,branch:t.branch,level:t.level}));
  })()`);
}

try {
  await fs.mkdir('screenshots/final', { recursive: true });
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(700);
  await session.screenshot('screenshots/final/01-menu.png');

  // ----- gameplay showcase -----
  await ev(`document.getElementById('btn-start').click()`); await sleep(300);
  // prevent the tutorial coach from covering the center in the beauty shot
  await ev(`(() => { const b=document.getElementById('coach-close'); if (!document.getElementById('coach').classList.contains('hidden')) b.click(); else { window.__VERDANT_DEBUG__.state.run.tutorialStep=0; window.__VERDANT_DEBUG__.state.settings.tutorialSeen=true; } })()`);
  await sleep(80);
  const showTowers = await buildSet([
    [0,'pea','rapid',3], [1,'sun','gold',3], [2,'snow','shroom',3], [3,'nut','iron',3],
    [4,'nut','spiky',3], [5,'pea','fire',3], [6,'snow','melon',3], [7,'sun','solar',3],
    [8,'pea','fire',3], [9,'snow',null,1], [10,'pea','rapid',3], [11,'sun','gold',3],
    [12,'snow','shroom',3], [13,'pea','rapid',3], [14,'nut','spiky',3], [15,'sun','solar',3],
    [16,'pea','fire',3]
  ], true);
  console.log('showcase towers', showTowers.length);
  const battle = await ev(`(() => {
    const dbg=window.__VERDANT_DEBUG__, r=dbg.state.run;
    dbg.gold(486);
    r.waveIndex=8; r.prepTimer=0.02; r.phase='prep'; r.waveSpawns=[]; r.waveSpawnIdx=0; r.waveTotal=0; r.waveResolved=0; r.waveTime=0; r.bossId=null; r.targeting=null;
    dbg.tick(0.25);
    let k=0;
    for (; k<80; k++) { dbg.tick(0.25); if (r.enemies.length>=8 && r.waveTime>7.0) break; }
    document.getElementById('toasts').innerHTML='';
    return {wave:r.waveIndex+1, waveTime:+r.waveTime.toFixed(1), enemies:r.enemies.length, kills:r.kills, lives:r.lives};
  })()`);
  console.log('battle scene', JSON.stringify(battle));
  await sleep(180);
  await session.screenshot('screenshots/final/02-gameplay.png');

  // open the level-1 pea upgrade popover for the evolution screenshot
  const evolveSlot = await ev(`window.VGData.SLOTS[9]`);
  await session.clickLogical(evolveSlot.x, evolveSlot.y); await sleep(220);
  const popText = await ev(`document.getElementById('popover').innerText.replace(/\\s+/g,' ').slice(0,180)`);
  console.log('evolve popover:', popText);
  await session.screenshot('screenshots/final/03-evolve.png');
  await session.key('Escape', 'Escape', 27); await sleep(120);

  // 2→3 single-branch narrow popover and the even narrower final-form popover
  await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run; const t=r.towers.find(x=>x.slot===9); if(t) d.upgrade(t.id,'melon',false); document.getElementById('toasts').innerHTML=''; const wb=document.getElementById('wave-banner'); if(wb) wb.classList.remove('is-show','is-boss'); return true; })()`);
  await session.clickLogical(evolveSlot.x, evolveSlot.y); await sleep(220);
  console.log('L2->L3 popover:', await ev(`(() => { const p=document.getElementById('popover'); return {w:p.offsetWidth, cls:p.className, text:p.innerText.replace(/\\s+/g,' ').slice(0,150)}; })()`));
  await session.screenshot('screenshots/final/15-evolve-next.png');
  await ev(`document.querySelector('#popover [data-opt="0"]').click()`); await sleep(170);
  await session.clickLogical(evolveSlot.x, evolveSlot.y); await sleep(200);
  await ev(`document.getElementById('toasts').innerHTML='';`);
  await sleep(40);
  await session.screenshot('screenshots/final/16-max-tower.png');
  await session.key('Escape', 'Escape', 27); await sleep(120);

  // rally preview showcase for the three-soldier nut squad
  const rallyShot = await ev(`(() => {
    const dbg=window.__VERDANT_DEBUG__, r=dbg.state.run, D=window.VGData;
    const t=r.towers.find(t=>t.type==='nut' && t.slot===4); if(!t) return {ok:false};
    const slot=D.SLOTS[t.slot], st=D.getTowerStats(t.type,t.branch,t.level);
    let pick=null;
    for(const id of D.ROUTE_IDS){
      const pth=D.PATHS[id];
      for(let dd=220; dd<pth.total-220; dd+=13){
        const ps=[-20,0,20].map(o=>D.pointOnPath(id,dd+o));
        if(ps.every(q=>Math.hypot(q.x-slot.x,q.y-slot.y)<=st.range-8) && Math.hypot(ps[1].x-t.rally.x,ps[1].y-t.rally.y)>50){pick={x:ps[1].x,y:ps[1].y,route:id,d:dd};break;}
      }
      if(pick) break;
    }
    if(!pick) return {ok:false, reason:'no candidate'};
    dbg.startRally(t.id);
    r.pointer.x=pick.x; r.pointer.y=pick.y; r.pointer.inside=true;
    document.getElementById('toasts').innerHTML='';
    return {ok:true, towerId:t.id, pick};
  })()`);
  console.log('rally preview scene', JSON.stringify(rallyShot));
  await sleep(200);
  await session.screenshot('screenshots/final/09-squad-rally.png');
  await session.key('Escape', 'Escape', 27); await sleep(120);

  // cherry explosion showcase
  const cherry = await ev(`(() => {
    const dbg=window.__VERDANT_DEBUG__, r=dbg.state.run;
    const es=r.enemies.filter(e=>!e.dead);
    let best=null;
    for (const e of es) { const g=es.filter(o=>Math.hypot(o.x-e.x,o.y-e.y)<=140); if(!best||g.length>best.n) best={n:g.length,x:e.x,y:e.y}; }
    if (!best) return {cast:false};
    const cast=dbg.cast('cherry', best.x, best.y);
    dbg.tick(0.55);
    document.getElementById('toasts').innerHTML='';
    return {cast, n:best.n, x:Math.round(best.x), y:Math.round(best.y), effects:r.effects.map(e=>e.type), kills:r.kills};
  })()`);
  console.log('cherry scene', JSON.stringify(cherry));
  await sleep(120);
  await session.screenshot('screenshots/final/04-cherry.png');

  // ----- boss showcase -----
  await ev(`window.__VERDANT_DEBUG__.start('normal')`); await sleep(180);
  await ev(`(() => { const d=window.__VERDANT_DEBUG__; d.state.settings.tutorialSeen=true; d.state.run.tutorialStep=0; document.getElementById('coach').classList.add('hidden'); })()`);
  await buildSet([
    [0,'pea','rapid',3], [1,'sun','gold',3], [2,'snow','shroom',3], [3,'nut','iron',3],
    [4,'nut','spiky',3], [6,'snow','melon',3], [7,'sun','solar',3], [10,'pea','fire',3],
    [16,'pea','rapid',3]
  ], true);
  const bossScene = await ev(`(() => {
    const dbg=window.__VERDANT_DEBUG__, r=dbg.state.run;
    dbg.gold(620);
    r.waveIndex=9; r.prepTimer=0.02; r.phase='prep'; r.waveSpawns=[]; r.waveSpawnIdx=0; r.waveTotal=0; r.waveResolved=0; r.waveTime=0; r.bossId=null; r.targeting=null;
    dbg.tick(0.25);
    let boss=null, k=0;
    for (; k<120; k++) {
      dbg.tick(0.25);
      boss=r.enemies.find(e=>e.type==='boss');
      if (boss && boss.d>235) break;
    }
    dbg.cast('vine', boss ? boss.x : 900, boss ? boss.y : 300);
    dbg.tick(0.15);
    document.getElementById('toasts').innerHTML='';
    return {wave:r.waveIndex+1, waveTime:+r.waveTime.toFixed(1), boss: boss?{d:+boss.d.toFixed(0),hp:Math.round(boss.hp),x:Math.round(boss.x),y:Math.round(boss.y)}:null, enemies:r.enemies.length, lives:r.lives, phase:r.phase};
  })()`);
  console.log('boss scene', JSON.stringify(bossScene));
  await sleep(160);
  await session.screenshot('screenshots/final/05-boss.png');

  // ----- early-call showcase -----
  await ev(`window.__VERDANT_DEBUG__.start('normal')`); await sleep(160);
  const earlyScene = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    r.prepTimer=99999; r.tutorialStep=0; d.state.settings.tutorialSeen=true;
    document.getElementById('coach').classList.add('hidden');
    d.wave();
    const sp=D.buildWaveSpawns(r.waveIndex);
    d.tick(sp[sp.length-1].t + 0.4);
    const info=d.earlyInfo();
    document.getElementById('toasts').innerHTML='';
    const wb=document.getElementById('wave-banner'); if(wb) wb.classList.remove('is-show','is-boss');
    return {info:info?{bonus:info.bonus,seconds:info.seconds,next:info.nextIndex}:null, waveIndex:r.waveIndex, enemies:r.enemies.length, gold:r.gold, text:document.getElementById('btn-wave').innerText.replace(/\\s+/g,' ')};
  })()`);
  console.log('early-call scene', JSON.stringify(earlyScene));
  await sleep(180);
  await session.screenshot('screenshots/final/11-early-call.png');

  // ----- level 2: 金穗农庄 showcase -----
  await ev(`window.__VERDANT_DEBUG__.start('normal','farm')`); await sleep(260);
  await ev(`(() => { const d=window.__VERDANT_DEBUG__; d.state.settings.tutorialSeen=true; d.state.run.tutorialStep=0; document.getElementById('coach').classList.add('hidden'); })()`);
  await buildSet([
    [0,'pea','rapid',3], [1,'sun','gold',3], [2,'snow','melon',2], [3,'nut','iron',2],
    [4,'pea','fire',2], [5,'nut','spiky',2], [6,'snow','shroom',2], [7,'sun','solar',2],
    [8,'pea','rapid',2], [9,'snow','melon',2], [10,'nut','iron',2], [11,'pea','fire',2]
  ], false);
  const farmScene = await ev(`(() => {
    const dbg=window.__VERDANT_DEBUG__, r=dbg.state.run;
    for (const type of ['bokchoy','cabbage']) {
      const t=r.towers.find(t=>t.type===type);
      if (t) { dbg.upgrade(t.id,'path',false); dbg.upgrade(t.id,'path',false); }
    }
    dbg.gold(680);
    r.waveIndex=8; r.prepTimer=0.02; r.phase='prep'; r.waveSpawns=[]; r.waveSpawnIdx=0; r.waveTotal=0; r.waveResolved=0; r.waveTime=0; r.bossId=null; r.targeting=null;
    dbg.tick(0.25);
    let k=0;
    for (; k<90; k++) { dbg.tick(0.25); if (r.enemies.length>=10 && r.waveTime>9) break; }
    const wb=document.getElementById('wave-banner'); if (wb) wb.classList.remove('is-show','is-boss');
    document.getElementById('toasts').innerHTML='';
    return {wave:r.waveIndex+1, waveTime:+r.waveTime.toFixed(1), enemies:r.enemies.length, kills:r.kills, lives:r.lives, towers:r.towers.length, level:r.levelId};
  })()`);
  console.log('farm scene', JSON.stringify(farmScene));
  await sleep(180);
  await session.screenshot('screenshots/final/13-farm-gameplay.png');

  // ----- level select modal (both level thumbnails now exist) -----
  await ev(`window.__VERDANT_DEBUG__.camp()`); await sleep(220);
  await ev(`document.getElementById('btn-levels').click()`); await sleep(240);
  await session.screenshot('screenshots/final/14-level-select.png');
  await ev(`document.querySelector('#modal-card .modal-close').click()`); await sleep(120);

  // ----- help modal -----
  await ev(`document.getElementById('btn-help').click()`); await sleep(260);
  await session.screenshot('screenshots/final/07-help.png');
  await sleep(80);
  await session.goto(pathToFileURL(path.resolve('图鉴.html')).href);
  await session.waitFor(`document.documentElement.getAttribute('data-codex-ready') === '1'`, 15000);
  await sleep(220);
  await session.screenshot('screenshots/final/10-codex.png');
  await ev(`(() => { document.documentElement.style.scrollBehavior='auto'; document.getElementById('hero').scrollIntoView(); return true; })()`);
  await sleep(180);
  await session.screenshot('screenshots/final/12-codex-sticky.png');
  console.log('ERRORS', JSON.stringify(session.errors));
  console.log('captured final screenshots 01-05, 07, 09-16; 06-victory and 08-gallery come from the other runs');
} catch (e) {
  console.error('FINAL CAPTURE FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
