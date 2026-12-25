import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
const click = (id) => ev(`document.getElementById(${JSON.stringify(id)}).click()`);
const modalKind = () => ev(`window.__VERDANT_DEBUG__.state.modal && window.__VERDANT_DEBUG__.state.modal.kind`);
const modalTitle = () => ev(`(document.querySelector('#modal-card .modal-title')||{}).textContent||''`);
const pressModal = (action) => ev(`document.querySelector('#modal-card [data-action="${action}"]').click()`);
const st = () => ev(`(() => { const s=window.__VERDANT_DEBUG__.state; const r=s.run; return {mode:s.mode, modal:s.modal&&s.modal.kind, diff:s.difficulty, sound:s.settings.sound, save:!!s.pendingSave, phase:r&&r.phase, elapsed:r&&+r.elapsed.toFixed(1), gold:r&&r.gold, towers:r&&r.towers.length, wave:r&&r.waveIndex, lives:r&&r.lives}; })()`);

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(400);
  let s = await st();
  assert.equal(s.mode, 'menu');

  // help
  await click('btn-help'); await sleep(150);
  assert.equal(await modalKind(), 'help');
  assert.equal(await modalTitle(), '守卫者手册');
  assert.ok(await ev(`document.querySelectorAll('#modal-card canvas[data-icon]').length >= 4`));
  await session.screenshot('screenshots/12-help.png');
  await session.key('Escape', 'Escape', 27);
  await sleep(100);
  assert.equal(await modalKind(), null);

  // sound toggle
  await click('btn-menu-sound'); await sleep(80);
  s = await st(); assert.equal(s.sound, false);
  assert.ok(await ev(`document.getElementById('btn-sound').classList.contains('is-muted')`));
  assert.equal(await ev(`document.getElementById('btn-menu-sound').textContent`), '音效：关');
  await click('btn-menu-sound'); await sleep(80);
  s = await st(); assert.equal(s.sound, true);

  // difficulty switch
  await ev(`document.querySelector('[data-diff="hard"]').click()`); await sleep(80);
  s = await st(); assert.equal(s.diff, 'hard');
  assert.equal(await ev(`document.querySelector('#difficulty-group .is-active').getAttribute('data-diff')`), 'hard');
  await ev(`document.querySelector('[data-diff="normal"]').click()`); await sleep(80);

  // start run
  await click('btn-start'); await sleep(250);
  s = await st(); assert.equal(s.mode, 'game'); assert.equal(s.phase, 'prep'); assert.equal(s.towers, 0);

  // pause + resume
  await session.key('p', 'KeyP', 80); await sleep(150);
  assert.equal(await modalKind(), 'pause');
  assert.equal(await modalTitle(), '稍作休整');
  await session.screenshot('screenshots/13-pause.png');
  await pressModal('resume'); await sleep(100);
  assert.equal(await modalKind(), null);

  // tick a little and return to camp via pause
  await ev(`window.__VERDANT_DEBUG__.tick(1.25)`);
  await session.key('p', 'KeyP', 80); await sleep(120);
  await pressModal('camp'); await sleep(200);
  s = await st(); assert.equal(s.mode, 'menu'); assert.ok(s.save); assert.equal(s.modal, null);
  assert.ok(await ev(`!document.getElementById('btn-continue').classList.contains('hidden')`));
  const sub = await ev(`document.getElementById('continue-sub').textContent`);
  assert.ok(/标准/.test(sub) && /第 1 波/.test(sub));
  assert.ok((await ev(`document.getElementById('menu-record').textContent`)).length > 0);

  // start new while save exists -> confirm -> cancel
  await click('btn-start'); await sleep(150);
  assert.equal(await modalKind(), 'confirm');
  assert.match(await modalTitle(), /新的一局/);
  await pressModal('a2'); await sleep(80);
  assert.equal(await modalKind(), null);

  // continue
  await click('btn-continue'); await sleep(250);
  s = await st(); assert.equal(s.mode, 'game'); assert.ok(s.elapsed >= 1.2);
  const elapsed0 = s.elapsed;

  // pause -> restart -> confirm -> recreate
  await session.key('p', 'KeyP', 80); await sleep(120);
  await pressModal('restart'); await sleep(120);
  assert.equal(await modalKind(), 'confirm');
  await pressModal('a1'); await sleep(250);
  s = await st(); assert.equal(s.mode, 'game'); assert.ok(s.elapsed < 0.7); assert.equal(s.gold, 280); assert.equal(s.modal, null);
  assert.ok(s.elapsed < elapsed0);

  // home top button opens confirm, then back
  await ev(`document.getElementById('btn-menu').click()`); await sleep(120);
  assert.equal(await modalKind(), 'confirm');
  await pressModal('a0'); await sleep(80);
  assert.equal(await modalKind(), null);
  assert.equal((await st()).mode, 'game');

  // win via debug to test result modal and records
  await ev(`window.__VERDANT_DEBUG__.finish(true)`); await sleep(850);
  assert.equal(await modalKind(), 'result');
  assert.equal(await modalTitle(), '绿荫长存！');
  await session.screenshot('screenshots/14-victory-modal.png');
  const rec = await ev(`window.__VERDANT_DEBUG__.state.records.normal`);
  assert.equal(rec.wins, 1); assert.ok(rec.bestStars >= 1);
  assert.equal(await ev(`!!localStorage.getItem('verdant_save_v4')`), false);

  // again -> new run with zero elapsed
  await pressModal('again'); await sleep(250);
  s = await st(); assert.equal(s.mode, 'game'); assert.equal(s.modal, null); assert.equal(s.phase, 'prep'); assert.ok(s.elapsed < 0.7);

  // return to camp via pause and verify record text
  await session.key('Escape', 'Escape', 27); await sleep(100);
  await pressModal('camp'); await sleep(200);
  assert.match(await ev(`document.getElementById('menu-record').textContent`), /已通关/);

  console.log('UI FLOWS OK');
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('UI FLOWS FAILED', e);
  console.error('state', JSON.stringify(await st().catch(() => null)));
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
