(function () {
  'use strict';

  const D = window.VGData;
  const A = window.VGArt;
  const DATA = window.VG_CODEX_DATA;
  const root = document.getElementById('plant-groups');
  if (!D || !A || !DATA) {
    if (root) root.innerHTML = '<p class="small-note">图鉴数据没有载入。请确认 js/codex-data.js 存在，然后刷新本页。</p>';
    return;
  }

  const TYPE_NAMES = { pea: '豌豆射手', snow: '寒冰射手', sun: '向日葵', nut: '坚果墙', bokchoy: '菜问塔（场景塔）', cabbage: '卷心菜投手塔（场景塔）' };
  const TYPE_ORDER = ['pea', 'snow', 'sun', 'nut', 'bokchoy', 'cabbage'];
  const $ = function (id) { return document.getElementById(id); };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v, digits) {
    const x = Number(v);
    if (!Number.isFinite(x)) return '—';
    const d = digits == null ? 2 : digits;
    return String(Math.round(x * Math.pow(10, d)) / Math.pow(10, d));
  }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function multiply(v) { return '×' + num(v, 2); }

  function stat(label, value) {
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function towerHref(t) {
    return t.type + '|' + (t.branchId || 'base') + '|' + t.tier;
  }

  function towerSpecial(t) {
    const bits = [];
    if (t.type === 'sun' && t.coinAmount) {
      bits.push('产金 ' + num(t.coinAmount) + ' / ' + num(t.coinInterval) + ' 秒（' + num(t.coinPerSec, 3) + ' 金/秒）');
    }
    if (t.burnDps) bits.push('灼烧 ' + num(t.burnDps) + '/秒 × ' + num(t.burnTime) + ' 秒');
    if (t.slowPct) bits.push('减速 ' + num(t.slowPct) + '% × ' + num(t.slowTime) + ' 秒');
    if (t.splash) bits.push('溅射 ' + num(t.splash) + ' px（次目标 65%）');
    if (t.novaRadius) bits.push('寒霜新星 ' + num(t.novaRadius) + ' px');
    if (t.type === 'nut' || t.type === 'bokchoy') bits.push('每座塔 3 名士兵 · 单人拦截 1 名');
    if (t.type === 'bokchoy' && t.guard && t.guard.comboPct) bits.push('每次普攻 ' + t.guard.comboPct + '% 概率追加一次普攻');
    if (t.type === 'cabbage' && t.bigChance) bits.push(num(t.bigChance * 100) + '% 概率巨型卷心菜 ' + num(t.bigDamage) + ' 伤害 · 眩晕 ' + num(t.bigStun) + ' 秒');
    return bits.join('；');
  }

  function plantCard(t) {
    const nut = (t.type === 'nut' || t.type === 'bokchoy') && t.guard;
    const g = t.guard;
    let stats = '';
    if (nut) {
      stats += stat('面板射程', num(t.range) + ' px');
      stats += stat('小队人数', DATA.squad.count + ' 人');
      stats += stat('单人生命', num(g.hp) + '（三人 ' + num(g.hp * DATA.squad.count, 1) + '）');
      stats += stat('单人伤害', num(g.damage));
      stats += stat('攻击间隔', num(g.interval) + ' 秒');
      stats += stat('单人 DPS', num(g.dps));
      stats += stat('单人护甲', num(g.armor));
      stats += stat('复活', num(g.respawn) + ' 秒');
      stats += stat('单人反伤', t.type === 'nut' ? g.thornsPct + '%' : '—');
      stats += stat('单人震地', g.slam ? num(g.slam) + ' / ' + num(g.slamInterval) + ' 秒' : '—');
      stats += stat('连击概率', t.type === 'bokchoy' && g.comboPct ? g.comboPct + '% 追加普攻' : '—');
      stats += stat('单人拦截', '1 名');
    } else {
      stats += stat('射程', num(t.range) + ' px');
      stats += stat('伤害 / 齐射', num(t.damage) + (t.shots > 1 ? ' × ' + t.shots + ' 发' : ''));
      stats += stat('攻击间隔', num(t.interval) + ' 秒');
      stats += stat('直击 DPS', num(t.directDps));
      stats += stat('持续 DPS', num(t.sustainedDps));
      if (t.type === 'sun') {
        stats += stat('每次产金', num(t.coinAmount) + ' 金币');
        stats += stat('产金间隔', num(t.coinInterval) + ' 秒（' + num(t.coinPerSec, 3) + ' 金/秒）');
      } else {
        stats += stat('攻击目标', t.type === 'cabbage' ? '地面 · 范围溅射' : '地对空');
      }
    }
    const special = towerSpecial(t);
    const scene = t.type === 'bokchoy' || t.type === 'cabbage';
    const price = scene
      ? (t.tier === 1
        ? '<b>场景塔</b><small>开局自带 · 不可建造 / 不可铲除</small>'
        : '<b>升级 ' + esc(t.cost) + '</b><small>累计升级 ' + esc(t.cumulative) + ' 金币</small>')
      : (t.tier === 1
        ? '<b>建造 ' + esc(t.cost) + '</b><small>累计投入 ' + esc(t.cumulative) + ' 金币</small>'
        : '<b>升级 ' + esc(t.cost) + '</b><small>累计投入 ' + esc(t.cumulative) + ' 金币</small>');
    return '<article class="plant-card' + (t.tier === 1 ? ' is-base' : '') + '">' +
      '<div class="card-top">' +
        '<span class="tower-icon"><canvas data-tower="' + esc(towerHref(t)) + '" aria-hidden="true"></canvas></span>' +
        '<div class="card-title"><span class="tier-label tier-' + t.tier + '">' + esc(t.tierLabel) + '</span>' +
          '<h4>' + esc(t.name) + '</h4><span class="route-label">' + esc(t.route) + '</span></div>' +
      '</div>' +
      '<div class="price-line">' + price + '</div>' +
      '<dl class="card-stats">' + stats + '</dl>' +
      (special ? '<p class="card-gains">' + esc(special) + '</p>' : '') +
      '<p class="card-text">' + esc(t.desc) + '</p>' +
      (t.gains ? '<p class="card-gains">' + esc(t.gains) + '</p>' : '') +
    '</article>';
  }

  function treeSvg(kind) {
    const attrs = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"';
    if (kind === 'split') {
      return '<svg viewBox="0 0 46 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M3 50 H21 M21 24 V76 M21 24 H38 M21 76 H38" ' + attrs + '/>' +
        '<path d="M33 19 L39 24 L33 29 M33 71 L39 76 L33 81" ' + attrs + '/></svg>';
    }
    if (kind === 'pass') {
      return '<svg viewBox="0 0 46 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M3 24 H38 M3 76 H38" ' + attrs + '/>' +
        '<path d="M33 19 L39 24 L33 29 M33 71 L39 76 L33 81" ' + attrs + '/></svg>';
    }
    return '<svg viewBox="0 0 46 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M3 50 H34 M29 44 L36 50 L29 56" ' + attrs + '/></svg>';
  }

  function renderBranchTree(type, rows) {
    const def = D.TOWERS[type];
    const base = rows.find(function (t) { return t.tier === 1; });
    const branches = def.branches.map(function (b) {
      return {
        id: b.id,
        rows: rows.filter(function (t) { return t.branchId === b.id; }).sort(function (a, b2) { return a.tier - b2.tier; })
      };
    });
    let mid = '';
    let final = '';
    branches.forEach(function (b, i) {
      const l2 = b.rows.find(function (t) { return t.tier === 2; });
      const l3 = b.rows.find(function (t) { return t.tier === 3; });
      mid += '<div class="tree-node tree-mid-' + i + '" data-branch="' + esc(b.id) + '">' + (l2 ? plantCard(l2) : '') + '</div>';
      final += '<div class="tree-node tree-final-' + i + '" data-branch="' + esc(b.id) + '">' + (l3 ? plantCard(l3) : '') + '</div>';
    });
    return '<div class="plant-tree" data-tree="' + type + '">' +
      '<div class="tree-node tree-base">' + (base ? plantCard(base) : '') + '</div>' +
      '<div class="tree-link tree-link-split" aria-hidden="true">' + treeSvg('split') + '</div>' +
      mid +
      '<div class="tree-link tree-link-pass" aria-hidden="true">' + treeSvg('pass') + '</div>' +
      final +
    '</div>';
  }

  function renderLinearTree(type, rows) {
    const sorted = rows.slice().sort(function (a, b) { return a.tier - b.tier; });
    let out = '';
    sorted.forEach(function (t, i) {
      if (i) out += '<div class="tree-link tree-link-line" aria-hidden="true">' + treeSvg('line') + '</div>';
      out += '<div class="tree-line-node">' + plantCard(t) + '</div>';
    });
    return '<div class="plant-line" data-line="' + type + '">' + out + '</div>';
  }

  function renderPlants() {
    const branchTypes = ['pea', 'snow', 'sun', 'nut'];
    root.innerHTML = TYPE_ORDER.map(function (type) {
      const def = D.TOWERS[type];
      const rows = DATA.towers.filter(function (t) { return t.type === type; });
      const branching = branchTypes.indexOf(type) >= 0;
      const layout = branching ? renderBranchTree(type, rows) : renderLinearTree(type, rows);
      const legend = branching
        ? '基础 <b>→</b> 二阶 · 两条分支 <b>→</b> 三阶 · 各自终极形态'
        : '基础 <b>→</b> 二阶 <b>→</b> 三阶';
      return '<section class="plant-group" data-type="' + type + '" aria-labelledby="group-' + type + '">' +
        '<div class="plant-group-head"><h3 id="group-' + type + '">' + esc(TYPE_NAMES[type]) + '</h3>' +
          '<span class="group-role">' + esc(def.role) + '</span><p>' + esc(def.tagline) + '</p></div>' +
        '<div class="tree-legend">' + legend + '</div>' +
        layout +
      '</section>';
    }).join('');

    root.querySelectorAll('canvas[data-tower]').forEach(function (cv) {
      const parts = cv.getAttribute('data-tower').split('|');
      A.paintTowerIcon(cv, parts[0], parts[1] === 'base' ? null : parts[1], Number(parts[2]), 104);
    });
  }

  function renderSquad() {
    const sq = DATA.squad;
    const facts = [
      [sq.count + ' 人', '每座坚果塔 / 菜问塔的独立士兵数'],
      ['1/3', '坚果单人生命、攻击、震地伤害约为旧卫兵的三分之一'],
      ['8 秒', '所有坚果士兵与菜问士兵统一复活时间'],
      [sq.interceptRadius + ' px', '每名士兵主动拦截的半径'],
      [sq.spacing + ' px', '沿道路排列的队形间距'],
      [sq.regenPerSoldier + ' HP/s', '无目标时单人自然回复'],
      [sq.runSpeed + ' / ' + sq.returnSpeed + ' px/s', '奔赴拦截 / 返回岗位速度']
    ];
    $('squad-facts').innerHTML = facts.map(function (f) {
      return '<div class="fact"><strong>' + esc(f[0]) + '</strong><span>' + esc(f[1]) + '</span></div>';
    }).join('');

    const body = document.querySelector('#squad-table tbody');
    body.innerHTML = DATA.guards.map(function (g) {
      return '<tr>' +
        '<td>' + esc(g.name) + '<br><small>' + esc(g.tierLabel) + ' · ' + esc(g.route) + '</small></td>' +
        '<td>' + esc(num(g.hp)) + '</td>' +
        '<td>' + esc(num(g.damage)) + ' / ' + esc(num(g.interval)) + ' 秒</td>' +
        '<td>' + esc(num(g.dps)) + '</td>' +
        '<td>' + esc(num(g.armor)) + '</td>' +
        '<td>' + esc(g.thornsPct ? g.thornsPct + '%' : '—') + '</td>' +
        '<td>' + esc(g.slam ? num(g.slam) + ' / ' + num(g.slamInterval) + ' 秒' : '—') + '</td>' +
        '<td>' + esc(num(g.respawn)) + ' 秒</td>' +
        '<td>' + esc(g.block) + ' 名</td>' +
      '</tr>';
    }).join('');
  }

  function renderHero() {
    const h = DATA.hero;
    const hp = $('hero-portrait');
    if (hp) A.paintHeroPortrait(hp, 165);
    $('hero-desc').textContent = h.desc;
    const hs = [
      ['生命', num(h.maxHp)], ['攻击', num(h.damage)], ['攻击间隔', num(h.interval) + ' 秒'],
      ['单体 DPS', num(h.damage / h.interval)], ['射程', num(h.range) + ' px'], ['移速', num(h.speed) + ' px/s'],
      ['三连发', pct(h.tripleChance || 0) + ' · ' + (h.tripleCount || 3) + ' 发'],
      ['重生', num(h.respawn) + ' 秒'], ['自然回复', num(h.regen) + ' HP/s'], ['拦截上限', num(h.blockLimit) + ' 名']
    ];
    $('hero-stats').innerHTML = hs.map(function (s) {
      return '<div><small>' + esc(s[0]) + '</small><strong>' + esc(s[1]) + '</strong></div>';
    }).join('');

    $('skill-cards').innerHTML = DATA.skills.map(function (sk) {
      let meta = sk.key + ' · 冷却 ' + num(sk.cooldown) + ' 秒 · 半径 ' + num(sk.radius) + ' px';
      if (sk.dps) meta += ' · 定身 ' + num(sk.rootTime) + ' 秒（Boss ' + num(sk.bossRootTime) + ' 秒）· 伤害 ' + num(sk.dps) + '/秒';
      if (sk.damage) meta += ' · 伤害 ' + num(sk.damage) + '（Boss ' + multiply(sk.bossMul) + '）· 引信 ' + num(sk.fuse) + ' 秒';
      return '<article class="skill-card"><canvas data-skill="' + esc(sk.id) + '" aria-hidden="true"></canvas>' +
        '<div><h4>' + esc(sk.name) + '</h4><span class="skill-meta">' + esc(meta) + '</span><p>' + esc(sk.desc) + '</p></div></article>';
    }).join('');

    document.querySelectorAll('canvas[data-skill]').forEach(function (cv) {
      const id = cv.getAttribute('data-skill');
      A.paintAbilityIcon(cv, id, 64);
    });
  }

  function renderEnemies() {
    $('enemy-grid').innerHTML = DATA.enemies.map(function (e) {
      return '<article class="enemy-card' + (e.boss ? ' is-boss' : '') + '">' +
        '<div class="card-top"><span class="enemy-icon"><canvas data-enemy="' + esc(e.id) + '" aria-hidden="true"></canvas></span>' +
        '<div class="card-title"><h4>' + esc(e.name) + '</h4><span class="route-label">' + (e.boss ? '首领' : (e.air ? '飞行 · 落地后可拦截' : '地面')) + '</span></div></div>' +
        '<dl class="enemy-stats">' +
          stat('生命', num(e.hp)) + stat('速度', num(e.speed) + ' px/s') + stat('护甲', num(e.armor)) +
          stat('击杀金币', num(e.gold)) + stat('漏过扣血', num(e.leak)) + stat('近战伤害', e.meleeDamage ? num(e.meleeDamage) + ' / ' + num(e.meleeInterval) + '秒' : '—') +
        '</dl><p>' + esc(e.desc) + '</p>' +
      '</article>';
    }).join('');
    document.querySelectorAll('canvas[data-enemy]').forEach(function (cv) {
      A.paintEnemyIcon(cv, cv.getAttribute('data-enemy'), 82);
    });
  }

  function renderNumbers() {
    document.querySelector('#difficulty-table tbody').innerHTML = DATA.difficulties.map(function (d) {
      return '<tr><td>' + esc(d.name) + '</td><td>' + esc(d.lives) + '</td><td>' + esc(d.startGold) + '</td><td>' +
        esc(multiply(d.enemyHp)) + '</td><td>' + esc(multiply(d.enemyDmg)) + '</td><td>' + esc(multiply(d.goldMul)) + '</td></tr>';
    }).join('');
    const t = DATA.totals;
    $('economy-card').innerHTML = '<strong>' + esc(t.availableWithoutSunflowerNormal) + ' 金币</strong>' +
      '<p>标准档全部击杀并拿满清波奖励：初始 ' + esc(t.startGoldNormal) + ' + 击杀 ' + esc(t.killGoldAll) + ' + 清波 ' + esc(t.bonusTotal) + '（不含向日葵产金）。</p>' +
      '<p>晨露小径：' + esc(t.countInitial) + ' 只常规僵尸与 ' + esc(t.summonedTotal) + ' 只僵王小鬼。金穗农庄会额外出现史莱姆分裂出的两只小史莱姆；舞王每走 6 秒停下 1 秒，固定召唤 3 只橄榄球僵尸和 3 只史莱姆僵尸，这些史莱姆还会继续分裂。</p>' +
      (DATA.levels && DATA.levels[1] ? '<p><b>金穗农庄经济：</b>标准档全部击杀并拿满清波奖励（按舞王沿最长路线最多约 10 轮、每轮 3 只橄榄球 + 3 只史莱姆及其分裂小史莱姆估算）约 <b>' + esc(DATA.levels[1].totals.availableWithoutSunflowerNormal) + ' 金币</b>，初始 ' + esc(DATA.levels[1].totals.startGoldNormal) + ' + 击杀 ' + esc(DATA.levels[1].totals.killGoldAll) + ' + 清波 ' + esc(DATA.levels[1].totals.bonusTotal) + '；实际击杀金币会随击杀舞王的时机浮动。两座场景塔开局自带，不占初始金币。</p>' : '') +
      '<p><b>提前叫波：</b>只有第一波开始前有 15 秒准备，之后没有单独准备阶段。当前波的僵尸全部出场后即可叫下一波，不必清完全场。最后一只出场后的 ' + esc(DATA.earlyCall.window) + ' 秒内，每提前 1 秒奖励 ' + esc(DATA.earlyCall.rate) + ' 金币（立即叫波最多 ' + esc(DATA.earlyCall.max) + '）；倒计时结束时仍未叫波，下一波会自动开始且不给奖励。即使当前波已清空，也沿用当前波剩余的奖励窗；未清完的僵尸会留在场上，与下一波叠加。</p>';
  }

  renderPlants();
  renderSquad();
  renderHero();
  renderEnemies();
  renderNumbers();
  ['codex-version', 'footer-version'].forEach(function (id) {
    const el = $(id);
    if (el) el.textContent = DATA.version;
  });
  document.documentElement.setAttribute('data-codex-ready', '1');
})();
