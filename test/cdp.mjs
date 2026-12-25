import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

export class BrowserSession {
  constructor() {
    this.proc = null;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.logs = [];
    this.errors = [];
    this.profile = null;
    this.port = null;
    this.width = 1440;
    this.height = 900;
  }

  async launch(width = 1440, height = 900) {
    this.width = width;
    this.height = height;
    this.profile = path.resolve('test', '.edge-profile-' + Date.now() + '-' + Math.floor(Math.random() * 10000));
    await fs.mkdir(this.profile, { recursive: true });
    this.proc = spawn(EDGE, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--disable-extensions', '--disable-background-networking', '--disable-sync',
      '--disable-features=msEdgeFirstRunExperience,msEdgeSidebar,Translate',
      '--hide-scrollbars', '--mute-audio', '--disable-component-update',
      '--remote-debugging-port=0', '--user-data-dir=' + this.profile,
      '--window-size=' + width + ',' + height, '--force-device-scale-factor=1',
      'about:blank'
    ], { stdio: 'ignore', windowsHide: true });

    let port = null;
    const portFile = path.join(this.profile, 'DevToolsActivePort');
    for (let i = 0; i < 120; i++) {
      try {
        const txt = await fs.readFile(portFile, 'utf8');
        port = parseInt(txt.split(/\r?\n/)[0], 10);
        if (port) break;
      } catch (e) { /* not ready */ }
      await sleep(200);
    }
    if (!port) throw new Error('Edge DevTools port was not available');
    this.port = port;

    let page = null;
    for (let i = 0; i < 50; i++) {
      const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      page = list.find(t => t.type === 'page');
      if (page) break;
      await sleep(150);
    }
    if (!page) throw new Error('No page target');
    this.ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => this._onMessage(ev));

    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Log.enable');
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  }

  _onMessage(ev) {
    let msg;
    try { msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8')); }
    catch (e) { return; }
    if (msg.id && this.pending.has(msg.id)) {
      const p = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error)));
      else p.resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      this.errors.push('EXCEPTION: ' + (d.exception && (d.exception.description || d.exception.value) || d.text));
    } else if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args.map(a => a.value != null ? String(a.value) : (a.description || a.type)).join(' ');
      if (msg.params.type === 'error' || msg.params.type === 'warning') this.errors.push('CONSOLE ' + msg.params.type + ': ' + text);
      this.logs.push(msg.params.type + ': ' + text);
    } else if (msg.method === 'Log.entryAdded') {
      const e = msg.params.entry;
      if (e.level === 'error') this.errors.push('LOG: ' + e.text + (e.url ? ' @ ' + e.url : ''));
      this.logs.push(e.level + ': ' + e.text);
    }
  }

  send(method, params) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }

  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error('Page eval failed: ' + (d.exception && (d.exception.description || d.exception.value) || d.text));
    }
    return r.result ? r.result.value : undefined;
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await this.waitFor('document.readyState === "complete"', 20000);
    await sleep(450);
  }

  async waitFor(expr, timeout = 10000, step = 120) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try { if (await this.eval('!!(' + expr + ')')) return true; } catch (e) { /* navigating */ }
      await sleep(step);
    }
    throw new Error('waitFor timed out: ' + expr);
  }

  async screenshot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await fs.mkdir(path.dirname(path.resolve(file)), { recursive: true });
    await fs.writeFile(file, Buffer.from(r.data, 'base64'));
    return file;
  }

  async mouse(type, x, y, extra = {}) {
    await this.send('Input.dispatchMouseEvent', Object.assign({ type, x, y }, extra));
  }

  async clickAt(x, y, button = 'left') {
    await this.mouse('mouseMoved', x, y, { button: 'none' });
    await this.mouse('mousePressed', x, y, { button, clickCount: 1, buttons: button === 'left' ? 1 : 2 });
    await this.mouse('mouseReleased', x, y, { button, clickCount: 1, buttons: 0 });
    await sleep(70);
  }

  async clickLogical(lx, ly, button = 'left') {
    const rect = await this.eval(`(() => { const r = document.getElementById('stage').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; })()`);
    const x = rect.x + lx / 1280 * rect.w;
    const y = rect.y + ly / 720 * rect.h;
    await this.clickAt(x, y, button);
    return { x, y };
  }

  async key(key, code, windowsVirtualKeyCode, modifiers = 0) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: code || key, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode, modifiers });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: code || key, windowsVirtualKeyCode, nativeVirtualKeyCode: windowsVirtualKeyCode, modifiers });
    await sleep(80);
  }

  async close() {
    try { if (this.ws) this.ws.close(); } catch (e) { /* ignore */ }
    if (this.proc && this.proc.pid) {
      try { execFileSync('taskkill', ['/PID', String(this.proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch (e) { /* ignore */ }
    }
    if (this.profile) {
      await sleep(180);
      try { await fs.rm(this.profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 120 }); } catch (e) { /* profile cleanup is best-effort */ }
    }
  }
}
