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

const out = {
  version: '1.3',
  standard: { enemyHp: 1, enemyDmg: 1, goldMul: 1, lives: 20, startGold: 280 },
  difficulties: D.DIFFICULTY_ORDER.map(id => Object.assign({}, D.DIFFICULTIES[id])),
  towers: [],
  guards: [],
  enemies: [],
  hero: Object.assign({}, D.HERO),
  skills: D.SKILL_ORDER.map(id => Object.assign({}, D.SKILLS[id])),
  squad: Object.assign({}, D.SQUAD),
  earlyCall: Object.assign({}, D.EARLY_CALL),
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
  if (!branchId) return { name: def.base.name, desc: def.base.desc, route: '基础', cost: def.base.cost, gains: '' };
  const b = def.branches.find(x => x.id === branchId);
  const st = b.levels[tier - 2];
  return { name: st.name, desc: st.desc, route: b.name, cost: st.cost, gains: st.gains || '' };
}

function towerRow(type, branchId, tier) {
  const def = D.TOWERS[type];
  const meta = stageMeta(type, branchId, tier);
  const st = statsOf(type, branchId, tier);
  const isNut = type === 'nut';
  const shots = st.shots || 1;
  const directDps = (st.damage != null && st.interval) ? st.damage * shots / st.interval : null;
  const sustainedDps = directDps == null ? null : directDps + (st.burnDps || 0);
  const r = {
    type, typeName: def.name, role: def.role, route: meta.route, branchId: branchId || '', tier,
    tierLabel: tierLabel(tier), name: meta.name,
    cost: meta.cost, cumulative: cumulativeOf(type, branchId, tier),
    range: st.range, damage: st.damage == null ? null : st.damage, interval: st.interval == null ? null : st.interval, shots,
    directDps: round(directDps), sustainedDps: round(sustainedDps),
    burnDps: st.burnDps || 0, burnTime: st.burnTime || 0,
    slowPct: st.slowMul && st.slowMul < 1 ? Math.round((1 - st.slowMul) * 100) : 0, slowTime: st.slowTime || 0,
    splash: st.splash || 0, novaRadius: st.novaRadius || 0,
    coinAmount: st.coinAmount || 0, coinInterval: st.coinInterval || 0, coinPerSec: st.coinInterval ? round(st.coinAmount / st.coinInterval, 3) : 0,
    projectile: st.projectile || '—', desc: meta.desc, gains: meta.gains
  };
  if (isNut) {
    r.guard = {
      hp: st.guardMaxHp, damage: st.guardDamage, interval: st.guardInterval,
      dps: round(st.guardDamage / st.guardInterval), block: st.guardBlock,
      armor: st.guardArmor, respawn: st.guardRespawn, thornsPct: Math.round((st.guardThorns || 0) * 100),
      slam: st.guardSlam || 0, slamInterval: st.guardSlamInterval || 0,
      slamDps: st.guardSlam ? round(st.guardSlam / (st.guardSlamInterval || 1)) : 0
    };
  }
  return r;
}

for (const type of D.TOWER_ORDER) {
  const def = D.TOWERS[type];
  out.towers.push(towerRow(type, null, 1));
  for (const b of def.branches) {
    for (let tier = 2; tier <= 3; tier++) out.towers.push(towerRow(type, b.id, tier));
  }
  if (type === 'nut') {
    const rows = out.towers.filter(t => t.type === 'nut');
    for (const t of rows) {
      out.guards.push(Object.assign({
        type: t.type, typeName: t.typeName, route: t.route, tier: t.tier, tierLabel: t.tierLabel,
        name: t.name, cost: t.cost, cumulative: t.cumulative, rangeShown: t.range
      }, t.guard));
    }
  }
}

for (const [key, e] of Object.entries(D.ENEMIES)) {
  out.enemies.push({
    id: key, name: e.name, hp: e.hp, speed: e.speed, armor: e.armor, gold: e.gold,
    leak: e.leak,
    meleeDamage: e.melee ? e.melee.damage : 0,
    meleeInterval: e.melee ? e.melee.interval : 0,
    meleeDps: e.melee ? round(e.melee.damage / e.melee.interval) : 0,
    air: !!e.air, popAt: e.popAt || 0, boss: !!e.boss, desc: e.desc
  });
}

let countInitial = 0, killGoldInitial = 0, bonusTotal = 0;
for (let i = 0; i < D.WAVES.length; i++) {
  const w = D.WAVES[i];
  const comp = D.waveComposition(i);
  const count = w.groups.reduce((s, g) => s + g.count, 0);
  const killGold = comp.reduce((s, c) => s + c.count * D.ENEMIES[c.type].gold, 0);
  const summoned = i === D.WAVES.length - 1 ? 12 : 0;
  const summonGold = i === D.WAVES.length - 1 ? summoned * D.ENEMIES.imp.gold : 0;
  countInitial += count; killGoldInitial += killGold; bonusTotal += w.bonus;
  out.waves.push({
    wave: i + 1, name: w.name, count, summoned, countTotal: count + summoned,
    bonus: w.bonus, killGold, summonGold, killGoldAll: killGold + summonGold,
    totalGoldAll: killGold + summonGold + w.bonus,
    composition: comp.map(c => ({ type: c.type, name: c.name, count: c.count })).sort((a, b) => {
      return Object.keys(D.ENEMIES).indexOf(a.type) - Object.keys(D.ENEMIES).indexOf(b.type);
    })
  });
}
out.totals = {
  countInitial, summonedTotal: 12, countTotal: countInitial + 12,
  killGoldInitial, summonGold: 36, killGoldAll: killGoldInitial + 36,
  bonusTotal, totalGoldAll: killGoldInitial + 36 + bonusTotal,
  startGoldNormal: D.DIFFICULTIES.normal.startGold,
  availableWithoutSunflowerNormal: D.DIFFICULTIES.normal.startGold + killGoldInitial + 36 + bonusTotal
};

fs.writeFileSync(path.join(root, 'docs/stats-data.json'), JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(root, 'js/codex-data.js'), 'window.VG_CODEX_DATA = ' + JSON.stringify(out) + ';\n');
console.log('Wrote docs/stats-data.json');
console.log('Wrote js/codex-data.js');
console.log('towers', out.towers.length, 'guards', out.guards.length, 'enemies', out.enemies.length, 'waves', out.waves.length);
console.log('totals', JSON.stringify(out.totals));
