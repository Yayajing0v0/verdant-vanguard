import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const state = () => session.eval(`(() => { const s = window.__VERDANT_DEBUG__.state; const r = s.run; return r ? {
  mode:s.mode, phase:r.phase, waveIndex:r.waveIndex, gold:r.gold, lives:r.lives, prepTimer:+r.prepTimer.toFixed(2),
  towers:r.towers.map(t=>({id:t.id,type:t.type,branch:t.branch,level:t.level,slot:t.slot,guards:(t.guards||[]).map(g=>({hp:+g.hp.toFixed(1),dead:g.dead})),rally:t.rally||null})),
  hero:{x:+r.hero.x.toFixed(0),y:+r.hero.y.toFixed(0),moving:r.hero.moving,hp:+r.hero.hp.toFixed(0),dead:r.hero.dead},
  selectedSlot:r.selectedSlot, targeting:r.targeting, enemies:r.enemies.length, kills:r.kills, leaks:r.leaks,
  skillCd:{vine:+r.skills.vine.cd.toFixed(1),cherry:+r.skills.cherry.cd.toFixed(1)}, effects:r.effects.length,
  tutorial:r.tutorialStep, modal: s.modal && s.modal.kind
} : {mode:s.mode}; })()`);

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(300);
  await session.eval(`document.getElementById('btn-start').click()`);
  await sleep(350);

  // actual pointer click on empty planting spot
  await session.clickLogical(595, 375);
  await sleep(250);
  const popVisible = await session.eval(`!document.getElementById('popover').classList.contains('hidden')`);
  console.log('1) slot click -> popover', popVisible, 'state', JSON.stringify(await state()));
  console.log('   options', await session.eval(`Array.from(document.querySelectorAll('#popover [data-opt]')).map(b=>b.innerText.replace(/\\n/g,' | '))`));
  console.log('   popRect', await session.eval(`(() => { const r=document.getElementById('popover').getBoundingClientRect(); const a=document.getElementById('app').getBoundingClientRect(); return {x:Math.round((r.x-a.x)/(a.width/1280)),y:Math.round((r.y-a.y)/(a.height/720)),w:Math.round(r.width/(a.width/1280)),h:Math.round(r.height/(a.height/720))}; })()`));
  await session.screenshot('screenshots/03-build-popover.png');

  // pick peashooter with the real mouse
  const optRect = await session.eval(`(() => { const r=document.querySelector('#popover [data-opt="0"]').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
  await session.clickAt(optRect.x, optRect.y);
  await sleep(300);
  let s = await state();
  console.log('2) build pea', JSON.stringify(s));
  await session.screenshot('screenshots/04-upgrade-popover.png');
  console.log('   branches', await session.eval(`Array.from(document.querySelectorAll('#popover [data-opt]')).map(b=>b.innerText.replace(/\\n/g,' | '))`));

  // give gold for upgrades
  await session.eval(`window.__VERDANT_DEBUG__.gold(1000)`);
  await session.eval(`document.querySelector('#popover [data-opt="0"]').click()`);
  await sleep(250);
  s = await state(); console.log('3) upgrade to L2 (popover should auto-close)', JSON.stringify(s.towers), 'selected', s.selectedSlot);
  // Upgrading closes the panel: click the tower again to inspect the next upgrade.
  await session.clickLogical(595, 375); await sleep(180);
  await session.screenshot('screenshots/05-level3-popover.png');
  console.log('   L3 options', await session.eval(`Array.from(document.querySelectorAll('#popover [data-opt]')).map(b=>b.innerText.replace(/\\n/g,' | '))`));
  await session.eval(`document.querySelector('#popover [data-opt="0"]').click()`);
  await sleep(250);
  s = await state(); console.log('4) upgrade to L3', JSON.stringify(s.towers), 'gold', s.gold);
  // Reopen the max-level panel for the screenshot.
  await session.clickLogical(595, 375); await sleep(180);
  await session.screenshot('screenshots/06-max-tower-popover.png');

  // close popover by pressing Escape
  await session.key('Escape', 'Escape', 27);
  await sleep(100);
  console.log('5) after Esc', await session.eval(`document.getElementById('popover').classList.contains('hidden')`));

  // click ground to move hero
  await session.clickLogical(690, 470);
  await sleep(150);
  s = await state(); console.log('6) hero move', JSON.stringify(s.hero), 'selected', s.selectedSlot);

  // build sunflower and nut via debug and check guard post
  await session.eval(`window.__VERDANT_DEBUG__.build(4, 'sun', true)`);
  await session.eval(`window.__VERDANT_DEBUG__.build(5, 'nut', true)`);
  await sleep(100);
  s = await state(); console.log('7) extra towers', JSON.stringify(s.towers));
  await session.screenshot('screenshots/07-towers-on-map.png');

  // start wave via keyboard Space
  await session.key(' ', 'Space', 32);
  await sleep(150);
  s = await state(); console.log('8) start wave', s.phase, s.waveIndex);
  await session.eval(`window.__VERDANT_DEBUG__.tick(2.4)`);
  await sleep(200);
  s = await state(); console.log('9) after tick', JSON.stringify(s));
  await session.screenshot('screenshots/08-wave-start.png');

  // select vine via button and click canvas
  await session.eval(`document.getElementById('btn-vine').click()`);
  await sleep(100);
  s = await state(); console.log('10) targeting', s.targeting, 'popoverHidden', await session.eval(`document.getElementById('popover').classList.contains('hidden')`));
  await session.clickLogical(1000, 400);
  await sleep(250);
  s = await state(); console.log('11) after vine', JSON.stringify({targeting:s.targeting, cd:s.skillCd, effects:s.effects, enemies:s.enemies}));
  await session.screenshot('screenshots/09-vine.png');

  // check save exists and reload -> continue
  await sleep(200);
  console.log('12) save wrapper', await session.eval(`JSON.parse(localStorage.getItem('verdant_save_v5')).snapshot.waveIndex`));
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(500);
  console.log('13) after reload continue button visible', await session.eval(`!document.getElementById('btn-continue').classList.contains('hidden')`), await session.eval(`document.getElementById('continue-sub').innerText`));
  await session.screenshot('screenshots/10-menu-continue.png');
  await session.eval(`document.getElementById('btn-continue').click()`);
  await sleep(400);
  s = await state(); console.log('14) resumed', JSON.stringify(s));
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('INTERACTION FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
