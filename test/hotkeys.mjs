import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await ev(`window.__VERDANT_DEBUG__.start('normal')`); await sleep(200);
  dbg: {
    await session.clickLogical(595, 375); await sleep(120);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.run.selectedSlot`), 0);
    await session.key('3', 'Digit3', 51); await sleep(150);
    let s = await state(session);
    assert.equal(s.towers.length, 1); assert.equal(s.towers[0].type, 'sun'); assert.equal(s.gold, 220);
    // key 1 upgrades to gold L2
    await session.key('1', 'Digit1', 49); await sleep(150);
    s = await state(session);
    assert.equal(s.towers[0].branch, 'gold'); assert.equal(s.towers[0].level, 2); assert.equal(s.gold, 70);
    // upgrading auto-closes the popover, so reopen the tower before trying the next key upgrade
    assert.equal(await ev(`document.getElementById('popover').classList.contains('hidden')`), true);
    await session.clickLogical(595, 375); await sleep(150);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.run.selectedSlot`), 0);
    // key 1 again insufficient for L3 -> remains L2, toast appears
    await session.key('1', 'Digit1', 49); await sleep(150);
    s = await state(session);
    assert.equal(s.towers[0].level, 2);
    assert.ok((await ev(`document.getElementById('toasts').innerText`)).includes('金币不足'));
    // speed F
    await session.key('f', 'KeyF', 70); await sleep(80);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.speed`), 2);
    assert.equal(await ev(`document.getElementById('speed-label').textContent`), '2×');
    await session.key('f', 'KeyF', 70); await sleep(80);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.speed`), 1);
    // ability targeting + right click cancel
    await session.key('Escape', 'Escape', 27); await sleep(80); // closes popover
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.run.selectedSlot`), null);
    await session.key('q', 'KeyQ', 81); await sleep(80);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.run.targeting`), 'vine');
    const r = await session.clickLogical(600, 400, 'right'); await sleep(120);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.run.targeting`), null);
    // q + actual click casts
    await session.key('q', 'KeyQ', 81); await sleep(80);
    await session.clickLogical(600, 400); await sleep(150);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.run.targeting`), null);
    assert.ok(await ev(`window.__VERDANT_DEBUG__.state.run.skills.vine.cd > 0`));
    // sound M toggles
    await session.key('m', 'KeyM', 77); await sleep(80);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.settings.sound`), false);
    await session.key('m', 'KeyM', 77); await sleep(80);
    // Space starts wave from prep
    await session.key(' ', 'Space', 32); await sleep(120);
    assert.equal(await ev(`window.__VERDANT_DEBUG__.state.run.phase`), 'wave');
    console.log('HOTKEYS OK');
    console.log('ERRORS', JSON.stringify(session.errors));
  }
} catch (e) {
  console.error('HOTKEYS FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }

async function state(s) {
  return await s.eval(`(() => { const r=window.__VERDANT_DEBUG__.state.run; return {gold:r.gold,towers:r.towers.map(t=>({type:t.type,branch:t.branch,level:t.level})), selected:r.selectedSlot, targeting:r.targeting}; })()`);
}
