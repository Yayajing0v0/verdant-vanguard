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
  await ev(`window.__VERDANT_DEBUG__.gold(20000)`);
  const coords = await ev(`window.VGData.SLOTS`);
  const slots = {pea:10, snow:7, sun:4, nut:2};
  const rows = [];
  for (const type of ['pea','snow','sun','nut']) {
    const slot = slots[type];
    await ev(`window.__VERDANT_DEBUG__.build(${slot}, '${type}', true)`);
    await sleep(80);
    await session.clickLogical(coords[slot].x, coords[slot].y); await sleep(160);
    async function reopenTower() {
      await session.clickLogical(coords[slot].x, coords[slot].y); await sleep(160);
    }
    async function upgradeToNext() {
      await ev(`document.querySelector('#popover [data-opt="0"]').click()`); await sleep(140);
      const hidden = await ev(`document.getElementById('popover').classList.contains('hidden')`);
      assert.equal(hidden, true, 'clicking an upgrade should auto-close the popover');
      await reopenTower();
    }
    async function meas(stage) {
      return await ev(`(() => {
        const a=document.getElementById('app').getBoundingClientRect(), k=a.width/1280, p=document.getElementById('popover'), r=p.getBoundingClientRect();
        const cards=Array.from(p.querySelectorAll('[data-opt],.pop-sell,.pop-max')).map(b=>{const q=b.getBoundingClientRect(); return {cls:b.className, txt:b.innerText.replace(/\\s+/g,' ').slice(0,30), w:Math.round(q.width/k), h:Math.round(q.height/k), sw:b.scrollWidth, cw:b.clientWidth};});
        const rect={x:Math.round((r.x-a.x)/k),y:Math.round((r.y-a.y)/k),w:Math.round(r.width/k),h:Math.round(r.height/k)};
        const sellBtn=p.querySelector('.pop-sell'); const sellCss=sellBtn?getComputedStyle(sellBtn):null; const rgb=sellCss?String(sellCss.backgroundColor).match(/\\d+/g):null;
        return {stage:${JSON.stringify(stage)}, rect, inBounds:rect.x>=0&&rect.y>=64&&rect.x+rect.w<=1280&&rect.y+rect.h<=645,
          cards, detail:(p.querySelector('#pop-detail')||{}).innerText||'',
          footerNote:(p.querySelector('.pop-footer-note')||{}).textContent||'',
          shovel:!!p.querySelector('.pop-sell .pop-sell-icon'),
          sellButtons:p.querySelectorAll('.pop-sell').length,
          sellRgb:rgb?rgb.slice(0,3).map(Number):null};
      })()`);
    }
    rows.push({type, s1: await meas('L1')});
    await upgradeToNext();
    rows.push({type, s2: await meas('L2')});
    await upgradeToNext();
    rows.push({type, s3: await meas('L3')});
    for (const row of rows.filter(r=>r.type===type)) {
      for (const key of ['s1','s2','s3']) {
        if (!row[key]) continue;
        const m = row[key];
        assert.equal(m.inBounds, true, `${type} ${key} should stay inside the stage`);
        const expectedW = key === 's1' ? 332 : (key === 's2' ? 244 : 228);
        assert.equal(m.rect.w, expectedW, `${type} ${key} popover width should be ${expectedW}px (got ${m.rect.w})`);
        assert.equal(m.footerNote, '', 'the invested/refund footnote should be gone');
        assert.equal(m.shovel, true, 'the sell button should carry a shovel icon');
        assert.equal(m.sellButtons, 1);
        assert.ok(m.sellRgb && m.sellRgb[0] > m.sellRgb[1] * 1.5 && m.sellRgb[0] > m.sellRgb[2] * 1.2, `${type} ${key} sell button should be red (got ${m.sellRgb})`);
        assert.ok(m.cards.every(c=>c.sw <= c.cw + 1), `${type} ${key} cards should not clip horizontally`);
      }
    }
    // sell
    await ev(`document.querySelector('#popover .pop-sell').click()`); await sleep(150);
    const after = await ev(`({hidden:document.getElementById('popover').classList.contains('hidden'), tower: window.__VERDANT_DEBUG__.state.run.towers.some(t=>t.slot===${slot})})`);
    rows.push({type, sold: after});
  }
  console.log(JSON.stringify(rows, null, 1));
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('UPGRADE POPOVER TEST FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
