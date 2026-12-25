import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
const url = pathToFileURL(path.resolve('index.html')).href;
const fresh = async () => {
  await ev(`window.__VERDANT_DEBUG__.start('normal')`);
  await sleep(90);
  await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run; r.prepTimer=99999; r.tutorialStep=0; d.state.settings.tutorialSeen=true; document.getElementById('coach').classList.add('hidden'); document.getElementById('toasts').innerHTML=''; return true; })()`);
};

try {
  await session.launch(1440, 900);
  await session.goto(url);
  await sleep(280);

  const prepCfg = await ev(`({ first: window.VGData.prepTimeForWave(0), later: [1,2,9].map(i=>window.VGData.prepTimeForWave(i)) })`);
  console.log('prep config', JSON.stringify(prepCfg));
  assert.equal(prepCfg.first, 15);
  assert.deepEqual(prepCfg.later, [0,0,0]);

  // 1) Before the last zombie appears: no info, calling fails, wave stays on 1.
  await fresh();
  const pre = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.wave();
    const spawns=D.buildWaveSpawns(r.waveIndex); const lastT=spawns[spawns.length-1].t;
    d.tick(lastT-0.3);
    const beforeWave=r.waveIndex, beforePhase=r.phase, beforeGold=r.gold;
    const info=d.earlyInfo(); const call=d.earlyWave();
    return {spawnIdx:r.waveSpawnIdx, total:spawns.length, lastT, info, call,
      stayWave:r.waveIndex===beforeWave, phase:r.phase, gold:r.gold===beforeGold};
  })()`);
  console.log('pre-spawn', JSON.stringify(pre));
  assert.ok(pre.spawnIdx < pre.total, 'setup should stop just before the final spawn');
  assert.equal(pre.info, null);
  assert.equal(pre.call, false);
  assert.ok(pre.stayWave && pre.phase === 'wave' && pre.gold);

  // 2) All spawned: info appears, bonus follows the configured time window, call adds gold and keeps wave 1 enemies.
  const overlap = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.tick(0.4);
    const info1=d.earlyInfo(); const allAt=r.waveTime;
    const spawns=D.buildWaveSpawns(r.waveIndex); const lastT=spawns[spawns.length-1].t;
    d.tick(3.2);
    const info2=d.earlyInfo();
    const goldBefore=r.gold, goldEarnedBefore=r.goldEarned;
    const call=d.earlyWave();
    const wave0Alive=r.enemies.filter(e=>e.wave===0 && !e.dead).length;
    const states=d.waveStates();
    return {info1, info2, lastT, allAt, call, goldBefore, goldAfter:r.gold, goldEarnedBefore, goldEarnedAfter:r.goldEarned,
      waveIndex:r.waveIndex, phase:r.phase, wave0Alive, states, enemies:r.enemies.length,
      waveTotal:r.waveTotal, waveSpawnIdx:r.waveSpawnIdx, waveTime:+r.waveTime.toFixed(2),
      hudSub:document.getElementById('hud-wave-sub').innerText, hudWave:document.getElementById('hud-wave').innerText};
  })()`);
  console.log('overlap call', JSON.stringify(overlap));
  assert.ok(overlap.info1 && overlap.info2);
  const cfg = await ev(`window.VGData.EARLY_CALL`);
  assert.ok(overlap.info1.bonus > overlap.info2.bonus, 'calling sooner should give more bonus');
  const expect1 = Math.min(cfg.max, Math.ceil(Math.max(0, cfg.window - (overlap.info1.sinceAllSpawned))) * cfg.rate);
  assert.equal(overlap.info1.bonus, expect1);
  assert.ok(overlap.info1.bonus <= cfg.max);
  assert.equal(overlap.call, true);
  assert.equal(overlap.waveIndex, 1);
  assert.equal(overlap.phase, 'wave');
  assert.equal(overlap.goldAfter - overlap.goldBefore, overlap.info2.bonus);
  assert.equal(overlap.goldEarnedAfter - overlap.goldEarnedBefore, overlap.info2.bonus);
  assert.ok(overlap.wave0Alive > 0, 'old wave zombies must remain on the field');
  assert.equal(overlap.states.length, 2);
  assert.equal(overlap.states[0].cleared, false);
  assert.equal(overlap.states[1].cleared, false);
  assert.ok(overlap.hudSub.includes('场上 2 波'));
  assert.ok(overlap.waveTotal > 0 && overlap.waveSpawnIdx === 0);

  // 3) A cleared older wave pays its clear bonus but does not enter prep while the newer wave is alive.
  const clearOld = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    const old=r.enemies.filter(e=>e.wave===0 && !e.dead);
    const goldBefore=r.gold, killsBefore=r.kills;
    for(const e of old) d.hurt(e.id, 999999);
    const killGold=old.reduce((s,e)=>s+e.goldValue,0);
    d.tick(0.15);
    const ws=d.waveStates();
    return {n:old.length, killGold, bonus:D.WAVES[0].bonus, delta:r.gold-goldBefore, kills:r.kills-killsBefore,
      phase:r.phase, waveIndex:r.waveIndex, states:ws, enemies:r.enemies.length,
      hudSub:document.getElementById('hud-wave-sub').innerText};
  })()`);
  console.log('clear old wave', JSON.stringify(clearOld));
  assert.ok(clearOld.n > 0);
  assert.equal(clearOld.states[0].cleared, true);
  assert.equal(clearOld.states[1].cleared, false);
  assert.equal(clearOld.phase, 'wave');
  assert.equal(clearOld.waveIndex, 1);
  assert.equal(clearOld.delta, clearOld.killGold + clearOld.bonus);
  assert.ok(!clearOld.hudSub.includes('场上 2 波'));
  assert.ok(clearOld.hudSub.includes('剩余 14 只僵尸'));

  // 4) Clearing all started waves does NOT start a new prep countdown:
  // the cleared board stays in the current bonus window and can still call wave 3 early.
  const afterAll = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run;
    let guard=0;
    while (d.waveStates().some(ws=>!ws.cleared) && guard < 800) {
      d.tick(0.1);
      const alive=r.enemies.filter(e=>!e.dead);
      for(const e of alive) d.hurt(e.id, 999999);
      guard++;
    }
    const before={phase:r.phase, waveIndex:r.waveIndex, life:r.lives, lives:r.lives, gold:r.gold,
      states:d.waveStates(), enemies:r.enemies.length, info:d.earlyInfo(), hudSub:document.getElementById('hud-wave-sub').innerText};
    const call=d.earlyWave();
    return {before, call, after:{phase:r.phase, waveIndex:r.waveIndex, gold:r.gold, states:d.waveStates()}, lives:r.lives};
  })()`);
  console.log('after both waves cleared', JSON.stringify(afterAll));
  assert.equal(afterAll.before.phase, 'wave', 'no extra preparation phase after the first wave');
  assert.equal(afterAll.before.waveIndex, 1, 'the next wave is not started by clearing the board');
  assert.ok(afterAll.before.states.every(ws=>ws.cleared));
  assert.equal(afterAll.before.enemies, 0);
  assert.equal(afterAll.before.lives, 20);
  assert.ok(afterAll.before.info && afterAll.before.info.nextIndex === 2, 'the remaining bonus window stays usable after clearing');
  assert.equal(afterAll.call, true);
  assert.equal(afterAll.after.phase, 'wave');
  assert.equal(afterAll.after.waveIndex, 2);
  assert.equal(afterAll.after.gold, afterAll.before.gold + afterAll.before.info.bonus);
  assert.ok(afterAll.after.states.some(ws=>ws.index===2 && !ws.cleared));

  // 5) At the exact end of the bonus window, the next wave starts automatically without bonus.
  await fresh();
  const auto = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    r.hero.dead=true; r.hero.respawnT=99999;
    d.wave();
    const sp=D.buildWaveSpawns(r.waveIndex); const lastT=sp[sp.length-1].t;
    d.tick(lastT + 14.6);
    const before={waveIndex:r.waveIndex, phase:r.phase, info:d.earlyInfo(), gold:r.gold, lives:r.lives,
      text:document.getElementById('btn-wave').innerText.replace(/\\s+/g,' '), title:document.getElementById('btn-wave').title};
    d.tick(0.7);
    return {before, waveIndex:r.waveIndex, phase:r.phase, states:d.waveStates(), gold:r.gold, lives:r.lives, waveTime:+r.waveTime.toFixed(2),
      curSpawnIdx:r.waveSpawnIdx, curTotal:r.waveSpawns.length};
  })()`);
  console.log('auto next', JSON.stringify(auto));
  assert.equal(auto.before.waveIndex, 0);
  assert.equal(auto.before.phase, 'wave');
  assert.ok(auto.before.info && auto.before.info.autoIn <= auto.before.info.remaining + 0.001);
  assert.ok(auto.before.info.autoIn > 0 && auto.before.info.autoIn < 1);
  assert.ok(auto.before.text.includes('自动'));
  assert.ok(auto.before.title.includes('自动开始'));
  assert.equal(auto.waveIndex, 1);
  assert.equal(auto.phase, 'wave');
  assert.equal(auto.states.length, 2);
  assert.equal(auto.states[0].cleared, false);
  assert.equal(auto.states[1].cleared, false);
  assert.equal(auto.gold, auto.before.gold, 'automatic wave should not pay an early-call bonus');
  assert.equal(auto.lives, 20);

  // 6) The real DOM button turns active exactly when the final zombie has appeared and pays the shown bonus.
  await fresh();
  await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData; d.wave(); const sp=D.buildWaveSpawns(r.waveIndex); d.tick(sp[sp.length-1].t - 0.3); const b=document.getElementById('btn-wave'); window.__btnPre={cls:b.className, text:b.innerText.replace(/\\s+/g,' '), early:d.earlyInfo()}; d.tick(0.4); return true; })()`);
  const btnReady = await ev(`(() => { const b=document.getElementById('btn-wave'); const r=document.getElementById('app').getBoundingClientRect(); const q=b.getBoundingClientRect(); return {cls:b.className, text:b.innerText.replace(/\\s+/g,' '), title:b.title, info:window.__VERDANT_DEBUG__.earlyInfo(), gold:window.__VERDANT_DEBUG__.state.run.gold, center:{x:q.x+q.width/2,y:q.y+q.height/2}, pre:window.__btnPre}; })()`);
  console.log('button ready', JSON.stringify(btnReady));
  assert.ok(!btnReady.pre.cls.includes('is-early-ready'));
  assert.equal(btnReady.pre.early, null);
  assert.ok(btnReady.cls.includes('is-early-ready'));
  assert.ok(btnReady.text.includes('提前叫波') && btnReady.text.includes('奖励 +'));
  await session.clickAt(btnReady.center.x, btnReady.center.y); await sleep(160);
  const afterClick = await ev(`(() => { const r=window.__VERDANT_DEBUG__.state.run; return {waveIndex:r.waveIndex, phase:r.phase, gold:r.gold, states:window.__VERDANT_DEBUG__.waveStates()}; })()`);
  console.log('after button click', JSON.stringify(afterClick));
  assert.equal(afterClick.waveIndex, 1);
  assert.equal(afterClick.phase, 'wave');
  assert.equal(afterClick.gold, btnReady.gold + btnReady.info.bonus);
  assert.equal(afterClick.states.length, 2);

  // 7) Space uses the same early-call path with the same reward.
  await fresh();
  const beforeSpace = await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData; document.activeElement && document.activeElement.blur && document.activeElement.blur(); d.wave(); const sp=D.buildWaveSpawns(r.waveIndex); d.tick(sp[sp.length-1].t + 0.5); return {gold:r.gold, info:d.earlyInfo(), waveIndex:r.waveIndex}; })()`);
  await session.key(' ', 'Space', 32); await sleep(160);
  const afterSpace = await ev(`(() => { const r=window.__VERDANT_DEBUG__.state.run; return {gold:r.gold, waveIndex:r.waveIndex, phase:r.phase}; })()`);
  console.log('space early call', JSON.stringify({beforeSpace, afterSpace}));
  assert.ok(beforeSpace.info);
  assert.equal(afterSpace.waveIndex, 1);
  assert.equal(afterSpace.phase, 'wave');
  assert.equal(afterSpace.gold, beforeSpace.gold + beforeSpace.info.bonus);

  // 8) Overlapping waves survive save / reload.
  await fresh();
  const savedSetup = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.wave(); const sp=D.buildWaveSpawns(r.waveIndex); d.tick(sp[sp.length-1].t + 0.4);
    const info=d.earlyInfo(); const call=d.earlyWave();
    document.getElementById('btn-pause').click();
    return {info, call, waveIndex:r.waveIndex, phase:r.phase, states:r.waveStates.length};
  })()`);
  await sleep(220);
  const stored = await ev(`(() => { const w=JSON.parse(localStorage.getItem('verdant_save_v4')); const s=w.snapshot; return {v:w.v, phase:s.phase, waveIndex:s.waveIndex, waveStates:s.waveStates, enemies:s.enemies.filter(e=>e.wave!=null).length, enemyWaves:[...new Set(s.enemies.map(e=>e.wave))]}; })()`);
  console.log('overlap stored', JSON.stringify(savedSetup), JSON.stringify(stored));
  assert.equal(stored.v, 4);
  assert.equal(stored.phase, 'wave');
  assert.equal(stored.waveIndex, 1);
  assert.equal(stored.waveStates.length, 2);
  assert.ok(stored.enemies > 0 && stored.enemyWaves.includes(0));
  await session.goto(url); await sleep(350);
  await ev(`document.getElementById('btn-continue').click()`); await sleep(350);
  const resumed = await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run; return {phase:r.phase, waveIndex:r.waveIndex, waveStates:d.waveStates(), enemies:r.enemies.length, enemyWaves:[...new Set(r.enemies.map(e=>e.wave))]}; })()`);
  console.log('overlap resumed', JSON.stringify(resumed));
  assert.equal(resumed.phase, 'wave');
  assert.equal(resumed.waveIndex, 1);
  assert.equal(resumed.waveStates.length, 2);
  assert.ok(resumed.enemies > 0 && resumed.enemyWaves.includes(0));

  // 9) Clearing the final wave still reaches victory through the new wave-state path.
  await fresh();
  const victory = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run;
    r.waveIndex=9; r.phase='prep'; r.prepTimer=0.01; r.waveSpawns=[]; r.waveSpawnIdx=0; r.waveTotal=0; r.waveResolved=0; r.waveTime=0; r.waveStates=[];
    d.wave();
    let guard=0;
    while (r.phase === 'wave' && guard < 900) {
      d.tick(0.25);
      const alive=r.enemies.filter(e=>!e.dead);
      for(const e of alive) d.hurt(e.id, 999999);
      guard++;
    }
    return {phase:r.phase, waveIndex:r.waveIndex, lives:r.lives, states:d.waveStates(), result:r.result, guard};
  })()`);
  console.log('final victory', JSON.stringify({phase: victory.phase, waveIndex: victory.waveIndex, lives: victory.lives, states: victory.states.length, victory: victory.result && victory.result.victory}));
  assert.equal(victory.phase, 'victory');
  assert.equal(victory.waveIndex, 9);
  assert.ok(victory.states.length === 1 && victory.states[0].cleared);
  assert.ok(victory.result && victory.result.victory);

  assert.equal(session.errors.length, 0, JSON.stringify(session.errors));
  console.log('EARLY CALL OK');
  console.log('ERRORS', JSON.stringify(session.errors));
  await session.screenshot('screenshots/earlycall.png');
} catch (e) {
  console.error('EARLY CALL FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
