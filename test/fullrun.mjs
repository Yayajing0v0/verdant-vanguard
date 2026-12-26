import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const RUN_DIFF = process.argv[2] || 'normal';
const LEVEL = process.argv[3] || 'forest';
const OVERRIDE = process.env.VG_OVERRIDE ? JSON.parse(process.env.VG_OVERRIDE) : null;
const NO_SKILLS = process.env.VG_NO_SKILLS === '1';
const NO_HERO = process.env.VG_NO_HERO === '1';
const HERO_POS = process.env.VG_HERO ? JSON.parse(process.env.VG_HERO) : (LEVEL === 'farm' ? [640, 560] : [470, 405]);
let STRATEGY = [
  ['build', 14, 'sun'],
  ['build', 7, 'pea'],
  ['build', 10, 'nut'],
  ['up', 14, 'gold', 2],
  ['up', 7, 'rapid', 2],
  ['up', 14, 'gold', 3],
  ['up', 7, 'rapid', 3],
  ['build', 4, 'snow'],
  ['up', 4, 'shroom', 2],
  ['up', 4, 'shroom', 3],
  ['up', 10, 'iron', 2],
  ['up', 10, 'iron', 3],
  ['build', 13, 'pea'],
  ['up', 13, 'fire', 2],
  ['up', 13, 'fire', 3],
  ['build', 2, 'sun'],
  ['up', 2, 'solar', 2],
  ['up', 2, 'solar', 3],
  ['build', 0, 'pea'],
  ['up', 0, 'rapid', 2],
  ['up', 0, 'rapid', 3],
  ['build', 3, 'nut'],
  ['up', 3, 'spiky', 2],
  ['up', 3, 'spiky', 3],
  ['build', 8, 'pea'],
  ['up', 8, 'fire', 2],
  ['up', 8, 'fire', 3],
  ['build', 5, 'snow'],
  ['up', 5, 'shroom', 2],
  ['up', 5, 'shroom', 3],
  ['build', 1, 'sun'],
  ['up', 1, 'solar', 2],
  ['up', 1, 'solar', 3],
  ['build', 6, 'pea'],
  ['up', 6, 'rapid', 2],
  ['up', 6, 'rapid', 3],
  ['build', 9, 'snow'],
  ['up', 9, 'melon', 2],
  ['up', 9, 'melon', 3],
  ['build', 11, 'pea'],
  ['up', 11, 'rapid', 2],
  ['up', 11, 'rapid', 3],
  ['build', 12, 'sun'],
  ['up', 12, 'gold', 2],
  ['up', 12, 'gold', 3]
];
if (process.env.VG_STRATEGY) STRATEGY = JSON.parse(process.env.VG_STRATEGY);

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const botSource = `
(async () => {
  const dbg = window.__VERDANT_DEBUG__;
  const d = dbg.state.run;
  const strategy = ${JSON.stringify(STRATEGY)};
  const useSkills = ${JSON.stringify(!NO_SKILLS)};
  const useHero = ${JSON.stringify(!NO_HERO)};
  const heroPos = ${JSON.stringify(HERO_POS)};
  const done = new Array(strategy.length).fill(false);
  const log = [];
  const events = [];
  let lastLives = d.lives, lastWave = d.waveIndex, lastPhase = d.phase;
  let simTime = 0;
  let guard = 0;
  // send hero to the central junction; do it once
  if (useHero) dbg.moveHero(heroPos[0], heroPos[1]);

  function getTowerAt(slot) { return d.towers.find(t => t.slot === slot) || null; }
  function gold() { return d.gold; }

  function tryAction(i) {
    const a = strategy[i];
    if (a[0] === 'build') {
      if (getTowerAt(a[1])) { done[i] = true; return 'done'; }
      const t = dbg.build(a[1], a[2], false);
      if (t) { done[i] = true; log.push({t:+simTime.toFixed(1), act:a[0], slot:a[1], type:a[2], gold:gold()}); return 'ok'; }
      return 'wait';
    }
    if (a[0] === 'up') {
      const t = getTowerAt(a[1]);
      if (!t) return 'wait';
      const def = window.VGData.TOWERS[t.type];
      const br = def.branches.find(b => b.id === a[2]);
      if (!br) return 'bad';
      // if already past this upgrade, mark done
      const targetLevel = a[3];
      if (t.branch === a[2] && t.level >= targetLevel) { done[i] = true; return 'done'; }
      if (t.level >= targetLevel) { done[i] = true; return 'skip'; }
      if (t.branch && t.branch !== a[2]) { done[i] = true; return 'skip-branch'; }
      if (t.level !== targetLevel - 1) return 'wait';
      const stage = br.levels[targetLevel - 2];
      if (!stage) { done[i] = true; return 'skip-max'; }
      const ok = dbg.upgrade(t.id, a[2], false);
      if (ok) { done[i] = true; log.push({t:+simTime.toFixed(1), act:'up', slot:a[1], branch:a[2], level:t.level, gold:gold()}); return 'ok'; }
      return 'wait';
    }
    return 'bad';
  }

  function spendGold() {
    let acted = true;
    let safety = 0;
    while (acted && safety < 20) {
      acted = false; safety++;
      for (let i = 0; i < strategy.length; i++) {
        if (done[i]) continue;
        const r = tryAction(i);
        if (r === 'ok') { acted = true; break; }
      }
    }
  }

  function trySkills() {
    const enemies = d.enemies.filter(e => !e.dead);
    if (!enemies.length) return;
    const isBoss = function (e) { return !!(window.VGData.ENEMIES[e.type] || {}).boss; };
    // vine: find densest ground cluster among enemies
    if (d.skills.vine.cd <= 0) {
      let best = null;
      for (const e of enemies) {
        if (e.air) continue;
        const group = enemies.filter(o => !o.air && Math.hypot(o.x - e.x, o.y - e.y) <= 110);
        const score = group.length + (isBoss(e) ? 2 : 0) + (e.d / 1300) * 1.5;
        if (!best || score > best.score) best = {e, group, score, cx:e.x, cy:e.y};
      }
      const nearCore = enemies.some(e => !e.air && e.d / 1300 > 0.72 && !isBoss(e));
      if (best && (best.group.length >= 3 || (nearCore && d.skills.vine.cd <= 0) || isBoss(best.e))) {
        dbg.cast('vine', best.cx, best.cy);
      }
    }
    if (d.skills.cherry.cd <= 0) {
      let best = null;
      for (const e of enemies) {
        const group = enemies.filter(o => Math.hypot(o.x - e.x, o.y - e.y) <= 138);
        const bossBonus = group.some(o => isBoss(o)) ? 2 : 0;
        const score = group.length + bossBonus + (e.d / 1300) * 0.8;
        if (!best || score > best.score) best = {e, group, score, cx:e.x, cy:e.y};
      }
      const wave = d.waveIndex + 1;
      const boss = enemies.find(e => isBoss(e));
      if (best && (best.group.length >= 5 || (boss && (best.group.length >= 3 || best.score >= 4)) || (wave >= 9 && best.group.length >= 4))) {
        dbg.cast('cherry', best.cx, best.cy);
      }
    }
  }

  spendGold();
  while (guard < 9000) { // up to ~2250 simulated seconds at .25s ticks
    guard++;
    spendGold();
    if (useSkills) trySkills();
    dbg.tick(0.25);
    simTime += 0.25;
    if (d.lives !== lastLives || d.waveIndex !== lastWave || d.phase !== lastPhase) {
      events.push({t:+simTime.toFixed(1), wave:d.waveIndex+1, phase:d.phase, lives:d.lives, gold:d.gold, leaks:d.leaks});
      lastLives = d.lives; lastWave = d.waveIndex; lastPhase = d.phase;
    }
    if (d.phase === 'victory' || d.phase === 'defeat') break;
    if (d.phase === 'prep' && d.prepTimer > 0) { /* allow automatic prep countdown */ }
  }
  dbg.state.lastNow = performance.now();
  return {
    guard, simTime:+simTime.toFixed(1), phase:d.phase, waveIndex:d.waveIndex, waveIndex1:d.waveIndex+1,
    lives:d.lives, gold:d.gold, kills:d.kills, leaks:d.leaks, elapsed:+d.elapsed.toFixed(1), goldEarned:d.goldEarned,
    result:d.result, towers:d.towers.map(t=>({slot:t.slot,type:t.type,branch:t.branch,level:t.level})),
    doneCount:done.filter(Boolean).length, actionCount:log.length, actions:log, events,
    modal: dbg.state.modal && dbg.state.modal.kind
  };
})()
`;

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(300);
  await session.eval(`window.__VERDANT_DEBUG__.start(${JSON.stringify(RUN_DIFF)}, ${JSON.stringify(LEVEL)})`);
  if (OVERRIDE) {
    await session.eval(`(() => { const dst=window.VGData.DIFFICULTIES[${JSON.stringify(RUN_DIFF)}]; Object.assign(dst, ${JSON.stringify(OVERRIDE)}); })()`);
    await session.eval(`window.__VERDANT_DEBUG__.start(${JSON.stringify(RUN_DIFF)}, ${JSON.stringify(LEVEL)})`);
  }
  await sleep(200);
  const result = await session.eval(botSource);
  const summary = {
    guard: result.guard, simTime: result.simTime, phase: result.phase, waveIndex1: result.waveIndex1,
    lives: result.lives, gold: result.gold, kills: result.kills, leaks: result.leaks,
    elapsed: result.elapsed, goldEarned: result.goldEarned, result: result.result,
    towers: result.towers.map(t => t.slot + ':' + t.type + ':' + (t.branch || '-') + t.level).join(' '),
    doneCount: result.doneCount, actionCount: result.actionCount,
    lastActions: (result.actions || []).slice(-8).map(a => a.t + ' ' + a.act + ' ' + a.slot + ' ' + (a.branch || a.type || '') + (a.level || '')).join(' | '),
    events: result.events,
    modal: result.modal
  };
  fs.writeFileSync(LEVEL === 'farm' ? 'test/farm-result.json' : 'test/last-result.json', JSON.stringify(summary, null, 2));
  console.log(JSON.stringify({
    phase: summary.phase, lives: summary.lives, leaks: summary.leaks, elapsed: summary.elapsed,
    goldEarned: summary.goldEarned, stars: summary.result && summary.result.stars,
    towers: summary.towers, leaksEvents: summary.events.filter(e => e.leaks > 0 || e.phase === 'victory' || e.phase === 'defeat')
  }));
  await sleep(1000);
  await session.screenshot(LEVEL === 'farm' ? 'screenshots/11-farmrun-result.png' : 'screenshots/11-fullrun-result.png');
  if (LEVEL === 'forest' && RUN_DIFF === 'normal' && result.phase === 'victory') {
    fs.copyFileSync('screenshots/11-fullrun-result.png', 'screenshots/final/06-victory.png');
  }
  console.log('result modal', await session.eval(`({modal: window.__VERDANT_DEBUG__.state.modal && window.__VERDANT_DEBUG__.state.modal.kind, title: document.querySelector('.modal-title') && document.querySelector('.modal-title').textContent})`));
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('FULLRUN FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
