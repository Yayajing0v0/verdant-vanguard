import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const session = new BrowserSession();
try {
  await session.launch(1440, 900);
  const url = pathToFileURL(path.resolve('index.html')).href;
  await session.goto(url);
  await new Promise(r => setTimeout(r, 900));
  await session.screenshot('screenshots/01-menu.png');
  const menuInfo = await session.eval(`(() => {
    const s = window.__VERDANT_DEBUG__ ? window.__VERDANT_DEBUG__.state : null;
    return {
      title: document.title,
      debug: !!window.__VERDANT_DEBUG__,
      mode: s && s.mode,
      difficulty: s && s.difficulty,
      save: s && !!s.pendingSave,
      stage: (() => { const c = document.getElementById('stage'); const r = c.getBoundingClientRect(); return {w:c.width,h:c.height,cssW:r.width,cssH:r.height,x:r.x,y:r.y}; })()
    };
  })()`);
  console.log('MENU', JSON.stringify(menuInfo));
  console.log('ERRORS', JSON.stringify(session.errors));
  await session.eval(`document.getElementById('btn-start').click()`);
  await new Promise(r => setTimeout(r, 700));
  await session.screenshot('screenshots/02-game-start.png');
  const gameInfo = await session.eval(`(() => {
    const d = window.__VERDANT_DEBUG__; if (!d || !d.state.run) return {noRun:true};
    const r = d.state.run;
    return { mode: d.state.mode, phase: r.phase, waveIndex: r.waveIndex, prepTimer: r.prepTimer, gold: r.gold, lives: r.lives, towers: r.towers.length, tutorialStep: r.tutorialStep };
  })()`);
  console.log('GAME', JSON.stringify(gameInfo));
  console.log('ERRORS2', JSON.stringify(session.errors));
} catch (e) {
  console.error('SMOKE FAILED', e);
  process.exitCode = 1;
} finally {
  await session.close();
}
