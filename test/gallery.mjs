import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const session = new BrowserSession();
try {
  await session.launch(1280, 1200);
  await session.goto(pathToFileURL(path.resolve('test/gallery.html')).href);
  await session.waitFor('window.__galleryReady === true', 10000);
  await new Promise(r => setTimeout(r, 300));
  await session.screenshot('screenshots/gallery.png');
  console.log('GALLERY OK', JSON.stringify(session.errors));
} catch (e) {
  console.error('GALLERY FAILED', e, JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
