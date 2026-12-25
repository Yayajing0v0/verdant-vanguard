(function () {
  'use strict';

  const A = window.VGArt;
  const INK = A.INK;
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ */
  /*  Shared sprite helpers                                              */
  /* ------------------------------------------------------------------ */

  function shadow(ctx, rx, ry, alpha) {
    A.fillEllipse(ctx, 1, 2, rx, ry, 'rgba(13,24,14,' + (alpha == null ? 0.34 : alpha) + ')');
  }

  function stem(ctx, topX, topY, width, fill) {
    A.smoothStroke(ctx, [[0, 0], [-2, topY * 0.42], [topX, topY]], width + 4.5, INK);
    A.smoothStroke(ctx, [[0, 0], [-2, topY * 0.42], [topX, topY]], width, fill);
    A.smoothStroke(ctx, [[-1, -2], [-3, topY * 0.42], [topX - 1.5, topY + 2]], Math.max(1.2, width * 0.2), 'rgba(210,236,154,.35)');
  }

  function drawEye(ctx, x, y, r) {
    A.fillEllipse(ctx, x, y, r, r * 1.12, '#1d1912', INK, 1.2);
    A.fillEllipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.3, r * 0.34, 'rgba(255,249,219,.95)');
    if (r > 3.4) A.fillEllipse(ctx, x + r * 0.25, y + r * 0.25, r * 0.14, r * 0.16, 'rgba(255,249,219,.45)');
  }

  function drawSnout(ctx, x, y, len, thick, fill, dark, fiery) {
    const tipX = x - len;
    A.rrPath(ctx, tipX, y - thick / 2 + 1.5, len, thick, thick / 2 - 0.8);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.save();
    A.rrPath(ctx, tipX, y - thick / 2 + 1.5, len, thick, thick / 2 - 0.8);
    ctx.clip();
    A.fillEllipse(ctx, tipX + len * 0.5, y - thick * 0.31, len * 0.37, thick * 0.14, 'rgba(255,255,219,.3)');
    A.fillEllipse(ctx, tipX + len * 0.5, y + thick * 0.42, len * 0.45, thick * 0.18, 'rgba(30,45,22,.2)');
    ctx.restore();
    A.fillEllipse(ctx, tipX, y, thick * 0.47, thick * 0.66, fill, INK, 2.8);
    A.fillEllipse(ctx, tipX - 1, y, thick * 0.25, thick * 0.43, fiery ? '#3c1b0f' : '#1e2b19');
    if (fiery) A.glowDot(ctx, tipX - 4, y, thick * 1.7, 'rgba(255,170,66,.8)', 0.55);
  }

  function drawFlame(ctx, x, y, w, h, outer, inner, tipColor, seed, t) {
    const sway = Math.sin((t || 0) * 9 + (seed || 0)) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, 0);
    ctx.bezierCurveTo(-w * 0.9, -h * 0.3, -w * 0.42, -h * 0.5, -w * 0.1 + sway * w, -h * 0.85);
    ctx.bezierCurveTo(-w * 0.02, -h * 0.68, w * 0.16, -h * 0.78, w * 0.22 + sway * w, -h);
    ctx.bezierCurveTo(w * 0.48, -h * 0.62, w * 0.92, -h * 0.35, w * 0.5, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, -h);
    g.addColorStop(0, outer);
    g.addColorStop(1, tipColor || '#ffe06e');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, -1);
    ctx.bezierCurveTo(-w * 0.35, -h * 0.25, -w * 0.05, -h * 0.42, w * 0.08, -h * 0.6);
    ctx.bezierCurveTo(w * 0.34, -h * 0.38, w * 0.34, -h * 0.2, w * 0.17, -1);
    ctx.closePath();
    ctx.fillStyle = inner;
    ctx.fill();
    ctx.restore();
  }

  function drawIceShard(ctx, x, y, len, ang, fill, outline) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(len * 0.36, -len * 0.2);
    ctx.lineTo(len * 0.25, len * 0.18);
    ctx.lineTo(-len * 0.25, len * 0.18);
    ctx.lineTo(-len * 0.36, -len * 0.2);
    ctx.closePath();
    const g = ctx.createLinearGradient(-len * 0.3, 0, len * 0.3, 0);
    g.addColorStop(0, '#e4fbff');
    g.addColorStop(0.45, fill || '#83d6e9');
    g.addColorStop(1, '#3f95ba');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = outline || INK;
    ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -len * 0.68);
    ctx.lineTo(len * 0.08, -len * 0.2);
    ctx.lineTo(-len * 0.08, len * 0.05);
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }

  function drawCrown(ctx, x, y, w, fill, gem) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.lineTo(-w * 1.1, -w * 0.72);
    ctx.lineTo(-w * 0.45, -w * 0.32);
    ctx.lineTo(0, -w * 0.95);
    ctx.lineTo(w * 0.45, -w * 0.32);
    ctx.lineTo(w * 1.1, -w * 0.72);
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.fillStyle = fill || '#f6c84c';
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, 0, -3, w * 0.23, w * 0.2, gem || '#e54d3c', INK, 1.3);
    A.fillEllipse(ctx, -w * 0.58, -3, w * 0.13, w * 0.12, '#fff1a6', INK, 1.1);
    A.fillEllipse(ctx, w * 0.58, -3, w * 0.13, w * 0.12, '#fff1a6', INK, 1.1);
    ctx.restore();
  }

  function drawLeafBase(ctx, warm) {
    A.leaf(ctx, -4, -8, 31, 10.5, 2.76, warm ? '#afa64e' : '#5a9a3e', INK, 2.7, 'rgba(35,70,30,.55)');
    A.leaf(ctx, 4, -8, 29, 9.5, 0.34, warm ? '#8d9547' : '#6cac45', INK, 2.7, 'rgba(35,70,30,.55)');
  }

  function drawLeafBaseBlue(ctx) {
    A.leaf(ctx, -4, -8, 30, 10, 2.76, '#578f8c', INK, 2.7, 'rgba(28,65,68,.55)');
    A.leaf(ctx, 4, -8, 28, 9, 0.34, '#67a7a2', INK, 2.7, 'rgba(28,65,68,.55)');
  }

  /* ------------------------------------------------------------------ */
  /*  Peashooter family                                                  */
  /* ------------------------------------------------------------------ */

  function drawPeaHelmet(ctx, hx, hy) {
    ctx.save();
    ctx.translate(hx, hy - 18);
    ctx.beginPath();
    ctx.moveTo(-19, 1);
    ctx.quadraticCurveTo(-19, -17, 0, -19);
    ctx.quadraticCurveTo(19, -17, 19, 1);
    ctx.closePath();
    ctx.fillStyle = '#5e6f3b';
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    A.rrPath(ctx, -24, -1, 48, 6.5, 3);
    ctx.fillStyle = '#799046'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-13, -8); ctx.quadraticCurveTo(-4, -16, 8, -15);
    ctx.strokeStyle = 'rgba(218,235,155,.45)'; ctx.lineWidth = 2.3; ctx.lineCap = 'round'; ctx.stroke();
    A.fillEllipse(ctx, 0, -8, 5.2, 5.2, '#f5c84a', INK, 1.8);
    A.fillEllipse(ctx, -1.4, -9.4, 1.7, 1.7, '#fff1aa');
    A.fillEllipse(ctx, -16, 2, 1.3, 1.3, '#d4c68e', INK, 0.8);
    A.fillEllipse(ctx, 16, 2, 1.3, 1.3, '#d4c68e', INK, 0.8);
    ctx.restore();
  }

  function drawPeaTower(ctx, branch, level, t, opts) {
    const bob = Math.sin(t * 2.2 + (opts.phase || 0)) * 1.35;
    const rec = opts.recoil || 0;
    const isRapid = branch === 'rapid';
    const isFire = branch === 'fire';
    let headFill = '#80c350', headDark = '#4b8c35', snoutFill = '#80c350';
    if (isRapid) { headFill = '#71b446'; headDark = '#3d7a2e'; snoutFill = '#71b446'; }
    if (isFire) { headFill = '#ec7b2e'; headDark = '#a7401f'; snoutFill = '#ef8432'; }

    shadow(ctx, 28, 8, 0.34);
    if (isFire) A.glowDot(ctx, -18, -52 + bob, 40, 'rgba(255,162,66,.8)', 0.35);
    if (isRapid && level === 3) A.glowDot(ctx, -25, -54 + bob, 24, 'rgba(255,232,126,.45)', 0.28);

    drawLeafBase(ctx, isFire);
    stem(ctx, -1, -38, 7.2, isFire ? '#6f8e3b' : (isRapid ? '#458438' : '#4f8e37'));

    A.leaf(ctx, 11, -62 + bob, 17, 6, -0.88, isFire ? '#cf5d27' : headDark, INK, 2.2, null);
    A.leaf(ctx, 13, -55 + bob, 14, 5, -0.2, isFire ? '#e57a2e' : headFill, INK, 2.1, null);

    const hx = -1 - rec * 3.0;
    const hy = -55 + bob;
    let snoutYs;
    if (isRapid) snoutYs = level === 3 ? [-62, -52, -42] : [-58, -46];
    else snoutYs = [-52];
    snoutYs.forEach(function (sy) {
      drawSnout(ctx, hx - 11, hy + (sy + 55), isRapid ? 25 : 26, isRapid ? 10 : 12, snoutFill, headDark, isFire);
    });

    A.fillEllipse(ctx, hx, hy, 20, 18.5, headFill, INK, 3.2);
    ctx.save();
    A.ellipse(ctx, hx, hy, 20, 18.5);
    ctx.clip();
    A.fillEllipse(ctx, hx - 7, hy - 8, 12, 8.5, 'rgba(255,255,217,.24)');
    A.fillEllipse(ctx, hx + 10, hy + 11, 16, 11, 'rgba(32,53,22,.18)');
    A.fillEllipse(ctx, hx - 11, hy + 4, 4.3, 3.2, isFire ? 'rgba(255,212,117,.4)' : 'rgba(222,247,157,.35)', null, 0, -0.25);
    ctx.restore();

    drawEye(ctx, hx - 7, hy - 7.3, 4.4);
    drawEye(ctx, hx + 5, hy - 8.4, 3.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx - 12, hy - 13.5); ctx.lineTo(hx - 3, hy - 11.8);
    ctx.moveTo(hx + 1, hy - 12.5); ctx.lineTo(hx + 9, hy - 13.2); ctx.stroke();

    if (isFire) {
      if (level === 3) {
        drawFlame(ctx, hx + 9, hy - 15, 17, 28, '#ff922e', '#ffe36a', '#ffd453', 2, t);
        drawFlame(ctx, hx, hy - 17, 23, 40, '#ff7c2a', '#ffd55c', '#fff08a', 0, t);
        drawFlame(ctx, hx - 10, hy - 15, 16, 26, '#ff912f', '#ffe36a', '#ffd453', 4, t);
      } else {
        drawFlame(ctx, hx + 4, hy - 16, 16, 27, '#ff912f', '#ffe36a', '#ffd95c', 1, t);
        drawFlame(ctx, hx - 5, hy - 17, 20, 34, '#ff7c2a', '#ffd55c', '#fff08a', 0, t);
      }
      for (let i = 0; i < 3; i++) {
        const ex = hx - 20 + i * 11 + Math.sin(t * 3 + i * 2) * 5;
        const ey = hy - 34 - i * 8 - ((t * 18 + i * 13) % 16);
        A.fillEllipse(ctx, ex, ey, 2 + (i % 2), 2.4 + (i % 2), 'rgba(255,213,100,.86)');
      }
    }

    if (isRapid && level === 3) {
      drawPeaHelmet(ctx, hx, hy);
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(7, -40); ctx.lineTo(-7, -22); ctx.stroke();
      ctx.strokeStyle = '#8a5c2e'; ctx.lineWidth = 3; ctx.stroke();
      for (let i = 0; i < 3; i++) {
        A.fillEllipse(ctx, 4 - i * 4.2, -35 + i * 4.2, 2.6, 3.4, '#e6bd46', INK, 1.1, 0.6);
      }
    }
  }

  function drawSnowPea(ctx, t, opts) {
    const bob = Math.sin(t * 2.0 + (opts.phase || 0)) * 1.3;
    shadow(ctx, 28, 8, 0.34);
    A.glowDot(ctx, -20, -52 + bob, 34, 'rgba(161,236,255,.7)', 0.28);
    drawLeafBaseBlue(ctx);
    stem(ctx, -1, -38, 7.2, '#4d898a');
    drawIceShard(ctx, 13, -60 + bob, 19, 0.6, '#7bd0e4');
    drawIceShard(ctx, 18, -53 + bob, 14, 1.15, '#9cdeec');
    A.leaf(ctx, 11, -47 + bob, 16, 6, -0.18, '#48848a', INK, 2.2, null);

    const hx = -1 - (opts.recoil || 0) * 3;
    const hy = -55 + bob;
    drawSnout(ctx, hx - 11, hy + 3, 26, 12, '#7ccbe3', '#397f9f', false);
    A.fillEllipse(ctx, hx, hy, 20, 18.5, '#80d0e7', INK, 3.2);
    ctx.save();
    A.ellipse(ctx, hx, hy, 20, 18.5); ctx.clip();
    A.fillEllipse(ctx, hx - 7, hy - 8, 12, 8.5, 'rgba(255,255,255,.3)');
    A.fillEllipse(ctx, hx + 10, hy + 11, 16, 11, 'rgba(24,69,94,.2)');
    ctx.restore();
    drawIceShard(ctx, hx - 8, hy - 20, 13, -0.38, '#b1eaf7');
    drawIceShard(ctx, hx + 4, hy - 21, 17, 0.12, '#8dddf0');
    drawEye(ctx, hx - 7, hy - 7.3, 4.4);
    drawEye(ctx, hx + 5, hy - 8.4, 3.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx - 12, hy - 13.5); ctx.lineTo(hx - 3, hy - 12);
    ctx.moveTo(hx + 1, hy - 12.6); ctx.lineTo(hx + 9, hy - 13.4); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const fx = hx - 28 + i * 17 + Math.sin(t * 1.7 + i * 2) * 5;
      const fy = hy - 20 + Math.cos(t * 1.1 + i) * 9 - i * 5;
      A.fillEllipse(ctx, fx, fy, 1.7, 1.7, 'rgba(231,251,255,.7)');
    }
  }

  function drawIceShroom(ctx, level, t, opts) {
    const bob = Math.sin(t * 1.9) * 1.1;
    const big = level === 3 ? 1.12 : 1.0;
    shadow(ctx, 29, 8, 0.34);
    A.glowDot(ctx, 0, -42, 50, 'rgba(159,235,255,.8)', 0.32);
    A.fillEllipse(ctx, -20, -5, 15, 7, 'rgba(198,238,247,.82)', 'rgba(46,93,114,.6)', 1.8);
    A.fillEllipse(ctx, 18, -4, 17, 7.5, 'rgba(212,244,251,.86)', 'rgba(46,93,114,.6)', 1.8);
    A.fillEllipse(ctx, -9, -9, 12, 6, 'rgba(225,249,252,.8)', 'rgba(46,93,114,.45)', 1.5);
    ctx.save();
    ctx.translate(0, -Math.abs(bob) * 0.4);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-14, -25, -11, -41);
    ctx.lineTo(11, -41);
    ctx.quadraticCurveTo(14, -24, 10, 0);
    ctx.closePath();
    const sg = ctx.createLinearGradient(-12, 0, 12, -40);
    sg.addColorStop(0, '#8fbfc9'); sg.addColorStop(0.5, '#c9ebf2'); sg.addColorStop(1, '#e6f8fb');
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    drawEye(ctx, -5, -24.5, 3.1);
    drawEye(ctx, 5, -24.5, 3.1);
    A.fillEllipse(ctx, -10.5, -19.5, 3, 2, 'rgba(236,154,162,.55)');
    A.fillEllipse(ctx, 10.5, -19.5, 3, 2, 'rgba(236,154,162,.55)');
    ctx.beginPath(); ctx.arc(0, -20, 3.5, 0.25, Math.PI - 0.3);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(0, -40 + bob * 0.5);
    ctx.scale(big, big);
    ctx.beginPath();
    ctx.moveTo(-30, 2);
    ctx.quadraticCurveTo(-36, -14, -22, -24);
    ctx.quadraticCurveTo(-8, -32, 0, -34);
    ctx.quadraticCurveTo(10, -32, 23, -24);
    ctx.quadraticCurveTo(37, -14, 30, 2);
    ctx.quadraticCurveTo(15, 9, 0, 7);
    ctx.quadraticCurveTo(-15, 9, -30, 2);
    ctx.closePath();
    const cg = ctx.createLinearGradient(-28, -30, 24, 10);
    cg.addColorStop(0, '#d5f4fa'); cg.addColorStop(0.32, '#7dc9e4'); cg.addColorStop(0.75, '#4696ba'); cg.addColorStop(1, '#2c718f');
    ctx.fillStyle = cg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
    const spots = [[-20, -12, 6, 4, -0.25], [3, -22, 6.5, 4.2, 0.2], [18, -10, 5, 3.5, 0.35], [-6, -7, 4, 2.8, 0.1], [-14, -22, 3.4, 2.4, -0.3]];
    spots.forEach(function (s) {
      A.fillEllipse(ctx, s[0], s[1], s[2], s[3], 'rgba(235,251,255,.88)', 'rgba(51,112,139,.55)', 1.3, s[4]);
    });
    ctx.beginPath(); ctx.moveTo(-20, -20); ctx.quadraticCurveTo(-6, -29, 6, -27);
    ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.stroke();
    drawIceShard(ctx, -12, -28, 17, -0.42, '#b6eff9');
    drawIceShard(ctx, 3, -31, level === 3 ? 25 : 19, 0.06, '#8edff2');
    drawIceShard(ctx, 16, -27, 15, 0.5, '#a9e9f6');
    if (level === 3) {
      drawIceShard(ctx, -25, -17, 14, -0.95, '#a7e5f4');
      drawIceShard(ctx, 26, -16, 14, 0.95, '#a7e5f4');
    }
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const fx = -30 + i * 15 + Math.sin(t * 1.3 + i * 2.1) * 5;
      const fy = -62 - (i % 3) * 10 + Math.cos(t * 1.7 + i) * 6;
      const s = 2.2 + (i % 2);
      ctx.strokeStyle = 'rgba(239,253,255,.8)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(fx - s, fy); ctx.lineTo(fx + s, fy); ctx.moveTo(fx, fy - s); ctx.lineTo(fx, fy + s); ctx.stroke();
    }
  }

  function drawMelonBall(ctx, x, y, r, level, t) {
    ctx.save();
    ctx.translate(x, y);
    A.fillEllipse(ctx, 0, 0, r, r * 0.95, '#3b7e8e', INK, 3.2);
    ctx.save(); A.ellipse(ctx, 0, 0, r, r * 0.95); ctx.clip();
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.2);
    g.addColorStop(0, '#95d6da'); g.addColorStop(0.4, '#579eaa'); g.addColorStop(1, '#255a70');
    ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(217,244,242,.72)'; ctx.lineWidth = Math.max(2, r * 0.16); ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.34, -r);
      ctx.bezierCurveTo(i * r * 0.34 - r * 0.3, -r * 0.4, i * r * 0.34 + r * 0.3, r * 0.3, i * r * 0.34, r);
      ctx.stroke();
    }
    A.fillEllipse(ctx, -r * 0.4, -r * 0.45, r * 0.33, r * 0.22, 'rgba(255,255,255,.35)', null, 0, -0.45);
    ctx.restore();
    drawEye(ctx, -r * 0.28, 0, r * 0.13);
    drawEye(ctx, r * 0.24, -r * 0.02, r * 0.11);
    ctx.beginPath(); ctx.arc(0, r * 0.2, r * 0.2, 0.2, Math.PI - 0.3);
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, r * 0.1); ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, -r * 0.55);
    ctx.quadraticCurveTo(-r * 0.3, -r * 1.15, r * 0.25, -r * 0.85);
    ctx.quadraticCurveTo(r * 0.7, -r * 0.68, r * 0.72, -r * 0.45);
    ctx.quadraticCurveTo(r * 0.15, -r * 0.26, -r * 0.3, -r * 0.47);
    ctx.quadraticCurveTo(-r * 0.6, -r * 0.35, -r * 0.8, -r * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#e8f8fa'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
    if (level === 3) {
      drawIceShard(ctx, 0, -r * 0.72, r * 0.95, 0.04, '#a9e7f2');
      drawIceShard(ctx, -r * 0.45, -r * 0.66, r * 0.65, -0.5, '#bfeff7');
      drawIceShard(ctx, r * 0.44, -r * 0.63, r * 0.65, 0.5, '#bfeff7');
    }
    ctx.restore();
  }

  function drawIceMelon(ctx, level, t, opts) {
    const big = level === 3 ? 1.07 : 1.0;
    const bob = Math.sin(t * 1.5) * 0.8;
    shadow(ctx, 30, 8, 0.34);
    A.glowDot(ctx, -15, -48, 44, 'rgba(160,236,250,.7)', 0.22);
    ctx.save();
    ctx.translate(0, bob * 0.3);
    ctx.scale(big, big);
    [[-17, -4, 8.5], [17, -4, 8.5]].forEach(function (w) {
      A.fillEllipse(ctx, w[0], w[1], w[2], w[2], '#765233', INK, 2.8);
      A.fillEllipse(ctx, w[0], w[1], w[2] * 0.46, w[2] * 0.46, '#c29557', INK, 2);
      ctx.strokeStyle = 'rgba(65,42,22,.75)'; ctx.lineWidth = 1.6;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI;
        ctx.beginPath(); ctx.moveTo(w[0] - Math.cos(a) * w[2] * 0.72, w[1] - Math.sin(a) * w[2] * 0.72);
        ctx.lineTo(w[0] + Math.cos(a) * w[2] * 0.72, w[1] + Math.sin(a) * w[2] * 0.72); ctx.stroke();
      }
    });
    A.rrPath(ctx, -24, -19, 48, 8.5, 4);
    ctx.fillStyle = '#9b6c3d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    A.smoothStroke(ctx, [[5, -18], [-9, -37], [-19, -49]], 8, INK);
    A.smoothStroke(ctx, [[5, -18], [-9, -37], [-19, -49]], 4, '#a97844');
    A.smoothStroke(ctx, [[13, -18], [16, -36], [11, -51]], 7, INK);
    A.smoothStroke(ctx, [[13, -18], [16, -36], [11, -51]], 3.2, '#875b34');
    ctx.beginPath(); ctx.moveTo(-19, -49); ctx.quadraticCurveTo(-22, -38, -17, -28);
    ctx.strokeStyle = '#e0c58f'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
    drawMelonBall(ctx, -20, -59, level === 3 ? 21 : 18, level, t);
    A.leaf(ctx, 6, -5, 21, 7, 0.35, '#5b916b', INK, 2.3, null);
    A.leaf(ctx, -4, -5, 19, 6.5, 2.72, '#4d8470', INK, 2.3, null);
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*  Sunflower family                                                   */
  /* ------------------------------------------------------------------ */

  function drawSunTower(ctx, branch, level, t, opts) {
    const isGold = branch === 'gold';
    const isSolar = branch === 'solar';
    const l3 = level === 3;
    const bob = Math.sin(t * 1.8 + (opts.phase || 0)) * 1.3;
    const sway = Math.sin(t * 1.8) * 0.018;
    let petals, face, faceDark;
    if (isGold) {
      petals = ['#ffd13e', '#f5b223', '#ffe674'];
      face = '#b67a2d'; faceDark = '#824f1f';
    } else if (isSolar) {
      petals = ['#ff9931', '#f06d27', '#ffc45a'];
      face = '#c25f25'; faceDark = '#8d3c19';
    } else {
      petals = ['#ffd544', '#f2b533', '#ffe36a'];
      face = '#a45f2c'; faceDark = '#713e1c';
    }
    shadow(ctx, 27, 8, 0.34);
    if (l3) A.glowDot(ctx, 0, -53 + bob, 57, isSolar ? 'rgba(255,151,54,.65)' : 'rgba(255,219,93,.7)', 0.36);
    if (isSolar) A.glowDot(ctx, -22, -53 + bob, 32, 'rgba(255,140,45,.6)', 0.25);

    drawLeafBase(ctx, isSolar);
    stem(ctx, -1, -33, 7.4, isSolar ? '#4d7438' : '#4f8d39');

    ctx.save();
    ctx.translate(Math.sin(t * 1.8 + (opts.phase || 0)) * 1.2, -34 + bob);
    ctx.rotate(sway);
    const hy = -22;
    if (l3) {
      ctx.save();
      ctx.strokeStyle = isSolar ? 'rgba(255,189,84,.55)' : 'rgba(255,233,136,.55)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -t * 8;
      ctx.beginPath(); ctx.arc(0, hy, 39, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    const count = l3 ? 15 : 12;
    const plen = l3 ? 21 : 18.5;
    const pw = l3 ? 8.2 : 7.2;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + 0.16;
      const rr = 17 + plen * 0.55;
      ctx.save();
      ctx.translate(Math.cos(a) * rr, hy + Math.sin(a) * rr);
      ctx.rotate(a + Math.PI / 2);
      A.fillEllipse(ctx, 0, 0, pw, plen * 0.63, petals[i % 3], INK, 2.5, 0);
      A.fillEllipse(ctx, -pw * 0.22, -plen * 0.15, pw * 0.36, plen * 0.28, 'rgba(255,255,224,.35)', null, 0, -0.05);
      ctx.restore();
    }
    A.fillEllipse(ctx, 0, hy, 18.5, 17.5, face, INK, 3.2);
    ctx.save(); A.ellipse(ctx, 0, hy, 18.5, 17.5); ctx.clip();
    A.fillEllipse(ctx, -7, hy - 7, 10, 7.5, 'rgba(255,227,151,.22)');
    A.fillEllipse(ctx, 8, hy + 10, 16, 10, faceDark, null, 0);
    ctx.restore();
    drawEye(ctx, -6.3, hy - 3.2, 4.0);
    drawEye(ctx, 6.3, hy - 3.2, 4.0);
    A.fillEllipse(ctx, -11.2, hy + 4.2, 3.5, 2.2, 'rgba(255,160,135,.5)');
    A.fillEllipse(ctx, 11.2, hy + 4.2, 3.5, 2.2, 'rgba(255,160,135,.5)');
    ctx.beginPath();
    ctx.arc(0, hy + 3.5, 6, 0.28, Math.PI - 0.28);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
    if (isSolar) {
      ctx.beginPath(); ctx.moveTo(-12, hy - 11); ctx.lineTo(-3.5, hy - 8.5);
      ctx.moveTo(12, hy - 11); ctx.lineTo(3.5, hy - 8.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
    }
    if (isGold) {
      const coins = [[-25, hy - 18], [20, hy + 22], [-18, hy + 24]];
      coins.forEach(function (p, i) {
        if (level === 1) return;
        const cy = p[1] + Math.sin(t * 2 + i * 2) * 2;
        A.fillEllipse(ctx, p[0], cy, 4.6, 4.6, '#ffe277', INK, 1.6);
        A.fillEllipse(ctx, p[0] - 1.2, cy - 1.2, 1.4, 1.4, '#fff7c7');
      });
    }
    if (isSolar) {
      drawFlame(ctx, 8, hy - 15, 15, 25, '#ff922e', '#ffe36a', '#ffd453', 1, t);
      drawFlame(ctx, -6, hy - 17, 18, 31, '#ff7c2a', '#ffd55c', '#fff08a', 0, t);
    }
    if (l3 && isGold) drawCrown(ctx, 0, hy - 18, 13, '#f6c84c', '#d8523f');
    if (l3 && isSolar) drawCrown(ctx, 0, hy - 21, 13, '#f0a236', '#e6522c');
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*  Dispatcher + exports                                               */
  /* ------------------------------------------------------------------ */

  const TP = A._towerPainters = A._towerPainters || {};
  TP.pea = function (ctx, branch, level, t, opts) {
    if (branch === 'rapid' || branch === 'fire') drawPeaTower(ctx, branch, level, t, opts);
    else drawPeaTower(ctx, null, 1, t, opts);
  };
  TP.snow = function (ctx, branch, level, t, opts) {
    if (branch === 'shroom') drawIceShroom(ctx, level, t, opts);
    else if (branch === 'melon') drawIceMelon(ctx, level, t, opts);
    else drawSnowPea(ctx, t, opts);
  };
  TP.sun = function (ctx, branch, level, t, opts) {
    if (branch === 'gold' || branch === 'solar') drawSunTower(ctx, branch, level, t, opts);
    else drawSunTower(ctx, null, 1, t, opts);
  };

  A.drawTower = function (ctx, type, branch, level, x, y, t, dir, opts) {
    const o = opts || {};
    const scale = o.scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir > 0 ? -scale : scale, scale);
    if (!o.noShadow) {
      // actual shadow is painted inside each plant's local space; this keeps consistent feet placement
    }
    const painter = TP[type];
    if (painter) painter(ctx, branch, level, t, o);
    ctx.restore();
  };

  A._sp = {
    shadow: shadow,
    stem: stem,
    drawEye: drawEye,
    drawSnout: drawSnout,
    drawFlame: drawFlame,
    drawIceShard: drawIceShard,
    drawCrown: drawCrown,
    drawLeafBase: drawLeafBase,
    drawLeafBaseBlue: drawLeafBaseBlue,
    drawMelonBall: drawMelonBall,
    drawPeaTower: drawPeaTower,
    drawSnowPea: drawSnowPea,
    drawIceShroom: drawIceShroom,
    drawIceMelon: drawIceMelon,
    drawSunTower: drawSunTower
  };
})();
