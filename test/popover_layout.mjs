import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await session.eval(`window.__VERDANT_DEBUG__.start('normal')`);
  await sleep(250);
  const coords = await session.eval(`window.VGData.SLOTS`);
  const rows = [];
  for (let i = 0; i < coords.length; i++) {
    const c = coords[i];
    await session.clickLogical(c.x, c.y);
    await sleep(120);
    const info = await session.eval(`(() => {
      const a = document.getElementById('app').getBoundingClientRect();
      const s = a.width / 1280;
      const p = document.getElementById('popover');
      if (p.classList.contains('hidden')) return {hidden:true};
      const r = p.getBoundingClientRect();
      const buttons = Array.from(p.querySelectorAll('button')).map(b => { const br=b.getBoundingClientRect(); return {w:+br.width.toFixed(1),h:+br.height.toFixed(1),sw:b.scrollWidth,cw:b.clientWidth,text:b.innerText.replace(/\\s+/g,' ').slice(0,24)}; });
      return {x:+((r.x-a.x)/s).toFixed(0), y:+((r.y-a.y)/s).toFixed(0), w:+(r.width/s).toFixed(0), h:+(r.height/s).toFixed(0), buttons};
    })()`);
    const local = {x: info.x, y: info.y, w: info.w, h: info.h};
    const inBounds = !info.hidden && info.x >= 0 && info.y >= 64 && info.x + info.w <= 1280 && info.y + info.h <= 645;
    const overlapTop = !info.hidden && info.y < 64;
    const overlapBottom = !info.hidden && info.y + info.h > 645;
    const badBtn = info.buttons ? info.buttons.filter(b => b.sw > b.cw + 1 || b.w === 0 || b.h === 0) : [];
    rows.push({slot:i, click:[c.x,c.y], pop: info.hidden ? 'HIDDEN' : local, inBounds, overlapTop, overlapBottom, badBtns: badBtn.length, buttons: info.buttons ? info.buttons.length : 0});
    if (!info.hidden) await session.eval(`document.querySelector('#popover .pop-close').click()`);
    await sleep(60);
  }
  console.log(JSON.stringify(rows, null, 1));
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('POPOVER LAYOUT FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
