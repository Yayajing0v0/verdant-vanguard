import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
const snapInfo = () => ev(`(() => {
  const s=window.__VERDANT_DEBUG__.state, r=s.run;
  const boss=r.enemies.find(e=>e.type==='boss');
  return {mode:s.mode, phase:r.phase, wave:r.waveIndex, waveTime:+r.waveTime.toFixed(2), spawnIdx:r.waveSpawnIdx, waveTotal:r.waveTotal, waveResolved:r.waveResolved,
    lives:r.lives, gold:r.gold, elapsed:+r.elapsed.toFixed(1), kills:r.kills, leaks:r.leaks,
    boss: boss?{hp:+boss.hp.toFixed(0),max:boss.maxHp,stage:boss.summonStage,shockCd:+boss.shockCd.toFixed(1),d:+boss.d.toFixed(0)}:null,
    imps:r.enemies.filter(e=>e.type==='imp').length, enemies:r.enemies.length,
    towers:r.towers.map(t=>({type:t.type,branch:t.branch,level:t.level,slot:t.slot,guards:(t.guards||[]).map(g=>({hp:+g.hp.toFixed(0),dead:g.dead,homeX:+g.homeX.toFixed(0),homeY:+g.homeY.toFixed(0)})),rally:t.rally?{x:+t.rally.x.toFixed(1),y:+t.rally.y.toFixed(1),route:t.rally.route,d:+t.rally.d.toFixed(1)}:null})),
    hero:{x:+r.hero.x.toFixed(0),y:+r.hero.y.toFixed(0),hp:+r.hero.hp.toFixed(0),dead:r.hero.dead},
    skills:{vine:+r.skills.vine.cd.toFixed(1),cherry:+r.skills.cherry.cd.toFixed(1)}
  };
})()`);

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(300);
  await ev(`window.__VERDANT_DEBUG__.start('normal')`); await sleep(200);
  // set up a boss wave with a developed base quickly through debug helpers
  const setup = await ev(`(() => {
    const dbg=window.__VERDANT_DEBUG__, d=dbg.state.run;
    dbg.gold(20000);
    for (const [slot,type,branch] of [[14,'sun','gold'],[7,'pea','rapid'],[10,'nut','iron'],[4,'snow','shroom'],[13,'pea','fire'],[2,'sun','solar']]) {
      const t=dbg.build(slot,type,false);
      if (branch) { dbg.upgrade(t.id,branch,false); dbg.upgrade(t.id,branch,false); }
    }
    // jump to the final wave
    d.waveIndex=9; d.prepTimer=0.02; d.phase='prep';
    dbg.tick(0.2);
    dbg.tick(2.0);
    let boss=d.enemies.find(e=>e.type==='boss');
    if (!boss) return {error:'no boss', phase:d.phase, waveIndex:d.waveIndex, waveTime:d.waveTime, enemies:d.enemies.map(e=>e.type)};
    boss.hp=boss.maxHp*0.74; boss.shockCd=6;
    dbg.tick(0.35);
    dbg.cast('vine', boss.x, boss.y);
    dbg.cast('cherry', boss.x + 40, boss.y);
    dbg.tick(0.1); // cherry is still in its fuse window at save time (interesting edge case)
    return {ok:true, phase:d.phase, bossId:boss.id, enemies:d.enemies.length, imps:d.enemies.filter(e=>e.type==='imp').length};
  })()`);
  console.log('SETUP', JSON.stringify(setup));
  assert.ok(setup.ok);
  const before = await snapInfo();
  console.log('BEFORE', JSON.stringify(before));
  // open pause -> triggers save
  await ev(`document.getElementById('btn-pause').click()`); await sleep(160);
  assert.equal(await ev(`window.__VERDANT_DEBUG__.state.modal.kind`), 'pause');
  const stored = await ev(`(() => { const w=JSON.parse(localStorage.getItem('verdant_save_v4')); return {v:w.v, phase:w.snapshot.phase, wave:w.snapshot.waveIndex, boss:w.snapshot.bossId, enemies:w.snapshot.enemies.length, towers:w.snapshot.towers.length}; })()`);
  console.log('STORED', JSON.stringify(stored));
  assert.equal(stored.phase, 'wave'); assert.equal(stored.wave, 9); assert.ok(stored.boss != null); assert.ok(stored.enemies >= 1);
  assert.equal(stored.v, 4);

  await session.goto(pathToFileURL(path.resolve('index.html')).href); await sleep(450);
  assert.ok(await ev(`!document.getElementById('btn-continue').classList.contains('hidden')`));
  await ev(`document.getElementById('btn-continue').click()`);
  await session.waitFor(`window.__VERDANT_DEBUG__.state.mode === 'game' && !!window.__VERDANT_DEBUG__.state.run`, 2000, 10);
  await ev(`document.getElementById('btn-pause').click()`); await sleep(80);
  const after = await snapInfo();
  console.log('AFTER', JSON.stringify(after));
  assert.equal(after.phase, 'wave'); assert.equal(after.wave, 9);
  assert.equal(after.enemies, before.enemies); assert.equal(after.towers.length, before.towers.length);
  assert.equal(after.towers[1].branch, 'rapid'); assert.equal(after.towers[1].level, 3);
  assert.equal(after.towers[2].guards.length, 3);
  assert.ok(after.towers[2].guards.every(g=>!g.dead));
  assert.ok(after.towers[2].guards.every(g=>g.homeX > 0));
  assert.deepEqual(after.towers[2].rally, before.towers[2].rally);
  assert.equal(after.hero.x, before.hero.x); assert.equal(after.hero.hp, before.hero.hp);
  assert.equal(after.gold, before.gold); assert.equal(after.lives, before.lives);
  assert.ok(after.boss && after.boss.stage >= 1 && after.imps >= 4);
  assert.ok(Math.abs(after.boss.hp - before.boss.hp) < 50);
  // continue simulation for a while
  const post = await ev(`(() => { const dbg=window.__VERDANT_DEBUG__, r=dbg.state.run; const b=r.enemies.find(e=>e.type==='boss'); const hpBefore=b.hp; dbg.tick(1.0); return {phase:r.phase, wave:r.waveIndex, enemies:r.enemies.length, lives:r.lives, boss:!!r.enemies.find(e=>e.type==='boss'), bossHpDrop:Math.round(hpBefore - (r.enemies.find(e=>e.type==='boss')||{hp:0}).hp), kills:r.kills, effects:r.effects.map(e=>e.type), modal:dbg.state.modal&&dbg.state.modal.kind}; })()`);
  console.log('POST', JSON.stringify(post));
  console.log('ERRORS', JSON.stringify(session.errors));
  assert.equal(session.errors.length, 0);
} catch (e) {
  console.error('SAVE BOSS FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
