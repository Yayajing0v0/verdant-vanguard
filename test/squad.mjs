import { BrowserSession } from './cdp.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const session = new BrowserSession();
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const ev = (x) => session.eval(x);
const isGuardKey = (b) => typeof b === 'string' && /^s\d+_[012]$/.test(b);
const fresh = async (diff = 'normal') => {
  await ev(`window.__VERDANT_DEBUG__.start(${JSON.stringify(diff)})`);
  await sleep(100);
  await ev(`(() => { const d=window.__VERDANT_DEBUG__, r=d.state.run; r.prepTimer=99999; r.tutorialStep=0; d.state.settings.tutorialSeen=true; document.getElementById('coach').classList.add('hidden'); return true; })()`);
};

try {
  await session.launch(1440, 900);
  await session.goto(pathToFileURL(path.resolve('index.html')).href);
  await sleep(300);

  // 1) Prices: build price unchanged, every upgrade is 1.5x rounded to a whole coin.
  await fresh();
  const prices = await ev(`(() => {
    const D=window.VGData; const old={pea:[70,[[105,175],[110,185]]],snow:[95,[[105,175],[120,190]]],sun:[60,[[100,170],[110,190]]],nut:[85,[[110,185],[120,190]]]};
    const bad=[]; const rows=[];
    for (const type of D.TOWER_ORDER) {
      const def=D.TOWERS[type];
      if(def.base.cost!==old[type][0]) bad.push(type+':base '+def.base.cost);
      def.branches.forEach((b,bi)=>b.levels.forEach((l,li)=>{
        const expect=Math.round(old[type][1][bi][li]*1.5);
        rows.push(type+':'+b.id+':'+(li+2)+'='+l.cost);
        if(l.cost!==expect) bad.push(type+':'+b.id+':'+(li+2)+' '+l.cost+'!='+expect);
      }));
    }
    const d=window.__VERDANT_DEBUG__, r=d.state.run; d.gold(280); const t=d.build(0,'pea',false); const afterBuild=r.gold;
    const ok1=d.upgrade(t.id,'rapid',false); const afterUp=r.gold;
    return {bad, rows, afterBuild, afterUp, upOk:ok1};
  })()`);
  console.log('prices', JSON.stringify(prices));
  assert.equal(prices.bad.length, 0);
  assert.equal(prices.afterBuild, 210);
  assert.equal(prices.afterUp, 52);

  // 2) Sunflower output is reduced; the first coin still arrives one second after building.
  await fresh();
  const sun = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.gold(0); d.build(0,'sun',true);
    d.tick(1.05); const first=r.gold; d.tick(9.4); const second=r.gold;
    const st=D.getTowerStats('sun','gold',3);
    return {first, second, base:D.TOWERS.sun.base.coinInterval, gold2:D.TOWERS.sun.branches[0].levels[0].stats.coinInterval, gold3:st.coinInterval, solar2:D.TOWERS.sun.branches[1].levels[0].stats.coinInterval, solar3:D.TOWERS.sun.branches[1].levels[1].stats.coinInterval};
  })()`);
  console.log('sun', JSON.stringify(sun));
  assert.equal(sun.first, 4);
  assert.equal(sun.second, 4, 'with the period doubled, only the first payout lands in 10.45 seconds');
  assert.deepEqual([sun.base, sun.gold2, sun.gold3, sun.solar2, sun.solar3], [18, 16, 14, 20, 20]);

  // 3) Three soldiers, one third of the old per-guard stats, all within range on the road.
  await fresh();
  let squad = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    d.gold(5000); const t=d.build(10,'nut',false); const base={hp:t.guards[0].maxHp, dmg:D.getTowerStats('nut',null,1).guardDamage};
    d.upgrade(t.id,'iron',false); d.upgrade(t.id,'iron',false);
    const st=D.getTowerStats(t.type,t.branch,t.level), slot=D.SLOTS[t.slot];
    const info=t.guards.map(g=>({x:+g.x.toFixed(1),y:+g.y.toFixed(1),homeX:+g.homeX.toFixed(1),homeY:+g.homeY.toFixed(1),hp:g.maxHp,dead:g.dead,idx:g.idx}));
    const distPath=t.guards.map(g=>Math.min(...D.ROUTE_IDS.map(id=>Math.min(...D.PATHS[id].pts.map(p=>Math.hypot(p.x-g.homeX,p.y-g.homeY))))));
    return {base, count:t.guards.length, info, hp:st.guardMaxHp, dmg:st.guardDamage, armor:st.guardArmor, range:st.range,
      dists:t.guards.map(g=>Math.hypot(g.homeX-slot.x,g.homeY-slot.y)), distPath,
      rally:{x:t.rally.x,y:t.rally.y,route:t.rally.route,d:t.rally.d},
      spaces:[Math.hypot(t.guards[1].homeX-t.guards[0].homeX,t.guards[1].homeY-t.guards[0].homeY),Math.hypot(t.guards[2].homeX-t.guards[1].homeX,t.guards[2].homeY-t.guards[1].homeY)]};
  })()`);
  console.log('squad', JSON.stringify(squad));
  assert.equal(squad.count, 3);
  assert.ok(Math.abs(squad.base.hp * 3 - 170) < 0.1);
  assert.ok(Math.abs(squad.hp * 3 - 560) < 0.1);
  assert.ok(Math.abs(squad.dmg * 3 - 26) < 0.1);
  assert.ok(squad.dists.every(d => d <= squad.range + 0.01));
  assert.ok(squad.distPath.every(d => d <= 23), 'initial posts must be on a road');
  assert.ok(Math.abs(squad.spaces[0] - 20) < 3 && Math.abs(squad.spaces[1] - 20) < 3);

  // 4) A valid rally point moves all three posts; off-road and out-of-range points are rejected.
  squad = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    const t=r.towers[0], slot=D.SLOTS[t.slot], st=D.getTowerStats(t.type,t.branch,t.level);
    const invalidOff=d.rally(t.id, slot.x, slot.y);
    const pA=D.pointOnPath('A',20); const invalidRange=d.rally(t.id, pA.x, pA.y);
    let pick=null;
    for(const id of D.ROUTE_IDS){
      const pth=D.PATHS[id];
      for(let dd=120; dd<pth.total-120; dd+=11){
        const p=D.pointOnPath(id,dd);
        const posts=[-20,0,20].map(o=>D.pointOnPath(id,Math.max(0,dd+o)));
        const inside=posts.every(q=>Math.hypot(q.x-slot.x,q.y-slot.y)<=st.range-0.5);
        if(inside && Math.hypot(p.x-t.rally.x,p.y-t.rally.y)>45){ pick={x:+p.x.toFixed(2),y:+p.y.toFixed(2),route:id,d:dd}; break; }
      }
      if(pick) break;
    }
    const res=d.rally(t.id,pick.x,pick.y);
    const homes=t.guards.map(g=>({x:g.homeX,y:g.homeY}));
    const before=t.guards.map(g=>({x:g.x,y:g.y}));
    d.tick(1.8);
    const after=t.guards.map(g=>({x:g.x,y:g.y,dead:g.dead}));
    return {invalidOff, invalidRange, pick, res, homes, before, after, rally:t.rally,
      newDists:homes.map(h=>Math.hypot(h.x-slot.x,h.y-slot.y)), range:st.range,
      moved:homes.map((h,i)=>Math.hypot(h.x-before[i].x,h.y-before[i].y))};
  })()`);
  console.log('rally API', JSON.stringify(squad));
  assert.equal(squad.invalidOff.ok, false);
  assert.equal(squad.invalidRange.ok, false);
  assert.equal(squad.res.ok, true);
  assert.ok(squad.newDists.every(d => d <= squad.range + 0.01));
  assert.ok(squad.moved.every(d => d > 20));
  const arrive = squad.after.map((g,i)=>Math.hypot(g.x-squad.homes[i].x,g.y-squad.homes[i].y));
  assert.ok(arrive.every((d,i)=> squad.after[i].dead || d < 2.5), 'idle soldiers should settle back on the new posts');

  // 5) Three soldiers actively intercept three nearby zombies, one each.
  squad = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData;
    const t=r.towers[0]; const rd=t.rally; const total=D.PATHS[rd.route].total;
    const es=[32,48,64].map(o=>d.spawn('basic', rd.route, Math.min(total-2, rd.d+o)));
    d.tick(0.15);
    const blockers=es.map(e=>e.blocker);
    const before=t.guards.map(g=>({x:g.x,y:g.y}));
    d.tick(0.9);
    const moved=t.guards.map((g,i)=>Math.hypot(g.x-before[i].x,g.y-before[i].y));
    const afterTargets=t.guards.map(g=>g.targetId);
    const afterBlockers=es.map(e=>e.blocker);
    d.tick(6.4);
    const spent=es.map(e=>({dead:e.dead,hp:+e.hp.toFixed(1),x:+e.x.toFixed(1)}));
    return {blockers, afterBlockers, afterTargets, moved, spent, kills:r.kills, aliveGuards:t.guards.filter(g=>!g.dead).length};
  })()`);
  console.log('intercept', JSON.stringify(squad));
  assert.equal(new Set(squad.blockers).size, 3, 'each of the three soldiers should take a different zombie');
  assert.ok(squad.blockers.every(isGuardKey));
  assert.ok(squad.moved.every(d => d > 4), 'soldiers should step towards nearby zombies');
  assert.equal(new Set(squad.afterTargets.filter(x=>x!=null)).size, 3);
  assert.ok(squad.spent.some(e=>e.dead), 'at least one intercepted zombie should be defeated');

  // 6) Hero prioritises the zombie it is blocking over a further-along enemy in range.
  await fresh();
  const hero = await ev(`(() => {
    const d=window.__VERDANT_DEBUG__, r=d.state.run, D=window.VGData; const h=r.hero;
    const p=D.pointOnPath('A',700);
    h.x=p.x; h.y=p.y; h.moving=false; h.target=null; h.attackCd=0; h.stunT=0; h.hp=h.maxHp;
    const front=d.spawn('basic','A',680); const far=d.spawn('basic','A',780);
    d.tick(0.25);
    return {front:{hp:front.hp,maxHp:front.maxHp,blocker:front.blocker,dead:front.dead}, far:{hp:far.hp,maxHp:far.maxHp,blocker:far.blocker,dead:far.dead}, heroHp:h.hp, heroDead:h.dead};
  })()`);
  console.log('hero priority', JSON.stringify(hero));
  assert.equal(hero.front.blocker, 'hero');
  assert.ok(hero.front.hp < hero.front.maxHp || hero.front.dead, 'blocked front enemy should be shot first');
  assert.equal(hero.far.hp, hero.far.maxHp, 'a further-along enemy should not be chosen while hero is blocking');

  // 7) Real UI: button -> click road -> squad posts move; a bad click keeps the mode active.
  await fresh();
  await ev(`(() => { const d=window.__VERDANT_DEBUG__; d.gold(5000); d.build(10,'nut',false); })()`);
  const slot = await ev(`window.VGData.SLOTS[10]`);
  await session.clickLogical(slot.x, slot.y); await sleep(180);
  const hasBtn = await ev(`!!document.querySelector('#popover [data-pop-action="rally"]')`);
  assert.ok(hasBtn, 'nut tower popover should expose a rally button');
  const popSimple = await ev(`(() => { const p=document.getElementById('popover'); return {detail:!!p.querySelector('#pop-detail'), desc:!!p.querySelector('.branch-desc'), role:!!p.querySelector('.branch-tag'), text:p.innerText.replace(/\\s+/g,' ').trim()}; })()`);
  assert.equal(popSimple.detail, false, 'upgrade popover should not include the old description panel');
  assert.equal(popSimple.desc, false, 'upgrade cards should not include long descriptions');
  assert.equal(popSimple.role, false, 'upgrade cards should only show icon, name and price');
  await ev(`document.querySelector('#popover [data-pop-action="rally"]').click()`); await sleep(180);
  assert.ok(await ev(`window.__VERDANT_DEBUG__.state.run.rallying != null`));
  assert.ok(await ev(`document.getElementById('popover').classList.contains('hidden')`));
  const pick = await ev(`(() => { const D=window.VGData,r=window.__VERDANT_DEBUG__.state.run,t=r.towers[0],slot=D.SLOTS[t.slot],st=D.getTowerStats(t.type,null,1); for(const id of D.ROUTE_IDS){const pth=D.PATHS[id];for(let dd=120;dd<pth.total-120;dd+=9){const posts=[-20,0,20].map(o=>D.pointOnPath(id,dd+o)); if(posts.every(q=>Math.hypot(q.x-slot.x,q.y-slot.y)<st.range-4)&&Math.hypot(posts[1].x-t.rally.x,posts[1].y-t.rally.y)>35){const p=D.pointOnPath(id,dd);return {x:p.x,y:p.y,route:id,d:dd};}}} return null; })()`);
  assert.ok(pick, 'should find a UI rally test point');
  await session.clickLogical(slot.x, slot.y); await sleep(140);
  assert.ok(await ev(`window.__VERDANT_DEBUG__.state.run.rallying != null`), 'off-road click should keep rally mode active');
  await session.clickLogical(pick.x, pick.y); await sleep(220);
  const uiAfter = await ev(`(() => { const r=window.__VERDANT_DEBUG__.state.run,t=r.towers[0]; return {rallying:r.rallying, homes:t.guards.map(g=>({x:g.homeX,y:g.homeY})), rally:t.rally}; })()`);
  console.log('ui rally', JSON.stringify({hasBtn, pick, uiAfter}));
  assert.equal(uiAfter.rallying, null);
  assert.ok(Math.hypot(uiAfter.rally.x-pick.x,uiAfter.rally.y-pick.y) < 1.5);
  assert.ok(uiAfter.homes.some((h,i)=>Math.hypot(h.x-uiAfter.rally.x,h.y-uiAfter.rally.y) < 22));

  assert.equal(session.errors.length, 0, JSON.stringify(session.errors));
  console.log('SQUAD OK');
  console.log('ERRORS', JSON.stringify(session.errors));
  await session.screenshot('screenshots/squad-check.png');
} catch (e) {
  console.error('SQUAD FAILED', e);
  console.error('ERRORS', JSON.stringify(session.errors));
  process.exitCode = 1;
} finally { await session.close(); }
