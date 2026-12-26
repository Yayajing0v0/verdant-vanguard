/* ==========================================================================
 *  绿荫守卫战 v1.4 — 第二关「金穗农庄」地图美术 (art-farm.js)
 *  --------------------------------------------------------------------------
 *  在 js/art.js 之后加载；只使用 window.VGArt 已导出的辅助函数与原生 Canvas 2D。
 *  导出（挂到 window.VGArt）：
 *    A.paintFarmBackground(ctx)      1280x720 逻辑坐标静态完整背景（可缓存，可重复调用）
 *    A.drawFarmAmbientBack(ctx, t)   背景之上、实体之下：云影 / 飞鸟 / 炊烟 / 风痕
 *    A.drawFarmAmbientFront(ctx, t)  所有实体之上：蝴蝶 / 飘瓣 / 浮尘
 *    A.drawFarmCoreAura(ctx, t)      两处“家”（蓝色水塘）的呼吸式蓝色光环
 *
 *  地图数据：运行时读取 window.VGData 的 MAP_META / PATHS / SLOTS（优先）；
 *  若关卡数据尚未切到 farm（或数据缺字段），退回文件内置的同值农场几何，
 *  以便单独预览 / 防御读取。D 不会被修改。
 *
 *  画面结构（1280x720，重要内容都在 y 76..632，避开顶栏 y<64 与底栏 y>644）：
 *    · 左侧两处蓝色发光水塘“家” (116,225)/(116,470)，各配浅绿底深绿叶片旗（旗在圆的上方，不出画）
 *    · 右侧两处粉色花圃传送田口 (1200,180)/(1200,520)，各配紫底脑子旗（旗在圆上方，x<=1252）
 *    · 中央红棕色圆形卷心菜农田 (660,350)，一圈圈卷心菜 + 红色田垄
 *    · 四条棕土路完全按 D.PATHS 采样点描边；E(900,345)/W(430,362) 自然形成路口
 *    · 12 个空置苗圃/圆石底座（直径约 58），2 个场景塔圆徽：墨绿菜问 / 紫色卷心菜（r≈40）
 *    · 装饰：左上谷仓+农舍、中上风车、顶部麦田、右上苹果园+蜂箱+篱笆、
 *            左下菜畦+南瓜、底部麦田+稻草人、向日葵花田、右下干草堆+花丛，以及井/野花等
 *  所有装饰在落笔前按运行时数据做避让判定（道路、苗圃、场景圆徽、农田、蓝/粉圆、旗位），
 *  因此即便数据有微调，也只会少画某件装饰，不会盖住关键内容。
 * ========================================================================== */
(function () {
  'use strict';

  const A = window.VGArt;
  if (!A) return;

  const W = 1280;
  const H = 720;
  const TAU = Math.PI * 2;
  const INK = A.INK || '#423126';

  // A 已导出的辅助函数（art.js 先于本文件加载）。
  const rng = A.rng;
  const rrPath = A.rrPath;
  const ellipse = A.ellipse;
  const fillEllipse = A.fillEllipse;
  const poly = A.poly;
  const strokePath = A.strokePath;
  const smoothStroke = A.smoothStroke;
  const leaf = A.leaf;
  const glowDot = A.glowDot;

  /* ====================================================================== */
  /*  1. 关卡数据：运行时优先，内置农场几何兜底                                */
  /* ====================================================================== */

  const FALLBACK_META = {
    id: 'farm', chapter: '第二关', art: 'farm', name: '金穗农庄',
    homes: [{ x: 116, y: 225, name: '西坡农舍' }, { x: 116, y: 470, name: '南坡农舍' }],
    spawns: [{ x: 1200, y: 180, name: '北口' }, { x: 1200, y: 520, name: '南口' }],
    sceneTowers: [{ type: 'bokchoy', x: 312, y: 362 }, { type: 'cabbage', x: 1000, y: 345 }],
    field: { x: 660, y: 350, rx: 62, ry: 52 },
    junctions: [{ x: 900, y: 345 }, { x: 430, y: 362 }]
  };
  const FALLBACK_ANCHORS = {
    A: [[1200, 180], [1120, 205], [1070, 225], [1020, 250], [972, 278], [930, 310], [900, 345], [870, 300], [820, 255], [760, 215], [700, 188], [630, 187], [560, 212], [500, 255], [455, 305], [430, 362], [392, 332], [350, 294], [300, 256], [245, 231], [180, 222], [116, 225]],
    B: [[1200, 520], [1120, 495], [1070, 465], [1020, 440], [972, 412], [930, 380], [900, 345], [872, 390], [825, 430], [760, 470], [695, 491], [620, 495], [550, 476], [493, 440], [450, 405], [430, 362], [392, 392], [350, 432], [300, 466], [245, 480], [180, 478], [116, 470]],
    C: [[1200, 180], [1120, 205], [1070, 225], [1020, 250], [972, 278], [930, 310], [900, 345], [872, 390], [825, 430], [760, 470], [695, 491], [620, 495], [550, 476], [493, 440], [450, 405], [430, 362], [392, 392], [350, 432], [300, 466], [245, 480], [180, 478], [116, 470]],
    D: [[1200, 520], [1120, 495], [1070, 465], [1020, 440], [972, 412], [930, 380], [900, 345], [870, 300], [820, 255], [760, 215], [700, 188], [630, 187], [560, 212], [500, 255], [455, 305], [430, 362], [392, 332], [350, 294], [300, 256], [245, 231], [180, 222], [116, 225]]
  };
  const FALLBACK_BUILD = [[830, 350], [500, 360], [910, 250], [910, 440], [410, 270], [410, 460], [740, 290], [1100, 380], [590, 300], [210, 390], [740, 410], [590, 420]];
  const FALLBACK_SLOTS = FALLBACK_BUILD.map(function (p) { return { x: p[0], y: p[1] }; }).concat([
    { x: 312, y: 362, scene: true, sceneType: 'bokchoy' },
    { x: 1000, y: 345, scene: true, sceneType: 'cabbage' }
  ]);

  function catmullSamples(anchors) {
    const p = [anchors[0]].concat(anchors, [anchors[anchors.length - 1]]);
    const out = [];
    for (let i = 1; i < p.length - 2; i++) {
      const p0 = p[i - 1], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2];
      for (let j = 0; j < 26; j++) {
        const t = j / 26, t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        });
      }
    }
    const last = anchors[anchors.length - 1];
    out.push({ x: last[0], y: last[1] });
    return out;
  }

  let _fallbackPaths = null;
  function fallbackPaths() {
    if (_fallbackPaths) return _fallbackPaths;
    _fallbackPaths = {};
    Object.keys(FALLBACK_ANCHORS).forEach(function (id) {
      const pts = catmullSamples(FALLBACK_ANCHORS[id]);
      _fallbackPaths[id] = { id: id, pts: pts, anchors: FALLBACK_ANCHORS[id] };
    });
    return _fallbackPaths;
  }

  function farmData() {
    const D = window.VGData || {};
    let liveMeta = null;
    try { liveMeta = D.MAP_META || null; } catch (e) { liveMeta = null; }
    let livePaths = null;
    try { livePaths = D.PATHS || null; } catch (e) { livePaths = null; }
    let liveSlots = null;
    try { liveSlots = D.SLOTS || null; } catch (e) { liveSlots = null; }
    let liveIds = null;
    try { liveIds = D.ROUTE_IDS || null; } catch (e) { liveIds = null; }
    const live = !!(liveMeta && (liveMeta.id === 'farm' || liveMeta.art === 'farm') &&
      liveMeta.homes && liveMeta.homes.length >= 2 && liveMeta.spawns && liveMeta.spawns.length >= 2 &&
      livePaths && livePaths.A && livePaths.A.pts && livePaths.A.pts.length > 4 &&
      liveSlots && liveSlots.length >= 11);

    const meta = live ? liveMeta : (D.FARM_MAP_META || FALLBACK_META);
    const P = live ? livePaths : fallbackPaths();
    const ids = (live && liveIds && liveIds.length) ? liveIds.slice() : ['A', 'B', 'C', 'D'];
    const slots = live ? liveSlots : (D.FARM_SLOTS || FALLBACK_SLOTS);
    const routeIds = ids.filter(function (id) { return P[id] && P[id].pts && P[id].pts.length > 1; });
    const build = [];
    const scene = [];
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (s.scene || s.sceneType) {
        scene.push({ x: s.x, y: s.y, type: s.sceneType || s.type || (meta.sceneTowers && meta.sceneTowers[scene.length] ? meta.sceneTowers[scene.length].type : null), index: i });
      } else {
        build.push({ x: s.x, y: s.y, index: i });
      }
    }
    if (!scene.length && meta.sceneTowers) {
      meta.sceneTowers.forEach(function (s, i) { scene.push({ x: s.x, y: s.y, type: s.type, index: -1 - i }); });
    }
    const data = {
      meta: meta,
      P: P,
      routeIds: routeIds,
      homes: (meta.homes || FALLBACK_META.homes).slice(),
      spawns: (meta.spawns || FALLBACK_META.spawns).slice(),
      junctions: (meta.junctions || FALLBACK_META.junctions).slice(),
      field: meta.field || FALLBACK_META.field,
      build: build,
      scene: scene,
      samplePts: []
    };
    for (let k = 0; k < routeIds.length; k++) {
      const pts = P[routeIds[k]].pts;
      for (let i = 0; i < pts.length; i++) data.samplePts.push(pts[i]);
    }
    return data;
  }

  /* ====================================================================== */
  /*  2. 几何 / 安全区工具                                                    */
  /* ====================================================================== */

  // 某个点相对“关键内容”的净空（px）。负值表示已经压到道路/底座/圆徽等。
  // roadHalf 默认 30（路面半宽约 25 + 路肩过渡）。
  function clearanceAt(data, x, y, roadHalf) {
    let d = 1e9;
    const half = roadHalf == null ? 30 : roadHalf;
    const pts = data.samplePts;
    for (let i = 0; i < pts.length; i++) {
      const dx = pts[i].x - x, dy = pts[i].y - y;
      const dd = Math.sqrt(dx * dx + dy * dy) - half;
      if (dd < d) d = dd;
    }
    let i;
    for (i = 0; i < data.homes.length; i++) {
      const h = data.homes[i];
      const dd = Math.hypot(h.x - x, h.y - y) - 63;
      if (dd < d) d = dd;
    }
    for (i = 0; i < data.spawns.length; i++) {
      const s = data.spawns[i];
      const dd = Math.hypot(s.x - x, s.y - y) - 61;
      if (dd < d) d = dd;
    }
    for (i = 0; i < data.scene.length; i++) {
      const s = data.scene[i];
      const dd = Math.hypot(s.x - x, s.y - y) - 46;
      if (dd < d) d = dd;
    }
    for (i = 0; i < data.build.length; i++) {
      const s = data.build[i];
      const dd = Math.hypot(s.x - x, s.y - y) - 37;
      if (dd < d) d = dd;
    }
    const f = data.field;
    if (f) {
      const ex = (x - f.x) / (f.rx + 4), ey = (y - f.y) / (f.ry + 4);
      const k = Math.sqrt(ex * ex + ey * ey);
      const fd = (k - 1) * Math.min(f.rx, f.ry);
      if (fd < d) d = fd;
    }
    // 重要内容带：y 70..640、x 8..1272
    d = Math.min(d, y - 70, 640 - y, x - 8, 1272 - x);
    return d;
  }

  function isClear(data, x, y, need, roadHalf) {
    return clearanceAt(data, x, y, roadHalf) >= (need == null ? 0 : need);
  }

  function boxClear(data, x0, y0, x1, y1, need, roadHalf) {
    const xs = [x0, (x0 + x1) / 2, x1];
    const ys = [y0, (y0 + y1) / 2, y1];
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 3; i++) {
        if (!isClear(data, xs[i], ys[j], need, roadHalf)) return false;
      }
    }
    return true;
  }

  function tangentAt(pts, i) {
    const a = pts[Math.max(0, i - 2)];
    const b = pts[Math.min(pts.length - 1, i + 2)];
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
  }

  // 折线在给定横向偏移处的采样（正方向 = 行进方向左侧法线 (-ty, tx)）。
  function offsetLine(pts, offFn, step, from, to) {
    const out = [];
    const st = step || 2;
    const a = from == null ? 0 : from, b = to == null ? pts.length - 1 : to;
    for (let i = a; i <= b; i += st) {
      const t = tangentAt(pts, i);
      const off = typeof offFn === 'function' ? offFn(i) : offFn;
      out.push([pts[i].x - t.y * off, pts[i].y + t.x * off]);
    }
    return out;
  }

  /* ====================================================================== */
  /*  3. 通用小手绘（全部原生 Canvas 2D + A 导出辅助）                         */
  /* ====================================================================== */

  function drawGrassTuft(ctx, x, y, s, warm, gold) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const dx = (i - 2) * 3.0;
      const h = 7 + ((i * 7) % 5) + (i % 2) * 3.2;
      ctx.beginPath();
      ctx.moveTo(dx, 0);
      ctx.quadraticCurveTo(dx * 1.25 + (i - 2) * 0.8, -h * 0.55, dx * 1.7 + (i - 2) * 2.0, -h);
      ctx.strokeStyle = gold ? 'rgba(216,190,102,.8)' : (warm ? 'rgba(180,202,112,.78)' : 'rgba(64,108,56,.76)');
      ctx.lineWidth = 1.65;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRock(ctx, x, y, s, seed, tone) {
    const rand = rng(seed * 31 + 11);
    const n = 7;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1)) * Math.PI;
      const rx = 13 + rand() * 6;
      const ry = 9 + rand() * 5;
      pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
    }
    pts.push([15, 2]);
    pts.push([-15, 2]);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 3, 2.5, 18, 5.5, 'rgba(17,29,17,.24)');
    poly(ctx, pts, true);
    ctx.fillStyle = tone || (seed % 3 === 0 ? '#a8a488' : (seed % 3 === 1 ? '#989e88' : '#b3ae94'));
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.quadraticCurveTo(-3, -12, 7, -9);
    ctx.strokeStyle = 'rgba(238,238,212,.5)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    fillEllipse(ctx, 5, -3.5, 6.2, 2.8, 'rgba(108,148,80,.74)', null, 0, -0.25);
    fillEllipse(ctx, -8, 0.2, 4.2, 2.1, 'rgba(96,136,70,.62)');
    ctx.restore();
  }

  function drawWildflower(ctx, x, y, color, s, seed) {
    const rand = rng((seed || 1) * 17 + 5);
    const lean = (rand() - 0.5) * 0.42;
    const hgt = 10 + rand() * 7;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 1, 1, 6.4, 2.3, 'rgba(18,34,18,.2)');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 8, -hgt * 0.55, lean * 13, -hgt);
    ctx.strokeStyle = '#3c6c37';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.stroke();
    leaf(ctx, lean * 7, -hgt * 0.42, 8, 3.1, -0.55 + lean, '#5c9145', 'rgba(38,58,29,.5)', 1.1, null);
    leaf(ctx, lean * 8, -hgt * 0.5, 7, 2.7, 2.55 + lean, '#62994a', 'rgba(38,58,29,.5)', 1.1, null);
    const fx = lean * 13, fy = -hgt;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + rand() * 0.25;
      fillEllipse(ctx, fx + Math.cos(a) * 3.0, fy + Math.sin(a) * 3.0, 2.9, 2.0, color, 'rgba(60,40,24,.5)', 0.9, a);
    }
    fillEllipse(ctx, fx, fy, 1.9, 1.9, '#f8d257', 'rgba(74,44,24,.7)', 0.9);
    ctx.restore();
  }

  // 小雏菊（白瓣黄芯），比野花更矮更密，用来铺花带。
  function drawDaisy(ctx, x, y, s, seed, tint) {
    const rand = rng((seed || 1) * 29 + 3);
    const hgt = 7 + rand() * 5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(1.2, -hgt * 0.6, (rand() - 0.5) * 3, -hgt);
    ctx.strokeStyle = '#4c7a3c';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + rand() * 0.2;
      fillEllipse(ctx, Math.cos(a) * 2.6, -hgt + Math.sin(a) * 2.1, 2.2, 1.25, tint || '#fff7e2', 'rgba(84,62,42,.42)', 0.7, a);
    }
    fillEllipse(ctx, 0, -hgt, 1.7, 1.6, '#f7c948', 'rgba(88,54,24,.6)', 0.8);
    ctx.restore();
  }

  function drawTulip(ctx, x, y, color, s, seed) {
    const rand = rng((seed || 1) * 13 + 7);
    const hgt = 15 + rand() * 4;
    const lean = (rand() - 0.5) * 0.25;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    fillEllipse(ctx, 1, 1, 5.6, 2.2, 'rgba(17,33,18,.2)');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-1.5, -hgt * 0.5, 0, -hgt);
    ctx.strokeStyle = '#3f7036';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.stroke();
    leaf(ctx, 0.5, -3, 13, 4.2, -1.95, '#5f9645', 'rgba(36,56,28,.55)', 1.1, null);
    leaf(ctx, 0, -4, 13, 4.2, 0.15, '#6ca24b', 'rgba(36,56,28,.55)', 1.1, null);
    // cup of three petals
    const hy = -hgt;
    fillEllipse(ctx, -3.4, hy - 3, 3.4, 5.6, color, 'rgba(66,40,28,.62)', 1.2, -0.25);
    fillEllipse(ctx, 3.4, hy - 3, 3.4, 5.6, color, 'rgba(66,40,28,.62)', 1.2, 0.25);
    fillEllipse(ctx, 0, hy - 3.8, 4.0, 6.2, color, 'rgba(66,40,28,.62)', 1.2, 0);
    fillEllipse(ctx, -1.2, hy - 5.4, 1.3, 2.0, 'rgba(255,248,226,.38)', null, 0, -0.3);
    ctx.restore();
  }

  /* ====================================================================== */
  /*  4. 草地底与草甸散点                                                     */
  /* ====================================================================== */

  function drawGrassTexture(ctx, seed) {
    const rand = rng(seed);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 1180; i++) {
      const x = 6 + rand() * (W - 12);
      const y = 72 + rand() * 562;
      const len = 2.4 + rand() * 5.6;
      const lean = (rand() - 0.5) * 5.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lean * 0.3, y - len * 0.5, x + lean, y - len);
      const r = rand();
      ctx.strokeStyle = r > 0.62 ? 'rgba(60,96,48,.27)' : (r > 0.24 ? 'rgba(216,230,152,.27)' : 'rgba(241,215,130,.27)');
      ctx.lineWidth = r > 0.74 ? 1.35 : 0.95;
      ctx.stroke();
    }
    for (let i = 0; i < 150; i++) {
      const x = 12 + rand() * (W - 24), y = 78 + rand() * 550;
      drawGrassTuft(ctx, x, y, 0.48 + rand() * 0.46, rand() > 0.55, rand() > 0.84);
    }
    ctx.restore();
  }

  function drawGround(ctx) {
    // 暖色草甸底色（与第一关同一族绿色，但更偏金绿、更暖）
    const g = ctx.createLinearGradient(0, 30, 150, H);
    g.addColorStop(0, '#a9bc74');
    g.addColorStop(0.32, '#99b26c');
    g.addColorStop(0.66, '#8aa463');
    g.addColorStop(1, '#7a9557');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 左上暖阳
    const sun = ctx.createRadialGradient(240, 105, 20, 240, 105, 920);
    sun.addColorStop(0, 'rgba(255,244,186,.46)');
    sun.addColorStop(0.38, 'rgba(252,234,167,.19)');
    sun.addColorStop(1, 'rgba(28,50,30,.15)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    // 大块柔和的光斑 / 深草 / 金草
    const patches = [
      [120, 132, 200, 62, 'rgba(240,223,142,.20)', -0.1],
      [520, 88, 235, 42, 'rgba(246,226,148,.20)', 0.04],
      [930, 124, 250, 58, 'rgba(240,216,134,.22)', 0.05],
      [238, 330, 140, 58, 'rgba(50,88,52,.13)', -0.2],
      [880, 528, 190, 46, 'rgba(243,223,150,.16)', 0.02],
      [640, 624, 280, 32, 'rgba(48,82,44,.12)', 0],
      [428, 488, 150, 40, 'rgba(247,227,152,.12)', 0.1],
      [1140, 334, 88, 64, 'rgba(242,222,146,.18)', 0.08],
      [62, 562, 118, 48, 'rgba(50,86,48,.12)', 0.1],
      [1010, 562, 150, 42, 'rgba(52,86,46,.12)', 0.02],
      [760, 580, 180, 36, 'rgba(250,230,152,.13)', 0],
      [330, 585, 150, 30, 'rgba(250,230,152,.12)', 0]
    ];
    for (let i = 0; i < patches.length; i++) {
      const p = patches[i];
      fillEllipse(ctx, p[0], p[1], p[2], p[3], p[4], null, 0, p[5]);
    }

    drawGrassTexture(ctx, 0x51A7E);
  }

  // 在装饰之前撒下的草地野花 / 草簇 / 小石头；之后绘制的建筑、田块会自然盖住压到的部分。
  function drawMeadowScatter(ctx, data) {
    const rand = rng(0x5CA77E);
    const clumps = [
      [64, 312, '#ffe08a'], [44, 446, '#ffd0df'], [102, 336, '#fff3cc'], [132, 540, '#ffd0df'],
      [318, 536, '#ffe08a'], [372, 632, '#d8c7ff'], [412, 540, '#fff3cc'], [540, 634, '#ffcf7a'],
      [578, 540, '#fff3cc'], [800, 540, '#ffd0df'], [812, 634, '#ffe08a'], [940, 534, '#d8c7ff'],
      [1008, 540, '#fff3cc'], [1052, 528, '#ffd0df'], [1092, 574, '#ffe08a'], [1244, 570, '#ffd0df'],
      [1244, 638, '#ffe08a'], [438, 246, '#fff3cc'], [478, 250, '#ffd0df'], [524, 222, '#ffe08a'],
      [588, 234, '#fff3cc'], [768, 188, '#ffd0df'], [118, 330, '#ffe08a'], [1108, 272, '#fff3cc'],
      [1130, 420, '#ffd0df'], [66, 634, '#ffd0df'], [228, 538, '#fff3cc'], [860, 638, '#ffd0df'],
      [1044, 536, '#ffcf7a'], [1148, 588, '#fff3cc'], [390, 640, '#ffd0df'], [702, 638, '#ffe08a']
    ];
    for (let c = 0; c < clumps.length; c++) {
      const cl = clumps[c];
      const n = 4 + Math.floor(rand() * 4);
      for (let k = 0; k < n; k++) {
        const x = cl[0] + (rand() - 0.5) * 34;
        const y = cl[1] + (rand() - 0.5) * 22;
        if (!isClear(data, x, y, 5, 34)) continue;
        if (rand() < 0.34) drawDaisy(ctx, x, y, 0.78 + rand() * 0.32, c * 31 + k);
        else drawWildflower(ctx, x, y, rand() < 0.8 ? cl[2] : '#fff3cc', 0.68 + rand() * 0.32, c * 37 + k + 3);
      }
    }
    // 零散草簇
    for (let i = 0; i < 150; i++) {
      const x = 16 + rand() * (W - 32);
      const y = 84 + rand() * 540;
      if (!isClear(data, x, y, 3, 34)) continue;
      drawGrassTuft(ctx, x, y, 0.56 + rand() * 0.45, rand() > 0.5, rand() > 0.88);
    }
    // 零星小石头
    let placed = 0;
    for (let i = 0; i < 70 && placed < 14; i++) {
      const x = 30 + rand() * (W - 60);
      const y = 100 + rand() * 510;
      if (!isClear(data, x, y, 12, 36)) continue;
      drawRock(ctx, x, y, 0.42 + rand() * 0.3, 300 + i, rand() > 0.5 ? '#aaa58e' : '#b6b096');
      placed++;
    }
  }

  /* ====================================================================== */
  /*  5. 道路：完全按 D.PATHS 采样点绘制                                       */
  /* ====================================================================== */

  function drawRoad(ctx, path, seen) {
    const pts = path.pts;
    if (!pts || pts.length < 2) return;
    const pathSeed = path.id ? path.id.charCodeAt(0) : 65;

    function strokeIt(oy, lw, color, alpha) {
      ctx.save();
      ctx.translate(0, oy || 0);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineWidth = lw;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (alpha != null) ctx.globalAlpha = alpha;
      ctx.stroke();
      ctx.restore();
    }

    // 路肩 → 深土边 → 棕土 → 亮土面 → 受光带（总宽约 55，主体 44~50）
    strokeIt(6, 62, 'rgba(28,42,23,.24)', 1);
    strokeIt(1.5, 58, 'rgba(66,76,40,.26)', 1);        // 草被压出的软边
    strokeIt(0, 55, '#8a6845', 1);
    strokeIt(0, 50, '#b18b5d', 1);
    strokeIt(0, 44, '#ceb07f', 1);
    strokeIt(-1.4, 26, 'rgba(246,229,185,.36)', 1);
    strokeIt(0, 8, 'rgba(138,106,68,.10)', 1);

    // 两道车辙：沿道路法线偏移，略带起伏；在路口会自然交错
    const ruts = [-12.2, 12.2];
    for (let ri = 0; ri < ruts.length; ri++) {
      const base = ruts[ri];
      const line = [];
      for (let i = 5; i < pts.length - 5; i += 2) {
        const t = tangentAt(pts, i);
        const off = base + Math.sin(i * 0.21 + pathSeed + ri * 1.7) * 1.3;
        line.push([pts[i].x - t.y * off, pts[i].y + t.x * off]);
      }
      strokePath(ctx, line, 2.5, 'rgba(112,82,52,.23)');
      const hl = line.map(function (p) { return [p[0], p[1] - 1.7]; });
      strokePath(ctx, hl, 1.15, 'rgba(255,241,203,.15)');
    }

    const rnd = rng(9000 + pathSeed * 733);

    // 土面小碎石 / 草屑 / 车辙里的浅色尘土
    for (let i = 0; i < 120; i++) {
      const idx = 4 + Math.floor(rnd() * (pts.length - 8));
      const p = pts[idx];
      const t = tangentAt(pts, idx);
      const nx = -t.y, ny = t.x;
      const off = (rnd() * 2 - 1) * 18.5;
      const px = p.x + nx * off + (rnd() - 0.5) * 4;
      const py = p.y + ny * off + (rnd() - 0.5) * 4;
      const col = rnd() > 0.42 ? 'rgba(111,82,55,.16)' : 'rgba(250,232,194,.25)';
      fillEllipse(ctx, px, py, 1.0 + rnd() * 2.5, 0.75 + rnd() * 1.4, col, null, 0, rnd() * 3);
    }
    // 细裂纹
    for (let c = 0; c < 9; c++) {
      const idx = 14 + Math.floor(rnd() * (pts.length - 28));
      const p = pts[idx];
      const t = tangentAt(pts, idx);
      const nx = -t.y, ny = t.x;
      ctx.save();
      ctx.translate(p.x + nx * (rnd() - 0.5) * 23, p.y + ny * (rnd() - 0.5) * 23);
      ctx.rotate(Math.atan2(t.y, t.x) + (rnd() - 0.5) * 1.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(5 + rnd() * 6, 1.5 + rnd() * 3);
      ctx.lineTo(11 + rnd() * 6, 0.8 + rnd() * 3.5);
      ctx.strokeStyle = 'rgba(91,67,43,.26)';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }
    // 散落的麦秸 / 草叶 / 花瓣
    for (let s = 0; s < 30; s++) {
      const idx = 6 + Math.floor(rnd() * (pts.length - 12));
      const p = pts[idx];
      const t = tangentAt(pts, idx);
      const nx = -t.y, ny = t.x;
      const off = (rnd() * 2 - 1) * 19;
      const px = p.x + nx * off, py = p.y + ny * off;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.atan2(t.y, t.x) + (rnd() - 0.5) * 1.8);
      if (s % 3 === 0) {
        fillEllipse(ctx, 0, 0, 2.6 + rnd() * 1.6, 1.5, rnd() > 0.5 ? 'rgba(255,214,224,.55)' : 'rgba(255,246,222,.5)', 'rgba(130,90,62,.25)', 0.7, 0);
      } else {
        ctx.beginPath();
        ctx.moveTo(-2.5 - rnd() * 2, 0);
        ctx.lineTo(3 + rnd() * 3, (rnd() - 0.5) * 2.5);
        ctx.strokeStyle = s % 3 === 1 ? 'rgba(235,200,116,.58)' : 'rgba(120,99,52,.4)';
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    // 路缘：小石头 + 草簇 + 偶尔的小野花（重叠路段用 seen 去重）
    for (let idx = 8; idx < pts.length - 8; idx += 5) {
      const p = pts[idx];
      const key = Math.round(p.x / 7) + '_' + Math.round(p.y / 7);
      if (seen.has(key)) continue;
      seen.add(key);
      const t = tangentAt(pts, idx);
      const nx = -t.y, ny = t.x;
      for (let side = -1; side <= 1; side += 2) {
        if (rnd() < 0.6) {
          const off = 30.5 + rnd() * 5;
          const sx = p.x + nx * off * side;
          const sy = p.y + ny * off * side;
          const rr = 2.0 + rnd() * 2.4;
          fillEllipse(ctx, sx, sy + 1.2, rr + 1.2, rr * 0.55 + 0.7, 'rgba(24,38,24,.2)', null, 0, 0);
          fillEllipse(ctx, sx, sy, rr, rr * 0.62, rnd() > 0.5 ? '#bfb79a' : '#aaa990', 'rgba(67,58,43,.58)', 1.2, rnd());
          fillEllipse(ctx, sx - rr * 0.2, sy - rr * 0.25, rr * 0.42, rr * 0.22, 'rgba(247,244,214,.52)', null, 0, 0);
        }
        if (rnd() < 0.86) {
          const off = 34 + rnd() * 7.5;
          const gx = p.x + nx * off * side;
          const gy = p.y + ny * off * side;
          drawGrassTuft(ctx, gx, gy, 0.62 + rnd() * 0.5, rnd() > 0.45, rnd() > 0.86);
        }
        if (rnd() < 0.17) {
          const off = 37 + rnd() * 6;
          const fx = p.x + nx * off * side;
          const fy = p.y + ny * off * side;
          const cols = ['#fff6dc', '#ffd45a', '#ffd0df', '#e6d4ff', '#ffb778'];
          if (rnd() < 0.45) drawDaisy(ctx, fx, fy, 0.7 + rnd() * 0.3, Math.floor(rnd() * 999));
          else drawWildflower(ctx, fx, fy, cols[Math.floor(rnd() * cols.length)], 0.66 + rnd() * 0.3, Math.floor(rnd() * 999));
        }
      }
    }
  }

  function drawRoads(ctx, data) {
    const seen = new Set();
    for (let k = 0; k < data.routeIds.length; k++) {
      const id = data.routeIds[k];
      const path = data.P[id];
      if (path && path.pts) drawRoad(ctx, path, seen);
    }
    // 路口：一层浅沙色晕染 + 少量卵石/草屑，让 E/W 两处交汇更自然醒目（不覆盖、不另画直线）
    for (let j = 0; j < data.junctions.length; j++) {
      const jn = data.junctions[j];
      const x = jn.x != null ? jn.x : jn[0];
      const y = jn.y != null ? jn.y : jn[1];
      fillEllipse(ctx, x + 1, y + 1.5, 47, 38, 'rgba(230,205,158,.28)', null, 0, j === 0 ? 0.18 : -0.12);
      fillEllipse(ctx, x - 2, y - 2, 31, 24, 'rgba(247,230,191,.20)', null, 0, j === 0 ? 0.18 : -0.12);
      const rr = rng(7331 + j * 97);
      for (let i = 0; i < 12; i++) {
        const a = rr() * TAU, rad = 10 + rr() * 24;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.8;
        const pr = 1.2 + rr() * 1.8;
        fillEllipse(ctx, px, py, pr, pr * 0.62, rr() > 0.5 ? 'rgba(112,84,55,.26)' : 'rgba(255,240,204,.4)', null, 0, rr() * 2);
      }
      for (let i = 0; i < 7; i++) {
        const a = rr() * TAU, rad = 30 + rr() * 12;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.75;
        if (isClear(data, px, py, 4, 0)) drawGrassTuft(ctx, px, py, 0.7 + rr() * 0.35, rr() > 0.4, false);
      }
    }
  }

  /* ====================================================================== */
  /*  6. 主要玩法圆形：卷心菜农田 / 蓝家 / 粉出怪口 / 场景塔徽 / 苗圃底座       */
  /* ====================================================================== */

  /* ---------- 6.1 装饰小件：星芒 / 莲花 / 玫瑰 / 芦苇 ---------- */

  function drawSparkle(ctx, x, y, r, alpha, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
    ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
    ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
    ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawLotus(ctx, x, y, s, variant) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const cols = variant ? ['#ffe1ee', '#ffb5d2', '#fff0f6'] : ['#fff6e6', '#ffe2c4', '#fffaf0'];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + (variant ? 0.3 : 0.05);
      fillEllipse(ctx, Math.cos(a) * 4.2, Math.sin(a) * 2.7, 4.7, 2.5, cols[i % 3], 'rgba(92,54,62,.62)', 1.05, a);
    }
    fillEllipse(ctx, 0, 0.5, 2.6, 2.1, '#f7c94d', 'rgba(86,54,24,.74)', 1.0);
    fillEllipse(ctx, -0.7, -0.2, 0.9, 0.8, 'rgba(255,249,205,.9)');
    ctx.restore();
  }

  function drawRose(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    fillEllipse(ctx, 0.8, 1.0, r * 1.16, r * 0.92, 'rgba(52,24,34,.25)');
    fillEllipse(ctx, 0, 0, r, r * 0.86, color, 'rgba(106,46,70,.72)', 1.2);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0.4, 4.4);
    ctx.strokeStyle = 'rgba(255,248,250,.62)';
    ctx.lineWidth = Math.max(0.9, r * 0.28);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.4, 0.2, r * 0.28, Math.PI * 0.6, Math.PI * 2.3);
    ctx.strokeStyle = 'rgba(122,52,80,.55)';
    ctx.lineWidth = Math.max(0.8, r * 0.22);
    ctx.stroke();
    fillEllipse(ctx, -r * 0.42, -r * 0.44, r * 0.3, r * 0.2, 'rgba(255,250,250,.55)', null, 0, -0.5);
    ctx.restore();
  }

  function drawReedClump(ctx, x, y, s, seed) {
    const rand = rng((seed || 1) * 23 + 5);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 1, 1, 11, 3.2, 'rgba(18,34,20,.24)');
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = (i - 2) * 3.2;
      const h = 20 + rand() * 15;
      const bend = (rand() - 0.5) * 12;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.quadraticCurveTo(bx + bend * 0.3, -h * 0.55, bx + bend, -h);
      ctx.strokeStyle = i % 2 ? '#3f6b39' : '#568446';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      if (i === 1 || i === 3) {
        fillEllipse(ctx, bx + bend * 0.86, -h * 0.86, 2.8, 6.2, i === 1 ? '#7d5638' : '#8a6040', 'rgba(58,38,24,.8)', 1.3, bend * 0.02);
        fillEllipse(ctx, bx + bend * 0.86 - 0.8, -h * 0.86 - 1.5, 1.0, 2.4, 'rgba(224,190,138,.5)', null, 0, 0);
      }
    }
    // 岸边鸢尾：两三朵蓝紫色小花
    for (let k = 0; k < 3; k++) {
      const fx = -8 + k * 8 + (rand() - 0.5) * 2;
      const fy = -13 - rand() * 7;
      fillEllipse(ctx, fx - 2.4, fy, 2.8, 1.8, '#a696e2', 'rgba(56,42,92,.6)', 0.8, -0.5);
      fillEllipse(ctx, fx + 2.4, fy, 2.8, 1.8, '#9584d8', 'rgba(56,42,92,.6)', 0.8, 0.5);
      fillEllipse(ctx, fx, fy - 1.8, 2.0, 3.0, '#c3b6f2', 'rgba(56,42,92,.6)', 0.8, 0);
      fillEllipse(ctx, fx, fy - 0.4, 1.2, 1.0, '#ffe08a', null, 0, 0);
    }
    ctx.restore();
  }

  /* ---------- 6.2 卷心菜（农田 / 菜畦共用） ---------- */

  const CABBAGE_TONES = {
    green: { dark: '#3d6a33', mid: '#69a04a', light: '#98c968', hi: '#d2eda2', edge: '#2c4a24' },
    lime: { dark: '#4f7c36', mid: '#82b352', light: '#b3d878', hi: '#e6f6b8', edge: '#35522a' },
    jade: { dark: '#2f6350', mid: '#58977a', light: '#86be99', hi: '#c7e8cb', edge: '#224537' },
    purple: { dark: '#4f3a6b', mid: '#8262a5', light: '#ac8ac9', hi: '#e0ccf1', edge: '#31233f' },
    rose: { dark: '#6c3f5e', mid: '#a2608f', light: '#c989b1', hi: '#edc7dc', edge: '#42253c' }
  };

  function drawCabbage(ctx, cx, cy, r, seed, tone) {
    const pal = CABBAGE_TONES[tone || 'green'] || CABBAGE_TONES.green;
    const rand = rng((seed || 1) * 41 + 9);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rand() - 0.5) * 0.6);
    fillEllipse(ctx, 1.5, r * 0.62, r * 1.02, r * 0.36, 'rgba(22,34,16,.3)');
    // 外圈舒展的叶片
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.22;
      const px = Math.cos(a) * r * 0.62, py = Math.sin(a) * r * 0.46;
      fillEllipse(ctx, px, py, r * 0.58, r * 0.40, i % 2 ? pal.mid : pal.light, pal.edge, Math.max(1.05, r * 0.16), a);
      ctx.beginPath();
      ctx.moveTo(px * 0.45, py * 0.45);
      ctx.lineTo(px * 1.04, py * 1.04);
      ctx.strokeStyle = i % 2 ? 'rgba(236,248,202,.3)' : 'rgba(48,76,40,.3)';
      ctx.lineWidth = Math.max(0.8, r * 0.1);
      ctx.stroke();
    }
    // 包合的菜球
    ellipse(ctx, 0, -r * 0.04, r * 0.74, r * 0.66);
    const g = ctx.createRadialGradient(-r * 0.28, -r * 0.34, r * 0.06, 0, 0, r * 0.95);
    g.addColorStop(0, pal.hi);
    g.addColorStop(0.42, pal.light);
    g.addColorStop(0.78, pal.mid);
    g.addColorStop(1, pal.dark);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = pal.edge;
    ctx.lineWidth = Math.max(1.15, r * 0.17);
    ctx.stroke();
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(r * 0.06, -r * 0.02, r * (0.32 + k * 0.13), r * (0.26 + k * 0.11), 0.35, Math.PI * 0.86, Math.PI * 1.9 - k * 0.35);
      ctx.strokeStyle = k % 2 ? 'rgba(44,74,36,.45)' : 'rgba(240,252,206,.5)';
      ctx.lineWidth = Math.max(0.95, r * 0.11);
      ctx.stroke();
    }
    fillEllipse(ctx, -r * 0.26, -r * 0.34, r * 0.24, r * 0.15, 'rgba(255,255,232,.56)', null, 0, -0.5);
    fillEllipse(ctx, -r * 0.2, -r * 0.42, r * 0.1, r * 0.07, 'rgba(255,255,245,.82)', null, 0, -0.5);
    ctx.restore();
  }

  // 小菜苗：两片嫩叶 + 短茎
  function drawSprout(ctx, x, y, s, seed) {
    const rand = rng((seed || 1) * 11 + 3);
    const lean = (rand() - 0.5) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 0.4, -3.4, lean, -6.2);
    ctx.strokeStyle = '#4d7f3c';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    leaf(ctx, lean, -6, 6.6, 2.9, -2.55, '#8dc568', '#35542a', 1.05, null);
    leaf(ctx, lean, -6, 6.4, 2.7, -0.6, '#7cb85a', '#35542a', 1.05, null);
    ctx.restore();
  }

  /* ---------- 6.3 红色卷心菜农田 ---------- */

  function drawCabbageField(ctx, field, index) {
    const f = field || FALLBACK_META.field;
    const cx = f.x, cy = f.y;
    const rx = Math.max(58, f.rx) + 5;   // 67
    const ry = Math.max(48, f.ry) + 5;   // 57
    ctx.save();
    ctx.translate(cx, cy);

    // 暖红柔光 + 地面阴影
    glowDot(ctx, 0, -2, 96, 'rgba(255,146,96,.5)', 0.3);
    fillEllipse(ctx, 5, 10, rx + 7, ry + 5, 'rgba(28,24,14,.3)');

    // 外围稻草/麦秸镶边
    const er = rng(0xF1E1D);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU + 0.05;
      const px = Math.cos(a) * (rx - 0.5), py = Math.sin(a) * (ry - 0.5);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + 1.35 + (er() - 0.5) * 0.5);
      ctx.beginPath();
      ctx.moveTo(-4.5, 0);
      ctx.lineTo(4.5 + er() * 2.5, (er() - 0.5) * 2.4);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(228,193,108,.86)' : (i % 3 === 1 ? 'rgba(196,154,76,.8)' : 'rgba(244,215,140,.82)');
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 红棕色田块外沿
    ellipse(ctx, 0, 0, rx, ry);
    ctx.fillStyle = '#8f3f2d';
    ctx.fill();
    ctx.strokeStyle = '#47231a';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // 外沿土块起伏
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU + 0.12;
      const px = Math.cos(a) * (rx - 2.2), py = Math.sin(a) * (ry - 2.2);
      fillEllipse(ctx, px, py, 5.2 + (i % 3) * 0.8, 3.2 + (i % 2) * 0.5, i % 2 ? 'rgba(188,88,58,.66)' : 'rgba(118,52,36,.62)', null, 0, a + Math.PI / 2);
    }

    // 红土渐变
    ellipse(ctx, 0, -0.5, rx - 5, ry - 5);
    const sg = ctx.createRadialGradient(-rx * 0.34, -ry * 0.36, 3, 0, 0, rx * 1.08);
    sg.addColorStop(0, '#ca6a49');
    sg.addColorStop(0.36, '#b7563c');
    sg.addColorStop(0.7, '#9c4332');
    sg.addColorStop(1, '#7c3024');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = '#5a281d';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 一圈圈田垄（断开的弧，手绘感）
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -0.5, rx - 5, ry - 5, 0, 0, TAU);
    ctx.clip();
    const rings = [0.9, 0.72, 0.54, 0.36];
    for (let ri = 0; ri < rings.length; ri++) {
      const s = rings[ri];
      for (let k = 0; k < 4; k++) {
        const a0 = k * (TAU / 4) + 0.12 + ri * 0.22;
        const a1 = a0 + TAU / 4 - 0.26;
        ctx.beginPath();
        ctx.ellipse(0, -1.2, (rx - 5) * s, (ry - 5) * s, 0, a0, a1);
        ctx.strokeStyle = 'rgba(232,148,104,.52)';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 1.4, (rx - 5) * s, (ry - 5) * s, 0, a0 + 0.04, a1 - 0.05);
        ctx.strokeStyle = 'rgba(92,38,27,.46)';
        ctx.lineWidth = 2.1;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 卷心菜：外圈小紫甘蓝/绿苗 → 中圈 → 内圈 → 中心大菜球（由后往前）
    const outer = 14;
    for (let i = 0; i < outer; i++) {
      const a = (i / outer) * TAU + 0.08;
      const px = Math.cos(a) * rx * 0.78, py = Math.sin(a) * ry * 0.78 - 1;
      const tones = ['purple', 'green', 'rose', 'lime'];
      drawCabbage(ctx, px, py, 5.9 + (i % 2) * 0.5, 300 + i, tones[i % tones.length]);
    }
    const mid = 10;
    for (let i = 0; i < mid; i++) {
      const a = (i / mid) * TAU + 0.28;
      const px = Math.cos(a) * rx * 0.535, py = Math.sin(a) * ry * 0.535 - 2;
      drawCabbage(ctx, px, py, 8.6 + (i % 3) * 0.4, 200 + i, i % 3 === 0 ? 'green' : (i % 3 === 1 ? 'lime' : 'jade'));
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.55;
      const px = Math.cos(a) * rx * 0.29, py = Math.sin(a) * ry * 0.29 - 2;
      drawCabbage(ctx, px, py, 8.1 + (i % 2) * 0.5, 100 + i, i % 2 ? 'lime' : 'green');
    }
    drawCabbage(ctx, 0, -2, 12.4, 77, 'lime');

    // 缝隙里的嫩苗与小石子
    for (let i = 0; i < 6; i++) {
      const a = i * 1.07 + 0.5;
      drawSprout(ctx, Math.cos(a) * rx * 0.65, Math.sin(a) * ry * 0.65 + 2, 0.92, 520 + i);
    }
    fillEllipse(ctx, -rx * 0.4, ry * 0.66, 2.6, 1.7, 'rgba(210,178,150,.7)', 'rgba(84,58,40,.55)', 0.8, 0.3);
    fillEllipse(ctx, rx * 0.44, -ry * 0.6, 2.2, 1.5, 'rgba(214,182,152,.66)', 'rgba(84,58,40,.55)', 0.8, -0.3);

    // 顶缘一点高光
    ctx.beginPath();
    ctx.ellipse(0, -0.5, rx - 8.5, ry - 8.5, 0, Math.PI * 1.08, Math.PI * 1.45);
    ctx.strokeStyle = 'rgba(255,220,190,.34)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- 6.4 蓝色的“家”：发光水塘 / 圆瓦屋顶式基地 ---------- */

  function drawHomeBase(ctx, x, y, idx) {
    ctx.save();
    ctx.translate(x, y);

    // 蓝色柔光 + 影子
    glowDot(ctx, 0, -2, 100, 'rgba(118,214,255,.6)', 0.46);
    fillEllipse(ctx, 5, 11, 68, 49, 'rgba(18,36,26,.28)');

    // 草苔外圈
    ellipse(ctx, 0, 1, 62, 55);
    ctx.fillStyle = '#7f9a62';
    ctx.fill();
    ctx.strokeStyle = '#465438';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // 外沿一圈浅色圆石
    const stoneCols = ['#cfd3c0', '#bcc5b2', '#dcd9c1', '#b0bcab'];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + 0.09;
      const sx = Math.cos(a) * 56.5, sy = Math.sin(a) * 49.5;
      const w = 8.0 + (i % 3) * 1.15, h = 5.2 + (i % 2) * 0.85;
      fillEllipse(ctx, sx + 0.8, sy + 1.8, w + 0.8, h + 0.6, 'rgba(24,32,22,.3)', null, 0, a + Math.PI / 2);
      fillEllipse(ctx, sx, sy, w, h, stoneCols[i % 4], '#3e4638', 1.95, a + Math.PI / 2);
      fillEllipse(ctx, sx - 1.3, sy - 1.7, w * 0.5, h * 0.27, 'rgba(251,251,231,.5)', null, 0, a + Math.PI / 2);
      if (i % 5 === 2) fillEllipse(ctx, sx + 2.2, sy - 0.4, 4.0, 1.9, 'rgba(112,152,88,.8)', null, 0, a + Math.PI / 2);
    }

    // 内岸草沿
    fillEllipse(ctx, 0, 0, 48.5, 43, '#6f855e', '#3c4834', 2.2);

    // 水面
    ellipse(ctx, 0, 0, 45.6, 40.2);
    const wg = ctx.createRadialGradient(-15, -15, 2, -2, 0, 55);
    wg.addColorStop(0, '#dbf9f9');
    wg.addColorStop(0.22, '#9ae5ef');
    wg.addColorStop(0.48, '#5fbfd8');
    wg.addColorStop(0.76, '#3a90ad');
    wg.addColorStop(1, '#2a6c89');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = '#254c5e';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // 水面里的“圆瓦”鱼鳞纹 + 涟漪
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 45.6, 40.2, 0, 0, TAU);
    ctx.clip();
    for (let ring = 0; ring < 2; ring++) {
      const rr = ring === 0 ? 0.93 : 0.77;
      const n = ring === 0 ? 22 : 18;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + ring * 0.16;
        ctx.beginPath();
        ctx.ellipse(0, 0, 45.6 * rr, 40.2 * rr, 0, a0, a0 + (TAU / n) * 0.82);
        ctx.strokeStyle = ring === 0 ? 'rgba(28,86,110,.44)' : 'rgba(216,248,251,.42)';
        ctx.lineWidth = ring === 0 ? 3.1 : 2.3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 44.4, 39.0, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(20,62,84,.4)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // 中心泉眼 + 旋转水纹
    glowDot(ctx, -2, -3, 30, 'rgba(236,255,255,.92)', 0.82);
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(-1, -1, 9 + k * 6.5, 8 + k * 5.6, 0.4 - k * 0.45, Math.PI * 0.1 + k, Math.PI * 1.35 + k);
      ctx.strokeStyle = k === 0 ? 'rgba(255,255,255,.82)' : 'rgba(228,252,255,.5)';
      ctx.lineWidth = 2.6 - k * 0.4;
      ctx.stroke();
    }
    ctx.restore();

    // 睡莲叶
    const pads = [[-25, 11, 8.2, 0.14], [21, 18, 6.4, -0.3], [-6, 26, 5.2, 0.5], [29, -9, 4.8, 0.2]];
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.rotate(p[3]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, p[2], 0.36, TAU - 0.32);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? '#5fa450' : '#6eb35a';
      ctx.fill();
      ctx.strokeStyle = '#274a26';
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(p[2] * 0.78, -p[2] * 0.22);
      ctx.strokeStyle = 'rgba(30,66,34,.6)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }
    drawLotus(ctx, -24, 8, 0.9, 0);
    drawLotus(ctx, 22, 16, 0.66, 1);

    // 水面星芒
    drawSparkle(ctx, -15, -17, 4.6, 0.88, 0.4);
    drawSparkle(ctx, 13, -8, 3.2, 0.76, 0.1);
    drawSparkle(ctx, 6, 14, 2.4, 0.62, 0.9);

    // 岸边芦苇 / 鸢尾
    drawReedClump(ctx, -53, 33, 0.82, 0x121 + idx);
    drawReedClump(ctx, 46, 44, 0.6, 0x231 + idx);

    ctx.restore();
  }

  /* ---------- 6.5 粉色的“出怪点”：花圃 / 传送田口 ---------- */

  function drawSpawnBase(ctx, x, y, idx) {
    ctx.save();
    ctx.translate(x, y);

    glowDot(ctx, 0, -2, 102, 'rgba(255,148,198,.62)', 0.5);
    fillEllipse(ctx, 5, 11, 68, 49, 'rgba(46,20,34,.26)');

    // 后层绿叶
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.12;
      leaf(ctx, Math.cos(a) * 47, Math.sin(a) * 42, 19, 7.2, a, i % 2 ? '#6ea158' : '#5a904c', '#334b2b', 1.8, null);
    }

    // 外圈花瓣 18 片
    const petalCols = ['#ffccd9', '#f9a8c4', '#ffdbe6', '#f391b3'];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + 0.05;
      const px = Math.cos(a) * 50.5, py = Math.sin(a) * 45.4;
      fillEllipse(ctx, px + 1, py + 1.6, 11.8, 8.3, 'rgba(64,26,42,.25)', null, 0, a);
      fillEllipse(ctx, px, py, 11.6, 8.0, petalCols[i % petalCols.length], '#7a3c52', 1.95, a);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 44.5, Math.sin(a) * 40.0);
      ctx.lineTo(Math.cos(a) * 55.5, Math.sin(a) * 49.8);
      ctx.strokeStyle = 'rgba(255,245,248,.42)';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    // 内层花瓣 12 片
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.32;
      const px = Math.cos(a) * 42.5, py = Math.sin(a) * 38.2;
      fillEllipse(ctx, px, py, 9.2, 6.3, i % 2 ? '#f695b8' : '#f9aac5', '#7a3c52', 1.7, a);
    }

    // 瓷石内环
    fillEllipse(ctx, 0, 0, 43, 38.4, '#f6d8c9', '#8a4156', 2.5);
    fillEllipse(ctx, 0, -0.8, 39.6, 35.2, '#fbe8dc', '#9c5266', 1.6);

    // 粉色传送田口
    ellipse(ctx, 0, 0, 37.4, 33.2);
    const pg = ctx.createRadialGradient(-9, -9, 2, 0, 0, 44);
    pg.addColorStop(0, '#fff6f9');
    pg.addColorStop(0.24, '#ffd3e3');
    pg.addColorStop(0.52, '#f795b9');
    pg.addColorStop(0.8, '#d76799');
    pg.addColorStop(1, '#a84477');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = '#742f51';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 漩涡纹
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      const rr = [0.3, 0.52, 0.74, 0.9][k];
      const a0 = -2.5 + k * 1.15;
      ctx.beginPath();
      ctx.ellipse(0, 0, 37.4 * rr, 33.2 * rr, 0.22, a0, a0 + 1.9 + k * 0.16);
      ctx.strokeStyle = k % 2 ? 'rgba(255,235,244,.64)' : 'rgba(255,246,250,.4)';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }
    ctx.restore();

    // 中心亮核
    glowDot(ctx, -2, -3, 22, 'rgba(255,246,250,.95)', 0.85);
    fillEllipse(ctx, -2, -3, 4.4, 3.8, 'rgba(255,255,255,.9)');
    // 金环
    ctx.beginPath();
    ctx.ellipse(0, 0, 35.8, 31.6, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(255,226,160,.62)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 星芒
    drawSparkle(ctx, -17, -13, 3.8, 0.9, 0.4);
    drawSparkle(ctx, 14, -15, 2.8, 0.85, 0.1);
    drawSparkle(ctx, 21, 7, 2.4, 0.7, 0.7);
    drawSparkle(ctx, -8, 15, 2.1, 0.6, 0.2);

    // 飘在口沿的花瓣
    const loose = [[-26, -20, 0.5], [17, -24, -0.6], [26, 19, 0.3], [-19, 24, -0.4]];
    for (let i = 0; i < loose.length; i++) {
      const p = loose[i];
      fillEllipse(ctx, p[0], p[1], 3.6, 2.0, i % 2 ? '#ffd7e4' : '#f9aec8', 'rgba(123,52,78,.55)', 0.9, p[2]);
    }
    // 小玫瑰点缀
    drawRose(ctx, -35, -30, 4.2, '#f7a4c2');
    drawRose(ctx, 35, -28, 3.8, '#ffc0d4');
    drawRose(ctx, 43, 17, 3.6, '#f28fb3');
    drawRose(ctx, -39, 22, 3.9, '#ffb7cf');

    ctx.restore();
  }

  /* ---------- 6.6 两个场景塔圆徽 ---------- */

  function drawSceneEmblem(ctx, x, y, type) {
    const isCabbage = type === 'cabbage';
    ctx.save();
    ctx.translate(x, y);

    if (isCabbage) glowDot(ctx, 0, -2, 68, 'rgba(190,148,255,.7)', 0.42);
    else glowDot(ctx, 0, -2, 68, 'rgba(104,206,146,.68)', 0.4);
    fillEllipse(ctx, 3, 8, 46, 37, 'rgba(20,28,18,.3)');

    // 外石环
    ellipse(ctx, 0, 1, 42.5, 39.5);
    const og = ctx.createLinearGradient(-30, -36, 30, 38);
    if (isCabbage) {
      og.addColorStop(0, '#9676c8');
      og.addColorStop(0.48, '#6e4fa0');
      og.addColorStop(1, '#44306c');
    } else {
      og.addColorStop(0, '#528a66');
      og.addColorStop(0.48, '#2f604b');
      og.addColorStop(1, '#1c3f33');
    }
    ctx.fillStyle = og;
    ctx.fill();
    ctx.strokeStyle = isCabbage ? '#2c1e3f' : '#1c3328';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // 内盘
    ellipse(ctx, 0, -0.5, 34.2, 31.8);
    const ig = ctx.createRadialGradient(-10, -12, 2, 0, 2, 38);
    if (isCabbage) {
      ig.addColorStop(0, '#a58bdb');
      ig.addColorStop(0.38, '#7d5fb9');
      ig.addColorStop(0.72, '#5a4092');
      ig.addColorStop(1, '#3a2a6a');
    } else {
      ig.addColorStop(0, '#6fab82');
      ig.addColorStop(0.38, '#438263');
      ig.addColorStop(0.72, '#295948');
      ig.addColorStop(1, '#194035');
    }
    ctx.fillStyle = ig;
    ctx.fill();
    ctx.strokeStyle = isCabbage ? '#2a1b48' : '#153128';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 盘内暗纹（环）
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 33, 30.6, 0, 0, TAU);
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 28.2, 26.2, 0, 0, TAU);
    ctx.strokeStyle = isCabbage ? 'rgba(228,209,255,.22)' : 'rgba(190,235,202,.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 21.5, 20, 0, 0, TAU);
    ctx.strokeStyle = isCabbage ? 'rgba(34,20,62,.34)' : 'rgba(10,34,26,.3)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 金环
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 35.6, 33.2, 0, 0, TAU);
    ctx.strokeStyle = 'rgba(247,218,146,.62)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 盘沿金色小铆钉
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.26;
      const px = Math.cos(a) * 38.6, py = 1 + Math.sin(a) * 35.7;
      fillEllipse(ctx, px, py, 1.8, 1.8, 'rgba(250,226,158,.88)', 'rgba(58,42,26,.62)', 0.85);
      fillEllipse(ctx, px - 0.5, py - 0.6, 0.7, 0.6, 'rgba(255,250,220,.9)', null, 0);
    }

    // 盘内高光弧
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 30.4, 27.8, 0, Math.PI * 1.06, Math.PI * 1.42);
    ctx.strokeStyle = isCabbage ? 'rgba(244,232,255,.38)' : 'rgba(228,250,226,.36)';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    if (isCabbage) {
      // 卷心菜投手徽：淡紫/奶白卷心菜叶球
      ctx.save();
      ctx.translate(0, 1.5);
      const cols = ['#efe3ff', '#d5beef', '#baa0e1'];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const px = Math.cos(a) * 12.4, py = Math.sin(a) * 10.4;
        fillEllipse(ctx, px, py, 10.4, 6.8, cols[i % 3], '#2b1c47', 1.9, a);
        ctx.beginPath();
        ctx.moveTo(px * 0.42, py * 0.42);
        ctx.lineTo(px * 1.02, py * 1.02);
        ctx.strokeStyle = 'rgba(55,33,86,.32)';
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }
      ellipse(ctx, 0, -0.6, 10.6, 9.6);
      const cg = ctx.createRadialGradient(-3.6, -4.4, 0.8, 0, 0, 13.5);
      cg.addColorStop(0, '#fffaff');
      cg.addColorStop(0.45, '#e6d8f8');
      cg.addColorStop(0.82, '#bfa6e2');
      cg.addColorStop(1, '#9578c6');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#2b1c47';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.ellipse(0.6, 0, 6.6 - k * 2.6, 5.9 - k * 2.3, 0.4, Math.PI * 0.8, Math.PI * 1.95);
        ctx.strokeStyle = k ? 'rgba(255,255,255,.7)' : 'rgba(75,50,110,.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      fillEllipse(ctx, -3.4, -5.2, 3.2, 1.9, 'rgba(255,255,255,.72)', null, 0, -0.5);
      // 顶上两片小绿叶，提示“菜”
      leaf(ctx, -1, -11.5, 8.4, 3.4, -1.95, '#a8d98b', '#1d3a2b', 1.5, null);
      leaf(ctx, 1, -11.5, 8.0, 3.2, -1.05, '#96cd7b', '#1d3a2b', 1.5, null);
      ctx.restore();
    } else {
      // 菜问徽：三片菜叶 + 浅色菜梗
      ctx.save();
      ctx.translate(0, 1.5);
      leaf(ctx, 0, 8.5, 23, 8.6, -Math.PI / 2 - 0.74, '#a7d681', '#12382a', 2.0, '#e8f8ca');
      leaf(ctx, 0, 8.5, 23, 8.6, -Math.PI / 2 + 0.74, '#9ccd78', '#12382a', 2.0, '#e8f8ca');
      leaf(ctx, 0, 7.5, 28, 9.4, -Math.PI / 2 - 0.27, '#c5e89e', '#12382a', 2.1, '#f1fbd9');
      leaf(ctx, 0, 7.5, 28, 9.4, -Math.PI / 2 + 0.27, '#b8e292', '#12382a', 2.1, '#f1fbd9');
      leaf(ctx, 0, 6.5, 31, 9.8, -Math.PI / 2, '#daf3b6', '#12382a', 2.2, '#f8ffe8');
      // 菜梗
      fillEllipse(ctx, 0, 9.2, 9.4, 7.4, '#f0f9d8', '#12382a', 2.2);
      fillEllipse(ctx, -2.8, 7.0, 3.2, 2.2, 'rgba(255,255,240,.88)', null, 0, -0.4);
      // 白色小筋
      ctx.beginPath();
      ctx.moveTo(-4.6, 10.6);
      ctx.quadraticCurveTo(0, 12.2, 4.6, 10.6);
      ctx.strokeStyle = 'rgba(140,168,100,.68)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 盘外一圈细小叶片刻纹
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.62;
      leaf(ctx, Math.cos(a) * 38.9, 1 + Math.sin(a) * 36.0, 5.4, 2.2, a + 0.7, isCabbage ? 'rgba(232,214,255,.55)' : 'rgba(198,232,188,.52)', null, 0, null);
    }

    ctx.restore();
  }

  /* ---------- 6.7 12 个可建苗圃 / 圆石田块底座 ---------- */

  function drawBuildPad(ctx, x, y, index) {
    const rand = rng(0xB011 + index * 53);
    ctx.save();
    ctx.translate(x, y);

    // 影子 + 草沿
    fillEllipse(ctx, 2.5, 5.5, 33, 23.6, 'rgba(22,34,22,.27)');
    fillEllipse(ctx, 0, 0.6, 30.2, 22.6, 'rgba(70,86,48,.34)');

    // 一圈圆石
    const N = 13;
    const stoneCols = ['#d5cfb4', '#bdb99e', '#cac4a8', '#b2b69c', '#ded7ba'];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + 0.2;
      const sx = Math.cos(a) * 25.2, sy = Math.sin(a) * 17.8;
      const w = 5.4 + rand() * 1.5, h = 3.9 + rand() * 1.2;
      fillEllipse(ctx, sx + 0.5, sy + 1.3, w + 0.5, h + 0.5, 'rgba(22,28,18,.3)', null, 0, a + Math.PI / 2);
      fillEllipse(ctx, sx, sy, w, h, stoneCols[(i + index) % stoneCols.length], '#4b4435', 1.75, a + Math.PI / 2);
      fillEllipse(ctx, sx - 1.1, sy - 1.2, w * 0.5, h * 0.28, 'rgba(253,248,222,.52)', null, 0, a + Math.PI / 2);
      if ((i + index) % 4 === 0) fillEllipse(ctx, sx + 1.8, sy - 0.3, 3.2, 1.45, 'rgba(112,148,86,.82)', null, 0, a + Math.PI / 2);
    }

    // 翻好的苗床土
    ellipse(ctx, 0, -0.6, 21.0, 14.2);
    const sg = ctx.createRadialGradient(-7, -6, 1.5, 0, 0, 24);
    sg.addColorStop(0, '#977655');
    sg.addColorStop(0.55, '#7f6144');
    sg.addColorStop(1, '#604932');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = '#4a3928';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // 细田垄（裁剪在土面内）
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -0.6, 20.2, 13.4, 0, 0, TAU);
    ctx.clip();
    for (let k = -1; k <= 1; k++) {
      const yy = -0.6 + k * 6.8;
      ctx.beginPath();
      ctx.moveTo(-24, yy);
      ctx.quadraticCurveTo(-6, yy - 2.1, 5, yy);
      ctx.quadraticCurveTo(15, yy + 1.9, 24, yy - 0.5);
      ctx.strokeStyle = 'rgba(190,154,114,.48)';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-24, yy + 2.0);
      ctx.quadraticCurveTo(-6, yy - 0.1, 5, yy + 2.0);
      ctx.quadraticCurveTo(15, yy + 3.9, 24, yy + 1.5);
      ctx.strokeStyle = 'rgba(68,46,28,.36)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();

    // 空置苗圃：边缘两株小嫩芽（不占中心，方便叠加空位提示）
    drawSprout(ctx, -12.6 + (index % 3) * 0.8, 2.6, 0.86, 700 + index * 3);
    drawSprout(ctx, 11.8, -4.2 + (index % 2) * 1.2, 0.8, 800 + index * 5);
    // 小石子
    fillEllipse(ctx, 5.6, 6.2, 2.1, 1.35, 'rgba(196,176,144,.68)', 'rgba(74,52,34,.55)', 0.8, 0.3);

    ctx.restore();
  }

  /* ---------- 6.8 旗帜：左浅绿叶旗 / 右紫底脑旗 ---------- */

  // dir = +1：旗杆在左、旗面向右；dir = -1：旗杆在右、旗面向左。
  // (px, topY) 为旗杆顶端；bw/bh 为旗面尺寸。
  function drawBanner(ctx, px, topY, bw, bh, dir, stops, outline) {
    const bx = 2, by = 5;
    ctx.save();
    ctx.translate(px, topY);
    ctx.scale(dir, 1);

    // 旗面（飞行端燕尾 + 上下边轻波动）
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + bw * 0.36, by - 2.8, bx + bw * 0.62, by + 1.4);
    ctx.quadraticCurveTo(bx + bw * 0.84, by + 3.4, bx + bw, by + 0.8);
    ctx.lineTo(bx + bw - 10.5, by + bh * 0.5);
    ctx.lineTo(bx + bw, by + bh - 0.8);
    ctx.quadraticCurveTo(bx + bw * 0.78, by + bh - 3.0, bx + bw * 0.56, by + bh - 1.2);
    ctx.quadraticCurveTo(bx + bw * 0.3, by + bh + 1.8, bx, by + bh);
    ctx.closePath();
    const bg = ctx.createLinearGradient(bx, by, bx + bw * 0.9, by + bh);
    bg.addColorStop(0, stops[0]);
    bg.addColorStop(0.48, stops[1]);
    bg.addColorStop(1, stops[2]);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.save();
    ctx.clip();
    // 顶部受光
    ctx.beginPath();
    ctx.moveTo(bx + 3, by + 5.2);
    ctx.quadraticCurveTo(bx + bw * 0.42, by + 1.8, bx + bw - 3, by + 5.4);
    ctx.strokeStyle = stops[3];
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    // 布褶阴影
    ctx.beginPath();
    ctx.moveTo(bx + 17, by + 1);
    ctx.quadraticCurveTo(bx + 13, by + bh * 0.5, bx + 18, by + bh - 0.5);
    ctx.strokeStyle = stops[5];
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + bw - 18, by + 2);
    ctx.quadraticCurveTo(bx + bw - 22, by + bh * 0.5, bx + bw - 17, by + bh - 1);
    ctx.strokeStyle = stops[5];
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // 底部暗边
    ctx.beginPath();
    ctx.moveTo(bx + 2, by + bh - 2.4);
    ctx.quadraticCurveTo(bx + bw * 0.4, by + bh + 0.2, bx + bw - 12, by + bh - 2.2);
    ctx.strokeStyle = stops[4];
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // 燕尾内折小暗面
    ctx.beginPath();
    ctx.moveTo(bx + bw - 10.5, by + bh * 0.5);
    ctx.lineTo(bx + bw - 1, by + bh * 0.46);
    ctx.lineTo(bx + bw - 10.5, by + bh * 0.58);
    ctx.closePath();
    ctx.fillStyle = 'rgba(38,32,26,.18)';
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function drawFlagPole(ctx, px, baseY, topY, woodA, woodB, finial, ribbon) {
    // 影子 / 小土堆基座
    fillEllipse(ctx, px + 3, baseY + 2, 13, 4.8, 'rgba(22,32,20,.3)');
    fillEllipse(ctx, px, baseY + 1, 11.5, 4.5, '#8c7650', '#4b3a28', 1.8);
    fillEllipse(ctx, px - 0.5, baseY - 0.2, 7.5, 2.6, 'rgba(190,167,116,.7)');
    // 杆：下粗上细的暖木杆
    const pg = ctx.createLinearGradient(px - 3, 0, px + 3, 0);
    pg.addColorStop(0, woodA);
    pg.addColorStop(0.48, '#dcb27b');
    pg.addColorStop(1, woodB);
    ctx.beginPath();
    ctx.moveTo(px - 3.0, baseY + 1);
    ctx.lineTo(px - 2.4, topY + 1);
    ctx.lineTo(px + 2.4, topY + 1);
    ctx.lineTo(px + 3.0, baseY + 1);
    ctx.closePath();
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 杆上的金色箍环
    for (let i = 0; i < 2; i++) {
      const yy = topY + 46 + i * 34;
      rrPath(ctx, px - 3.0, yy, 6.0, 4.2, 1.6);
      ctx.fillStyle = i === 0 ? '#f2cf7a' : '#d9b361';
      ctx.fill();
      ctx.strokeStyle = 'rgba(74,50,24,.82)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    // 杆顶金球 + 小尖饰
    fillEllipse(ctx, px, topY - 3.2, 4.6, 4.6, finial, '#4b341f', 1.9);
    fillEllipse(ctx, px - 1.4, topY - 4.8, 1.6, 1.5, 'rgba(255,251,220,.86)');
    ctx.beginPath();
    ctx.moveTo(px, topY - 9.4);
    ctx.lineTo(px + 2.2, topY - 6.4);
    ctx.lineTo(px, topY - 5.2);
    ctx.lineTo(px - 2.2, topY - 6.4);
    ctx.closePath();
    ctx.fillStyle = finial;
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,50,24,.82)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // 飘带小结
    if (ribbon) {
      ctx.beginPath();
      ctx.moveTo(px + 2.5, topY + 15);
      ctx.quadraticCurveTo(px + 10, topY + 17, px + 12.5, topY + 27);
      ctx.quadraticCurveTo(px + 8, topY + 24, px + 6, topY + 35);
      ctx.quadraticCurveTo(px + 5, topY + 24, px + 2.5, topY + 20);
      ctx.closePath();
      ctx.fillStyle = ribbon;
      ctx.fill();
      ctx.strokeStyle = 'rgba(52,38,28,.7)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // 左侧两个“家”：杆在圆左上、浅绿旗向右展开，深绿叶片徽居中。
  function drawLeafFlag(ctx, hx, hy, idx) {
    const px = hx - 58;             // 58
    const topY = hy - 84;           // 141 / 386
    const baseY = hy + 24;          // 249 / 494
    const bw = 76, bh = 36;
    const cx = px + 2 + bw * 0.47;  // 旗面视觉中心
    const cy = topY + 5 + bh * 0.5 + 0.5;

    drawBanner(ctx, px, topY, bw, bh, 1, ['#e8f7c3', '#c9eb9b', '#a8d77a', 'rgba(255,255,235,.62)', 'rgba(94,132,62,.32)', 'rgba(87,124,56,.28)'], '#3d5a32');
    // 深绿色叶片徽（大叶 + 两片小叶 + 叶柄）
    leaf(ctx, cx, cy + 12, 11.4, 4.6, -Math.PI / 2 - 0.86, '#2f6d3e', '#173a24', 1.8, null);
    leaf(ctx, cx, cy + 12, 11.4, 4.6, -Math.PI / 2 + 0.86, '#2b673a', '#173a24', 1.8, null);
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy + 17.4);
    ctx.strokeStyle = '#1f4d2c';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    leaf(ctx, cx, cy + 12.8, 26.5, 11.6, -Math.PI / 2, '#27603a', '#14361f', 2.2, '#9fd57b');
    // 叶面小高光
    fillEllipse(ctx, cx - 3.0, cy - 5.6, 2.2, 4.4, 'rgba(180,226,140,.35)', null, 0, 0.32);
    // 旗面上的小星点装饰
    fillEllipse(ctx, cx - 26, cy - 6.5, 1.5, 1.5, 'rgba(255,255,236,.75)');
    fillEllipse(ctx, cx + 25, cy + 7.5, 1.5, 1.5, 'rgba(255,255,236,.7)');
    fillEllipse(ctx, cx + 20, cy - 9, 1.0, 1.0, 'rgba(255,255,236,.62)');

    drawFlagPole(ctx, px, baseY, topY, '#a87a49', '#7c5a37', '#f0cb74', '#cde7a0');
    drawGrassTuft(ctx, px - 7, baseY + 3, 0.86, false);
    drawGrassTuft(ctx, px + 6, baseY + 3.5, 0.7, true);
    drawDaisy(ctx, px - 9, baseY + 2, 0.85, 900 + idx);
  }

  function drawBrainEmblem(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    // 脑干（先画，被脑体压住上端）
    ctx.beginPath();
    ctx.moveTo(-2.8, 7.2);
    ctx.quadraticCurveTo(-3.2, 11.8, -0.2, 12.8);
    ctx.quadraticCurveTo(3.2, 12.2, 3.0, 7.6);
    ctx.closePath();
    ctx.fillStyle = '#ffd0da';
    ctx.fill();
    ctx.strokeStyle = '#43243f';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 一整块云朵状的脑体轮廓（小尺寸下轮廓越简洁越像脑子）
    function traceBrain() {
      ctx.beginPath();
      ctx.moveTo(0.2, -9.4);
      ctx.bezierCurveTo(-2.2, -12.0, -6.6, -11.6, -8.4, -8.6);
      ctx.bezierCurveTo(-11.8, -9.6, -15.2, -6.4, -14.0, -2.6);
      ctx.bezierCurveTo(-16.6, -0.2, -15.6, 4.4, -12.0, 5.4);
      ctx.bezierCurveTo(-11.8, 9.2, -7.6, 10.8, -4.2, 9.0);
      ctx.bezierCurveTo(-2.4, 11.2, 1.4, 11.0, 2.4, 9.0);
      ctx.bezierCurveTo(5.8, 10.6, 10.0, 9.2, 10.2, 5.6);
      ctx.bezierCurveTo(14.4, 5.0, 16.0, 0.6, 13.4, -2.4);
      ctx.bezierCurveTo(15.0, -6.6, 11.6, -9.8, 8.2, -8.8);
      ctx.bezierCurveTo(6.4, -12.0, 2.2, -12.0, 0.2, -9.4);
      ctx.closePath();
    }
    traceBrain();
    const bg = ctx.createLinearGradient(-12, -10, 10, 10);
    bg.addColorStop(0, '#fff3f5');
    bg.addColorStop(0.5, '#ffdbe3');
    bg.addColorStop(1, '#f2a6bc');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#43243f';
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 脑体下缘的一点暖粉阴影
    ctx.save();
    traceBrain();
    ctx.clip();
    fillEllipse(ctx, 2.8, 8.8, 11.0, 4.2, 'rgba(214,122,152,.28)', null, 0, 0.1);
    ctx.restore();
    // 中间纵裂（把两半球分开）
    ctx.beginPath();
    ctx.moveTo(0.4, -8.8);
    ctx.quadraticCurveTo(-1.2, -4.4, 0.8, -0.6);
    ctx.quadraticCurveTo(2.2, 3.4, 0.8, 8.6);
    ctx.strokeStyle = '#8e4c7d';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.stroke();
    // 两侧脑回折线（只留 4 条，小尺寸下也清晰）
    ctx.strokeStyle = '#b16f9e';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(-9.8, -5.2);
    ctx.quadraticCurveTo(-5.6, -5.4, -4.6, -1.6);
    ctx.moveTo(-10.6, 1.6);
    ctx.quadraticCurveTo(-6.6, 0.2, -4.4, 2.8);
    ctx.moveTo(9.8, -5.2);
    ctx.quadraticCurveTo(5.8, -5.4, 4.8, -1.6);
    ctx.moveTo(10.6, 1.6);
    ctx.quadraticCurveTo(6.8, 0.2, 4.6, 2.8);
    ctx.stroke();
    // 高光
    fillEllipse(ctx, -7.0, -7.2, 3.4, 1.8, 'rgba(255,255,255,.82)', null, 0, -0.5);
    fillEllipse(ctx, 6.2, -7.2, 2.0, 1.1, 'rgba(255,255,255,.66)', null, 0, 0.35);
    ctx.restore();
  }

  // 右侧两个“出怪点”：杆在圆右上、紫色脑旗向左展开。
  function drawBrainFlag(ctx, sx, sy, idx) {
    const px = sx + 48;            // 1248
    const topY = sy - 96;          // 84 / 424
    const baseY = sy + 14;         // 194 / 534
    const bw = 76, bh = 36;
    const cx = px - 2 - bw * 0.47; // 旗面视觉中心
    const cy = topY + 5 + bh * 0.5 + 0.5;

    drawBanner(ctx, px, topY, bw, bh, -1, ['#d8bdf8', '#b792eb', '#9067d4', 'rgba(250,240,255,.55)', 'rgba(62,40,92,.32)', 'rgba(62,40,92,.28)'], '#382645');
    // 脑徽
    drawBrainEmblem(ctx, cx, cy + 0.6, 0.97);
    // 紫色小星点
    fillEllipse(ctx, cx - 26, cy + 8.5, 1.5, 1.5, 'rgba(255,240,255,.78)');
    fillEllipse(ctx, cx + 25, cy - 7, 1.5, 1.5, 'rgba(255,240,255,.74)');
    fillEllipse(ctx, cx + 20.5, cy + 9.5, 1.0, 1.0, 'rgba(255,240,255,.6)');

    drawFlagPole(ctx, px, baseY, topY, '#96704a', '#6d5034', '#f0cb74', '#b28be8');
    drawGrassTuft(ctx, px - 7, baseY + 3, 0.82, false);
    drawGrassTuft(ctx, px + 6.5, baseY + 3.4, 0.68, true);
    drawWildflower(ctx, px - 10, baseY + 2, '#ffe08a', 0.8, 950 + idx);
  }

  /* ====================================================================== */
  /*  7. 田园装饰：果树 / 谷仓 / 农舍 / 风车 / 麦田 / 菜畦 / 篱笆 / 草垛……       */
  /* ====================================================================== */

  // 装饰落点（与 paintFarmDecor 中一致；环境层炊烟会引用农舍烟囱）。
  const DECOR = {
    barn: { x: 204, y: 184, s: 0.93 },
    house: { x: 318, y: 190, s: 0.93 },
    windmill: { x: 488, y: 204, s: 1 },
    well: { x: 206, y: 332, s: 1 }
  };

  /* ---------- 7.1 圆团树冠 / 苹果树 / 灌木 ---------- */

  function traceBlob(ctx, cx, cy, r, seed) {
    const rand = rng(seed * 19 + 3);
    const n = 11;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU;
      const rad = r * (0.94 + (i % 2 === 0 ? 0.065 : -0.055) + (rand() - 0.5) * 0.07);
      pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
    }
    ctx.beginPath();
    let mx = (pts[n - 1][0] + pts[0][0]) / 2;
    let my = (pts[n - 1][1] + pts[0][1]) / 2;
    ctx.moveTo(mx, my);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    ctx.closePath();
  }

  function drawPuff(ctx, cx, cy, r, seed, pal, lw) {
    const rand = rng(seed * 19 + 3);
    traceBlob(ctx, cx, cy, r, seed);
    ctx.fillStyle = pal.mid;
    ctx.fill();
    ctx.save();
    traceBlob(ctx, cx, cy, r, seed);
    ctx.clip();
    const g = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.42, r * 0.08, cx - r * 0.08, cy - r * 0.14, r * 1.36);
    g.addColorStop(0, pal.hi);
    g.addColorStop(0.4, pal.light);
    g.addColorStop(0.74, pal.mid);
    g.addColorStop(1, pal.dark);
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * 1.35, cy - r * 1.35, r * 2.7, r * 2.7);
    fillEllipse(ctx, cx + r * 0.44, cy + r * 0.52, r * 0.72, r * 0.55, 'rgba(15,38,25,.36)');
    ctx.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const ang = rand() * TAU, rad = rand() * r * 0.72;
      const lx = cx + Math.cos(ang) * rad, ly = cy + Math.sin(ang) * rad;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang + 0.9 + rand() * 1.2);
      ctx.beginPath();
      ctx.moveTo(-r * 0.13, 0);
      ctx.quadraticCurveTo(0, -r * 0.12, r * 0.15, 0);
      ctx.strokeStyle = k % 2 ? 'rgba(22,55,34,.42)' : pal.soft;
      ctx.globalAlpha = k % 2 ? 0.55 : 0.68;
      ctx.lineWidth = Math.max(1.1, r * 0.045);
      ctx.stroke();
      ctx.restore();
    }
    for (let k = 0; k < 6; k++) {
      const a = rand() * TAU, rr = rand() * r * 0.64;
      fillEllipse(ctx, cx + Math.cos(a) * rr - r * 0.12, cy + Math.sin(a) * rr - r * 0.16, r * 0.055, r * 0.035, 'rgba(230,244,184,.58)', null, 0, a + 1);
    }
    ctx.restore();
    traceBlob(ctx, cx, cy, r, seed);
    ctx.strokeStyle = 'rgba(48,53,34,.86)';
    ctx.lineWidth = lw || 2.3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    traceBlob(ctx, cx, cy, r, seed);
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.14, cy - r * 0.1, r * 0.81, r * 0.78, 0, Math.PI * 1.05, Math.PI * 1.62);
    ctx.strokeStyle = 'rgba(230,247,184,.32)';
    ctx.lineWidth = Math.max(1.4, r * 0.055);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  const TREE_PALS = [
    { dark: '#3b5f39', mid: '#527e43', light: '#73a052', hi: '#9fc369', soft: '#d3e8a0' },
    { dark: '#45633b', mid: '#5e8749', light: '#7ea656', hi: '#aacb72', soft: '#dcebab' },
    { dark: '#3a6142', mid: '#548350', light: '#77a75e', hi: '#a4ce7c', soft: '#d3eca8' }
  ];

  function drawAppleTree(ctx, x, y, s, seed, opts) {
    const o = opts || {};
    const rand = rng(seed * 131 + 7);
    const pal = o.pal || TREE_PALS[seed % TREE_PALS.length];
    const apples = o.apples !== false;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 9, 3, 48, 13, 'rgba(22,38,22,.24)');

    // 树干
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.quadraticCurveTo(-8, -9, -10, -28);
    ctx.quadraticCurveTo(-11, -44, -7, -58);
    ctx.lineTo(8, -58);
    ctx.quadraticCurveTo(10, -40, 11, -27);
    ctx.quadraticCurveTo(10, -10, 19, 0);
    ctx.closePath();
    ctx.fillStyle = '#6e4b2f';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -55);
    ctx.quadraticCurveTo(7, -34, 5, -8);
    ctx.lineTo(13, -4);
    ctx.quadraticCurveTo(10, -24, 9, -55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(43,27,16,.36)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42,26,15,.55)';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.quadraticCurveTo(-6, -26, -2, -48);
    ctx.moveTo(4, -17);
    ctx.quadraticCurveTo(2, -30, 5, -42);
    ctx.stroke();

    // 分枝
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -50);
    ctx.quadraticCurveTo(-24, -64, -33, -82);
    ctx.moveTo(4, -50);
    ctx.quadraticCurveTo(22, -62, 30, -80);
    ctx.stroke();
    ctx.strokeStyle = '#6c482c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-4, -50);
    ctx.quadraticCurveTo(-24, -64, -33, -82);
    ctx.moveTo(4, -50);
    ctx.quadraticCurveTo(22, -62, 30, -80);
    ctx.stroke();

    // 树冠
    const blobs = [
      [0, -100, 43, 0.25], [-33, -83, 30, 0.35], [32, -85, 31, -0.2],
      [-16, -124, 27, 0.5], [18, -130, 26, -0.3], [2, -72, 27, 0.1],
      [-45, -104, 19, 0.3], [45, -110, 19, -0.3]
    ];
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i];
      const usePal = i % 3 === 0 ? pal : TREE_PALS[(seed + i) % TREE_PALS.length];
      drawPuff(ctx, b[0], b[1], b[2], seed + i * 37, usePal, 2.25);
    }

    // 破轮廓的小枝叶
    const sprigs = [[-55, -98, -0.45], [52, -104, 0.3], [-36, -142, -0.7], [35, -150, -0.2], [4, -160, -1.5], [-64, -116, -0.2]];
    for (let i = 0; i < sprigs.length; i++) {
      const sp = sprigs[i];
      leaf(ctx, sp[0], sp[1], 16, 6.4, sp[2], pal.hi, INK, 1.9, null);
      leaf(ctx, sp[0] + 2, sp[1] + 4, 12, 5, sp[2] + 0.9, pal.light, INK, 1.7, null);
    }

    // 红苹果
    if (apples) {
      const ap = [[-30, -84], [16, -98], [34, -74], [-8, -114], [-44, -98], [10, -134], [46, -102], [-24, -112], [24, -118], [2, -80]];
      for (let i = 0; i < ap.length; i++) {
        const ax = ap[i][0] + (rand() - 0.5) * 4, ay = ap[i][1] + (rand() - 0.5) * 4;
        fillEllipse(ctx, ax + 0.8, ay + 1.6, 4.2, 4.0, 'rgba(20,34,20,.3)');
        ctx.beginPath();
        ctx.moveTo(ax, ay - 3.2);
        ctx.quadraticCurveTo(ax + 2, ay - 6.4, ax + 4, ay - 5.2);
        ctx.strokeStyle = '#4a3a22';
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.stroke();
        fillEllipse(ctx, ax, ay, 3.8, 3.9, i % 3 === 0 ? '#e6983c' : '#dd523f', '#4c251a', 1.5);
        fillEllipse(ctx, ax - 1.2, ay - 1.3, 1.25, 1.25, 'rgba(255,242,214,.86)');
      }
    }
    ctx.restore();
  }

  function drawBush(ctx, x, y, s, seed, flowerColor) {
    const rand = rng(seed * 71 + 9);
    const pal = TREE_PALS[Math.floor(rand() * TREE_PALS.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 5, 1, 29, 8, 'rgba(22,38,23,.22)');
    drawPuff(ctx, -13, -14, 19, seed + 3, pal, 2.1);
    drawPuff(ctx, 13, -13, 20, seed + 14, TREE_PALS[(seed + 1) % 3], 2.1);
    drawPuff(ctx, 0, -25, 18, seed + 25, pal, 2.1);
    if (flowerColor) {
      for (let i = 0; i < 5; i++) {
        const fx = -17 + rand() * 35, fy = -29 + rand() * 19;
        fillEllipse(ctx, fx, fy, 2.5, 2.5, flowerColor, 'rgba(66,42,24,.62)', 1.1);
        fillEllipse(ctx, fx, fy, 1.0, 1.0, '#fff0b8', null, 0);
      }
    }
    ctx.restore();
  }

  /* ---------- 7.2 干草垛 / 谷仓 / 农舍 / 风车 / 水井 / 蜂箱 / 木箱 / 稻草人 ---------- */

  function drawHayBale(ctx, x, y, s, rot, seed) {
    const rand = rng((seed || 1) * 29 + 3);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    fillEllipse(ctx, 3, 1.5, 21, 6, 'rgba(26,34,18,.28)');
    rrPath(ctx, -17, -24, 34, 24, 5);
    const g = ctx.createLinearGradient(0, -24, 0, 0);
    g.addColorStop(0, '#f2d47c');
    g.addColorStop(0.45, '#e3bd5e');
    g.addColorStop(1, '#c1953f');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#5e4523';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    rrPath(ctx, -17, -24, 34, 24, 5);
    ctx.clip();
    fillEllipse(ctx, -2, -22, 17, 5, 'rgba(255,244,186,.5)');
    for (let i = 0; i < 24; i++) {
      const px = -16 + rand() * 32, py = -22 + rand() * 21;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (rand() - 0.5) * 8, py + 2 + rand() * 3);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(124,88,34,.42)' : 'rgba(255,241,176,.62)';
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(120,76,38,.82)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, -23); ctx.lineTo(-7, -1);
    ctx.moveTo(7, -23); ctx.lineTo(7, -1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244,206,142,.5)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-7.8, -23); ctx.lineTo(-7.8, -1);
    ctx.moveTo(6.2, -23); ctx.lineTo(6.2, -1);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(13, -2);
    ctx.quadraticCurveTo(19, -5, 22, -1);
    ctx.strokeStyle = '#d3ac52';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawBarn(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 6, 2.5, 70, 14, 'rgba(24,36,20,.3)');

    // 墙体
    ctx.beginPath();
    ctx.moveTo(-52, -8);
    ctx.lineTo(-52, -58);
    ctx.lineTo(52, -58);
    ctx.lineTo(52, -8);
    ctx.closePath();
    const bg = ctx.createLinearGradient(-52, -58, 52, 0);
    bg.addColorStop(0, '#d66f50');
    bg.addColorStop(0.45, '#bf5340');
    bg.addColorStop(1, '#983b31');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    for (let px = -42; px <= 42; px += 12) {
      ctx.beginPath();
      ctx.moveTo(px, -56);
      ctx.lineTo(px, -10);
      ctx.strokeStyle = 'rgba(78,30,24,.34)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + 3, -54);
      ctx.lineTo(px + 3, -11);
      ctx.strokeStyle = 'rgba(255,196,158,.15)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    fillEllipse(ctx, -44, -32, 8, 24, 'rgba(255,214,170,.16)');
    fillEllipse(ctx, 44, -30, 9, 26, 'rgba(60,22,20,.22)');

    // 石砌墙基
    rrPath(ctx, -54, -12, 108, 13, 3);
    const fg = ctx.createLinearGradient(0, -12, 0, 1);
    fg.addColorStop(0, '#cdbfa2');
    fg.addColorStop(1, '#94876e');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const sx = -45 + i * 15 + (i % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(sx, -11);
      ctx.quadraticCurveTo(sx + 2, -6, sx, -1);
      ctx.strokeStyle = 'rgba(74,62,44,.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 复折式屋顶
    function traceRoof() {
      ctx.beginPath();
      ctx.moveTo(-63, -53);
      ctx.quadraticCurveTo(-58, -66, -46, -84);
      ctx.quadraticCurveTo(-34, -96, -24, -99);
      ctx.lineTo(24, -99);
      ctx.quadraticCurveTo(34, -96, 46, -84);
      ctx.quadraticCurveTo(58, -66, 63, -53);
      ctx.closePath();
    }
    traceRoof();
    const rg = ctx.createLinearGradient(0, -100, 0, -52);
    rg.addColorStop(0, '#94603f');
    rg.addColorStop(0.45, '#754934');
    rg.addColorStop(1, '#583528');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    traceRoof();
    ctx.clip();
    for (let r = 0; r < 4; r++) {
      const yy = -94 + r * 11;
      ctx.beginPath();
      ctx.moveTo(-66, yy + 2);
      ctx.quadraticCurveTo(-20, yy - 4, 0, yy - 3);
      ctx.quadraticCurveTo(24, yy - 2, 66, yy + 3);
      ctx.strokeStyle = 'rgba(44,24,18,.36)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-66, yy + 4.6);
      ctx.quadraticCurveTo(-20, yy - 1.4, 0, yy - 0.4);
      ctx.quadraticCurveTo(24, yy + 0.6, 66, yy + 5.6);
      ctx.strokeStyle = 'rgba(236,192,142,.2)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    fillEllipse(ctx, -42, -82, 24, 12, 'rgba(255,216,170,.16)', null, 0, -0.7);
    ctx.restore();

    // 奶白屋檐
    ctx.beginPath();
    ctx.moveTo(-63, -53);
    ctx.quadraticCurveTo(0, -59, 63, -53);
    ctx.strokeStyle = '#f4e3c2';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-63, -55.8);
    ctx.quadraticCurveTo(0, -61.8, 63, -55.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-63, -50.2);
    ctx.quadraticCurveTo(0, -56.2, 63, -50.2);
    ctx.stroke();

    // 阁楼草料门（奶白框 + 交叉木条）
    rrPath(ctx, -14, -91, 28, 29, 3.5);
    ctx.fillStyle = '#f6e6c6';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    rrPath(ctx, -10.5, -87.5, 21, 22, 2.2);
    const loftG = ctx.createLinearGradient(0, -88, 0, -65);
    loftG.addColorStop(0, '#60352a');
    loftG.addColorStop(1, '#3f231c');
    ctx.fillStyle = loftG;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = '#e9d3a8';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8.6, -86.2); ctx.lineTo(8.6, -66.6);
    ctx.moveTo(8.6, -86.2); ctx.lineTo(-8.6, -66.6);
    ctx.stroke();
    fillEllipse(ctx, 0, -66.4, 7.5, 2.8, 'rgba(238,199,100,.92)', 'rgba(106,74,30,.7)', 1.1);

    // 吊杆 + 滑轮 + 钩绳
    rrPath(ctx, -2.8, -108, 5.6, 19, 2);
    ctx.fillStyle = '#a77b4f';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    fillEllipse(ctx, 0, -105.5, 3.6, 3.6, '#f0cf7a', INK, 1.7);
    fillEllipse(ctx, 0, -105.5, 1.2, 1.2, '#6e4d2a');
    ctx.beginPath();
    ctx.moveTo(2.4, -105.5);
    ctx.lineTo(7.5, -103.2);
    ctx.lineTo(7.5, -96);
    ctx.strokeStyle = '#59402a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.5, -94.6, 1.6, -0.2, Math.PI * 1.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 大谷仓门（双开 + 交叉撑）
    rrPath(ctx, -26, -43, 52, 38, 4);
    ctx.fillStyle = '#f6e6c6';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    for (let d = 0; d < 2; d++) {
      const dx0 = d === 0 ? -22.4 : 2.4;
      rrPath(ctx, dx0, -39.4, 20, 31, 2.5);
      const dg = ctx.createLinearGradient(dx0, -39, dx0 + 20, -8);
      dg.addColorStop(0, '#a54435');
      dg.addColorStop(1, '#7a2f28');
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = '#f0dcb5';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dx0 + 2.4, -37.2);
      ctx.lineTo(dx0 + 17.6, -10.6);
      ctx.moveTo(dx0 + 17.6, -37.2);
      ctx.lineTo(dx0 + 2.4, -10.6);
      ctx.stroke();
      fillEllipse(ctx, dx0 + (d === 0 ? 2.4 : 17.6), -34.5, 1.5, 1.5, '#e6c078', 'rgba(56,36,20,.8)', 0.7);
      fillEllipse(ctx, dx0 + (d === 0 ? 2.4 : 17.6), -14.5, 1.5, 1.5, '#e6c078', 'rgba(56,36,20,.8)', 0.7);
    }
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(0, -8);
    ctx.strokeStyle = 'rgba(46,24,18,.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 两侧小窗（暖灯）
    [-42, 42].forEach(function (wx) {
      rrPath(ctx, wx - 7, -41, 14, 15, 2.4);
      ctx.fillStyle = '#f6e6c6';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      rrPath(ctx, wx - 4.6, -38.6, 9.2, 10.2, 1.4);
      const gl = ctx.createLinearGradient(0, -39, 0, -28);
      gl.addColorStop(0, '#f6da92');
      gl.addColorStop(1, '#b77f42');
      ctx.fillStyle = gl;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx, -38.6); ctx.lineTo(wx, -28.4);
      ctx.moveTo(wx - 4.6, -33.5); ctx.lineTo(wx + 4.6, -33.5);
      ctx.strokeStyle = 'rgba(64,38,22,.82)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // 门上方小灯
    glowDot(ctx, 0, -49.5, 13, 'rgba(255,226,130,.85)', 0.5);
    fillEllipse(ctx, 0, -49.5, 3.6, 4.4, '#ffe6a0', INK, 1.6);
    fillEllipse(ctx, -1, -50.6, 1.2, 1.4, 'rgba(255,255,235,.9)');

    // 墙脚野花与草簇
    drawGrassTuft(ctx, -58, 3, 0.9, false);
    drawGrassTuft(ctx, 57, 3, 0.84, true);
    drawGrassTuft(ctx, 48, 4, 0.68, false);
    drawWildflower(ctx, -50, 1, '#ffe08a', 0.82, 311);
    drawDaisy(ctx, 37, 3, 0.9, 411);
    ctx.restore();
  }

  function drawFarmhouse(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 5, 2.5, 54, 11, 'rgba(24,36,20,.28)');

    // 石基
    rrPath(ctx, -39, -10, 78, 12, 3);
    const fg = ctx.createLinearGradient(0, -10, 0, 2);
    fg.addColorStop(0, '#c8b998');
    fg.addColorStop(1, '#94856b');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const sx = -34 + i * 12 + (i % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(sx, -9);
      ctx.quadraticCurveTo(sx + 1.6, -5, sx, -0.4);
      ctx.strokeStyle = 'rgba(74,62,44,.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 奶白墙体
    rrPath(ctx, -36, -47, 72, 39, 3);
    const wl = ctx.createLinearGradient(-36, -47, 36, -8);
    wl.addColorStop(0, '#fbf0d4');
    wl.addColorStop(0.55, '#eeddb8');
    wl.addColorStop(1, '#d4bc90');
    ctx.fillStyle = wl;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    fillEllipse(ctx, -22, -18, 11, 5, 'rgba(255,250,226,.28)', null, 0, -0.2);
    fillEllipse(ctx, 18, -40, 12, 4.4, 'rgba(160,128,84,.16)', null, 0, 0.1);

    // 半木结构
    function traceBeams() {
      ctx.beginPath();
      ctx.moveTo(-35.4, -45.4); ctx.lineTo(-35.4, -9.4);
      ctx.moveTo(35.4, -45.4); ctx.lineTo(35.4, -9.4);
      ctx.moveTo(-35.4, -29.4); ctx.lineTo(35.4, -29.4);
      ctx.moveTo(-35.4, -44.4); ctx.lineTo(35.4, -44.4);
      ctx.moveTo(-35, -29); ctx.lineTo(-23, -43);
      ctx.moveTo(35, -29); ctx.lineTo(23, -43);
    }
    traceBeams();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    traceBeams();
    ctx.strokeStyle = '#a97c50';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 烟囱（先画，屋顶压住下沿）
    rrPath(ctx, 20, -93, 12.6, 36, 2);
    const chg = ctx.createLinearGradient(20, 0, 32.6, 0);
    chg.addColorStop(0, '#c98566');
    chg.addColorStop(1, '#94503c');
    ctx.fillStyle = chg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20, -86); ctx.lineTo(32.6, -86);
    ctx.moveTo(20, -78); ctx.lineTo(32.6, -78);
    ctx.moveTo(26.4, -86); ctx.lineTo(26.4, -78);
    ctx.strokeStyle = 'rgba(66,36,26,.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    rrPath(ctx, 18, -96, 16.6, 5.2, 1.8);
    ctx.fillStyle = '#e7d5b0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    fillEllipse(ctx, 26.3, -95.9, 5.2, 1.6, '#4a3327');

    // 陶瓦人字顶
    function traceHouseRoof() {
      ctx.beginPath();
      ctx.moveTo(-49, -44);
      ctx.quadraticCurveTo(-36, -58, 0, -79);
      ctx.quadraticCurveTo(36, -58, 49, -44);
      ctx.closePath();
    }
    traceHouseRoof();
    const rg = ctx.createLinearGradient(0, -80, 0, -42);
    rg.addColorStop(0, '#dd855a');
    rg.addColorStop(0.5, '#c16545');
    rg.addColorStop(1, '#984a34');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    traceHouseRoof();
    ctx.clip();
    for (let r = 0; r < 3; r++) {
      const yy = -70 + r * 9.5;
      for (let k = -5; k <= 5; k++) {
        ctx.beginPath();
        ctx.arc(k * 10 + (r % 2) * 5, yy + 8, 5.4, Math.PI * 1.06, Math.PI * 1.94);
        ctx.strokeStyle = 'rgba(104,50,34,.42)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(k * 10 + (r % 2) * 5, yy + 9.4, 5.4, Math.PI * 1.08, Math.PI * 1.92);
        ctx.strokeStyle = 'rgba(255,214,170,.26)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    fillEllipse(ctx, -26, -58, 20, 9, 'rgba(255,224,180,.18)', null, 0, -0.66);
    ctx.restore();
    // 屋檐奶白封边
    ctx.beginPath();
    ctx.moveTo(-49, -44);
    ctx.quadraticCurveTo(0, -50.5, 49, -44);
    ctx.strokeStyle = '#f6e8c9';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-49, -46.4);
    ctx.quadraticCurveTo(0, -52.9, 49, -46.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-49, -41.6);
    ctx.quadraticCurveTo(0, -48.1, 49, -41.6);
    ctx.stroke();
    // 屋脊圆瓦
    fillEllipse(ctx, 0, -78.5, 5, 4, '#e39a68', INK, 1.8);
    fillEllipse(ctx, -1.4, -79.6, 1.8, 1.2, 'rgba(255,244,214,.6)');
    // 山墙圆窗
    fillEllipse(ctx, 0, -61, 6.2, 6.2, '#f6e8c9', INK, 2);
    fillEllipse(ctx, 0, -61, 4.3, 4.3, '#ffe08a', 'rgba(74,46,24,.85)', 1.3);
    ctx.beginPath();
    ctx.moveTo(0, -65.2); ctx.lineTo(0, -56.8);
    ctx.moveTo(-4.2, -61); ctx.lineTo(4.2, -61);
    ctx.strokeStyle = 'rgba(74,46,24,.82)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 左窗 + 花箱
    rrPath(ctx, -30, -42, 21, 18, 2.6);
    ctx.fillStyle = '#f6e8c9';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    rrPath(ctx, -27.2, -39.2, 15.4, 12.4, 1.6);
    const gl = ctx.createLinearGradient(0, -39, 0, -27);
    gl.addColorStop(0, '#ffe9aa');
    gl.addColorStop(1, '#eab761');
    ctx.fillStyle = gl;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-19.5, -39.2); ctx.lineTo(-19.5, -26.8);
    ctx.moveTo(-27.2, -33); ctx.lineTo(-11.8, -33);
    ctx.strokeStyle = 'rgba(64,38,22,.84)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    fillEllipse(ctx, -24.6, -36, 2.4, 3.4, 'rgba(255,255,240,.42)', null, 0, -0.4);
    // 花箱
    rrPath(ctx, -32, -24.6, 25, 5.8, 2.2);
    ctx.fillStyle = '#a97a4c';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    const boxFlowers = [[-28.4, -26, '#f28fa8'], [-24.4, -27.6, '#ffd166'], [-20.4, -26.2, '#f28fa8'], [-16.4, -27.4, '#d9b8ff'], [-12.4, -26.2, '#ffd166']];
    for (let i = 0; i < boxFlowers.length; i++) {
      const bf = boxFlowers[i];
      fillEllipse(ctx, bf[0] - 1.8, bf[1] + 1.0, 3.4, 2.2, '#5f9645', 'rgba(36,56,28,.55)', 0.9, -0.5);
      fillEllipse(ctx, bf[0] + 1.6, bf[1] + 1.2, 3.2, 2.0, '#6ca24b', 'rgba(36,56,28,.55)', 0.9, 0.5);
      fillEllipse(ctx, bf[0], bf[1], 2.8, 2.6, bf[2], 'rgba(76,46,28,.62)', 1.0);
      fillEllipse(ctx, bf[0], bf[1], 1.0, 0.9, '#fff3c0', null, 0);
    }

    // 木门 + 圆窗
    rrPath(ctx, 4, -39.5, 24, 30.5, 3);
    ctx.fillStyle = '#f6e8c9';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    rrPath(ctx, 7.4, -36.4, 17.2, 27.4, 6);
    const dgp = ctx.createLinearGradient(7, -36, 25, -9);
    dgp.addColorStop(0, '#a57448');
    dgp.addColorStop(0.6, '#8c5d39');
    dgp.addColorStop(1, '#6f482c');
    ctx.fillStyle = dgp;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, -35.4); ctx.lineTo(16, -9.4);
    ctx.strokeStyle = 'rgba(52,32,18,.58)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    fillEllipse(ctx, 16, -29.6, 4.2, 4.2, '#f6e8c9', INK, 1.6);
    fillEllipse(ctx, 16, -29.6, 2.7, 2.7, '#ffe08a', 'rgba(74,46,24,.8)', 1.1);
    ctx.beginPath();
    ctx.moveTo(16, -32.2); ctx.lineTo(16, -27);
    ctx.moveTo(13.4, -29.6); ctx.lineTo(18.6, -29.6);
    ctx.strokeStyle = 'rgba(74,46,24,.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    fillEllipse(ctx, 21.6, -21.4, 1.7, 1.7, '#f0cb74', INK, 1.1);
    fillEllipse(ctx, 21.2, -21.8, 0.6, 0.6, 'rgba(255,250,224,.9)');
    // 门前石阶
    rrPath(ctx, 1.4, -10.6, 29.6, 5.6, 2.2);
    ctx.fillStyle = '#c4b596';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 爬墙常春藤
    const ivy = [[-33, -40, 2.6], [-30.6, -34.4, 2.4], [-33.4, -27.4, 2.8], [-31.4, -21, 2.4], [-34, -15, 2.2]];
    for (let i = 0; i < ivy.length; i++) {
      leaf(ctx, ivy[i][0], ivy[i][1], 7.4, 3.2, i % 2 ? 0.5 : -0.4, i % 2 ? '#79a856' : '#69974a', 'rgba(36,54,28,.7)', 1.1, null);
    }
    ctx.beginPath();
    ctx.moveTo(-32.6, -43);
    ctx.quadraticCurveTo(-29.6, -32, -33.4, -18);
    ctx.strokeStyle = 'rgba(70,98,52,.8)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawWindmill(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 5, 2.5, 38, 10, 'rgba(22,34,22,.3)');

    // 石砌基座
    rrPath(ctx, -21, -23, 42, 23, 3);
    const bg = ctx.createLinearGradient(-21, 0, 21, 0);
    bg.addColorStop(0, '#c9a883');
    bg.addColorStop(0.6, '#af8d6c');
    bg.addColorStop(1, '#8e7055');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (let r = 0; r < 2; r++) {
      const yy = -16 + r * 8;
      ctx.beginPath();
      ctx.moveTo(-20, yy); ctx.lineTo(20, yy);
      ctx.strokeStyle = 'rgba(72,54,36,.42)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const sx = -15 + i * 8 + (r % 2) * 4;
        ctx.beginPath();
        ctx.moveTo(sx, yy); ctx.lineTo(sx, yy + 7);
        ctx.strokeStyle = 'rgba(72,54,36,.34)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }
    // 小木门
    rrPath(ctx, -6, -20, 12, 18, 5);
    ctx.fillStyle = '#80593a';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    fillEllipse(ctx, 2.6, -10.5, 1.2, 1.2, '#f0cb74', 'rgba(56,36,20,.8)', 0.6);

    // 塔身
    ctx.beginPath();
    ctx.moveTo(-18, -20);
    ctx.lineTo(-11.5, -71);
    ctx.lineTo(11.5, -71);
    ctx.lineTo(18, -20);
    ctx.closePath();
    const tg = ctx.createLinearGradient(-18, 0, 18, 0);
    tg.addColorStop(0, '#f7ead0');
    tg.addColorStop(0.5, '#ecd8b0');
    tg.addColorStop(0.82, '#d3b78a');
    tg.addColorStop(1, '#ad8c64');
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.7;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 横向木箍
    for (let k = 0; k < 3; k++) {
      const yy = -33 - k * 13;
      const hw = 17.6 - ((yy + 20) / -51) * 6.6;
      ctx.beginPath();
      ctx.moveTo(-hw, yy);
      ctx.quadraticCurveTo(0, yy + 2.2, hw, yy);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = k % 2 ? '#c69660' : '#b48552';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }
    // 塔身竖纹
    ctx.strokeStyle = 'rgba(122,88,52,.28)';
    ctx.lineWidth = 1.3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6.5, -24);
      ctx.lineTo(i * 4.4, -68);
      ctx.stroke();
    }
    // 小圆窗
    glowDot(ctx, 0, -47, 14, 'rgba(255,221,128,.8)', 0.5);
    fillEllipse(ctx, 0, -47, 6.4, 6.4, '#f6e6c4', INK, 2);
    fillEllipse(ctx, 0, -47, 4.1, 4.1, '#ffe08a', 'rgba(74,46,24,.85)', 1.2);
    ctx.beginPath();
    ctx.moveTo(0, -50.6); ctx.lineTo(0, -43.4);
    ctx.moveTo(-3.8, -47); ctx.lineTo(3.8, -47);
    ctx.strokeStyle = 'rgba(74,46,24,.82)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 环形观景台
    rrPath(ctx, -26, -34.5, 52, 5.2, 2.6);
    const gg = ctx.createLinearGradient(0, -34, 0, -29);
    gg.addColorStop(0, '#cf9f66');
    gg.addColorStop(1, '#996c40');
    ctx.fillStyle = gg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-25, -43); ctx.lineTo(25, -43);
    ctx.stroke();
    ctx.strokeStyle = '#c69560';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-25, -43); ctx.lineTo(25, -43);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const px = -25 + i * 10;
      ctx.beginPath();
      ctx.moveTo(px, -43); ctx.lineTo(px, -33.6);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, -43); ctx.lineTo(px, -33.6);
      ctx.strokeStyle = '#bf8e59';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 穹顶
    ctx.beginPath();
    ctx.moveTo(-15, -70);
    ctx.quadraticCurveTo(-17, -83, 0, -93);
    ctx.quadraticCurveTo(17, -83, 15, -70);
    ctx.closePath();
    const cg = ctx.createLinearGradient(-15, -92, 15, -70);
    cg.addColorStop(0, '#d27c57');
    cg.addColorStop(0.55, '#b25c41');
    cg.addColorStop(1, '#883e30');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-4, -82, 8.4, 6.2, -0.6, Math.PI * 1.06, Math.PI * 1.52);
    ctx.strokeStyle = 'rgba(255,222,188,.44)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15.4, -70.6);
    ctx.quadraticCurveTo(0, -73.6, 15.4, -70.6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    fillEllipse(ctx, 0, -95, 3.0, 3.0, '#f0cb74', INK, 1.7);
    ctx.beginPath();
    ctx.moveTo(0, -98);
    ctx.lineTo(1.4, -102.4);
    ctx.lineTo(-1.6, -101);
    ctx.closePath();
    ctx.fillStyle = '#f0cb74';
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,50,24,.82)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 四叶风车
    ctx.save();
    ctx.translate(0, -80);
    for (let b = 0; b < 4; b++) {
      ctx.save();
      ctx.rotate(b * (Math.PI / 2) + 0.62);
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(0, -48);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#97673b';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,182,.4)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-1, 0); ctx.lineTo(-1, -46);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2.4, -46);
      ctx.lineTo(16.2, -40);
      ctx.lineTo(16.2, -11.5);
      ctx.lineTo(2.4, -8.5);
      ctx.closePath();
      const sg2 = ctx.createLinearGradient(2, -46, 16, -10);
      sg2.addColorStop(0, '#fdf5e2');
      sg2.addColorStop(1, '#e7d4b0');
      ctx.fillStyle = sg2;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130,92,54,.7)';
      ctx.lineWidth = 1.2;
      for (let k = 1; k <= 3; k++) {
        const yy = -46 + k * 8.4;
        ctx.beginPath();
        ctx.moveTo(3.2, yy + 0.4);
        ctx.lineTo(15.4, yy + 3.0);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(8.8, -43);
      ctx.lineTo(9.6, -10.4);
      ctx.stroke();
      ctx.strokeStyle = '#c95b45';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(2.2, -45.2); ctx.lineTo(16.4, -39.2);
      ctx.moveTo(2.2, -9.4); ctx.lineTo(16.4, -12.4);
      ctx.stroke();
      ctx.restore();
    }
    fillEllipse(ctx, 0, 0, 6.4, 6.4, '#7f5734', INK, 2.2);
    fillEllipse(ctx, 0, 0, 3.0, 3.0, '#f0cb74', INK, 1.3);
    fillEllipse(ctx, -0.8, -0.9, 1.0, 1.0, 'rgba(255,251,220,.9)');
    ctx.restore();

    drawGrassTuft(ctx, -22, 3, 0.9, false);
    drawGrassTuft(ctx, 21, 4, 0.8, true);
    drawDaisy(ctx, 15, 5, 0.9, 533);
    drawWildflower(ctx, -15, 4, '#ffd0df', 0.8, 534);
    ctx.restore();
  }

  function drawWell(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 4, 2, 32, 9, 'rgba(24,36,20,.28)');

    // 井身石砌圆筒
    ctx.beginPath();
    ctx.moveTo(-21, -25);
    ctx.lineTo(-21, -8);
    ctx.quadraticCurveTo(-21, 1, 0, 2);
    ctx.quadraticCurveTo(21, 1, 21, -8);
    ctx.lineTo(21, -25);
    ctx.closePath();
    const wg2 = ctx.createLinearGradient(-21, 0, 21, 0);
    wg2.addColorStop(0, '#d5cab0');
    wg2.addColorStop(0.48, '#bdb197');
    wg2.addColorStop(1, '#8d8169');
    ctx.fillStyle = wg2;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    const rows = [-19, -13, -7];
    for (let ri = 0; ri < rows.length; ri++) {
      const yy = rows[ri];
      ctx.beginPath();
      ctx.moveTo(-21, yy);
      ctx.quadraticCurveTo(0, yy + 4.2, 21, yy);
      ctx.strokeStyle = 'rgba(74,64,48,.46)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const sx = -16 + i * 8 + (ri % 2) * 4;
        ctx.beginPath();
        ctx.moveTo(sx, yy + 0.8);
        ctx.lineTo(sx, yy + 5);
        ctx.strokeStyle = 'rgba(74,64,48,.36)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }
    fillEllipse(ctx, -13, -3, 4.6, 2.6, 'rgba(112,148,86,.78)', null, 0, 0.2);

    // 井沿
    fillEllipse(ctx, 0, -25, 22, 8.2, '#ddd4bc', INK, 2.5);
    fillEllipse(ctx, 0, -25.6, 15.5, 5.2, '#3c352b', '#5e523d', 1.6);
    fillEllipse(ctx, 1.6, -25.2, 10.2, 3.0, '#2c2822');
    fillEllipse(ctx, -2, -25.6, 6, 1.4, 'rgba(128,199,220,.55)', null, 0, -0.1);

    // 木柱
    [-18, 14.6].forEach(function (px) {
      rrPath(ctx, px, -54, 5.2, 30, 2);
      const pg = ctx.createLinearGradient(px, 0, px + 5.2, 0);
      pg.addColorStop(0, '#c59a67');
      pg.addColorStop(1, '#805a38');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // 辘轳横轴 + 摇把
    rrPath(ctx, -17.5, -45, 36, 4.8, 2.2);
    ctx.fillStyle = '#a4774c';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(19, -42.6);
    ctx.lineTo(25, -42.6);
    ctx.lineTo(25, -35.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#b8895a';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    fillEllipse(ctx, 25, -34.4, 2.6, 2.6, '#d9b17a', INK, 1.4);

    // 绳 + 木桶
    ctx.beginPath();
    ctx.moveTo(3, -40.5);
    ctx.lineTo(3, -31);
    ctx.strokeStyle = '#6c5638';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rrPath(ctx, -3.6, -31, 13.2, 11, 2.4);
    const bk = ctx.createLinearGradient(-3.6, 0, 9.6, 0);
    bk.addColorStop(0, '#c09059');
    bk.addColorStop(1, '#85603d');
    ctx.fillStyle = bk;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3.6, -27); ctx.lineTo(9.6, -27);
    ctx.moveTo(-3.6, -23); ctx.lineTo(9.6, -23);
    ctx.strokeStyle = 'rgba(62,42,24,.62)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    fillEllipse(ctx, 3, -31, 4.4, 1.5, 'rgba(128,199,220,.8)');

    // 小瓦顶
    ctx.beginPath();
    ctx.moveTo(-29, -51);
    ctx.lineTo(0, -69);
    ctx.lineTo(29, -51);
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, -69, 0, -50);
    rg.addColorStop(0, '#d6855a');
    rg.addColorStop(0.55, '#ba6446');
    rg.addColorStop(1, '#8f4734');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(98,46,32,.45)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 3; r++) {
      const yy = -64.4 + r * 4.8;
      const hw = ((yy + 69) / 18) * 29;
      ctx.beginPath();
      ctx.moveTo(-hw, yy);
      ctx.quadraticCurveTo(0, yy + 2.4, hw, yy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -68.4);
    ctx.lineTo(0, -51.4);
    ctx.strokeStyle = 'rgba(98,46,32,.36)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    rrPath(ctx, -30, -53, 60, 4.6, 2.2);
    ctx.fillStyle = '#a97a4c';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    drawDaisy(ctx, -23, 2, 0.86, 611);
    drawWildflower(ctx, 23, 3, '#ffd0df', 0.82, 612);
    drawGrassTuft(ctx, -16, 4, 0.8, false);
    ctx.restore();
  }

  function drawBee(ctx, x, y, s, seed) {
    const rand = rng((seed || 1) * 7 + 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.7);
    ctx.scale(s, s);
    fillEllipse(ctx, -1.6, -2.4, 3.0, 2.0, 'rgba(240,248,255,.72)', 'rgba(90,82,58,.5)', 0.7, -0.5);
    fillEllipse(ctx, 1.4, -2.2, 2.6, 1.8, 'rgba(240,248,255,.66)', 'rgba(90,82,58,.5)', 0.7, 0.45);
    fillEllipse(ctx, 0, 0, 3.3, 2.3, '#f2c244', 'rgba(58,40,20,.82)', 1.0, 0);
    ctx.beginPath();
    ctx.moveTo(-0.4, -2.1); ctx.lineTo(-0.8, 2.1);
    ctx.moveTo(1.2, -1.9); ctx.lineTo(1.0, 1.9);
    ctx.strokeStyle = 'rgba(58,38,18,.86)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    fillEllipse(ctx, 3.4, -0.2, 1.5, 1.5, '#4a3a26');
    ctx.beginPath();
    ctx.moveTo(-5, 0.8);
    ctx.quadraticCurveTo(-9, 2.4, -12, 0.2);
    ctx.setLineDash([1.8, 2.2]);
    ctx.strokeStyle = 'rgba(96,80,44,.5)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawBeehive(ctx, x, y, s, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 2.4, 1.4, 15, 4.6, 'rgba(26,34,18,.28)');
    rrPath(ctx, -11, -11, 3.6, 12, 1.2);
    ctx.fillStyle = '#9a7047';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    rrPath(ctx, 7.4, -11, 3.6, 12, 1.2);
    ctx.fillStyle = '#8c633e';
    ctx.fill();
    ctx.stroke();
    rrPath(ctx, -14, -15, 28, 5, 2);
    ctx.fillStyle = '#b38555';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    function traceHive() {
      ctx.beginPath();
      ctx.moveTo(-13, -15);
      ctx.bezierCurveTo(-15.5, -33, -9.5, -47, 0, -47);
      ctx.bezierCurveTo(9.5, -47, 15.5, -33, 13, -15);
      ctx.closePath();
    }
    traceHive();
    const hg = ctx.createLinearGradient(-13, -46, 13, -15);
    hg.addColorStop(0, '#fae08d');
    hg.addColorStop(0.45, '#eac05c');
    hg.addColorStop(1, '#c69336');
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = '#5e431f';
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    traceHive();
    ctx.clip();
    for (let yy = -19; yy >= -43; yy -= 5) {
      const tt = (yy + 15) / -32;
      const hw = 13 * Math.sqrt(Math.max(0.06, 1 - tt * tt));
      ctx.beginPath();
      ctx.moveTo(-hw, yy);
      ctx.quadraticCurveTo(0, yy + 3.0, hw, yy);
      ctx.strokeStyle = 'rgba(118,80,30,.62)';
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-hw * 0.9, yy + 2.2);
      ctx.quadraticCurveTo(0, yy + 5.0, hw * 0.9, yy + 2.2);
      ctx.strokeStyle = 'rgba(255,241,184,.4)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    const rand = rng((seed || 1) * 13 + 4);
    for (let i = 0; i < 14; i++) fillEllipse(ctx, -9 + rand() * 18, -41 + rand() * 24, 0.9, 0.7, 'rgba(120,80,28,.46)');
    fillEllipse(ctx, -6, -37, 3.2, 5.2, 'rgba(255,244,190,.42)', null, 0, 0.4);
    ctx.restore();
    fillEllipse(ctx, 0, -17.2, 2.7, 3.0, '#4a2e18', 'rgba(58,38,20,.9)', 1.1);
    rrPath(ctx, -4.4, -14.4, 8.8, 3.4, 1.4);
    ctx.fillStyle = '#b38555';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawBee(ctx, -18, -36, 0.95, 31);
    drawBee(ctx, 15, -29, 0.86, 32);
    drawBee(ctx, 21, -43, 0.8, 33);
    ctx.restore();
  }

  function drawCrate(ctx, x, y, s, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 2.4, 1.6, 19, 5.2, 'rgba(26,34,18,.28)');
    rrPath(ctx, -15, -21, 30, 22, 2.4);
    const cg = ctx.createLinearGradient(0, -21, 0, 1);
    cg.addColorStop(0, '#cb9d68');
    cg.addColorStop(0.55, '#aa7b4d');
    cg.addColorStop(1, '#875d39');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.stroke();
    drawCabbage(ctx, -7.5, -20, 6.4, 41, 'lime');
    drawCabbage(ctx, 3.6, -22, 6.8, 42, 'green');
    fillEllipse(ctx, 9.2, -17.6, 4.0, 3.8, '#e0513d', '#4c251a', 1.4);
    fillEllipse(ctx, 8.0, -18.8, 1.2, 1.2, 'rgba(255,240,210,.86)');
    fillEllipse(ctx, -1.2, -17.4, 3.6, 3.4, '#f0a13d', '#5a361b', 1.3);
    ctx.beginPath();
    ctx.moveTo(-14, -13.5); ctx.lineTo(14, -13.5);
    ctx.moveTo(-14, -6.5); ctx.lineTo(14, -6.5);
    ctx.strokeStyle = 'rgba(74,48,26,.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rrPath(ctx, -16, -21.5, 4.4, 23, 1.6);
    ctx.fillStyle = '#d3a673';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rrPath(ctx, 11.6, -21.5, 4.4, 23, 1.6);
    ctx.fillStyle = '#bd8f5d';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-11.6, -3.4); ctx.lineTo(11.6, -17);
    ctx.strokeStyle = 'rgba(78,50,28,.72)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,195,146,.6)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    const nails = [[-13.8, -19.2], [13.8, -19.2], [-13.8, -1.8], [13.8, -1.8]];
    for (let i = 0; i < nails.length; i++) fillEllipse(ctx, nails[i][0], nails[i][1], 1.1, 1.1, '#f0d596', 'rgba(60,40,22,.8)', 0.6);
    ctx.restore();
  }

  function drawScarecrow(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 3, 1, 19, 5.4, 'rgba(24,32,18,.3)');
    // 立柱
    rrPath(ctx, -2.8, -40, 5.6, 41, 2.2);
    const wpg = ctx.createLinearGradient(-2.8, 0, 2.8, 0);
    wpg.addColorStop(0, '#b68a59');
    wpg.addColorStop(1, '#7c5836');
    ctx.fillStyle = wpg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    // 横杆 + 杆端稻草
    ctx.save();
    ctx.translate(0, -47);
    ctx.rotate(-0.05);
    rrPath(ctx, -27, -2.8, 54, 5.6, 2.6);
    ctx.fillStyle = '#a87b4e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-26, -1 + i * 1.5);
      ctx.lineTo(-34 - (i % 2) * 3, -4 + i * 2.6);
      ctx.moveTo(26, -1 + i * 1.5);
      ctx.lineTo(34 + (i % 2) * 3, -4 + i * 2.6);
      ctx.strokeStyle = '#e6c15f';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();

    // 格子衬衫
    function traceShirt() {
      ctx.beginPath();
      ctx.moveTo(-15, -59);
      ctx.quadraticCurveTo(0, -63, 15, -59);
      ctx.lineTo(13.5, -43);
      ctx.lineTo(12, -23);
      ctx.quadraticCurveTo(0, -20, -12, -23);
      ctx.lineTo(-13.5, -43);
      ctx.closePath();
    }
    traceShirt();
    const sgp = ctx.createLinearGradient(-14, -60, 12, -22);
    sgp.addColorStop(0, '#d97455');
    sgp.addColorStop(0.55, '#c35a42');
    sgp.addColorStop(1, '#a24633');
    ctx.fillStyle = sgp;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    traceShirt();
    ctx.clip();
    for (let yy = -55; yy < -24; yy += 8) {
      ctx.beginPath();
      ctx.moveTo(-18, yy);
      ctx.lineTo(18, yy + 0.6);
      ctx.strokeStyle = 'rgba(255,226,184,.42)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    for (let xx = -12; xx <= 12; xx += 7) {
      ctx.beginPath();
      ctx.moveTo(xx, -62);
      ctx.lineTo(xx + 1, -20);
      ctx.strokeStyle = 'rgba(255,226,184,.3)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();

    // 袖子
    const sleeves = [[-31, -50.4], [14, -51.4]];
    for (let pi = 0; pi < sleeves.length; pi++) {
      const p = sleeves[pi];
      rrPath(ctx, p[0], p[1], 17, 11, 4.2);
      ctx.fillStyle = pi ? '#b84f3b' : '#cc6349';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p[0] + 2, p[1] + 4.6);
      ctx.lineTo(p[0] + 15, p[1] + 4.6);
      ctx.strokeStyle = 'rgba(255,226,184,.4)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      const sx2 = pi ? p[0] + 17 : p[0];
      const dir = pi ? 1 : -1;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(sx2, p[1] + 4 + k * 1.6);
        ctx.lineTo(sx2 + dir * (5 + k), p[1] + 4.4 + k * 2.4);
        ctx.strokeStyle = '#e8c568';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    // 背带裤
    rrPath(ctx, -10.4, -46, 20.8, 21, 3.4);
    const dgp = ctx.createLinearGradient(-10, -46, 10, -24);
    dgp.addColorStop(0, '#7da3c5');
    dgp.addColorStop(1, '#527699');
    ctx.fillStyle = dgp;
    ctx.fill();
    ctx.strokeStyle = '#283a4c';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.strokeStyle = '#2b3e52';
    ctx.lineWidth = 5.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8.6, -45); ctx.lineTo(-12.4, -56);
    ctx.moveTo(8.6, -45); ctx.lineTo(12.4, -56);
    ctx.stroke();
    ctx.strokeStyle = '#6f96b8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-8.6, -45); ctx.lineTo(-12.4, -56);
    ctx.moveTo(8.6, -45); ctx.lineTo(12.4, -56);
    ctx.stroke();
    fillEllipse(ctx, -7, -44.4, 2.0, 2.0, '#f0cb74', INK, 1.1);
    fillEllipse(ctx, 7, -44.4, 2.0, 2.0, '#f0cb74', INK, 1.1);
    rrPath(ctx, 1.4, -36, 6.6, 6.2, 1.2);
    ctx.fillStyle = '#d9b46e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,44,26,.68)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 麻布袋头
    fillEllipse(ctx, 0, -66, 11.4, 10.8, '#dec68f', '#4d3a22', 2.2);
    fillEllipse(ctx, 3.4, -63, 8.2, 8.2, 'rgba(150,116,68,.24)');
    const eyes = [[-4.4, -67.2], [4.4, -67.2]];
    for (let i = 0; i < eyes.length; i++) {
      fillEllipse(ctx, eyes[i][0], eyes[i][1], 1.9, 1.9, i ? '#3d2c1e' : '#4d3826', 'rgba(40,26,14,.9)', 0.8);
      fillEllipse(ctx, eyes[i][0] - 0.6, eyes[i][1] - 0.6, 0.6, 0.6, 'rgba(255,246,220,.85)');
    }
    fillEllipse(ctx, -7.6, -62.4, 2.6, 1.7, 'rgba(226,124,108,.5)');
    fillEllipse(ctx, 7.6, -62.4, 2.6, 1.7, 'rgba(226,124,108,.5)');
    ctx.beginPath();
    ctx.moveTo(-4.6, -61.4);
    ctx.quadraticCurveTo(-1.8, -58.6, 0, -60.6);
    ctx.quadraticCurveTo(1.8, -58.6, 4.6, -61.4);
    ctx.strokeStyle = '#5c4528';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 2.6 - 0.8, -61.8);
      ctx.lineTo(k * 2.6 + 0.8, -59.8);
      ctx.strokeStyle = '#5c4528';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 草帽
    fillEllipse(ctx, 0, -74, 17.4, 4.8, '#edcc71', '#4f3a20', 2.1);
    ctx.beginPath();
    ctx.moveTo(-8.4, -75);
    ctx.quadraticCurveTo(-8.8, -85, 0, -86);
    ctx.quadraticCurveTo(8.8, -85, 8.4, -75);
    ctx.closePath();
    const hg2 = ctx.createLinearGradient(-8, -86, 8, -74);
    hg2.addColorStop(0, '#f1d47c');
    hg2.addColorStop(1, '#c99d45');
    ctx.fillStyle = hg2;
    ctx.fill();
    ctx.strokeStyle = '#4f3a20';
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -78.4);
    ctx.quadraticCurveTo(0, -76, 8, -78.4);
    ctx.strokeStyle = '#b8503a';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    drawDaisy(ctx, -6.4, -78.6, 0.74, 515);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(-9.6 + k * 1.6, -72.4);
      ctx.lineTo(-12.4 + k * 2.2, -69.6 + (k % 2) * 1.4);
      ctx.strokeStyle = '#e2bb58';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 右臂上的小乌鸦
    ctx.save();
    ctx.translate(22.4, -54.2);
    fillEllipse(ctx, 0, 0, 5.8, 4.2, '#3c3544', '#1d1a24', 1.5, 0.16);
    fillEllipse(ctx, 4.4, -3.6, 3.2, 3.0, '#3c3544', '#1d1a24', 1.5);
    ctx.beginPath();
    ctx.moveTo(7.0, -4.0);
    ctx.lineTo(11.4, -2.8);
    ctx.lineTo(7.2, -2.0);
    ctx.closePath();
    ctx.fillStyle = '#ecb44f';
    ctx.fill();
    ctx.strokeStyle = '#3f2c1b';
    ctx.lineWidth = 1;
    ctx.stroke();
    fillEllipse(ctx, 5.0, -4.4, 0.95, 0.95, '#fff8e8', 'rgba(30,24,20,.8)', 0.5);
    fillEllipse(ctx, 5.2, -4.3, 0.45, 0.45, '#1c1612');
    ctx.beginPath();
    ctx.moveTo(-5, 0.4);
    ctx.lineTo(-11.4, 3.0);
    ctx.lineTo(-5.6, 2.6);
    ctx.closePath();
    ctx.fillStyle = '#342e3c';
    ctx.fill();
    ctx.strokeStyle = '#1d1a24';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1.4, 3.6); ctx.lineTo(-1.0, 6.2);
    ctx.moveTo(1.8, 3.6); ctx.lineTo(2.2, 6.2);
    ctx.strokeStyle = '#33291f';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    drawGrassTuft(ctx, -13, 2, 0.86, false, true);
    drawGrassTuft(ctx, 12, 2.4, 0.78, true, true);
    ctx.restore();
  }

  /* ---------- 7.3 篱笆 / 麦田 / 菜畦 / 南瓜 / 向日葵 ---------- */

  function bentLine(x1, y1, x2, y2, bend, n) {
    const pts = [];
    const N = n || 14;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / len) * bend;
    const cy = my + (dx / len) * bend;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      pts.push([u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]);
    }
    return pts;
  }

  function drawFenceRun(ctx, pts, opts) {
    const o = opts || {};
    const h = o.h || 24;
    const gap = o.gap || 27;
    const posts = [];
    posts.push([pts[0][0], pts[0][1]]);
    let acc = 0;
    let prev = pts[0];
    for (let i = 1; i < pts.length; i++) {
      let ax = prev[0], ay = prev[1];
      const bx = pts[i][0], by = pts[i][1];
      let seg = Math.hypot(bx - ax, by - ay);
      while (acc + seg >= gap) {
        const t = (gap - acc) / seg;
        const nx = ax + (bx - ax) * t, ny = ay + (by - ay) * t;
        posts.push([nx, ny]);
        ax = nx; ay = ny;
        seg = Math.hypot(bx - ax, by - ay);
        acc = 0;
      }
      acc += seg;
      prev = [bx, by];
    }
    function traceRail(oy) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1] - oy);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] - oy);
    }
    // 横栏
    const rails = [h * 0.43, h * 0.8];
    for (let ri = 0; ri < rails.length; ri++) {
      const ry = rails[ri];
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traceRail(ry);
      ctx.strokeStyle = 'rgba(26,32,18,.26)';
      ctx.lineWidth = 5.6;
      ctx.stroke();
      traceRail(ry);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();
      traceRail(ry);
      ctx.strokeStyle = ri ? '#c9995f' : '#b98a54';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      traceRail(ry + 1.1);
      ctx.strokeStyle = 'rgba(248,220,170,.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    // 立柱
    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      const topY = p[1] - h - 2;
      fillEllipse(ctx, p[0] + 2.4, p[1] + 1.6, 6, 2.2, 'rgba(24,32,20,.3)');
      rrPath(ctx, p[0] - 3.0, topY, 6.0, h + 3.4, 2.0);
      const pg = ctx.createLinearGradient(p[0] - 3, 0, p[0] + 3, 0);
      pg.addColorStop(0, '#e0b27a');
      pg.addColorStop(0.52, '#bf8d57');
      pg.addColorStop(1, '#91673d');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.lineJoin = 'round';
      ctx.stroke();
      fillEllipse(ctx, p[0] - 0.8, topY + 1.8, 2.0, 1.4, 'rgba(255,240,204,.55)');
      fillEllipse(ctx, p[0], p[1] - h * 0.43, 1.2, 1.2, 'rgba(58,40,24,.72)');
      fillEllipse(ctx, p[0], p[1] - h * 0.8, 1.2, 1.2, 'rgba(58,40,24,.72)');
    }
  }

  function drawWheatField(ctx, x, y, w, h, seed, opts) {
    const o = opts || {};
    const rand = rng((seed || 1) * 53 + 17);
    ctx.save();
    fillEllipse(ctx, x + w / 2 + 3, y + h - 2, w * 0.5 + 2, 9, 'rgba(28,34,16,.24)');

    // 田边先探出一圈麦穗，打破规整矩形轮廓，让“麦田”一眼可读
    const earCols = ['#f6d77a', '#e8bc55', '#d8a944', '#f2cf6b'];
    function spike(px, py, len, lean) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + lean * 0.3, py - len * 0.5, px + lean, py - len);
      ctx.strokeStyle = '#b98937';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.stroke();
      fillEllipse(ctx, px + lean, py - len - 3.2, 2.0, 4.3, earCols[Math.floor(rand() * earCols.length)], 'rgba(112,76,28,.72)', 0.9, lean * 0.07);
      ctx.beginPath();
      ctx.moveTo(px + lean - 0.4, py - len - 5.6); ctx.lineTo(px + lean - 2.0, py - len - 10);
      ctx.moveTo(px + lean + 0.6, py - len - 5.6); ctx.lineTo(px + lean + 2.4, py - len - 9.6);
      ctx.strokeStyle = 'rgba(226,184,96,.82)';
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }
    for (let px = x + 9; px < x + w - 8; px += 5.2 + rand() * 2.2) {
      spike(px, y + 3.4, 6 + rand() * 6, (rand() - 0.5) * 5.5);
    }
    for (let py = y + 10; py < y + h - 8; py += 7 + rand() * 3) {
      spike(x + 4.6, py, 4.4 + rand() * 4.4, -2.6 - rand() * 3.6);
      spike(x + w - 4.6, py, 4.4 + rand() * 4.4, 2.6 + rand() * 3.6);
    }

    function traceField(inset) {
      const i = inset || 0;
      ctx.beginPath();
      ctx.moveTo(x + i + 8, y + i);
      ctx.lineTo(x + w - i - 7, y + i + 1.4);
      ctx.quadraticCurveTo(x + w - i, y + i + 2, x + w - i + 0.6, y + i + 9);
      ctx.lineTo(x + w - i - 0.6, y + h - i - 7);
      ctx.quadraticCurveTo(x + w - i - 1, y + h - i, x + w - i - 8, y + h - i - 0.4);
      ctx.lineTo(x + i + 9, y + h - i + 0.6);
      ctx.quadraticCurveTo(x + i, y + h - i, x + i - 0.4, y + h - i - 8);
      ctx.lineTo(x + i + 0.4, y + i + 9);
      ctx.quadraticCurveTo(x + i, y + i + 1, x + i + 8, y + i);
      ctx.closePath();
    }
    traceField(0);
    const fg = ctx.createLinearGradient(0, y, 0, y + h);
    fg.addColorStop(0, '#dcb655');
    fg.addColorStop(0.4, '#efd070');
    fg.addColorStop(0.78, '#e0b953');
    fg.addColorStop(1, '#bd913d');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = '#6e5028';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    traceField(0);
    ctx.clip();
    const rows = o.rows || Math.max(3, Math.round(h / 14));
    const bandH = (h - 10) / rows;
    const step = o.step || 6.2;
    for (let r = 0; r < rows; r++) {
      const bandTop = y + 5 + r * bandH;
      ctx.beginPath();
      ctx.moveTo(x, bandTop + bandH - 2);
      ctx.quadraticCurveTo(x + w * 0.5, bandTop + bandH + 2, x + w, bandTop + bandH - 3);
      ctx.strokeStyle = 'rgba(122,86,34,.45)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, bandTop - 0.4);
      ctx.quadraticCurveTo(x + w * 0.5, bandTop + 1.8, x + w, bandTop - 0.8);
      ctx.strokeStyle = 'rgba(255,240,172,.4)';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      for (let px = x + 4 + (r % 2) * step * 0.5; px < x + w - 4; px += step) {
        const jitter = (rand() - 0.5) * 2;
        const baseY = bandTop + bandH * 0.78 + (rand() - 0.5) * 3;
        const len = 7 + rand() * 5;
        const sway = (rand() - 0.5) * 4.5;
        const topX = px + jitter + sway, topY = baseY - len;
        ctx.beginPath();
        ctx.moveTo(px + jitter, baseY);
        ctx.quadraticCurveTo(px + jitter + sway * 0.25, baseY - len * 0.5, topX, topY);
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(151,108,42,.8)' : 'rgba(186,138,54,.82)';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.stroke();
        fillEllipse(ctx, topX, topY - 1.2, 1.45, 3.1, rand() > 0.45 ? '#f9dc82' : '#edc25d', 'rgba(112,76,28,.68)', 0.75, sway * 0.06);
        ctx.beginPath();
        ctx.moveTo(topX, topY - 4); ctx.lineTo(topX - 1.4, topY - 7.2);
        ctx.moveTo(topX + 0.4, topY - 4); ctx.lineTo(topX + 1.8, topY - 7);
        ctx.strokeStyle = 'rgba(226,184,96,.72)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    fillEllipse(ctx, x + w * 0.3, y + 2, w * 0.42, 6, 'rgba(255,244,186,.26)');
    fillEllipse(ctx, x + w * 0.55, y + h - 1, w * 0.5, 6, 'rgba(110,76,30,.22)');
    ctx.restore();
    // 田边零散麦穗 / 小野花
    const cols = o.flowers || ['#f7f2e0', '#ffd45a', '#c7d7ff', '#f6a4b8'];
    for (let i = 0; i < 10; i++) {
      const fx = x + 10 + rand() * (w - 20);
      const fy = y + h + 2 + rand() * 4;
      if (rand() < 0.5) {
        const col = cols[Math.floor(rand() * cols.length)];
        for (let k = 0; k < 3; k++) fillEllipse(ctx, fx + k * 3.2 - 3, fy - 6 - (k % 2) * 2, 2.2, 1.6, col, 'rgba(70,48,28,.55)', 0.8, k * 0.8);
        fillEllipse(ctx, fx, fy - 6, 1.4, 1.4, '#f6c847', 'rgba(74,46,24,.7)', 0.7);
      } else {
        drawGrassTuft(ctx, fx, fy, 0.7 + rand() * 0.3, false, true);
      }
    }
    ctx.restore();
  }

  function drawCarrotTop(ctx, x, y, s, seed) {
    const rand = rng((seed || 1) * 17 + 9);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 0.8, 1.2, 4.4, 2.2, 'rgba(22,34,16,.26)');
    fillEllipse(ctx, 0, 0.4, 3.6, 2.6, '#e98a38', '#6c3d1c', 1.3);
    fillEllipse(ctx, -1.0, -0.4, 1.2, 0.7, 'rgba(255,214,150,.6)', null, 0, -0.3);
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.34 + (rand() - 0.5) * 0.15;
      const len = 8 + rand() * 5;
      const ex = Math.cos(a) * len, ey = Math.sin(a) * len - 1;
      ctx.beginPath();
      ctx.moveTo((i - 2) * 0.7, -0.8);
      ctx.quadraticCurveTo(ex * 0.45 - 1, ey * 0.5, ex, ey);
      ctx.strokeStyle = i % 2 ? '#6fa34c' : '#89b95f';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex * 0.5, ey * 0.55); ctx.lineTo(ex * 0.5 - 2.4, ey * 0.45);
      ctx.moveTo(ex * 0.68, ey * 0.72); ctx.lineTo(ex * 0.68 + 2.2, ey * 0.62);
      ctx.strokeStyle = 'rgba(116,156,78,.82)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawVegBed(ctx, x, y, w, h, kind, seed) {
    ctx.save();
    fillEllipse(ctx, x + w / 2 + 3, y + h + 1, w / 2 + 3, 9, 'rgba(26,36,18,.24)');
    // 木框
    rrPath(ctx, x - 5, y - 5, w + 10, h + 10, 9);
    const fg = ctx.createLinearGradient(0, y - 5, 0, y + h + 5);
    fg.addColorStop(0, '#c7975f');
    fg.addColorStop(0.45, '#a9794a');
    fg.addColorStop(1, '#7f5a37');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    for (let px = x + 22; px < x + w - 12; px += 28) {
      ctx.beginPath();
      ctx.moveTo(px, y - 4);
      ctx.lineTo(px, y + h + 4);
      ctx.strokeStyle = 'rgba(70,44,24,.4)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + 2.2, y - 3);
      ctx.lineTo(2.2 + px, y + h + 3);
      ctx.strokeStyle = 'rgba(255,224,174,.28)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    const corners = [[x - 2, y - 1], [x + w + 2, y - 1], [x - 2, y + h + 1], [x + w + 2, y + h + 1]];
    for (let i = 0; i < corners.length; i++) fillEllipse(ctx, corners[i][0], corners[i][1], 1.5, 1.5, '#e9cf99', 'rgba(60,40,24,.7)', 0.7);
    // 土面
    rrPath(ctx, x, y, w, h, 6);
    const sg = ctx.createLinearGradient(0, y, 0, y + h);
    sg.addColorStop(0, '#8f6e4b');
    sg.addColorStop(0.5, '#7c5e40');
    sg.addColorStop(1, '#654b34');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = '#473321';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.save();
    rrPath(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 5);
    ctx.clip();
    for (let yy = y + 8; yy < y + h - 3; yy += 7) {
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.quadraticCurveTo(x + w * 0.35, yy - 2.4, x + w * 0.62, yy - 0.4);
      ctx.quadraticCurveTo(x + w * 0.85, yy + 1.6, x + w, yy - 0.8);
      ctx.strokeStyle = 'rgba(184,145,104,.34)';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }
    ctx.restore();

    if (kind === 'cabbage') {
      const rowY = [y + h * 0.27, y + h * 0.57, y + h * 0.86];
      for (let r = 0; r < rowY.length; r++) {
        for (let c = 0; c < 5; c++) {
          const px = x + 16 + c * ((w - 32) / 4) + (r % 2) * 2;
          const py = rowY[r] + (c % 2) * 1.2;
          const tones = ['green', 'lime', 'jade', 'lime', 'green'];
          drawCabbage(ctx, px, py, 7.8 + ((r + c) % 3) * 0.5, seed * 10 + r * 7 + c, tones[(c + r * 2) % tones.length]);
        }
      }
    } else if (kind === 'carrot') {
      const rowY = [y + h * 0.25, y + h * 0.56, y + h * 0.86];
      for (let r = 0; r < rowY.length; r++) {
        for (let c = 0; c < 8; c++) {
          const px = x + 10 + c * ((w - 20) / 7) + (r % 2) * 2;
          drawCarrotTop(ctx, px, rowY[r] + (c % 2) * 1.2, 0.92 + ((r + c) % 3) * 0.07, seed * 13 + r * 9 + c);
        }
      }
    } else {
      // mixed：上排小包菜，中排胡萝卜，下排胡萝卜 + 两株生菜
      for (let c = 0; c < 4; c++) {
        const px = x + 18 + c * ((w - 36) / 3);
        drawCabbage(ctx, px, y + h * 0.25, 7.2 + (c % 2) * 0.7, seed * 11 + c, c % 2 ? 'lime' : 'jade');
      }
      const rowY = [y + h * 0.56, y + h * 0.84];
      for (let r = 0; r < rowY.length; r++) {
        for (let c = 0; c < 8; c++) {
          const px = x + 10 + c * ((w - 20) / 7) + (r % 2) * 2;
          drawCarrotTop(ctx, px, rowY[r] + (c % 2) * 1.2, 0.86 + ((r + c) % 3) * 0.07, seed * 13 + r * 9 + c);
        }
      }
    }
    // 床沿一两棵小野花
    drawDaisy(ctx, x + 6, y + h + 4, 0.8, seed + 3);
    drawWildflower(ctx, x + w - 8, y + h + 5, '#ffd0df', 0.76, seed + 4);
    ctx.restore();
  }

  function drawMulchBed(ctx, x, y, w, h, seed) {
    const rand = rng((seed || 1) * 37 + 11);
    ctx.save();
    fillEllipse(ctx, x + w / 2 + 2, y + h - 1, w * 0.5, 7, 'rgba(28,36,18,.25)');
    rrPath(ctx, x, y, w, h, h * 0.42);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#8d6c4a');
    g.addColorStop(0.55, '#775b3e');
    g.addColorStop(1, '#5d4630');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#4a3725';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.save();
    rrPath(ctx, x + 2, y + 2, w - 4, h - 4, h * 0.36);
    ctx.clip();
    for (let k = 0; k < 4; k++) {
      const yy = y + 6 + k * ((h - 8) / 4);
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.quadraticCurveTo(x + w * 0.3, yy - 2.4, x + w * 0.56, yy);
      ctx.quadraticCurveTo(x + w * 0.8, yy + 2, x + w, yy - 1);
      ctx.strokeStyle = 'rgba(188,148,104,.34)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, yy + 2.2);
      ctx.quadraticCurveTo(x + w * 0.3, yy - 0.2, x + w * 0.56, yy + 2.2);
      ctx.strokeStyle = 'rgba(64,44,28,.3)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    for (let i = 0; i < 34; i++) {
      const px = x + 6 + rand() * (w - 12), py = y + 4 + rand() * (h - 8);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 3 + rand() * 4, py - 1 + rand() * 2);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(226,196,120,.6)' : 'rgba(70,50,30,.45)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawVineLeaf(ctx, x, y, s, ang, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-4, -8, -16, -12, -15, -3);
    ctx.bezierCurveTo(-22, -2, -18, 6, -9, 6);
    ctx.bezierCurveTo(-8, 12, 1, 11, 0, 4);
    ctx.bezierCurveTo(1, 11, 8, 12, 9, 6);
    ctx.bezierCurveTo(18, 6, 22, -2, 15, -3);
    ctx.bezierCurveTo(16, -12, 4, -8, 0, 0);
    ctx.closePath();
    ctx.fillStyle = '#639748';
    ctx.fill();
    ctx.strokeStyle = '#355228';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(0, 6);
    ctx.moveTo(0, -1); ctx.lineTo(-10, -4);
    ctx.moveTo(0, -1); ctx.lineTo(10, -4);
    ctx.moveTo(0, 2); ctx.lineTo(-8, 4);
    ctx.moveTo(0, 2); ctx.lineTo(8, 4);
    ctx.strokeStyle = 'rgba(46,84,40,.6)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }

  function drawPumpkin(ctx, x, y, r, seed) {
    const rand = rng((seed || 1) * 23 + 5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.25);
    fillEllipse(ctx, 2.6, r * 0.62, r * 1.12, r * 0.36, 'rgba(26,32,16,.3)');
    fillEllipse(ctx, -r * 0.46, r * 0.02, r * 0.56, r * 0.82, '#e88a33', '#5f3419', 2.2);
    fillEllipse(ctx, r * 0.48, r * 0.02, r * 0.56, r * 0.82, '#dd7a2b', '#5f3419', 2.2);
    ellipse(ctx, 0, 0, r * 0.8, r * 0.9);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, '#ffc062');
    g.addColorStop(0.45, '#f59a3c');
    g.addColorStop(1, '#cc6b24');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#5f3419';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.ellipse(k * r * 0.36, 0, r * 0.3, r * 0.84, k * 0.14, Math.PI * 0.5, Math.PI * 1.5);
      ctx.strokeStyle = 'rgba(110,56,24,.42)';
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }
    fillEllipse(ctx, -r * 0.34, -r * 0.42, r * 0.22, r * 0.32, 'rgba(255,226,160,.58)', null, 0, -0.42);
    fillEllipse(ctx, -r * 0.38, -r * 0.5, r * 0.08, r * 0.13, 'rgba(255,250,224,.7)', null, 0, -0.42);
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 0.82);
    ctx.quadraticCurveTo(-r * 0.12, -r * 1.2, r * 0.14, -r * 1.28);
    ctx.lineTo(r * 0.26, -r * 1.18);
    ctx.quadraticCurveTo(r * 0.08, -r * 1.08, r * 0.16, -r * 0.82);
    ctx.closePath();
    ctx.fillStyle = '#7c9a45';
    ctx.fill();
    ctx.strokeStyle = '#3f5024';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.9, -r * 0.2);
    ctx.quadraticCurveTo(r * 1.3, -r * 0.5, r * 1.24, -r * 0.76);
    ctx.quadraticCurveTo(r * 1.4, -r * 0.7, r * 1.36, -r * 0.52);
    ctx.strokeStyle = '#587a38';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawSunflower(ctx, x, y, h, s, seed) {
    const rand = rng((seed || 1) * 37 + 5);
    const lean = (rand() - 0.5) * 9;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 2, 1, 8.4, 2.8, 'rgba(20,34,18,.26)');
    // 茎
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 0.3, -h * 0.55, lean, -h);
    ctx.strokeStyle = '#375f2c';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#6d9a49';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-0.8, -2);
    ctx.quadraticCurveTo(lean * 0.3 - 0.8, -h * 0.55, lean - 0.8, -h + 2);
    ctx.stroke();
    // 叶
    leaf(ctx, lean * 0.22, -h * 0.32, 17, 7.2, -0.62 + (rand() - 0.5) * 0.2, '#63a046', '#2f4926', 1.7, '#3e6f32');
    leaf(ctx, lean * 0.42, -h * 0.52, 15, 6.4, Math.PI + 0.62 + (rand() - 0.5) * 0.2, '#568c3b', '#2f4926', 1.7, null);
    // 花盘
    const hx = lean, hy = -h;
    const R = Math.max(10.5, h * 0.28);
    const rot = (rand() - 0.5) * 0.3;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(rot);
    const nP = 14;
    for (let i = 0; i < nP; i++) {
      const a = (i / nP) * TAU + 0.12;
      const px = Math.cos(a) * R * 0.94, py = Math.sin(a) * R * 0.84;
      fillEllipse(ctx, px, py, R * 0.5, R * 0.25, i % 2 ? '#ffd24f' : '#ffbf3c', '#6a4a20', 1.35, a);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.76);
      ctx.lineTo(Math.cos(a) * R * 0.38, Math.sin(a) * R * 0.34);
      ctx.strokeStyle = 'rgba(255,246,190,.45)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
    const rc = R * 0.64;
    ellipse(ctx, 0, 0, rc, rc * 0.88);
    const cg = ctx.createRadialGradient(-rc * 0.3, -rc * 0.34, 0.6, 0, 0, rc * 1.1);
    cg.addColorStop(0, '#a6763d');
    cg.addColorStop(0.55, '#7a4d28');
    cg.addColorStop(1, '#5a371b');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = '#4c2f17';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * 2.2, rr = rc * (0.24 + (i % 4) * 0.17);
      fillEllipse(ctx, Math.cos(a) * rr, Math.sin(a) * rr * 0.86, 1.0, 0.9, i % 2 ? '#4a2c16' : '#d7a65e', null, 0);
    }
    fillEllipse(ctx, -R * 0.26, -R * 0.18, R * 0.16, R * 0.1, 'rgba(255,246,210,.42)', null, 0, -0.5);
    ctx.restore();
    ctx.restore();
  }

  /* ---------- 7.4 组合：按安全区把田园地标与作物放进空位 ---------- */

  function paintFarmDecor(ctx, data) {
    function clear(x, y, need) { return isClear(data, x, y, need == null ? 8 : need); }

    // ===== 后层果树（先画树，建筑/田块压在前面） =====
    if (clear(386, 198, 16)) drawAppleTree(ctx, 386, 198, 0.78, 11);
    if (clear(850, 164, 30)) drawAppleTree(ctx, 850, 164, 0.8, 21);
    if (clear(952, 158, 30)) drawAppleTree(ctx, 952, 158, 0.74, 22);
    if (clear(1040, 166, 22)) drawAppleTree(ctx, 1040, 166, 0.7, 23);
    if (clear(58, 380, 24)) drawAppleTree(ctx, 58, 380, 0.76, 31);
    if (clear(1206, 372, 32)) drawAppleTree(ctx, 1206, 372, 0.76, 41);

    // ===== 顶部中央：成片麦田 =====
    if (boxClear(data, 598, 94, 764, 150, 4)) drawWheatField(ctx, 598, 94, 166, 56, 501, { rows: 4, step: 6.2 });

    // ===== 顶部左侧：红谷仓 + 奶白农舍 + 风车 =====
    if (clear(DECOR.barn.x, DECOR.barn.y, 4)) drawBarn(ctx, DECOR.barn.x, DECOR.barn.y, DECOR.barn.s);
    if (clear(DECOR.house.x, DECOR.house.y, 12)) drawFarmhouse(ctx, DECOR.house.x, DECOR.house.y, DECOR.house.s);
    // 农舍前的郁金香花带
    const frontTulips = [[282, 205, '#f28fa8'], [296, 209, '#ffd166'], [310, 206, '#f28fa8'], [326, 211, '#d9b8ff'], [342, 208, '#ffd166'], [356, 212, '#f28fa8']];
    for (let i = 0; i < frontTulips.length; i++) {
      const f = frontTulips[i];
      if (clear(f[0], f[1], 3)) drawTulip(ctx, f[0], f[1], f[2], 0.9 + (i % 3) * 0.08, 300 + i);
    }
    if (clear(271, 208, 3)) drawDaisy(ctx, 271, 208, 0.9, 321);
    if (clear(338, 214, 3)) drawDaisy(ctx, 338, 214, 0.86, 322);
    if (clear(DECOR.windmill.x, DECOR.windmill.y, 10)) drawWindmill(ctx, DECOR.windmill.x, DECOR.windmill.y, DECOR.windmill.s);

    // ===== 顶部右侧：苹果园前的木篱笆 + 草垛 + 蜂箱 + 向日葵 =====
    if (clear(806, 174, 12)) drawHayBale(ctx, 806, 174, 0.95, -0.06, 14);
    if (clear(826, 178, 10)) drawHayBale(ctx, 826, 178, 0.78, 0.1, 15);
    if (clear(786, 181, 3) && clear(1088, 181, 3)) drawFenceRun(ctx, bentLine(786, 181, 1088, 181, -5, 16), { h: 23, gap: 27 });
    if (clear(988, 187, 18)) drawBeehive(ctx, 988, 187, 0.95, 16);
    const orchardSun = [[1088, 172, 40], [1101, 165, 44], [1113, 175, 36]];
    for (let i = 0; i < orchardSun.length; i++) {
      const sf = orchardSun[i];
      if (clear(sf[0], sf[1], 4)) drawSunflower(ctx, sf[0], sf[1], sf[2], 0.98, 400 + i);
    }

    // ===== 左侧两屋之间：水井 + 向日葵 =====
    if (clear(DECOR.well.x, DECOR.well.y, 8)) drawWell(ctx, DECOR.well.x, DECOR.well.y, DECOR.well.s);
    const gapSun = [[96, 366, 42], [84, 356, 36], [106, 354, 44]];
    for (let i = 0; i < gapSun.length; i++) {
      const sf = gapSun[i];
      if (clear(sf[0], sf[1], 6)) drawSunflower(ctx, sf[0], sf[1], sf[2], 0.95, 410 + i);
    }
    if (clear(180, 344, 4)) drawTulip(ctx, 180, 344, '#f28fa8', 0.9, 421);
    if (clear(232, 342, 4)) drawTulip(ctx, 232, 342, '#ffd166', 0.9, 422);
    if (clear(189, 349, 3)) drawDaisy(ctx, 189, 349, 0.85, 423);

    // ===== 中央红田北侧的向日葵（田在后，花在后层被田沿压住根部） =====
    const fieldSun = [[640, 272, 36], [660, 270, 42], [680, 272, 38]];
    for (let i = 0; i < fieldSun.length; i++) {
      const sf = fieldSun[i];
      if (clear(sf[0], sf[1], 5)) drawSunflower(ctx, sf[0], sf[1], sf[2], 0.95, 430 + i);
    }

    // ===== 右侧两路之间：草垛 + 向日葵 =====
    if (clear(1182, 404, 8)) drawHayBale(ctx, 1182, 404, 0.92, -0.06, 71);
    if (clear(1166, 414, 6)) drawHayBale(ctx, 1166, 414, 0.78, 0.12, 72);
    if (clear(1232, 406, 6)) drawSunflower(ctx, 1232, 406, 36, 0.95, 73);
    if (clear(1152, 356, 6)) drawSunflower(ctx, 1152, 356, 38, 0.95, 74);

    // ===== 卷心菜圆徽下方的“丰收角”：草垛 / 南瓜 / 木箱 / 向日葵 =====
    if (clear(1026, 514, 8)) drawSunflower(ctx, 1026, 514, 38, 0.95, 61);
    if (clear(1010, 528, 8)) drawHayBale(ctx, 1010, 528, 0.86, 0.09, 63);
    if (clear(986, 520, 8)) drawHayBale(ctx, 986, 520, 0.94, -0.07, 62);
    if (clear(964, 528, 6)) drawPumpkin(ctx, 964, 528, 9.6, 64);
    if (clear(1048, 531, 6)) drawCrate(ctx, 1048, 531, 0.95, 65);
    if (clear(1032, 523, 5)) drawPumpkin(ctx, 1032, 523, 7.2, 66);

    // ===== 底部左侧：篱笆 + 两块菜畦 + 南瓜 =====
    if (clear(22, 544, 3) && clear(172, 545, 3)) drawFenceRun(ctx, bentLine(22, 544, 172, 545, 2, 12), { h: 21, gap: 25 });
    if (boxClear(data, 28, 554, 170, 606, 4)) drawVegBed(ctx, 28, 554, 140, 50, 'cabbage', 21);
    if (boxClear(data, 186, 576, 310, 624, 4)) drawVegBed(ctx, 186, 576, 124, 48, 'mixed', 22);
    if (clear(305, 620, 5)) drawPumpkin(ctx, 305, 619, 9.0, 33);
    if (clear(324, 628, 3)) drawPumpkin(ctx, 324, 629, 6.4, 34);

    // ===== 底部中央偏左：大麦田 + 稻草人 + 草垛 =====
    if (boxClear(data, 380, 564, 566, 628, 4)) drawWheatField(ctx, 382, 566, 182, 61, 733, { rows: 4, step: 5.6 });
    if (clear(498, 624, 4)) drawScarecrow(ctx, 498, 624, 1);
    if (clear(550, 615, 6)) drawHayBale(ctx, 550, 615, 0.82, -0.05, 72);

    // ===== 底部中央偏右：向日葵花田 + 蜂箱 =====
    if (boxClear(data, 584, 598, 786, 632, 2)) {
      drawMulchBed(ctx, 584, 598, 202, 34, 51);
      const backRow = [[600, 608, 48], [632, 608, 54], [664, 608, 46], [696, 608, 58], [728, 608, 50], [760, 608, 44]];
      const frontRow = [[616, 627, 40], [648, 627, 46], [680, 627, 42], [712, 627, 52], [744, 627, 44], [776, 627, 38]];
      for (let i = 0; i < backRow.length; i++) {
        const sf = backRow[i];
        drawSunflower(ctx, sf[0], sf[1], sf[2], 0.96, 440 + i);
      }
      for (let i = 0; i < frontRow.length; i++) {
        const sf = frontRow[i];
        drawSunflower(ctx, sf[0], sf[1], sf[2], 0.96, 450 + i);
      }
    }
    if (clear(800, 624, 5)) drawBeehive(ctx, 800, 624, 0.95, 52);

    // ===== 底部右侧：南瓜地 + 干草堆 + 木箱 + 向日葵 =====
    if (boxClear(data, 814, 588, 972, 628, 3)) {
      drawMulchBed(ctx, 814, 588, 158, 40, 53);
      drawVineLeaf(ctx, 830, 610, 0.72, 0.35, 1);
      drawVineLeaf(ctx, 884, 598, 0.62, -0.4, 2);
      drawVineLeaf(ctx, 930, 612, 0.72, 0.5, 3);
      drawVineLeaf(ctx, 958, 622, 0.58, -0.2, 4);
      drawVineLeaf(ctx, 854, 624, 0.6, 0.9, 5);
      drawPumpkin(ctx, 832, 606, 12.6, 81);
      drawPumpkin(ctx, 862, 600, 9.6, 82);
      drawPumpkin(ctx, 892, 610, 14.6, 83);
      drawPumpkin(ctx, 922, 600, 10.6, 84);
      drawPumpkin(ctx, 946, 615, 11.4, 85);
      drawPumpkin(ctx, 876, 622, 7.6, 86);
      drawPumpkin(ctx, 908, 627, 7.2, 87);
    }
    if (clear(998, 602, 8)) drawHayBale(ctx, 998, 602, 1.06, -0.06, 91);
    if (clear(1014, 586, 8)) drawHayBale(ctx, 1014, 586, 0.84, 0.08, 92);
    if (clear(1034, 617, 6)) drawHayBale(ctx, 1034, 617, 1.02, 0.07, 93);
    if (clear(1058, 604, 8)) drawHayBale(ctx, 1058, 604, 0.86, -0.1, 94);
    if (clear(1080, 624, 5)) drawCrate(ctx, 1080, 624, 0.98, 95);
    if (clear(1097, 626, 4)) drawSunflower(ctx, 1097, 626, 38, 0.95, 96);
    if (clear(1109, 613, 6)) drawSunflower(ctx, 1109, 613, 42, 0.95, 97);

    // ===== 右下角：粉花灌木 + 向日葵丛 =====
    if (clear(1218, 618, 8)) drawBush(ctx, 1218, 618, 0.84, 81, '#ffd0df');
    const cornerSun = [[1134, 625, 42], [1154, 631, 36], [1170, 623, 40]];
    for (let i = 0; i < cornerSun.length; i++) {
      const sf = cornerSun[i];
      if (clear(sf[0], sf[1], 3)) drawSunflower(ctx, sf[0], sf[1], sf[2], 0.95, 480 + i);
    }

    // ===== 左上角：灌木与野花 =====
    if (clear(36, 132, 10)) drawBush(ctx, 36, 132, 0.86, 91, '#ffe08a');
    if (clear(58, 106, 6)) drawBush(ctx, 58, 106, 0.62, 92, '#ffd0df');
  }

  /* ====================================================================== */
  /*  8. 前景碎花 / 光影氛围                                                  */
  /* ====================================================================== */

  function drawForegroundTouches(ctx) {
    const rand = rng(0xF0E6);
    // 底边一排草叶，让舞台下沿不生硬（底栏 y>644 会盖住，仅露一点尖）
    for (let i = 0; i < 36; i++) {
      const x = 18 + i * 35 + (rand() - 0.5) * 16;
      const y = 634 + rand() * 8;
      drawGrassTuft(ctx, x, y, 0.88 + rand() * 0.5, rand() > 0.5, rand() > 0.8);
    }
    // 底边零星小雏菊 / 野花
    const edgeFlowers = [
      [42, 638, '#fff7e2'], [110, 641, '#ffd0df'], [204, 639, '#fff7e2'], [300, 638, '#ffe08a'],
      [356, 641, '#fff7e2'], [430, 634, '#ffd0df'], [576, 640, '#fff7e2'], [598, 636, '#ffe08a'],
      [800, 636, '#fff7e2'], [1010, 641, '#fff7e2'], [1118, 641, '#ffd0df'], [1178, 635, '#fff7e2'],
      [1248, 637, '#ffe08a'], [24, 630, '#ffe08a'], [190, 634, '#ffe08a'], [346, 630, '#ffd0df'],
      [560, 636, '#ffe08a'], [786, 632, '#ffd0df'], [1024, 634, '#ffe08a'], [1148, 636, '#fff7e2']
    ];
    for (let i = 0; i < edgeFlowers.length; i++) {
      const f = edgeFlowers[i];
      if (f[1] > 642) continue;
      if (i % 3 === 0) drawWildflower(ctx, f[0], f[1], f[2], 0.86, 1500 + i);
      else drawDaisy(ctx, f[0], f[1], 0.92 + (i % 3) * 0.08, 1400 + i, f[2]);
    }
  }

  function drawAtmosphere(ctx) {
    ctx.save();
    // 左上斜射的暖阳光带（与第一关同款语言，但更偏金色）
    const shaft = ctx.createLinearGradient(110, 30, 570, 560);
    shaft.addColorStop(0, 'rgba(255,240,176,.13)');
    shaft.addColorStop(0.5, 'rgba(255,238,172,.035)');
    shaft.addColorStop(1, 'rgba(255,236,161,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(40, 56); ctx.lineTo(350, 56); ctx.lineTo(760, 604); ctx.lineTo(330, 604);
    ctx.closePath();
    ctx.fill();
    // 暗角
    const vg = ctx.createRadialGradient(W / 2, H * 0.47, 190, W / 2, H * 0.47, 830);
    vg.addColorStop(0, 'rgba(12,26,14,0)');
    vg.addColorStop(0.72, 'rgba(20,34,18,.05)');
    vg.addColorStop(1, 'rgba(14,30,18,.26)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    // 底部与顶部的柔和压边
    const bottom = ctx.createLinearGradient(0, 560, 0, H);
    bottom.addColorStop(0, 'rgba(14,26,14,0)');
    bottom.addColorStop(1, 'rgba(14,28,18,.2)');
    ctx.fillStyle = bottom;
    ctx.fillRect(0, 560, W, 160);
    const top = ctx.createLinearGradient(0, 0, 0, 92);
    top.addColorStop(0, 'rgba(255,236,170,.1)');
    top.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 92);
    ctx.restore();
  }

  /* ====================================================================== */
  /*  9. 静态背景总装                                                        */
  /* ====================================================================== */

  function paintFarmBackground(ctx) {
    const data = farmData();
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1) 草地底 + 草甸散点（在装饰之下，被踩到的部分会被建筑/田块自然盖住）
    drawGround(ctx);
    drawMeadowScatter(ctx, data);

    // 2) 田园装饰（全部先做安全区校验；画在道路之下）
    paintFarmDecor(ctx, data);

    // 3) 棕土道路：完全按 D.PATHS 采样点；压在装饰之上、与草地自然融合
    drawRoads(ctx, data);

    // 4) 关键圆：先红田，再蓝家 / 粉口 / 场景圆徽，最后苗圃底座
    drawCabbageField(ctx, data.field, 0);
    for (let i = 0; i < data.homes.length; i++) drawHomeBase(ctx, data.homes[i].x, data.homes[i].y, i);
    for (let i = 0; i < data.spawns.length; i++) drawSpawnBase(ctx, data.spawns[i].x, data.spawns[i].y, i);
    for (let i = 0; i < data.scene.length; i++) drawSceneEmblem(ctx, data.scene[i].x, data.scene[i].y, data.scene[i].type);
    for (let i = 0; i < data.build.length; i++) drawBuildPad(ctx, data.build[i].x, data.build[i].y, data.build[i].index != null ? data.build[i].index : i);

    // 5) 旗帜：永远压在最上，不出画、不被装饰遮挡
    for (let i = 0; i < data.homes.length; i++) drawLeafFlag(ctx, data.homes[i].x, data.homes[i].y, i);
    for (let i = 0; i < data.spawns.length; i++) drawBrainFlag(ctx, data.spawns[i].x, data.spawns[i].y, i);

    // 6) 前景草尖 / 底边小花 + 光影氛围
    drawForegroundTouches(ctx);
    drawAtmosphere(ctx);

    ctx.restore();
  }

  /* ====================================================================== */
  /*  10. 动态层：背景之上 / 实体之下（云影、炊烟、飞鸟、风痕）               */
  /* ====================================================================== */

  function drawFarmAmbientBack(ctx, t) {
    const time = t || 0;
    ctx.save();

    // 缓缓飘过的云影
    for (let i = 0; i < 3; i++) {
      const x = ((time * (6 + i * 2.2) + i * 470) % 1760) - 240;
      const y = 190 + i * 165;
      fillEllipse(ctx, x, y, 250, 66, i % 2 ? 'rgba(24,42,28,.062)' : 'rgba(28,46,30,.05)', null, 0, -0.16);
      fillEllipse(ctx, x - 74, y + 14, 140, 42, 'rgba(24,42,28,.038)', null, 0, -0.16);
    }

    // 农舍烟囱的炊烟（7 团循环上升、被风吹向右侧）
    const sx = DECOR.house.x + 26.3 * DECOR.house.s;
    const sy = DECOR.house.y - 96.5 * DECOR.house.s;
    for (let k = 0; k < 7; k++) {
      const age = (time * 0.19 + k / 7) % 1;
      const px = sx + Math.sin(age * 4.2 + k * 1.9 + time * 0.35) * (2.6 + age * 10) + age * 20;
      const py = sy - age * 56;
      const r = 2.8 + age * 12.5;
      const a = Math.sin(Math.min(1, age * 1.15) * Math.PI) * 0.42;
      if (a <= 0.012) continue;
      fillEllipse(ctx, px, py, r, r * 0.82, 'rgba(250,244,230,' + a.toFixed(3) + ')');
      fillEllipse(ctx, px - r * 0.26, py - r * 0.22, r * 0.6, r * 0.5, 'rgba(255,252,242,' + (a * 0.62).toFixed(3) + ')');
    }

    // 远处飞鸟（三只，自右向左慢慢掠过）
    const birds = [[40, 104], [45, 126], [36, 88]];
    ctx.lineCap = 'round';
    for (let i = 0; i < birds.length; i++) {
      const bx = 1340 - ((time * birds[i][0] + i * 520 + 90) % 1620);
      const by = birds[i][1] + Math.sin(time * 0.6 + i * 1.7) * 5 + Math.sin(time * 0.21 + i) * 8;
      if (bx < -40 || bx > W + 40) continue;
      const flap = Math.sin(time * 6.4 + i * 1.9) * 3.4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by - 1.5 - flap);
      ctx.quadraticCurveTo(bx - 4, by - 3 - flap * 0.4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 3 - flap * 0.4, bx + 9, by - 1.5 - flap);
      ctx.strokeStyle = 'rgba(66,58,42,.72)';
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }

    // 风车旁与麦田上方的风痕
    for (let i = 0; i < 4; i++) {
      const ph = (time * 0.1 + i * 0.27) % 1;
      const fx = 436 + ph * 330 + i * 24;
      const fy = 168 + (i % 2) * 24 + Math.sin(ph * 6 + i) * 7;
      const a = Math.sin(ph * Math.PI) * 0.34;
      if (a <= 0.012) continue;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + 16, fy - 6, fx + 36, fy - 1);
      ctx.quadraticCurveTo(fx + 44, fy + 1, fx + 52, fy - 3);
      ctx.strokeStyle = 'rgba(255,250,224,' + a.toFixed(3) + ')';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    ctx.restore();
  }

  /* ====================================================================== */
  /*  11. 动态层：所有实体之上（蝴蝶、飘瓣、金色浮尘；稀疏不遮主体）           */
  /* ====================================================================== */

  const FARM_BUTTERFLIES = [
    { x: 660, y: 568, rx: 44, ry: 19, ph: 0.3, sp: 0.52, c1: '#ffe27a', c2: '#f6b04a' },
    { x: 708, y: 586, rx: 38, ry: 20, ph: 2.2, sp: 0.46, c1: '#ffd0e0', c2: '#f38cae' },
    { x: 1000, y: 150, rx: 44, ry: 19, ph: 1.2, sp: 0.58, c1: '#cfe6ff', c2: '#8fbcec' },
    { x: 928, y: 582, rx: 42, ry: 18, ph: 3.4, sp: 0.5, c1: '#fff0bf', c2: '#f7c860' },
    { x: 150, y: 586, rx: 44, ry: 18, ph: 4.1, sp: 0.52, c1: '#ffe9a6', c2: '#f4b95e' },
    { x: 1076, y: 596, rx: 34, ry: 16, ph: 5.0, sp: 0.56, c1: '#ffd6ea', c2: '#ef94bd' },
    { x: 1200, y: 398, rx: 21, ry: 15, ph: 2.7, sp: 0.6, c1: '#d8c8ff', c2: '#a789ec' }
  ];

  const FARM_PETALS = (function () {
    const r = rng(0xFA11);
    const cols = ['#f3cf7a', '#f5b9c9', '#cfe29c', '#ffe6a8', '#e9c96b', '#f7d4dc'];
    const arr = [];
    for (let i = 0; i < 12; i++) {
      arr.push({ x: r() * W, y: 92 + r() * 500, ph: r() * 10, sp: 0.22 + r() * 0.26, s: 4.4 + r() * 3.2, sw: 14 + r() * 20, col: cols[i % cols.length] });
    }
    return arr;
  })();

  const FARM_DUST = (function () {
    const r = rng(0xD057);
    const arr = [];
    for (let i = 0; i < 15; i++) arr.push({ x: 30 + r() * 1220, y: 96 + r() * 500, ph: r() * 9, sp: 0.35 + r() * 0.5, r: 1.5 + r() * 1.3 });
    return arr;
  })();

  function drawFarmAmbientFront(ctx, t) {
    const time = t || 0;
    ctx.save();

    // 飘落的花瓣 / 叶片（自右向左轻轻飘）
    for (let i = 0; i < FARM_PETALS.length; i++) {
      const p = FARM_PETALS[i];
      const x = ((p.x - time * 15 * (p.sp + 0.14)) % (W + 80) + (W + 80)) % (W + 80) - 40;
      const y = 86 + ((p.y - 86 - time * (2.4 + p.sp * 7)) % 508 + 508) % 508;
      ctx.save();
      ctx.translate(x, y + Math.sin(time * p.sp * 1.6 + p.ph) * p.sw);
      ctx.rotate(Math.sin(time * p.sp + p.ph) * 0.9 + p.ph);
      leaf(ctx, 0, 0, p.s, p.s * 0.42, 0, p.col, 'rgba(84,62,36,.42)', 1.05, null);
      ctx.restore();
    }

    // 金色浮尘
    for (let i = 0; i < FARM_DUST.length; i++) {
      const d = FARM_DUST[i];
      const x = d.x + Math.sin(time * d.sp + d.ph) * 22 + ((time * 3.2) % 24);
      const y = d.y + Math.cos(time * d.sp * 0.8 + d.ph * 1.3) * 13 - ((time * (2.2 + (i % 3))) % 18);
      const a = 0.2 + 0.32 * (0.5 + 0.5 * Math.sin(time * 1.7 + d.ph));
      glowDot(ctx, x, y, d.r * 5, 'rgba(255,238,150,.9)', a * 0.7);
      fillEllipse(ctx, x, y, d.r * 0.72, d.r * 0.72, 'rgba(255,250,205,' + Math.min(1, a + 0.22).toFixed(2) + ')');
    }

    // 蝴蝶（花田、向日葵、南瓜地附近，稀疏几只）
    for (let i = 0; i < FARM_BUTTERFLIES.length; i++) {
      const b = FARM_BUTTERFLIES[i];
      const bx = b.x + Math.cos(time * b.sp + b.ph) * b.rx + Math.sin(time * 0.72 + b.ph * 2) * 5;
      const by = b.y + Math.sin(time * b.sp * 1.27 + b.ph) * b.ry;
      const flap = 0.28 + 0.72 * Math.abs(Math.sin(time * 9.5 + b.ph * 3));
      const ang = Math.sin(time * b.sp + b.ph) * 0.4;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      fillEllipse(ctx, -3.6 * flap - 0.7, -1.2, 4.2 * flap + 0.9, 3.2, b.c1, 'rgba(70,50,28,.62)', 0.8, -0.45);
      fillEllipse(ctx, 3.6 * flap + 0.7, -1.2, 4.2 * flap + 0.9, 3.2, b.c1, 'rgba(70,50,28,.62)', 0.8, 0.45);
      fillEllipse(ctx, -2.8 * flap - 0.5, 2.1, 2.8 * flap + 0.6, 2.2, b.c2, 'rgba(70,50,28,.58)', 0.7, -0.3);
      fillEllipse(ctx, 2.8 * flap + 0.5, 2.1, 2.8 * flap + 0.6, 2.2, b.c2, 'rgba(70,50,28,.58)', 0.7, 0.3);
      fillEllipse(ctx, 0, 0.4, 1.0, 3.0, '#5a4630', 'rgba(40,28,18,.7)', 0.5);
      ctx.beginPath();
      ctx.moveTo(-0.4, -2.6); ctx.quadraticCurveTo(-2.2, -5.4, -3.8, -5.2);
      ctx.moveTo(0.4, -2.6); ctx.quadraticCurveTo(2.2, -5.4, 3.8, -5.2);
      ctx.strokeStyle = 'rgba(60,44,28,.72)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /* ====================================================================== */
  /*  12. 两处“家”的呼吸式蓝色光环                                             */
  /* ====================================================================== */

  function drawFarmCoreAura(ctx, t) {
    const time = t || 0;
    const data = farmData();
    ctx.save();
    for (let i = 0; i < data.homes.length; i++) {
      const h = data.homes[i];
      const ph = i * 1.9;
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.5 + ph);

      // 呼吸式蓝色光晕（两层）
      glowDot(ctx, h.x, h.y - 2, 96 + pulse * 10, 'rgba(126,220,255,.95)', 0.15 + pulse * 0.12);
      glowDot(ctx, h.x - 1, h.y - 3, 52, 'rgba(206,249,255,.95)', 0.1 + pulse * 0.1);

      // 向外扩散的两圈涟漪光环
      for (let k = 0; k < 2; k++) {
        const prog = (time * 0.22 + k * 0.5 + i * 0.27) % 1;
        const rr = 54 + prog * 32;
        const a = (1 - prog) * 0.42 * (0.65 + 0.35 * pulse);
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, rr, rr * 0.86, 0, 0, TAU);
        ctx.strokeStyle = 'rgba(196,246,255,' + a.toFixed(3) + ')';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // 绕着水塘旋转的星点
      for (let k = 0; k < 5; k++) {
        const a = time * 0.42 + (k / 5) * TAU + i * 0.6;
        const rad = 0.82 + 0.12 * Math.sin(time * 1.2 + k * 2);
        const x = h.x + Math.cos(a) * 50 * rad;
        const y = h.y + Math.sin(a) * 43 * rad - 2;
        const al = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(time * 2.2 + k * 1.7 + i));
        glowDot(ctx, x, y, 9, 'rgba(210,248,255,.95)', al * 0.8);
        fillEllipse(ctx, x, y, 1.8, 1.8, 'rgba(245,255,255,' + Math.min(1, al + 0.16).toFixed(2) + ')');
      }

      // 从泉眼缓缓升起的小光泡
      for (let k = 0; k < 4; k++) {
        const age = (time * 0.28 + k * 0.25 + i * 0.13) % 1;
        const x = h.x + Math.sin(k * 2.4 + i + time * 0.4) * 20 + age * 8;
        const y = h.y - 6 - age * 46;
        const al = Math.sin(age * Math.PI) * 0.55;
        if (al <= 0.02) continue;
        fillEllipse(ctx, x, y, 2.3 - age * 0.8, 2.3 - age * 0.8, 'rgba(226,252,255,' + al.toFixed(2) + ')');
      }
    }
    ctx.restore();
  }

  A.paintFarmBackground = paintFarmBackground;
  A.drawFarmAmbientBack = drawFarmAmbientBack;
  A.drawFarmAmbientFront = drawFarmAmbientFront;
  A.drawFarmCoreAura = drawFarmCoreAura;
})();
