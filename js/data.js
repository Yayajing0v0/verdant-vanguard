(function () {
  'use strict';

  const W = 1280;
  const H = 720;
  const TOP_H = 64;
  const BOTTOM_H = 78;

  /* ------------------------------------------------------------------ */
  /*  Path geometry                                                      */
  /* ------------------------------------------------------------------ */

  function catmullRom(points, samplesPerSegment) {
    const p = [points[0]].concat(points, [points[points.length - 1]]);
    const out = [];
    for (let i = 1; i < p.length - 2; i++) {
      const p0 = p[i - 1];
      const p1 = p[i];
      const p2 = p[i + 1];
      const p3 = p[i + 2];
      for (let j = 0; j < samplesPerSegment; j++) {
        const t = j / samplesPerSegment;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        });
      }
    }
    out.push({ x: points[points.length - 1][0], y: points[points.length - 1][1] });
    return out;
  }

  function makePath(id, name, anchors) {
    const raw = catmullRom(anchors, 26);
    const pts = [];
    let total = 0;
    for (let i = 0; i < raw.length; i++) {
      if (i > 0) total += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
      pts.push({ x: raw[i].x, y: raw[i].y, dist: total });
    }
    return { id: id, name: name, anchors: anchors, pts: pts, total: total };
  }

  let activeLevelId = 'forest';
  function activeLevel() { return LEVELS[activeLevelId] || LEVELS.forest; }

  /*
   * 一张大地图上的四条不规则道路，分成三处路口汇合：
   *   A 北林古道 ─┐
   *   D 风铃山道 ─┴─ 北路口(648,248) ─┐
   *                                   ├─ 中央路口(438,412) ─ 生命古树
   *   B 东坡长路 ─┐                   │
   *   C 南溪小径 ─┴─ 南路口(640,512) ─┘
   */
  const ROUTE_IDS = ['A', 'B', 'C', 'D'];
  const JUNCTION_N = [648, 248];
  const JUNCTION_S = [640, 512];
  const JUNCTION_M = [438, 412];

  const CONNECTOR_N = [
    JUNCTION_N, [610, 278], [572, 310], [532, 343], [490, 379], [456, 400], JUNCTION_M
  ];
  const CONNECTOR_S = [
    JUNCTION_S, [602, 501], [566, 484], [530, 464], [494, 441], [462, 423], JUNCTION_M
  ];
  const SHARED_TRUNK = [
    JUNCTION_M, [394, 390], [350, 402], [308, 406], [264, 393],
    [222, 396], [180, 390], [142, 390], [112, 386]
  ];

  const PATH_BRANCHES = {
    A: [
      [1320, 122], [1215, 140], [1150, 160], [1110, 195], [1080, 235],
      [1030, 265], [970, 272], [910, 252], [858, 224], [808, 207],
      [756, 198], [710, 212], [676, 232], JUNCTION_N
    ],
    B: [
      [1320, 352], [1228, 365], [1160, 390], [1116, 420], [1084, 450],
      [1038, 455], [992, 446], [946, 452], [900, 468], [854, 485],
      [808, 497], [762, 508], [720, 513], [684, 513], [658, 512], JUNCTION_S
    ],
    C: [
      [1320, 608], [1230, 598], [1168, 572], [1112, 544], [1066, 532],
      [1024, 543], [980, 556], [936, 562], [892, 560], [850, 553],
      [808, 543], [768, 532], [728, 520], [692, 514], [660, 512], JUNCTION_S
    ],
    D: [
      [1040, 66], [1010, 82], [960, 94], [905, 98], [850, 102],
      [800, 112], [752, 125], [709, 146], [678, 176], [659, 204],
      [648, 224], JUNCTION_N
    ]
  };

  function buildFullRoute(branch, connector) {
    return branch.concat(connector.slice(1), SHARED_TRUNK.slice(1));
  }

  const PATHS = {
    A: makePath('A', '北林古道', buildFullRoute(PATH_BRANCHES.A, CONNECTOR_N)),
    B: makePath('B', '东坡长路', buildFullRoute(PATH_BRANCHES.B, CONNECTOR_S)),
    C: makePath('C', '南溪小径', buildFullRoute(PATH_BRANCHES.C, CONNECTOR_S)),
    D: makePath('D', '风铃山道', buildFullRoute(PATH_BRANCHES.D, CONNECTOR_N))
  };

  function pointOnPath(route, dist) {
    const paths = activeLevel().paths;
    const path = paths[route] || paths.A;
    const pts = path.pts;
    const d = Math.max(0, Math.min(path.total, dist));
    let lo = 0;
    let hi = pts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].dist < d) lo = mid + 1;
      else hi = mid;
    }
    const p1 = pts[lo];
    const p0 = pts[Math.max(0, lo - 1)];
    const span = p1.dist - p0.dist;
    const f = span > 0.0001 ? (d - p0.dist) / span : 0;
    let dx = p1.x - p0.x;
    let dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.0001) {
      dx = lo > 0 ? p1.x - pts[lo - 1].x : 0;
      dy = lo > 0 ? p1.y - pts[lo - 1].y : 1;
      const l2 = Math.hypot(dx, dy) || 1;
      dx /= l2;
      dy /= l2;
    } else {
      dx /= len;
      dy /= len;
    }
    return {
      x: p0.x + (p1.x - p0.x) * f,
      y: p0.y + (p1.y - p0.y) * f,
      tx: dx,
      ty: dy,
      angle: Math.atan2(dy, dx)
    };
  }

  function nearestOnPaths(x, y) {
    let best = null;
    const lvl = activeLevel();
    const ids = lvl.routeIds;
    for (let k = 0; k < ids.length; k++) {
      const path = lvl.paths[ids[k]];
      for (let i = 0; i < path.pts.length; i++) {
        const p = path.pts[i];
        const dx = p.x - x;
        const dy = p.y - y;
        const d2 = dx * dx + dy * dy;
        if (!best || d2 < best.d2) best = { route: ids[k], x: p.x, y: p.y, d: p.dist, d2: d2 };
      }
    }
    return best;
  }

  /* ------------------------------------------------------------------ */
  /*  World                                                              */
  /* ------------------------------------------------------------------ */

  const CORE = { x: 100, y: 382, name: '生命古树' };
  const HERO_START = { x: 178, y: 530 };
  const POND = { x: 810, y: 334, rx: 46, ry: 30 };

  const SLOTS = [
    { x: 595, y: 375 }, { x: 345, y: 325 }, { x: 295, y: 475 },
    { x: 420, y: 475 }, { x: 470, y: 300 }, { x: 720, y: 275 },
    { x: 745, y: 450 }, { x: 545, y: 550 }, { x: 550, y: 245 },
    { x: 895, y: 400 }, { x: 695, y: 575 }, { x: 600, y: 174 },
    { x: 1045, y: 375 }, { x: 920, y: 175 }, { x: 1145, y: 475 },
    { x: 1045, y: 175 }, { x: 180, y: 318 }
  ];

  const MAP_META = {
    id: 'forest', chapter: '第一关', art: 'forest',
    name: '晨露小径',
    subtitle: '四条古道，一座古树，撑过十波僵潮',
    totalWaves: 10, homeWord: '古树', bossName: '僵王机甲',
    homes: [CORE], spawns: [], sceneTowers: [], field: null
  };
  for (let i = 0; i < ROUTE_IDS.length; i++) PATHS[ROUTE_IDS[i]].home = CORE;

  /* ------------------------------------------------------------------ */
  /*  Level 2: 金穗农庄 — two homes, two spawn gates, two scene towers   */
  /* ------------------------------------------------------------------ */

  const FARM_HOME_TOP = { x: 116, y: 225, name: '西坡农舍' };
  const FARM_HOME_BOTTOM = { x: 116, y: 470, name: '南坡农舍' };
  const FARM_SPAWN_TOP = { x: 1200, y: 180, name: '北口' };
  const FARM_SPAWN_BOTTOM = { x: 1200, y: 520, name: '南口' };
  const FARM_JUNCTION_E = { x: 900, y: 345 };
  const FARM_JUNCTION_W = { x: 430, y: 362 };
  const FARM_SCENE_BOKCHOY = { x: 1000, y: 345, name: '菜问塔' };
  const FARM_SCENE_CABBAGE = { x: 312, y: 362, name: '卷心菜投手塔' };
  const FARM_FIELD = { x: 660, y: 350, rx: 62, ry: 52 };

  const FARM_ARM_TOP = [
    [1200, 180], [1120, 205], [1070, 225], [1020, 250], [972, 278], [930, 310], [900, 345]
  ];
  const FARM_ARM_BOTTOM = [
    [1200, 520], [1120, 495], [1070, 465], [1020, 440], [972, 412], [930, 380], [900, 345]
  ];
  const FARM_ARC_NORTH = [
    [900, 345], [870, 300], [820, 255], [760, 215], [700, 188], [630, 187],
    [560, 212], [500, 255], [455, 305], [430, 362]
  ];
  const FARM_ARC_SOUTH = [
    [900, 345], [872, 390], [825, 430], [760, 470], [695, 491], [620, 495],
    [550, 476], [493, 440], [450, 405], [430, 362]
  ];
  const FARM_TO_HOME_TOP = [
    [430, 362], [392, 332], [350, 294], [300, 256], [245, 231], [180, 222], [116, 225]
  ];
  const FARM_TO_HOME_BOTTOM = [
    [430, 362], [392, 392], [350, 432], [300, 466], [245, 480], [180, 478], [116, 470]
  ];

  function joinFarmParts(parts) {
    let out = [];
    for (let i = 0; i < parts.length; i++) out = out.concat(i === 0 ? parts[i] : parts[i].slice(1));
    return out;
  }

  function farmPath(id, name, parts, home) {
    const path = makePath(id, name, joinFarmParts(parts));
    path.home = home;
    return path;
  }

  const FARM_PATHS = {
    A: farmPath('A', '麦浪北径', [FARM_ARM_TOP, FARM_ARC_NORTH, FARM_TO_HOME_TOP], FARM_HOME_TOP),
    B: farmPath('B', '南瓜南径', [FARM_ARM_BOTTOM, FARM_ARC_SOUTH, FARM_TO_HOME_BOTTOM], FARM_HOME_BOTTOM),
    C: farmPath('C', '谷仓斜径', [FARM_ARM_TOP, FARM_ARC_SOUTH, FARM_TO_HOME_BOTTOM], FARM_HOME_BOTTOM),
    D: farmPath('D', '风车斜径', [FARM_ARM_BOTTOM, FARM_ARC_NORTH, FARM_TO_HOME_TOP], FARM_HOME_TOP)
  };

  const FARM_ROUTE_IDS = ['A', 'B', 'C', 'D'];

  const FARM_SLOTS = [
    { x: 830, y: 350 }, { x: 500, y: 360 }, { x: 910, y: 250 }, { x: 910, y: 440 },
    { x: 410, y: 270 }, { x: 410, y: 460 }, { x: 740, y: 290 }, { x: 1100, y: 380 },
    { x: 590, y: 300 }, { x: 210, y: 390 }, { x: 740, y: 410 }, { x: 590, y: 420 },
    { x: 1000, y: 345, scene: true, sceneType: 'bokchoy', name: '菜问塔' },
    { x: 312, y: 362, scene: true, sceneType: 'cabbage', name: '卷心菜投手塔' }
  ];

  const FARM_MAP_META = {
    id: 'farm', chapter: '第二关', art: 'farm',
    name: '金穗农庄',
    subtitle: '守住田庄，在卷心菜与麦浪之间顶住无尽黏潮',
    totalWaves: 12, homeWord: '农舍', bossName: '舞王僵尸',
    homes: [FARM_HOME_TOP, FARM_HOME_BOTTOM],
    spawns: [FARM_SPAWN_TOP, FARM_SPAWN_BOTTOM],
    junctions: [FARM_JUNCTION_E, FARM_JUNCTION_W],
    sceneTowers: [
      { type: 'bokchoy', x: FARM_SCENE_BOKCHOY.x, y: FARM_SCENE_BOKCHOY.y },
      { type: 'cabbage', x: FARM_SCENE_CABBAGE.x, y: FARM_SCENE_CABBAGE.y }
    ],
    field: FARM_FIELD,
    heroStart: { x: 332, y: 566 }
  };

  /* ------------------------------------------------------------------ */
  /*  Difficulty                                                         */
  /* ------------------------------------------------------------------ */

  const DIFFICULTY_ORDER = ['casual', 'normal', 'hard'];
  const DIFFICULTIES = {
    casual: {
      id: 'casual', name: '休闲', label: '休闲',
      desc: '25 生命 · 僵尸更弱 · 金币更多 · 适合轻松看剧情',
      lives: 25, startGold: 320, enemyHp: 0.8, enemyDmg: 0.72, goldMul: 1.15,
      resultLabel: '休闲'
    },
    normal: {
      id: 'normal', name: '标准', label: '标准',
      desc: '20 生命 · 正常强度 · 轻松但需要动脑布防',
      lives: 20, startGold: 280, enemyHp: 1.0, enemyDmg: 1.0, goldMul: 1.0,
      resultLabel: '标准'
    },
    hard: {
      id: 'hard', name: '挑战', label: '挑战',
      desc: '12 生命 · 僵尸更强 · 金币更少 · 给塔防老手的挑战',
      lives: 12, startGold: 250, enemyHp: 1.29, enemyDmg: 1.16, goldMul: 0.92,
      resultLabel: '挑战'
    }
  };

  /* ------------------------------------------------------------------ */
  /*  Plants                                                             */
  /* ------------------------------------------------------------------ */

  const TOWERS = {
    pea: {
      id: 'pea', name: '豌豆射手', role: '单体远程', accent: '#79bd4e',
      tagline: '便宜、稳定、万金油的后排火力。',
      base: {
        name: '豌豆射手', cost: 70, range: 178, interval: 0.82, damage: 20,
        shots: 1, projectile: 'pea', hitsAir: true,
        desc: '向最靠近古树的僵尸连续吐出豌豆，是防线的可靠起点。'
      },
      branches: [
        {
          id: 'rapid', name: '连射路线', tagline: '用密集弹幕压住单点',
          levels: [
            {
              name: '双发射手', cost: 158,
              desc: '每轮齐射两颗豌豆，单体火力立刻翻倍。',
              gains: '伤害 20 → 21 · 每次齐射 2 颗',
              stats: { range: 188, interval: 0.82, damage: 21, shots: 2 }
            },
            {
              name: '机枪射手', cost: 263,
              desc: '四管机枪高速扫射，是处理铁桶僵尸的主力输出。',
              gains: '伤害 21 → 22 · 间隔 0.82 秒 → 0.32 秒',
              stats: { range: 198, interval: 0.32, damage: 22, shots: 1 }
            }
          ]
        },
        {
          id: 'fire', name: '烈焰路线', tagline: '灼烧破甲，范围爆裂',
          levels: [
            {
              name: '火焰豌豆', cost: 165,
              desc: '火球命中后灼烧目标，并对周围小范围敌人造成溅射。',
              gains: '伤害 20 → 26 · 附加 5/秒灼烧 · 小范围溅射',
              stats: { range: 172, interval: 0.95, damage: 26, burnDps: 5, burnTime: 3, splash: 34 }
            },
            {
              name: '烈焰豌豆王', cost: 278,
              desc: '巨型火球留下灼热爆裂，擅长把扎堆的僵尸群一起点燃。',
              gains: '伤害 26 → 42 · 灼烧 10/秒 · 溅射范围扩大',
              stats: { range: 190, interval: 0.9, damage: 42, burnDps: 10, burnTime: 4, splash: 52 }
            }
          ]
        }
      ]
    },
    snow: {
      id: 'snow', name: '寒冰射手', role: '减速控制', accent: '#69bde0',
      tagline: '用冰霜拖慢僵潮，为后排争取时间。',
      base: {
        name: '寒冰射手', cost: 95, range: 175, interval: 1.0, damage: 16,
        projectile: 'ice', slowMul: 0.65, slowTime: 1.6, hitsAir: true,
        desc: '冰豌豆造成伤害并减速命中的僵尸，是控场体系的核心。'
      },
      branches: [
        {
          id: 'shroom', name: '寒冰菇路线', tagline: '周期新星，群体减速',
          levels: [
            {
              name: '寒冰菇', cost: 158,
              desc: '不再单点射击，而是周期性释放寒霜新星，减速周围所有僵尸。',
              gains: '周期 4.4 秒 · 新星伤害 26 · 范围减速 42%',
              stats: { range: 115, interval: 4.4, damage: 26, slowMul: 0.58, slowTime: 2.0, novaRadius: 115, projectile: 'nova' }
            },
            {
              name: '冰晶菇王', cost: 263,
              desc: '更大的冰晶新星席卷战场，大幅减速并造成可观伤害。',
              gains: '周期 3.8 秒 · 新星伤害 44 · 范围减速 52%',
              stats: { range: 140, interval: 3.8, damage: 44, slowMul: 0.48, slowTime: 2.25, novaRadius: 140, projectile: 'nova' }
            }
          ]
        },
        {
          id: 'melon', name: '冰瓜路线', tagline: '远程抛射，成片冰封',
          levels: [
            {
              name: '冰瓜投手', cost: 180,
              desc: '抛出冰西瓜，爆炸范围内的僵尸都会受伤并被减速。',
              gains: '伤害 16 → 42 · 爆炸范围 58 · 群体减速',
              stats: { range: 210, interval: 1.6, damage: 42, splash: 58, slowMul: 0.65, slowTime: 1.8, projectile: 'melon' }
            },
            {
              name: '极寒冰瓜', cost: 285,
              desc: '巨大的极寒冰瓜覆盖更远、更广，是僵尸密集路段的噩梦。',
              gains: '伤害 42 → 68 · 射程 235 · 爆炸范围 76',
              stats: { range: 235, interval: 1.5, damage: 68, splash: 76, slowMul: 0.55, slowTime: 2.0, projectile: 'melon' }
            }
          ]
        }
      ]
    },
    sun: {
      id: 'sun', name: '向日葵', role: '金币经济', accent: '#f5c73e',
      tagline: '种下希望，收获金币，也能补一点输出。',
      base: {
        name: '向日葵', cost: 60, range: 145, interval: 1.55, damage: 8,
        projectile: 'sun', coinAmount: 4, coinInterval: 18.0, hitsAir: true,
        desc: '定期产出金币，偶尔吐出微弱的阳光豆。越早种下，回报越高。'
      },
      branches: [
        {
          id: 'gold', name: '黄金路线', tagline: '把阳光变成更多金币',
          levels: [
            {
              name: '黄金向日葵', cost: 150,
              desc: '花瓣镀上金色，每次收获更多金币，阳光豆也更有力。',
              gains: '每次金币 4 → 7 · 产出更频繁 · 伤害 8 → 12',
              stats: { range: 150, interval: 1.5, damage: 12, coinAmount: 7, coinInterval: 16.0 }
            },
            {
              name: '太阳女皇', cost: 255,
              desc: '头戴金色日冕，稳定的金币引擎，为满场高级植物提供支撑。',
              gains: '每次金币 7 → 12 · 间隔 16 秒 → 14 秒',
              stats: { range: 160, interval: 1.4, damage: 16, coinAmount: 12, coinInterval: 14.0 }
            }
          ]
        },
        {
          id: 'solar', name: '灼日路线', tagline: '以阳光为弹，点燃敌人',
          levels: [
            {
              name: '灼日向日葵', cost: 165,
              desc: '射出带灼烧的太阳弹，同时保留少量金币产出。',
              gains: '伤害 8 → 24 · 射速加快 · 附加灼烧 · 金币 2/20 秒',
              stats: { range: 170, interval: 0.82, damage: 24, burnDps: 3, burnTime: 2.2, coinAmount: 2, coinInterval: 20.0 }
            },
            {
              name: '太阳女王', cost: 285,
              desc: '流淌日冕之火的输出型向日葵，攻击附带灼烧与小范围溅射。',
              gains: '伤害 24 → 38 · 灼烧 7/秒 · 小范围溅射 · 金币 3/20 秒',
              stats: { range: 190, interval: 0.72, damage: 38, burnDps: 7, burnTime: 3.0, splash: 26, coinAmount: 3, coinInterval: 20.0 }
            }
          ]
        }
      ]
    },
    nut: {
      id: 'nut', name: '坚果墙', role: '三人兵营', accent: '#bd914c',
      tagline: '三名橡果卫兵组成小队，在射程内自由集结、主动拦截。',
      base: {
        name: '坚果墙', cost: 85, range: 135,
        guardMaxHp: 56.67, guardDamage: 4, guardInterval: 0.95, guardRespawn: 8,
        guardBlock: 1, guardArmor: 0, guardThorns: 0, guardSlam: 0, guardSlamInterval: 3,
        desc: '种下后召出三名橡果卫兵。点击「设置集结点」，可以把小队派到射程内的任意道路上；每名士兵会主动跑向小范围内的僵尸，一人拦住一只。'
      },
      branches: [
        {
          id: 'iron', name: '铁壁路线', tagline: '更硬、更能拦，前排的铁壁',
          levels: [
            {
              name: '铁壁坚果', cost: 165,
              desc: '小队换上铁盔与塔盾。每名士兵都能独立近身拦截一只僵尸，生命和伤害同步提升。',
              gains: '单人生命 56.7 → 100 · 伤害 4 → 5.3 · 护甲 2',
              stats: { range: 150, guardMaxHp: 100, guardDamage: 5.33, guardInterval: 0.95, guardRespawn: 8, guardBlock: 1, guardArmor: 2 }
            },
            {
              name: '高坚果巨像', cost: 278,
              desc: '三名重甲坚果卫兵并肩守路。厚重护甲与更高的单人伤害，让它们把三只僵尸分别拦在身前。',
              gains: '单人生命 100 → 186.7 · 护甲 2 → 4 · 伤害 5.3 → 8.7',
              stats: { range: 165, guardMaxHp: 186.67, guardDamage: 8.67, guardInterval: 0.88, guardRespawn: 8, guardBlock: 1, guardArmor: 4 }
            }
          ]
        },
        {
          id: 'spiky', name: '尖刺路线', tagline: '让撞上来的僵尸付出代价',
          levels: [
            {
              name: '尖刺坚果', cost: 180,
              desc: '小队浑身长满硬刺，每名被攻击的士兵都会把一部分伤害反弹给面前的僵尸。',
              gains: '单人生命 56.7 → 76.7 · 反伤 60% · 攻击更快',
              stats: { range: 140, guardMaxHp: 76.67, guardDamage: 4.67, guardInterval: 0.9, guardRespawn: 8, guardBlock: 1, guardThorns: 0.6, guardSlam: 0 }
            },
            {
              name: '荆棘坚果王', cost: 285,
              desc: '荆棘王冠下涌动着大地之力：三名卫兵各自周期震地、完全反伤，并把附近僵尸拦在身前。',
              gains: '单人生命 76.7 → 133.3 · 完全反伤 · 单人震地 8.7',
              stats: { range: 155, guardMaxHp: 133.33, guardDamage: 7.33, guardInterval: 0.8, guardRespawn: 8, guardBlock: 1, guardArmor: 0, guardThorns: 1.0, guardSlam: 8.67, guardSlamInterval: 2.8 }
            }
          ]
        }
      ]
    },
    bokchoy: {
      id: 'bokchoy', name: '菜问塔', role: '场景塔 · 三人菜问小队', accent: '#3f7a4b', sceneTower: true,
      tagline: '墨绿菜叶间冲出的三名菜问士兵，近身拦路、挥拳连击。',
      base: {
        name: '菜问塔', cost: 0, range: 135,
        guardMaxHp: 50, guardDamage: 4, guardInterval: 0.6, guardRespawn: 8,
        guardBlock: 1, guardArmor: 0, guardThorns: 0, guardSlam: 0, guardSlamInterval: 3,
        comboChance: 0,
        desc: '耕作在塔边的菜问小队。三名菜问士兵各自拦截、各自战斗，复活、返岗与自动回血机制和橡果小队相同；它属于场景塔，不能建造或铲除。'
      },
      branches: [
        {
          id: 'path', name: '菜问特训', tagline: '拳脚生风，连击成阵',
          levels: [
            {
              name: '菜问塔 · 二阶', cost: 160,
              desc: '菜问士兵换上更结实的叶甲，挥拳更快、更重，并获得了护甲。',
              gains: '单人生命 50 → 80 · 伤害 4 → 6 · 间隔 0.6 → 0.5 秒 · 护甲 2',
              stats: { range: 135, guardMaxHp: 80, guardDamage: 6, guardInterval: 0.5, guardRespawn: 8, guardBlock: 1, guardArmor: 2, comboChance: 0 }
            },
            {
              name: '菜问塔 · 三阶', cost: 260,
              desc: '菜问宗师拳出如风：每次普通攻击有 40% 概率追加一次普通攻击，并进一步提升生命与伤害。',
              gains: '单人生命 80 → 120 · 伤害 6 → 9 · 护甲 2 · 40% 连击追加一次普攻',
              stats: { range: 135, guardMaxHp: 120, guardDamage: 9, guardInterval: 0.5, guardRespawn: 8, guardBlock: 1, guardArmor: 2, comboChance: 0.4 }
            }
          ]
        }
      ]
    },
    cabbage: {
      id: 'cabbage', name: '卷心菜投手塔', role: '场景塔 · 远程炮塔', accent: '#8a5bb5', sceneTower: true,
      tagline: '紫色田棚下，卷心菜投手把整颗卷心菜抛向尸潮。',
      base: {
        name: '卷心菜投手塔', cost: 0, range: 200, interval: 2.0, damage: 40, splash: 60,
        projectile: 'cabbage',
        desc: '以整颗卷心菜轰击尸群的远程场景塔，每 2 秒抛射一次。卷心菜落地时对范围内敌人造成溅射伤害；不能建造或铲除，只能升级。'
      },
      branches: [
        {
          id: 'path', name: '卷心菜特训', tagline: '越抛越大的田园重炮',
          levels: [
            {
              name: '卷心菜投手塔 · 二阶', cost: 200,
              desc: '卷心菜更沉更远，爆炸范围随之扩大。',
              gains: '伤害 40 → 65 · 射程 200 → 225 · 爆炸范围 60 → 70',
              stats: { range: 225, interval: 2.0, damage: 65, splash: 70, projectile: 'cabbage' }
            },
            {
              name: '卷心菜投手塔 · 三阶', cost: 300,
              desc: '每次攻击有 20% 概率抛出一颗 1.5 倍大的金边卷心菜：造成 100 点伤害，并让范围内的僵尸眩晕 0.5 秒。',
              gains: '伤害 65 → 90 · 射程 225 → 250 · 爆炸范围 70 → 80 · 20% 巨型卷心菜 100 伤害 + 范围眩晕 0.5 秒',
              stats: { range: 250, interval: 2.0, damage: 90, splash: 80, projectile: 'cabbage', bigChance: 0.2, bigDamage: 100, bigStun: 0.5, bigSplashMul: 1.5, bigScale: 1.5 }
            }
          ]
        }
      ]
    }
  };

  const TOWER_ORDER = ['pea', 'snow', 'sun', 'nut'];
  const SQUAD = {
    count: 3,                    // one nut tower fields a three-soldier squad
    spacing: 20,                 // px between formation posts along the road
    roadTolerance: 22,           // click must land this close to a road centreline
    interceptRadius: 62,         // each soldier's small active interception range
    engageDistance: 17,          // stopping distance while fighting a blocked zombie
    runSpeed: 120,
    returnSpeed: 138,
    regenPerSoldier: 3           // HP/s, one third of the old single-guard regen
  };
  const EARLY_CALL = {
    window: 15,                  // seconds of bonus window after the last zombie appears
    rate: 2,                     // gold per second still left in the window
    max: 30                      // immediate-call reward cap
  };

  function getTowerStats(type, branch, level) {
    const def = TOWERS[type];
    if (!def) return null;
    if (!branch || level < 2) return Object.assign({}, def.base);
    const b = def.branches.find(function (x) { return x.id === branch; });
    if (!b) return Object.assign({}, def.base);
    const stage = b.levels[Math.max(0, Math.min(1, level - 2))];
    return Object.assign({}, def.base, stage.stats);
  }

  /* ------------------------------------------------------------------ */
  /*  Enemies                                                            */
  /* ------------------------------------------------------------------ */

  const ENEMIES = {
    basic: {
      id: 'basic', name: '普通僵尸', hp: 80, speed: 52, armor: 0, gold: 6,
      leak: 1, melee: { damage: 8, interval: 1.0 }, top: 57, scale: 0.6,
      desc: '摇摇晃晃的基础僵尸，数量多但并不可怕。'
    },
    cone: {
      id: 'cone', name: '路障僵尸', hp: 150, speed: 50, armor: 1, gold: 9,
      leak: 2, melee: { damage: 10, interval: 1.0 }, top: 75, scale: 0.612,
      desc: '顶着路障护头，生命值更高，需要更多火力。'
    },
    runner: {
      id: 'runner', name: '疾跑僵尸', hp: 100, speed: 92, armor: 0, gold: 8,
      leak: 2, melee: { damage: 9, interval: 0.8 }, top: 58, scale: 0.576,
      desc: '跑得飞快，尽早用寒冰或藤蔓拖住它。'
    },
    bucket: {
      id: 'bucket', name: '铁桶僵尸', hp: 300, speed: 42, armor: 3, gold: 14,
      leak: 3, melee: { damage: 14, interval: 1.05 }, top: 78, scale: 0.648,
      desc: '铁桶能抵挡物理伤害。用火焰灼烧、高单伤或控制对付它。'
    },
    balloon: {
      id: 'balloon', name: '气球僵尸', hp: 100, speed: 68, armor: 0, gold: 10,
      leak: 2, melee: null, top: 100, scale: 0.6, air: true, popAt: 0.5,
      desc: '气球会飞过卫兵和藤蔓；打掉一半生命后气球破裂，落地后可被拦截。'
    },
    allstar: {
      id: 'allstar', name: '橄榄球僵尸', hp: 500, speed: 84, armor: 3, gold: 20,
      leak: 4, melee: { damage: 20, interval: 0.9 }, top: 74, scale: 0.684,
      desc: '披着护具的冲撞好手，又快又硬，务必优先集火。'
    },
    imp: {
      id: 'imp', name: '小鬼僵尸', hp: 60, speed: 96, armor: 0, gold: 3,
      leak: 1, melee: { damage: 6, interval: 0.8 }, top: 45, scale: 0.468,
      desc: '僵王召唤的小个子，血薄但会趁乱冲向古树。'
    },
    boss: {
      id: 'boss', name: '僵王机甲', hp: 5200, speed: 22, armor: 8, gold: 120,
      leak: 30, melee: { damage: 38, interval: 0.9 }, top: 122, scale: 0.972, boss: true,
      desc: '僵王驾驶的腐化机甲。生命降低时会召唤小鬼，并周期性释放震荡波。'
    },
    slime: {
      id: 'slime', name: '史莱姆僵尸', hp: 200, speed: 50, armor: 0, gold: 8,
      leak: 3, melee: { damage: 10, interval: 1.0 }, top: 62, scale: 1,
      splitInto: 'slimelet', splitCount: 2,
      desc: '软弹的果冻僵尸。被击倒后会分裂成两只小史莱姆：生命减半、攻击翻倍、速度更快。'
    },
    slimelet: {
      id: 'slimelet', name: '小史莱姆僵尸', hp: 100, speed: 80, armor: 0, gold: 8,
      leak: 1, melee: { damage: 20, interval: 1.0 }, top: 38, scale: 1,
      deathBlast: { radius: 52, damage: 20, trueDamage: true },
      desc: '史莱姆僵尸分裂出的小块。生命只有一半，但攻击更痛、跑得更快；死亡时自爆，在 52 px 内对守卫与阿豆造成 20 点真实伤害（无视护甲）。'
    },
    dancer: {
      id: 'dancer', name: '舞王僵尸', hp: 6000, speed: 22, armor: 6, gold: 120,
      leak: 30, melee: { damage: 38, interval: 0.9 }, top: 132, scale: 1, boss: true,
      danceInterval: 6, dancePause: 1.0,
      danceSummons: [{ type: 'allstar', count: 3 }, { type: 'slime', count: 3 }],
      desc: '踩着迪斯科节拍的僵王，6000 生命、6 护甲。每走 6 秒就停下 1 秒，召来 3 只橄榄球僵尸和 3 只史莱姆僵尸。'
    }
  };

  /* ------------------------------------------------------------------ */
  /*  Waves                                                              */
  /* ------------------------------------------------------------------ */

  const WAVES = [
    {
      name: '试探脚步', bonus: 24,
      groups: [{ type: 'basic', count: 8, start: 0.5, gap: 1.2 }]
    },
    {
      name: '路障出场', bonus: 28,
      groups: [
        { type: 'basic', count: 10, start: 0.5, gap: 0.85 },
        { type: 'cone', count: 4, start: 8, gap: 1.5 }
      ]
    },
    {
      name: '飞毛腿', bonus: 32,
      groups: [
        { type: 'basic', count: 8, start: 0.5, gap: 0.8 },
        { type: 'cone', count: 6, start: 6, gap: 1.2 },
        { type: 'runner', count: 6, start: 13, gap: 0.9 }
      ]
    },
    {
      name: '铁桶与气球', bonus: 36,
      groups: [
        { type: 'basic', count: 8, start: 0.5, gap: 0.8 },
        { type: 'cone', count: 6, start: 4.5, gap: 1.15 },
        { type: 'bucket', count: 4, start: 11, gap: 1.7 },
        { type: 'balloon', count: 5, start: 15, gap: 1.15 }
      ]
    },
    {
      name: '四路合围', bonus: 40,
      groups: [
        { type: 'runner', count: 6, start: 0.5, gap: 0.7 },
        { type: 'cone', count: 8, start: 5.5, gap: 0.95 },
        { type: 'bucket', count: 5, start: 12, gap: 1.4 },
        { type: 'balloon', count: 4, start: 16, gap: 1.1 },
        { type: 'basic', count: 6, start: 21, gap: 0.7 }
      ]
    },
    {
      name: '球场恶霸', bonus: 44,
      groups: [
        { type: 'bucket', count: 6, start: 0.5, gap: 1.2 },
        { type: 'allstar', count: 3, start: 8, gap: 2.0 },
        { type: 'basic', count: 8, start: 12.5, gap: 0.85 },
        { type: 'balloon', count: 4, start: 19, gap: 1.1 }
      ]
    },
    {
      name: '僵潮涌动', bonus: 48,
      groups: [
        { type: 'cone', count: 10, start: 0.5, gap: 0.8 },
        { type: 'runner', count: 8, start: 7, gap: 0.65 },
        { type: 'bucket', count: 6, start: 13, gap: 1.15 },
        { type: 'balloon', count: 5, start: 17, gap: 1.0 },
        { type: 'allstar', count: 3, start: 23, gap: 2.0 }
      ]
    },
    {
      name: '重装推进', bonus: 52,
      groups: [
        { type: 'bucket', count: 8, start: 0.5, gap: 1.0 },
        { type: 'allstar', count: 5, start: 8.5, gap: 1.8 },
        { type: 'cone', count: 10, start: 15, gap: 0.75 },
        { type: 'balloon', count: 6, start: 21, gap: 0.95 },
        { type: 'runner', count: 6, start: 26, gap: 0.65 }
      ]
    },
    {
      name: '最后的屏障', bonus: 56,
      groups: [
        { type: 'basic', count: 10, start: 0.5, gap: 0.55 },
        { type: 'bucket', count: 8, start: 5.5, gap: 0.95 },
        { type: 'allstar', count: 5, start: 11, gap: 1.6 },
        { type: 'runner', count: 10, start: 16, gap: 0.55 },
        { type: 'balloon', count: 5, start: 21, gap: 0.95 },
        { type: 'cone', count: 8, start: 25.5, gap: 0.75 }
      ]
    },
    {
      name: '僵王降临', bonus: 70,
      groups: [
        { type: 'boss', count: 1, start: 1.2, gap: 1, route: 'A' },
        { type: 'cone', count: 8, start: 3.5, gap: 1.15 },
        { type: 'bucket', count: 8, start: 9, gap: 1.25 },
        { type: 'allstar', count: 4, start: 16, gap: 1.9 },
        { type: 'balloon', count: 5, start: 20, gap: 1.05 }
      ]
    }
  ];

  const FARM_WAVES = [
    {
      name: '晨露试探', bonus: 24,
      groups: [
        { type: 'basic', count: 10, start: 0.5, gap: 0.7 },
        { type: 'slime', count: 2, start: 8.2, gap: 1.1 }
      ]
    },
    {
      name: '果冻与路障', bonus: 28,
      groups: [
        { type: 'basic', count: 8, start: 0.5, gap: 0.7 },
        { type: 'slime', count: 5, start: 6.2, gap: 1.05 },
        { type: 'cone', count: 4, start: 12.5, gap: 1.5 }
      ]
    },
    {
      name: '田埂黏潮', bonus: 32,
      groups: [
        { type: 'slime', count: 9, start: 0.5, gap: 0.9 },
        { type: 'runner', count: 7, start: 8, gap: 0.6 },
        { type: 'basic', count: 8, start: 14, gap: 0.55 }
      ]
    },
    {
      name: '飞毛腿与铁桶', bonus: 36,
      groups: [
        { type: 'cone', count: 6, start: 0.5, gap: 1.0 },
        { type: 'slime', count: 6, start: 6, gap: 1.15 },
        { type: 'bucket', count: 5, start: 13.5, gap: 1.5 },
        { type: 'basic', count: 8, start: 20, gap: 0.7 }
      ]
    },
    {
      name: '南瓜车阵', bonus: 40,
      groups: [
        { type: 'runner', count: 8, start: 0.5, gap: 0.6 },
        { type: 'cone', count: 8, start: 5.5, gap: 0.8 },
        { type: 'slime', count: 8, start: 11.5, gap: 0.95 },
        { type: 'balloon', count: 4, start: 19, gap: 1.1 },
        { type: 'basic', count: 10, start: 23, gap: 0.55 }
      ]
    },
    {
      name: '重装推进', bonus: 44,
      groups: [
        { type: 'bucket', count: 6, start: 0.5, gap: 1.2 },
        { type: 'allstar', count: 4, start: 8, gap: 1.8 },
        { type: 'slime', count: 8, start: 14, gap: 0.9 },
        { type: 'basic', count: 10, start: 20.5, gap: 0.5 },
        { type: 'cone', count: 6, start: 26, gap: 0.7 }
      ]
    },
    {
      name: '双口黏潮', bonus: 48,
      groups: [
        { type: 'slime', count: 12, start: 0.5, gap: 0.7 },
        { type: 'runner', count: 10, start: 9.5, gap: 0.55 },
        { type: 'bucket', count: 6, start: 15.5, gap: 1.1 },
        { type: 'balloon', count: 5, start: 21.5, gap: 1.0 }
      ]
    },
    {
      name: '丰收的代价', bonus: 52,
      groups: [
        { type: 'cone', count: 10, start: 0.5, gap: 0.7 },
        { type: 'allstar', count: 5, start: 8, gap: 1.5 },
        { type: 'slime', count: 10, start: 15, gap: 0.8 },
        { type: 'bucket', count: 6, start: 22, gap: 1.0 },
        { type: 'basic', count: 10, start: 27, gap: 0.45 }
      ]
    },
    {
      name: '尸潮漫田', bonus: 56,
      groups: [
        { type: 'basic', count: 20, start: 0.5, gap: 0.32 },
        { type: 'slime', count: 14, start: 3, gap: 0.65 },
        { type: 'runner', count: 12, start: 11, gap: 0.4 },
        { type: 'cone', count: 10, start: 16.5, gap: 0.55 },
        { type: 'balloon', count: 5, start: 23, gap: 0.8 }
      ]
    },
    {
      name: '铁桶与橄榄球', bonus: 60,
      groups: [
        { type: 'bucket', count: 8, start: 0.5, gap: 0.75 },
        { type: 'allstar', count: 7, start: 8, gap: 1.05 },
        { type: 'slime', count: 10, start: 14.5, gap: 0.8 },
        { type: 'cone', count: 10, start: 21, gap: 0.6 },
        { type: 'balloon', count: 5, start: 27, gap: 0.7 }
      ]
    },
    {
      name: '最后一簸箕', bonus: 64,
      groups: [
        { type: 'slime', count: 14, start: 0.5, gap: 0.55 },
        { type: 'basic', count: 16, start: 4.5, gap: 0.35 },
        { type: 'runner', count: 10, start: 10.5, gap: 0.5 },
        { type: 'bucket', count: 8, start: 15.5, gap: 0.8 },
        { type: 'allstar', count: 6, start: 21.5, gap: 1.2 },
        { type: 'balloon', count: 6, start: 27, gap: 0.7 },
        { type: 'cone', count: 10, start: 31, gap: 0.5 }
      ]
    },
    {
      name: '舞王压轴', bonus: 70,
      groups: [
        { type: 'dancer', count: 1, start: 2, gap: 1, route: 'A' },
        { type: 'slime', count: 8, start: 5, gap: 1.2 },
        { type: 'cone', count: 8, start: 12, gap: 0.8 },
        { type: 'runner', count: 8, start: 18, gap: 0.6 },
        { type: 'bucket', count: 5, start: 23, gap: 1.3 },
        { type: 'allstar', count: 4, start: 29, gap: 1.8 },
        { type: 'balloon', count: 4, start: 34, gap: 1.0 },
        { type: 'basic', count: 8, start: 38, gap: 0.7 }
      ]
    }
  ];

  function buildWaveSpawns(waveIndex) {
    const lvl = activeLevel();
    const wave = lvl.waves[waveIndex];
    if (!wave) return [];
    const spawns = [];
    let alt = waveIndex;
    wave.groups.forEach(function (g) {
      for (let i = 0; i < g.count; i++) {
        const route = g.route || lvl.routeIds[alt % lvl.routeIds.length];
        if (!g.route) alt++;
        spawns.push({ t: g.start + i * g.gap, type: g.type, route: route });
      }
    });
    spawns.sort(function (a, b) { return a.t - b.t; });
    return spawns;
  }

  function waveComposition(waveIndex) {
    const wave = activeLevel().waves[waveIndex];
    if (!wave) return [];
    const counts = {};
    wave.groups.forEach(function (g) { counts[g.type] = (counts[g.type] || 0) + g.count; });
    return Object.keys(ENEMIES)
      .filter(function (k) { return counts[k]; })
      .map(function (k) { return { type: k, name: ENEMIES[k].name, count: counts[k] }; });
  }

  function prepTimeForWave(waveIndex) {
    return waveIndex === 0 ? 15 : 0;
  }

  /* ------------------------------------------------------------------ */
  /*  Hero + skills                                                      */
  /* ------------------------------------------------------------------ */

  const HERO = {
    name: '阿豆', title: '豌豆游侠', fullName: '豌豆游侠 · 阿豆',
    maxHp: 150, damage: 26, interval: 0.7, range: 165, speed: 138,
    tripleChance: 0.25, tripleCount: 3, tripleDelay: 0.08,
    respawn: 12, regen: 12, hpRegenDelay: 4,
    projectileSpeed: 660, blockLimit: 1,
    desc: '可自由移动的远程游侠。点击地面即可移动；靠近僵尸时会自动停下拦截一只并射击。生命 150，每次攻击有 25% 概率连续射出 3 颗豌豆。'
  };

  const SKILLS = {
    vine: {
      id: 'vine', name: '藤蔓缠绕', key: 'Q', cooldown: 18,
      radius: 125, rootTime: 2.2, bossRootTime: 1.1, dps: 14,
      color: '#8fd25a',
      desc: '藤蔓破土而出，缠住范围内的地面僵尸并持续造成伤害；飞行僵尸不受影响。',
      tip: '范围定身 + 持续伤害'
    },
    cherry: {
      id: 'cherry', name: '樱桃轰炸', key: 'E', cooldown: 36,
      radius: 150, damage: 200, bossMul: 1.25, fuse: 0.5,
      color: '#ff7655',
      desc: '召唤两颗樱桃炸弹，短暂延迟后造成大范围爆炸伤害，首领也会受到重创。',
      tip: '延迟大范围爆发'
    }
  };

  const SKILL_ORDER = ['vine', 'cherry'];

  const LEVELS = {
    forest: {
      id: 'forest', meta: MAP_META, paths: PATHS, routeIds: ROUTE_IDS,
      junctions: [JUNCTION_N, JUNCTION_S, JUNCTION_M], homes: [CORE],
      core: CORE, heroStart: HERO_START, pond: POND, slots: SLOTS, waves: WAVES
    },
    farm: {
      id: 'farm', meta: FARM_MAP_META, paths: FARM_PATHS, routeIds: FARM_ROUTE_IDS,
      junctions: FARM_MAP_META.junctions, homes: FARM_MAP_META.homes,
      core: FARM_HOME_TOP, heroStart: FARM_MAP_META.heroStart, pond: null,
      slots: FARM_SLOTS, waves: FARM_WAVES
    }
  };
  const LEVEL_ORDER = ['forest', 'farm'];
  const LEVEL_CARDS = [
    { id: 'forest', chapter: '第一关', name: '晨露小径', subtitle: MAP_META.subtitle, totalWaves: 10, buildable: 17, scene: 0, tag: '经典' },
    { id: 'farm', chapter: '第二关', name: '金穗农庄', subtitle: FARM_MAP_META.subtitle, totalWaves: 12, buildable: 12, scene: 2, tag: '新' }
  ];

  function useLevel(id) {
    if (LEVELS[id]) activeLevelId = id;
    return activeLevelId;
  }

  const VGData = {
    W: W, H: H, TOP_H: TOP_H, BOTTOM_H: BOTTOM_H,
    pointOnPath: pointOnPath, nearestOnPaths: nearestOnPaths,
    DIFFICULTY_ORDER: DIFFICULTY_ORDER, DIFFICULTIES: DIFFICULTIES,
    TOWERS: TOWERS, TOWER_ORDER: TOWER_ORDER, getTowerStats: getTowerStats,
    SQUAD: SQUAD, EARLY_CALL: EARLY_CALL,
    ENEMIES: ENEMIES,
    buildWaveSpawns: buildWaveSpawns, waveComposition: waveComposition,
    prepTimeForWave: prepTimeForWave,
    HERO: HERO, SKILLS: SKILLS, SKILL_ORDER: SKILL_ORDER,
    LEVEL_ORDER: LEVEL_ORDER, LEVEL_CARDS: LEVEL_CARDS, LEVELS: LEVELS,
    useLevel: useLevel,
    currentLevelId: function () { return activeLevelId; }
  };
  const levelGetters = {
    PATHS: function () { return activeLevel().paths; },
    ROUTE_IDS: function () { return activeLevel().routeIds; },
    JUNCTIONS: function () { return activeLevel().junctions; },
    CORE: function () { return activeLevel().core; },
    HOMES: function () { return activeLevel().homes; },
    SPAWNS: function () { return activeLevel().meta.spawns || []; },
    HERO_START: function () { return activeLevel().heroStart; },
    POND: function () { return activeLevel().pond; },
    SLOTS: function () { return activeLevel().slots; },
    MAP_META: function () { return activeLevel().meta; },
    WAVES: function () { return activeLevel().waves; }
  };
  Object.keys(levelGetters).forEach(function (key) {
    Object.defineProperty(VGData, key, { enumerable: true, configurable: true, get: levelGetters[key] });
  });
  window.VGData = VGData;
})();
