(function () {
  'use strict';

  const A = window.VGArt;
  const D = window.VGData;
  const SP = A._sp;
  const INK = A.INK;
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ */
  /*  Icon canvases                                                      */
  /* ------------------------------------------------------------------ */

  function prep(canvas, size) {
    const ratio = 2;
    canvas.width = Math.max(2, Math.round(size * ratio));
    canvas.height = Math.max(2, Math.round(size * ratio));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);
    return ctx;
  }

  A.paintTowerIcon = function (canvas, type, branch, level, size) {
    const s = size || 64;
    const ctx = prep(canvas, s);
    ctx.save();
    ctx.translate(s * 0.5, s - 2);
    const k = s / 120;
    ctx.scale(k, k);
    A.drawTower(ctx, type, branch || null, level || 1, 0, 0, 0.35, -1, { phase: 0.4 });
    ctx.restore();
  };

  A.paintEnemyIcon = function (canvas, type, size) {
    const s = size || 64;
    const ctx = prep(canvas, s);
    const cfg = D.ENEMIES[type];
    if (!cfg) return;
    const k = (s - 7) / cfg.top;
    ctx.save();
    ctx.translate(s * 0.57, s - 3);
    ctx.scale(k, k);
    A.drawEnemy(ctx, type, 0, 0, 0.4, { air: !!cfg.air, walk: 0.35, phase: 0.4, icon: true });
    ctx.restore();
  };

  A.paintHeroPortrait = function (canvas, size) {
    const s = size || 64;
    const ctx = prep(canvas, s);
    ctx.save();
    ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 0.5, 0, TAU); ctx.clip();
    const g = ctx.createRadialGradient(s * 0.35, s * 0.3, 2, s * 0.5, s * 0.5, s * 0.65);
    g.addColorStop(0, '#b6d96e');
    g.addColorStop(0.5, '#6b9c4c');
    g.addColorStop(1, '#2d5536');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    // leafy backdrop
    A.leaf(ctx, s * 0.05, s * 0.92, s * 0.42, s * 0.16, -1.05, '#3d6e3a', 'rgba(28,47,25,.75)', 1.6, null);
    A.leaf(ctx, s * 0.95, s * 0.86, s * 0.36, s * 0.14, -2.1, '#4e8241', 'rgba(28,47,25,.75)', 1.6, null);
    A.glowDot(ctx, s * 0.72, s * 0.25, s * 0.35, 'rgba(255,231,132,.7)', 0.6);
    ctx.translate(s * 0.46, s * 1.48);
    const k = s / 84;
    ctx.scale(k, k);
    A.drawHero(ctx, 0, 0, { t: 0.35, dir: 1, scale: 1, idle: true });
    ctx.restore();
    // rim
    ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 1, 0, TAU);
    ctx.strokeStyle = 'rgba(33,24,15,.6)'; ctx.lineWidth = 2; ctx.stroke();
  };

  A.paintAbilityIcon = function (canvas, id, size) {
    const s = size || 64;
    const ctx = prep(canvas, s);
    ctx.save();
    const r = s * 0.16;
    A.rrPath(ctx, 1.5, 1.5, s - 3, s - 3, r);
    const g = ctx.createLinearGradient(0, 0, s, s);
    let accent = '#ffd35c';
    if (id === 'vine') { g.addColorStop(0, '#3b7440'); g.addColorStop(0.55, '#285430'); g.addColorStop(1, '#15311f'); accent = '#c8ee78'; }
    else { g.addColorStop(0, '#7c3228'); g.addColorStop(0.55, '#59251e'); g.addColorStop(1, '#301613'); accent = '#ffc35c'; }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#20170f'; ctx.lineWidth = 2.6; ctx.stroke();
    A.rrPath(ctx, 4.5, 4.5, s - 9, s - 9, r * 0.78);
    ctx.strokeStyle = 'rgba(255,223,139,.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.save();
    A.rrPath(ctx, 2, 2, s - 4, s - 4, r);
    ctx.clip();
    if (id === 'vine') {
      // curling vines
      const vines = [
        [[s * 0.2, s * 0.88], [s * 0.16, s * 0.63], [s * 0.36, s * 0.65], [s * 0.39, s * 0.45], [s * 0.24, s * 0.35], [s * 0.31, s * 0.22]],
        [[s * 0.7, s * 0.89], [s * 0.76, s * 0.68], [s * 0.58, s * 0.57], [s * 0.66, s * 0.37], [s * 0.55, s * 0.27], [s * 0.63, s * 0.17]],
        [[s * 0.46, s * 0.9], [s * 0.5, s * 0.7], [s * 0.42, s * 0.55], [s * 0.52, s * 0.42], [s * 0.49, s * 0.26]]
      ];
      vines.forEach(function (pts, vi) {
        A.smoothStroke(ctx, pts, 7.5, '#1a2a17');
        A.smoothStroke(ctx, pts, 3.8, vi === 1 ? '#8ec959' : '#71b649');
        A.smoothStroke(ctx, pts, 1.2, 'rgba(229,255,168,.55)');
      });
      A.leaf(ctx, s * 0.3, s * 0.58, s * 0.22, s * 0.085, -0.75, '#a2d566', '#1d2e19', 1.8, 'rgba(42,77,34,.5)');
      A.leaf(ctx, s * 0.7, s * 0.52, s * 0.2, s * 0.08, -2.45, '#86c151', '#1d2e19', 1.8, null);
      A.leaf(ctx, s * 0.47, s * 0.4, s * 0.18, s * 0.07, -0.85, '#c0e279', '#1d2e19', 1.6, null);
      A.leaf(ctx, s * 0.44, s * 0.77, s * 0.2, s * 0.08, 3.35, '#6aac47', '#1d2e19', 1.7, null);
      for (let i = 0; i < 5; i++) {
        A.fillEllipse(ctx, s * (0.28 + i * 0.1), s * (0.26 + (i % 2) * 0.08), 1.6, 1.6, 'rgba(255,238,147,.8)');
      }
    } else {
      // cherry bomb emblem
      A.glowDot(ctx, s * 0.5, s * 0.6, s * 0.55, 'rgba(255,141,77,.55)', 0.75);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.28;
        ctx.beginPath();
        ctx.moveTo(s * 0.5 + Math.cos(a) * s * 0.27, s * 0.56 + Math.sin(a) * s * 0.27);
        ctx.lineTo(s * 0.5 + Math.cos(a) * s * 0.42, s * 0.56 + Math.sin(a) * s * 0.42);
        ctx.strokeStyle = 'rgba(255,203,93,.72)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke();
      }
      // stems
      ctx.beginPath();
      ctx.moveTo(s * 0.4, s * 0.59);
      ctx.quadraticCurveTo(s * 0.44, s * 0.4, s * 0.55, s * 0.27);
      ctx.moveTo(s * 0.65, s * 0.64);
      ctx.quadraticCurveTo(s * 0.6, s * 0.43, s * 0.55, s * 0.27);
      ctx.strokeStyle = '#1d2c16'; ctx.lineWidth = 5.2; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = '#7aae4b'; ctx.lineWidth = 2.4; ctx.stroke();
      A.leaf(ctx, s * 0.55, s * 0.28, s * 0.23, s * 0.09, -0.48, '#8bc257', '#1d2c16', 1.8, 'rgba(47,80,35,.5)');
      // cherries
      const cherries = [[s * 0.37, s * 0.65, s * 0.18], [s * 0.65, s * 0.69, s * 0.185]];
      cherries.forEach(function (c, i) {
        const cg = ctx.createRadialGradient(c[0] - c[2] * 0.35, c[1] - c[2] * 0.4, 1, c[0], c[1], c[2] * 1.25);
        cg.addColorStop(0, '#ff8c72'); cg.addColorStop(0.42, '#df4e43'); cg.addColorStop(1, '#9c2f32');
        A.fillEllipse(ctx, c[0], c[1], c[2], c[2] * 0.96, cg, '#26160f', 2.4);
        A.fillEllipse(ctx, c[0] - c[2] * 0.34, c[1] - c[2] * 0.4, c[2] * 0.23, c[2] * 0.16, 'rgba(255,246,211,.72)', null, 0, -0.5);
        A.fillEllipse(ctx, c[0] + c[2] * 0.35, c[1] + c[2] * 0.4, c[2] * 0.32, c[2] * 0.2, 'rgba(102,28,30,.35)', null, 0, 0.3);
      });
      // fuse sparks
      A.fillEllipse(ctx, s * 0.57, s * 0.22, 2.8, 2.8, '#fff0a0', '#2a1a0f', 1.1);
      A.fillEllipse(ctx, s * 0.63, s * 0.16, 1.7, 1.7, '#ffb64a');
    }
    ctx.restore();
    ctx.restore();
  };

  /* ------------------------------------------------------------------ */
  /*  Projectiles                                                        */
  /* ------------------------------------------------------------------ */

  A.drawProjectile = function (ctx, p, t) {
    const x = p.x, y = p.y;
    const kind = p.kind || 'pea';
    const ang = p.angle || 0;
    ctx.save();
    if (kind === 'pea') {
      const hero = p.hero;
      const r = p.r || (hero ? 5.8 : 5.0);
      const fill = hero ? '#dcf38b' : '#8ed157';
      const c1 = Math.cos(ang), s1 = Math.sin(ang);
      // tail
      ctx.beginPath();
      ctx.moveTo(x - c1 * 14, y - s1 * 14);
      ctx.lineTo(x, y);
      ctx.strokeStyle = hero ? 'rgba(229,250,150,.48)' : 'rgba(161,217,101,.4)';
      ctx.lineWidth = r * 1.2; ctx.lineCap = 'round'; ctx.stroke();
      A.fillEllipse(ctx, x, y, r, r, fill, '#233018', 2.1);
      A.fillEllipse(ctx, x - r * 0.3, y - r * 0.35, r * 0.38, r * 0.38, 'rgba(255,255,224,.8)');
      if (hero) A.glowDot(ctx, x, y, 15, 'rgba(233,255,139,.75)', 0.45);
    } else if (kind === 'fire') {
      const r = p.r || 6.5;
      A.glowDot(ctx, x, y, 22, 'rgba(255,148,62,.85)', 0.55);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang - Math.PI / 2);
      SP.drawFlame(ctx, 0, 5, r * 2.5, r * 4.3, '#ff7d2c', '#ffe05f', '#fff099', 1.5, t);
      ctx.restore();
      A.fillEllipse(ctx, x, y, r, r, '#ff9a3c', INK, 2.2);
      A.fillEllipse(ctx, x - r * 0.25, y - r * 0.25, r * 0.44, r * 0.44, '#ffe887');
    } else if (kind === 'ice') {
      const r = p.r || 5.8;
      A.glowDot(ctx, x, y, 19, 'rgba(154,235,255,.8)', 0.5);
      for (let i = 1; i <= 3; i++) {
        const tx = x - Math.cos(ang) * i * 7;
        const ty = y - Math.sin(ang) * i * 7;
        A.fillEllipse(ctx, tx, ty, r * (0.58 - i * 0.13), r * (0.58 - i * 0.13), 'rgba(209,247,255,' + (0.55 - i * 0.13).toFixed(2) + ')');
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang + 0.25);
      A.fillEllipse(ctx, 0, 0, r * 0.86, r, '#80d4e9', INK, 2.1);
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.55, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.55, 0); ctx.closePath();
      ctx.fillStyle = 'rgba(232,252,255,.68)'; ctx.fill();
      ctx.strokeStyle = 'rgba(51,113,140,.65)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
      A.fillEllipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.24, r * 0.24, 'rgba(255,255,255,.85)');
    } else if (kind === 'sun') {
      const r = p.r || 4.6;
      A.glowDot(ctx, x, y, 18, 'rgba(255,226,112,.9)', 0.55);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 4 + (p.phase || 0));
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.lineTo(0, -r * 1.9);
        ctx.strokeStyle = 'rgba(255,228,112,.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
      }
      ctx.restore();
      A.fillEllipse(ctx, x, y, r, r, '#ffda5c', INK, 2.1);
      A.fillEllipse(ctx, x - r * 0.25, y - r * 0.3, r * 0.36, r * 0.36, '#fff7c2');
    } else if (kind === 'melon') {
      const r = p.r || 10;
      A.glowDot(ctx, x, y, r * 2.5, 'rgba(156,234,247,.55)', 0.45);
      ctx.save();
      // p.x / p.y move along the straight ground line; arc lifts the visible melon.
      ctx.translate(x, y - (p.arc || 0) * 52);
      ctx.rotate(p.spin || 0);
      ctx.scale(p.scale || 1, p.scale || 1);
      A._sp.drawMelonBall(ctx, 0, 0, r, p.level || 2, t);
      ctx.restore();
    } else if (kind === 'cabbage') {
      const r = 7.0;
      const big = !!p.big;
      const sc = big ? (p.bigScale || 1.5) : 1;
      if (big) A.glowDot(ctx, x, y - (p.arc || 0) * 62, r * 6.4, 'rgba(255,222,130,.72)', 0.5);
      else A.glowDot(ctx, x, y - (p.arc || 0) * 62, r * 3.2, 'rgba(190,235,120,.38)', 0.4);
      ctx.save();
      // The straight ground line stays in p.y; the visual arc lifts the cabbage.
      ctx.translate(x, y - (p.arc || 0) * 62);
      ctx.rotate(p.spin || 0);
      ctx.scale(sc, sc);
      // outer leafy wrapper
      A.ellipse(ctx, 0, 0, r * 1.42, r * 1.28);
      ctx.fillStyle = big ? '#77ad4b' : '#79b858'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.1; ctx.lineJoin = 'round'; ctx.stroke();
      A.leaf(ctx, -r * 0.95, r * 0.15, r * 0.95, r * 0.45, -0.9, '#91c965', INK, 1.5, null);
      A.leaf(ctx, r * 0.9, r * 0.05, r * 0.9, r * 0.4, 0.78, '#6aa650', INK, 1.5, null);
      A.leaf(ctx, r * 0.05, r * 0.78, r * 0.86, r * 0.36, 1.7, '#84bc5a', INK, 1.5, null);
      // tightly wrapped pale heart
      A.fillEllipse(ctx, 0, -r * 0.05, r * 0.78, r * 0.72, '#d9ecab', INK, 1.9);
      A.fillEllipse(ctx, -r * 0.2, -r * 0.26, r * 0.4, r * 0.25, '#eef8c8');
      ctx.strokeStyle = 'rgba(88,133,64,.72)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.16); ctx.quadraticCurveTo(0, r * 0.14, r * 0.55, -r * 0.18);
      ctx.moveTo(-r * 0.35, r * 0.31); ctx.quadraticCurveTo(0, r * 0.46, r * 0.38, r * 0.27);
      ctx.stroke();
      if (big) {
        // golden ribbons for the 1.5x stun cabbage
        ctx.strokeStyle = '#ffe28a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 1.05, -r * 0.82); ctx.quadraticCurveTo(0, -r * 1.22, r * 1.05, -r * 0.82);
        ctx.stroke();
        A.fillEllipse(ctx, -r * 0.28, -r * 0.3, r * 0.26, r * 0.17, 'rgba(255,255,230,.85)');
      }
      ctx.restore();
    } else if (kind === 'snowball') {
      const r = p.r || 5;
      A.fillEllipse(ctx, x, y, r, r, '#e5f9ff', INK, 1.8);
    }
    ctx.restore();
  };

  /* ------------------------------------------------------------------ */
  /*  Ground / impact effects                                           */
  /* ------------------------------------------------------------------ */

  function alphaFor(e, fadeIn, fadeOut) {
    const a = Math.min(1, e.age / (fadeIn || 0.12));
    const b = Math.min(1, Math.max(0, (e.dur - e.age) / (fadeOut || 0.25)));
    return Math.max(0, Math.min(a, b));
  }

  function drawVineField(ctx, e, t) {
    const r = e.r || 125;
    const prog = Math.min(1, e.age / 0.32);
    const grow = 1 - Math.pow(1 - prog, 3);
    const fade = Math.min(1, Math.max(0, (e.dur - e.age) / 0.55));
    const rand = A.rng(7711 + (e.seed || 0) * 13);
    ctx.save();
    ctx.globalAlpha = fade;
    // rich green pulse on the ground
    const g = ctx.createRadialGradient(e.x, e.y, r * 0.1, e.x, e.y, r);
    g.addColorStop(0, 'rgba(131,202,77,.28)');
    g.addColorStop(0.7, 'rgba(93,166,65,.12)');
    g.addColorStop(1, 'rgba(93,166,65,0)');
    ctx.fillStyle = g;
    A.ellipse(ctx, e.x, e.y, r * grow, r * 0.62 * grow);
    ctx.fill();
    ctx.strokeStyle = 'rgba(182,235,103,' + (0.65 * fade).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -t * 14;
    A.ellipse(ctx, e.x, e.y, r * 0.94 * grow, r * 0.59 * grow);
    ctx.stroke();
    ctx.setLineDash([]);
    // cracks / earth arcs
    ctx.strokeStyle = 'rgba(47,71,32,.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = rand() * TAU;
      const rad = r * (0.35 + rand() * 0.5) * grow;
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(a) * rad, e.y + Math.sin(a) * rad * 0.62);
      ctx.lineTo(e.x + Math.cos(a + 0.3) * (rad + 18), e.y + Math.sin(a + 0.3) * (rad + 18) * 0.62);
      ctx.stroke();
    }
    // rising, twisting vines
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU + rand() * 0.55;
      const dist = r * (0.32 + rand() * 0.68) * grow;
      const bx = e.x + Math.cos(a) * dist;
      const by = e.y + Math.sin(a) * dist * 0.62;
      const hgt = (32 + rand() * 38) * grow;
      const bend = (rand() - 0.5) * 24;
      const sway = Math.sin(t * 3 + i) * 4;
      const pts = [[bx - 5, by + 4], [bx - 3 + bend * 0.3, by - hgt * 0.45], [bx + bend + sway, by - hgt * 0.78], [bx + bend * 0.5 + sway, by - hgt]];
      A.smoothStroke(ctx, pts, 7, '#1d311a');
      A.smoothStroke(ctx, pts, 3.6, i % 2 ? '#86c858' : '#6eb34b');
      A.smoothStroke(ctx, pts, 1.2, 'rgba(223,248,155,.5)');
      // tiny leaves & thorn
      A.leaf(ctx, bx + bend * 0.3, by - hgt * 0.48, 13, 5.2, -0.75 + (i % 3 - 1) * 0.45, i % 2 ? '#9bd263' : '#76b94e', '#1e3119', 1.8, null);
      A.leaf(ctx, bx + bend * 0.7 + sway, by - hgt * 0.78, 11, 4.4, -2.25 + (i % 3 - 1) * 0.35, '#a8da6c', '#1e3119', 1.7, null);
      if (i % 3 === 0) {
        A.poly(ctx, [[bx - 4, by - hgt * 0.65], [bx - 12, by - hgt * 0.69], [bx - 5, by - hgt * 0.57]], true);
        ctx.fillStyle = '#e5d26b'; ctx.fill(); ctx.strokeStyle = '#2a2d18'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
    // central knot
    ctx.strokeStyle = '#20361b'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(e.x, e.y, 22 * grow, 13 * grow, 0.2, 0.4, 5.2); ctx.stroke();
    ctx.strokeStyle = '#77b958'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(229,249,161,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    // motes
    for (let i = 0; i < 8; i++) {
      const a = rand() * TAU;
      const rr = r * rand() * grow;
      A.glowDot(ctx, e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr * 0.55 - 10 - rand() * 30, 5, 'rgba(208,246,121,.9)', 0.55 * (0.4 + 0.6 * Math.sin(t * 3 + i)));
    }
    ctx.restore();
  }

  function drawCherryMark(ctx, e, t) {
    const r = e.r || 150;
    const fuse = e.fuse || 0.5;
    const p = Math.min(1, e.age / fuse);
    const pulse = 0.5 + 0.5 * Math.sin(t * (12 + p * 22));
    ctx.save();
    // target ring
    const g = ctx.createRadialGradient(e.x, e.y, r * 0.08, e.x, e.y, r);
    g.addColorStop(0, 'rgba(255,177,86,.18)');
    g.addColorStop(0.75, 'rgba(255,108,73,.12)');
    g.addColorStop(1, 'rgba(255,108,73,0)');
    ctx.fillStyle = g;
    A.ellipse(ctx, e.x, e.y, r * (0.97 + p * 0.03), r * 0.68);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,126,88,' + (0.55 + pulse * 0.35).toFixed(2) + ')';
    ctx.lineWidth = 4;
    ctx.setLineDash([11, 9]);
    ctx.lineDashOffset = -t * 28;
    A.ellipse(ctx, e.x, e.y, r * (0.94 - p * 0.12), r * 0.64 * (0.94 - p * 0.12));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,219,134,.65)'; ctx.lineWidth = 2.2;
    A.ellipse(ctx, e.x, e.y, r * 0.72, r * 0.49);
    ctx.stroke();
    // crosshair marks
    ctx.strokeStyle = 'rgba(255,225,157,.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(a) * r * 0.3, e.y + Math.sin(a) * r * 0.3 * 0.68);
      ctx.lineTo(e.x + Math.cos(a) * r * 0.4, e.y + Math.sin(a) * r * 0.4 * 0.68);
      ctx.stroke();
    }
    // two cherries dropping in, spinning
    const drop = (1 - p) * 190 - 15;
    const bob = Math.sin(t * 22) * 2 * p;
    const cherries = [[-17, -10, 18], [18, 6, 19]];
    cherries.forEach(function (c, i) {
      const cx = e.x + c[0];
      const cy = e.y - 76 + drop + c[1] + bob;
      // faint shadow on the ground below
      A.fillEllipse(ctx, cx, e.y + 12, c[2] * 0.9, c[2] * 0.32, 'rgba(26,15,11,.25)');
      A.glowDot(ctx, cx, cy, c[2] * 2.6, 'rgba(255,139,79,.75)', 0.42);
      const cg = ctx.createRadialGradient(cx - c[2] * 0.35, cy - c[2] * 0.4, 1, cx, cy, c[2] * 1.2);
      cg.addColorStop(0, '#ff9b7d'); cg.addColorStop(0.4, '#e94e43'); cg.addColorStop(1, '#972b2f');
      A.fillEllipse(ctx, cx, cy, c[2], c[2] * 0.96, cg, INK, 3.2);
      A.fillEllipse(ctx, cx - c[2] * 0.34, cy - c[2] * 0.4, c[2] * 0.26, c[2] * 0.18, 'rgba(255,248,211,.75)', null, 0, -0.5);
      // stems up to a common point
      ctx.beginPath();
      ctx.moveTo(cx, cy - c[2] * 0.9);
      ctx.quadraticCurveTo(e.x + c[0] * 0.5, cy - 55, e.x + 2, cy - 74);
      ctx.strokeStyle = '#263617'; ctx.lineWidth = 5.4; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = '#8db652'; ctx.lineWidth = 2.4; ctx.stroke();
    });
    // warning ! above? little spark at top
    if (p > 0.72) {
      A.fillEllipse(ctx, e.x, e.y - 118 + drop * 0.1, 10, 10, 'rgba(255,242,176,' + pulse.toFixed(2) + ')');
    }
    ctx.restore();
  }

  function drawExplosion(ctx, e, t) {
    const k = Math.min(1, e.age / e.dur);
    const ease = 1 - Math.pow(1 - k, 3);
    const r = e.r || 150;
    const alpha = Math.pow(1 - k, 1.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    // shockwave ring
    ctx.strokeStyle = 'rgba(255,238,175,.85)';
    ctx.lineWidth = 12 * (1 - k) + 2;
    A.ellipse(ctx, e.x, e.y + 4, r * (0.35 + ease * 0.8), r * (0.2 + ease * 0.48));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,146,77,.7)'; ctx.lineWidth = 5 * (1 - k) + 1;
    A.ellipse(ctx, e.x, e.y + 4, r * (0.5 + ease * 0.98), r * (0.28 + ease * 0.6));
    ctx.stroke();
    // big fireball core
    const cr = r * (0.36 + 0.55 * ease);
    const g = ctx.createRadialGradient(e.x, e.y - 15, cr * 0.06, e.x, e.y - 15, cr);
    g.addColorStop(0, 'rgba(255,249,206,.98)');
    g.addColorStop(0.22, 'rgba(255,221,108,.95)');
    g.addColorStop(0.5, 'rgba(255,139,62,.85)');
    g.addColorStop(0.78, 'rgba(199,62,42,.52)');
    g.addColorStop(1, 'rgba(82,35,31,0)');
    ctx.fillStyle = g;
    A.ellipse(ctx, e.x, e.y - 15, cr, cr * 0.84);
    ctx.fill();
    // jagged flames radiating out
    const rand = A.rng(981 + (e.seed || 0));
    const spikes = 14;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * TAU + rand() * 0.3;
      const inner = r * (0.14 + 0.07 * rand());
      const outer = r * (0.5 + 0.45 * ease) * (0.68 + rand() * 0.4);
      const w = 0.16 + rand() * 0.12;
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(a - w) * inner, e.y - 15 + Math.sin(a - w) * inner * 0.75);
      ctx.quadraticCurveTo(e.x + Math.cos(a - w * 0.4) * outer * 0.62, e.y - 15 + Math.sin(a - w * 0.4) * outer * 0.48,
        e.x + Math.cos(a) * outer, e.y - 15 + Math.sin(a) * outer * 0.72);
      ctx.quadraticCurveTo(e.x + Math.cos(a + w * 0.5) * outer * 0.55, e.y - 15 + Math.sin(a + w * 0.5) * outer * 0.42,
        e.x + Math.cos(a + w) * inner, e.y - 15 + Math.sin(a + w) * inner * 0.75);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? 'rgba(255,171,73,.7)' : 'rgba(255,219,112,.62)';
      ctx.fill();
    }
    // chunks and smoke at later stage
    if (k > 0.18) {
      for (let i = 0; i < 9; i++) {
        const a = rand() * TAU;
        const rad = r * (0.45 + 0.55 * ease) * (0.7 + rand() * 0.3);
        A.fillEllipse(ctx, e.x + Math.cos(a) * rad, e.y - 15 + Math.sin(a) * rad * 0.66 - k * 32, r * (0.1 + rand() * 0.12), r * (0.08 + rand() * 0.08), 'rgba(69,50,41,.42)');
      }
    }
    // flying sparks
    for (let i = 0; i < 22; i++) {
      const a = rand() * TAU;
      const rad = r * (0.2 + ease * (0.65 + rand() * 0.55));
      const sx = e.x + Math.cos(a) * rad;
      const sy = e.y - 20 + Math.sin(a) * rad * 0.68 - ease * (12 + rand() * 24);
      A.fillEllipse(ctx, sx, sy, 2 + rand() * 2.4, 2 + rand() * 2.4, 'rgba(255,242,166,.9)', null, 0, a);
    }
    ctx.restore();
  }

  function drawNova(ctx, e, t) {
    const k = Math.min(1, e.age / e.dur);
    const ease = 1 - Math.pow(1 - k, 2.3);
    const r = e.r || 120;
    const fade = 1 - Math.pow(k, 2);
    ctx.save();
    ctx.globalAlpha = fade;
    // soft icy disc
    const g = ctx.createRadialGradient(e.x, e.y, r * 0.05, e.x, e.y, r * ease);
    g.addColorStop(0, 'rgba(222,251,255,.36)');
    g.addColorStop(0.7, 'rgba(132,221,245,.16)');
    g.addColorStop(1, 'rgba(110,200,235,0)');
    ctx.fillStyle = g;
    A.ellipse(ctx, e.x, e.y, r * ease, r * ease * 0.7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,251,255,' + (0.86 * fade).toFixed(2) + ')';
    ctx.lineWidth = 5.2 * (1 - k) + 1.2;
    A.ellipse(ctx, e.x, e.y, r * ease, r * ease * 0.7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(128,216,243,.7)'; ctx.lineWidth = 2.2;
    A.ellipse(ctx, e.x, e.y, r * ease * 0.78, r * ease * 0.55);
    ctx.stroke();
    // snowflake shards
    const rand = A.rng(312 + (e.seed || 0) * 7);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + rand() * 0.25;
      const rad = r * ease * (0.65 + rand() * 0.3);
      const sx = e.x + Math.cos(a) * rad;
      const sy = e.y + Math.sin(a) * rad * 0.7;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + 0.5);
      SP.drawIceShard(ctx, 0, 0, 8 + rand() * 7, 0, '#bdefff');
      ctx.restore();
    }
    // frosty motes
    for (let i = 0; i < 16; i++) {
      const a = rand() * TAU;
      const rad = r * ease * (0.25 + rand() * 0.7);
      const sx = e.x + Math.cos(a) * rad;
      const sy = e.y + Math.sin(a) * rad * 0.7 - 8 - rand() * 22;
      A.fillEllipse(ctx, sx, sy, 1.8 + rand() * 1.8, 1.8 + rand() * 1.8, 'rgba(233,253,255,.8)');
    }
    ctx.restore();
  }

  function drawShockwave(ctx, e, t) {
    const k = Math.min(1, e.age / e.dur);
    const ease = 1 - Math.pow(1 - k, 2.1);
    const r = e.r || 230;
    const fade = 1 - Math.pow(k, 2);
    ctx.save();
    ctx.globalAlpha = fade;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 0 ? 'rgba(213,139,255,.8)' : (i === 1 ? 'rgba(255,159,91,.58)' : 'rgba(255,225,151,.38)');
      ctx.lineWidth = (i === 0 ? 8 : 4) * (1 - k) + 1.2;
      A.ellipse(ctx, e.x, e.y, r * ease * (1 - i * 0.14), r * ease * 0.68 * (1 - i * 0.14));
      ctx.stroke();
    }
    const rand = A.rng(541 + (e.seed || 0));
    for (let i = 0; i < 12; i++) {
      const a = rand() * TAU;
      const rad = r * ease * (0.75 + rand() * 0.28);
      A.fillEllipse(ctx, e.x + Math.cos(a) * rad, e.y + Math.sin(a) * rad * 0.68, 2.5 + rand() * 3, 3 + rand() * 3, 'rgba(208,134,255,.75)', null, 0, a);
    }
    ctx.restore();
  }

  function drawSparkleRing(ctx, e, t) {
    const k = Math.min(1, e.age / e.dur);
    const fade = 1 - k;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = e.color || 'rgba(255,228,126,.9)';
    ctx.lineWidth = 4 * (1 - k) + 1;
    A.ellipse(ctx, e.x, e.y, (e.r || 40) * (0.55 + k * 0.55), (e.r || 40) * 0.62 * (0.55 + k * 0.55));
    ctx.stroke();
    const rand = A.rng(857 + (e.seed || 0));
    for (let i = 0; i < 9; i++) {
      const a = rand() * TAU;
      const rad = (e.r || 40) * (0.25 + k * 0.8);
      const sx = e.x + Math.cos(a) * rad;
      const sy = e.y - 24 - k * 30 + Math.sin(a) * rad * 0.45;
      A.fillEllipse(ctx, sx, sy, 2.4 + rand() * 2.6, 2.4 + rand() * 2.6, e.dot || 'rgba(255,238,147,.9)', null, 0, a);
    }
    ctx.restore();
  }

  function drawMoveMarker(ctx, e) {
    const k = Math.min(1, e.age / e.dur);
    const fade = 1 - k;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = 'rgba(255,237,166,.95)';
    ctx.lineWidth = 3 * (1 - k) + 1;
    A.ellipse(ctx, e.x, e.y, 15 + k * 12, 8 + k * 6);
    ctx.stroke();
    A.fillEllipse(ctx, e.x, e.y, 3.5, 3.5, 'rgba(255,242,184,.95)');
    ctx.restore();
  }

  function drawCoreHit(ctx, e) {
    const k = Math.min(1, e.age / e.dur);
    const fade = 1 - k;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = 'rgba(255,113,86,.9)';
    ctx.lineWidth = 6 * (1 - k) + 2;
    A.ellipse(ctx, e.x, e.y, 45 + k * 80, 32 + k * 58);
    ctx.stroke();
    A.glowDot(ctx, e.x, e.y - 60, 80, 'rgba(255,101,78,.65)', 0.6 * fade);
    ctx.restore();
  }

  function drawGrow(ctx, e) {
    const k = Math.min(1, e.age / e.dur);
    const fade = 1 - k;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = e.color || '#ffd15c';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - 16 - k * 24);
    ctx.lineTo(e.x + 8, e.y - 6 - k * 24);
    ctx.lineTo(e.x, e.y + 4 - k * 24);
    ctx.lineTo(e.x - 8, e.y - 6 - k * 24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  A.drawEffect = function (ctx, e, t) {
    switch (e.type) {
      case 'vineField': drawVineField(ctx, e, t); break;
      case 'cherryMark': drawCherryMark(ctx, e, t); break;
      case 'explosion': drawExplosion(ctx, e, t); break;
      case 'nova': drawNova(ctx, e, t); break;
      case 'shockwave': drawShockwave(ctx, e, t); break;
      case 'sparkleRing': drawSparkleRing(ctx, e, t); break;
      case 'moveMarker': drawMoveMarker(ctx, e); break;
      case 'coreHit': drawCoreHit(ctx, e); break;
      case 'grow': drawGrow(ctx, e); break;
      default: break;
    }
  };

  A.drawVineWrap = function (ctx, x, y, top, t, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    const rise = top || 62;
    for (let i = 0; i < 3; i++) {
      const side = i === 0 ? -1 : 1;
      const off = (i - 1) * 8;
      const pts = [
        [x + off * 1.5, y - 2],
        [x + side * 14 + Math.sin(t * 4 + i) * 3, y - rise * 0.24],
        [x + off - side * 11 + Math.sin(t * 3.5 + i + 1) * 3, y - rise * 0.55],
        [x + off + side * 7, y - rise * 0.85]
      ];
      A.smoothStroke(ctx, pts, 5.6, '#1d2e19');
      A.smoothStroke(ctx, pts, 2.8, '#86c758');
      A.smoothStroke(ctx, pts, 1, 'rgba(229,251,164,.55)');
      A.leaf(ctx, pts[1][0], pts[1][1], 11, 4.3, side > 0 ? -0.5 : 2.6, '#97cf62', '#1d2e19', 1.5, null);
      A.leaf(ctx, pts[2][0], pts[2][1], 9, 3.8, side > 0 ? -2.2 : 0.9, '#79b84f', '#1d2e19', 1.4, null);
    }
    // little glowing ring at the feet
    ctx.strokeStyle = 'rgba(174,231,104,.7)';
    ctx.lineWidth = 2.2;
    A.ellipse(ctx, x, y - 1, 20, 6);
    ctx.stroke();
    ctx.restore();
  };

  A.prepIcon = function (canvas, size) { return prep(canvas, size); };
})();
