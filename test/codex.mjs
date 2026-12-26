import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
try {
  await session.launch(1440, 1000);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(220);
  const link = await ev(`(() => { const a=document.getElementById('link-codex'); return a?{href:a.getAttribute('href'),target:a.getAttribute('target'),visible:!!a.offsetParent}:null; })()`);
  console.log('menu link', JSON.stringify(link));
  assert.ok(link && /图鉴\.html/.test(decodeURIComponent(link.href)));

  await session.goto(pathToFileURL(path.resolve('图鉴.html')).href);
  await session.waitFor(`document.documentElement.getAttribute('data-codex-ready') === '1'`, 15000);
  await sleep(200);
  const info = await ev(`(() => {
    const q=s=>Array.from(document.querySelectorAll(s));
    const canvasPixels = q('.tower-icon canvas').map(c=>{ try { const x=c.getContext('2d'); const d=x.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>8) n++; return n; } catch(e){ return -1; } });
    return {
      version: (document.getElementById('codex-version')||{}).textContent,
      plantGroups: q('.plant-group').length, plantCards: q('.plant-card').length,
      enemyCards: q('.enemy-card').length, skillCards: q('.skill-card').length,
      squadRows: q('#squad-table tbody tr').length,
      tinted: canvasPixels.length, emptyIcons: canvasPixels.filter(n=>n<100).length,
      texts: { peaCost: q('.plant-group[data-type="pea"] .price-line').map(e=>e.innerText.replace(/\\s+/g,' ')), squad: (document.getElementById('squad-facts')||{}).innerText||'', early: (document.getElementById('economy-card')||{}).innerText||'' },
      overflow: Array.from(document.querySelectorAll('.codex-main')).map(e=>e.scrollWidth>e.clientWidth+2),
      pageTitle: document.title,
      vgData: !!window.VGData, codex: !!window.VG_CODEX_DATA
    };
  })()`);
  console.log('codex', JSON.stringify(info));
  assert.equal(info.plantGroups, 6);
  assert.equal(info.plantCards, 26);
  assert.equal(info.enemyCards, 11);
  assert.equal(info.skillCards, 2);
  assert.equal(info.squadRows, 8);
  assert.ok(info.tinted === 26 && info.emptyIcons === 0, 'every plant card should render a tower icon');
  assert.ok(info.texts.peaCost.some(t=>t.includes('升级 158')));
  assert.ok(info.texts.squad.includes('62 px'));
  assert.ok(info.texts.early.includes('提前叫波'));
  assert.ok(info.texts.early.includes('自动开始'));
  assert.ok(!info.overflow.some(Boolean));
  assert.equal(info.version, '1.4');

  await session.screenshot('screenshots/codex.png');

  // Sticky section navigation: it must remain pinned after scrolling and after clicking a section.
  await ev(`(() => { document.documentElement.style.scrollBehavior='auto'; document.getElementById('squad').scrollIntoView(); return true; })()`);
  await sleep(160);
  const sticky1 = await ev(`(() => { const w=document.querySelector('.codex-nav-wrap').getBoundingClientRect(); const s=document.getElementById('squad').getBoundingClientRect(); return {top:+w.top.toFixed(1),height:+w.height.toFixed(1),scrollY:+scrollY.toFixed(0),sectionTop:+s.top.toFixed(1),links:document.querySelectorAll('.codex-nav a').length}; })()`);
  console.log('sticky nav', JSON.stringify(sticky1));
  assert.ok(sticky1.scrollY > 300, 'the page should actually be scrolled');
  assert.ok(Math.abs(sticky1.top) <= 1.5, 'nav should stay pinned at the top of the viewport');
  assert.ok(sticky1.height >= 34 && sticky1.links === 5);
  assert.ok(sticky1.sectionTop >= sticky1.height - 1, 'anchor scroll should leave the section below the pinned nav');
  await ev(`document.querySelector('.codex-nav a[href="#enemies"]').click()`); await sleep(140);
  const sticky2 = await ev(`(() => { const w=document.querySelector('.codex-nav-wrap').getBoundingClientRect(); const s=document.getElementById('enemies').getBoundingClientRect(); return {top:+w.top.toFixed(1),hash:location.hash,enemyTop:+s.top.toFixed(1),visible:!!document.querySelector('.codex-nav a[href="#enemies"]')}; })()`);
  console.log('sticky nav after anchor click', JSON.stringify(sticky2));
  assert.equal(sticky2.hash, '#enemies');
  assert.ok(Math.abs(sticky2.top) <= 1.5 && sticky2.visible);
  assert.ok(sticky2.enemyTop >= sticky1.height - 1);
  await session.screenshot('screenshots/codex-sticky.png');
  console.log('CODEX OK');
  console.log('ERRORS', JSON.stringify(session.errors));
  assert.equal(session.errors.length, 0, JSON.stringify(session.errors));
} catch (e) {
  console.error('CODEX FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
