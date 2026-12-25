import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);

const auditSource = `(selectors) => {
  const app = document.getElementById('app').getBoundingClientRect();
  const scale = app.width / 1280;
  const out = [];
  for (const sel of selectors) {
    const els = Array.from(document.querySelectorAll(sel));
    for (const el of els) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const x = (r.x-app.x)/scale, y=(r.y-app.y)/scale;
      out.push({sel, id:el.id||'', text:(el.innerText||'').replace(/\\s+/g,' ').slice(0,26), x:+x.toFixed(1), y:+y.toFixed(1), w:+(r.width/scale).toFixed(1), h:+(r.height/scale).toFixed(1),
        overflowW: el.scrollWidth - el.clientWidth, overflowH: el.scrollHeight - el.clientHeight, outOfStage: x < -0.5 || y < -0.5 || x + r.width/scale > 1280.5 || y + r.height/scale > 720.5});
    }
  }
  return out;
}`;

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(400);

  const menuSels = ['.menu-kicker','.game-logo','.logo-top','.logo-bottom','.logo-en','.menu-tagline','.menu-pills','.menu-difficulty','.menu-label-row','#difficulty-group','.diff-btn','#difficulty-desc','#btn-start','.menu-links','.menu-foot','.menu-corner-note'];
  let arr = await ev(`(${auditSource})(${JSON.stringify(menuSels)})`);
  const menuBad = arr.filter(o => o.outOfStage || o.overflowW > 1 || (o.sel !== '.menu-panel' && o.id !== 'difficulty-group' && o.overflowH > 1 && !o.sel.includes('group') && o.sel !== '.menu-tagline' && o.sel !== '.game-logo'));
  console.log('MENU elements', arr.length, 'bad', JSON.stringify(menuBad));
  const menuBounds = await ev(`(() => { const a=document.getElementById('app').getBoundingClientRect(), p=document.querySelector('.menu-panel').getBoundingClientRect(), s=document.querySelector('.menu-foot').getBoundingClientRect(); const k=a.width/1280; return {panelTop:+((p.y-a.y)/k).toFixed(1), panelBottom:+((p.bottom-a.y)/k).toFixed(1), footBottom:+((s.bottom-a.y)/k).toFixed(1), appH:720}; })()`);
  console.log('MENU bounds', JSON.stringify(menuBounds));

  await ev(`window.__VERDANT_DEBUG__.start('normal')`); await sleep(400);
  const hudSels = ['#topbar','.hud-left','.hud-center','.hud-right','.crest','.stat-plate','.hud-btn','#hud-wave','#hud-wave-name','#hud-wave-sub','#bottombar','#hero-plate','.hero-name','.hero-status','.ability-btn','.ability-copy b','.ability-copy small','#btn-wave','#wave-btn-kicker','#wave-btn-main','#wave-btn-sub','#coach','#coach-text','#btn-vine','#btn-cherry'];
  arr = await ev(`(${auditSource})(${JSON.stringify(hudSels)})`);
  const hudBad = arr.filter(o => o.outOfStage || o.overflowW > 1 || o.overflowH > 2);
  console.log('HUD elements', arr.length, 'bad', JSON.stringify(hudBad, null, 1));
  const topOverlap = await ev(`(() => { const a=document.getElementById('app').getBoundingClientRect(), k=a.width/1280; const R=s=>{const r=document.querySelector(s).getBoundingClientRect(); return {l:(r.x-a.x)/k,t:(r.y-a.y)/k,r:(r.right-a.x)/k,b:(r.bottom-a.y)/k};}; const L=R('.hud-left'), C=R('.hud-center'), Rt=R('.hud-right'), H=R('#hero-plate'), A=R('.ability-group'), W=R('#btn-wave'), B=R('#bottombar'); return {leftCenterGap:+(C.l-L.r).toFixed(1), centerRightGap:+(Rt.l-C.r).toFixed(1), heroAbilityGap:+(A.l-H.r).toFixed(1), abilityWaveGap:+(W.l-A.r).toFixed(1), barBottom:+(B.b).toFixed(1), topbarBottom:+(R('#topbar').b).toFixed(1), coach:{top:R('#coach').t, bottom:R('#coach').b, left:R('#coach').l, right:R('#coach').r}}; })()`);
  console.log('HUD gaps', JSON.stringify(topOverlap));

  // Check overflow/clipping in help modal and pause modal
  await ev(`document.getElementById('btn-pause').click()`); await sleep(200);
  arr = await ev(`(${auditSource})(['.pause-card','.pause-card .modal-title','.pause-card .pause-stats','.pause-card .modal-body','.pause-card .modal-actions','.pause-card .modal-btn'])`);
  console.log('PAUSE audit', JSON.stringify(arr.filter(o => o.outOfStage || o.overflowW>2 || o.overflowH>2)));
  console.log('PAUSE card rect', JSON.stringify(await ev(`(() => { const a=document.getElementById('app').getBoundingClientRect(), k=a.width/1280, r=document.getElementById('modal-card').getBoundingClientRect(); return {x:+((r.x-a.x)/k).toFixed(0), y:+((r.y-a.y)/k).toFixed(0), w:+(r.width/k).toFixed(0), h:+(r.height/k).toFixed(0), scrollH:document.getElementById('modal-card').scrollHeight, clientH:document.getElementById('modal-card').clientHeight}; })()`)));
  await ev(`document.querySelector('#modal-card [data-action="resume"]').click()`); await sleep(100);

  // Open help from menu (return to camp first)
  await ev(`window.__VERDANT_DEBUG__.camp()`); await sleep(200);
  await ev(`document.getElementById('btn-help').click()`); await sleep(200);
  arr = await ev(`(${auditSource})(['.modal-card','.modal-title','.help-intro','.help-section-title','.help-step','.help-plant','.help-key-row','.modal-actions','.modal-btn'])`);
  console.log('HELP bad', JSON.stringify(arr.filter(o => o.outOfStage || o.overflowW>2 || o.overflowH>2), null, 1));
  console.log('HELP card rect', JSON.stringify(await ev(`(() => { const a=document.getElementById('app').getBoundingClientRect(), k=a.width/1280, r=document.getElementById('modal-card').getBoundingClientRect(); return {x:+((r.x-a.x)/k).toFixed(0), y:+((r.y-a.y)/k).toFixed(0), w:+(r.width/k).toFixed(0), h:+(r.height/k).toFixed(0), scrollH:document.getElementById('modal-card').scrollHeight, clientH:document.getElementById('modal-card').clientHeight}; })()`)));
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('LAYOUT AUDIT FAILED', e);
  process.exitCode = 1;
} finally { await session.close(); }
