/* =====================================================================
 * 《绿荫守卫战》v1.4 — 场景塔美术：菜问塔 / 卷心菜投手塔 / 菜问小队士兵
 * ---------------------------------------------------------------------
 * 纯原创 Canvas 2D 手绘（无外部素材）。只包装 A.drawTower 与 A.drawGuard：
 *   - type === 'bokchoy' → 菜问塔（墨绿 / 浅绿，金叶冠三阶）
 *   - type === 'cabbage' → 卷心菜投手塔（紫色布棚 + 藤蔓弹弓三阶）
 *   - 其他 type 原样交还给旧画师，不改变现有塔与橡果卫兵。
 *
 * 约定（与原 sprites-towers.js / sprites-nuts.js 一致）：
 *   ctx, type, branch, level, x, y, t, dir, opts
 *   (x,y) = 脚底锚点；局部坐标 y 轴向上为负；默认朝左，dir > 0 时水平镜像。
 *   实测可见高度约 104~110px（含三阶光环与皇冠；脚底以下柔影约 +2px），
 *   横向约 78~98px（锚点两侧 ±49px 内）。三阶图标 58/54/44px 均不裁切。
 *   不画大圆形石台，只画小塔座与一小片地面软阴影；不画血条（由 game.js 画）。
 *
 * 加载顺序：js/sprites-fx.js 之后、js/audio.js 之前。
 * ===================================================================== */
(function () {
  'use strict';

  const A = window.VGArt;
  if (!A || A._sceneTowerArt) return;

  const SP = A._sp || {};
  const INK = A.INK || '#423126';
  const TAU = Math.PI * 2;
  const prevDrawTower = A.drawTower;
  const prevDrawGuard = A.drawGuard;

  /* ------------------------------------------------------------------ */
  /*  小工具                                                              */
  /* ------------------------------------------------------------------ */

  function clamp01(v) {
    v = Number(v);
    return v > 0 ? (v < 1 ? v : 1) : 0;
  }

  function levelOf(level) {
    const l = Math.round(Number(level) || 1);
    return l < 1 ? 1 : (l > 3 ? 3 : l);
  }

  function mix(a, b, k) {
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }

  // 线性渐变快捷方式：gp(ctx, x0,y0,x1,y1, [[stop,color],...])
  function gp(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }

  function eye(ctx, x, y, r) {
    if (SP.drawEye) { SP.drawEye(ctx, x, y, r); return; }
    A.fillEllipse(ctx, x, y, r, r * 1.12, '#1d1912', INK, 1.2);
    A.fillEllipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.34, 'rgba(255,249,219,.95)');
  }

  // 带渐变填色的叶片（和 A.leaf 同一套贝塞尔叶形，额外支持局部渐变与叶脉）
  function gradLeaf(ctx, x, y, len, wid, ang, stops, lw, vein, veinW) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.32, -wid, len * 0.78, -wid * 0.6, len, 0);
    ctx.bezierCurveTo(len * 0.78, wid * 0.6, len * 0.32, wid, 0, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, len, 0);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    ctx.fillStyle = g;
    ctx.fill();
    if (lw) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (vein) {
      ctx.beginPath();
      ctx.moveTo(len * 0.12, 0);
      ctx.quadraticCurveTo(len * 0.5, -wid * 0.16, len * 0.84, 0);
      ctx.strokeStyle = vein;
      ctx.lineWidth = veinW || Math.max(0.9, (lw || 2.2) * 0.5);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  // 四角星 / 闪光
  function star4(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.24, y - r * 0.24, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.24, y + r * 0.24, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.24, y + r * 0.24, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.24, y - r * 0.24, x, y - r);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.0; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  // 悬浮金色光点（三阶气场）
  function mote(ctx, x, y, r, t, i) {
    const px = x + Math.sin(t * 1.3 + i * 1.7) * 2.6;
    const py = y + Math.cos(t * 1.6 + i) * 2.6;
    const tw = 0.58 + 0.34 * Math.sin(t * 2.5 + i * 2.1);
    A.glowDot(ctx, px, py, r * 3.1, 'rgba(255,232,136,.95)', 0.34 * tw);
    A.fillEllipse(ctx, px, py, r * 0.66, r * 0.66, '#ffe98f', 'rgba(104,72,26,.5)', 0.7);
    A.fillEllipse(ctx, px - r * 0.2, py - r * 0.24, r * 0.24, r * 0.24, 'rgba(255,253,226,.9)');
  }

  // 凯旋式光环弧线（三阶）
  function auraArcs(ctx, cx, cy, R, t, rgb) {
    const arcs = [[1.05, 1.36], [1.64, 1.95], [0.72, 0.95], [0.05, 0.28]];
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i];
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI * a[0], Math.PI * a[1]);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.38 + 0.18 * Math.sin(t * 2.1 + i * 1.3)).toFixed(3) + ')';
      ctx.lineWidth = 2.0;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ================================================================== */
  /*  BOKCHOY — 菜问塔                                                    */
  /* ================================================================== */

  // 塔座平台高度随等级抬升（hero 的脚踩在 deckY 上）
  const BOK_DECK = [-35.5, -38.0, -40.5];

  const BOK = {
    leafDeep: [[0, '#255840'], [0.5, '#3c7c50'], [1, '#6aac5d']],
    leafMid: [[0, '#2f6546'], [0.5, '#4e9257'], [1, '#86c469']],
    leafLight: [[0, '#3d7b4e'], [0.5, '#66a95c'], [1, '#a6d97c']],
    gold: [[0, '#d8a946'], [0.45, '#ffe487'], [1, '#d9aa4a']],
    goldSoft: [[0, '#f0cf73'], [0.5, '#fff0ae'], [1, '#e2b858']]
  };

  // ---- 旗帜（右侧后方，墨绿燕尾旗 + 金叶徽）----
  function drawBokBanner(ctx, lv, t, o) {
    const ph = o.phase || 0;
    const px = 21.4 + (lv - 1) * 0.4;
    const topY = -(74 + lv * 4);
    const w = 14.5 + lv * 1.6;
    const h = 20.5 + lv * 2.2;
    const sw = Math.sin(t * 1.9 + ph + 0.4) * 2.1;
    const sw2 = Math.sin(t * 1.55 + ph + 1.3) * 1.6;

    // 旗杆（底端圆帽最低点约 y=+0.9，不越过图标底部安全线）
    A.smoothStroke(ctx, [[px, -1.6], [px + 0.7, topY * 0.5], [px, topY]], 5.0, INK);
    A.smoothStroke(ctx, [[px, -1.6], [px + 0.7, topY * 0.5], [px, topY]], 2.5, gp(ctx, px, topY, px + 1, 0, [[0, '#b78f5c'], [0.5, '#9d7547'], [1, '#7c5a34']]));
    A.smoothStroke(ctx, [[px - 0.9, -5], [px - 0.2, topY * 0.5], [px - 0.9, topY + 3]], 0.9, 'rgba(244,216,160,.55)');

    // 顶部金珠与嫩叶
    A.leaf(ctx, px + 1.8, topY + 4.4, 10.5, 3.8, -0.56 + sw * 0.05, '#7db766', INK, 1.6, 'rgba(228,246,186,.55)');
    A.fillEllipse(ctx, px, topY - 2.6, 3.0, 3.3, gp(ctx, px, topY - 6, px, topY, [[0, '#fff2b0'], [0.5, '#f2cc66'], [1, '#c08e37']]), INK, 1.4);
    A.fillEllipse(ctx, px - 0.9, topY - 3.8, 1.0, 1.1, 'rgba(255,252,224,.9)');

    // 燕尾旗面
    const x0 = px + 1.2;
    const y0 = topY + 5.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + w * 0.55, y0 - 1.2 + sw, x0 + w, y0 + 2.4 + sw);
    ctx.quadraticCurveTo(x0 + w * 0.82, y0 + h * 0.42 + sw2, x0 + w - 2.6, y0 + h + sw2);
    ctx.quadraticCurveTo(x0 + w * 0.44, y0 + h * 0.8 + sw2, x0, y0 + h);
    ctx.closePath();
    ctx.fillStyle = gp(ctx, x0, y0, x0 + w, y0 + h, [[0, '#458661'], [0.5, '#2f6749'], [1, '#1d4635']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 旗面内侧金线
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + w * 0.55, y0 - 1.2 + sw, x0 + w, y0 + 2.4 + sw);
    ctx.quadraticCurveTo(x0 + w * 0.82, y0 + h * 0.42 + sw2, x0 + w - 2.6, y0 + h + sw2);
    ctx.quadraticCurveTo(x0 + w * 0.44, y0 + h * 0.8 + sw2, x0, y0 + h);
    ctx.closePath();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(x0 + 2.8, y0 + 3.2);
    ctx.quadraticCurveTo(x0 + 2.4, y0 + h * 0.5, x0 + 3.2, y0 + h - 2.4);
    ctx.strokeStyle = 'rgba(252,230,160,.62)';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.stroke();
    A.fillEllipse(ctx, x0 + w * 0.3, y0 + h * 0.78 + sw2 * 0.6, w * 0.26, 1.5, 'rgba(255,232,160,.24)', null, 0, 0.2);
    ctx.restore();

    // 金叶徽
    const ex = x0 + w * 0.44;
    const ey = y0 + h * 0.47 + sw2 * 0.5;
    A.leaf(ctx, ex - 5.4, ey + 3.6, 11.6, 4.8, -0.86, '#f4d47c', 'rgba(50,38,22,.74)', 1.2, null);
    ctx.beginPath();
    ctx.moveTo(ex - 2.6, ey + 4.4);
    ctx.quadraticCurveTo(ex - 1.0, ey + 2.8, ex - 0.4, ey + 1.4);
    ctx.strokeStyle = '#f4d47c';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (lv >= 2) {
      star4(ctx, ex + 5.4, ey - 4.6, 2.4, '#fff0b2', 'rgba(60,44,24,.55)');
      star4(ctx, ex - 9.4, ey - 3.4, 1.6, 'rgba(255,238,170,.9)', null);
    }
    if (lv >= 3) {
      // 三阶：金边
      ctx.beginPath();
      ctx.moveTo(x0 + 1.2, y0 + h - 3.0);
      ctx.quadraticCurveTo(x0 + w * 0.44, y0 + h * 0.8 + sw2 - 2.4, x0 + w - 3.6, y0 + h + sw2 - 2.2);
      ctx.strokeStyle = 'rgba(255,226,138,.9)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      A.fillEllipse(ctx, x0 + w * 0.7, y0 + 5.4 + sw2 * 0.5, 1.7, 1.7, '#ffe48e', 'rgba(64,44,20,.55)', 0.7);
    }
  }

  // ---- 田庄小塔座：石基 + 木桶身 + 叶徽盾 + 木平台（不含大圆底座）----
  function drawBokPedestal(ctx, deckY, lv, t, o) {
    const ph = o.phase || 0;
    const yTop = deckY + 4.6;          // 木桶顶（藏进平台下沿）
    const yBot = -7.6;                 // 木桶底（藏进石基）
    const wBot = 19.6;
    const wTop = 17.4;
    const hwAt = function (y) {
      const k = (y - yBot) / (yTop - yBot);
      return wBot + (wTop - wBot) * k;
    };
    function barrelPath() {
      ctx.beginPath();
      ctx.moveTo(-wBot, yBot);
      ctx.bezierCurveTo(-wBot - 0.9, yBot + (yTop - yBot) * 0.34, -wTop - 1.3, yTop - 8, -wTop, yTop);
      ctx.lineTo(wTop, yTop);
      ctx.bezierCurveTo(wTop + 1.3, yTop - 8, wBot + 0.9, yBot + (yTop - yBot) * 0.34, wBot, yBot);
      ctx.closePath();
    }

    /* ---- 石基（半埋在土里的扁石阶，不做大圆台）----
     * 底边压到 y=+0.2（含描边约 +1.4），给 44~58px 的 paintTowerIcon 留足底部余量，不被画布裁切。 */
    A.rrPath(ctx, -22.6, -10.4, 45.2, 10.6, 4.8);
    ctx.fillStyle = gp(ctx, -22, -11, 22, 1, [[0, '#9daf91'], [0.42, '#788b77'], [1, '#4b5e50']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    A.smoothStroke(ctx, [[-17.6, -9.2], [-4, -8.9], [10, -9.1]], 1.4, 'rgba(246,250,218,.5)');
    ctx.strokeStyle = 'rgba(44,58,42,.5)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8.2, -9.6); ctx.lineTo(-9.6, -5.6);
    ctx.moveTo(11.4, -9.6); ctx.lineTo(12.4, -6.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,54,40,.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-19.2, -4.4); ctx.lineTo(-14.8, -3.0); ctx.lineTo(-13.6, -1.3);
    ctx.stroke();
    // 石基苔藓与草叶
    A.fillEllipse(ctx, -15.4, -7.2, 6.4, 2.4, '#7ea669', 'rgba(44,72,40,.5)', 0.9, -0.1);
    A.fillEllipse(ctx, -16.6, -7.7, 2.5, 1.0, 'rgba(218,238,164,.52)', null, 0, -0.2);
    A.fillEllipse(ctx, 16.8, -6.9, 4.4, 1.8, '#6f9961', 'rgba(44,72,40,.42)', 0.8, 0.1);

    /* ---- 木桶身 ---- */
    barrelPath();
    ctx.fillStyle = gp(ctx, -21, 0, 21, 0, [[0, '#d3aa70'], [0.28, '#b88c56'], [0.62, '#946b3f'], [1, '#5c4126']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 木桶内阴影 / 高光 / 木纹
    ctx.save();
    barrelPath();
    ctx.clip();
    A.fillEllipse(ctx, 0, yTop + 1.0, 22, 6.5, 'rgba(38,24,12,.4)');
    A.fillEllipse(ctx, 0, yBot - 1.5, 23, 5.5, 'rgba(30,20,10,.34)');
    A.fillEllipse(ctx, -11.6, (yTop + yBot) / 2, 4.6, Math.abs(yTop - yBot) * 0.42, 'rgba(255,240,200,.2)', null, 0, 0.05);
    [-9.2, 0.4, 9.2].forEach(function (px, i) {
      ctx.beginPath();
      ctx.moveTo(px * 0.93, yTop + 1.6);
      ctx.quadraticCurveTo(px * 0.82, (yTop + yBot) / 2, px * 0.97, yBot - 1.2);
      ctx.strokeStyle = 'rgba(58,38,20,.42)';
      ctx.lineWidth = i === 1 ? 1.5 : 1.3;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px * 0.93 + 1.4, yTop + 2.2);
      ctx.quadraticCurveTo(px * 0.82 + 1.4, (yTop + yBot) / 2, px * 0.97 + 1.4, yBot - 2.0);
      ctx.strokeStyle = 'rgba(248,222,172,.2)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    });
    // 木结
    A.fillEllipse(ctx, 12.4, yTop + (yBot - yTop) * 0.37, 2.4, 1.5, 'rgba(70,44,22,.5)', null, 0, 0.4);
    ctx.restore();

    // 铁箍 / 金箍
    const bandAt = function (k, isGold) {
      const y = yBot + (yTop - yBot) * k;
      const hw = hwAt(y) + 0.9;
      const bow = 2.6;
      const pts = [[-hw, y + 0.6], [-hw * 0.5, y + bow * 0.72], [0, y + bow], [hw * 0.5, y + bow * 0.72], [hw, y + 0.6]];
      A.smoothStroke(ctx, pts, 5.2, INK);
      A.smoothStroke(ctx, pts, isGold ? 3.4 : 2.8, isGold ? gp(ctx, -hw, y, hw, y, BOK.gold) : gp(ctx, -hw, y, hw, y, [[0, '#90a494'], [0.5, '#6a7d70'], [1, '#47574e']]));
      A.smoothStroke(ctx, pts, 1.1, isGold ? 'rgba(255,247,196,.78)' : 'rgba(218,232,210,.45)');
      const rv = isGold ? '#fff0a6' : '#d6dfc4';
      A.fillEllipse(ctx, -hw * 0.62, y + bow * 0.55 + 0.2, 1.7, 1.7, rv, INK, 0.9);
      A.fillEllipse(ctx, hw * 0.62, y + bow * 0.55 + 0.2, 1.7, 1.7, rv, INK, 0.9);
    };
    bandAt(0.78, lv >= 3);
    bandAt(0.15, false);

    // 叶徽木盾（挂在桶身正面）
    const sy = (yBot + deckY + 8.2) / 2 + 0.2;
    A.fillEllipse(ctx, 0, sy, 10.1, 10.1, gp(ctx, -10, sy - 10, 10, sy + 10, [[0, '#d5aa6c'], [0.5, '#9e7241'], [1, '#674526']]), INK, 2.3);
    A.fillEllipse(ctx, 0, sy, 7.6, 7.6, gp(ctx, -7, sy - 8, 7, sy + 8, [[0, '#43865b'], [0.55, '#2e684a'], [1, '#1e4937']]), lv >= 3 ? '#f3d071' : '#dfc27a', lv >= 3 ? 2.0 : 1.5);
    A.leaf(ctx, -4.4, sy + 3.4, 9.6, 4.0, -0.92, lv >= 3 ? '#ffe58a' : '#f0cf7c', 'rgba(48,35,20,.72)', 1.1, null);
    ctx.beginPath();
    ctx.moveTo(-2.2, sy + 4.1);
    ctx.quadraticCurveTo(-0.8, sy + 2.6, -0.3, sy + 1.4);
    ctx.strokeStyle = lv >= 3 ? '#ffe58a' : '#f0cf7c';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (lv >= 2) {
      const studs = [[6.4, -6.2], [-6.4, -6.2], [6.4, 6.2], [-6.4, 6.2]];
      for (let i = 0; i < studs.length; i++) {
        A.fillEllipse(ctx, studs[i][0], sy + studs[i][1], 1.35, 1.35, lv >= 3 ? '#fff0a6' : '#e9cd86', INK, 0.7);
      }
    }

    /* ---- 木平台 ---- */
    // 平台底面圆唇
    A.fillEllipse(ctx, 0, deckY + 2.0, 22.0, 6.2, gp(ctx, 0, deckY + 1, 0, deckY + 9, [[0, '#80603a'], [1, '#47301c']]), INK, 2.5);
    // 厚木板边
    A.rrPath(ctx, -21.8, deckY - 0.7, 43.6, 7.0, 3.3);
    ctx.fillStyle = gp(ctx, -22, deckY - 1, 22, deckY + 6, [[0, '#cfa66c'], [0.45, '#a27a49'], [1, '#6b4b2b']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 台面
    A.fillEllipse(ctx, 0, deckY - 0.9, 20.6, 5.8, gp(ctx, -18, deckY - 6, 16, deckY + 4, [[0, '#e5c68b'], [0.45, '#c59e66'], [1, '#947246']]), 'rgba(58,40,24,.9)', 1.9);
    ctx.save();
    A.ellipse(ctx, 0, deckY - 0.9, 20.2, 5.4);
    ctx.clip();
    ctx.strokeStyle = 'rgba(72,50,28,.38)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.2, deckY - 5.4); ctx.quadraticCurveTo(-12.2, deckY - 1.2, -13.6, deckY + 4.0);
    ctx.moveTo(0, deckY - 6.4); ctx.quadraticCurveTo(1.2, deckY - 1.2, 0, deckY + 4.8);
    ctx.moveTo(12.6, deckY - 5.2); ctx.quadraticCurveTo(12.0, deckY - 1.2, 13.2, deckY + 3.8);
    ctx.stroke();
    ctx.restore();
    // 台沿高光
    A.smoothStroke(ctx, [[-16.4, deckY - 3.6], [-7.4, deckY - 5.0], [3.0, deckY - 5.2]], 1.3, 'rgba(255,246,214,.42)');
    // 前缘木钉
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      A.fillEllipse(ctx, i * 8.6, deckY + 2.4 - Math.abs(i) * 0.55, 1.9, 1.55, lv >= 3 ? '#ffe28a' : '#ebcf8b', INK, 1.0);
    }
    // 三阶金边
    if (lv >= 3) {
      ctx.beginPath();
      ctx.ellipse(0, deckY - 0.9, 19.0, 5.0, 0, 0.14, Math.PI - 0.14);
      ctx.strokeStyle = 'rgba(82,58,26,.8)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#f6d270';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      A.fillEllipse(ctx, 0, deckY + 3.6, 2.1, 2.1, '#ffe48e', INK, 1.0);
      A.fillEllipse(ctx, -0.6, deckY + 3.0, 0.7, 0.7, 'rgba(255,252,220,.9)');
    }

    /* ---- 攀藤（左侧）---- */
    const vTop = deckY + 9.0;
    const vPts = [[-20.6, -4.0], [-23.6, -10.4], [-19.8, -15.6], [-22.2, -21.6], [-18.8, vTop]];
    A.smoothStroke(ctx, vPts, 5.0, INK);
    A.smoothStroke(ctx, vPts, 2.7, gp(ctx, -24, -4, -18, vTop, [[0, '#4b8c55'], [0.5, '#6ca95c'], [1, '#93c66f']]));
    A.smoothStroke(ctx, [[-21.4, -5.5], [-22.6, -10.4], [-20.2, -15.2]], 0.9, 'rgba(228,246,186,.55)');
    A.leaf(ctx, -23.0, -11.4, 9.6, 3.9, -2.56 + Math.sin(t * 1.6 + ph) * 0.06, '#7cb767', INK, 1.5, 'rgba(228,246,186,.55)');
    A.leaf(ctx, -22.6, -19.2, 9.0, 3.6, -2.92 + Math.sin(t * 1.4 + ph + 0.8) * 0.05, '#69a75b', INK, 1.5, 'rgba(228,246,186,.5)');
    A.leaf(ctx, -21.2, -14.4, 8.0, 3.2, -0.5, '#86bf6a', INK, 1.4, 'rgba(228,246,186,.5)');

    /* ---- 右侧田麦穗（农庄记号，低处）---- */
    A.smoothStroke(ctx, [[17.4, -3.6], [20.4, -9.4], [24.6, -17.4]], 3.4, INK);
    A.smoothStroke(ctx, [[17.4, -3.6], [20.4, -9.4], [24.6, -17.4]], 1.7, '#c3a451');
    const grains = [[20.6, -9.2, -0.72], [23.4, -12.2, -0.96], [21.6, -13.6, -0.42], [25.6, -15.4, -1.1], [23.6, -16.6, -0.62], [26.2, -18.6, -1.2]];
    for (let i = 0; i < grains.length; i++) {
      const g = grains[i];
      A.fillEllipse(ctx, g[0], g[1], 2.7, 1.65, gp(ctx, g[0] - 2, g[1] - 2, g[0] + 2, g[1] + 2, [[0, '#ffe795'], [0.55, '#f0cc6a'], [1, '#c69b45']]), INK, 1.1, g[2]);
      A.fillEllipse(ctx, g[0] - 0.5, g[1] - 0.6, 0.9, 0.5, 'rgba(255,252,220,.72)', null, 0, g[2]);
    }
    A.leaf(ctx, 17.2, -4.6, 10.5, 3.6, -0.34, '#7cb767', INK, 1.5, 'rgba(228,246,186,.55)');
    A.leaf(ctx, 16.0, -4.2, 8.6, 3.0, -2.9, '#65a15a', INK, 1.45, null);

    /* ---- 基脚草叶 ---- */
    A.leaf(ctx, -20.4, -3.4, 10.0, 3.3, -2.5, '#7cb564', INK, 1.4, null);
    A.leaf(ctx, -18.0, -2.8, 7.2, 2.6, -2.86, '#66a159', INK, 1.35, null);
    A.leaf(ctx, 19.6, -4.4, 8.6, 2.9, -0.62, '#7cb564', INK, 1.4, null);
  }

  // 腕带（L2 皮革 / L3 金）
  function bokWristBand(ctx, E, F, lv) {
    const b1 = mix(E, F, 0.56);
    const b2 = mix(E, F, 0.86);
    A.smoothStroke(ctx, [b1, b2], 9.6, INK);
    A.smoothStroke(ctx, [b1, b2], 6.1, lv >= 3
      ? gp(ctx, b1[0], b1[1], b2[0], b2[1], [[0, '#cf9f3f'], [0.38, '#ffe487'], [0.7, '#f4cd63'], [1, '#bd8d34']])
      : gp(ctx, b1[0], b1[1], b2[0], b2[1], [[0, '#b17d46'], [0.5, '#95653a'], [1, '#6e4a2b']]));
    A.smoothStroke(ctx, [mix(b1, b2, 0.16), mix(b1, b2, 0.8)], 1.25, lv >= 3 ? 'rgba(255,249,200,.88)' : 'rgba(240,205,150,.5)');
  }

  // ---- 菜问战士（英雄塔顶的拟人青菜，脚底在局部 (0,0)）----
  function drawBokChampion(ctx, lv, t, o) {
    const ph = o.phase || 0;
    const atk = clamp01(o.attackT || 0);
    const breathe = Math.sin(t * 2.0 + ph) * 0.8;
    const sway = Math.sin(t * 1.45 + ph * 0.7) * 0.055;
    const hx = -1.2;
    const hy = -37.6;

    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(-10.0, -3.2);
      ctx.bezierCurveTo(-16.6, -7.0, -19.8, -17.0, -16.6, -25.6);
      ctx.bezierCurveTo(-8.6, -31.6, 8.6, -31.6, 16.6, -25.6);
      ctx.bezierCurveTo(19.8, -17.0, 16.6, -7.0, 10.0, -3.2);
      ctx.quadraticCurveTo(0, 1.2, -10.0, -3.2);
      ctx.closePath();
    }

    /* ===== 1. 头顶叶簇（在头后）===== */
    // 中央叶尖控制在 y≈-68（含描边），配合 BOK_DECK 让三阶总高约 110px、
    // 并且 44px 的 pop-max 图标也留 1px 顶部余量。成长感交给叶冠、肩甲与气场。
    gradLeaf(ctx, -2.4, -45.0, 23.6 - (lv - 1) * 0.1, 7.9, -1.60 + sway,
      [[0, '#3d7b4d'], [0.5, '#6aab5b'], [1, '#a8d87c']], 2.6, 'rgba(230,247,190,.68)');
    gradLeaf(ctx, -8.4, -44.0, 20.0 + (lv - 1) * 0.4, 7.4, -2.28 + sway,
      [[0, '#2f6846'], [0.55, '#529755'], [1, '#8ac56c']], 2.5, 'rgba(222,243,180,.58)');
    gradLeaf(ctx, 4.6, -44.2, 20.2 + (lv - 1) * 0.4, 7.3, -0.86 - sway,
      [[0, '#37734a'], [0.55, '#5fa35a'], [1, '#96ce74']], 2.5, 'rgba(222,243,180,.58)');

    /* ===== 2. 浅绿菜梗身体 ===== */
    bodyPath();
    ctx.fillStyle = gp(ctx, -15, -30, 13, -2, [[0, '#eff9d8'], [0.34, '#d7ecb3'], [0.72, '#abd38a'], [1, '#7bb268']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.0;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    bodyPath();
    ctx.clip();
    A.fillEllipse(ctx, -8.5, -21.5, 8.5, 5.2, 'rgba(255,255,236,.36)', null, 0, -0.5);
    A.fillEllipse(ctx, 9.6, -8.8, 11.2, 9.2, 'rgba(38,78,42,.2)', null, 0, -0.25);
    ctx.strokeStyle = 'rgba(255,255,230,.66)';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.0, -4.8); ctx.quadraticCurveTo(-9.0, -12.5, -7.4, -21.5);
    ctx.moveTo(3.2, -4.4); ctx.quadraticCurveTo(2.4, -13.5, 3.4, -23.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(72,116,62,.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9.6, -6.5); ctx.quadraticCurveTo(11.6, -13.0, 10.4, -20.0);
    ctx.stroke();
    ctx.restore();

    /* ===== 3. 腰带 ===== */
    ctx.beginPath();
    ctx.moveTo(-16.3, -15.8);
    ctx.quadraticCurveTo(0, -11.3, 16.3, -15.4);
    ctx.lineTo(15.6, -10.7);
    ctx.quadraticCurveTo(0, -6.5, -15.6, -10.9);
    ctx.closePath();
    ctx.fillStyle = gp(ctx, 0, -16, 0, -6, [[0, '#a97644'], [0.5, '#7e5530'], [1, '#54361f']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    A.fillEllipse(ctx, -1.6, -11.4, 4.8, 4.3, gp(ctx, -6, -15, 3, -7, [[0, '#fff0a2'], [0.45, '#efc65c'], [1, '#b17e2d']]), INK, 1.9);
    A.fillEllipse(ctx, -1.6, -11.4, 2.2, 2.0, lv >= 3 ? '#4b9d74' : '#5a8f4e', 'rgba(50,36,20,.75)', 0.9);
    A.fillEllipse(ctx, -2.5, -12.7, 1.1, 0.9, 'rgba(255,247,190,.82)');
    A.fillEllipse(ctx, -10.6, -12.4, 1.25, 1.25, lv >= 3 ? '#ffe28a' : '#e3c17a', INK, 0.7);
    A.fillEllipse(ctx, 9.0, -12.8, 1.25, 1.25, lv >= 3 ? '#ffe28a' : '#e3c17a', INK, 0.7);

    /* ===== 4. 二阶起：叶甲胸鳞 ===== */
    if (lv >= 2) {
      const scales = [
        [-11.0, -25.2, 1.86, 10.8], [-4.6, -25.6, 1.74, 11.4], [2.2, -25.8, 1.62, 11.4], [8.8, -25.2, 1.48, 10.6],
        [-7.8, -20.4, 1.82, 10.4], [-1.2, -20.8, 1.70, 10.8], [5.4, -20.8, 1.56, 10.4]
      ];
      for (let i = 0; i < scales.length; i++) {
        const s = scales[i];
        gradLeaf(ctx, s[0], s[1], s[3], 4.4, s[2], [[0, '#3f7f52'], [0.5, '#2f6746'], [1, '#22503a']], 1.9, lv >= 3 ? 'rgba(247,218,132,.82)' : 'rgba(178,219,143,.58)');
      }
      A.fillEllipse(ctx, -4.8, -24.8, 1.5, 1.5, '#f3cf6c', INK, 0.8);
      A.fillEllipse(ctx, 4.8, -25.0, 1.5, 1.5, '#f3cf6c', INK, 0.8);
    }

    /* ===== 5. 叶甲肩甲（大叶 + 侧叶）===== */
    gradLeaf(ctx, -12.6, -26.4, 24.0, 10.2, 2.72 + sway * 0.5, BOK.leafDeep, 2.8, 'rgba(213,240,170,.58)');
    gradLeaf(ctx, 12.6, -26.4, 24.0, 10.2, 0.42 - sway * 0.5, BOK.leafDeep, 2.8, 'rgba(213,240,170,.58)');
    gradLeaf(ctx, -12.0, -32.0, 22.0 + (lv - 1) * 0.8, 7.6, 2.98 + sway, BOK.leafMid, 2.6, 'rgba(226,245,186,.62)');
    gradLeaf(ctx, 12.0, -32.0, 22.0 + (lv - 1) * 0.8, 7.6, 0.18 - sway, BOK.leafMid, 2.6, 'rgba(226,245,186,.62)');
    // 肩根金钉
    if (lv >= 2) {
      A.fillEllipse(ctx, -13.2, -32.0, 2.2, 2.2, '#ffe48a', INK, 1.0);
      A.fillEllipse(ctx, -13.8, -32.7, 0.8, 0.8, 'rgba(255,252,224,.9)');
      A.fillEllipse(ctx, 13.2, -32.0, 2.2, 2.2, '#ffe48a', INK, 1.0);
      A.fillEllipse(ctx, 12.6, -32.7, 0.8, 0.8, 'rgba(255,252,224,.9)');
    }
    // 三阶金叶镶边
    if (lv >= 3) {
      gradLeaf(ctx, -22.4, -31.4, 11.8, 3.6, 2.98 + sway, BOK.gold, 1.9, '#fff6c6');
      gradLeaf(ctx, 22.4, -31.4, 11.8, 3.6, 0.18 - sway, BOK.gold, 1.9, '#fff6c6');
    }

    /* ===== 6. 后手（右拳收在身侧）===== */
    const S2 = [12.6, -25.2];
    const E2 = [21.4, -22.2];
    const F2 = [25.2, -17.4 + breathe * 0.4];
    A.smoothStroke(ctx, [S2, E2, F2], 9.4, INK);
    A.smoothStroke(ctx, [S2, E2, F2], 5.9, gp(ctx, 14, -26, 26, -16, [[0, '#4c8a52'], [0.6, '#6cae5c'], [1, '#8cc66b']]));
    A.smoothStroke(ctx, [mix(S2, E2, 0.25), mix(E2, F2, 0.55)], 1.3, 'rgba(226,247,184,.42)');
    if (lv >= 2) bokWristBand(ctx, E2, F2, lv);
    A.fillEllipse(ctx, F2[0] + 0.7, F2[1] - 1.2, 6.2, 5.9, gp(ctx, F2[0] - 5, F2[1] - 7, F2[0] + 6, F2[1] + 5, [[0, '#bfe58a'], [0.5, '#88c267'], [1, '#4e8e51']]), INK, 2.4);
    A.fillEllipse(ctx, F2[0] + 2.0, F2[1] - 3.2, 2.4, 1.7, 'rgba(255,255,224,.42)', null, 0, -0.5);
    ctx.strokeStyle = 'rgba(52,42,30,.82)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(F2[0] + 3.4, F2[1] - 4.2); ctx.quadraticCurveTo(F2[0] + 4.5, F2[1] - 1.6, F2[0] + 4.0, F2[1] + 1.0);
    ctx.moveTo(F2[0] + 0.8, F2[1] - 4.8); ctx.quadraticCurveTo(F2[0] + 1.6, F2[1] - 2.4, F2[0] + 1.2, F2[1] + 0.2);
    ctx.stroke();

    /* ===== 7. 头 ===== */
    const hg = ctx.createRadialGradient(hx - 5.5, hy - 6.5, 2.0, hx, hy + 1.0, 20.0);
    hg.addColorStop(0, '#b9e28b');
    hg.addColorStop(0.42, '#85c36c');
    hg.addColorStop(0.78, '#5b9e59');
    hg.addColorStop(1, '#3d7b4b');
    A.fillEllipse(ctx, hx, hy, 15.8, 14.8, hg, INK, 3.0);
    ctx.save();
    A.ellipse(ctx, hx, hy, 15.5, 14.5);
    ctx.clip();
    A.fillEllipse(ctx, hx - 6.0, hy - 7.2, 9.4, 6.2, 'rgba(255,255,222,.24)', null, 0, -0.35);
    A.fillEllipse(ctx, hx + 9.5, hy + 10.0, 13.5, 10.0, 'rgba(26,62,38,.22)', null, 0, -0.25);
    ctx.restore();
    // 浅色下巴（菜梗色）
    A.fillEllipse(ctx, hx - 1.8, hy + 8.4, 9.0, 4.8, 'rgba(232,245,200,.56)');

    /* ===== 8. 头带（二阶皮革 / 三阶金）与金叶冠 ===== */
    if (lv >= 2) {
      const band = [[hx - 14.4, hy - 4.2], [hx - 9.6, hy - 9.0], [hx - 1.0, hy - 10.9], [hx + 8.2, hy - 9.3], [hx + 14.2, hy - 4.2]];
      A.smoothStroke(ctx, band, 6.6, INK);
      A.smoothStroke(ctx, band, 4.0, lv >= 3
        ? gp(ctx, hx - 14, hy - 6, hx + 14, hy - 10, [[0, '#c89638'], [0.35, '#ffe486'], [0.65, '#f7d16a'], [1, '#c69436']])
        : gp(ctx, hx - 14, hy - 6, hx + 14, hy - 8, [[0, '#ad7c47'], [0.5, '#93643a'], [1, '#6a482a']]));
      A.smoothStroke(ctx, band, 1.2, lv >= 3 ? 'rgba(255,249,200,.85)' : 'rgba(244,212,160,.5)');
      // 额饰
      A.fillEllipse(ctx, hx - 1.0, hy - 10.2, 3.9, 3.9, gp(ctx, hx - 5, hy - 14, hx + 3, hy - 7, [[0, '#fff0a4'], [0.5, '#f2cb61'], [1, '#b78630']]), INK, 1.6);
      A.fillEllipse(ctx, hx - 1.0, hy - 10.2, 2.0, 2.0, lv >= 3 ? '#4c9e77' : '#5b8b4e', 'rgba(50,36,20,.75)', 0.9);
      A.fillEllipse(ctx, hx - 1.8, hy - 11.1, 0.8, 0.7, 'rgba(255,250,220,.85)');
    }
    if (lv >= 3) {
      // 金色叶冠：三片金叶 + 金环
      A.smoothStroke(ctx, [[hx - 10.2, hy - 11.2], [hx - 4.2, hy - 14.2], [hx + 3.4, hy - 14.2], [hx + 10.2, hy - 11.0]], 5.6, INK);
      A.smoothStroke(ctx, [[hx - 10.2, hy - 11.2], [hx - 4.2, hy - 14.2], [hx + 3.4, hy - 14.2], [hx + 10.2, hy - 11.0]], 3.3, gp(ctx, hx - 10, hy - 12, hx + 10, hy - 13, [[0, '#d09f3e'], [0.4, '#ffe68a'], [0.7, '#f6cf67'], [1, '#c49235']]));
      A.smoothStroke(ctx, [[hx - 10.2, hy - 11.2], [hx - 4.2, hy - 14.2], [hx + 3.4, hy - 14.2], [hx + 10.2, hy - 11.0]], 1.1, 'rgba(255,250,206,.85)');
      gradLeaf(ctx, hx - 2.4, hy - 13.2, 13.0, 4.1, -1.72 + sway * 0.5, BOK.gold, 2.0, '#fff7cc', 1.0);
      gradLeaf(ctx, hx - 6.2, hy - 12.4, 10.4, 3.5, -2.28 + sway * 0.4, [[0, '#cc9a3c'], [0.5, '#ffe385'], [1, '#e5b74e']], 1.9, '#fff7cc', 0.9);
      gradLeaf(ctx, hx + 3.2, hy - 12.6, 10.0, 3.4, -1.04 - sway * 0.4, BOK.goldSoft, 1.9, '#fff7cc', 0.9);
      A.fillEllipse(ctx, hx - 2.2, hy - 13.6, 2.5, 2.5, '#4c9e77', INK, 1.2);
      A.fillEllipse(ctx, hx - 2.9, hy - 14.3, 0.8, 0.8, 'rgba(255,252,228,.9)');
    }

    /* ===== 9. 表情 ===== */
    eye(ctx, hx - 7.4, hy - 1.0, 4.15);
    eye(ctx, hx + 4.7, hy - 2.1, 3.25);
    // 怒眉 / 斗志眉
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 13.4, hy - 8.6); ctx.lineTo(hx - 3.0, hy - 4.8);
    ctx.moveTo(hx + 8.6, hy - 8.8); ctx.lineTo(hx + 1.2, hy - 5.5);
    ctx.stroke();
    // 腮红
    A.fillEllipse(ctx, hx - 11.8, hy + 4.4, 3.0, 2.0, 'rgba(242,150,118,.36)', null, 0, -0.15);
    A.fillEllipse(ctx, hx + 6.8, hy + 4.0, 2.5, 1.8, 'rgba(242,150,118,.34)', null, 0, 0.1);
    // 咧嘴笑（露齿）
    ctx.beginPath();
    ctx.moveTo(hx - 7.2, hy + 5.2);
    ctx.quadraticCurveTo(hx - 1.8, hy + 6.2, hx + 4.0, hy + 5.4);
    ctx.quadraticCurveTo(hx - 0.6, hy + 10.6, hx - 7.2, hy + 5.2);
    ctx.closePath();
    ctx.fillStyle = '#532b26';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';
    ctx.stroke();
    A.fillEllipse(ctx, hx - 2.0, hy + 6.2, 4.3, 1.35, '#fff8e4', 'rgba(66,49,38,.62)', 0.7, -0.05);
    A.fillEllipse(ctx, hx - 0.2, hy + 8.6, 2.1, 1.0, 'rgba(214,112,96,.85)');

    /* ===== 10. 前手（左拳，可出拳）===== */
    const reach = atk * 8.6;
    const S1 = [-12.4, -25.0];
    const E1 = [-20.2 - reach * 0.82, -22.0 - atk * 1.2 + breathe * 0.3];
    const F1 = [-28.6 - reach, -27.0 - atk * 1.8 + breathe * 0.45];
    A.smoothStroke(ctx, [S1, E1, F1], 10.4, INK);
    A.smoothStroke(ctx, [S1, E1, F1], 6.7, gp(ctx, -12, -28, -31, -20, [[0, '#4c8a52'], [0.55, '#72b25f'], [1, '#9bd076']]));
    A.smoothStroke(ctx, [[mix(S1, E1, 0.2)[0] + 0.8, mix(S1, E1, 0.2)[1] - 1.9], [mix(E1, F1, 0.55)[0] + 0.5, mix(E1, F1, 0.55)[1] - 1.8]], 1.4, 'rgba(228,247,188,.44)');
    if (lv >= 2) bokWristBand(ctx, E1, F1, lv);
    // 拳头
    const fx = F1[0] - 1.4;
    const fy = F1[1] - 1.8;
    const fg = ctx.createRadialGradient(fx - 2.6, fy - 3.2, 1.0, fx, fy, 10.0);
    fg.addColorStop(0, '#cdee9b');
    fg.addColorStop(0.48, '#8ec86d');
    fg.addColorStop(1, '#4f8e52');
    A.fillEllipse(ctx, fx, fy, 7.5, 7.0, fg, INK, 2.7);
    ctx.strokeStyle = 'rgba(50,40,28,.84)';
    ctx.lineWidth = 1.55;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx - 5.0, fy - 2.8); ctx.quadraticCurveTo(fx - 4.4, fy - 0.6, fx - 4.9, fy + 1.3);
    ctx.moveTo(fx - 2.2, fy - 3.7); ctx.quadraticCurveTo(fx - 1.5, fy - 1.5, fx - 2.0, fy + 0.4);
    ctx.moveTo(fx + 0.6, fy - 3.6); ctx.quadraticCurveTo(fx + 1.2, fy - 1.6, fx + 0.8, fy + 0.1);
    ctx.stroke();
    A.fillEllipse(ctx, fx + 1.8, fy - 3.2, 2.6, 1.7, 'rgba(255,255,224,.45)', null, 0, -0.35);
    if (lv >= 3) {
      // 三阶：金护指
      A.smoothStroke(ctx, [[fx - 5.9, fy + 2.8], [fx - 2.2, fy + 4.4], [fx + 1.8, fy + 3.6]], 3.6, INK);
      A.smoothStroke(ctx, [[fx - 5.9, fy + 2.8], [fx - 2.2, fy + 4.4], [fx + 1.8, fy + 3.6]], 1.9, '#f4ce66');
    }

    /* ===== 11. 出拳拳风 / 命中星光 ===== */
    if (atk > 0.42) {
      const k = clamp01((atk - 0.42) / 0.34);
      ctx.save();
      ctx.globalAlpha = k;
      A.glowDot(ctx, fx - 6.0, fy - 1.2, 10.5, 'rgba(255,241,166,.95)', 0.6);
      star4(ctx, fx - 9.2, fy - 1.6, 5.0, '#fff6c4', 'rgba(122,86,30,.55)', 1.0);
      A.smoothStroke(ctx, [[fx + 9.6, fy - 5.0], [fx + 17.0, fy - 6.6]], 2.0, 'rgba(232,247,188,.66)');
      A.smoothStroke(ctx, [[fx + 10.4, fy + 2.4], [fx + 16.2, fy + 3.0]], 1.6, 'rgba(232,247,188,.5)');
      ctx.restore();
    }
  }

  // ---- 菜问塔整塔（局部坐标，锚点 0,0，默认朝左）----
  function drawBokchoyTower(ctx, branch, lv, t, o) {
    const ph = o.phase || 0;
    const deckY = BOK_DECK[lv - 1];
    const bob = Math.sin(t * 1.7 + ph) * 1.05;
    const rec = clamp01(o.recoil || 0);
    const atk = clamp01(o.attackT || 0);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* ---- 地面软阴影（小，贴地；不画大圆台）---- */
    if (!o.noShadow) {
      // 下缘不超过 y≈+2（含柔边），保证 44~58px 图标底部不被裁。
      A.fillEllipse(ctx, 1.6, -1.05, 34.5 + (lv - 1) * 1.2, 2.95, 'rgba(16,30,20,.38)');
      A.fillEllipse(ctx, 0.6, -1.05, 23.0, 2.15, 'rgba(8,18,12,.36)');
    }

    /* ---- 三阶：叶冠气场（在最后面）---- */
    if (lv === 3) {
      A.glowDot(ctx, 0, -66, 38, 'rgba(255,226,120,.95)', 0.27);
      A.glowDot(ctx, 0, -82, 23, 'rgba(255,239,160,.95)', 0.2);
      auraArcs(ctx, 0, -67, 39, t, '255,234,150');
    }

    drawBokBanner(ctx, lv, t, o);
    drawBokPedestal(ctx, deckY, lv, t, o);

    /* ---- 英雄站在台面上 ---- */
    ctx.save();
    ctx.translate(0, deckY - 0.2 + bob);
    const lean = atk * 0.06 + rec * 0.05;
    if (lean > 0.001) {
      ctx.translate(0, -10);
      ctx.rotate(-lean);
      ctx.translate(0, 10);
    }
    drawBokChampion(ctx, lv, t, o);
    ctx.restore();

    /* ---- 三阶：环绕金叶光点 ---- */
    if (lv === 3) {
      mote(ctx, -33, -82, 2.6, t, 1.2);
      mote(ctx, 35, -75, 2.2, t, 2.5);
      mote(ctx, 29, -97, 1.9, t, 3.7);
      mote(ctx, -29, -58, 2.0, t, 4.4);
      star4(ctx, -37.5, -68, 2.6 + 0.8 * Math.sin(t * 2.2), 'rgba(255,238,160,.9)', 'rgba(104,74,28,.4)', 0.7);
    }
  }

  /* ================================================================== */
  /*  CABBAGE — 卷心菜投手塔                                              */
  /* ================================================================== */

  // 平台高度 / 卷心菜半径 / 球心高度（三阶更高、更大）。
  // 三阶顶端（含顶芽 + 描边 + 呼吸位移）控制在约 -111，44px 图标顶部也有余量。
  const CAB_PT = [-53.8, -55.8, -59.0];
  const CAB_R = [22.4, 23.3, 23.7];
  const CAB_CY = [-73.2, -75.0, -77.2];

  const CAB = {
    leafDeep: [[0, '#3a2160'], [0.45, '#5d3788'], [0.82, '#8555b0'], [1, '#a274cb']],
    leafMid: [[0, '#472a70'], [0.45, '#6d429a'], [0.82, '#9666c2'], [1, '#b98cdd']],
    leafFront: [[0, '#563180'], [0.5, '#804eb1'], [1, '#b482d8']],
    gold: [[0, '#c99838'], [0.42, '#ffe487'], [0.75, '#f4cd63'], [1, '#bd8d34']],
    goldSoft: [[0, '#eccb6c'], [0.5, '#fff0ab'], [1, '#dfb450']]
  };

  // 小卷心菜徽记（旗面 / 挂旗用）
  function drawCabbageBud(ctx, x, y, s, light) {
    const fill = light || '#c9e89c';
    A.leaf(ctx, x - s * 0.08, y + s * 0.52, s * 1.16, s * 0.5, -2.32, fill, 'rgba(46,32,24,.82)', 1.25, null);
    A.leaf(ctx, x + s * 0.08, y + s * 0.52, s * 1.16, s * 0.5, -0.82, fill, 'rgba(46,32,24,.82)', 1.25, null);
    A.fillEllipse(ctx, x, y, s * 0.58, s * 0.62, fill, 'rgba(46,32,24,.82)', 1.25);
    A.fillEllipse(ctx, x - s * 0.16, y - s * 0.2, s * 0.2, s * 0.16, 'rgba(255,255,230,.68)', null, 0, -0.4);
  }

  // ---- 左侧后方：紫色燕尾旗 ----
  function drawCabBanner(ctx, lv, t, pT, o) {
    const ph = o.phase || 0;
    const px = -24.4;
    const topY = pT - 42 - lv * 1.0;
    const w = 17.0 + lv * 1.4;
    const h = 13.5 + lv * 0.9;
    const sw = Math.sin(t * 1.85 + ph + 0.5) * 2.2;
    const sw2 = Math.sin(t * 1.55 + ph + 1.25) * 1.6;

    // 旗杆
    A.smoothStroke(ctx, [[px, -2.0], [px - 0.8, topY * 0.5], [px, topY]], 5.0, INK);
    A.smoothStroke(ctx, [[px, -2.0], [px - 0.8, topY * 0.5], [px, topY]], 2.5, gp(ctx, px, topY, px, 0, [[0, '#b78f5c'], [0.5, '#9d7547'], [1, '#7c5a34']]));
    A.smoothStroke(ctx, [[px + 0.9, -5], [px + 0.2, topY * 0.5], [px + 0.9, topY + 3]], 0.9, 'rgba(244,224,190,.55)');

    // 金顶珠
    A.fillEllipse(ctx, px, topY - 2.2, 2.7, 2.9, gp(ctx, px, topY - 5, px, topY, [[0, '#fff2b0'], [0.5, '#f2cc66'], [1, '#c08e37']]), INK, 1.3);
    A.fillEllipse(ctx, px - 0.8, topY - 3.2, 0.9, 1.0, 'rgba(255,252,224,.9)');
    if (lv >= 2) {
      A.leaf(ctx, px - 1.8, topY + 4.4, 10.5, 3.9, -2.58 + sw * 0.05, '#8a5ab4', INK, 1.6, 'rgba(234,214,252,.6)');
    }

    // 旗面（向左飘）
    const x0 = px - 1.2;
    const y0 = topY + 4.8;
    function flagPath() {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 - w * 0.55, y0 - 1.2 + sw, x0 - w, y0 + 2.6 + sw);
      ctx.quadraticCurveTo(x0 - w * 0.81, y0 + h * 0.5 + sw2, x0 - w + 5.6, y0 + h * 0.48 + sw2);
      ctx.quadraticCurveTo(x0 - w * 0.81, y0 + h * 0.58 + sw2, x0 - w + 2.6, y0 + h + sw2);
      ctx.quadraticCurveTo(x0 - w * 0.44, y0 + h * 0.8 + sw2, x0, y0 + h);
      ctx.closePath();
    }
    flagPath();
    ctx.fillStyle = gp(ctx, x0, y0, x0 - w, y0 + h, [[0, '#a66fd2'], [0.5, '#7a48a8'], [1, '#522e78']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 旗面内金线 + 金边
    ctx.save();
    flagPath();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(x0 - 2.8, y0 + 3.2);
    ctx.quadraticCurveTo(x0 - 2.4, y0 + h * 0.5, x0 - 3.2, y0 + h - 2.2);
    ctx.strokeStyle = 'rgba(252,230,162,.62)';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.stroke();
    A.fillEllipse(ctx, x0 - w * 0.34, y0 + h * 0.76 + sw2 * 0.6, w * 0.26, 1.6, 'rgba(255,232,164,.22)', null, 0, -0.2);
    ctx.restore();

    // 金边（三阶）
    if (lv >= 3) {
      ctx.beginPath();
      ctx.moveTo(x0 - 1.4, y0 + h - 3.2);
      ctx.quadraticCurveTo(x0 - w * 0.44, y0 + h * 0.8 + sw2 - 2.6, x0 - w + 3.8, y0 + h + sw2 - 2.4);
      ctx.strokeStyle = 'rgba(255,227,140,.92)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0 - 1.8, y0 + 2.4);
      ctx.quadraticCurveTo(x0 - w * 0.55, y0 - 1.2 + sw + 2.2, x0 - w + 2.4, y0 + 4.6 + sw);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,227,140,.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 卷心菜徽
    const ex = x0 - w * 0.44;
    const ey = y0 + h * 0.46 + sw2 * 0.5;
    drawCabbageBud(ctx, ex, ey, 5.3, '#e9f5c8');
    if (lv >= 2) {
      star4(ctx, ex - 9.2, ey - 5.2, 2.2, '#fff0b2', 'rgba(60,44,24,.55)');
      star4(ctx, ex + 8.6, ey - 5.6, 1.6, 'rgba(255,238,170,.9)', null);
    }
  }

  // ---- 塔身：紫灰石塔 + 木梁 + 暖窗 + 挂旗 + 垛口 + 紫布棚裙 ----
  function drawCabBody(ctx, lv, pT, t, o) {
    const ph = o.phase || 0;
    const wB = 21.4 + (lv - 1) * 0.45;
    const wT = 18.4 + (lv - 1) * 0.6;
    const yB = -8.4;
    const yT = pT + 4.2;
    /* ---- 石基 ----（底边 y=+0.2，含描边 +1.45；给 44~58px 图标留底部余量） */
    A.rrPath(ctx, -25.2, -11.4, 50.4, 11.6, 5.2);
    ctx.fillStyle = gp(ctx, -24, -12, 24, 1, [[0, '#b6a6c9'], [0.42, '#86759e'], [1, '#514467']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    A.smoothStroke(ctx, [[-19.6, -10.1], [-5, -9.7], [11, -9.9]], 1.4, 'rgba(248,238,255,.5)');
    ctx.strokeStyle = 'rgba(40,28,58,.5)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9.2, -10.7); ctx.lineTo(-10.6, -5.8);
    ctx.moveTo(10.6, -10.7); ctx.lineTo(11.8, -7.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,28,58,.36)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-20.4, -5.6); ctx.lineTo(-16.4, -4.4); ctx.lineTo(-15.2, -2.6);
    ctx.stroke();
    // 苔藓
    A.fillEllipse(ctx, 16.4, -8.4, 6.0, 2.3, '#7fa16d', 'rgba(40,60,46,.5)', 0.9, 0.1);
    A.fillEllipse(ctx, 15.4, -8.8, 2.2, 0.9, 'rgba(220,237,181,.5)', null, 0, 0.2);
    A.fillEllipse(ctx, -17.6, -8.0, 5.2, 2.1, '#73946b', 'rgba(40,60,46,.45)', 0.9, -0.1);

    /* ---- 石塔身 ---- */
    function shaftPath() {
      ctx.beginPath();
      ctx.moveTo(-wB, yB);
      ctx.bezierCurveTo(-wB - 0.8, yB + (yT - yB) * 0.35, -wT - 1.6, yT - 8, -wT, yT);
      ctx.lineTo(wT, yT);
      ctx.bezierCurveTo(wT + 1.6, yT - 8, wB + 0.8, yB + (yT - yB) * 0.35, wB, yB);
      ctx.closePath();
    }
    shaftPath();
    ctx.fillStyle = gp(ctx, -wB - 1, 0, wB + 1, 0, [[0, '#b9a9cd'], [0.28, '#8e7da7'], [0.6, '#6a5a84'], [1, '#443758']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.save();
    shaftPath();
    ctx.clip();
    // 柱面明暗
    A.fillEllipse(ctx, -wB * 0.62, (yB + yT) / 2, wB * 0.34, Math.abs(yT - yB) * 0.55, 'rgba(255,246,255,.17)', null, 0, -0.06);
    A.fillEllipse(ctx, wB * 0.86, (yB + yT) / 2 + 2, wB * 0.42, Math.abs(yT - yB) * 0.58, 'rgba(24,14,40,.27)', null, 0, 0.04);
    A.fillEllipse(ctx, 0, yT, wB * 1.4, 7.5, 'rgba(28,18,44,.32)');
    A.fillEllipse(ctx, 0, yB, wB * 1.4, 5.0, 'rgba(24,15,38,.32)');

    // 石缝（四层石砌）
    const courseCount = 4;
    for (let c = 1; c < courseCount; c++) {
      const f = c / courseCount;
      const yy = yB + (yT - yB) * f + 1.0;
      const hw = wB + (wT - wB) * f + 0.6;
      ctx.beginPath();
      ctx.moveTo(-hw, yy);
      ctx.quadraticCurveTo(0, yy + 3.0, hw, yy);
      ctx.strokeStyle = 'rgba(42,29,60,.5)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-hw + 1.2, yy + 1.9);
      ctx.quadraticCurveTo(0, yy + 4.9, hw - 1.2, yy + 1.9);
      ctx.strokeStyle = 'rgba(232,218,248,.24)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
    for (let c = 0; c < courseCount; c++) {
      const f0 = c / courseCount;
      const f1 = (c + 1) / courseCount;
      const ya = yB + (yT - yB) * f0 + 4.4;
      const yb = yB + (yT - yB) * f1 - 1.8;
      if (yb - ya < 4) continue;
      const hw = wB + (wT - wB) * (f0 + f1) * 0.5;
      const xs = c % 2 === 0 ? [-0.46, 0.18] : [-0.2, 0.48];
      for (let j = 0; j < xs.length; j++) {
        const xn = xs[j];
        const xx = xn * hw;
        ctx.beginPath();
        ctx.moveTo(xx, ya);
        ctx.quadraticCurveTo(xx + xn * 2.0, (ya + yb) / 2, xx + xn * 1.1, yb);
        ctx.strokeStyle = 'rgba(42,29,60,.42)';
        ctx.lineWidth = 1.45;
        ctx.stroke();
      }
    }
    // 小石斑高光
    A.fillEllipse(ctx, -wB * 0.45, yB + (yT - yB) * 0.3, 2.6, 1.5, 'rgba(240,230,255,.2)', null, 0, -0.25);
    A.fillEllipse(ctx, wB * 0.42, yB + (yT - yB) * 0.62, 2.2, 1.3, 'rgba(28,16,44,.3)', null, 0, 0.2);
    ctx.restore();

    /* ---- 木梁框架（左右立柱 + 顶梁 + 底箍）---- */
    const postL = [[-wB + 1.9, yB - 1.4], [-wB - 0.1, yB + (yT - yB) * 0.36], [-wT - 0.6, yT - 8.5], [-wT + 1.2, yT + 1.2]];
    const postR = [[wB - 1.9, yB - 1.4], [wB + 0.1, yB + (yT - yB) * 0.36], [wT + 0.6, yT - 8.5], [wT - 1.2, yT + 1.2]];
    A.smoothStroke(ctx, postL, 7.4, INK);
    A.smoothStroke(ctx, postL, 4.2, gp(ctx, -wB, yB, -wT, yT, [[0, '#a77b4c'], [0.5, '#8a633d'], [1, '#6a4a2d']]));
    A.smoothStroke(ctx, [[-wB + 2.6, yB + 2], [-wB + 0.7, yB + (yT - yB) * 0.36], [-wT - 0.1, yT - 9]], 1.2, 'rgba(246,218,172,.46)');
    A.smoothStroke(ctx, postR, 7.4, INK);
    A.smoothStroke(ctx, postR, 4.2, gp(ctx, wB, yB, wT, yT, [[0, '#7f5c38'], [0.5, '#6b4c2e'], [1, '#513821']]));
    A.smoothStroke(ctx, [[wB - 2.6, yB + 2], [wB - 0.7, yB + (yT - yB) * 0.36], [wT + 0.1, yT - 9]], 1.2, 'rgba(246,218,172,.3)');

    // 顶梁
    const beamY = pT + 8.2;
    const beam = [[-wT - 1.2, beamY], [0, beamY + 2.4], [wT + 1.2, beamY]];
    A.smoothStroke(ctx, beam, 9.2, INK);
    A.smoothStroke(ctx, beam, 5.5, gp(ctx, -wT, beamY, wT, beamY, [[0, '#b38653'], [0.35, '#c59a64'], [0.7, '#8f673e'], [1, '#67482b']]));
    A.smoothStroke(ctx, [[-wT + 1.6, beamY - 1.0], [0, beamY + 1.0], [wT - 1.6, beamY - 1.0]], 1.4, 'rgba(246,220,174,.46)');
    A.fillEllipse(ctx, -wT - 1.6, beamY + 0.2, 2.6, 2.8, lv >= 3 ? '#ffe48e' : '#d8b878', INK, 1.2);
    A.fillEllipse(ctx, wT + 1.6, beamY + 0.2, 2.6, 2.8, lv >= 3 ? '#ffe48e' : '#d8b878', INK, 1.2);

    // 底箍
    const baseBeam = [[-wB - 0.8, yB + 0.4], [0, yB + 3.0], [wB + 0.8, yB + 0.4]];
    A.smoothStroke(ctx, baseBeam, 8.4, INK);
    A.smoothStroke(ctx, baseBeam, 4.9, gp(ctx, -wB, yB, wB, yB + 3, [[0, '#a87d4e'], [0.4, '#bd905b'], [0.75, '#8a623b'], [1, '#5d4127']]));
    A.smoothStroke(ctx, [[-wB + 3.2, yB + 0.8], [0, yB + 3.0], [wB - 3.2, yB + 0.8]], 1.2, 'rgba(246,220,174,.4)');
    if (lv >= 3) {
      A.smoothStroke(ctx, [[-wB + 1.6, yB + 2.6], [0, yB + 5.0], [wB - 1.6, yB + 2.6]], 2.8, 'rgba(76,52,24,.8)');
      A.smoothStroke(ctx, [[-wB + 1.6, yB + 2.6], [0, yB + 5.0], [wB - 1.6, yB + 2.6]], 1.4, '#f7d471');
      A.fillEllipse(ctx, -wB - 1.4, yB + 1.6, 2.3, 2.4, '#ffe48e', INK, 1.1);
      A.fillEllipse(ctx, wB + 1.4, yB + 1.6, 2.3, 2.4, '#ffe48e', INK, 1.1);
    }

    /* ---- 暖光小拱窗（塔的识别点）---- */
    const wY = pT + 34.8;
    const aw = 8.8;
    const ah = 11.4;
    const aTop = wY - 6.0;
    A.glowDot(ctx, 0, wY, 16.5, 'rgba(255,214,128,.95)', 0.34);
    ctx.beginPath();
    ctx.moveTo(-aw / 2, aTop + ah);
    ctx.lineTo(-aw / 2, aTop + aw * 0.54);
    ctx.quadraticCurveTo(-aw / 2, aTop, 0, aTop);
    ctx.quadraticCurveTo(aw / 2, aTop, aw / 2, aTop + aw * 0.54);
    ctx.lineTo(aw / 2, aTop + ah);
    ctx.closePath();
    ctx.fillStyle = gp(ctx, 0, aTop, 0, aTop + ah, [[0, '#fff6c8'], [0.42, '#ffda80'], [1, '#e9983f']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#5b3a26';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, aTop + 1.4); ctx.lineTo(0, aTop + ah);
    ctx.moveTo(-aw / 2 + 0.6, aTop + 6.2); ctx.lineTo(aw / 2 - 0.6, aTop + 6.2);
    ctx.stroke();
    A.fillEllipse(ctx, -1.8, aTop + 3.0, 1.5, 2.0, 'rgba(255,252,226,.65)', null, 0, -0.3);
    // 窗台
    A.rrPath(ctx, -6.8, aTop + ah - 0.4, 13.6, 3.2, 1.5);
    ctx.fillStyle = gp(ctx, 0, aTop + ah, 0, aTop + ah + 3, [[0, '#bc8e59'], [1, '#7e5a36']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    /* ---- 塔身挂旗（带小卷心菜徽）---- */
    const rodY = pT + 8.8;
    A.rrPath(ctx, -11.6, rodY, 23.2, 3.8, 1.9);
    ctx.fillStyle = gp(ctx, -11, rodY, 11, rodY + 4, [[0, '#c59a62'], [0.5, '#946a40'], [1, '#654628']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    A.fillEllipse(ctx, -12.2, rodY + 1.9, 2.3, 2.5, lv >= 3 ? '#ffe48e' : '#ecc861', INK, 1.1);
    A.fillEllipse(ctx, 12.2, rodY + 1.9, 2.3, 2.5, lv >= 3 ? '#ffe48e' : '#ecc861', INK, 1.1);

    const bt = rodY + 2.4;
    const bw = 8.7;
    const bh = 13.4;
    const sw = Math.sin(t * 1.8 + ph + 0.7) * 1.3;
    ctx.beginPath();
    ctx.moveTo(-bw, bt);
    ctx.lineTo(bw, bt);
    ctx.lineTo(bw + 0.15, bt + bh - 1.2);
    ctx.quadraticCurveTo(bw * 0.55 + sw, bt + bh + 1.5, sw, bt + bh + 2.1);
    ctx.quadraticCurveTo(-bw * 0.55 + sw, bt + bh + 1.5, -bw - 0.15, bt + bh - 1.2);
    ctx.closePath();
    ctx.fillStyle = gp(ctx, 0, bt, 0, bt + bh + 2, [[0, '#a972d3'], [0.5, '#804bad'], [1, '#5b3381']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 金线
    ctx.strokeStyle = lv >= 3 ? '#ffe17f' : 'rgba(240,205,124,.82)';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-bw + 2.0, bt + 2.2); ctx.quadraticCurveTo(-bw + 1.6, bt + bh * 0.55, -bw + 2.4 + sw * 0.6, bt + bh - 1.8);
    ctx.moveTo(bw - 2.0, bt + 2.2); ctx.quadraticCurveTo(bw - 1.6, bt + bh * 0.55, bw - 2.4 + sw * 0.6, bt + bh - 1.8);
    ctx.stroke();
    drawCabbageBud(ctx, sw * 0.4, bt + 6.0, 4.7, '#d2eca6');
    if (lv >= 3) star4(ctx, sw * 0.6, bt + 11.0, 2.2, '#ffe17f', 'rgba(60,38,24,.55)');

    /* ---- 攀藤（左侧）与草叶 ---- */
    const vineTop = pT + 12.0;
    const vPts = [[-wB + 1.0, -5.2], [-wB - 3.4, -12.6], [-wB + 1.2, -20.4], [-wB - 2.8, -28.6], [-wB + 2.0, -36.0], [-wT - 0.4, vineTop]];
    A.smoothStroke(ctx, vPts, 5.0, INK);
    A.smoothStroke(ctx, vPts, 2.7, gp(ctx, -wB - 3, -6, -wB + 2, vineTop, [[0, '#4b8c55'], [0.5, '#6cab5c'], [1, '#96c970']]));
    A.smoothStroke(ctx, [[-wB - 0.6, -6.6], [-wB - 2.8, -12.6], [-wB - 0.6, -19.8]], 0.9, 'rgba(228,246,186,.55)');
    A.leaf(ctx, -wB - 3.4, -13.0, 10.0, 4.0, -2.52 + Math.sin(t * 1.5 + ph) * 0.06, '#7db968', INK, 1.55, 'rgba(228,246,186,.55)');
    A.leaf(ctx, -wB - 2.9, -29.2, 9.4, 3.7, -2.92 + Math.sin(t * 1.3 + ph + 0.7) * 0.05, '#69a75b', INK, 1.5, 'rgba(228,246,186,.5)');
    A.leaf(ctx, -wB - 1.4, -22.0, 8.2, 3.2, -0.55, '#86bf6a', INK, 1.4, null);

    /* ---- 塔顶垛口 + 顶板 + 紫布棚裙 ---- */
    const rw = wT + 6.4;
    // 垛口下沿
    A.fillEllipse(ctx, 0, pT + 5.0, rw + 0.4, 7.0, gp(ctx, 0, pT - 2, 0, pT + 12, [[0, '#6b5a84'], [1, '#3d3152']]), INK, 2.6);
    // 两侧石垛（像小城垛）
    [-1, 1].forEach(function (sgn) {
      const mx = sgn * (rw - 6.2);
      A.rrPath(ctx, mx - 5.6, pT - 8.8, 11.2, 11.4, 2.9);
      ctx.fillStyle = gp(ctx, mx - 6, pT - 9, mx + 6, pT + 3, [[0, '#b5a5c8'], [0.5, '#8979a2'], [1, '#5e5076']]);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.lineJoin = 'round';
      ctx.stroke();
      A.smoothStroke(ctx, [[mx - 3.2, pT - 7.2], [mx + 2.6, pT - 7.2]], 1.3, 'rgba(244,234,255,.5)');
      if (lv >= 3) A.fillEllipse(ctx, mx, pT - 5.4, 1.9, 1.9, '#ffe48e', INK, 1.0);
    });
    // 顶板
    A.rrPath(ctx, -rw, pT - 2.2, rw * 2, 7.0, 3.2);
    ctx.fillStyle = gp(ctx, -rw, pT - 2, rw, pT + 5, [[0, '#b9aacd'], [0.45, '#8c7ba6'], [1, '#5a4c71']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    A.fillEllipse(ctx, 0, pT - 2.0, rw - 1.0, 5.3, gp(ctx, -rw, pT - 7, rw, pT + 3, [[0, '#ccbedf'], [0.5, '#9b8ab4'], [1, '#6e5e88']]), 'rgba(48,35,66,.88)', 1.8);
    if (lv >= 3) {
      ctx.beginPath();
      ctx.ellipse(0, pT - 2.0, rw - 2.4, 4.7, 0, 0.12, Math.PI - 0.12);
      ctx.strokeStyle = 'rgba(74,50,24,.82)';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#f7d471';
      ctx.lineWidth = 1.45;
      ctx.stroke();
    }

    // 紫布棚裙（扇贝形下摆，围在塔顶边沿）
    const vw = rw - 0.6;
    const vy0 = pT + 1.6;
    const vy1 = pT + 11.7 + (lv - 1) * 0.4;
    ctx.beginPath();
    ctx.moveTo(-vw, vy0);
    ctx.lineTo(vw, vy0);
    ctx.lineTo(vw + 0.5, vy1 - 2.2);
    const segs = 4;
    for (let i = 0; i < segs; i++) {
      const xa = vw - (vw * 2) * (i / segs);
      const xb = vw - (vw * 2) * ((i + 1) / segs);
      ctx.quadraticCurveTo((xa + xb) / 2, vy1 + 5.8, xb, vy1 - 2.2);
    }
    ctx.closePath();
    ctx.fillStyle = gp(ctx, 0, vy0, 0, vy1 + 3, [[0, '#a46fd0'], [0.5, '#7f4cab'], [1, '#5a327f']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 布褶与高光
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-vw, vy0); ctx.lineTo(vw, vy0); ctx.lineTo(vw + 0.5, vy1 - 2.2);
    for (let i = 0; i < segs; i++) {
      const xa = vw - (vw * 2) * (i / segs);
      const xb = vw - (vw * 2) * ((i + 1) / segs);
      ctx.quadraticCurveTo((xa + xb) / 2, vy1 + 5.8, xb, vy1 - 2.2);
    }
    ctx.closePath();
    ctx.clip();
    ctx.strokeStyle = 'rgba(48,26,74,.36)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    [-0.5, 0, 0.5].forEach(function (k) {
      ctx.beginPath();
      ctx.moveTo(k * vw, vy0 + 1.0);
      ctx.quadraticCurveTo(k * vw + 1.5, (vy0 + vy1) / 2, k * vw, vy1 - 0.8);
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(234,208,255,.34)';
    ctx.lineWidth = 1.3;
    [-0.74, -0.25, 0.25, 0.74].forEach(function (k) {
      ctx.beginPath();
      ctx.moveTo(k * vw, vy0 + 1.4);
      ctx.quadraticCurveTo(k * vw + 1.0, (vy0 + vy1) / 2, k * vw, vy1 + 0.4);
      ctx.stroke();
    });
    ctx.restore();

    // 金色滚边 + 下摆金穗
    ctx.beginPath();
    ctx.moveTo(-vw + 1.2, vy0 + 2.8);
    ctx.quadraticCurveTo(0, vy0 + 4.0, vw - 1.2, vy0 + 2.8);
    ctx.strokeStyle = 'rgba(50,26,72,.72)';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = lv >= 3 ? '#ffe17f' : (lv === 2 ? '#eacb76' : 'rgba(238,206,128,.8)');
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (let i = 0; i < segs; i++) {
      const xm = vw - (vw * 2) * ((i + 0.5) / segs);
      const gy = vy1 + 1.3;
      star4(ctx, xm, gy, lv >= 3 ? 2.3 : 1.8, lv >= 3 ? '#ffe48e' : '#eacb76', 'rgba(58,34,26,.55)', 0.8);
      if (lv >= 3) {
        ctx.beginPath();
        ctx.moveTo(xm - 1.6, gy + 2.6); ctx.lineTo(xm - 2.2, gy + 6.0);
        ctx.moveTo(xm, gy + 2.8); ctx.lineTo(xm, gy + 6.6);
        ctx.moveTo(xm + 1.6, gy + 2.6); ctx.lineTo(xm + 2.2, gy + 6.0);
        ctx.strokeStyle = '#f6ce67';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    // 裙摆两侧垂穗
    [-1, 1].forEach(function (sgn) {
      const tx = sgn * (vw + 0.6);
      A.smoothStroke(ctx, [[tx, vy0 + 2.4], [tx + sgn * 2.0, vy1 + 1.6], [tx + sgn * 1.0, vy1 + 6.2]], 3.0, INK);
      A.smoothStroke(ctx, [[tx, vy0 + 2.4], [tx + sgn * 2.0, vy1 + 1.6], [tx + sgn * 1.0, vy1 + 6.2]], 1.5, lv >= 3 ? '#f6cf68' : '#c39a62');
      A.fillEllipse(ctx, tx + sgn * 1.0, vy1 + 7.4, 2.2, 2.6, lv >= 3 ? '#ffe48e' : '#b98652', INK, 1.1);
    });
  }

  // ---- 卷心菜投手本体（局部原点 = 球心）----
  function drawCabbagePitcher(ctx, lv, r, t, o) {
    const ph = o.phase || 0;
    const sway = Math.sin(t * 1.45 + ph * 0.7) * 0.05;

    /* ---- 1. 顶芽（在球体之后）---- */
    const spLen = r * 0.42 + lv * 0.3;
    gradLeaf(ctx, -r * 0.10, -r * 0.92, spLen, r * 0.19, -1.82 + sway * 2.4,
      [[0, '#4a8b55'], [0.5, '#79b764'], [1, '#b6dd82']], 2.4, 'rgba(232,248,190,.72)');
    gradLeaf(ctx, r * 0.16, -r * 0.93, spLen * 0.72, r * 0.155, -1.06 - sway * 2.4,
      [[0, '#478457'], [0.5, '#70ad63'], [1, '#a7d27c']], 2.2, 'rgba(232,248,190,.66)');
    gradLeaf(ctx, -r * 0.34, -r * 0.86, spLen * 0.58, r * 0.13, -2.48 + sway * 2.0,
      [[0, '#4a8b55'], [0.5, '#7ab965'], [1, '#b0db7e']], 2.0, 'rgba(232,248,190,.6)');

    /* ---- 2. 紫甘蓝外叶（后层莲座）---- */
    const backLeaves = [
      [-2.10, 1.34, 0.48, 0, 0.10],
      [-1.14, 1.28, 0.45, 1, 0.10],
      [-2.76, 1.20, 0.42, 1, 0.05],
      [-0.42, 1.18, 0.42, 0, 0.05],
      [2.70, 1.06, 0.40, 0, 0.25],
      [0.42, 1.06, 0.40, 1, 0.25]
    ];
    for (let i = backLeaves.length - 1; i >= 0; i--) {
      const L = backLeaves[i];
      const a = L[0] + sway * (i < 2 ? 1.0 : 0.45);
      const len = r * L[1];
      const wid = r * L[2];
      const bx = Math.cos(a) * r * L[4];
      const by = Math.sin(a) * r * L[4];
      gradLeaf(ctx, bx, by, len, wid, a, L[3] === 0 ? CAB.leafDeep : CAB.leafMid, 2.7, 'rgba(236,216,253,.62)');
    }

    /* ---- 3. 浅绿菜心球 ---- */
    const rY = r * 0.965;
    const rg = ctx.createRadialGradient(-r * 0.36, -r * 0.42, r * 0.10, -r * 0.05, r * 0.05, r * 1.35);
    rg.addColorStop(0, '#daf1a7');
    rg.addColorStop(0.35, '#a9d982');
    rg.addColorStop(0.72, '#73b364');
    rg.addColorStop(1, '#42834d');
    A.fillEllipse(ctx, 0, 0, r, rY, rg, INK, 3.1);
    ctx.save();
    A.ellipse(ctx, 0, 0, r - 0.2, rY - 0.2);
    ctx.clip();
    A.fillEllipse(ctx, -r * 0.42, -r * 0.46, r * 0.42, r * 0.28, 'rgba(255,255,228,.27)', null, 0, -0.5);
    A.fillEllipse(ctx, r * 0.5, r * 0.55, r * 0.6, r * 0.45, 'rgba(24,58,36,.2)', null, 0, -0.3);
    // 包心叶褶
    ctx.strokeStyle = 'rgba(40,92,52,.36)';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, -r * 0.28); ctx.quadraticCurveTo(-r * 0.84, -r * 0.55, -r * 0.56, -r * 0.76);
    ctx.moveTo(r * 0.8, -r * 0.22); ctx.quadraticCurveTo(r * 0.82, -r * 0.5, r * 0.56, -r * 0.74);
    ctx.moveTo(-r * 0.32, r * 0.9); ctx.quadraticCurveTo(-r * 0.05, r * 0.78, r * 0.2, r * 0.9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,247,194,.36)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.32); ctx.quadraticCurveTo(-r * 0.74, -r * 0.54, -r * 0.5, -r * 0.72);
    ctx.moveTo(r * 0.62, r * 0.86); ctx.quadraticCurveTo(r * 0.74, r * 0.7, r * 0.78, r * 0.52);
    ctx.stroke();
    ctx.restore();

    /* ---- 4. 前层紫叶（环抱球体下缘）---- */
    gradLeaf(ctx, -r * 0.56, r * 0.64, r * 0.98, r * 0.42, -2.42 + sway, CAB.leafFront, 2.7, 'rgba(240,222,254,.66)');
    gradLeaf(ctx, r * 0.56, r * 0.64, r * 0.98, r * 0.42, -0.72 - sway, CAB.leafDeep, 2.7, 'rgba(240,222,254,.58)');

    /* ---- 5. 表情 ---- */
    // 腮红
    A.fillEllipse(ctx, -r * 0.62, r * 0.25, r * 0.18, r * 0.11, 'rgba(240,134,150,.4)', null, 0, -0.12);
    A.fillEllipse(ctx, r * 0.52, r * 0.23, r * 0.16, r * 0.1, 'rgba(240,134,150,.36)', null, 0, 0.1);
    eye(ctx, -r * 0.37, -r * 0.03, r * 0.205);
    eye(ctx, r * 0.27, -r * 0.09, r * 0.17);
    // 眉毛（专注、斗志）
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.63, -r * 0.36); ctx.lineTo(-r * 0.16, -r * 0.23);
    ctx.moveTo(r * 0.48, -r * 0.41); ctx.lineTo(r * 0.09, -r * 0.27);
    ctx.stroke();
    // 张嘴笑
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, r * 0.25);
    ctx.quadraticCurveTo(0, r * 0.30, r * 0.24, r * 0.26);
    ctx.quadraticCurveTo(0, r * 0.56, -r * 0.24, r * 0.25);
    ctx.closePath();
    ctx.fillStyle = '#4d2a25';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // 上排牙 + 舌头
    A.fillEllipse(ctx, 0.2, r * 0.322, r * 0.15, r * 0.048, '#fff8e5', 'rgba(68,49,38,.6)', 0.7, 0.03);
    A.fillEllipse(ctx, 0.4, r * 0.41, r * 0.085, r * 0.055, 'rgba(222,120,112,.9)');

    /* ---- 6. 三阶：金箍额带 + 紫宝石 ---- */
    if (lv >= 3) {
      const band = [[-r * 0.74, -r * 0.46], [-r * 0.38, -r * 0.73], [0, -r * 0.82], [r * 0.38, -r * 0.73], [r * 0.74, -r * 0.46]];
      A.smoothStroke(ctx, band, 6.2, INK);
      A.smoothStroke(ctx, band, 4.0, gp(ctx, -r, -r, r, -r * 0.4, [[0, '#c99838'], [0.38, '#ffe487'], [0.72, '#f4cd63'], [1, '#bd8d34']]));
      A.smoothStroke(ctx, band, 1.2, 'rgba(255,249,204,.82)');
      A.fillEllipse(ctx, 0, -r * 0.79, 3.9, 3.9, gp(ctx, -3, -r, 3, -r * 0.6, [[0, '#fff0a2'], [0.5, '#f2cb61'], [1, '#b78630']]), INK, 1.6);
      A.fillEllipse(ctx, 0, -r * 0.79, 2.1, 2.1, '#7a49a6', INK, 0.9);
      A.fillEllipse(ctx, -0.8, -r * 0.82, 0.8, 0.75, 'rgba(255,246,222,.88)');
    }
  }

  // ---- 藤蔓弹弓（右侧，木头 + 藤缠 + 紫布兜 + 小卷心菜弹丸）----
  function drawCabSling(ctx, lv, pT, t, o) {
    const ph = o.phase || 0;
    const rec = clamp01(o.recoil || 0);
    const sway = Math.sin(t * 1.9 + ph + 0.5) * 0.75;
    const base = [28.2, pT + 2.2];
    const joint = [33.4, pT - 19.0];
    const tipL = [29.3, pT - 36.0 - lv * 1.2];
    const tipR = [43.4, pT - 33.0 - lv * 1.2];
    const ballX = 36.4 - rec * 7.0 + sway * 0.7;
    const ballY = pT - 32.4 - lv * 1.5 + Math.sin(t * 1.8 + ph) * 0.45 + rec * 2.0;
    const ballR = 7.1 + (lv - 1) * 0.4;

    // 手柄
    A.smoothStroke(ctx, [base, [31.0, pT - 8.0], joint], 8.0, INK);
    A.smoothStroke(ctx, [base, [31.0, pT - 8.0], joint], 4.6, gp(ctx, 27, pT, 36, pT - 20, [[0, '#c0935c'], [0.45, '#d0a26b'], [1, '#7c5934']]));
    A.smoothStroke(ctx, [[29.4, pT - 2.0], [31.0, pT - 9.0], [33.0, pT - 17.0]], 1.25, 'rgba(248,222,176,.55)');

    // 两个叉枝
    function prong(tip) {
      const midX = (joint[0] + tip[0]) / 2 + (tip[0] < joint[0] ? -1.2 : 1.2);
      const midY = (joint[1] + tip[1]) / 2 + 1.0;
      const pts = [joint, [midX, midY], tip];
      A.smoothStroke(ctx, pts, 7.6, INK);
      A.smoothStroke(ctx, pts, 4.2, gp(ctx, joint[0], joint[1], tip[0], tip[1], [[0, '#9d7043'], [0.55, '#c1915a'], [1, '#d5a873']]));
      A.smoothStroke(ctx, [[joint[0] + 0.8, joint[1] - 1.0], [midX, midY - 0.8], [tip[0] + (tip[0] < joint[0] ? 0.6 : -0.4), tip[1] + 2.0]], 1.0, 'rgba(250,226,180,.5)');
      A.fillEllipse(ctx, tip[0], tip[1], 3.3, 3.3, gp(ctx, tip[0] - 3, tip[1] - 3, tip[0] + 3, tip[1] + 3, [[0, '#fff1a6'], [0.5, '#f0c55e'], [1, '#bd8a35']]), INK, 1.4);
      A.fillEllipse(ctx, tip[0] - 0.9, tip[1] - 1.0, 1.0, 0.9, 'rgba(255,250,208,.88)');
    }
    prong(tipL);
    prong(tipR);

    // 藤蔓螺旋缠柄 + 嫩叶
    const vinePts = [[27.6, pT - 1.0], [32.0, pT - 4.6], [28.8, pT - 8.6], [33.0, pT - 12.4], [30.0, pT - 16.2], [33.8, pT - 19.8]];
    A.smoothStroke(ctx, vinePts, 3.2, INK);
    A.smoothStroke(ctx, vinePts, 1.6, '#82ba69');
    gradLeaf(ctx, 28.0, pT - 17.2, 10.5, 3.9, -2.42 + sway * 0.02, [[0, '#4d8e55'], [0.5, '#78b566'], [1, '#a8d67d']], 1.9, 'rgba(232,248,194,.6)');
    gradLeaf(ctx, 31.4, pT - 9.2, 8.6, 3.4, -0.72, [[0, '#4d8e55'], [0.5, '#78b566'], [1, '#a8d67d']], 1.8, 'rgba(232,248,194,.6)');

    // 弹力带（两根，从叉尖垂到布兜）
    const cradleY = ballY + ballR * 0.9;
    const bL = [tipL, [tipL[0] - 1.0, (tipL[1] + cradleY) / 2 + 0.5], [ballX - ballR * 0.68, cradleY - 0.6]];
    const bR = [tipR, [tipR[0] + 1.2, (tipR[1] + cradleY) / 2 + 0.5], [ballX + ballR * 0.68, cradleY - 0.6]];
    A.smoothStroke(ctx, bL, 4.0, INK);
    A.smoothStroke(ctx, bL, 1.9, '#c39ce4');
    A.smoothStroke(ctx, bR, 4.0, INK);
    A.smoothStroke(ctx, bR, 1.9, '#a67bcb');

    // 紫布兜
    A.fillEllipse(ctx, ballX, cradleY, ballR + 2.6, 5.3, gp(ctx, ballX - ballR, cradleY - 5, ballX + ballR, cradleY + 5, [[0, '#b988df'], [0.5, '#834cb1'], [1, '#56307c']]), INK, 2.2);
    A.smoothStroke(ctx, [[ballX - ballR + 0.4, cradleY - 0.8], [ballX, cradleY + 1.6], [ballX + ballR - 0.4, cradleY - 0.8]], 2.6, 'rgba(58,34,26,.85)');
    A.smoothStroke(ctx, [[ballX - ballR + 0.4, cradleY - 0.8], [ballX, cradleY + 1.6], [ballX + ballR - 0.4, cradleY - 0.8]], 1.3, lv >= 3 ? '#ffe17f' : '#e9c577');

    // 小卷心菜弹丸
    const bg = ctx.createRadialGradient(ballX - ballR * 0.36, ballY - ballR * 0.42, 0.8, ballX, ballY, ballR * 1.25);
    bg.addColorStop(0, '#dbf1a9');
    bg.addColorStop(0.45, '#9bce7a');
    bg.addColorStop(1, '#53904e');
    A.fillEllipse(ctx, ballX, ballY, ballR, ballR * 0.97, bg, INK, 2.6);
    gradLeaf(ctx, ballX - ballR * 0.62, ballY + ballR * 0.58, ballR * 0.94, ballR * 0.36, -2.36, CAB.leafDeep, 1.8, 'rgba(240,222,254,.6)');
    gradLeaf(ctx, ballX + ballR * 0.64, ballY + ballR * 0.56, ballR * 0.94, ballR * 0.36, -0.78, CAB.leafMid, 1.8, 'rgba(240,222,254,.6)');
    ctx.strokeStyle = 'rgba(45,98,54,.52)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ballX - ballR * 0.5, ballY + ballR * 0.2); ctx.quadraticCurveTo(ballX, ballY + ballR * 0.36, ballX + ballR * 0.52, ballY + ballR * 0.16);
    ctx.stroke();
    A.fillEllipse(ctx, ballX - ballR * 0.35, ballY - ballR * 0.38, ballR * 0.32, ballR * 0.22, 'rgba(255,255,228,.55)', null, 0, -0.45);
    if (lv >= 3) {
      ctx.beginPath();
      ctx.ellipse(ballX, ballY, ballR - 0.8, ballR * 0.97 - 0.8, 0, Math.PI * 0.12, Math.PI * 0.88);
      ctx.strokeStyle = '#f8d570';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 三阶：金箍在叉尖下方一点点（装饰环）
    if (lv >= 2) {
      const gx = joint[0] + 0.6;
      const gy = joint[1] + 3.2;
      A.smoothStroke(ctx, [[gx - 4.8, gy - 0.2], [gx, gy + 1.8], [gx + 4.8, gy - 0.2]], 4.2, INK);
      A.smoothStroke(ctx, [[gx - 4.8, gy - 0.2], [gx, gy + 1.8], [gx + 4.8, gy - 0.2]], 2.2, lv >= 3 ? '#ffdf7c' : '#d9b06a');
    }
  }

  // ---- 卷心菜的两只叶片手臂 ----
  function drawCabArms(ctx, lv, r, cy, pT, t, o) {
    const ph = o.phase || 0;
    const rec = clamp01(o.recoil || 0);
    const sway = Math.sin(t * 1.6 + ph) * 0.045;
    const armStops = [[0, '#4d8e55'], [0.55, '#72b360'], [1, '#9ed077']];

    /* ---- 左前手臂：伸向左前方，张开叶指（瞄准 / 投掷预备）---- */
    const S0 = [-r * 0.78, cy + r * 0.44];
    const E0 = [-r * 1.17 - rec * 3.0, cy + r * 0.46 + Math.sin(t * 1.7 + ph) * 0.9];
    const W0 = [-r * 1.42 - rec * 4.0, cy + r * 0.30];
    A.smoothStroke(ctx, [S0, E0, W0], 9.2, INK);
    A.smoothStroke(ctx, [S0, E0, W0], 5.6, gp(ctx, S0[0], S0[1], W0[0], W0[1], armStops));
    A.smoothStroke(ctx, [[mix(S0, E0, 0.3)[0] + 0.4, mix(S0, E0, 0.3)[1] - 1.8], [mix(E0, W0, 0.6)[0] + 0.4, mix(E0, W0, 0.6)[1] - 1.6]], 1.3, 'rgba(228,247,188,.44)');
    // 叶掌
    A.fillEllipse(ctx, W0[0] + 1.6, W0[1] + 1.6, 5.6, 5.3, gp(ctx, W0[0] - 4, W0[1] - 5, W0[0] + 6, W0[1] + 6, [[0, '#b7e085'], [0.5, '#82bd64'], [1, '#4d8c51']]), INK, 2.4);
    // 三片叶指（张开）
    gradLeaf(ctx, W0[0] + 1.6, W0[1] + 0.6, 13.2, 4.7, -2.62 + sway * 2.0, [[0, '#5a9b57'], [0.55, '#84c069'], [1, '#b6df84']], 2.3, 'rgba(236,249,198,.66)');
    gradLeaf(ctx, W0[0] + 1.2, W0[1] + 2.2, 10.8, 4.0, 2.84 + sway * 2.0, [[0, '#4e8f54'], [0.55, '#75b561'], [1, '#a5d47a']], 2.2, 'rgba(236,249,198,.6)');
    gradLeaf(ctx, W0[0] + 3.0, W0[1] + 3.2, 8.6, 3.3, 2.28 + sway * 1.6, [[0, '#4e8f54'], [0.55, '#72b35f'], [1, '#9dd075']], 2.0, 'rgba(236,249,198,.58)');

    /* ---- 右手臂：抓住弹弓手柄 ---- */
    const S1 = [r * 0.78, cy + r * 0.38];
    const E1 = [r * 0.98 + 2.2, cy + r * 0.30 + Math.sin(t * 1.9 + ph + 0.8) * 0.8];
    const G1 = [33.2, pT - 12.2 - rec * 1.2];
    A.smoothStroke(ctx, [S1, E1, G1], 9.4, INK);
    A.smoothStroke(ctx, [S1, E1, G1], 5.8, gp(ctx, S1[0], S1[1], G1[0], G1[1], armStops));
    A.smoothStroke(ctx, [[mix(S1, E1, 0.3)[0] - 0.2, mix(S1, E1, 0.3)[1] - 1.8], [mix(E1, G1, 0.55)[0], mix(E1, G1, 0.55)[1] - 1.8]], 1.3, 'rgba(228,247,188,.42)');
    // 叶掌握住手柄
    A.fillEllipse(ctx, G1[0] + 0.6, G1[1] - 0.6, 5.7, 5.3, gp(ctx, G1[0] - 4, G1[1] - 5, G1[0] + 6, G1[1] + 6, [[0, '#b7e085'], [0.5, '#82bd64'], [1, '#4d8c51']]), INK, 2.4);
    gradLeaf(ctx, G1[0] + 1.7, G1[1] - 2.4, 10.6, 4.0, -0.56 + sway, [[0, '#5a9b57'], [0.55, '#84c069'], [1, '#b6df84']], 2.1, 'rgba(236,249,198,.64)');
    gradLeaf(ctx, G1[0] + 2.2, G1[1] + 1.6, 8.8, 3.4, 0.42 - sway, [[0, '#4e8f54'], [0.55, '#75b561'], [1, '#a5d47a']], 2.0, 'rgba(236,249,198,.6)');
  }

  // ---- 卷心菜投手塔整塔（局部坐标，锚点 0,0，默认朝左）----
  function drawCabbageTower(ctx, branch, lv, t, o) {
    const ph = o.phase || 0;
    const pT = CAB_PT[lv - 1];
    const r = CAB_R[lv - 1];
    const cy = CAB_CY[lv - 1];
    const rec = clamp01(o.recoil || 0);
    const bob = Math.sin(t * 1.8 + ph) * 1.05;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* ---- 地面软阴影 ---- */
    if (!o.noShadow) {
      // 下缘不超过 y≈+2（含柔边），保证 44~58px 图标底部不被裁。
      A.fillEllipse(ctx, 1.8, -1.05, 36.0 + (lv - 1) * 1.2, 2.95, 'rgba(14,18,28,.38)');
      A.fillEllipse(ctx, 0.6, -1.05, 24.0, 2.15, 'rgba(8,10,18,.38)');
    }

    /* ---- 三阶：紫金气场（最后面）---- */
    if (lv === 3) {
      A.glowDot(ctx, 0, -65, 38, 'rgba(205,160,255,.95)', 0.3);
      A.glowDot(ctx, 0, -80, 21, 'rgba(255,231,150,.95)', 0.22);
      auraArcs(ctx, 0, -64, 39, t, '228,200,255');
    }

    drawCabBanner(ctx, lv, t, pT, o);
    drawCabBody(ctx, lv, pT, t, o);

    /* ---- 卷心菜投手 ---- */
    ctx.save();
    ctx.translate(0, cy + bob);
    if (rec > 0.001) {
      ctx.translate(0, 9);
      ctx.rotate(-rec * 0.055);
      ctx.translate(0, -9);
    }
    drawCabbagePitcher(ctx, lv, r, t, o);
    ctx.restore();

    /* ---- 藤蔓弹弓 ---- */
    drawCabSling(ctx, lv, pT, t, o);

    /* ---- 叶片手臂 ---- */
    drawCabArms(ctx, lv, r, cy + bob, pT, t, o);

    /* ---- 三阶：金色光叶与光点 ---- */
    if (lv === 3) {
      mote(ctx, -35, -84, 2.5, t, 1.1);
      mote(ctx, 39, -78, 2.2, t, 2.3);
      mote(ctx, 27, -101, 1.9, t, 3.3);
      mote(ctx, -29, -97, 2.0, t, 4.1);
      star4(ctx, 38, -101, 3.0 + 0.8 * Math.sin(t * 2.3), 'rgba(255,238,160,.92)', 'rgba(104,74,28,.4)', 0.7);
      star4(ctx, -40, -70, 2.4 + 0.6 * Math.sin(t * 2.0 + 1), 'rgba(255,238,160,.86)', 'rgba(104,74,28,.36)', 0.6);
    }
  }

  /* ================================================================== */
  /*  BOKCHOY GUARD — 菜问小队士兵（三人共用绘制函数）                     */
  /* ================================================================== */

  // 三个体型变体：均衡 / 高挑嫩绿 / 敦实墨绿
  const GUARD_V = [
    { s: 1.00, wx: 1.00, tuft: 1.00, tone: 0 },
    { s: 1.045, wx: 0.93, tuft: 1.06, tone: 1 },
    { s: 0.97, wx: 1.06, tuft: 0.92, tone: 2 }
  ];
  const GUARD_TONES = [
    { head: ['#b6e086', '#7fbc68', '#4a8f50', '#3a7a49'], leafDeep: [[0, '#2c6444'], [0.5, '#448852'], [1, '#72b161']], leafMid: [[0, '#39774b'], [0.5, '#5fa45b'], [1, '#98cf74']], arm: [[0, '#4e8c53'], [0.55, '#73b260'], [1, '#9bcf76']], fist: ['#c5e993', '#8cc66b', '#4f8e52'] },
    { head: ['#c9ed94', '#95cc70', '#5c9f55', '#44874c'], leafDeep: [[0, '#3b7a4e'], [0.5, '#5da058'], [1, '#94ca6e']], leafMid: [[0, '#4b8c51'], [0.5, '#79b75f'], [1, '#b3dc80']], arm: [[0, '#64a457'], [0.55, '#8bc66e'], [1, '#b7df85']], fist: ['#d6f0a1', '#a2d47a', '#66a65a'] },
    { head: ['#9bd181', '#63a85d', '#3d8050', '#2f6c46'], leafDeep: [[0, '#235840'], [0.5, '#37774b'], [1, '#5ea15a']], leafMid: [[0, '#2c6746'], [0.5, '#4c8f55'], [1, '#7fbb66']], arm: [[0, '#427f4d'], [0.55, '#62a158'], [1, '#88c26b']], fist: ['#b6e084', '#78b762', '#447f4b'] }
  ];

  // 菜问士兵（局部原点 = 双脚脚底；内在高约 48.5px，由包装函数按等级/体型缩放）
  function drawBokSoldier(ctx, lv, t, o, variant, phase) {
    const V = GUARD_V[variant];
    const T = GUARD_TONES[V.tone];
    const atk = clamp01(o.attackT || 0);
    const bob = Math.sin(t * 7.2 + phase) * (atk > 0.08 ? 1.7 : 0.75);
    const sway = Math.sin(t * 5.6 + phase * 1.3) * 0.07;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* ---- 脚下软阴影 ---- */
    A.fillEllipse(ctx, 0.5, 0.8, 12.5 * V.wx, 3.7, 'rgba(13,24,15,.36)');

    ctx.save();
    // 出拳时身体前倾（绕脚上方 7px 处转动，脚底不动）
    if (atk > 0.001) {
      ctx.translate(0, -7);
      ctx.rotate(-atk * 0.08);
      ctx.translate(0, 7);
    }
    ctx.scale(V.s * V.wx, V.s);
    ctx.translate(0, bob * 0.35);

    /* ---- 0. 三阶小气场（在身后）---- */
    if (lv >= 3) {
      A.glowDot(ctx, -1.5, -23, 26, 'rgba(255,229,130,.95)', 0.25);
    }

    /* ---- 1. 后层肩叶（在身体后）---- */
    gradLeaf(ctx, -7.4, -21.4, 15.6, 5.9, 2.74 + sway, T.leafDeep, 2.3, 'rgba(222,243,178,.58)');
    gradLeaf(ctx, 7.4, -21.4, 15.6, 5.9, 0.40 - sway, T.leafDeep, 2.3, 'rgba(222,243,178,.58)');

    /* ---- 2. 后手（右拳，收在身侧）---- */
    const S2 = [7.6, -17.8];
    const E2 = [12.8, -15.6];
    const F2 = [15.6, -11.4 + bob * 0.3];
    A.smoothStroke(ctx, [S2, E2, F2], 7.8, INK);
    A.smoothStroke(ctx, [S2, E2, F2], 4.7, gp(ctx, 8, -19, 16, -10, T.arm));
    if (lv >= 2) {
      const b1 = mix(E2, F2, 0.58);
      const b2 = mix(E2, F2, 0.88);
      A.smoothStroke(ctx, [b1, b2], 7.6, INK);
      A.smoothStroke(ctx, [b1, b2], 4.6, lv >= 3 ? '#f3cd64' : '#9a6a3d');
    }
    A.fillEllipse(ctx, F2[0] + 0.5, F2[1] - 0.9, 4.7, 4.4, gp(ctx, F2[0] - 4, F2[1] - 5, F2[0] + 5, F2[1] + 4, [[0, T.fist[0]], [0.5, T.fist[1]], [1, T.fist[2]]]), INK, 2.1);
    A.fillEllipse(ctx, F2[0] + 1.5, F2[1] - 2.4, 1.7, 1.2, 'rgba(255,255,224,.45)', null, 0, -0.5);

    /* ---- 3. 菜根小脚 ---- */
    A.fillEllipse(ctx, -5.0, -2.4, 4.3, 2.8, gp(ctx, -8, -5, -1, 0, [[0, '#e8f4cd'], [0.6, '#c9e3a6'], [1, '#95c07a']]), INK, 1.9);
    A.fillEllipse(ctx, 4.9, -2.6, 4.2, 2.8, gp(ctx, 2, -5, 8, 0, [[0, '#e2f0c6'], [0.6, '#c0dca0'], [1, '#8ab773']]), INK, 1.9);
    A.fillEllipse(ctx, -6.1, -2.9, 1.4, 0.7, 'rgba(255,255,232,.55)', null, 0, -0.3);

    /* ---- 4. 浅色菜梗身体 ---- */
    function bodyPath() {
      ctx.beginPath();
      ctx.moveTo(-7.2, -3.4);
      ctx.bezierCurveTo(-12.0, -6.6, -13.4, -14.6, -10.4, -21.0);
      ctx.bezierCurveTo(-5.6, -25.4, 5.6, -25.4, 10.4, -21.0);
      ctx.bezierCurveTo(13.4, -14.6, 12.0, -6.6, 7.2, -3.4);
      ctx.quadraticCurveTo(0, 0.4, -7.2, -3.4);
      ctx.closePath();
    }
    bodyPath();
    ctx.fillStyle = gp(ctx, -11, -24, 10, -2, [[0, '#f0fad9'], [0.36, '#d9edb6'], [0.74, '#afd58c'], [1, '#7fb66c']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    bodyPath();
    ctx.clip();
    A.fillEllipse(ctx, -5.6, -17.0, 5.4, 3.6, 'rgba(255,255,236,.38)', null, 0, -0.5);
    A.fillEllipse(ctx, 6.4, -6.2, 7.6, 6.4, 'rgba(38,78,42,.2)', null, 0, -0.25);
    ctx.strokeStyle = 'rgba(255,255,230,.66)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4.2, -4.8); ctx.quadraticCurveTo(-6.2, -10.6, -5.0, -16.6);
    ctx.moveTo(2.4, -4.6); ctx.quadraticCurveTo(1.8, -11.4, 2.6, -18.2);
    ctx.stroke();
    ctx.restore();

    /* ---- 5. 绿色腰带 + 小铜扣 ---- */
    ctx.beginPath();
    ctx.moveTo(-10.7, -13.3);
    ctx.quadraticCurveTo(0, -10.2, 10.7, -13.1);
    ctx.lineTo(10.3, -9.3);
    ctx.quadraticCurveTo(0, -6.2, -10.3, -9.5);
    ctx.closePath();
    ctx.fillStyle = gp(ctx, 0, -14, 0, -6, [[0, '#4b8a55'], [0.5, '#386f48'], [1, '#24503a']]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.lineJoin = 'round';
    ctx.stroke();
    A.fillEllipse(ctx, -1.0, -9.9, 2.8, 2.5, gp(ctx, -4, -12, 2, -7, [[0, '#fff0a2'], [0.5, '#efc65c'], [1, '#b17e2d']]), INK, 1.3);
    A.fillEllipse(ctx, -1.0, -9.9, 1.2, 1.1, lv >= 3 ? '#4b9d74' : '#58884b', 'rgba(50,36,20,.7)', 0.6);

    /* ---- 6. 二阶起：叶甲胸鳞 + 右肩圆护 ---- */
    if (lv >= 2) {
      const scales = [[-4.8, -20.6, 1.82, 8.2], [0.6, -20.9, 1.64, 8.6], [5.8, -20.5, 1.46, 8.0]];
      for (let i = 0; i < scales.length; i++) {
        const s = scales[i];
        gradLeaf(ctx, s[0], s[1], s[3], 3.5, s[2], [[0, '#3f7f52'], [0.5, '#2e6645'], [1, '#21503a']], 1.7, lv >= 3 ? 'rgba(247,218,132,.82)' : 'rgba(178,219,143,.58)');
      }
      // 右肩圆护（木质，三阶金边）
      A.fillEllipse(ctx, 8.4, -21.2, 5.0, 5.7, gp(ctx, 4, -27, 13, -16, [[0, '#d2a66a'], [0.5, '#9a6f3f'], [1, '#684526']]), INK, 2.2);
      A.fillEllipse(ctx, 8.4, -21.2, 3.2, 3.8, null, lv >= 3 ? '#ffe48e' : '#e3c27c', 1.3);
      A.fillEllipse(ctx, 8.4, -21.2, 1.6, 1.6, lv >= 3 ? '#ffe48e' : '#e6cd8c', INK, 0.8);
    }

    /* ---- 7. 前层领叶 ---- */
    gradLeaf(ctx, -7.6, -22.4, 12.4, 4.9, 2.34 + sway, T.leafMid, 2.2, 'rgba(228,246,188,.62)');
    gradLeaf(ctx, 7.6, -22.4, 12.4, 4.9, 0.80 - sway, T.leafMid, 2.2, 'rgba(228,246,188,.62)');

    /* ---- 8. 头顶叶簇（在头后）---- */
    gradLeaf(ctx, -1.2, -36.0, 11.4 * V.tuft, 4.9, -1.68 + sway, [[0, '#3f7d4e'], [0.5, '#69ac5c'], [1, '#a9d97c']], 2.4, 'rgba(230,247,190,.68)');
    gradLeaf(ctx, -4.9, -35.2, 9.4 * V.tuft, 4.2, -2.34 + sway, [[0, '#33704a'], [0.55, '#57a05a'], [1, '#8fc970']], 2.3, 'rgba(226,244,184,.6)');
    gradLeaf(ctx, 3.4, -35.4, 9.8 * V.tuft, 4.1, -0.96 - sway, [[0, '#39774c'], [0.55, '#60a75c'], [1, '#98cf75']], 2.3, 'rgba(226,244,184,.6)');

    /* ---- 9. 小青菜头 ---- */
    const hx = -0.5;
    const hy = -28.2;
    const hg = ctx.createRadialGradient(hx - 4.0, hy - 4.8, 1.6, hx, hy + 0.8, 14.6);
    hg.addColorStop(0, T.head[0]);
    hg.addColorStop(0.42, T.head[1]);
    hg.addColorStop(0.78, T.head[2]);
    hg.addColorStop(1, T.head[3]);
    A.fillEllipse(ctx, hx, hy, 11.4, 10.7, hg, INK, 2.6);
    ctx.save();
    A.ellipse(ctx, hx, hy, 11.1, 10.4);
    ctx.clip();
    A.fillEllipse(ctx, hx - 4.2, hy - 5.0, 6.6, 4.4, 'rgba(255,255,224,.25)', null, 0, -0.35);
    A.fillEllipse(ctx, hx + 6.8, hy + 7.0, 9.6, 7.0, 'rgba(24,60,36,.22)', null, 0, -0.25);
    ctx.restore();
    // 浅色下巴
    A.fillEllipse(ctx, hx - 1.2, hy + 6.0, 6.4, 3.3, 'rgba(234,246,204,.56)');

    /* ---- 10. 二阶皮革头带 / 三阶金叶冠 ---- */
    if (lv >= 2) {
      const band = [[hx - 10.4, hy - 3.4], [hx - 6.4, hy - 6.8], [hx - 0.6, hy - 8.0], [hx + 5.8, hy - 6.9], [hx + 10.2, hy - 3.6]];
      A.smoothStroke(ctx, band, 5.0, INK);
      A.smoothStroke(ctx, band, 3.0, lv >= 3
        ? gp(ctx, hx - 10, hy - 4, hx + 10, hy - 7, [[0, '#c89638'], [0.38, '#ffe486'], [0.72, '#f4cd63'], [1, '#bd8d34']])
        : gp(ctx, hx - 10, hy - 4, hx + 10, hy - 6, [[0, '#ad7c47'], [0.5, '#93643a'], [1, '#6a482a']]));
      A.smoothStroke(ctx, band, 1.0, lv >= 3 ? 'rgba(255,249,200,.85)' : 'rgba(244,212,160,.5)');
      A.fillEllipse(ctx, hx - 0.8, hy - 7.5, 2.7, 2.7, gp(ctx, hx - 4, hy - 10, hx + 2, hy - 5, [[0, '#fff0a4'], [0.5, '#f2cb61'], [1, '#b78630']]), INK, 1.3);
      A.fillEllipse(ctx, hx - 0.8, hy - 7.5, 1.4, 1.4, lv >= 3 ? '#7a49a6' : '#55854b', 'rgba(50,36,20,.7)', 0.7);
    }
    if (lv >= 3) {
      // 金叶冠（小）
      A.smoothStroke(ctx, [[hx - 6.6, hy - 8.4], [hx - 2.4, hy - 10.6], [hx + 2.6, hy - 10.4], [hx + 6.6, hy - 8.2]], 4.2, INK);
      A.smoothStroke(ctx, [[hx - 6.6, hy - 8.4], [hx - 2.4, hy - 10.6], [hx + 2.6, hy - 10.4], [hx + 6.6, hy - 8.2]], 2.4, gp(ctx, hx - 6, hy - 9, hx + 6, hy - 10, [[0, '#d09f3e'], [0.4, '#ffe68a'], [1, '#c49235']]));
      gradLeaf(ctx, hx - 1.3, hy - 9.8, 7.4, 2.5, -1.70 + sway * 0.5, CAB.gold, 1.8, '#fff7cc', 0.8);
      gradLeaf(ctx, hx - 4.0, hy - 9.2, 6.0, 2.1, -2.28, [[0, '#cc9a3c'], [0.5, '#ffe385'], [1, '#e5b74e']], 1.7, '#fff7cc', 0.7);
      gradLeaf(ctx, hx + 2.0, hy - 9.4, 5.8, 2.0, -1.04, CAB.goldSoft, 1.7, '#fff7cc', 0.7);
    }

    /* ---- 11. 小脸（斗志 / 自信）---- */
    eye(ctx, hx - 4.9, hy - 0.5, 3.25);
    eye(ctx, hx + 3.2, hy - 1.2, 2.65);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 9.6, hy - 6.2); ctx.lineTo(hx - 2.3, hy - 3.8);
    ctx.moveTo(hx + 6.4, hy - 6.4); ctx.lineTo(hx + 1.0, hy - 4.2);
    ctx.stroke();
    A.fillEllipse(ctx, hx - 7.8, hy + 3.4, 2.1, 1.4, 'rgba(242,150,118,.38)', null, 0, -0.15);
    A.fillEllipse(ctx, hx + 4.8, hy + 3.2, 1.8, 1.25, 'rgba(242,150,118,.36)', null, 0, 0.1);
    // 嘴
    ctx.beginPath();
    ctx.moveTo(hx - 4.7, hy + 4.7);
    ctx.quadraticCurveTo(hx - 0.9, hy + 6.8, hx + 3.2, hy + 4.9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.95;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx + 3.2, hy + 4.9); ctx.lineTo(hx + 3.9, hy + 3.9);
    ctx.stroke();
    // 小虎牙
    ctx.beginPath();
    ctx.moveTo(hx - 2.6, hy + 5.9); ctx.lineTo(hx - 1.4, hy + 7.4); ctx.lineTo(hx - 0.5, hy + 6.3);
    ctx.closePath();
    ctx.fillStyle = '#fff8e6';
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,42,30,.8)';
    ctx.lineWidth = 0.9;
    ctx.lineJoin = 'round';
    ctx.stroke();

    /* ---- 12. 前手（左拳，可出拳，带拳风）---- */
    const reach = atk * 7.4;
    const S1 = [-8.0, -18.2];
    const E1 = [-13.4 - reach * 0.8, -15.6 - atk * 0.8 + bob * 0.15];
    const F1 = [-17.2 - reach, -19.6 - atk * 1.4 + bob * 0.2];
    A.smoothStroke(ctx, [S1, E1, F1], 8.0, INK);
    A.smoothStroke(ctx, [S1, E1, F1], 4.9, gp(ctx, -8, -20, -26, -16, T.arm));
    A.smoothStroke(ctx, [[mix(S1, E1, 0.22)[0] + 0.5, mix(S1, E1, 0.22)[1] - 1.5], [mix(E1, F1, 0.58)[0] + 0.3, mix(E1, F1, 0.58)[1] - 1.4]], 1.1, 'rgba(228,247,188,.44)');
    if (lv >= 2) {
      const b1 = mix(E1, F1, 0.56);
      const b2 = mix(E1, F1, 0.86);
      A.smoothStroke(ctx, [b1, b2], 7.8, INK);
      A.smoothStroke(ctx, [b1, b2], 4.7, lv >= 3
        ? gp(ctx, b1[0], b1[1], b2[0], b2[1], [[0, '#cf9f3f'], [0.4, '#ffe487'], [1, '#bd8d34']])
        : gp(ctx, b1[0], b1[1], b2[0], b2[1], [[0, '#b17d46'], [0.5, '#95653a'], [1, '#6e4a2b']]));
    }
    const fx = F1[0] - 1.3;
    const fy = F1[1] - 1.3;
    const fg = ctx.createRadialGradient(fx - 1.8, fy - 2.2, 0.7, fx, fy, 7.0);
    fg.addColorStop(0, T.fist[0]);
    fg.addColorStop(0.5, T.fist[1]);
    fg.addColorStop(1, T.fist[2]);
    A.fillEllipse(ctx, fx, fy, 5.25, 4.95, fg, INK, 2.2);
    ctx.strokeStyle = 'rgba(50,40,28,.84)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx - 3.4, fy - 1.8); ctx.quadraticCurveTo(fx - 3.0, fy - 0.2, fx - 3.3, fy + 1.0);
    ctx.moveTo(fx - 1.2, fy - 2.6); ctx.quadraticCurveTo(fx - 0.9, fy - 1.0, fx - 1.1, fy + 0.3);
    ctx.stroke();
    A.fillEllipse(ctx, fx + 1.4, fy - 2.2, 1.8, 1.2, 'rgba(255,255,224,.46)', null, 0, -0.4);

    /* ---- 13. 出拳星光 / 速度线 ---- */
    if (atk > 0.42) {
      const k = clamp01((atk - 0.42) / 0.34);
      ctx.save();
      ctx.globalAlpha = k;
      A.glowDot(ctx, fx - 5.0, fy - 0.8, 8.4, 'rgba(255,241,166,.95)', 0.58);
      star4(ctx, fx - 7.8, fy - 1.1, 4.1, '#fff6c4', 'rgba(122,86,30,.55)', 0.9);
      A.smoothStroke(ctx, [[fx + 7.0, fy - 3.6], [fx + 13.2, fy - 4.8]], 1.7, 'rgba(232,247,188,.66)');
      A.smoothStroke(ctx, [[fx + 7.4, fy + 2.0], [fx + 12.0, fy + 2.6]], 1.4, 'rgba(232,247,188,.5)');
      ctx.restore();
    }

    /* ---- 14. 三阶光点 ---- */
    if (lv >= 3) {
      star4(ctx, -15.5 + Math.sin(t * 2.2 + phase) * 1.5, -33.5 + Math.cos(t * 1.8 + phase) * 1.5, 2.3 + 0.6 * Math.sin(t * 3.1 + phase), '#ffe98f', 'rgba(104,74,28,.45)', 0.6);
      star4(ctx, 15.0 + Math.sin(t * 1.9 + phase + 1) * 1.4, -37.0 + Math.cos(t * 2.1 + phase + 0.4) * 1.4, 1.9 + 0.5 * Math.sin(t * 2.7 + phase + 1), '#ffe98f', 'rgba(104,74,28,.42)', 0.5);
    }

    ctx.restore();
  }

  /* ================================================================== */
  /*  包装：A.drawTower / A.drawGuard                                      */
  /* ================================================================== */

  A.drawTower = function (ctx, type, branch, level, x, y, t, dir, opts) {
    if (type !== 'bokchoy' && type !== 'cabbage') {
      return prevDrawTower.apply(this, arguments);
    }
    const o = opts || {};
    const lv = levelOf(level);
    const scale = o.scale || 1;
    const tt = Number.isFinite(t) ? t : 0;
    const px = Number.isFinite(x) ? x : 0;
    const py = Number.isFinite(y) ? y : 0;
    ctx.save();
    ctx.translate(px, py);
    // 与旧 drawTower 相同：dir > 0 时整体水平镜像（默认朝左）
    ctx.scale(dir > 0 ? -scale : scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (type === 'bokchoy') drawBokchoyTower(ctx, branch || null, lv, tt, o);
    else drawCabbageTower(ctx, branch || null, lv, tt, o);
    ctx.restore();
  };

  A.drawGuard = function (ctx, type, branch, level, x, y, t, dir, opts) {
    if (type !== 'bokchoy') {
      return prevDrawGuard.apply(this, arguments);
    }
    const o = opts || {};
    const lv = levelOf(level);
    const tt = Number.isFinite(t) ? t : 0;
    // 小队同屏三人：phase 间隔约 1.94（game.js: (tower.id*1.37 + i*1.94) % 6），
    // 因此可以由 phase 稳健地推出三个不同体型；若 opts.index 存在则优先使用。
    const phase = Number.isFinite(o.phase) ? o.phase : (Number(o.index) || 0) * 1.94;
    let idx;
    if (Number.isFinite(o.index)) idx = Math.floor(o.index);
    else idx = Math.round(phase / 1.94);
    idx = ((idx % 3) + 3) % 3;

    // 视觉高度：L1 ≈ 42~47px，L2 ≈ 45~50px，L3 ≈ 48~54px（不含脚下软阴影）
    const baseScale = (0.91 + (lv - 1) * 0.065) * (o.scale || 1);
    const px = Number.isFinite(x) ? x : 0;
    const py = Number.isFinite(y) ? y : 0;
    ctx.save();
    ctx.translate(px, py);
    // 默认朝左（与场景塔一致）；dir > 0 面向右侧
    ctx.scale(dir > 0 ? -baseScale : baseScale, baseScale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    drawBokSoldier(ctx, lv, tt, o, idx, phase);
    ctx.restore();
  };

  // 仅供预览/调试读取的元信息（不参与游戏逻辑）
  A._sceneTowerArt = {
    version: '1.4.0',
    types: ['bokchoy', 'cabbage'],
    bokchoy: { deckY: BOK_DECK.slice() },
    cabbage: { platformTop: CAB_PT.slice(), cabbageR: CAB_R.slice(), cabbageCy: CAB_CY.slice() }
  };
})();
