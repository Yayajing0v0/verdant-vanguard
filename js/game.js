(function () {
  'use strict';

  /* =====================================================================
     绿荫守卫战 · 游戏主程序
     Pure vanilla JS + Canvas 2D. No modules, no network, no dependencies.
     ===================================================================== */

  const D = window.VGData;
  const A = window.VGArt;
  const AU = window.VGAudio;
  const W = D.W;
  const H = D.H;
  const TAU = Math.PI * 2;
  let WAVE_TOTAL = D.MAP_META.totalWaves;

  const KEYS = {
    settings: 'verdant_settings_v1',
    save: 'verdant_save_v5',
    records: 'verdant_records_v1'
  };

  const $ = function (id) { return document.getElementById(id); };
  const UI = {};

  const State = {
    mode: 'menu',
    run: null,
    difficulty: 'normal',
    level: 'forest',
    settings: { difficulty: 'normal', level: 'forest', sound: true, tutorialSeen: false },
    records: {},
    pendingSave: null,
    modal: null,
    speed: 1,
    realTime: 0,
    lastNow: 0,
    lastSaveAt: 0,
    lastHudSync: 0,
    stageScale: 1,
    canvasQuality: 1,
    hoverSlot: -1,
    popOptions: [],
    popSelected: 0,
    endTimer: 0,
    endVictory: false,
    debugFast: false,
    ctx: null,
    storageOk: true
  };

  /* ------------------------------------------------------------------ */
  /*  Small helpers                                                      */
  /* ------------------------------------------------------------------ */

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }
  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }
  function recordKey(difficultyId, levelId) {
    return (levelId || 'forest') === 'forest' ? difficultyId : (levelId || 'forest') + ':' + difficultyId;
  }
  function currentRecord() {
    return State.records[recordKey(State.difficulty, State.level)] || { wins: 0, bestWave: 0, bestStars: 0, bestLives: 0, bestTime: 0 };
  }

  function applyLevel(levelId) {
    const id = D.useLevel(levelId || State.level || 'forest');
    WAVE_TOTAL = D.MAP_META.totalWaves;
    State.level = id;
    if (State.settings) State.settings.level = id;
    return id;
  }

  /* ------------------------------------------------------------------ */
  /*  Local storage (safe on file:// and private windows)                */
  /* ------------------------------------------------------------------ */

  function readStore(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      State.storageOk = false;
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      State.storageOk = false;
      return false;
    }
  }

  function removeStore(key) {
    try { window.localStorage.removeItem(key); } catch (e) { State.storageOk = false; }
  }

  function normalizeSettings(raw) {
    const s = Object.assign({ difficulty: 'normal', level: 'forest', sound: true, tutorialSeen: false }, raw || {});
    if (!D.DIFFICULTIES[s.difficulty]) s.difficulty = 'normal';
    if (D.LEVEL_ORDER.indexOf(s.level) < 0) s.level = 'forest';
    s.sound = s.sound !== false;
    s.tutorialSeen = !!s.tutorialSeen;
    return s;
  }

  function loadSettings() {
    State.settings = normalizeSettings(readStore(KEYS.settings));
  }

  function saveSettings() {
    writeStore(KEYS.settings, State.settings);
  }

  function defaultRecord() {
    return { wins: 0, bestWave: 0, bestStars: 0, bestLives: 0, bestTime: 0 };
  }

  function loadRecords() {
    const raw = readStore(KEYS.records);
    State.records = {};
    D.LEVEL_ORDER.forEach(function (lid) {
      D.DIFFICULTY_ORDER.forEach(function (id) {
        const key = recordKey(id, lid);
        const r = raw && raw[key] ? raw[key] : null;
        State.records[key] = r ? Object.assign(defaultRecord(), r) : defaultRecord();
      });
    });
  }

  function saveRecords() {
    writeStore(KEYS.records, State.records);
  }

  function validPendingSave(wrapper) {
    return !!(wrapper && wrapper.v === 5 && wrapper.snapshot && typeof wrapper.snapshot === 'object' &&
      D.DIFFICULTIES[wrapper.snapshot.difficulty] &&
      D.LEVEL_ORDER.indexOf(wrapper.snapshot.levelId || 'forest') >= 0 &&
      (wrapper.snapshot.phase === 'prep' || wrapper.snapshot.phase === 'wave') &&
      Number.isFinite(wrapper.snapshot.waveIndex));
  }

  /* ------------------------------------------------------------------ */
  /*  Run creation / saving                                              */
  /* ------------------------------------------------------------------ */

  function makeRun(difficultyId) {
    const diff = D.DIFFICULTIES[difficultyId] || D.DIFFICULTIES.normal;
    const run = {
      levelId: D.currentLevelId(),
      difficulty: diff.id,
      phase: 'prep',
      waveIndex: 0,
      prepTimer: D.prepTimeForWave(0),
      waveTime: 0,
      waveSpawns: [],
      waveSpawnIdx: 0,
      waveTotal: 0,
      waveResolved: 0,
      waveStates: [],
      gold: diff.startGold,
      lives: diff.lives,
      elapsed: 0,
      kills: 0,
      leaks: 0,
      goldEarned: 0,
      nextTowerId: 1,
      nextEnemyId: 1,
      bossId: null,
      towers: [],
      enemies: [],
      projectiles: [],
      particles: [],
      floaters: [],
      effects: [],
      hero: {
        x: D.HERO_START.x, y: D.HERO_START.y, dir: 1,
        hp: D.HERO.maxHp, maxHp: D.HERO.maxHp,
        dead: false, respawnT: 0, attackCd: 0, attackAnim: 0,
        moving: false, target: null, regenWait: 0, stunT: 0, hitT: 0
      },
      skills: { vine: { cd: 0 }, cherry: { cd: 0 } },
      selectedSlot: null,
      preview: null,
      targeting: null,
      rallying: null,
      pointer: { x: W / 2, y: H / 2, inside: false },
      tutorialStep: State.settings.tutorialSeen ? 0 : 1,
      stats: { towersBuilt: 0, towersUpgraded: 0, skillsUsed: 0 },
      seenTypes: {},
      flags: {},
      shake: 0,
      damageFlash: 0,
      result: null,
      resultShown: false,
      seed: (Date.now() & 0xffff) || 1
    };
    ensureSceneTowers(run);
    return run;
  }

  function serializeRun(run) {
    return {
      v: 4,
      levelId: run.levelId || D.currentLevelId(),
      difficulty: run.difficulty,
      phase: run.phase,
      waveIndex: run.waveIndex,
      prepTimer: run.prepTimer,
      waveTime: run.waveTime,
      waveSpawnIdx: run.waveSpawnIdx,
      waveTotal: run.waveTotal,
      waveResolved: run.waveResolved,
      waveStates: (run.waveStates || []).map(function (ws) {
        return { index: ws.index, total: ws.total, resolved: ws.resolved, cleared: !!ws.cleared, spawned: !!ws.spawned };
      }),
      gold: run.gold,
      lives: run.lives,
      elapsed: run.elapsed,
      kills: run.kills,
      leaks: run.leaks,
      goldEarned: run.goldEarned,
      nextTowerId: run.nextTowerId,
      nextEnemyId: run.nextEnemyId,
      bossId: run.bossId,
      tutorialStep: run.tutorialStep,
      stats: Object.assign({}, run.stats),
      seenTypes: Object.assign({}, run.seenTypes),
      towers: run.towers.map(function (t) {
        return {
          id: t.id, slot: t.slot, type: t.type, branch: t.branch || null, level: t.level,
          fixed: !!t.fixed,
          spent: t.spent, cd: t.cd, coinCd: t.coinCd, aimDir: t.aimDir,
          phase: t.phase, recoil: t.recoil || 0,
          rally: t.rally ? { x: t.rally.x, y: t.rally.y, route: t.rally.route, d: t.rally.d } : null,
          guards: (t.guards || []).map(function (g) {
            return {
              idx: g.idx, hp: g.hp, maxHp: g.maxHp, homeX: g.homeX, homeY: g.homeY, x: g.x, y: g.y,
              dead: g.dead, respawnT: g.respawnT, cd: g.cd, attackT: g.attackT,
              slamCd: g.slamCd, stunT: g.stunT, hitT: g.hitT || 0, phase: g.phase, dir: g.dir || 1
            };
          })
        };
      }),
      enemies: run.enemies.filter(function (e) { return !e.dead; }).map(function (e) {
        return {
          id: e.id, type: e.type, route: e.route, d: e.d, hp: e.hp, maxHp: e.maxHp,
          air: !!e.air, slowT: e.slowT, slowMul: e.slowMul, rootT: e.rootT,
          burnT: e.burnT, burnDps: e.burnDps, vineT: e.vineT, vineDps: e.vineDps,
          stunT: e.stunT || 0, danceCd: e.danceCd || 0, danceT: e.danceT || 0,
          meleeCd: e.meleeCd, meleeDmg: e.meleeDmg, goldValue: e.goldValue,
          leakValue: e.leakValue, armor: e.armor, phase: e.phase, wave: e.wave == null ? null : e.wave,
          summonStage: e.summonStage || 0, shockCd: e.shockCd || 0
        };
      }),
      hero: {
        x: run.hero.x, y: run.hero.y, dir: run.hero.dir, hp: run.hero.hp, maxHp: run.hero.maxHp,
        dead: run.hero.dead, respawnT: run.hero.respawnT, attackCd: run.hero.attackCd,
        regenWait: run.hero.regenWait, stunT: run.hero.stunT
      },
      skills: { vine: run.skills.vine.cd, cherry: run.skills.cherry.cd },
      pendingCherry: run.effects.filter(function (e) { return e.type === 'cherryMark' && !e.detonated; }).map(function (e) {
        return { x: e.x, y: e.y, r: e.r, age: e.age, dur: e.dur, fuse: e.fuse, damage: e.damage, bossMul: e.bossMul, seed: e.seed };
      })
    };
  }

  function updateEnemyPosition(e) {
    const p = D.pointOnPath(e.route, e.d);
    e.x = p.x; e.y = p.y; e.angle = p.angle;
  }

  function getStats(tower) {
    return D.getTowerStats(tower.type, tower.branch || null, tower.level);
  }

  function guardKey(tower, g) {
    return 's' + tower.id + '_' + g.idx;
  }

  function squadPosts(route, d) {
    const sq = D.SQUAD;
    const total = D.PATHS[route].total;
    const posts = [];
    for (let i = 0; i < sq.count; i++) {
      const off = (i - (sq.count - 1) / 2) * sq.spacing;
      const p = D.pointOnPath(route, clamp(d + off, 0, total));
      posts.push({ x: p.x, y: p.y });
    }
    return posts;
  }

  function makeSquadAt(tower, rally) {
    const st = getStats(tower);
    const posts = squadPosts(rally.route, rally.d);
    tower.rally = { x: rally.x, y: rally.y, route: rally.route, d: rally.d };
    return posts.map(function (p, i) {
      return {
        idx: i, x: p.x, y: p.y, homeX: p.x, homeY: p.y,
        hp: st.guardMaxHp, maxHp: st.guardMaxHp,
        dead: false, respawnT: 0, cd: 0, attackT: 0,
        slamCd: 1.4, stunT: 0, hitT: 0, targetId: null, dir: 1,
        phase: (tower.id * 1.37 + i * 1.94) % 6
      };
    });
  }

  function makeSquad(tower, slot) {
    const post = D.nearestOnPaths(slot.x, slot.y);
    return makeSquadAt(tower, { x: post.x, y: post.y, route: post.route, d: post.d });
  }

  function isSquadTower(type) {
    return type === 'nut' || type === 'bokchoy';
  }

  function ensureSceneTowers(run) {
    const meta = D.MAP_META;
    if (!meta.sceneTowers || !meta.sceneTowers.length) return;
    for (let i = 0; i < meta.sceneTowers.length; i++) {
      const scene = meta.sceneTowers[i];
      let slotIndex = -1;
      for (let j = 0; j < D.SLOTS.length; j++) {
        if (D.SLOTS[j].scene && D.SLOTS[j].sceneType === scene.type) { slotIndex = j; break; }
      }
      if (slotIndex < 0) continue;
      let tower = findTowerBySlot(run, slotIndex);
      if (!tower) {
        tower = {
          id: run.nextTowerId++, slot: slotIndex, type: scene.type,
          branch: null, level: 1, spent: 0, cd: 0, coinCd: 0,
          aimDir: -1, phase: 0, recoil: 0, guards: [], rally: null, fixed: true
        };
        run.towers.push(tower);
      }
      run.nextTowerId = Math.max(run.nextTowerId, tower.id + 1);
      tower.fixed = true;
      tower.type = scene.type;
      if (isSquadTower(tower.type) && (!tower.guards || !tower.guards.length)) {
        tower.guards = makeSquad(tower, D.SLOTS[slotIndex]);
      }
    }
  }

  function findRallyCandidate(tower, px, py) {
    const slot = D.SLOTS[tower.slot];
    const st = getStats(tower);
    const sq = D.SQUAD;
    const near = D.nearestOnPaths(px, py);
    if (!near) return { ok: false, reason: '这里没有可以站队的道路' };
    if (Math.hypot(px - near.x, py - near.y) > sq.roadTolerance) {
      return { ok: false, reason: '集结点必须放在道路内' };
    }
    const rally = { x: near.x, y: near.y, route: near.route, d: near.d };
    const posts = squadPosts(rally.route, rally.d);
    for (let i = 0; i < posts.length; i++) {
      if (Math.hypot(posts[i].x - slot.x, posts[i].y - slot.y) > st.range + 0.01) {
        return { ok: false, reason: '三人小队必须都站在射程内', rally: rally, posts: posts };
      }
    }
    return { ok: true, rally: rally, posts: posts };
  }

  function deserializeRun(s) {
    if (!s || !D.DIFFICULTIES[s.difficulty] || (s.phase !== 'prep' && s.phase !== 'wave')) throw new Error('bad snapshot');
    const levelId = D.LEVEL_ORDER.indexOf(s.levelId || 'forest') >= 0 ? (s.levelId || 'forest') : 'forest';
    applyLevel(levelId);
    const run = makeRun(s.difficulty);
    run.levelId = levelId;
    run.phase = s.phase;
    run.waveIndex = clamp(Math.floor(Number(s.waveIndex) || 0), 0, WAVE_TOTAL - 1);
    run.prepTimer = clamp(Number(s.prepTimer) || 0, 0, 999);
    run.waveTime = Math.max(0, Number(s.waveTime) || 0);
    run.waveSpawnIdx = Math.max(0, Math.floor(Number(s.waveSpawnIdx) || 0));
    run.waveTotal = Math.max(0, Math.floor(Number(s.waveTotal) || 0));
    run.waveResolved = Math.max(0, Math.floor(Number(s.waveResolved) || 0));
    run.waveStates = (Array.isArray(s.waveStates) ? s.waveStates : []).filter(function (ws) {
      return ws && Number.isFinite(Number(ws.index)) && Number(ws.index) >= 0 && Number(ws.index) < WAVE_TOTAL;
    }).map(function (ws) {
      const total = Math.max(0, Math.floor(Number(ws.total) || 0));
      return {
        index: Math.floor(Number(ws.index)), total: total,
        resolved: clamp(Math.floor(Number(ws.resolved) || 0), 0, total),
        cleared: !!ws.cleared, spawned: !!ws.spawned
      };
    });
    run.gold = Math.max(0, Math.floor(Number(s.gold) || 0));
    run.lives = Math.max(0, Math.floor(Number(s.lives) || 0));
    run.elapsed = Math.max(0, Number(s.elapsed) || 0);
    run.kills = Math.max(0, Math.floor(Number(s.kills) || 0));
    run.leaks = Math.max(0, Math.floor(Number(s.leaks) || 0));
    run.goldEarned = Math.max(0, Math.floor(Number(s.goldEarned) || 0));
    run.nextTowerId = Math.max(1, Math.floor(Number(s.nextTowerId) || 1));
    run.nextEnemyId = Math.max(1, Math.floor(Number(s.nextEnemyId) || 1));
    run.bossId = s.bossId == null ? null : s.bossId;
    run.tutorialStep = Number.isFinite(s.tutorialStep) ? clamp(Math.floor(s.tutorialStep), 0, 3) : 0;
    run.stats = Object.assign({ towersBuilt: 0, towersUpgraded: 0, skillsUsed: 0 }, s.stats || {});
    run.seenTypes = Object.assign({}, s.seenTypes || {});

    run.towers = (Array.isArray(s.towers) ? s.towers : []).filter(function (t) {
      return t && D.TOWERS[t.type] && Number.isFinite(t.slot) && D.SLOTS[t.slot];
    }).map(function (t) {
      const def = D.TOWERS[t.type];
      let branch = t.branch || null;
      let level = clamp(Math.floor(Number(t.level) || 1), 1, 3);
      if (!branch || !def.branches.some(function (b) { return b.id === branch; })) { branch = null; level = 1; }
      if (branch && level < 2) level = 2;
      const nt = {
        id: Math.max(1, Math.floor(Number(t.id) || 1)),
        slot: Math.floor(t.slot), type: t.type, branch: branch, level: level,
        spent: Math.max(0, Math.round(Number(t.spent) || 0)),
        cd: Math.max(0, Number(t.cd) || 0), coinCd: Math.max(0, Number(t.coinCd) || 0),
        aimDir: t.aimDir === -1 ? -1 : 1, phase: Number(t.phase) || 0,
        recoil: clamp(Number(t.recoil) || 0, 0, 1), guards: [], rally: null,
        fixed: !!def.sceneTower
      };
      run.nextTowerId = Math.max(run.nextTowerId, nt.id + 1);
      if (isSquadTower(nt.type)) {
        const st = getStats(nt);
        const slot = D.SLOTS[nt.slot];
        let rally = null;
        if (t.rally && D.PATHS[t.rally.route] && Number.isFinite(Number(t.rally.d))) {
          const r = { x: Number(t.rally.x) || 0, y: Number(t.rally.y) || 0, route: t.rally.route, d: Number(t.rally.d) };
          const posts = squadPosts(r.route, r.d);
          const ok = posts.every(function (p) { return Math.hypot(p.x - slot.x, p.y - slot.y) <= st.range + 2; });
          if (ok) rally = r;
        }
        if (!rally) {
          const post = D.nearestOnPaths(slot.x, slot.y);
          rally = { x: post.x, y: post.y, route: post.route, d: post.d };
        }
        nt.guards = makeSquadAt(nt, rally);
        const saved = Array.isArray(t.guards) ? t.guards : [];
        for (let i = 0; i < nt.guards.length; i++) {
          const gs = saved[i];
          if (!gs) continue;
          const g = nt.guards[i];
          if (Number.isFinite(Number(gs.homeX)) && Number.isFinite(Number(gs.homeY))) {
            g.homeX = Number(gs.homeX); g.homeY = Number(gs.homeY);
          }
          if (Number.isFinite(Number(gs.x)) && Number.isFinite(Number(gs.y))) {
            g.x = Number(gs.x); g.y = Number(gs.y);
          } else { g.x = g.homeX; g.y = g.homeY; }
          g.maxHp = st.guardMaxHp || 1;
          g.hp = clamp(Number(gs.hp) || 0, 0, g.maxHp);
          g.dead = !!gs.dead || g.hp <= 0;
          if (g.dead) g.hp = 0;
          g.respawnT = Math.max(0, Number(gs.respawnT) || 0);
          if (g.dead && g.respawnT <= 0) g.respawnT = st.guardRespawn || 8;
          g.cd = Math.max(0, Number(gs.cd) || 0);
          g.attackT = clamp(Number(gs.attackT) || 0, 0, 1);
          g.slamCd = Math.max(0, Number(gs.slamCd) || 0);
          g.stunT = Math.max(0, Number(gs.stunT) || 0);
          g.phase = Number(gs.phase) || 0;
          g.dir = gs.dir === -1 ? -1 : 1;
          g.targetId = null;
        }
      }
      return nt;
    });
    ensureSceneTowers(run);

    run.enemies = (Array.isArray(s.enemies) ? s.enemies : []).filter(function (e) {
      return e && D.ENEMIES[e.type];
    }).map(function (es) {
      const cfg = D.ENEMIES[es.type];
      const e = {
        id: Math.max(1, Math.floor(Number(es.id) || 1)),
        type: es.type, route: D.PATHS[es.route] ? es.route : 'A',
        d: Math.max(0, Number(es.d) || 0),
        hp: Math.max(1, Number(es.hp) || cfg.hp), maxHp: Math.max(1, Number(es.maxHp) || cfg.hp),
        air: es.air === undefined ? !!cfg.air : !!es.air,
        slowT: Math.max(0, Number(es.slowT) || 0), slowMul: Number(es.slowMul) || 1,
        rootT: Math.max(0, Number(es.rootT) || 0),
        stunT: Math.max(0, Number(es.stunT) || 0),
        danceCd: Math.max(0, Number(es.danceCd) || (cfg.danceInterval || 0)),
        danceT: Math.max(0, Number(es.danceT) || 0),
        burnT: Math.max(0, Number(es.burnT) || 0), burnDps: Math.max(0, Number(es.burnDps) || 0),
        vineT: Math.max(0, Number(es.vineT) || 0), vineDps: Math.max(0, Number(es.vineDps) || 0),
        meleeCd: Math.max(0, Number(es.meleeCd) || 0), meleeDmg: Math.max(0, Number(es.meleeDmg) || 0),
        goldValue: Math.max(0, Math.floor(Number(es.goldValue) || 0)),
        leakValue: Math.max(0, Math.floor(Number(es.leakValue) || 0)),
        wave: (es.wave == null || !Number.isFinite(Number(es.wave))) ? null : clamp(Math.floor(Number(es.wave)), 0, WAVE_TOTAL - 1),
        armor: Math.max(0, Number(es.armor) || 0), phase: Number(es.phase) || 0,
        summonStage: Math.max(0, Math.floor(Number(es.summonStage) || 0)),
        shockCd: Math.max(0, Number(es.shockCd) || 0),
        dead: false, blocked: null, hitT: 0, x: 0, y: 0, angle: 0, attackAnim: 0
      };
      run.nextEnemyId = Math.max(run.nextEnemyId, e.id + 1);
      updateEnemyPosition(e);
      return e;
    });

    if (s.hero && typeof s.hero === 'object') {
      const h = run.hero;
      h.x = clamp(Number(s.hero.x) || D.HERO_START.x, 24, W - 24);
      h.y = clamp(Number(s.hero.y) || D.HERO_START.y, 92, H - 90);
      h.dir = s.hero.dir === -1 ? -1 : 1;
      h.hp = clamp(Number(s.hero.hp) || 0, 0, D.HERO.maxHp);
      h.maxHp = D.HERO.maxHp;
      h.dead = !!s.hero.dead || h.hp <= 0;
      h.respawnT = Math.max(0, Number(s.hero.respawnT) || 0);
      h.attackCd = Math.max(0, Number(s.hero.attackCd) || 0);
      h.regenWait = Math.max(0, Number(s.hero.regenWait) || 0);
      h.stunT = Math.max(0, Number(s.hero.stunT) || 0);
      h.target = null; h.moving = false;
      if (h.dead && h.respawnT <= 0) h.respawnT = D.HERO.respawn;
    }

    if (s.skills) {
      run.skills.vine.cd = Math.max(0, Number(s.skills.vine) || 0);
      run.skills.cherry.cd = Math.max(0, Number(s.skills.cherry) || 0);
    }
    if (Array.isArray(s.pendingCherry)) {
      s.pendingCherry.forEach(function (e) {
        if (!e || !(e.dur > 0)) return;
        const age = clamp(Number(e.age) || 0, 0, e.dur);
        run.effects.push({
          type: 'cherryMark', x: Number(e.x) || 0, y: Number(e.y) || 0,
          r: Number(e.r) || 150, age: age, dur: Number(e.dur) || 0.5,
          fuse: Number(e.fuse) || Number(e.dur) || 0.5, layer: 'front',
          damage: Number(e.damage) || 200, bossMul: Number(e.bossMul) || 1.25,
          seed: e.seed || 1
        });
      });
    }

    if (run.phase === 'wave') {
      run.waveSpawns = D.buildWaveSpawns(run.waveIndex);
      if (!run.waveTotal) run.waveTotal = run.waveSpawns.length;
      run.waveSpawnIdx = clamp(run.waveSpawnIdx, 0, run.waveSpawns.length);
      let curState = findWaveState(run, run.waveIndex);
      if (!curState) {
        curState = {
          index: run.waveIndex, total: Math.max(run.waveTotal, run.waveSpawns.length),
          resolved: run.waveResolved, cleared: false, spawned: false
        };
        run.waveStates.push(curState);
      }
      for (let wi = 0; wi < run.waveStates.length; wi++) {
        if (run.waveStates[wi].index < run.waveIndex) run.waveStates[wi].spawned = true;
      }
      curState.spawned = run.waveSpawnIdx >= run.waveSpawns.length;
    } else {
      run.waveSpawns = [];
      run.waveSpawnIdx = 0;
      run.waveTotal = 0;
      run.waveResolved = 0;
      run.waveTime = 0;
    }
    run.bossId = null;
    run.enemies.forEach(function (e) { if ((D.ENEMIES[e.type] || {}).boss && !e.dead) run.bossId = e.id; });
    return run;
  }

  function saveRun() {
    const run = State.run;
    if (!run || State.mode !== 'game' || run.phase === 'victory' || run.phase === 'defeat') return;
    const wrapper = { v: 5, savedAt: Date.now(), snapshot: serializeRun(run) };
    State.pendingSave = wrapper;
    writeStore(KEYS.save, wrapper);
    State.lastSaveAt = State.realTime;
  }

  function clearPendingSave() {
    State.pendingSave = null;
    removeStore(KEYS.save);
  }

  function loadPendingFromStore() {
    const raw = readStore(KEYS.save);
    State.pendingSave = validPendingSave(raw) ? raw : null;
    return State.pendingSave;
  }

  function releaseBlocker(run, key) {
    if (!run || !key) return;
    for (let i = 0; i < run.enemies.length; i++) {
      if (run.enemies[i].blocker === key) run.enemies[i].blocker = null;
    }
  }

  function findEnemy(run, id) {
    for (let i = 0; i < run.enemies.length; i++) if (run.enemies[i].id === id) return run.enemies[i];
    return null;
  }

  function findTowerById(run, id) {
    for (let i = 0; i < run.towers.length; i++) if (run.towers[i].id === id) return run.towers[i];
    return null;
  }

  function findTowerBySlot(run, slotIndex) {
    for (let i = 0; i < run.towers.length; i++) if (run.towers[i].slot === slotIndex) return run.towers[i];
    return null;
  }

  function findBoss(run) {
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (!e.dead && (D.ENEMIES[e.type] || {}).boss) return e;
    }
    return null;
  }

  function findWaveState(run, index) {
    const list = run.waveStates || [];
    for (let i = 0; i < list.length; i++) if (list[i].index === index) return list[i];
    return null;
  }

  function activeWaveStates(run) {
    const out = [];
    const list = run.waveStates || [];
    for (let i = 0; i < list.length; i++) if (!list[i].cleared) out.push(list[i]);
    return out;
  }

  function waveHudStats(run) {
    let total = 0, resolved = 0, active = 0;
    const list = run.waveStates || [];
    for (let i = 0; i < list.length; i++) {
      const ws = list[i];
      if (ws.cleared) continue;
      active++;
      total += ws.total;
      resolved += Math.min(ws.total, ws.resolved);
    }
    if (!active) { total = run.waveTotal || 0; resolved = run.waveResolved || 0; }
    return { total: total, resolved: resolved, active: active };
  }

  function isWaveSpawnDone(run) {
    return !!(run && run.phase === 'wave' && run.waveSpawns && run.waveSpawns.length > 0 &&
      run.waveSpawnIdx >= run.waveSpawns.length);
  }

  function getEarlyCallInfo(run) {
    if (!run || run.phase !== 'wave' || run.waveIndex >= WAVE_TOTAL - 1) return null;
    if (!isWaveSpawnDone(run)) return null;
    const cfg = D.EARLY_CALL;
    const lastSpawnT = run.waveSpawns[run.waveSpawns.length - 1].t;
    const since = Math.max(0, run.waveTime - lastSpawnT);
    const remaining = Math.max(0, cfg.window - since);
    const bonus = Math.min(cfg.max, Math.max(0, Math.ceil(remaining) * cfg.rate));
    const autoWindow = cfg.window;
    const autoIn = Math.max(0, autoWindow - since);
    return {
      nextIndex: run.waveIndex + 1, remaining: remaining, seconds: Math.ceil(remaining),
      bonus: bonus, sinceAllSpawned: since, window: cfg.window, rate: cfg.rate,
      autoIn: autoIn, autoSeconds: Math.ceil(autoIn), autoWindow: autoWindow
    };
  }

  function shouldAutoNextWave(run) {
    if (!run || run.phase !== 'wave' || run.waveIndex >= WAVE_TOTAL - 1 || !isWaveSpawnDone(run)) return false;
    const info = getEarlyCallInfo(run);
    return !!info && info.autoIn <= 0.00001;
  }

  function settleEnemyWave(run, e) {
    if (e.wave == null) { run.waveResolved++; return; }
    const ws = findWaveState(run, e.wave);
    if (!ws || ws.cleared) return;
    ws.resolved = Math.min(ws.total, ws.resolved + 1);
    if (ws.index === run.waveIndex) run.waveResolved = ws.resolved;
  }

  function addWaveEnemies(run, waveId, count) {
    if (!(count > 0)) return;
    if (waveId == null) { run.waveTotal += count; return; }
    const ws = findWaveState(run, waveId);
    if (ws) {
      ws.total += count;
      if (waveId === run.waveIndex) run.waveTotal = ws.total;
    }
  }

  function aimPoint(e) {
    if (e.type === 'balloon' && e.air) return { x: e.x, y: e.y - 58 };
    if ((D.ENEMIES[e.type] || {}).boss) return { x: e.x, y: e.y - (e.type === 'dancer' ? 64 : 49) };
    return { x: e.x, y: e.y - 26 };
  }

  function blockerOwner(run, key) {
    if (!key) return null;
    if (key === 'hero') return run.hero.dead ? null : { hero: run.hero };
    if (key.charAt(0) === 's') {
      const parts = key.slice(1).split('_');
      const id = parseInt(parts[0], 10);
      const idx = parseInt(parts[1], 10);
      const tower = findTowerById(run, id);
      const g = tower && tower.guards ? tower.guards[idx] : null;
      if (g && !g.dead) return { tower: tower, guard: g };
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /*  Tiny visual effects (particles, floaters, transient effects)       */
  /* ------------------------------------------------------------------ */

  const ENEMY_INTROS = {
    cone: '新僵尸：路障僵尸 — 生命更高，注意集火。',
    runner: '新僵尸：疾跑僵尸 — 用寒冰或藤蔓拖住它。',
    bucket: '新僵尸：铁桶僵尸 — 铁桶会减免物理伤害，用火焰或高单伤对付。',
    balloon: '新僵尸：气球僵尸 — 打掉一半生命后气球会破，落地后就能被拦截。',
    allstar: '新僵尸：橄榄球僵尸 — 又快又硬，优先集火！',
    imp: '僵王召唤了小鬼！'
    ,
    slime: '新僵尸：史莱姆僵尸 — 倒下后会分裂成两只更快、更痛的小史莱姆！',
    slimelet: '小史莱姆僵尸出现了 — 死亡时会自爆，对附近守卫与阿豆造成 20 点真实伤害！',
    dancer: '舞王僵尸登场 — 每走 6 秒会停下 1 秒，召来 3 只橄榄球僵尸和 3 只史莱姆僵尸。'
  };

  function addEffect(run, type, x, y, fields) {
    const e = Object.assign({ type: type, x: x, y: y, age: 0, dur: 0.6, layer: 'front' }, fields || {});
    run.effects.push(e);
    return e;
  }

  function addParticle(run, p) {
    const o = Object.assign({
      x: 0, y: 0, vx: 0, vy: 0, gravity: 0, life: 0.6, age: 0, size: 3,
      color: '#fff2b0', shape: 'dot', rot: 0, rotSpeed: 0, drag: 0
    }, p);
    run.particles.push(o);
    if (run.particles.length > 280) run.particles.splice(0, run.particles.length - 250);
    return o;
  }

  function addFloater(run, text, x, y, color, size, kind) {
    run.floaters.push({
      text: text, x: x, y: y, age: 0, dur: 0.95,
      color: color || '#ffe17a', size: size || 15, kind: kind || 'text', rise: kind === 'gold' ? 32 : 25
    });
    if (run.floaters.length > 46) run.floaters.splice(0, run.floaters.length - 40);
  }

  function spawnBurst(run, x, y, color, count, opts) {
    const o = opts || {};
    const n = count || 8;
    for (let i = 0; i < n; i++) {
      const a = (o.dir != null ? o.dir : Math.random() * TAU) + (Math.random() - 0.5) * (o.spread || 1.2);
      const sp = (o.speed || 90) * (0.35 + Math.random() * 0.9);
      addParticle(run, {
        x: x + (Math.random() - 0.5) * (o.jitter || 8),
        y: y + (Math.random() - 0.5) * (o.jitter || 8),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        gravity: o.gravity == null ? 130 : o.gravity,
        life: (o.life || 0.5) * (0.6 + Math.random() * 0.6), age: 0,
        size: (o.size || 3.5) * (0.55 + Math.random() * 0.8),
        color: Array.isArray(color) ? color[i % color.length] : color,
        shape: o.shape || 'dot', rot: Math.random() * TAU, rotSpeed: (Math.random() - 0.5) * 8,
        drag: o.drag == null ? 0.03 : o.drag
      });
    }
  }

  function spawnLeafBurst(run, x, y, count) {
    const cols = ['#8fc45b', '#b9dc77', '#efca61', '#6da54c'];
    for (let i = 0; i < (count || 10); i++) {
      const a = -Math.PI * (0.15 + Math.random() * 0.7);
      const sp = 45 + Math.random() * 110;
      addParticle(run, {
        x: x + (Math.random() - 0.5) * 22, y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(a) * sp + (Math.random() - 0.5) * 40, vy: Math.sin(a) * sp - Math.random() * 25,
        gravity: 160, life: 0.8 + Math.random() * 0.6, age: 0,
        size: 5 + Math.random() * 4, color: cols[i % cols.length], shape: 'leaf',
        rot: Math.random() * TAU, rotSpeed: (Math.random() - 0.5) * 7, drag: 0.022
      });
    }
  }

  function spawnGoldBurst(run, x, y, count) {
    for (let i = 0; i < (count || 3); i++) {
      const a = -Math.PI * (0.25 + Math.random() * 0.5);
      const sp = 55 + Math.random() * 75;
      addParticle(run, {
        x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        gravity: 240, life: 0.65 + Math.random() * 0.3, age: 0,
        size: 4.2 + Math.random() * 1.8, color: '#ffd766', shape: 'coin',
        rot: Math.random() * TAU, rotSpeed: (Math.random() - 0.5) * 10, drag: 0.02
      });
    }
  }

  function addGold(run, amount, opts) {
    const o = opts || {};
    const amt = Math.round(amount);
    if (!(amt > 0)) return;
    run.gold += amt;
    if (o.earned !== false) run.goldEarned += amt;
    if (o.floater !== false && o.x != null && o.y != null) {
      addFloater(run, '+' + amt, o.x, o.y, '#ffe17a', 15, 'gold');
    }
    if (o.coinParticles !== false && o.x != null && o.y != null) spawnGoldBurst(run, o.x, o.y, o.particleCount || 3);
    if (o.coinSound !== false) AU.playThrottled('coin', o.throttle == null ? 85 : o.throttle);
  }

  /* ------------------------------------------------------------------ */
  /*  Enemy spawning + damage                                            */
  /* ------------------------------------------------------------------ */

  function spawnEnemy(run, type, route, d, opts) {
    const cfg = D.ENEMIES[type];
    if (!cfg) return null;
    const diff = D.DIFFICULTIES[run.difficulty];
    const o = opts || {};
    const id = run.nextEnemyId++;
    const hp = Math.max(1, Math.round(cfg.hp * diff.enemyHp));
    const e = {
      id: id, type: type, route: D.PATHS[route] ? route : 'A',
      d: Math.max(0, d || 0),
      hp: hp, maxHp: hp,
      air: !!cfg.air,
      slowT: 0, slowMul: 1, rootT: 0, stunT: 0,
      burnT: 0, burnDps: 0, vineT: 0, vineDps: 0,
      meleeCd: 0.55,
      meleeDmg: cfg.melee ? cfg.melee.damage * diff.enemyDmg : 0,
      goldValue: Math.max(1, Math.round(cfg.gold * diff.goldMul)),
      leakValue: cfg.leak,
      armor: cfg.armor,
      phase: (id * 1.618 + (run.seed || 0) * 0.01) % TAU,
      dead: false, blocked: null, hitT: 0, x: 0, y: 0, angle: 0,
      wave: o.wave == null ? null : o.wave,
      summonStage: 0, shockCd: cfg.boss && type === 'boss' ? 7.5 : 0,
      danceCd: type === 'dancer' ? (cfg.danceInterval || 8) : 0,
      danceT: 0
    };
    updateEnemyPosition(e);
    run.enemies.push(e);
    if (cfg.boss) {
      run.bossId = id;
      AU.play('bossRoar');
      if (type === 'dancer') showToast('舞王僵尸登场！每走 6 秒会停下 1 秒，召来 3 只橄榄球僵尸和 3 只史莱姆僵尸。', 'warn', 3200);
      else showToast('僵王机甲降临！小心它的震荡波与召唤。', 'warn', 3200);
    } else if (!run.seenTypes[type]) {
      if (!o.silent && ENEMY_INTROS[type]) showToast(ENEMY_INTROS[type], 'info', 3200);
    }
    run.seenTypes[type] = true;
    return e;
  }

  function popBalloon(run, e) {
    if (!e || e.dead || !e.air) return;
    e.air = false;
    addFloater(run, '气球破了！', e.x, e.y - 116, '#e6fbff', 14);
    spawnBurst(run, e.x, e.y - 112, ['#ffd5cb', '#eedccb', '#e6f4ff'], 7, { speed: 95, gravity: 70, size: 4, life: 0.5 });
    AU.playThrottled('pop', 60);
  }

  function killEnemy(run, e, opts) {
    if (!e || e.dead) return;
    e.dead = true;
    e.blocked = null;
    e.hp = 0;
    run.kills++;
    settleEnemyWave(run, e);
    addGold(run, e.goldValue, { earned: true, x: e.x, y: e.y - 38, floater: true, coinParticles: true, throttle: 65 });
    const cfg = D.ENEMIES[e.type] || {};
    spawnLeafBurst(run, e.x, e.y - 22, cfg.boss ? 24 : 5);
    spawnBurst(run, e.x, e.y - 32, ['#d5d7a4', '#928f69', '#f1d787'], cfg.boss ? 22 : 5, { speed: 85, size: 3.5, life: 0.45, gravity: 150 });
    if (cfg.boss) {
      run.bossId = null;
      run.shake = Math.max(run.shake, 1.25);
      addEffect(run, 'explosion', e.x, e.y - 42, { r: 138, age: 0, dur: 0.85, layer: 'front', seed: e.id });
      addEffect(run, 'sparkleRing', e.x, e.y - 4, { r: 128, age: 0, dur: 0.9, layer: 'front', color: 'rgba(255,214,110,.95)', dot: 'rgba(255,236,158,.95)', seed: e.id });
      const bossName = cfg.name || '僵王';
      addFloater(run, bossName + '倒下了！', e.x, e.y - 136, '#ffe59b', 25);
      AU.play('explosion');
      showToast(bossName + '倒下了！' + (e.type === 'dancer' ? '清理它召来的僵尸！' : '消灭剩余的小鬼！'), 'success', 3200);
    } else if (cfg.splitInto) {
      splitSlime(run, e);
    }
    if (e.type === 'slimelet') explodeSlimelet(run, e);
  }

  function splitSlime(run, e) {
    const cfg = D.ENEMIES[e.type];
    if (!cfg || !cfg.splitInto) return;
    const count = cfg.splitCount || 2;
    const total = D.PATHS[e.route].total;
    for (let i = 0; i < count; i++) {
      const d = clamp(e.d + (i === 0 ? -10 : 10), 0, Math.max(0, total - 2));
      spawnEnemy(run, cfg.splitInto, e.route, d, { silent: true, wave: e.wave });
    }
    addWaveEnemies(run, e.wave, count);
    addFloater(run, '分裂！', e.x, e.y - 44, '#c5f49b', 13);
    spawnBurst(run, e.x, e.y - 24, ['#9bd46a', '#c4ee8e', '#6fbf5b'], 8, { speed: 80, gravity: 160, size: 4, life: 0.45 });
  }

  function explodeSlimelet(run, e) {
    const blast = (D.ENEMIES.slimelet || {}).deathBlast;
    if (!blast) return;
    const radius = blast.radius || 52;
    const damage = blast.damage || 20;
    let hits = 0;
    // 真实伤害：无视守卫护甲，但只影响士兵与阿豆，不伤害塔体本身。
    for (let i = 0; i < run.towers.length; i++) {
      const tower = run.towers[i];
      const guards = tower.guards || [];
      for (let gi = 0; gi < guards.length; gi++) {
        const g = guards[gi];
        if (!g || g.dead) continue;
        if (Math.hypot(g.x - e.x, g.y - e.y) <= radius) {
          g.hp -= damage;
          g.hitT = Math.max(g.hitT || 0, 0.15);
          hits++;
          if (g.hp <= 0) killGuard(run, tower, g);
        }
      }
    }
    const h = run.hero;
    if (!h.dead && Math.hypot(h.x - e.x, h.y - e.y) <= radius) {
      damageHero(run, damage);
      hits++;
    }
    addEffect(run, 'sparkleRing', e.x, e.y - 10, {
      r: radius, age: 0, dur: 0.42, layer: 'front',
      color: 'rgba(186,243,117,.96)', dot: 'rgba(240,255,178,.97)', seed: e.id
    });
    spawnBurst(run, e.x, e.y - 20, ['#b7ee7d', '#7fca65', '#f2ffc1'], 10, { speed: 95, gravity: 130, size: 4, life: 0.45 });
    addFloater(run, '自爆！', e.x, e.y - 44, '#d7ffab', 14);
    if (hits > 0) addFloater(run, '-' + damage + ' 真实伤害', e.x, e.y - 68, '#ffd7a0', 13);
    AU.playThrottled('pop', 70);
  }

  function leakEnemy(run, e) {
    if (!e || e.dead) return;
    e.dead = true;
    e.blocked = null;
    run.leaks++;
    settleEnemyWave(run, e);
    run.lives = Math.max(0, run.lives - e.leakValue);
    run.damageFlash = Math.max(run.damageFlash, 1);
    run.shake = Math.max(run.shake, 0.42);
    const home = (D.PATHS[e.route] && D.PATHS[e.route].home) || (D.HOMES && D.HOMES[0]) || D.CORE;
    addEffect(run, 'coreHit', home.x + 12, home.y - 28, { age: 0, dur: 0.65, layer: 'front' });
    addFloater(run, '-' + e.leakValue + ' 生命', home.x + 58, home.y - 82, '#ffb6a2', 21);
    AU.play('leak');
    bumpStat('lives');
    if (run.lives <= 0) endRun(run, false);
  }

  function damageEnemy(run, e, amount, opts) {
    if (!e || e.dead) return 0;
    const o = opts || {};
    let dmg = Math.max(0, amount);
    if (o.ignoreArmor) dmg = Math.max(1, dmg);
    else dmg = Math.max(1, dmg - (e.armor || 0));
    e.hp -= dmg;
    e.hitT = 0.15;
    if (e.type === 'balloon' && e.air && e.hp <= e.maxHp * D.ENEMIES.balloon.popAt) {
      popBalloon(run, e);
    }
    if (e.hp <= 0) killEnemy(run, e, o);
    return dmg;
  }

  function applySlow(e, mul, time) {
    if (!e || e.dead || !(mul < 1) || !(time > 0)) return;
    if (e.slowT <= 0 || mul <= e.slowMul) e.slowMul = mul;
    e.slowT = Math.max(e.slowT, time);
  }

  function applyBurn(e, dps, time) {
    if (!e || e.dead || !(dps > 0) || !(time > 0)) return;
    e.burnDps = Math.max(e.burnDps, dps);
    e.burnT = Math.max(e.burnT, time);
  }

  function applyStun(e, time) {
    if (!e || e.dead || !(time > 0)) return;
    e.stunT = Math.max(e.stunT || 0, time);
  }

  /* ------------------------------------------------------------------ */
  /*  Guards + hero damage                                               */
  /* ------------------------------------------------------------------ */

  function damageGuard(run, tower, g, raw, sourceEnemy, reflect) {
    if (!g || g.dead) return;
    const st = getStats(tower);
    const dmg = Math.max(1, raw - (st.guardArmor || 0));
    g.hp -= dmg;
    g.hitT = 0.15;
    if (reflect && st.guardThorns > 0 && sourceEnemy && !sourceEnemy.dead) {
      const back = Math.max(1, Math.round(raw * st.guardThorns));
      damageEnemy(run, sourceEnemy, back, { ignoreArmor: true, source: 'thorns' });
    }
    if (g.hp <= 0) killGuard(run, tower, g);
  }

  function killGuard(run, tower, g) {
    if (!g || g.dead) return;
    g.dead = true;
    g.hp = 0;
    g.respawnT = getStats(tower).guardRespawn || 8;
    g.attackT = 0;
    g.stunT = 0;
    g.cd = 0;
    g.targetId = null;
    releaseBlocker(run, guardKey(tower, g));
      addFloater(run, '卫兵倒下了', g.x, g.y - 46, '#ffd3a5', 11);
    spawnBurst(run, g.x, g.y - 20, ['#e0ba7b', '#a56f3f', '#f0d18e'], 8, { speed: 100, gravity: 180, size: 4 });
    AU.playThrottled('guardDown', 220);
  }

  function damageHero(run, amount) {
    const h = run.hero;
    if (h.dead) return;
    h.hp = Math.max(0, h.hp - amount);
    h.hitT = 0.25;
    h.regenWait = D.HERO.hpRegenDelay;
    if (h.hp <= 0) {
      h.dead = true;
      h.hp = 0;
      h.respawnT = D.HERO.respawn;
      h.moving = false;
      h.target = null;
      h.stunT = 0;
      releaseBlocker(run, 'hero');
      addEffect(run, 'sparkleRing', h.x, h.y, { r: 58, age: 0, dur: 0.6, layer: 'front', color: 'rgba(255,195,148,.9)', seed: 4 });
      addFloater(run, '阿豆倒下了', h.x, h.y - 82, '#ffc6ae', 14);
      showToast('阿豆倒下了，' + D.HERO.respawn + ' 秒后重整旗鼓。', 'warn', 2400);
      AU.play('heroDown');
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Building, upgrading, selling                                       */
  /* ------------------------------------------------------------------ */

  function buildTower(run, slotIndex, type, opts) {
    const def = D.TOWERS[type];
    const slot = D.SLOTS[slotIndex];
    if (!def || !slot || slot.scene || def.sceneTower || findTowerBySlot(run, slotIndex)) return null;
    const o = opts || {};
    const cost = def.base.cost;
    if (!o.free) {
      if (run.gold < cost) return null;
      run.gold -= cost;
    }
    const id = run.nextTowerId++;
    const t = {
      id: id, slot: slotIndex, type: type, branch: null, level: 1,
      spent: cost, cd: 0, coinCd: 1.0, aimDir: 1,
      phase: (id * 0.713) % TAU, recoil: 0, guards: [], rally: null
    };
    if (isSquadTower(type)) t.guards = makeSquad(t, slot);
    run.towers.push(t);
    run.stats.towersBuilt++;
    addEffect(run, 'sparkleRing', slot.x, slot.y, { r: 54, age: 0, dur: 0.55, layer: 'front', color: 'rgba(255,231,146,.9)', seed: id });
    spawnLeafBurst(run, slot.x, slot.y - 22, 10);
    addFloater(run, '种下了 ' + getStats(t).name, slot.x, slot.y - 92, '#fff1bd', 14);
    AU.play('build');
    advanceTutorial('build');
    syncHud(true);
    saveRun();
    return t;
  }

  function upgradeTower(run, tower, branchId, opts) {
    if (!tower) return false;
    const def = D.TOWERS[tower.type];
    const branch = def.branches.find(function (b) { return b.id === branchId; });
    if (!branch || tower.level >= 3) return false;
    if (tower.level === 2 && tower.branch !== branchId) return false;
    const targetLevel = tower.level + 1;
    const stage = branch.levels[targetLevel - 2];
    if (!stage) return false;
    const o = opts || {};
    const cost = stage.cost;
    if (!o.free) {
      if (run.gold < cost) return false;
      run.gold -= cost;
    }
    tower.branch = branchId;
    tower.level = targetLevel;
    tower.spent += cost;
    tower.cd = Math.min(tower.cd, 0.2);
    tower.coinCd = Math.min(tower.coinCd, 1.0);
    tower.recoil = 0;
    if (isSquadTower(tower.type)) {
      const st = getStats(tower);
      if (!tower.guards || !tower.guards.length) tower.guards = makeSquad(tower, D.SLOTS[tower.slot]);
      for (let gi = 0; gi < tower.guards.length; gi++) {
        const g = tower.guards[gi];
        releaseBlocker(run, guardKey(tower, g));
        g.maxHp = st.guardMaxHp;
        g.hp = st.guardMaxHp;
        g.dead = false;
        g.respawnT = 0;
        g.stunT = 0;
        g.targetId = null;
        g.cd = 0;
      }
    }
    run.stats.towersUpgraded++;
    const slot = D.SLOTS[tower.slot];
    addEffect(run, 'sparkleRing', slot.x, slot.y, { r: 66, age: 0, dur: 0.65, layer: 'front', color: 'rgba(255,232,142,.95)', seed: tower.id + targetLevel });
    spawnLeafBurst(run, slot.x, slot.y - 25, 14);
    addFloater(run, stage.name + '！', slot.x, slot.y - 96, '#fff2bd', 16);
    AU.play('upgrade');
    advanceTutorial('upgrade');
    syncHud(true);
    saveRun();
    return true;
  }

  function sellTower(run, tower) {
    if (!tower || tower.fixed) return 0;
    const idx = run.towers.indexOf(tower);
    if (idx < 0) return 0;
    const refund = Math.floor(tower.spent * 0.7);
    run.towers.splice(idx, 1);
    if (tower.guards) tower.guards.forEach(function (g) { releaseBlocker(run, guardKey(tower, g)); });
    const slot = D.SLOTS[tower.slot];
    addGold(run, refund, { earned: false, x: slot.x, y: slot.y - 52, floater: true, coinParticles: true, coinSound: true });
    spawnLeafBurst(run, slot.x, slot.y - 24, 12);
    addEffect(run, 'sparkleRing', slot.x, slot.y, { r: 50, age: 0, dur: 0.5, layer: 'front', color: 'rgba(255,226,150,.8)', seed: tower.id });
    AU.play('sell');
    if (run.selectedSlot === tower.slot) closePopover();
    syncHud(true);
    saveRun();
    return refund;
  }

  /* ------------------------------------------------------------------ */
  /*  Combat: targets, projectiles, tower fire                           */
  /* ------------------------------------------------------------------ */

  function findTowerTarget(run, tower, stats, slot) {
    let best = null;
    let bestProg = -1;
    const r2 = stats.range * stats.range;
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (e.dead) continue;
      const dx = e.x - slot.x, dy = e.y - slot.y;
      if (dx * dx + dy * dy > r2) continue;
      const prog = e.d / D.PATHS[e.route].total;
      if (prog > bestProg) { bestProg = prog; best = e; }
    }
    return best;
  }

  function towerProjectileKind(tower) {
    if (tower.type === 'pea') return tower.branch === 'fire' ? 'fire' : 'pea';
    if (tower.type === 'snow') return tower.branch === 'melon' ? 'melon' : 'ice';
    if (tower.type === 'cabbage') return 'cabbage';
    if (tower.type === 'bokchoy') return 'pea';
    return 'sun';
  }

  function fireTower(run, tower, target, stats) {
    const slot = D.SLOTS[tower.slot];
    const ap = aimPoint(target);
    tower.aimDir = target.x < slot.x ? -1 : 1;
    tower.recoil = 1;
    tower.cd = stats.interval;

    if (stats.projectile === 'nova') {
      addEffect(run, 'nova', slot.x, slot.y - 6, { r: stats.novaRadius, age: 0, dur: 0.58, layer: 'front', seed: tower.id });
      const rr = stats.novaRadius * stats.novaRadius;
      for (let i = 0; i < run.enemies.length; i++) {
        const e = run.enemies[i];
        if (e.dead) continue;
        const dx = e.x - slot.x, dy = e.y - slot.y;
        if (dx * dx + dy * dy <= rr) {
          damageEnemy(run, e, stats.damage, { source: 'nova' });
          if (!e.dead) applySlow(e, stats.slowMul, stats.slowTime);
        }
      }
      run.shake = Math.max(run.shake, 0.1);
      AU.playThrottled('nova', 150);
      return;
    }

    const kind = towerProjectileKind(tower);
    const shots = stats.shots || 1;
    let bigCabbage = false;
    let shotDamage = stats.damage;
    let shotSplash = stats.splash || 0;
    let stunTime = 0;
    let bigScale = 1;
    if (tower.type === 'cabbage' && (stats.bigChance || 0) > 0 && Math.random() < stats.bigChance) {
      bigCabbage = true;
      shotDamage = stats.bigDamage || 100;
      shotSplash = (stats.splash || 0) * (stats.bigSplashMul || 1.5);
      stunTime = stats.bigStun || 1.0;
      bigScale = stats.bigScale || 1.5;
      addFloater(run, '巨型卷心菜！', slot.x, slot.y - 98, '#ffe9a6', 13);
    }
    let speed = 565;
    if (kind === 'fire') speed = 500;
    if (kind === 'ice') speed = 550;
    if (kind === 'melon') speed = 430;
    if (kind === 'cabbage') speed = 430;
    if (kind === 'sun') speed = 520;
    for (let i = 0; i < shots; i++) {
      const off = shots > 1 ? (i - (shots - 1) / 2) * 8 : 0;
      const lobbed = kind === 'melon' || kind === 'cabbage';
      const sx = slot.x + tower.aimDir * (lobbed ? 18 : 24);
      const sy = slot.y - (lobbed ? 64 : 60) + off;
      run.projectiles.push({
        kind: kind, hero: false,
        x: sx, y: sy,
        targetId: target.id, lastTx: ap.x, lastTy: ap.y,
        damage: shotDamage,
        splash: shotSplash,
        stunTime: stunTime,
        big: bigCabbage, bigScale: bigScale,
        burnDps: stats.burnDps || 0,
        burnTime: stats.burnTime || 0,
        slowMul: stats.slowMul || 1,
        slowTime: stats.slowTime || 0,
        speed: speed, angle: Math.atan2(ap.y - sy, ap.x - sx),
        age: 0, delay: i * 0.055, r: kind === 'melon' ? 7.2 : (kind === 'cabbage' ? (bigCabbage ? 8.4 : 6.8) : (kind === 'fire' ? 4.8 : 3.9)),
        level: tower.level, phase: tower.id * 0.8 + i,
        totalDist: dist(sx, sy, ap.x, ap.y), traveled: 0, arc: 0, spin: 0
      });
    }
    if (kind === 'fire') AU.playThrottled('shoot_fire', 105);
    else if (kind === 'ice') AU.playThrottled('shoot_ice', 100);
    else if (kind === 'melon') AU.playThrottled('shoot_melon', 170);
    else if (kind === 'cabbage') AU.playThrottled('shoot_melon', 150);
    else if (kind === 'sun') AU.playThrottled('shoot_sun', 115);
    else AU.playThrottled('shoot_pea', tower.type === 'pea' && tower.branch === 'rapid' ? 46 : 70);
  }

  function updateTowers(run, dt) {
    for (let i = 0; i < run.towers.length; i++) {
      const t = run.towers[i];
      const slot = D.SLOTS[t.slot];
      const st = getStats(t);
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 5.5);
      if (t.cd > 0) t.cd -= dt;
      if (t.coinCd > 0) t.coinCd -= dt;
      if (st.guardMaxHp) continue; // guard handled separately
      if (st.coinAmount) {
        if (t.coinCd <= 0) {
          t.coinCd = st.coinInterval || 7;
          addGold(run, st.coinAmount, {
            earned: true, x: slot.x + 6, y: slot.y - 66,
            floater: true, coinParticles: true, particleCount: 2, coinSound: true, throttle: 110
          });
        }
      }
      if (t.cd <= 0) {
        const target = findTowerTarget(run, t, st, slot);
        if (target) fireTower(run, t, target, st);
      }
    }
  }

  function impactProjectile(run, p, target) {
    const main = target && !target.dead && p.splash <= 0 ? target : (target && !target.dead ? target : null);
    const kind = p.kind || 'pea';
    if (p.splash > 0) {
      const hits = [];
      for (let i = 0; i < run.enemies.length; i++) {
        const e = run.enemies[i];
        if (e.dead) continue;
        const ap = aimPoint(e);
        const dx = ap.x - p.x, dy = ap.y - p.y;
        if (dx * dx + dy * dy <= p.splash * p.splash) hits.push(e);
      }
      for (let i = 0; i < hits.length; i++) {
        const e = hits[i];
        const isMain = e === main;
        const mult = isMain ? 1 : (main ? 0.65 : 0.8);
        damageEnemy(run, e, p.damage * mult, { source: 'projectile' });
        if (e.dead) continue;
        if (p.burnDps > 0) applyBurn(e, p.burnDps, p.burnTime);
        if (p.slowMul < 1) applySlow(e, p.slowMul, p.slowTime);
        if (p.stunTime > 0) applyStun(e, p.stunTime);
      }
      if (kind === 'melon') {
        addEffect(run, 'nova', p.x, p.y + 24, { r: p.splash * 1.12, age: 0, dur: 0.46, layer: 'front', seed: Math.round(p.x) });
        AU.playThrottled('nova', 110);
      } else if (kind === 'cabbage') {
        const ringR = p.splash * (p.big ? 1.08 : 1);
        addEffect(run, 'sparkleRing', p.x, p.y + 24, {
          r: ringR, age: 0, dur: p.big ? 0.46 : 0.38, layer: 'front',
          color: p.big ? 'rgba(255,215,115,.96)' : 'rgba(170,225,100,.93)',
          dot: p.big ? 'rgba(255,246,178,.96)' : 'rgba(228,255,177,.95)',
          seed: Math.round(p.x + p.y)
        });
        if (p.big) {
          addEffect(run, 'sparkleRing', p.x, p.y + 24, {
            r: ringR * 0.58, age: 0, dur: 0.3, layer: 'front',
            color: 'rgba(255,248,210,.95)', dot: 'rgba(255,255,221,.95)', seed: Math.round(p.x)
          });
        }
        AU.playThrottled('nova', 130);
      } else if (p.splash >= 20) {
        addEffect(run, 'sparkleRing', p.x, p.y + 24, {
          r: p.splash, age: 0, dur: 0.36, layer: 'front',
          color: kind === 'fire' || p.burnDps > 0 ? 'rgba(255,170,85,.92)' : 'rgba(255,224,133,.9)',
          dot: 'rgba(255,205,107,.95)', seed: Math.round(p.x + p.y)
        });
      }
      spawnBurst(run, p.x, p.y, kind === 'melon' ? ['#a5e7f1', '#e1fbff', '#77c8dd'] : (kind === 'cabbage' ? ['#b8e77f', '#83c76a', '#e6f8b0', '#fff2b6'] : ['#ffd27a', '#ff9c52', '#fff0b4']), 7, { speed: 85, gravity: 90, size: 3.2, life: 0.36 });
    } else {
      if (main) {
        damageEnemy(run, main, p.damage, { source: 'projectile' });
        if (!main.dead) {
          if (p.burnDps > 0) applyBurn(main, p.burnDps, p.burnTime);
          if (p.slowMul < 1) applySlow(main, p.slowMul, p.slowTime);
          if (p.stunTime > 0) applyStun(main, p.stunTime);
        }
      }
      spawnBurst(run, p.x, p.y, kind === 'ice' ? ['#ddf8ff', '#8dd9ea', '#ffffff'] : (kind === 'fire' ? ['#ffd27a', '#ff8c47'] : ['#e1f7a1', '#a9d66d', '#fff2b6']), 4, { speed: 55, gravity: 60, size: 2.4, life: 0.27 });
    }
  }

  function updateProjectiles(run, dt) {
    for (let i = 0; i < run.projectiles.length; i++) {
      const p = run.projectiles[i];
      if (p.dead) continue;
      p.age += dt;
      if (p.delay > 0) { p.delay -= dt; continue; }
      const target = p.targetId != null ? findEnemy(run, p.targetId) : null;
      let activeTarget = target && !target.dead ? target : null;
      if (!activeTarget && p.hero) {
        const nt = findHeroTarget(run);
        if (nt) { activeTarget = nt; p.targetId = nt.id; }
      }
      if (activeTarget) {
        const ap = aimPoint(activeTarget);
        p.lastTx = ap.x; p.lastTy = ap.y;
      } else if (!(p.splash > 0)) {
        p.dead = true;
        continue;
      }
      const tx = p.lastTx == null ? p.x : p.lastTx;
      const ty = p.lastTy == null ? p.y : p.lastTy;
      const dx = tx - p.x, dy = ty - p.y;
      const d = Math.hypot(dx, dy);
      const step = p.speed * dt;
      p.angle = Math.atan2(dy, dx);
      if (d <= step + 2) {
        p.x = tx; p.y = ty;
        impactProjectile(run, p, activeTarget);
        p.dead = true;
      } else {
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
        p.traveled += step;
        if (p.kind === 'melon' || p.kind === 'cabbage') {
          p.arc = Math.sin(clamp(p.traveled / Math.max(1, p.totalDist), 0, 1) * Math.PI);
          p.spin = (p.spin || 0) + dt * 5.5;
        }
      }
    }
    run.projectiles = run.projectiles.filter(function (p) { return !p.dead; });
  }

  /* ------------------------------------------------------------------ */
  /*  Hero                                                               */
  /* ------------------------------------------------------------------ */

  function findHeroTarget(run) {
    const h = run.hero;
    let best = null, bestProg = -1;
    const r2 = D.HERO.range * D.HERO.range;
    // If the hero has successfully intercepted a zombie, shoot that one first.
    let guarded = null, guardedD = 1e9;
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (e.dead) continue;
      const dx = e.x - h.x, dy = e.y - h.y;
      if (dx * dx + dy * dy > r2) continue;
      if (e.blocker === 'hero' && dx * dx + dy * dy < guardedD) {
        guarded = e; guardedD = dx * dx + dy * dy;
      }
      const prog = e.d / D.PATHS[e.route].total;
      if (prog > bestProg) { bestProg = prog; best = e; }
    }
    if (guarded) return guarded;
    return best;
  }

  function updateHero(run, dt) {
    const h = run.hero;
    if (h.attackAnim > 0) h.attackAnim = Math.max(0, h.attackAnim - dt);
    if (h.hitT > 0) h.hitT = Math.max(0, h.hitT - dt);
    if (h.dead) {
      h.respawnT -= dt;
      if (h.respawnT <= 0) {
        h.dead = false;
        h.hp = h.maxHp;
        h.x = D.HERO_START.x; h.y = D.HERO_START.y; h.dir = 1;
        h.respawnT = 0; h.moving = false; h.target = null;
        h.stunT = 0; h.attackCd = 0.25; h.regenWait = 0;
        addEffect(run, 'sparkleRing', h.x, h.y, { r: 56, age: 0, dur: 0.65, layer: 'front', color: 'rgba(221,248,142,.95)', seed: 9 });
        addFloater(run, '阿豆回来了！', h.x, h.y - 84, '#f2ffb6', 15);
        showToast('阿豆重新加入战场！', 'success', 1800);
        AU.play('heroUp');
      }
      return;
    }
    if (h.regenWait > 0) h.regenWait = Math.max(0, h.regenWait - dt);
    if (h.stunT > 0) { h.stunT = Math.max(0, h.stunT - dt); return; }

    if (h.moving && h.target) {
      const dx = h.target.x - h.x, dy = h.target.y - h.y;
      const d = Math.hypot(dx, dy);
      const step = D.HERO.speed * dt;
      if (d <= step + 1) {
        h.x = h.target.x; h.y = h.target.y;
        h.moving = false; h.target = null;
      } else {
        h.x += (dx / d) * step;
        h.y += (dy / d) * step;
        h.dir = dx < 0 ? -1 : 1;
      }
    }
    if (h.regenWait <= 0 && h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + D.HERO.regen * dt);

    if (h.attackCd > 0) h.attackCd = Math.max(0, h.attackCd - dt);
    if (h.attackCd <= 0) {
      const target = findHeroTarget(run);
      if (target) {
        const ap = aimPoint(target);
        const dir = target.x < h.x ? -1 : 1;
        if (!h.moving) h.dir = dir;
        const sx = h.x + (h.moving ? h.dir : dir) * 25;
        const sy = h.y - 53;
        const triple = Math.random() < (D.HERO.tripleChance || 0);
        const shots = triple ? (D.HERO.tripleCount || 3) : 1;
        for (let k = 0; k < shots; k++) {
          run.projectiles.push({
            kind: 'pea', hero: true, x: sx, y: sy,
            targetId: target.id, lastTx: ap.x, lastTy: ap.y,
            damage: D.HERO.damage, splash: 0, burnDps: 0, burnTime: 0,
            slowMul: 1, slowTime: 0, speed: D.HERO.projectileSpeed,
            angle: Math.atan2(ap.y - sy, ap.x - sx), age: 0, delay: k * (D.HERO.tripleDelay || 0.08), r: 4.4,
            level: 1, totalDist: dist(sx, sy, ap.x, ap.y), traveled: 0, arc: 0, spin: 0
          });
        }
        if (triple) addFloater(run, '三连发！', h.x, h.y - 88, '#fff1a6', 14);
        h.attackCd = D.HERO.interval;
        h.attackAnim = 0.24;
        AU.playThrottled('shoot_hero', 85);
      }
    }
  }

  function updateGuards(run, dt) {
    const sq = D.SQUAD;
    for (let i = 0; i < run.towers.length; i++) {
      const tower = run.towers[i];
      const st = getStats(tower);
      const guards = tower.guards || [];
      const slot = D.SLOTS[tower.slot];
      for (let gi = 0; gi < guards.length; gi++) {
        const g = guards[gi];
        const key = guardKey(tower, g);
        if (g.attackT > 0) g.attackT = Math.max(0, g.attackT - dt * 4.5);
        if (g.cd > 0) g.cd -= dt;
        if (g.slamCd > 0) g.slamCd -= dt;
        if (g.hitT > 0) g.hitT = Math.max(0, g.hitT - dt);
        if (g.dead) {
          g.respawnT -= dt;
          if (g.respawnT <= 0) {
            g.dead = false;
            g.maxHp = st.guardMaxHp;
            g.hp = st.guardMaxHp;
            g.x = slot.x; g.y = slot.y + 12;
            g.targetId = null;
            g.cd = 0; g.attackT = 0; g.stunT = 0; g.slamCd = 1.3;
            addEffect(run, 'sparkleRing', g.x, g.y, { r: 32, age: 0, dur: 0.5, layer: 'front', color: 'rgba(219,248,141,.95)', seed: tower.id * 3 + gi });
            addFloater(run, '卫兵归来', g.x, g.y - 42, '#edffc0', 11);
            AU.playThrottled('select', 130);
          }
          continue;
        }
        if (g.maxHp !== st.guardMaxHp) { g.maxHp = st.guardMaxHp; g.hp = Math.min(g.hp, g.maxHp); }
        if (g.stunT > 0) { g.stunT = Math.max(0, g.stunT - dt); continue; }

        let target = null;
        if (g.targetId != null) {
          target = findEnemy(run, g.targetId);
          if (target && (target.dead || target.air || target.blocker !== key)) target = null;
          if (!target) g.targetId = null;
        }
        if (target) {
          const dx = target.x - g.x, dy = target.y - g.y;
          const dd = Math.hypot(dx, dy) || 1;
          g.dir = dx < 0 ? -1 : 1;
          if (dd > sq.engageDistance) {
            const step = Math.min(dd - sq.engageDistance, sq.runSpeed * dt);
            g.x += dx / dd * step; g.y += dy / dd * step;
          } else {
            if (g.cd <= 0) {
              g.cd = st.guardInterval || 1;
              g.attackT = 1;
              damageEnemy(run, target, st.guardDamage, { source: 'guard' });
              // 菜问塔三阶连击：每次普通攻击有概率再追加一次普通攻击。
              if (!target.dead && tower.type === 'bokchoy' && (st.comboChance || 0) > 0 && Math.random() < st.comboChance) {
                damageEnemy(run, target, st.guardDamage, { source: 'guard' });
                addFloater(run, '连击！', target.x, target.y - 54, '#ffe9a6', 12);
              }
            }
            if (st.guardSlam > 0 && g.slamCd <= 0) {
              g.slamCd = st.guardSlamInterval || 3;
              addEffect(run, 'sparkleRing', g.x, g.y, {
                r: 56, age: 0, dur: 0.45, layer: 'front',
                color: 'rgba(242,174,89,.92)', dot: 'rgba(247,207,107,.95)', seed: tower.id * 7 + gi
              });
              run.shake = Math.max(run.shake, 0.16);
              for (let k = 0; k < run.enemies.length; k++) {
                const e = run.enemies[k];
                if (e.dead || e.air) continue;
                if (Math.hypot(e.x - g.x, e.y - g.y) <= 68) damageEnemy(run, e, st.guardSlam, { source: 'guard' });
              }
              AU.playThrottled('slam', 190);
            }
          }
        } else {
          const dx = g.homeX - g.x, dy = g.homeY - g.y;
          const dd = Math.hypot(dx, dy);
          if (dd > 0.6) {
            const step = Math.min(dd, sq.returnSpeed * dt);
            g.x += dx / dd * step; g.y += dy / dd * step;
          } else {
            g.x = g.homeX; g.y = g.homeY;
          }
          if (g.hp < st.guardMaxHp) g.hp = Math.min(st.guardMaxHp, g.hp + sq.regenPerSoldier * dt);
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Enemy update + boss mechanics                                      */
  /* ------------------------------------------------------------------ */

  function updateBossSpecial(run, boss, dt) {
    if (boss.type === 'dancer') {
      updateDancerSpecial(run, boss, dt);
      return;
    }
    boss.shockCd -= dt;
    if (boss.shockCd <= 0) {
      boss.shockCd = 8.6;
      addEffect(run, 'shockwave', boss.x, boss.y - 18, { r: 232, age: 0, dur: 0.78, layer: 'front', seed: boss.id });
      run.shake = Math.max(run.shake, 0.95);
      AU.play('shock');
      let hitSomething = false;
      for (let i = 0; i < run.towers.length; i++) {
        const t = run.towers[i];
        const guards = t.guards || [];
        for (let gi = 0; gi < guards.length; gi++) {
          const g = guards[gi];
          if (!g || g.dead) continue;
          if (Math.hypot(g.x - boss.x, g.y - boss.y) <= 238) {
            g.stunT = Math.max(g.stunT, 1.5);
            g.targetId = null;
            releaseBlocker(run, guardKey(t, g));
            damageGuard(run, t, g, 46, null, false);
            hitSomething = true;
          }
        }
      }
      const h = run.hero;
      if (!h.dead && Math.hypot(h.x - boss.x, h.y - boss.y) <= 238) {
        h.stunT = Math.max(h.stunT, 1.5);
        releaseBlocker(run, 'hero');
        damageHero(run, 55);
        hitSomething = true;
      }
      if (hitSomething) showToast('僵王释放了震荡波！英雄和卫兵被震晕了。', 'warn', 2200);
    }
    const thresholds = [0.75, 0.5, 0.25];
    if (boss.summonStage < 3 && boss.hp <= boss.maxHp * thresholds[boss.summonStage]) {
      boss.summonStage++;
      summonImps(run, boss, 4);
    }
  }

  function summonImps(run, boss, count) {
    const baseD = Math.max(4, boss.d - 38);
    for (let i = 0; i < count; i++) {
      const d = Math.max(2, baseD - i * 28);
      spawnEnemy(run, 'imp', boss.route, d, { silent: true, wave: boss.wave });
    }
    addWaveEnemies(run, boss.wave, count);
    addEffect(run, 'sparkleRing', boss.x, boss.y - 6, { r: 88, age: 0, dur: 0.55, layer: 'front', color: 'rgba(202,130,255,.92)', dot: 'rgba(235,199,255,.95)', seed: boss.id });
    AU.play('summon');
    showToast('僵王召唤了小鬼！', 'warn', 2200);
  }

  function updateDancerSpecial(run, boss, dt) {
    const cfg = D.ENEMIES.dancer;
    if (boss.danceT > 0) {
      boss.danceT = Math.max(0, boss.danceT - dt);
      return;
    }
    // "每走 6 秒"：被拦截、被藤蔓缠住或被眩晕时不计入舞步计时。
    if (boss.rootT > 0 || boss.blocker || boss.stunT > 0) return;
    if (boss.danceCd == null) boss.danceCd = cfg.danceInterval || 8;
    boss.danceCd -= dt;
    if (boss.danceCd <= 0.00001) {
      boss.danceCd = cfg.danceInterval || 8;
      boss.danceT = cfg.dancePause || 1.0;
      summonDancerMinions(run, boss);
    }
  }

  function summonDancerMinions(run, boss) {
    const cfg = D.ENEMIES.dancer;
    const groups = cfg.danceSummons || [];
    const baseD = Math.max(4, boss.d - 30);
    let count = 0;
    const names = [];
    for (let g = 0; g < groups.length; g++) {
      const group = groups[g];
      if (!group || !D.ENEMIES[group.type]) continue;
      names.push(group.count + ' 只' + D.ENEMIES[group.type].name);
      for (let i = 0; i < group.count; i++) {
        spawnEnemy(run, group.type, boss.route, Math.max(2, baseD - count * 22), { silent: true, wave: boss.wave });
        count++;
      }
    }
    addWaveEnemies(run, boss.wave, count);
    addEffect(run, 'sparkleRing', boss.x, boss.y - 8, { r: 96, age: 0, dur: 0.62, layer: 'front', color: 'rgba(234,144,255,.95)', dot: 'rgba(255,224,255,.96)', seed: boss.id });
    addFloater(run, '摇人！', boss.x, boss.y - 146, '#f5cdff', 20);
    AU.play('summon');
    showToast('舞王僵尸停下舞步，召来了' + (names.length ? names.join('、') : '一群僵尸') + '！', 'warn', 2200);
  }

  function updateEnemies(run, dt) {
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (e.dead) continue;
      const cfg = D.ENEMIES[e.type];
      if (e.burnT > 0) {
        const tick = Math.min(dt, e.burnT);
        e.burnT -= dt;
        e.hp -= e.burnDps * tick;
        if (run.particles.length < 250 && Math.random() < dt * 10) {
          addParticle(run, {
            x: e.x + (Math.random() - 0.5) * 24, y: e.y - 20 - Math.random() * 44,
            vx: (Math.random() - 0.5) * 20, vy: -28 - Math.random() * 22,
            gravity: -18, life: 0.35 + Math.random() * 0.22, age: 0,
            size: 2.4 + Math.random() * 2, color: Math.random() > 0.45 ? '#ffb347' : '#ff7a3c', shape: 'dot', drag: 0.02
          });
        }
        if (e.hp <= 0) { e.hp = 0; killEnemy(run, e, { source: 'burn' }); continue; }
      }
      if (e.burnT <= 0) e.burnDps = 0;
      if (e.vineT > 0) {
        const tick = Math.min(dt, e.vineT);
        e.vineT -= dt;
        e.hp -= e.vineDps * tick;
        if (e.hp <= 0) { e.hp = 0; killEnemy(run, e, { source: 'vine' }); continue; }
      }
      if (e.vineT <= 0) e.vineDps = 0;
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) { e.slowT = 0; e.slowMul = 1; } }
      if (e.rootT > 0) { e.rootT -= dt; if (e.rootT <= 0) e.rootT = 0; }
      if (e.stunT > 0) e.stunT = Math.max(0, e.stunT - dt);
      if (e.hitT > 0) e.hitT = Math.max(0, e.hitT - dt);
      if (e.meleeCd > 0) e.meleeCd -= dt;

      if (cfg.boss) {
        updateBossSpecial(run, e, dt);
        if (e.dead) continue;
      }
      if (e.stunT > 0) continue;

      if (e.blocker) {
        const owner = blockerOwner(run, e.blocker);
        if (owner) {
          if (!e.air && cfg.melee && e.meleeCd <= 0) {
            e.meleeCd = cfg.melee.interval;
            if (owner.hero) damageHero(run, e.meleeDmg);
            else damageGuard(run, owner.tower, owner.guard, e.meleeDmg, e, true);
          }
          continue;
        }
        e.blocker = null;
      }
      if (e.dead) continue;
      if (e.rootT > 0) continue;
      if (e.type === 'dancer' && e.danceT > 0) continue;
      const speedMul = e.slowT > 0 ? e.slowMul : 1;
      e.d += cfg.speed * speedMul * dt;
      const total = D.PATHS[e.route].total;
      if (e.d >= total) { leakEnemy(run, e); if (run.phase === 'defeat' || run.phase === 'victory') return; continue; }
      updateEnemyPosition(e);
    }
  }

  function assignBlockers(run) {
    const sq = D.SQUAD;
    // Drop blockers whose owner died / became invalid.
    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (!e.blocker) continue;
      if (e.dead || e.air) { e.blocker = null; continue; }
      const owner = blockerOwner(run, e.blocker);
      if (!owner) { e.blocker = null; continue; }
    }
    // Each soldier either keeps its current target or intercepts the nearest
    // unblocked ground zombie inside its small radius around its formation post.
    for (let i = 0; i < run.towers.length; i++) {
      const t = run.towers[i];
      if (!t.guards) continue;
      for (let gi = 0; gi < t.guards.length; gi++) {
        const g = t.guards[gi];
        if (!g) continue;
        const key = guardKey(t, g);
        if (g.dead || g.stunT > 0) {
          if (g.targetId != null) releaseBlocker(run, key);
          g.targetId = null;
          continue;
        }
        let target = g.targetId != null ? findEnemy(run, g.targetId) : null;
        if (target && (target.dead || target.air || target.blocker !== key)) target = null;
        if (target) { g.targetId = target.id; continue; }
        if (g.targetId != null) { releaseBlocker(run, key); g.targetId = null; }
        // Relocating or respawned soldiers return to their posts before taking a new target.
        if (Math.hypot(g.x - g.homeX, g.y - g.homeY) > sq.interceptRadius + 36) continue;
        let best = null, bestD = sq.interceptRadius + 0.001;
        for (let k = 0; k < run.enemies.length; k++) {
          const e = run.enemies[k];
          if (e.dead || e.air || e.blocker) continue;
          const d = Math.hypot(e.x - g.homeX, e.y - g.homeY);
          if (d < bestD) { bestD = d; best = e; }
        }
        if (best) { best.blocker = key; g.targetId = best.id; }
      }
    }
    const h = run.hero;
    if (h.dead || h.moving || h.stunT > 0) {
      releaseBlocker(run, 'hero');
    } else {
      let cur = 0;
      for (let i = 0; i < run.enemies.length; i++) if (!run.enemies[i].dead && run.enemies[i].blocker === 'hero') cur++;
      const cap = D.HERO.blockLimit || 1;
      if (cur < cap) {
        const cands = [];
        for (let k = 0; k < run.enemies.length; k++) {
          const e = run.enemies[k];
          if (e.dead || e.air || e.blocker) continue;
          const d = Math.hypot(e.x - h.x, e.y - h.y);
          if (d < 45) cands.push({ e: e, d: d });
        }
        cands.sort(function (a, b) { return a.d - b.d; });
        for (let k = 0; k < cands.length && cur < cap; k++) {
          cands[k].e.blocker = 'hero';
          cur++;
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Active skills                                                      */
  /* ------------------------------------------------------------------ */

  function castSkill(run, id, x, y) {
    const def = D.SKILLS[id];
    if (!def) return false;
    if (run.phase === 'victory' || run.phase === 'defeat') return false;
    if (run.skills[id].cd > 0) return false;
    x = clamp(x, 18, W - 18);
    y = clamp(y, 88, H - 84);
    run.skills[id].cd = def.cooldown;
    run.targeting = null;
    run.stats.skillsUsed++;
    if (id === 'vine') {
      addEffect(run, 'vineField', x, y, {
        r: def.radius, age: 0, dur: def.rootTime + 0.55, layer: 'ground',
        seed: run.stats.skillsUsed * 3 + run.kills
      });
      let caught = 0;
      const r2 = def.radius * def.radius;
      for (let i = 0; i < run.enemies.length; i++) {
        const e = run.enemies[i];
        if (e.dead || e.air) continue;
        const dx = e.x - x, dy = e.y - y;
        if (dx * dx + dy * dy <= r2) {
          caught++;
          const root = (D.ENEMIES[e.type] || {}).boss ? def.bossRootTime : def.rootTime;
          e.rootT = Math.max(e.rootT, root);
          e.vineT = Math.max(e.vineT, def.rootTime);
          e.vineDps = Math.max(e.vineDps, def.dps);
        }
      }
      run.shake = Math.max(run.shake, 0.18);
      AU.play('vine');
      addFloater(run, caught > 0 ? '藤蔓缠住了 ' + caught + ' 只僵尸' : '藤蔓扑了个空', x, y - 38, caught > 0 ? '#d2f09b' : '#eadcba', 17);
    } else if (id === 'cherry') {
      addEffect(run, 'cherryMark', x, y, {
        r: def.radius, age: 0, dur: def.fuse, fuse: def.fuse, layer: 'front',
        damage: def.damage, bossMul: def.bossMul, seed: run.stats.skillsUsed + run.kills
      });
      AU.play('cherryCast');
    }
    advanceTutorial('skill');
    syncHud(true);
    return true;
  }

  function detonateCherry(run, e) {
    const R = e.r || 150;
    for (let i = 0; i < run.enemies.length; i++) {
      const en = run.enemies[i];
      if (en.dead) continue;
      if (Math.hypot(en.x - e.x, en.y - e.y) <= R + 12) {
        const raw = (e.damage || 200) * ((D.ENEMIES[en.type] || {}).boss ? (e.bossMul || 1) : 1);
        damageEnemy(run, en, raw, { source: 'cherry' });
      }
    }
    addEffect(run, 'explosion', e.x, e.y, { r: R, age: 0, dur: 0.82, layer: 'front', seed: e.seed || 1 });
    run.shake = Math.max(run.shake, 1.05);
    AU.play('explosion');
    spawnBurst(run, e.x, e.y - 18, ['#ffe18a', '#ff9c4b', '#e6513d'], 24, { speed: 175, gravity: 70, size: 5.5, life: 0.65, jitter: 60, drag: 0.035 });
    spawnBurst(run, e.x, e.y - 30, ['#4a3e35', '#6c5a4c', '#332d28'], 10, { speed: 75, gravity: -24, size: 11, life: 0.75, jitter: 100, drag: 0.045 });
    addFloater(run, '樱桃轰炸！', e.x, e.y - 160, '#ffd889', 24);
  }

  /* ------------------------------------------------------------------ */
  /*  Effects update + wave flow                                         */
  /* ------------------------------------------------------------------ */

  function updateVisuals(run, dt) {
    const arr = run.effects;
    for (let i = 0; i < arr.length; i++) {
      const e = arr[i];
      e.age += dt;
      if (e.type === 'cherryMark' && e.age >= e.dur && !e.detonated) {
        e.detonated = true;
        detonateCherry(run, e);
        e.dead = true;
        continue;
      }
      if (e.age >= e.dur) e.dead = true;
    }
    run.effects = arr.filter(function (e) { return !e.dead; });

    const ps = run.particles;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.age += dt;
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.drag) {
        const dr = Math.pow(1 - p.drag, dt * 60);
        p.vx *= dr; p.vy *= dr;
      }
      if (p.rotSpeed) p.rot = (p.rot || 0) + p.rotSpeed * dt;
      if (p.age >= p.life) p.dead = true;
    }
    run.particles = ps.filter(function (p) { return !p.dead; });

    for (let i = 0; i < run.floaters.length; i++) {
      const f = run.floaters[i];
      f.age += dt;
      f.y -= (f.rise || 25) * dt;
    }
    run.floaters = run.floaters.filter(function (f) { return f.age < f.dur; });
  }

  function launchWave(run, idx) {
    const wave = D.WAVES[idx];
    if (!wave) return null;
    const spawns = D.buildWaveSpawns(idx);
    run.waveStates = (run.waveStates || []).filter(function (ws) { return ws.index !== idx; });
    const ws = { index: idx, total: spawns.length, resolved: 0, cleared: false, spawned: false };
    run.waveStates.push(ws);
    run.waveIndex = idx;
    run.phase = 'wave';
    run.waveTime = 0;
    run.waveSpawns = spawns;
    run.waveSpawnIdx = 0;
    run.waveTotal = spawns.length;
    run.waveResolved = 0;
    run.bossId = null;
    run.targeting = null;
    run.rallying = null;
    closePopover();
    advanceTutorial('wave');
    showWaveBanner(idx + 1, wave.name, idx === WAVE_TOTAL - 1);
    AU.play('waveHorn');
    return ws;
  }

  function startWave(manual) {
    const run = State.run;
    if (!run || run.phase !== 'prep' || run.waveIndex >= WAVE_TOTAL) return false;
    launchWave(run, run.waveIndex);
    syncHud(true);
    saveRun();
    return true;
  }

  function tryEarlyCallNextWave() {
    const run = State.run;
    if (!run || run.phase !== 'wave') return false;
    if (run.waveIndex >= WAVE_TOTAL - 1) {
      showToast(isWaveSpawnDone(run) ? '最后一波的僵尸已经全部出场；击退它们就能守住' + (D.MAP_META.homeWord || '古树') + '。' : '最后一波还没全部出场，先顶住眼前的进攻。', 'info', 1900);
      AU.play('error');
      return false;
    }
    const info = getEarlyCallInfo(run);
    if (!info) {
      const left = Math.max(0, run.waveSpawns.length - run.waveSpawnIdx);
      showToast('还有 ' + left + ' 只僵尸没有出场；全部出场后才能提前叫下一波。', 'info', 1900);
      AU.play('error');
      return false;
    }
    const next = info.nextIndex;
    const bonus = info.bonus;
    launchWave(run, next);
    if (bonus > 0) {
      addGold(run, bonus, {
        earned: true, floater: false, x: W / 2, y: 152,
        coinParticles: true, coinSound: true, particleCount: 4, throttle: 60
      });
      addFloater(run, '提前叫波 +' + bonus + ' 金币', W / 2, 132, '#ffe3a1', 17);
    }
    showToast('提前叫波 · 第 ' + (next + 1) + ' 波「' + D.WAVES[next].name + '」' +
      (bonus > 0 ? ' · 奖励 +' + bonus + ' 金币' : ' · 提前奖励已结束'), bonus > 0 ? 'success' : 'info', 2400);
    syncHud(true);
    saveRun();
    return true;
  }

  function autoStartNextWave(run) {
    if (!run) return false;
    const next = run.waveIndex + 1;
    if (next >= WAVE_TOTAL) return false;
    launchWave(run, next);
    showToast('提前奖励已结束 · 第 ' + (next + 1) + ' 波「' + D.WAVES[next].name + '」自动压上！', 'warn', 2400);
    syncHud(true);
    saveRun();
    return true;
  }

  function recoverAfterWaves(run) {
    for (let i = 0; i < run.towers.length; i++) {
      run.towers[i].aimDir = 1;
      const tower = run.towers[i];
      const st = getStats(tower);
      const guards = tower.guards || [];
      for (let gi = 0; gi < guards.length; gi++) {
        const g = guards[gi];
        releaseBlocker(run, guardKey(tower, g));
        g.dead = false; g.maxHp = st.guardMaxHp; g.hp = st.guardMaxHp;
        g.x = g.homeX; g.y = g.homeY; g.targetId = null;
        g.respawnT = 0; g.stunT = 0; g.cd = 0; g.attackT = 0; g.slamCd = 1.2;
      }
    }
    const h = run.hero;
    h.stunT = 0;
    if (h.dead) h.respawnT = Math.min(h.respawnT || 2.5, 2.5);
    else h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.15);
  }

  function checkWaveClears(run) {
    if (run.phase !== 'wave') return false;
    let any = false;
    const states = (run.waveStates || []).slice();
    for (let i = 0; i < states.length; i++) {
      const ws = states[i];
      if (ws.cleared || !ws.spawned || ws.resolved < ws.total) continue;
      ws.cleared = true;
      any = true;
      const wave = D.WAVES[ws.index];
      if (!wave) continue;
      addGold(run, wave.bonus, { earned: true, floater: false, coinParticles: false, coinSound: false });
      showToast('第 ' + (ws.index + 1) + ' 波已清空 · 清波奖励 +' + wave.bonus + ' 金币', 'success', 2200);
      const homes = D.HOMES || [D.CORE];
      for (let hi = 0; hi < homes.length; hi++) {
        addEffect(run, 'sparkleRing', homes[hi].x + 12, homes[hi].y - 30, {
          r: 86, age: 0, dur: 0.7, layer: 'front',
          color: 'rgba(255,225,133,.86)', dot: 'rgba(255,236,153,.92)', seed: ws.index + hi
        });
      }
      run.shake = Math.max(run.shake, 0.14);
    }
    if (!any) return false;
    if (activeWaveStates(run).length > 0) {
      syncHud(true);
      saveRun();
      return false;
    }
    if (run.waveIndex >= WAVE_TOTAL - 1) { endRun(run, true); return true; }
    // There is no separate preparation phase after wave 1. The cleared board
    // stays in the current wave's bonus window; the next wave auto-starts when
    // that window ends (or the player calls it early for the remaining reward).
    run.targeting = null;
    run.rallying = null;
    recoverAfterWaves(run);
    syncHud(true);
    saveRun();
    return false;
  }

  function updateGame(run, dt) {
    if (!run) return;
    if (run.phase === 'victory' || run.phase === 'defeat') return;
    run.elapsed += dt;
    if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 2.7);
    if (run.damageFlash > 0) run.damageFlash = Math.max(0, run.damageFlash - dt * 2.3);
    for (let i = 0; i < D.SKILL_ORDER.length; i++) {
      const id = D.SKILL_ORDER[i];
      if (run.skills[id].cd > 0) run.skills[id].cd = Math.max(0, run.skills[id].cd - dt);
    }
    if (run.phase === 'prep') {
      run.prepTimer -= dt;
      if (run.prepTimer <= 0) {
        run.prepTimer = 0;
        startWave(false);
      }
    }
    if (run.phase === 'wave') {
      run.waveTime += dt;
      while (run.waveSpawnIdx < run.waveSpawns.length && run.waveTime >= run.waveSpawns[run.waveSpawnIdx].t) {
        const sp = run.waveSpawns[run.waveSpawnIdx++];
        spawnEnemy(run, sp.type, sp.route, 0, { wave: run.waveIndex });
      }
      const liveState = findWaveState(run, run.waveIndex);
      if (liveState && run.waveSpawnIdx >= run.waveSpawns.length) liveState.spawned = true;
    }
    assignBlockers(run);
    updateEnemies(run, dt);
    if (run.phase === 'defeat' || run.phase === 'victory') return;
    updateTowers(run, dt);
    updateHero(run, dt);
    updateGuards(run, dt);
    updateProjectiles(run, dt);
    run.enemies = run.enemies.filter(function (e) { return !e.dead; });
    updateVisuals(run, dt);
    if (run.lives <= 0) { endRun(run, false); return; }
    if (run.phase === 'wave') {
      checkWaveClears(run);
      if (run.phase === 'wave' && shouldAutoNextWave(run)) autoStartNextWave(run);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  DOM references                                                     */
  /* ------------------------------------------------------------------ */

  function initDom() {
    const map = {
      stage: 'stage',
      menuLayer: 'menu-layer',
      menuRecord: 'menu-record',
      difficultyGroup: 'difficulty-group',
      difficultyDesc: 'difficulty-desc',
      btnStart: 'btn-start',
      btnContinue: 'btn-continue',
      continueSub: 'continue-sub',
      btnHelp: 'btn-help',
      btnMenuSound: 'btn-menu-sound',
      hudLayer: 'hud-layer',
      livesPlate: 'lives-plate',
      goldPlate: 'gold-plate',
      hudLives: 'hud-lives',
      hudGold: 'hud-gold',
      hudWave: 'hud-wave',
      hudWaveName: 'hud-wave-name',
      hudWaveFill: 'hud-wave-fill',
      hudWaveSub: 'hud-wave-sub',
      btnSpeed: 'btn-speed',
      speedLabel: 'speed-label',
      btnSound: 'btn-sound',
      btnPause: 'btn-pause',
      btnMenu: 'btn-menu',
      bossBar: 'boss-bar',
      bossName: 'boss-name',
      bossHpText: 'boss-hp-text',
      bossFill: 'boss-fill',
      toasts: 'toasts',
      coach: 'coach',
      coachText: 'coach-text',
      coachClose: 'coach-close',
      waveBanner: 'wave-banner',
      hoverTip: 'hover-tip',
      popover: 'popover',
      heroPlate: 'hero-plate',
      heroPortrait: 'hero-portrait',
      heroHpFill: 'hero-hp-fill',
      heroStatus: 'hero-status',
      btnVine: 'btn-vine',
      btnCherry: 'btn-cherry',
      vineCdText: 'vine-cd-text',
      cherryCdText: 'cherry-cd-text',
      btnWave: 'btn-wave',
      waveBtnKicker: 'wave-btn-kicker',
      waveBtnMain: 'wave-btn-main',
      waveBtnSub: 'wave-btn-sub',
      modalLayer: 'modal-layer',
      modalBackdrop: 'modal-backdrop',
      modalCard: 'modal-card',
      btnLevels: 'btn-levels',
      startMain: 'start-main',
      menuPillWaves: 'menu-pill-waves'
    };
    Object.keys(map).forEach(function (k) { UI[k] = $(map[k]); });
    State.ctx = UI.stage.getContext('2d');
  }

  function paintIconCanvases(root) {
    const nodes = (root || document).querySelectorAll('canvas[data-icon]');
    for (let i = 0; i < nodes.length; i++) {
      const canvas = nodes[i];
      const spec = canvas.getAttribute('data-icon');
      const size = parseInt(canvas.getAttribute('data-size') || '64', 10) || 64;
      if (spec === 'hero') A.paintHeroPortrait(canvas, size);
      else if (spec.indexOf('ability:') === 0) A.paintAbilityIcon(canvas, spec.slice(8), size);
      else if (spec.indexOf('tower:') === 0) {
        const p = spec.split(':');
        const branch = (p[2] === 'base' || p[2] === 'null' || !p[2]) ? null : p[2];
        A.paintTowerIcon(canvas, p[1], branch, parseInt(p[3], 10) || 1, size);
      } else if (spec.indexOf('enemy:') === 0) {
        A.paintEnemyIcon(canvas, spec.slice(6), size);
      }
      canvas.dataset.painted = '1';
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Toasts, banners, tutorial coach                                    */
  /* ------------------------------------------------------------------ */

  function showToast(text, type, duration) {
    if (!UI.toasts) return;
    const node = document.createElement('div');
    node.className = 'toast' + (type ? ' is-' + type : '');
    const span = document.createElement('span');
    span.textContent = text;
    node.appendChild(span);
    UI.toasts.appendChild(node);
    while (UI.toasts.children.length > 3) UI.toasts.removeChild(UI.toasts.firstElementChild);
    const ms = duration || 2400;
    setTimeout(function () {
      node.classList.add('is-out');
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 260);
    }, ms);
  }

  function showWaveBanner(num, name, isBoss, sub) {
    if (!UI.waveBanner) return;
    const meta = D.MAP_META;
    UI.waveBanner.innerHTML =
      '<div class="banner-kicker">' + (isBoss ? 'FINAL WAVE' : 'WAVE ' + pad2(num)) + '</div>' +
      '<div class="banner-title">' + name + '</div>' +
      '<div class="banner-sub">' + (sub || (isBoss ? '击倒' + meta.bossName + '，守住' + (meta.homeWord || '古树') : '守住这一波，别让它们碰到' + (meta.homeWord || '古树'))) + '</div>';
    UI.waveBanner.classList.remove('is-show', 'is-boss');
    void UI.waveBanner.offsetWidth;
    UI.waveBanner.classList.add('is-show');
    if (isBoss) UI.waveBanner.classList.add('is-boss');
  }

  function coachTextFor(step) {
    if (step === 1) return '点击路边发光的小塔基，把一株植物种上塔顶（按 1–4 可快速选择）。';
    if (step === 2) return '再点击这座植物塔，选择一条进化路线；两条路线各有两次升级。';
    if (step === 3) return '点击空地移动豌豆游侠 · 阿豆；按 Q / E 后再点地面，释放藤蔓缠绕或樱桃轰炸。';
    return '';
  }

  function updateCoach() {
    if (!UI.coach) return;
    const run = State.run;
    if (!run || !run.tutorialStep) { UI.coach.classList.add('hidden'); return; }
    UI.coachText.textContent = coachTextFor(run.tutorialStep);
    UI.coach.classList.remove('hidden');
    setTimeout(function () { positionPopover(); }, 0);
  }

  function advanceTutorial(action) {
    const run = State.run;
    if (!run) return;
    const step = run.tutorialStep || 0;
    if (!step) return;
    let next = step;
    if (action === 'build') next = step === 1 ? 2 : step;
    else if (action === 'upgrade') next = step === 1 ? 2 : (step === 2 ? 3 : step);
    else if (action === 'wave') next = Math.max(step, 3);
    else if (action === 'move' || action === 'skill') next = step === 3 ? 0 : step;
    if (next !== step) {
      run.tutorialStep = next;
      if (next === 0) { State.settings.tutorialSeen = true; saveSettings(); }
      updateCoach();
      saveRun();
    }
  }

  function dismissCoach() {
    if (State.run) State.run.tutorialStep = 0;
    State.settings.tutorialSeen = true;
    saveSettings();
    updateCoach();
    saveRun();
  }

  /* ------------------------------------------------------------------ */
  /*  Modals                                                             */
  /* ------------------------------------------------------------------ */

  function openModal(html, opts) {
    const o = opts || {};
    State.modal = {
      kind: o.kind || 'generic',
      dismissible: o.dismissible !== false,
      closable: o.closable !== false,
      actions: o.actions || {},
      className: o.className || ''
    };
    UI.modalCard.className = 'modal-card' + (o.className ? ' ' + o.className : '');
    UI.modalCard.innerHTML = (o.closable !== false
      ? '<button type="button" class="modal-close" data-modal-close aria-label="关闭">×</button>' : '') + html;
    UI.modalLayer.classList.remove('hidden');
    UI.modalLayer.setAttribute('aria-hidden', 'false');
    paintIconCanvases(UI.modalCard);
    setTimeout(function () {
      if (!State.modal) return;
      const target = UI.modalCard.querySelector('[data-autofocus]') || UI.modalCard.querySelector('.modal-btn-primary') || UI.modalCard.querySelector('.modal-btn');
      if (target) { try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); } }
    }, 24);
  }

  function closeModal() {
    if (!State.modal) return;
    State.modal = null;
    UI.modalLayer.classList.add('hidden');
    UI.modalLayer.setAttribute('aria-hidden', 'true');
    UI.modalCard.innerHTML = '';
    if (State.mode === 'game' && State.run) {
      syncHud(true);
      updateCoach();
    }
  }

  function openConfirmModal(opts) {
    const o = opts || {};
    const actions = {};
    const btns = (o.actions || []).map(function (a, i) {
      actions['a' + i] = function () { if (a.onClick) a.onClick(); };
      return '<button type="button" class="modal-btn ' + (a.cls || '') + (a.autofocus ? ' modal-btn-primary' : '') + '" data-action="a' + i + '"' + (a.autofocus ? ' data-autofocus' : '') + '>' + a.label + '</button>';
    }).join('');
    const body = '<div class="modal-kicker">' + (o.kicker || 'CONFIRM') + '</div>' +
      '<h2 class="modal-title">' + (o.title || '确定吗？') + '</h2>' +
      '<div class="modal-body"><p style="margin:0;line-height:1.65;">' + (o.text || '') + '</p></div>' +
      '<div class="modal-actions">' + btns + '</div>';
    openModal(body, {
      kind: 'confirm', className: 'modal-narrow confirm-card',
      dismissible: true, closable: true, actions: actions
    });
  }

  function helpHTML() {
    const plantNotes = {
      pea: '便宜稳定的远程主力；连射路线爆发高，烈焰路线附带灼烧与溅射。',
      snow: '减速控场；寒冰菇路线周期新星，冰瓜路线远程范围减速。',
      sun: '定期产出金币；黄金路线滚经济，灼日路线兼顾输出与灼烧。',
      nut: '派出三名橡果士兵主动拦截地面僵尸。点击坚果塔的「设置集结点」，可在射程内的道路上自由移动整支小队。',
      bokchoy: '金穗农庄独占的场景塔：三名菜问士兵主动拦路，可升级两次；三阶每次普攻有 40% 概率追加一记连击。',
      cabbage: '金穗农庄独占的远程场景塔，每 2 秒抛射一次：卷心菜会溅射整片尸群；三阶有 20% 概率扔出巨型卷心菜，造成 100 伤害并范围眩晕 0.5 秒。'
    };
    const plantCards = D.TOWER_ORDER.concat(['bokchoy', 'cabbage']).map(function (type) {
      const def = D.TOWERS[type];
      return '<div class="help-plant"><canvas data-icon="tower:' + type + ':base:1" data-size="46" width="46" height="46"></canvas>' +
        '<div><b>' + def.name + ' · ' + def.role + '</b><small>' + plantNotes[type] + '</small></div></div>';
    }).join('');
    const enemyPills = Object.keys(D.ENEMIES).map(function (key) {
      const e = D.ENEMIES[key];
      return '<span title="' + e.desc + '">' + e.name + '</span>';
    }).join('');
    return '<div class="modal-kicker">FIELD GUIDE</div>' +
      '<h2 class="modal-title">守卫者手册</h2>' +
      '<div class="modal-body">' +
      '<p class="help-intro">僵王与舞王带着腐化军团，沿着晨露小径的四条古道和金穗农庄的田垄逼近。你是绿荫王国最后的守卫者：把植物种上高塔，用阿豆游走补位，守住生命古树与两座农舍。</p>' +
      '<div class="help-section-title">60 秒上手</div>' +
      '<div class="help-steps">' +
      '<div class="help-step"><span class="help-num">1</span><div><b>在高塔上种下植物。</b> 点击路边发光的塔位，选一株植物站上塔顶；金币不够时先种向日葵。</div></div>' +
      '<div class="help-step"><span class="help-num">2</span><div><b>选择进化路线。</b> 点击已种下的植物，看图标、名字和价格选择分支；详细数值在游戏外的植物图鉴里。</div></div>' +
      '<div class="help-step"><span class="help-num">3</span><div><b>移动阿豆，释放技能。</b> 点击空地移动；按 Q 或 E 后点击地图释放藤蔓缠绕或樱桃轰炸。</div></div>' +
      '<div class="help-step"><span class="help-num">4</span><div><b>守住终点。</b> 晨露小径 10 波迎战僵王机甲；金穗农庄 12 波迎战舞王僵尸。每漏过一只僵尸都会扣除生命，归零即失败。</div></div>' +
      '</div>' +
      '<div class="help-section-title">植物与场景塔伙伴</div>' +
      '<div class="help-grid">' + plantCards + '</div>' +
      '<div class="help-section-title">阿豆与两个主动技能</div>' +
      '<div class="help-keys">' +
      '<div class="help-key-row"><span class="key-cap">阿豆</span><span>豌豆游侠，生命 150。自动向范围内的僵尸吐豌豆，每次攻击有 25% 概率连续射出 3 颗豌豆；靠近时自动拦截一只并优先攻击它。倒下 12 秒后在起点重生。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">Q</span><span>藤蔓缠绕：定身并持续伤害区域内地面僵尸 2.2 秒（对气球无效），冷却 18 秒。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">E</span><span>樱桃轰炸：延迟 0.5 秒后大范围爆炸，对僵王有额外伤害，冷却 36 秒。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">兵营</span><span>点击坚果塔或菜问塔 →「设置集结点」→ 点击射程内的道路。三名士兵会跑向新岗位，每人主动拦截附近一只僵尸。坚果与菜问士兵倒下后统一 8 秒复活。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">叫波</span><span>只有第一波之前有 15 秒准备。之后每波僵尸全部出场时，右下角按钮会亮起「提前叫波」：不必清完就能叫下一波，未消灭的僵尸和下一波叠加。最后一只出场后 15 秒内，每提前 1 秒 +2 金币（立即叫波最多 +30）；奖励窗倒计时结束还没叫波，下一波会自动开始，不给奖励。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">空</span><span>点击空白地面：移动阿豆，同时关闭植物面板；右键：取消技能瞄准、集结点选择或关闭面板。</span></div>' +
      '</div>' +
      '<div class="help-section-title">僵潮档案</div>' +
      '<div class="help-enemy-list">' + enemyPills + '</div>' +
      '<div class="help-keys" style="margin-top:7px;">' +
      '<div class="help-key-row"><span class="key-cap">气球</span><span>打到一半生命后气球会破裂并落地，之后可被卫兵、阿豆或藤蔓拦截。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">僵王</span><span>会召唤小鬼，并周期性释放震荡波震晕附近的阿豆与卫兵。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">史莱姆</span><span>200 生命；倒下后分裂成两只小史莱姆。小史莱姆生命 100、攻击翻倍、速度 80，漏过扣 1 生命、击杀给 8 金币；死亡时自爆，对 52 px 内的守卫与阿豆造成 20 点真实伤害。</span></div>' +
      '<div class="help-key-row"><span class="key-cap">舞王</span><span>金穗农庄最终首领，6000 生命、6 护甲。每走 6 秒会停下 1 秒，固定召唤 3 只橄榄球僵尸和 3 只史莱姆僵尸。</span></div>' +
      '</div>' +
      '<div class="help-section-title">操作</div>' +
      '<div class="help-keys">' +
      '<div class="help-key-row"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd><span>在选择塔位时快速选择对应植物</span></div>' +
      '<div class="help-key-row"><kbd>Q</kbd><kbd>E</kbd><span>选择藤蔓缠绕 / 樱桃轰炸</span></div>' +
      '<div class="help-key-row"><kbd>Space</kbd><span>准备阶段开下一波；波次中全部出场后，按同样键提前叫下一波</span></div>' +
      '<div class="help-key-row"><kbd>F</kbd><span>切换 1× / 2× 游戏速度</span></div>' +
      '<div class="help-key-row"><kbd>P</kbd><kbd>Esc</kbd><span>暂停；Esc 也会先取消瞄准或关闭植物面板</span></div>' +
      '<div class="help-key-row"><kbd>M</kbd><span>开关音效与音乐</span></div>' +
      '</div>' +
      '<div class="help-note">小提示：金穗农庄只有 12 个可建塔位，开局就自带菜问塔与卷心菜投手塔，两座场景塔可各升级两次。卷心菜投手塔的溅射和眩晕专克史莱姆尸潮；舞王停下跳舞时正是集火时机。完整数值与全部分支说明见主菜单的 <a href="图鉴.html" target="_blank" rel="noopener">植物图鉴</a>。</div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="modal-btn modal-btn-primary" data-action="close" data-autofocus>知道了，去守卫</button></div>';
  }

  function openHelpModal() {
    openModal(helpHTML(), {
      kind: 'help', className: 'modal-wide', dismissible: true, closable: true,
      actions: { close: closeModal }
    });
  }

  function levelCard(levelId) {
    return D.LEVEL_CARDS.find(function (c) { return c.id === levelId; }) || D.LEVEL_CARDS[0];
  }

  function openLevelSelectModal() {
    const current = State.difficulty ? D.DIFFICULTIES[State.difficulty] : D.DIFFICULTIES.normal;
    const cards = D.LEVEL_CARDS.map(function (c) {
      const active = c.id === State.level;
      const thumb = c.id === 'farm' ? 'screenshots/final/13-farm-gameplay.png' : 'screenshots/final/02-gameplay.png';
      const meta = c.totalWaves + ' 波 · ' + c.buildable + ' 塔位' + (c.scene ? ' · ' + c.scene + ' 座场景塔' : '') + ' · ' + (c.id === 'farm' ? '舞王僵尸' : '僵王机甲');
      return '<button type="button" class="level-card' + (active ? ' is-current' : '') + (c.id === 'farm' ? ' level-card-farm' : '') + '" data-level="' + c.id + '">' +
        '<span class="level-card-thumb" style="background-image:url(\'' + thumb + '\')">' +
          '<span class="level-card-chapter">' + c.chapter + '</span>' +
          (c.id === 'farm' ? '<span class="level-card-new">新关卡</span>' : '') +
        '</span>' +
        '<span class="level-card-copy">' +
          '<span class="level-card-top"><strong>' + c.name + '</strong><em>' + c.tag + '</em></span>' +
          '<span class="level-card-sub">' + c.subtitle + '</span>' +
          '<span class="level-card-meta">' + meta + '</span>' +
          '<span class="level-card-go">' + (active ? '当前关卡 · 点击进入' : '进入此关 ›') + '</span>' +
        '</span></button>';
    }).join('');
    openModal(
      '<div class="modal-kicker">SELECT STAGE</div>' +
      '<h2 class="modal-title">选择关卡</h2>' +
      '<p class="level-modal-lead">当前难度：<b>' + current.label + '</b>。点击关卡卡片会直接开始新的一局；若已有未完成进度，会先请你确认。</p>' +
      '<div class="level-select-grid">' + cards + '</div>',
      { kind: 'levels', className: 'modal-wide level-modal', dismissible: true, closable: true }
    );
  }

  function startLevel(levelId) {
    const lid = D.LEVEL_ORDER.indexOf(levelId) >= 0 ? levelId : State.level;
    if (validPendingSave(State.pendingSave)) {
      const snap = State.pendingSave.snapshot;
      const pendingCard = levelCard(snap.levelId || 'forest');
      const targetCard = levelCard(lid);
      const diff = D.DIFFICULTIES[snap.difficulty];
      openConfirmModal({
        kicker: '开始新局', title: '要开始新的一局吗？',
        text: '你有一局尚未完成的守卫（' + pendingCard.chapter + ' ' + pendingCard.name + ' · ' + diff.label + ' · 第 ' +
          Math.min((snap.waveIndex || 0) + 1, pendingCard.totalWaves) + ' 波）。开始「' + targetCard.name +
          '」会覆盖那一次的进度。',
        actions: [
          { label: '继续上次', cls: 'modal-btn-primary', autofocus: true, onClick: function () { closeModal(); continueRun(); } },
          { label: '开始新局', cls: 'modal-btn-danger', onClick: function () { closeModal(); beginNewRun(State.difficulty, lid); } },
          { label: '取消', onClick: closeModal }
        ]
      });
    } else {
      beginNewRun(State.difficulty, lid);
    }
  }

  function openPauseModal() {
    const run = State.run;
    if (!run || State.modal || run.phase === 'victory' || run.phase === 'defeat') return;
    run.targeting = null;
    run.rallying = null;
    closePopover();
    saveRun();
    syncHud(true);
    const body = '<div class="modal-kicker">PAUSED</div>' +
      '<h2 class="modal-title">稍作休整</h2>' +
      '<div class="modal-body">' +
      '<p style="margin:0 0 4px;">' + (D.MAP_META.homeWord || '古树') + '会等你回来。当前进度已经自动保存。</p>' +
      '<div class="pause-stats">' +
      '<div><small>当前波次</small><strong>第 ' + Math.min(run.waveIndex + 1, WAVE_TOTAL) + ' / ' + WAVE_TOTAL + ' 波</strong></div>' +
      '<div><small>生命 / 金币</small><strong>' + run.lives + ' / ' + run.gold + '</strong></div>' +
      '<div><small>已用时间</small><strong>' + fmtTime(run.elapsed) + '</strong></div>' +
      '</div></div>' +
      '<div class="modal-actions">' +
      '<button type="button" class="modal-btn modal-btn-primary" data-action="resume" data-autofocus>继续守卫</button>' +
      '<button type="button" class="modal-btn modal-btn-dark" data-action="restart">重新开始</button>' +
      '<button type="button" class="modal-btn modal-btn-dark" data-action="camp">返回营地</button>' +
      '</div>';
    openModal(body, {
      kind: 'pause', className: 'pause-card', dismissible: true, closable: true,
      actions: {
        resume: closeModal,
        restart: function () {
          const d = run.difficulty;
          openConfirmModal({
            kicker: '重新开始', title: '重新开始这一局？',
            text: '当前进度会被新的一局覆盖。' + String(D.MAP_META.bossName || '首领') + '可不会手下留情。',
            actions: [
              { label: '再想想', onClick: closeModal },
              { label: '重新开始', cls: 'modal-btn-danger', onClick: function () { closeModal(); beginNewRun(d); } }
            ]
          });
        },
        camp: function () { closeModal(); returnToCamp(); }
      }
    });
  }

  function openCampConfirm() {
    const run = State.run;
    if (!run || State.modal || run.phase === 'victory' || run.phase === 'defeat') return;
    run.targeting = null;
    run.rallying = null;
    closePopover();
    saveRun();
    openConfirmModal({
      kicker: '返回营地', title: '要回营地吗？',
      text: '当前进度会保留，你可以从主菜单的「继续上次征程」回来。',
      actions: [
        { label: '继续守卫', onClick: closeModal },
        { label: '回营地', cls: 'modal-btn-primary', autofocus: true, onClick: function () { closeModal(); returnToCamp(); } }
      ]
    });
  }

  function endRun(run, victory) {
    if (!run || run.phase === 'victory' || run.phase === 'defeat') return;
    run.phase = victory ? 'victory' : 'defeat';
    const diff = D.DIFFICULTIES[run.difficulty];
    const waveReached = victory ? WAVE_TOTAL : clamp(run.waveIndex + 1, 1, WAVE_TOTAL);
    let stars = 0;
    if (victory) {
      const frac = run.lives / Math.max(1, diff.lives);
      stars = frac >= 0.75 ? 3 : (frac >= 0.4 ? 2 : 1);
    }
    run.result = {
      victory: !!victory, stars: stars, waveReached: waveReached,
      lives: run.lives, maxLives: diff.lives, kills: run.kills,
      elapsed: run.elapsed, goldEarned: run.goldEarned, difficulty: run.difficulty
    };
    const rkey = recordKey(run.difficulty, run.levelId);
    const rec = State.records[rkey] || defaultRecord();
    State.records[rkey] = rec;
    rec.bestWave = Math.max(rec.bestWave || 0, waveReached);
    if (victory) {
      rec.wins = (rec.wins || 0) + 1;
      rec.bestStars = Math.max(rec.bestStars || 0, stars);
      rec.bestLives = Math.max(rec.bestLives || 0, run.lives);
      rec.bestTime = (!rec.bestTime || run.elapsed < rec.bestTime) ? run.elapsed : rec.bestTime;
    }
    saveRecords();
    clearPendingSave();
    run.targeting = null;
    run.rallying = null;
    run.preview = null;
    closePopover();
    run.resultShown = false;
    AU.play(victory ? 'victory' : 'defeat');
    syncHud(true);
    const targetRun = run;
    setTimeout(function () {
      if (State.run === targetRun && !targetRun.resultShown && (targetRun.phase === 'victory' || targetRun.phase === 'defeat')) {
        targetRun.resultShown = true;
        showResultModal(targetRun);
      }
    }, 640);
  }

  function showResultModal(run) {
    const res = run.result;
    if (!res) return;
    const win = res.victory;
    const stars = [0, 1, 2].map(function (i) {
      return '<span class="result-star' + (i < res.stars ? ' is-on' : '') + '">★</span>';
    }).join('');
    let sub, tip;
    if (win) {
      sub = run.levelId === 'farm'
        ? '舞王的音乐停了，风车重新转动。阿豆和植物伙伴们把金穗农庄守住了。'
        : '僵潮退去，生命古树重新亮起了温暖的光。阿豆和植物伙伴们把春天守住了。';
      tip = run.levelId === 'farm'
        ? '通关小贴士：卷心菜投手塔的溅射与眩晕最适合对付成群的史莱姆；试着调整场景塔升级顺序，再挑战更高难度。'
        : '通关小贴士：试试更高难度，或者换一条植物进化路线再来一局——同样的十波僵潮，会有完全不同的解法。';
    } else {
      sub = run.levelId === 'farm'
        ? '风车暂时停转了，但田里的新苗还在。整理一下防线，这一局的经验会留到下一局。'
        : '生命古树暂时黯淡了，但种子还在。整理一下防线，这一局的经验会留到下一局。';
      if (res.waveReached <= 4) tip = '小提示：先在后排多种向日葵积累金币，再在关键路口放上寒冰射手和坚果卫兵。早点使用藤蔓缠绕，别让快僵尸漏过去。';
      else if (res.waveReached <= 8) tip = '小提示：升级不必平均——把金币集中到两三条核心路线的终极形态上，通常比到处种一级植物更有效。';
      else tip = '小提示：僵王释放震荡波前让阿豆离它远一点；用藤蔓拖住漏网的小鬼，樱桃留给扎堆的僵尸或首领。';
    }
    const html = '<div class="modal-kicker">' + (win ? 'VICTORY · ' : 'DEFEAT · ') + D.DIFFICULTIES[run.difficulty].resultLabel + '</div>' +
      '<h2 class="modal-title">' + (win ? '绿荫长存！' : '防线失守…') + '</h2>' +
      '<div class="result-stars" aria-label="' + (win ? res.stars + ' 星通关' : '尚未通关') + '">' + stars + '</div>' +
      '<p class="result-sub">' + sub + '</p>' +
      '<div class="result-stats">' +
      '<div class="result-stat"><small>' + (win ? '通过波次' : '抵达波次') + '</small><strong>' + res.waveReached + ' / ' + WAVE_TOTAL + '</strong></div>' +
      '<div class="result-stat"><small>击退僵尸</small><strong>' + res.kills + '</strong></div>' +
      '<div class="result-stat"><small>守护生命</small><strong>' + res.lives + ' / ' + res.maxLives + '</strong></div>' +
      '<div class="result-stat"><small>守卫用时</small><strong>' + fmtTime(res.elapsed) + '</strong></div>' +
      '</div>' +
      '<div class="result-tip">' + tip + '</div>' +
      '<div class="modal-actions">' +
      '<button type="button" class="modal-btn modal-btn-primary" data-action="again" data-autofocus>' + (win ? '再来一局' : '重新挑战') + '</button>' +
      '<button type="button" class="modal-btn modal-btn-dark" data-action="camp">返回营地</button>' +
      '</div>';
    openModal(html, {
      kind: 'result', className: 'result-card', dismissible: false, closable: false,
      actions: {
        again: function () { closeModal(); beginNewRun(run.difficulty, run.levelId); },
        camp: function () { closeModal(); returnToCamp(); }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Menu + settings                                                    */
  /* ------------------------------------------------------------------ */

  function renderDifficulty() {
    const subLabels = { casual: '25 生命 · 轻松布防', normal: '20 生命 · 推荐体验', hard: '12 生命 · 硬核挑战' };
    UI.difficultyGroup.innerHTML = D.DIFFICULTY_ORDER.map(function (id) {
      const d = D.DIFFICULTIES[id];
      const active = State.difficulty === id;
      return '<button type="button" class="diff-btn' + (active ? ' is-active' : '') + '" data-diff="' + id + '" aria-pressed="' + (active ? 'true' : 'false') + '"><b>' + d.label + '</b><small>' + subLabels[id] + '</small></button>';
    }).join('');
    UI.difficultyDesc.textContent = D.DIFFICULTIES[State.difficulty].desc;
    updateMenuRecord();
  }

  function updateMenuRecord() {
    if (!UI.menuRecord) return;
    const rec = currentRecord();
    let text = '尚未出征';
    if (rec.wins > 0) text = '最佳战绩：已通关 ' + '★'.repeat(rec.bestStars || 1) + '☆'.repeat(Math.max(0, 3 - (rec.bestStars || 1)));
    else if (rec.bestWave > 0) text = '最佳战绩：抵达第 ' + rec.bestWave + ' 波';
    UI.menuRecord.textContent = text;
  }

  function updateContinueButton() {
    const valid = validPendingSave(State.pendingSave);
    if (!valid) {
      UI.btnContinue.classList.add('hidden');
      return;
    }
    const snap = State.pendingSave.snapshot;
    const diff = D.DIFFICULTIES[snap.difficulty];
    const card = D.LEVEL_CARDS.find(function (c) { return c.id === (snap.levelId || 'forest'); }) || D.LEVEL_CARDS[0];
    const wave = Math.min((snap.waveIndex || 0) + 1, card.totalWaves);
    UI.continueSub.textContent = card.chapter + ' ' + card.name + ' · ' + diff.label + ' · 第 ' + wave + ' 波 · ' + fmtTime(snap.elapsed || 0);
    UI.btnContinue.classList.remove('hidden');
  }

  function updateSoundUI() {
    const on = !!State.settings.sound;
    if (UI.btnMenuSound) UI.btnMenuSound.textContent = '音效：' + (on ? '开' : '关');
    if (UI.btnSound) UI.btnSound.classList.toggle('is-muted', !on);
  }

  function setDifficulty(id) {
    if (!D.DIFFICULTIES[id]) return;
    State.difficulty = id;
    State.settings.difficulty = id;
    saveSettings();
    renderDifficulty();
    AU.play('select');
  }

  function toggleSound() {
    State.settings.sound = !State.settings.sound;
    AU.setEnabled(State.settings.sound);
    saveSettings();
    updateSoundUI();
    AU.play('click');
  }

  function refreshMenu() {
    const card = levelCard(State.level);
    if (UI.startMain) UI.startMain.textContent = '开始守卫 · ' + card.name;
    if (UI.menuPillWaves) UI.menuPillWaves.textContent = card.totalWaves + ' 波 + ' + (card.id === 'farm' ? '舞王' : '僵王');
    if (UI.btnLevels) UI.btnLevels.title = '当前关卡：' + card.chapter + ' ' + card.name + '（点击选择关卡）';
    renderDifficulty();
    updateContinueButton();
    updateSoundUI();
  }

  function returnToCamp() {
    if (State.run && State.mode === 'game') {
      if (State.run.phase === 'prep' || State.run.phase === 'wave') saveRun();
    }
    closePopover();
    if (State.modal) closeModal();
    State.mode = 'menu';
    State.run = null;
    State.speed = 1;
    State.hoverSlot = -1;
    State.endTimer = 0;
    UI.hudLayer.classList.add('hidden');
    UI.hudLayer.classList.remove('boss-active');
    UI.bossBar.classList.add('hidden');
    UI.menuLayer.classList.remove('hidden');
    UI.hoverTip.classList.add('hidden');
    UI.coach.classList.add('hidden');
    UI.waveBanner.classList.remove('is-show');
    UI.stage.style.cursor = 'default';
    refreshMenu();
    updateSoundUI();
  }

  function beginNewRun(difficultyId, levelId) {
    const id = D.DIFFICULTIES[difficultyId] ? difficultyId : State.difficulty;
    const lid = D.LEVEL_ORDER.indexOf(levelId) >= 0 ? levelId : State.level;
    AU.unlock();
    if (State.modal) closeModal();
    closePopover();
    hideHoverTip();
    applyLevel(lid);
    State.difficulty = id;
    State.settings.difficulty = id;
    State.settings.level = State.level;
    saveSettings();
    State.run = makeRun(id);
    State.mode = 'game';
    State.speed = 1;
    State.hoverSlot = -1;
    State.endTimer = 0;
    State.lastSaveAt = State.realTime;
    clearPendingSave();
    UI.menuLayer.classList.add('hidden');
    UI.hudLayer.classList.remove('hidden');
    UI.hudLayer.classList.remove('boss-active');
    UI.bossBar.classList.add('hidden');
    UI.toasts.innerHTML = '';
    UI.waveBanner.classList.remove('is-show', 'is-boss');
    State.modal = null;
    UI.modalLayer.classList.add('hidden');
    UI.modalLayer.setAttribute('aria-hidden', 'true');
    UI.modalCard.innerHTML = '';
    syncHud(true);
    updateCoach();
    paintIconCanvases(document);
    saveRun();
    AU.play('click');
  }

  function continueRun() {
    if (!validPendingSave(State.pendingSave)) State.pendingSave = loadPendingFromStore();
    if (!validPendingSave(State.pendingSave)) { refreshMenu(); return false; }
    let run;
    try {
      run = deserializeRun(State.pendingSave.snapshot);
    } catch (e) {
      clearPendingSave();
      State.pendingSave = null;
      refreshMenu();
      showToast('这段存档无法读取，已返回营地。', 'error', 2800);
      return false;
    }
    AU.unlock();
    closePopover();
    if (State.modal) closeModal();
    State.run = run;
    State.mode = 'game';
    State.speed = 1;
    State.hoverSlot = -1;
    State.endTimer = 0;
    State.lastSaveAt = State.realTime;
    State.difficulty = run.difficulty;
    State.settings.difficulty = run.difficulty;
    saveSettings();
    UI.menuLayer.classList.add('hidden');
    UI.hudLayer.classList.remove('hidden');
    UI.toasts.innerHTML = '';
    UI.waveBanner.classList.remove('is-show', 'is-boss');
    syncHud(true);
    updateCoach();
    paintIconCanvases(document);
    showToast('欢迎回来，守卫者！', 'success', 1900);
    AU.play('click');
    return true;
  }

  /* ------------------------------------------------------------------ */
  /*  HUD sync                                                           */
  /* ------------------------------------------------------------------ */

  function setText(node, text) {
    if (!node) return;
    if (node._vtext !== text) { node.textContent = text; node._vtext = text; }
  }

  function setWidth(node, pct) {
    if (!node) return;
    const s = clamp(pct, 0, 100).toFixed(1) + '%';
    if (node._vwidth !== s) { node.style.width = s; node._vwidth = s; }
  }

  function setClass(node, name, on) {
    if (!node) return;
    if (node.classList.contains(name) !== !!on) node.classList.toggle(name, !!on);
  }

  function bumpStat(kind) {
    const el = kind === 'lives' ? UI.livesPlate : UI.goldPlate;
    if (!el) return;
    el.classList.remove('is-bump');
    void el.offsetWidth;
    el.classList.add('is-bump');
    setTimeout(function () { el.classList.remove('is-bump'); }, 360);
  }

  function syncHud(force) {
    const run = State.run;
    if (!run || State.mode !== 'game') return;
    setText(UI.hudLives, String(run.lives));
    setText(UI.hudGold, String(run.gold));
    const idx = clamp(run.waveIndex, 0, WAVE_TOTAL - 1);
    const wave = D.WAVES[idx];
    setText(UI.hudWave, '第 ' + (idx + 1) + ' / ' + WAVE_TOTAL + ' 波');
    setText(UI.hudWaveName, wave.name);
    let fill = 0, sub = '';
    if (run.phase === 'prep') {
      const total = D.prepTimeForWave(idx) || 1;
      fill = clamp(1 - run.prepTimer / total, 0, 1);
      sub = '准备阶段 · ' + (run.prepTimer > 0.05 ? fmtTime(Math.ceil(run.prepTimer)) : '僵尸将至');
    } else if (run.phase === 'wave') {
      const hs = waveHudStats(run);
      fill = clamp(hs.resolved / Math.max(1, hs.total), 0, 1);
      sub = (hs.active > 1 ? '场上 ' + hs.active + ' 波 · ' : '') + '剩余 ' + Math.max(0, hs.total - hs.resolved) + ' 只僵尸' + (findBoss(run) ? ' · ' + D.ENEMIES[findBoss(run).type].name + '在场' : '');
    } else {
      fill = 1;
      sub = run.phase === 'victory' ? '绿荫长存' : '防线失守';
    }
    setWidth(UI.hudWaveFill, fill * 100);
    setText(UI.hudWaveSub, sub);

    const boss = findBoss(run);
    if (boss) {
      setClass(UI.bossBar, 'hidden', false);
      setClass(UI.hudLayer, 'boss-active', true);
      setText(UI.bossName, D.ENEMIES[boss.type].name);
      setWidth(UI.bossFill, boss.hp / boss.maxHp * 100);
      setText(UI.bossHpText, Math.max(0, Math.ceil(boss.hp)) + ' / ' + boss.maxHp);
    } else {
      setClass(UI.bossBar, 'hidden', true);
      setClass(UI.hudLayer, 'boss-active', false);
    }

    const h = run.hero;
    setWidth(UI.heroHpFill, h.hp / h.maxHp * 100);
    setClass(UI.heroPlate, 'is-dead', h.dead);
    let hs;
    if (h.dead) hs = '重整旗鼓 ' + Math.max(0, Math.ceil(h.respawnT)) + ' 秒';
    else if (h.stunT > 0) hs = '眩晕 ' + h.stunT.toFixed(1) + ' 秒';
    else if (h.moving) hs = '移动中 · ' + Math.ceil(h.hp) + ' / ' + h.maxHp;
    else hs = Math.ceil(h.hp) + ' / ' + h.maxHp;
    setText(UI.heroStatus, hs);

    for (let i = 0; i < D.SKILL_ORDER.length; i++) {
      const id = D.SKILL_ORDER[i];
      const b = id === 'vine' ? UI.btnVine : UI.btnCherry;
      const cdNode = id === 'vine' ? UI.vineCdText : UI.cherryCdText;
      const cd = run.skills[id].cd || 0;
      setClass(b, 'is-cooling', cd > 0);
      setClass(b, 'is-active', run.targeting === id);
      setText(cdNode, cd > 0 ? Math.ceil(cd) + 's' : '');
      const pressed = run.targeting === id ? 'true' : 'false';
      if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
    }

    const earlyCall = run.phase === 'wave' ? getEarlyCallInfo(run) : null;
    const allSpawned = isWaveSpawnDone(run);
    const fighting = (run.phase === 'wave' && !earlyCall) || run.phase === 'victory' || run.phase === 'defeat';
    setClass(UI.btnWave, 'is-fighting', fighting);
    setClass(UI.btnWave, 'is-early-ready', !!earlyCall);
    setClass(UI.btnWave, 'is-no-bonus', !!earlyCall && earlyCall.bonus <= 0);
    if (run.phase === 'prep') {
      setText(UI.waveBtnKicker, idx === WAVE_TOTAL - 1 ? '最终准备' : '准备阶段');
      setText(UI.waveBtnMain, '开始第 ' + (idx + 1) + ' 波');
      setText(UI.waveBtnSub, '自动开始 ' + fmtTime(Math.ceil(run.prepTimer)));
    } else if (run.phase === 'wave') {
      if (earlyCall) {
        setText(UI.waveBtnKicker, '全部出场 · 提前叫波');
        setText(UI.waveBtnMain, '下一波 · 第 ' + (earlyCall.nextIndex + 1) + ' 波');
        setText(UI.waveBtnSub, earlyCall.bonus > 0
          ? '奖励 +' + earlyCall.bonus + ' 金 · 自动 ' + fmtTime(Math.ceil(earlyCall.autoIn))
          : '仍可叫波 · 自动 ' + fmtTime(Math.ceil(earlyCall.autoIn)));
      } else if (allSpawned) {
        setText(UI.waveBtnKicker, '最终决战');
        setText(UI.waveBtnMain, '第 ' + (idx + 1) + ' 波 · ' + wave.name);
        setText(UI.waveBtnSub, '全部出场 · 击退' + D.MAP_META.bossName + '即过关');
      } else {
        setText(UI.waveBtnKicker, idx === WAVE_TOTAL - 1 ? '最终决战' : '波次进行中');
        setText(UI.waveBtnMain, '第 ' + (idx + 1) + ' 波 · ' + wave.name);
        setText(UI.waveBtnSub, '已出场 ' + run.waveSpawnIdx + ' / ' + run.waveSpawns.length + ' 只');
      }
    } else {
      setText(UI.waveBtnKicker, run.phase === 'victory' ? '守卫成功' : '守卫失败');
      setText(UI.waveBtnMain, run.phase === 'victory' ? '绿荫长存' : '防线失守');
      setText(UI.waveBtnSub, run.phase === 'victory' ? '点击返回营地' : '点击重新挑战');
    }
    let waveTitle;
    if (run.phase === 'prep') {
      waveTitle = '下一波：' + D.waveComposition(idx).map(function (c) { return c.name + ' ×' + c.count; }).join('、') + '（点击提前开始，无额外奖励）';
    } else if (run.phase === 'wave') {
      if (earlyCall) {
        const cfg = D.EARLY_CALL;
        const nextWave = D.WAVES[earlyCall.nextIndex];
        const comp = D.waveComposition(earlyCall.nextIndex).map(function (c) { return c.name + ' ×' + c.count; }).join('、');
        waveTitle = '提前叫下一波：第 ' + (earlyCall.nextIndex + 1) + ' 波「' + nextWave.name + '」' +
          (earlyCall.bonus > 0 ? ' · 立即奖励 +' + earlyCall.bonus + ' 金币（最后一只出场后 ' + cfg.window + ' 秒内，每提前 1 秒 +' + cfg.rate + ' 金，最多 ' + cfg.max + '）' : ' · 提前奖励已结束，仍可叫波') +
          ' · 奖励窗倒计时结束将自动开始下一波' +
          ' · ' + comp;
      } else if (allSpawned) {
        waveTitle = '最后一波的僵尸已经全部出场；击退它们就能守住' + (D.MAP_META.homeWord || '古树') + '。';
      } else {
        waveTitle = '本波还有 ' + Math.max(0, run.waveSpawns.length - run.waveSpawnIdx) + ' 只僵尸未出场；全部出场后即可提前叫下一波，并按提前时间获得金币。';
      }
    } else {
      waveTitle = run.phase === 'victory' ? '守卫成功' : '守卫失败';
    }
    if (UI.btnWave.getAttribute('title') !== waveTitle) UI.btnWave.setAttribute('title', waveTitle);
    setText(UI.speedLabel, State.speed + '×');
    setClass(UI.btnSound, 'is-muted', !State.settings.sound);
  }

  /* ------------------------------------------------------------------ */
  /*  Tower build / upgrade popover                                      */
  /* ------------------------------------------------------------------ */

  function hideHoverTip() {
    if (UI.hoverTip) UI.hoverTip.classList.add('hidden');
  }

  function setHoverTip(html, x, y) {
    if (!UI.hoverTip) return;
    UI.hoverTip.innerHTML = html;
    UI.hoverTip.classList.remove('hidden');
    const w = UI.hoverTip.offsetWidth, h = UI.hoverTip.offsetHeight;
    UI.hoverTip.style.left = clamp(x + 16, 8, W - w - 8) + 'px';
    UI.hoverTip.style.top = clamp(y + 20, 70, H - h - 84) + 'px';
  }

  function buildOptionsForSlot() {
    return D.TOWER_ORDER.map(function (type, i) {
      const def = D.TOWERS[type];
      return {
        kind: 'build', type: type, branch: null, level: 1,
        cost: def.base.cost, name: def.base.name, desc: def.base.desc,
        role: def.role, tagline: def.tagline, accent: def.accent,
        key: i + 1, icon: 'tower:' + type + ':base:1', gains: ''
      };
    });
  }

  function upgradeOptionsForTower(tower) {
    const def = D.TOWERS[tower.type];
    if (tower.level === 1) {
      return def.branches.map(function (b, i) {
        const stage = b.levels[0];
        return {
          kind: 'upgrade', type: tower.type, branch: b.id, level: 2,
          cost: stage.cost, name: stage.name, desc: stage.desc, gains: stage.gains,
          role: b.name, tagline: b.tagline, branchName: b.name, branchDesc: stage.desc,
          accent: def.accent, key: i + 1, icon: 'tower:' + tower.type + ':' + b.id + ':2'
        };
      });
    }
    if (tower.level === 2) {
      const b = def.branches.find(function (x) { return x.id === tower.branch; });
      if (!b) return [];
      const stage = b.levels[1];
      return [{
        kind: 'upgrade', type: tower.type, branch: b.id, level: 3,
        cost: stage.cost, name: stage.name, desc: stage.desc, gains: stage.gains,
        role: b.name + ' · 终极升级', tagline: b.tagline, branchName: b.name, branchDesc: stage.desc,
        accent: def.accent, key: 1, icon: 'tower:' + tower.type + ':' + b.id + ':3'
      }];
    }
    return [];
  }

  function popLevelPips(level) {
    let out = '<span class="pop-level" aria-hidden="true">';
    for (let i = 1; i <= 3; i++) out += '<i class="' + (i <= level ? 'on' : '') + '"></i>';
    return out + '</span>';
  }

  function popShovelIcon() {
    return '<svg class="pop-sell-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2 22v-5l5-5 5 5-5 5z" fill="currentColor"/>' +
      '<path d="M9.5 14.5 16 8M17 2l5 5M14.5 4.5l5 5"/>' +
    '</svg>';
  }

  function popBuildHTML(run, slotIndex) {
    const options = buildOptionsForSlot(slotIndex);
    State.popOptions = options;
    State.popSelected = 0;
    let cards = '';
    options.forEach(function (opt, i) {
      const locked = run.gold < opt.cost;
      cards += '<button type="button" class="pop-card' + (locked ? ' is-locked' : '') + '" data-opt="' + i + '"' + (locked ? ' aria-disabled="true"' : '') + '>' +
        '<span class="pop-key">' + opt.key + '</span>' +
        '<span class="pop-icon"><canvas data-icon="' + opt.icon + '" data-size="58"></canvas></span>' +
        '<span class="pop-name">' + opt.name + '</span>' +
        '<span class="pop-cost">' + opt.cost + '</span>' +
        '</button>';
    });
    return '<div class="pop-head"><span class="pop-title">选择植物</span><span class="pop-sub">' + (slotIndex + 1) + ' 号塔位</span>' +
      '<button type="button" class="pop-close" data-pop-action="close" aria-label="关闭">×</button></div>' +
      '<div class="pop-cards">' + cards + '</div>';
  }

  function popTowerHTML(run, tower) {
    const slot = D.SLOTS[tower.slot];
    const def = D.TOWERS[tower.type];
    const st = getStats(tower);
    const options = upgradeOptionsForTower(tower);
    State.popOptions = options;
    State.popSelected = 0;
    const refund = Math.floor(tower.spent * 0.7);
    const head = '<div class="pop-head"><span class="pop-title">' + st.name + '</span>' + popLevelPips(tower.level) +
      (tower.fixed ? '<span class="pop-sub">场景塔</span>' : '') +
      '<button type="button" class="pop-close" data-pop-action="close" aria-label="关闭">×</button></div>';
    let mid = '';
    if (options.length) {
      let cards = '';
      options.forEach(function (opt, i) {
        const locked = run.gold < opt.cost;
        cards += '<button type="button" class="branch-card' + (locked ? ' is-locked' : '') + '" data-opt="' + i + '"' + (locked ? ' aria-disabled="true"' : '') + '>' +
          '<span class="branch-icon"><canvas data-icon="' + opt.icon + '" data-size="54"></canvas></span>' +
          '<span class="branch-info"><strong>' + opt.name + '</strong>' +
          '<span class="branch-cost">' + opt.cost + '</span></span></button>';
      });
      mid = '<div class="pop-branches' + (options.length === 1 ? ' pop-branches-single' : '') + '">' + cards + '</div>';
    } else {
      mid = '<div class="pop-max"><span class="pop-max-icon"><canvas data-icon="tower:' + tower.type + ':' + (tower.branch || 'base') + ':' + tower.level + '" data-size="44"></canvas></span>' +
        '<div><div class="pop-max-main">已达最高形态</div></div></div>';
    }
    let rallyRow = '';
    if (isSquadTower(tower.type)) {
      const guards = tower.guards || [];
      let alive = 0;
      for (let i = 0; i < guards.length; i++) if (!guards[i].dead) alive++;
      rallyRow = '<div class="pop-rally-row"><span class="pop-rally-note">小队 <b>' + alive + '/3</b> 在岗 · 集结点可放射程内道路</span>' +
        '<button type="button" class="pop-rally-btn" data-pop-action="rally">设置集结点</button></div>';
    }
    if (tower.fixed) return head + mid + rallyRow;
    return head + mid + rallyRow +
      '<div class="pop-footer pop-footer-actions">' +
      '<button type="button" class="pop-sell" data-pop-action="sell" title="铲除并返还 ' + refund + ' 金币">' + popShovelIcon() + '<span>铲除 +' + refund + '</span></button></div>';
  }

  function renderPopover() {
    const run = State.run;
    if (!run || run.selectedSlot == null) { closePopover(); return; }
    const slotIndex = run.selectedSlot;
    const tower = findTowerBySlot(run, slotIndex);
    let html;
    if (tower) html = popTowerHTML(run, tower);
    else html = popBuildHTML(run, slotIndex);
    UI.popover.classList.toggle('is-tower', !!tower);
    const singleOption = !!tower && State.popOptions.length <= 1;
    const finalForm = !!tower && tower.level >= 3;
    UI.popover.classList.toggle('is-narrow', singleOption);
    UI.popover.classList.toggle('is-final', finalForm);
    UI.popover.innerHTML = html;
    UI.popover.classList.remove('hidden');
    paintIconCanvases(UI.popover);
    if (State.popOptions.length) setPopDetail(0, false);
    positionPopover();
    syncHud(true);
  }

  function setPopDetail(index, withPreview) {
    const run = State.run;
    const opt = State.popOptions[index];
    if (!opt || !run) return;
    State.popSelected = index;
    if (withPreview && run.selectedSlot != null) {
      const st = opt.kind === 'build' ? D.TOWERS[opt.type].base : D.getTowerStats(opt.type, opt.branch, opt.level);
      run.preview = { slot: run.selectedSlot, range: st.range, color: D.TOWERS[opt.type].accent };
    }
  }

  function openPopoverForSlot(slotIndex) {
    const run = State.run;
    if (!run) return;
    run.selectedSlot = slotIndex;
    run.preview = null;
    State.popSelected = 0;
    hideHoverTip();
    renderPopover();
    AU.play('select');
  }

  function closePopover() {
    if (State.run) { State.run.selectedSlot = null; State.run.preview = null; }
    if (UI.popover) {
      UI.popover.classList.add('hidden');
      UI.popover.innerHTML = '';
    }
    State.popOptions = [];
  }

  function positionPopover() {
    const run = State.run;
    if (!run || run.selectedSlot == null || !UI.popover || UI.popover.classList.contains('hidden')) return;
    const slot = D.SLOTS[run.selectedSlot];
    const pw = UI.popover.offsetWidth;
    const ph = UI.popover.offsetHeight;
    const left = clamp(slot.x - pw / 2, 12, W - pw - 12);
    let top = slot.y + 46;
    if (top + ph > H - 84) top = slot.y - ph - 46;
    if (top < 72) top = clamp(H - 84 - ph, 72, H - 84 - ph);
    top = clamp(top, 72, Math.max(72, H - 84 - ph));
    UI.popover.style.left = left + 'px';
    UI.popover.style.top = top + 'px';
  }

  function choosePopOption(index, viaKeyboard) {
    const run = State.run;
    const opt = State.popOptions[index];
    if (!opt || !run) return;
    State.popSelected = index;
    if (run.gold < opt.cost) {
      showToast('金币不足，还差 ' + (opt.cost - run.gold) + ' 金币。', 'error', 1800);
      AU.play('error');
      return;
    }
    let ok = false;
    if (opt.kind === 'build') {
      const t = buildTower(run, run.selectedSlot, opt.type);
      ok = !!t;
    } else {
      const tower = findTowerBySlot(run, run.selectedSlot);
      ok = upgradeTower(run, tower, opt.branch);
    }
    if (!ok) { AU.play('error'); showToast('现在还不能这么做。', 'error', 1500); return; }
    run.preview = null;
    State.popSelected = 0;
    if (opt.kind === 'upgrade') {
      closePopover();
    } else {
      renderPopover();
    }
    if (viaKeyboard && opt.kind === 'build') {
      const first = UI.popover.querySelector('[data-opt="0"]');
      if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Hero movement + abilities (UI side)                                */
  /* ------------------------------------------------------------------ */

  function orderHeroMove(x, y) {
    const run = State.run;
    if (!run) return;
    if (run.phase === 'victory' || run.phase === 'defeat') return;
    const h = run.hero;
    if (h.dead) {
      showToast('阿豆正在重整旗鼓，还需 ' + Math.max(0, Math.ceil(h.respawnT)) + ' 秒。', 'info', 1600);
      return;
    }
    if (D.currentLevelId() === 'forest' && x < 178 && y > 248 && y < 548) x = 178;
    x = clamp(x, 34, W - 34);
    y = clamp(y, 96, 598);
    releaseBlocker(run, 'hero');
    h.target = { x: x, y: y };
    h.moving = true;
    h.dir = x < h.x ? -1 : 1;
    addEffect(run, 'moveMarker', x, y, { age: 0, dur: 0.5, layer: 'ground' });
    advanceTutorial('move');
    AU.playThrottled('select', 90);
  }

  function setTargeting(id) {
    const run = State.run;
    if (!run || !D.SKILLS[id] || State.modal) return;
    if (run.phase === 'victory' || run.phase === 'defeat') return;
    if (run.targeting === id) {
      run.targeting = null;
      UI.stage.style.cursor = State.hoverSlot >= 0 ? 'pointer' : 'default';
      syncHud(true);
      AU.play('click');
      return;
    }
    if (run.skills[id].cd > 0) {
      showToast(D.SKILLS[id].name + '还在冷却，还需 ' + Math.ceil(run.skills[id].cd) + ' 秒。', 'info', 1600);
      AU.play('error');
      return;
    }
    run.targeting = id;
    run.rallying = null;
    closePopover();
    hideHoverTip();
    State.hoverSlot = -1;
    UI.stage.style.cursor = 'crosshair';
    AU.play('select');
    syncHud(true);
  }

  function startRallying(tower) {
    const run = State.run;
    if (!run || !tower || !isSquadTower(tower.type)) return;
    run.targeting = null;
    run.rallying = tower.id;
    closePopover();
    hideHoverTip();
    State.hoverSlot = -1;
    UI.stage.style.cursor = 'crosshair';
    showToast('点击射程内的道路，设置三人小队的集结位置（右键取消）。', 'info', 2600);
    AU.play('select');
    syncHud(true);
  }

  function setSquadRally(tower, candidate) {
    const run = State.run;
    if (!run || !tower || !candidate || !candidate.ok) return false;
    tower.rally = { x: candidate.rally.x, y: candidate.rally.y, route: candidate.rally.route, d: candidate.rally.d };
    for (let i = 0; i < tower.guards.length; i++) {
      const g = tower.guards[i];
      releaseBlocker(run, guardKey(tower, g));
      g.targetId = null;
      g.homeX = candidate.posts[i].x;
      g.homeY = candidate.posts[i].y;
    }
    run.rallying = null;
    addEffect(run, 'sparkleRing', tower.rally.x, tower.rally.y, {
      r: 34, age: 0, dur: 0.55, layer: 'front',
      color: 'rgba(238,230,151,.9)', dot: 'rgba(255,245,183,.95)', seed: tower.id
    });
    spawnLeafBurst(run, tower.rally.x, tower.rally.y - 10, 8);
    addFloater(run, '小队重新集结', tower.rally.x, tower.rally.y - 48, '#fff0b4', 13);
    AU.play('select');
    UI.stage.style.cursor = State.hoverSlot >= 0 ? 'pointer' : 'default';
    syncHud(true);
    saveRun();
    updateHover(run.pointer.x, run.pointer.y);
    return true;
  }

  function toggleSpeed() {
    if (State.mode !== 'game') return;
    State.speed = State.speed === 1 ? 2 : 1;
    syncHud(true);
    AU.play('click');
  }

  function refreshCursorForPointer() {
    const run = State.run;
    if (!run || State.modal) { UI.stage.style.cursor = 'default'; return; }
    if (run.targeting || run.rallying != null) { UI.stage.style.cursor = 'crosshair'; return; }
    UI.stage.style.cursor = State.hoverSlot >= 0 ? 'pointer' : 'default';
  }

  /* ------------------------------------------------------------------ */
  /*  Rendering                                                          */
  /* ------------------------------------------------------------------ */

  function hexToRgb(hex) {
    let h = String(hex || '#ffffff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, a) {
    const c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
  }

  function drawRangeCircle(ctx, x, y, r, color, t, strength) {
    ctx.save();
    const al = strength == null ? 1 : strength;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = rgba(color, 0.055 * al);
    ctx.fill();
    ctx.strokeStyle = rgba(color, 0.82 * al);
    ctx.lineWidth = 2.2;
    ctx.setLineDash([9, 8]);
    ctx.lineDashOffset = -t * 12;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = rgba(color, 0.22 * al);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r - 4), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawTargetPreview(ctx, id, px, py, t) {
    const def = D.SKILLS[id];
    if (!def) return;
    const x = clamp(px, 18, W - 18);
    const y = clamp(py, 88, H - 84);
    const r = def.radius;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = rgba(def.color, id === 'vine' ? 0.12 : 0.11);
    ctx.fill();
    ctx.strokeStyle = rgba(def.color, 0.95);
    ctx.lineWidth = 3.2;
    ctx.setLineDash(id === 'vine' ? [12, 8] : [16, 7]);
    ctx.lineDashOffset = -t * 26;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = rgba('#fff2c2', 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.7, 0, TAU);
    ctx.stroke();
    // centre mark
    ctx.strokeStyle = rgba('#fff6d4', 0.9);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y);
    ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 10);
    ctx.stroke();
    // little label
    const label = def.name + ' · 点击释放（右键取消）';
    ctx.font = '700 13px "Microsoft YaHei", "PingFang SC", sans-serif';
    const tw = ctx.measureText(label).width;
    const lx = clamp(x - tw / 2 - 12, 12, W - tw - 36);
    const ly = clamp(y - r - 38, 74, H - 100);
    A.rrPath(ctx, lx, ly, tw + 24, 28, 10);
    ctx.fillStyle = 'rgba(26,19,12,.9)';
    ctx.fill();
    ctx.strokeStyle = rgba(def.color, 0.6);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffefc7';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, lx + 12, ly + 15);
    ctx.restore();
  }

  function drawRallyPreview(ctx, tower, px, py, t) {
    const cand = findRallyCandidate(tower, px, py);
    const cx = cand.ok ? cand.rally.x : clamp(px, 18, W - 18);
    const cy = cand.ok ? cand.rally.y : clamp(py, 88, H - 84);
    const valid = cand.ok;
    ctx.save();
    ctx.strokeStyle = valid ? 'rgba(255,239,164,.96)' : 'rgba(255,170,132,.96)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -t * 12;
    A.ellipse(ctx, cx, cy, valid ? 28 : 18, valid ? 17 : 12);
    ctx.stroke();
    ctx.setLineDash([]);
    if (valid) {
      for (let i = 0; i < cand.posts.length; i++) {
        const p = cand.posts[i];
        A.glowDot(ctx, p.x, p.y, 14, 'rgba(255,228,140,.8)', 0.34);
        A.fillEllipse(ctx, p.x, p.y, 5.2, 3.6, '#719b55', '#fff0b4', 1.35);
      }
      // little gathering pennant at the squad centre
      ctx.strokeStyle = 'rgba(57,43,24,.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy + 1); ctx.lineTo(cx, cy - 28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy - 28); ctx.quadraticCurveTo(cx + 11, cy - 31 + Math.sin(t * 3) * 1.5, cx + 19, cy - 23);
      ctx.lineTo(cx, cy - 17); ctx.closePath();
      ctx.fillStyle = '#e6c468'; ctx.fill(); ctx.strokeStyle = 'rgba(74,52,25,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,210,175,.95)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy + 6); ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx - 6, cy + 6); ctx.stroke();
    }
    const label = valid ? '三人小队集结点 · 点击道路放置（右键取消）' : cand.reason + ' · 右键取消';
    ctx.font = '700 13px "Microsoft YaHei", "PingFang SC", sans-serif';
    const tw = ctx.measureText(label).width;
    const lx = clamp(cx - tw / 2 - 12, 12, W - tw - 36);
    const ly = clamp(cy - 62, 74, H - 100);
    A.rrPath(ctx, lx, ly, tw + 24, 28, 10);
    ctx.fillStyle = 'rgba(37,28,16,.9)';
    ctx.fill();
    ctx.strokeStyle = valid ? 'rgba(235,213,130,.7)' : 'rgba(235,156,123,.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = valid ? '#ffefc7' : '#ffd2bd';
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(label, lx + 12, ly + 15);
    ctx.restore();
  }

  function drawMiniBar(ctx, x, y, w, h, ratio, color) {
    ctx.save();
    A.rrPath(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = 'rgba(17,12,8,.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(22,14,9,.95)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    const iw = (w - 2) * clamp(ratio, 0, 1);
    if (iw > 1) {
      A.rrPath(ctx, x + 1, y + 1, iw, h - 2, Math.max(0.6, (h - 2) / 2));
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFloater(ctx, f) {
    const fadeIn = clamp(f.age / 0.1, 0, 1);
    const fadeOut = clamp((f.dur - f.age) / 0.24, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    ctx.font = '800 ' + f.size + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3.5, f.size * 0.26);
    ctx.strokeStyle = 'rgba(28,18,10,.88)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color || '#ffe17a';
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }

  function drawParticles(ctx, run) {
    for (let i = 0; i < run.particles.length; i++) {
      const p = run.particles[i];
      const a = clamp((p.life - p.age) / Math.min(0.25, p.life * 0.5), 0, 1) * clamp(p.age / 0.04, 0, 1);
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = a;
      if (p.shape === 'leaf') {
        A.leaf(ctx, p.x, p.y, p.size * 1.8, p.size * 0.75, p.rot || 0, p.color, 'rgba(35,43,24,.55)', 1.4, null);
      } else if (p.shape === 'coin') {
        const cs = p.size;
        A.fillEllipse(ctx, p.x, p.y, cs, cs * 0.9, p.color, '#5e3e16', 1.5, (p.rot || 0) * 0.3);
        A.fillEllipse(ctx, p.x - cs * 0.25, p.y - cs * 0.25, cs * 0.3, cs * 0.24, 'rgba(255,250,202,.82)', null, 0, -0.5);
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * 0.35);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.size * (1 + (p.age / p.life) * 2)), 0, TAU);
        ctx.stroke();
      } else {
        A.fillEllipse(ctx, p.x, p.y, p.size, p.size, p.color);
      }
      ctx.restore();
    }
  }

  function renderGame() {
    const run = State.run;
    const ctx = State.ctx;
    if (!run || !ctx) return;
    const t = State.realTime;
    const et = run.elapsed;
    const cw = UI.stage.width, ch = UI.stage.height;
    ctx.setTransform(cw / W, 0, 0, ch / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    A.drawMapBackdrop(ctx);
    A.drawMapAmbientBack(ctx, t);
    A.drawCoreAura(ctx, et);

    const shakeX = run.shake > 0.01 ? Math.sin(et * 86) * run.shake * 6.2 : 0;
    const shakeY = run.shake > 0.01 ? Math.cos(et * 99) * run.shake * 4.2 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // ground-layer effects
    for (let i = 0; i < run.effects.length; i++) {
      if (run.effects[i].layer === 'ground') A.drawEffect(ctx, run.effects[i], et);
    }

    // hero's selection ring / revival mark
    const h = run.hero;
    if (!h.dead) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,225,132,.5)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -et * 8;
      A.ellipse(ctx, h.x, h.y + 1, 18, 7);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      A.ellipse(ctx, D.HERO_START.x, D.HERO_START.y + 1, 18, 7);
      ctx.strokeStyle = 'rgba(255,225,132,.38)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      A.fillEllipse(ctx, D.HERO_START.x, D.HERO_START.y - 15, 13, 8.5, 'rgba(48,37,23,.82)', 'rgba(240,209,137,.6)', 1.8);
      ctx.fillStyle = '#ffe5a4';
      ctx.font = '700 10px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.max(0, Math.ceil(h.respawnT)) + 's', D.HERO_START.x, D.HERO_START.y - 14);
      ctx.restore();
    }

    // ranges
    let rangeInfo = null;
    if (run.preview) rangeInfo = run.preview;
    else if (run.selectedSlot != null) {
      const stTower = findTowerBySlot(run, run.selectedSlot);
      if (stTower) {
        const st = getStats(stTower);
        rangeInfo = { slot: run.selectedSlot, range: st.range, color: D.TOWERS[stTower.type].accent };
      }
    }
    if (rangeInfo) {
      const sl = D.SLOTS[rangeInfo.slot];
      drawRangeCircle(ctx, sl.x, sl.y, rangeInfo.range, rangeInfo.color, t, run.preview ? 1 : 0.8);
    }
    if (run.rallying != null) {
      const rallyTower = findTowerById(run, run.rallying);
      if (rallyTower) {
        const sl = D.SLOTS[rallyTower.slot];
        drawRangeCircle(ctx, sl.x, sl.y, getStats(rallyTower).range, '#e3cf80', t, 1);
        if (run.pointer.inside) drawRallyPreview(ctx, rallyTower, run.pointer.x, run.pointer.y, t);
      } else {
        run.rallying = null;
      }
    }

    // slot markers
    for (let i = 0; i < D.SLOTS.length; i++) {
      const sl = D.SLOTS[i];
      const occupied = !!findTowerBySlot(run, i);
      const hover = State.hoverSlot === i && !run.targeting && run.rallying == null && !State.modal;
      const selected = run.selectedSlot === i;
      if (!occupied) {
        A.drawSlotMarker(ctx, sl.x, sl.y, t, { empty: true, hover: hover, selected: selected, index: i });
      } else if (hover || selected) {
        A.drawSlotMarker(ctx, sl.x, sl.y, t, { empty: false, hover: hover, selected: selected, index: i });
      }
    }

    // entities sorted by their foot position for a 3/4 view
    const items = [];

    for (let i = 0; i < run.towers.length; i++) {
      const tower = run.towers[i];
      const sl = D.SLOTS[tower.slot];
      const ty = sl.y + 12;
      items.push({
        y: ty, draw: function () {
          A.drawTower(ctx, tower.type, tower.branch || null, tower.level, sl.x, ty, et, tower.aimDir || -1, { recoil: tower.recoil, phase: tower.phase });
          if (tower.recoil > 0.6) {
            // tiny muzzle sparkle
            const mx = sl.x + (tower.aimDir || -1) * 25;
            const my = sl.y - 60;
            ctx.save(); ctx.globalAlpha = (tower.recoil - 0.6) * 1.8;
            A.glowDot(ctx, mx, my, 9, 'rgba(255,242,176,.95)', 0.55);
            ctx.restore();
          }
        }
      });
      const guards = tower.guards || [];
      for (let gi = 0; gi < guards.length; gi++) {
        const g = guards[gi];
        if (!g.dead) {
          const gy = g.y + 2;
          items.push({
            y: gy, draw: function () {
              A.drawGuard(ctx, tower.type, tower.branch || null, tower.level, g.x, g.y, et, g.dir || -1, { attackT: g.attackT, phase: g.phase });
              if (g.hp < g.maxHp - 0.5) drawMiniBar(ctx, g.x - 11, g.y - (59 + tower.level * 2), 22, 3.8, g.hp / g.maxHp, '#99d35e');
              if (g.hitT > 0.08) {
                ctx.save(); ctx.globalAlpha = 0.65;
                A.glowDot(ctx, g.x, g.y - 18, 15, 'rgba(255,190,120,.8)', 0.45);
                ctx.restore();
              }
            }
          });
        } else {
          items.push({
            y: g.homeY + 1, draw: function () {
              ctx.save();
              A.fillEllipse(ctx, g.homeX, g.homeY - 13, 10.5, 7, 'rgba(53,42,27,.82)', 'rgba(238,208,139,.55)', 1.5);
              ctx.fillStyle = '#ffe5a4';
              ctx.font = '700 8px "Microsoft YaHei", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(Math.max(0, Math.ceil(g.respawnT)) + 's', g.homeX, g.homeY - 12);
              ctx.restore();
            }
          });
        }
      }
    }

    for (let i = 0; i < run.enemies.length; i++) {
      const e = run.enemies[i];
      if (e.dead) continue;
      const cfg = D.ENEMIES[e.type];
      const ex = e.x + (e.hitT > 0 ? Math.sin(et * 80 + e.id) * 1.4 : 0);
      let walk = 1;
      if (e.rootT > 0) walk = 0.08;
      else if (e.stunT > 0) walk = 0.05;
      else if (e.type === 'dancer' && e.danceT > 0) walk = 0.08;
      else if (e.blocker) walk = 0.22;
      else if (e.slowT > 0) walk = 0.55;
      items.push({
        y: e.y + 1, draw: function () {
          A.drawEnemy(ctx, e.type, ex, e.y, et, {
            walk: walk, phase: e.phase, air: !!e.air,
            dance: e.type === 'dancer' && e.danceT > 0,
            stun: e.stunT > 0
          });
          if (e.hp < e.maxHp - 0.5 && !cfg.boss) {
            const bw = e.type === 'imp' || e.type === 'slimelet' ? 17 : (e.type === 'allstar' || e.type === 'bucket' ? 25 : (e.type === 'slime' ? 27 : 21));
            const barTop = (e.type === 'balloon' && !e.air) ? 58 : cfg.top;
            drawMiniBar(ctx, ex - bw / 2, e.y - barTop - 5, bw, 4, e.hp / e.maxHp, '#ef8a55');
          }
          if (e.burnT > 0) {
            const artTop = (e.type === 'balloon' && !e.air) ? 58 : cfg.top;
            const by = e.y - Math.min(45, artTop * 0.58);
            A._sp.drawFlame(ctx, ex - 6, by, 6, 13, '#ff8a39', '#ffe36a', '#ffd453', 1, et);
            A._sp.drawFlame(ctx, ex + 5, by - 7, 5, 11, '#ff9236', '#ffe36a', '#ffd453', 3, et);
          }
          if (e.rootT > 0) {
            const artTop = (e.type === 'balloon' && !e.air) ? 58 : cfg.top;
            const top = cfg.boss ? 76 : Math.min(42, artTop * 0.62);
            A.drawVineWrap(ctx, e.x, e.y, top, et, clamp(e.rootT * 1.5 + 0.25, 0.3, 0.95));
          }
          if (e.stunT > 0) {
            const topY = e.y - Math.min(96, cfg.top * 0.82) - 8;
            ctx.save();
            ctx.fillStyle = '#ffe79a';
            ctx.strokeStyle = 'rgba(70,45,18,.9)';
            ctx.lineWidth = 1.2;
            for (let si = 0; si < 3; si++) {
              const a = et * 3.4 + si * TAU / 3;
              const sx = e.x + Math.cos(a) * 15;
              const sy = topY + Math.sin(a) * 3.2;
              ctx.beginPath();
              for (let k = 0; k < 10; k++) {
                const rr = k % 2 ? 1.5 : 3.1;
                const aa = -Math.PI / 2 + k * Math.PI / 5;
                const px = sx + Math.cos(aa) * rr;
                const py = sy + Math.sin(aa) * rr;
                if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
          }
          if (e.slowT > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(213,248,255,.75)';
            ctx.lineWidth = 1.4;
            ctx.lineCap = 'round';
            for (let si = 0; si < 2; si++) {
              const sx = ex + (si ? 10 : -10) + Math.sin(et * 2.2 + si + e.id) * 2;
              const sy = e.y - 11 - si * 8;
              ctx.beginPath();
              ctx.moveTo(sx - 2.2, sy); ctx.lineTo(sx + 2.2, sy);
              ctx.moveTo(sx, sy - 2.2); ctx.lineTo(sx, sy + 2.2);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
      });
    }

    if (!h.dead) {
      items.push({
        y: h.y + 2, draw: function () {
          A.drawHero(ctx, h.x, h.y, { t: et, dir: h.dir, moving: h.moving, attacking: h.attackAnim > 0, scale: 0.73 });
          if (h.hp < h.maxHp - 0.5) drawMiniBar(ctx, h.x - 17, h.y - 89, 34, 4.5, h.hp / h.maxHp, '#b9df6f');
          if (h.stunT > 0) {
            ctx.save();
            ctx.fillStyle = '#ffe79a';
            ctx.strokeStyle = 'rgba(54,37,18,.9)';
            ctx.lineWidth = 1.4;
            for (let si = 0; si < 3; si++) {
              const a = et * 3.6 + si * TAU / 3;
              const sx = h.x + Math.cos(a) * 14;
              const sy = h.y - 92 + Math.sin(a) * 3.5;
              ctx.beginPath();
              for (let k = 0; k < 10; k++) {
                const rr = k % 2 ? 1.7 : 3.6;
                const aa = -Math.PI / 2 + k * Math.PI / 5;
                const px = sx + Math.cos(aa) * rr;
                const py = sy + Math.sin(aa) * rr;
                if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.closePath(); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
          }
        }
      });
    }

    items.sort(function (a, b) { return a.y - b.y; });
    for (let i = 0; i < items.length; i++) items[i].draw();

    // projectiles
    for (let i = 0; i < run.projectiles.length; i++) {
      if (run.projectiles[i].delay > 0) continue;
      A.drawProjectile(ctx, run.projectiles[i], et);
    }

    drawParticles(ctx, run);

    // front-layer effects (explosions, nova rings, cherry marks, shockwaves...)
    for (let i = 0; i < run.effects.length; i++) {
      if (run.effects[i].layer !== 'ground') A.drawEffect(ctx, run.effects[i], et);
    }

    // floating messages
    for (let i = 0; i < run.floaters.length; i++) drawFloater(ctx, run.floaters[i]);

    A.drawMapAmbientFront(ctx, t);
    ctx.restore();

    if (run.damageFlash > 0.01) {
      const fg = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.76);
      fg.addColorStop(0, 'rgba(150,35,25,0)');
      fg.addColorStop(1, 'rgba(164,37,26,' + (0.36 * clamp(run.damageFlash, 0, 1)).toFixed(3) + ')');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);
    }

    if (run.targeting && run.pointer.inside && !State.modal) {
      drawTargetPreview(ctx, run.targeting, run.pointer.x, run.pointer.y, t);
    }
  }

  function renderMenuScene() {
    const ctx = State.ctx;
    if (!ctx) return;
    const cw = UI.stage.width, ch = UI.stage.height;
    ctx.setTransform(cw / W, 0, 0, ch / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    A.drawMenuScene(ctx, State.realTime);
  }

  /* ------------------------------------------------------------------ */
  /*  Pointer + keyboard input                                           */
  /* ------------------------------------------------------------------ */

  function eventPoint(e) {
    const rect = UI.stage.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / Math.max(1, rect.width) * W,
      y: (e.clientY - rect.top) / Math.max(1, rect.height) * H
    };
  }

  function findSlotAt(x, y) {
    let best = -1, bestD = 1e9;
    for (let i = 0; i < D.SLOTS.length; i++) {
      const s = D.SLOTS[i];
      const occupied = State.run ? !!findTowerBySlot(State.run, i) : false;
      if (occupied) {
        if (x >= s.x - 38 && x <= s.x + 44 && y >= s.y - 112 && y <= s.y + 26) {
          const d = Math.hypot(x - s.x, y - (s.y - 30));
          if (d < bestD) { bestD = d; best = i; }
        }
      } else {
        const dx = (x - s.x) / 34, dy = (y - s.y) / 23;
        if (dx * dx + dy * dy <= 1) {
          const d = Math.hypot(x - s.x, y - s.y);
          if (d < bestD) { bestD = d; best = i; }
        }
      }
    }
    return best;
  }

  function updateHover(x, y) {
    const run = State.run;
    if (!run) return;
    if (!run.pointer.inside) {
      State.hoverSlot = -1;
      hideHoverTip();
      UI.stage.style.cursor = (run.targeting || run.rallying != null) ? 'crosshair' : 'default';
      return;
    }
    if (run.targeting || run.rallying != null || State.modal) {
      State.hoverSlot = -1;
      hideHoverTip();
      UI.stage.style.cursor = (run.targeting || run.rallying != null) ? 'crosshair' : 'default';
      return;
    }
    const idx = findSlotAt(x, y);
    State.hoverSlot = idx;
    UI.stage.style.cursor = idx >= 0 ? 'pointer' : 'default';
    if (idx >= 0 && run.selectedSlot !== idx) {
      const tower = findTowerBySlot(run, idx);
      const text = tower ? getStats(tower).name + (tower.fixed ? ' · 场景塔 · 点击升级' : ' · 点击升级 / 铲除') : '塔位 · 点击栽下植物';
      setHoverTip('<b>' + text + '</b>', x, y);
    } else {
      hideHoverTip();
    }
  }

  function onCanvasPointerMove(e) {
    if (State.mode !== 'game' || !State.run || State.modal) return;
    const p = eventPoint(e);
    State.run.pointer.x = p.x; State.run.pointer.y = p.y; State.run.pointer.inside = true;
    updateHover(p.x, p.y);
  }

  function onCanvasPointerLeave() {
    if (State.mode !== 'game' || !State.run) return;
    State.run.pointer.inside = false;
    State.hoverSlot = -1;
    hideHoverTip();
    UI.stage.style.cursor = (State.run.targeting || State.run.rallying != null) ? 'crosshair' : 'default';
  }

  function onCanvasPointerDown(e) {
    if (State.mode !== 'game' || !State.run || State.modal) return;
    if (e.button !== 0) return;
    const run = State.run;
    const p = eventPoint(e);
    run.pointer.x = p.x; run.pointer.y = p.y; run.pointer.inside = true;
    e.preventDefault();
    if (run.phase === 'victory' || run.phase === 'defeat') return;
    if (run.targeting) {
      const id = run.targeting;
      castSkill(run, id, p.x, p.y);
      State.hoverSlot = -1;
      updateHover(p.x, p.y);
      return;
    }
    if (run.rallying != null) {
      const tower = findTowerById(run, run.rallying);
      if (tower) {
        const candidate = findRallyCandidate(tower, p.x, p.y);
        if (candidate.ok) {
          setSquadRally(tower, candidate);
        } else {
          showToast(candidate.reason + '（右键取消）', 'error', 1900);
          AU.play('error');
        }
      } else {
        run.rallying = null;
      }
      State.hoverSlot = -1;
      updateHover(p.x, p.y);
      return;
    }
    const idx = findSlotAt(p.x, p.y);
    if (idx >= 0) {
      if (run.selectedSlot !== idx) openPopoverForSlot(idx);
      return;
    }
    if (run.selectedSlot != null) closePopover();
    orderHeroMove(p.x, p.y);
    updateHover(p.x, p.y);
  }

  function onContextMenu(e) {
    e.preventDefault();
    if (State.mode !== 'game' || !State.run || State.modal) return;
    const run = State.run;
    if (run.targeting) {
      run.targeting = null;
      syncHud(true);
      updateHover(run.pointer.x, run.pointer.y);
    } else if (run.rallying != null) {
      run.rallying = null;
      syncHud(true);
      updateHover(run.pointer.x, run.pointer.y);
    } else if (run.selectedSlot != null) {
      closePopover();
    }
  }

  function onKeyDown(e) {
    if (State.modal) {
      if (e.key === 'Escape' && State.modal.dismissible !== false) {
        e.preventDefault();
        closeModal();
      }
      return;
    }
    if (e.repeat) return;
    if (e.key === 'Escape') {
      if (State.mode === 'game' && State.run) {
        const run = State.run;
        if (run.targeting) {
          e.preventDefault();
          run.targeting = null;
          syncHud(true);
          updateHover(run.pointer.x, run.pointer.y);
        } else if (run.rallying != null) {
          e.preventDefault();
          run.rallying = null;
          syncHud(true);
          updateHover(run.pointer.x, run.pointer.y);
        } else if (run.selectedSlot != null) {
          e.preventDefault();
          closePopover();
        } else if (run.phase === 'prep' || run.phase === 'wave') {
          e.preventDefault();
          openPauseModal();
        }
      }
      return;
    }
    if (State.mode !== 'game' || !State.run) return;
    const run = State.run;
    if (run.phase === 'victory' || run.phase === 'defeat') return;
    const inPopover = !!(e.target && e.target.closest && e.target.closest('#popover'));
    if ((e.key === ' ' || e.key === 'Enter') && inPopover) return; // let focused popover buttons activate normally
    const key = e.key.toLowerCase();
    if (key === 'q') { e.preventDefault(); setTargeting('vine'); return; }
    if (key === 'e') { e.preventDefault(); setTargeting('cherry'); return; }
    if (key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      if (run.phase === 'prep') { AU.play('click'); startWave(true); }
      else if (run.phase === 'wave') { tryEarlyCallNextWave(); }
      return;
    }
    if (key === 'p') { e.preventDefault(); openPauseModal(); return; }
    if (key === 'f') { e.preventDefault(); toggleSpeed(); return; }
    if (key === 'm') { e.preventDefault(); toggleSound(); return; }
    if (key >= '1' && key <= '4') {
      if (run.selectedSlot != null && !UI.popover.classList.contains('hidden')) {
        e.preventDefault();
        const index = parseInt(key, 10) - 1;
        if (index < State.popOptions.length) choosePopOption(index, true);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Event wiring                                                       */
  /* ------------------------------------------------------------------ */

  function onStartClick() {
    AU.unlock();
    AU.play('click');
    startLevel(State.level);
  }

  function onWaveButtonClick() {
    const run = State.run;
    if (!run || State.modal) return;
    if (run.phase === 'prep') {
      AU.play('click');
      startWave(true);
    } else if (run.phase === 'wave') {
      tryEarlyCallNextWave();
    }
  }

  function onPopoverClick(e) {
    const run = State.run;
    if (!run) return;
    const closeBtn = e.target.closest('[data-pop-action="close"]');
    if (closeBtn) { closePopover(); return; }
    const rallyBtn = e.target.closest('[data-pop-action="rally"]');
    if (rallyBtn) {
      const tower = findTowerBySlot(run, run.selectedSlot);
      if (tower && isSquadTower(tower.type)) startRallying(tower);
      return;
    }
    const sellBtn = e.target.closest('[data-pop-action="sell"]');
    if (sellBtn) {
      const tower = findTowerBySlot(run, run.selectedSlot);
      if (tower) sellTower(run, tower);
      return;
    }
    const optBtn = e.target.closest('[data-opt]');
    if (optBtn) choosePopOption(parseInt(optBtn.getAttribute('data-opt'), 10), false);
  }

  function onPopoverOver(e) {
    const run = State.run;
    if (!run) return;
    const optBtn = e.target.closest('[data-opt]');
    if (optBtn) setPopDetail(parseInt(optBtn.getAttribute('data-opt'), 10), true);
  }

  function onModalClick(e) {
    const closeBtn = e.target.closest('[data-modal-close]');
    if (closeBtn) {
      if (State.modal && State.modal.dismissible !== false) closeModal();
      return;
    }
    const levelBtn = e.target.closest('[data-level]');
    if (levelBtn && State.modal && State.modal.kind === 'levels') {
      const lid = levelBtn.getAttribute('data-level');
      closeModal();
      startLevel(lid);
      return;
    }
    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn || !State.modal) return;
    const name = actionBtn.getAttribute('data-action');
    const fn = State.modal.actions && State.modal.actions[name];
    if (typeof fn === 'function') fn(actionBtn);
  }

  function persistBeforeLeave() {
    if (State.mode === 'game' && State.run && (State.run.phase === 'prep' || State.run.phase === 'wave')) {
      saveRun();
    }
  }

  function bindEvents() {
    UI.difficultyGroup.addEventListener('click', function (e) {
      const b = e.target.closest('[data-diff]');
      if (b) setDifficulty(b.getAttribute('data-diff'));
    });
    UI.btnStart.addEventListener('click', onStartClick);
    UI.btnLevels.addEventListener('click', function () { AU.play('click'); openLevelSelectModal(); });
    UI.btnContinue.addEventListener('click', function () { AU.unlock(); AU.play('click'); continueRun(); });
    UI.btnHelp.addEventListener('click', function () { AU.play('click'); openHelpModal(); });
    UI.btnMenuSound.addEventListener('click', function () { toggleSound(); AU.play('click'); });
    UI.btnSpeed.addEventListener('click', toggleSpeed);
    UI.btnSound.addEventListener('click', toggleSound);
    UI.btnPause.addEventListener('click', function () { AU.play('click'); openPauseModal(); });
    UI.btnMenu.addEventListener('click', function () { AU.play('click'); openCampConfirm(); });
    UI.btnWave.addEventListener('click', onWaveButtonClick);
    UI.btnVine.addEventListener('click', function () { setTargeting('vine'); });
    UI.btnCherry.addEventListener('click', function () { setTargeting('cherry'); });
    UI.coachClose.addEventListener('click', function () { AU.play('click'); dismissCoach(); });
    UI.modalBackdrop.addEventListener('click', function () {
      if (State.modal && State.modal.dismissible !== false) closeModal();
    });
    UI.modalCard.addEventListener('click', onModalClick);
    UI.popover.addEventListener('click', onPopoverClick);
    UI.popover.addEventListener('mouseover', onPopoverOver);
    UI.popover.addEventListener('focusin', onPopoverOver);
    UI.popover.addEventListener('mouseleave', function () { if (State.run) State.run.preview = null; });
    UI.stage.addEventListener('pointermove', onCanvasPointerMove);
    UI.stage.addEventListener('pointerleave', onCanvasPointerLeave);
    UI.stage.addEventListener('pointerdown', onCanvasPointerDown);
    UI.stage.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', resizeStage);
    window.addEventListener('pagehide', persistBeforeLeave);
    window.addEventListener('beforeunload', persistBeforeLeave);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && State.mode === 'game' && State.run && !State.modal &&
        (State.run.phase === 'prep' || State.run.phase === 'wave')) {
        openPauseModal();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Stage sizing + main loop                                           */
  /* ------------------------------------------------------------------ */

  function configureCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const q = clamp(dpr * State.stageScale, 1, 2.4);
    if (State.canvasQuality < 1.001 || Math.abs(q - State.canvasQuality) > 0.035) {
      State.canvasQuality = q;
      UI.stage.width = Math.max(1, Math.round(W * q));
      UI.stage.height = Math.max(1, Math.round(H * q));
    }
  }

  function resizeStage() {
    const vw = window.innerWidth || W;
    const vh = window.innerHeight || H;
    const scale = Math.min(vw / W, vh / H);
    const left = Math.max(0, (vw - W * scale) / 2);
    const top = Math.max(0, (vh - H * scale) / 2);
    State.stageScale = scale;
    const app = UI.stage.parentElement;
    if (app) app.style.transform = 'translate(' + left.toFixed(2) + 'px,' + top.toFixed(2) + 'px) scale(' + scale.toFixed(5) + ')';
    configureCanvas();
    positionPopover();
  }

  function loop(now) {
    let dt = (now - State.lastNow) / 1000;
    State.lastNow = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.05);
    State.realTime += dt;
    if (State.mode === 'game' && State.run) {
      const run = State.run;
      const active = !State.modal && run.phase !== 'victory' && run.phase !== 'defeat';
      if (active) {
        const steps = State.speed > 1 ? 2 : 1;
        const sdt = dt * State.speed / steps;
        for (let i = 0; i < steps; i++) {
          if (run.phase === 'victory' || run.phase === 'defeat') break;
          updateGame(run, sdt);
        }
        if (State.realTime - State.lastSaveAt > 3.0 && !State.modal && (run.phase === 'prep' || run.phase === 'wave')) {
          saveRun();
        }
      }
      renderGame();
      syncHud(false);
    } else {
      renderMenuScene();
    }
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------------ */
  /*  Init + debug hooks                                                 */
  /* ------------------------------------------------------------------ */

  function init() {
    initDom();
    loadSettings();
    if (!State.settings.sound) AU.setEnabled(false);
    loadRecords();
    State.difficulty = State.settings.difficulty;
    State.level = State.settings.level || 'forest';
    applyLevel(State.level);
    loadPendingFromStore();
    resizeStage();
    paintIconCanvases(document);
    bindEvents();
    State.mode = 'menu';
    refreshMenu();
    updateSoundUI();
    State.lastNow = performance.now();
    requestAnimationFrame(loop);

    window.__VERDANT_DEBUG__ = {
      state: State,
      start: function (diff, levelId) { beginNewRun(diff || 'normal', levelId); },
      build: function (slot, type, free) {
        const t = buildTower(State.run, slot, type, { free: !!free });
        if (t && State.run.selectedSlot === slot) renderPopover();
        return t;
      },
      upgrade: function (towerId, branch, free) {
        const t = findTowerById(State.run, towerId);
        const ok = upgradeTower(State.run, t, branch, { free: !!free });
        if (ok && State.run.selectedSlot === (t ? t.slot : -1)) renderPopover();
        return ok;
      },
      sell: function (towerId) { const t = findTowerById(State.run, towerId); return t ? sellTower(State.run, t) : 0; },
      gold: function (n) { if (State.run) { State.run.gold = Math.max(0, Math.floor(n)); syncHud(true); } },
      wave: function () { return (State.run && State.run.phase === 'prep') ? startWave(true) : false; },
      earlyWave: function () { return tryEarlyCallNextWave(); },
      earlyInfo: function () { return getEarlyCallInfo(State.run); },
      waveStates: function () { return (State.run && State.run.waveStates) ? State.run.waveStates.map(function (ws) { return Object.assign({}, ws); }) : []; },
      tick: function (seconds) {
        const run = State.run; if (!run) return;
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (run.phase === 'victory' || run.phase === 'defeat') break;
          updateGame(run, dt);
        }
        syncHud(true);
      },
      finish: function (v) { endRun(State.run, !!v); },
      cast: function (id, x, y) { return castSkill(State.run, id, x, y); },
      spawn: function (type, route, d) { return State.run ? spawnEnemy(State.run, type, route || 'A', d || 0) : null; },
      hurt: function (enemyId, amount) {
        const e = State.run ? findEnemy(State.run, enemyId) : null;
        return e ? damageEnemy(State.run, e, amount, { ignoreArmor: true, source: 'debug' }) : 0;
      },
      useAbility: function (id) { setTargeting(id); },
      startRally: function (towerId) {
        const t = State.run ? findTowerById(State.run, towerId) : null;
        if (t) startRallying(t);
        return !!t;
      },
      rally: function (towerId, x, y) {
        const t = State.run ? findTowerById(State.run, towerId) : null;
        if (!t) return { ok: false, reason: 'no tower' };
        const cand = findRallyCandidate(t, x, y);
        if (!cand.ok) return { ok: false, reason: cand.reason };
        setSquadRally(t, cand);
        return { ok: true, x: t.rally.x, y: t.rally.y, route: t.rally.route, d: t.rally.d };
      },
      moveHero: function (x, y) { orderHeroMove(x, y); },
      snap: function () { return State.run ? serializeRun(State.run) : null; },
      resume: function () { return continueRun(); },
      camp: function () { return returnToCamp(); },
      setDifficulty: setDifficulty,
      refreshMenu: refreshMenu
    };
  }

  init();
})();
