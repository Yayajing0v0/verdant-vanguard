// Extracts the live balance numbers from js/data.js into docs/stats-data.json.
// Run with: node docs/extract_stats.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), sandbox, { filename: 'js/data.js' });
const D = sandbox.window.VGData;

const round = (n, d = 2) => Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : null;
const tierLabel = (tier) => tier === 1 ? '基础' : tier === 2 ? '二阶' : '三阶';
const ALL_TOWER_TYPES = D.TOWER_ORDER.concat(['bokchoy', 'cabbage']);
const SQUAD_TYPES = ['nut', 'bokchoy'];

const out = {
  version: '1.4',
  standard: { enemyHp: 1, enemyDmg: 1, goldMul: 1, lives: 20, startGold: 280 },
  difficulties: D.DIFFICULTY_ORDER.map(id => Object.assign({}, D.DIFFICULTIES[id])),
  towers: [],
  guards: [],
  enemies: [],
  hero: Object.assign({}, D.HERO),
  skills: D.SKILL_ORDER.map(id => Object.assign({}, D.SKILLS[id])),
  squad: Object.assign({}, D.SQUAD),
  earlyCall: Object.assign({}, D.EARLY_CALL),
  levels: [],
  waves: [],
  totals: {}
};

function statsOf(type, branchId, tier) {
  const def = D.TOWERS[type];
  if (!branchId) return Object.assign({}, def.base);
  const b = def.branches.find(x => x.id === branchId);
  return Object.assign({}, def.base, b.levels[tier - 2].stats);
}
function cumulativeOf(type, branchId, tier) {
  const def = D.TOWERS[type];
  let sum = def.base.cost;
  if (branchId) {
    const b = def.branches.find(x => x.id === branchId);
    for (let i = 0; i < tier - 1; i++) sum += b.levels[i].cost;
  }
  return sum;
}
function stageMeta(type, branchId, tier) {
  const def = D.TOWERS[type];
  if (!branchId) return { name: def.base.name, desc: def.base.desc, route: def.sceneTower ? '场景塔' : '基础', cost: def.base.cost, gains: '' };
  const b = def.branches.find(x => x.id === branchId);
  const st = b.levels[tier - 2];
  return { name: st.name, desc: st.desc, route: def.sceneTower ? '场景塔 · 成长路线' : b.name, cost: st.cost, gains: st.gains || '' };
}

function towerRow(type, branchId, tier) {
  const def = D.TOWERS[type];
  const meta = stageMeta(type, branchId, tier);
  const st = statsOf(type, branchId, tier);
  const isSquad = SQUAD_TYPES.includes(type);
  const shots = st.shots || 1;
  const directDps = (st.damage != null && st.interval) ? st.damage * shots / st.interval : null;
  const sustainedDps = directDps == null ? null : directDps + (st.burnDps || 0);
  const r = {
    type, typeName: def.name, role: def.role, route: meta.route, branchId: branchId || '', tier,
    tierLabel: tierLabel(tier), name: meta.name,
    sceneTower: !!def.sceneTower,
    cost: meta.cost, cumulative: cumulativeOf(type, branchId, tier),
    range: st.range, damage: st.damage == null ? null : st.damage, interval: st.interval == null ? null : st.interval, shots,
    directDps: round(directDps), sustainedDps: round(sustainedDps),
    burnDps: st.burnDps || 0, burnTime: st.burnTime || 0,
    slowPct: st.slowMul && st.slowMul < 1 ? Math.round((1 - st.slowMul) * 100) : 0, slowTime: st.slowTime || 0,
    splash: st.splash || 0, novaRadius: st.novaRadius || 0,
    bigChance: st.bigChance || 0, bigDamage: st.bigDamage || 0, bigStun: st.bigStun || 0,
    bigSplashMul: st.bigSplashMul || 1, bigScale: st.bigScale || 1,
    coinAmount: st.coinAmount || 0, coinInterval: st.coinInterval || 0, coinPerSec: st.coinInterval ? round(st.coinAmount / st.coinInterval, 3) : 0,
    projectile: st.projectile || '—', desc: meta.desc, gains: meta.gains
  };
  if (isSquad) {
    r.guard = {
      hp: st.guardMaxHp, damage: st.guardDamage, interval: st.guardInterval,
      dps: round(st.guardDamage / st.guardInterval), block: st.guardBlock,
      armor: st.guardArmor, respawn: st.guardRespawn, thornsPct: Math.round((st.guardThorns || 0) * 100),
      slam: st.guardSlam || 0, slamInterval: st.guardSlamInterval || 0,
      slamDps: st.guardSlam ? round(st.guardSlam / (st.guardSlamInterval || 1)) : 0,
      comboPct: Math.round((st.comboChance || 0) * 100)
    };
  }
  return r;
}

for (const type of ALL_TOWER_TYPES) {
  const def = D.TOWERS[type];
  out.towers.push(towerRow(type, null, 1));
  for (const b of def.branches) {
    for (let tier = 2; tier <= 3; tier++) out.towers.push(towerRow(type, b.id, tier));
  }
}
for (const type of SQUAD_TYPES) {
  const rows = out.towers.filter(t => t.type === type);
  for (const t of rows) {
    out.guards.push(Object.assign({
      type: t.type, typeName: t.typeName, route: t.route, tier: t.tier, tierLabel: t.tierLabel,
      name: t.name, cost: t.cost, cumulative: t.cumulative, rangeShown: t.range
    }, t.guard));
  }
}

for (const [key, e] of Object.entries(D.ENEMIES)) {
  out.enemies.push({
    id: key, name: e.name, hp: e.hp, speed: e.speed, armor: e.armor, gold: e.gold,
    leak: e.leak,
    meleeDamage: e.melee ? e.melee.damage : 0,
    meleeInterval: e.melee ? e.melee.interval : 0,
    meleeDps: e.melee ? round(e.melee.damage / e.melee.interval) : 0,
    air: !!e.air, popAt: e.popAt || 0, boss: !!e.boss, desc: e.desc,
    splitInto: e.splitInto || null, splitCount: e.splitCount || 0,
    deathBlast: e.deathBlast ? Object.assign({}, e.deathBlast) : null,
    danceSummons: e.danceSummons ? e.danceSummons.map(g => Object.assign({}, g)) : [],
    danceInterval: e.danceInterval || 0, dancePause: e.dancePause || 0
  });
}

function computeLevel(id, card) {
  D.useLevel(id);
  const waves = D.WAVES;
  let countInitial = 0, killGoldInitial = 0, bonusTotal = 0;
  let slimeChildrenTotal = 0, summonedTotal = 0, summonGoldTotal = 0;
  const outWaves = [];
  const farm = id === 'farm';
  for (let i = 0; i < waves.length; i++) {
    const w = waves[i];
    const comp = D.waveComposition(i);
    const count = w.groups.reduce((s, g) => s + g.count, 0);
    const baseKillGold = comp.reduce((s, c) => s + c.count * D.ENEMIES[c.type].gold, 0);
    const slimeIn = comp.find(c => c.type === 'slime');
    const slimeChildren = slimeIn ? slimeIn.count * (D.ENEMIES.slime.splitCount || 2) : 0;
    const slimeGold = slimeChildren * D.ENEMIES.slimelet.gold;
    let summoned = 0, summonGold = 0, summonChildren = 0;
    if (!farm && i === waves.length - 1) {
      summoned = 12;
      summonGold = summoned * D.ENEMIES.imp.gold;
    } else if (farm && i === waves.length - 1) {
      // 舞王每走 6 秒停下 1 秒；按最长路线走完约 60 秒估算，最多约 10 轮。
      const dancer = D.ENEMIES.dancer;
      const longest = Math.max.apply(null, D.ROUTE_IDS.map(r => D.PATHS[r].total));
      const cycles = Math.max(1, Math.floor((longest / dancer.speed) / (dancer.danceInterval || 6)));
      const groups = dancer.danceSummons || [];
      for (const g of groups) {
        const cfg = D.ENEMIES[g.type];
        summoned += cycles * g.count;
        if (cfg.splitInto) {
          const kids = cycles * g.count * (cfg.splitCount || 2);
          summonChildren += kids;
          summonGold += kids * D.ENEMIES[cfg.splitInto].gold;
        }
        summonGold += cycles * g.count * cfg.gold;
      }
    }
    countInitial += count; killGoldInitial += baseKillGold; bonusTotal += w.bonus;
    slimeChildrenTotal += slimeChildren; summonedTotal += summoned; summonGoldTotal += summonGold;
    const waveKillGold = baseKillGold + slimeGold;
    outWaves.push({
      wave: i + 1, name: w.name, count,
      slimeChildren, summoned, summonChildren,
      countTotal: count + slimeChildren + summoned + summonChildren,
      bonus: w.bonus, killGold: waveKillGold, summonGold,
      killGoldAll: waveKillGold + summonGold,
      totalGoldAll: waveKillGold + summonGold + w.bonus,
      composition: comp.map(c => ({ type: c.type, name: c.name, count: c.count })).sort((a, b) => {
        return Object.keys(D.ENEMIES).indexOf(a.type) - Object.keys(D.ENEMIES).indexOf(b.type);
      })
    });
  }
  const summonChildrenTotal = outWaves.reduce((s, w) => s + (w.summonChildren || 0), 0);
  const killGoldAll = killGoldInitial + slimeChildrenTotal * D.ENEMIES.slimelet.gold + summonGoldTotal;
  const totals = {
    levelId: id, levelName: card.name,
    countInitial, slimeChildrenTotal, summonedTotal, summonChildrenTotal,
    countTotal: countInitial + slimeChildrenTotal + summonedTotal + summonChildrenTotal,
    killGoldInitial, killGoldAll, summonGold: summonGoldTotal, bonusTotal,
    totalGoldAll: killGoldAll + bonusTotal,
    startGoldNormal: D.DIFFICULTIES.normal.startGold,
    availableWithoutSunflowerNormal: D.DIFFICULTIES.normal.startGold + killGoldAll + bonusTotal,
    summonNote: farm
      ? '按舞王沿最长路线最多约 10 轮、每轮 3 只橄榄球 + 3 只史莱姆（并各分裂 2 只小史莱姆）估算；实际以击杀时机为准'
      : '含僵王三阶段共 12 只小鬼'
  };
  return {
    id, chapter: card.chapter, name: card.name, subtitle: card.subtitle,
    totalWaves: card.totalWaves, buildable: card.buildable, scene: card.scene,
    bossName: D.MAP_META.bossName, homeWord: D.MAP_META.homeWord,
    waves: outWaves, totals
  };
}

for (const card of D.LEVEL_CARDS) {
  const lvl = computeLevel(card.id, card);
  out.levels.push(lvl);
  if (card.id === 'forest') {
    out.waves = lvl.waves;
    out.totals = Object.assign({}, lvl.totals);
  }
}
D.useLevel('forest');

out.totals = Object.assign({}, out.levels[0].totals);
out.waveCount = out.levels[0].totalWaves;
out.farmTotals = Object.assign({}, out.levels[1].totals);

fs.writeFileSync(path.join(root, 'docs/stats-data.json'), JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(root, 'js/codex-data.js'), 'window.VG_CODEX_DATA = ' + JSON.stringify(out) + ';\n');
console.log('Wrote docs/stats-data.json');
console.log('Wrote js/codex-data.js');
console.log('towers', out.towers.length, 'guards', out.guards.length, 'enemies', out.enemies.length, 'levels', out.levels.map(l => l.id + ':' + l.waves.length).join(','));
console.log('forest totals', JSON.stringify(out.totals));
console.log('farm totals', JSON.stringify(out.farmTotals));
