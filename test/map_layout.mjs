import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(250);
  const info = await session.eval(`(() => {
    const D = window.VGData;
    const pts = [];
    for (const id of D.ROUTE_IDS) for (const p of D.PATHS[id].pts) pts.push({x:p.x,y:p.y,route:id});
    const pathDist = (x,y) => Math.min(...pts.map(p => Math.hypot(p.x-x,p.y-y)));
    const slots = D.SLOTS.map((s,i) => ({i,x:s.x,y:s.y,pathDist:pathDist(s.x,s.y)}));
    const pairMin = slots.map((a,i) => Math.min(...slots.filter((_,j)=>j!==i).map(b => Math.hypot(a.x-b.x,a.y-b.y))));
    const routeNames = D.ROUTE_IDS.map(id => ({id, name:D.PATHS[id].name, len:+D.PATHS[id].total.toFixed(0), pts:D.PATHS[id].pts.length}));
    const routeCoverage = Object.fromEntries(D.ROUTE_IDS.map(id => [id, D.SLOTS.filter(s => D.PATHS[id].pts.some(p => Math.hypot(p.x-s.x,p.y-s.y) <= 180)).length]));
    const waveRoutes = [];
    for (let w=0; w<D.WAVES.length; w++) waveRoutes.push(D.waveSpawns ? null : Array.from(new Set(D.buildWaveSpawns(w).map(s=>s.route))));
    return {
      routeNames, routeCount: D.ROUTE_IDS.length, slotCount: D.SLOTS.length,
      minSlotPath: Math.min(...slots.map(s=>s.pathDist)), slotsTooClose: slots.filter(s=>s.pathDist<48).map(s=>s.i),
      minSlotPair: Math.min(...pairMin), slots: slots.map((s,i)=>({i,x:s.x,y:s.y,pathDist:+s.pathDist.toFixed(0),nearestSlot:+pairMin[i].toFixed(0)})),
      routeCoverage, waveRoutes,
      heroStartPathDist: pathDist(D.HERO_START.x, D.HERO_START.y),
      pondPathDist: Math.min(...pts.map(p => Math.hypot(p.x-D.POND.x,p.y-D.POND.y))),
      pondNearestSlot: Math.min(...D.SLOTS.map(s => Math.hypot(s.x-D.POND.x,s.y-D.POND.y)))
    };
  })()`);
  console.log(JSON.stringify(info, null, 1));
  assert.equal(info.routeCount, 4);
  assert.ok(info.slotCount >= 16);
  assert.equal(info.slotsTooClose.length, 0, 'slots should not sit on the centerline of any road');
  assert.ok(info.minSlotPair >= 80, 'tower slots should be spaced apart');
  for (const id of ['A','B','C','D']) assert.ok(info.routeCoverage[id] >= 2, 'each route should have usable tower coverage');
  assert.ok(info.heroStartPathDist > 50, 'hero start should be off the road');
  assert.ok(info.pondPathDist > 60, 'pond should stay clear of roads');
  console.log('MAP LAYOUT OK');
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (e) {
  console.error('MAP LAYOUT FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
