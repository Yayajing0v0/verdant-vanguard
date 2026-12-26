(function () {
  'use strict';

  const D = window.VGData;
  const W = D.W;
  const H = D.H;
  const TAU = Math.PI * 2;
  // Warm brown-umber instead of near-black; outlines stay readable but feel softer.
  const INK = '#423126';
  const DEEP_INK = '#2d2119';

  const A = window.VGArt = window.VGArt || {};

  /* ------------------------------------------------------------------ */
  /*  Small drawing helpers                                              */
  /* ------------------------------------------------------------------ */

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rrPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function ellipse(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU);
  }

  function fillEllipse(ctx, x, y, rx, ry, fill, stroke, lw, rot) {
    ellipse(ctx, x, y, rx, ry, rot);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 3; ctx.lineJoin = 'round'; ctx.stroke(); }
  }

  function poly(ctx, pts, close) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close !== false) ctx.closePath();
  }

  function strokePath(ctx, pts, width, color, cap) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineCap = cap || 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function smoothStroke(ctx, pts, width, color, cap) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 2) {
      ctx.lineTo(pts[1][0], pts[1][1]);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineCap = cap || 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function leaf(ctx, x, y, len, wid, ang, fill, stroke, lw, vein) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.32, -wid, len * 0.78, -wid * 0.6, len, 0);
    ctx.bezierCurveTo(len * 0.78, wid * 0.6, len * 0.32, wid, 0, 0);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2.2; ctx.lineJoin = 'round'; ctx.stroke(); }
    if (vein) {
      ctx.beginPath();
      ctx.moveTo(len * 0.1, 0);
      ctx.quadraticCurveTo(len * 0.5, -wid * 0.15, len * 0.82, 0);
      ctx.strokeStyle = vein;
      ctx.lineWidth = Math.max(1, (lw || 2.2) * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  function glowDot(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  A.clamp = clamp;
  A.lerp = lerp;
  A.rng = rng;
  A.rrPath = rrPath;
  A.ellipse = ellipse;
  A.fillEllipse = fillEllipse;
  A.poly = poly;
  A.strokePath = strokePath;
  A.smoothStroke = smoothStroke;
  A.leaf = leaf;
  A.glowDot = glowDot;
  A.INK = INK;

  /* ------------------------------------------------------------------ */
  /*  Environment art: trees, bushes, flowers                           */
  /* ------------------------------------------------------------------ */

  const CANOPY_PALETTES = [
    { dark: '#3d5f3d', mid: '#537c4d', light: '#729c5f', hi: '#98be78', soft: '#bcd99a' },
    { dark: '#3b5c41', mid: '#527c50', light: '#709c5f', hi: '#96bd79', soft: '#bbd99a' },
    { dark: '#4b643e', mid: '#62814e', light: '#7f9f5d', hi: '#a7c377', soft: '#cbdc9f' },
    { dark: '#365a4a', mid: '#4c795c', light: '#67976f', hi: '#8fbd93', soft: '#b8d8b1' }
  ];

  function blobPath(cx, cy, r, seed) {
    const rand = rng(seed);
    const n = 11;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU;
      const rad = r * (0.9 + (i % 2 === 0 ? 0.07 : -0.055) + (rand() - 0.5) * 0.07);
      pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
    }
    const p = new Path2D();
    let mid = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
    p.moveTo(mid[0], mid[1]);
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    p.closePath();
    return p;
  }

  function drawCanopyBlob(ctx, cx, cy, r, seed, pal, lineWidth) {
    const rand = rng(seed * 13 + 7);
    const path = blobPath(cx, cy, r, seed);
    ctx.fillStyle = pal.mid;
    ctx.fill(path);

    ctx.save();
    ctx.clip(path);
    // warm top-left light
    let g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.42, r * 0.08, cx - r * 0.1, cy - r * 0.15, r * 1.35);
    g.addColorStop(0, pal.hi);
    g.addColorStop(0.42, pal.light);
    g.addColorStop(0.76, pal.mid);
    g.addColorStop(1, pal.dark);
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * 1.3, cy - r * 1.3, r * 2.6, r * 2.6);
    // shadowy lower-right
    fillEllipse(ctx, cx + r * 0.45, cy + r * 0.52, r * 0.72, r * 0.55, 'rgba(15,39,26,.36)');
    // loose leaf gestures
    ctx.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const ang = rand() * TAU;
      const rad = rand() * r * 0.73;
      const lx = cx + Math.cos(ang) * rad;
      const ly = cy + Math.sin(ang) * rad;
      const turn = ang + 0.9 + rand() * 1.2;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(turn);
      ctx.beginPath();
      ctx.moveTo(-r * 0.13, 0);
      ctx.quadraticCurveTo(0, -r * 0.12, r * 0.15, 0);
      ctx.strokeStyle = k % 2 ? 'rgba(22,55,34,.42)' : pal.soft;
      ctx.globalAlpha = k % 2 ? 0.55 : 0.68;
      ctx.lineWidth = Math.max(1.2, r * 0.045);
      ctx.stroke();
      ctx.restore();
    }
    // a few bright flecks
    for (let k = 0; k < 7; k++) {
      const a = rand() * Math.PI * 2;
      const rr = rand() * r * 0.65;
      fillEllipse(ctx, cx + Math.cos(a) * rr - r * 0.12, cy + Math.sin(a) * rr - r * 0.16, r * 0.055, r * 0.035, 'rgba(224,241,175,.55)', null, 0, a + 1);
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(54,57,37,.82)';
    ctx.lineWidth = lineWidth || 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
    // thin warm rim-light inside top-left
    ctx.save();
    ctx.clip(path);
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.15, cy - r * 0.1, r * 0.82, r * 0.8, 0, Math.PI * 1.05, Math.PI * 1.62);
    ctx.strokeStyle = 'rgba(225,245,165,.32)';
    ctx.lineWidth = Math.max(1.5, r * 0.055);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawLeafTree(ctx, x, y, s, seed, variant, opts) {
    const rand = rng(seed * 97 + 13);
    const pal = CANOPY_PALETTES[(variant == null ? Math.floor(rand() * 3) : variant) % CANOPY_PALETTES.length];
    const o = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (!o.noShadow) fillEllipse(ctx, 9, 3, 47, 13, 'rgba(22,38,23,.2)');

    // trunk
    ctx.beginPath();
    ctx.moveTo(-17, 0);
    ctx.quadraticCurveTo(-9, -9, -11, -28);
    ctx.quadraticCurveTo(-12, -45, -8, -61);
    ctx.lineTo(10, -61);
    ctx.quadraticCurveTo(11, -42, 12, -28);
    ctx.quadraticCurveTo(11, -10, 20, 0);
    ctx.closePath();
    ctx.fillStyle = o.ancient ? '#6b4529' : '#66472d';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // trunk shade
    ctx.beginPath();
    ctx.moveTo(3, -58);
    ctx.quadraticCurveTo(8, -34, 5, -8);
    ctx.lineTo(13, -4);
    ctx.quadraticCurveTo(11, -24, 10, -58);
    ctx.closePath();
    ctx.fillStyle = 'rgba(43,27,16,.36)';
    ctx.fill();
    // bark
    ctx.strokeStyle = 'rgba(40,25,15,.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.quadraticCurveTo(-6, -26, -2, -48);
    ctx.moveTo(4, -17);
    ctx.quadraticCurveTo(2, -30, 5, -42);
    ctx.stroke();
    // branches
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -50);
    ctx.quadraticCurveTo(-25, -66, -35, -86);
    ctx.moveTo(4, -50);
    ctx.quadraticCurveTo(22, -64, 31, -82);
    ctx.stroke();
    ctx.strokeStyle = '#64452b';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // canopy blobs: back to front
    const blobs = [
      [0, -103, 45, 0.25],
      [-35, -86, 31, 0.35],
      [34, -87, 32, -0.2],
      [-17, -126, 28, 0.5],
      [19, -132, 26, -0.3],
      [3, -75, 28, 0.1]
    ];
    blobs.forEach(function (b, i) {
      drawCanopyBlob(ctx, b[0], b[1], b[2], seed + i * 37, i % 3 === 0 ? pal : CANOPY_PALETTES[(variant + (i % 2)) % CANOPY_PALETTES.length], 2.3);
    });

    // tiny extra leaf sprigs to break the silhouette
    const sprigs = [[-53, -96, -0.4], [48, -101, 0.3], [-37, -140, -0.7], [35, -149, -0.2], [4, -160, -1.5]];
    sprigs.forEach(function (sp) {
      leaf(ctx, sp[0], sp[1], 16, 6.5, sp[2], pal.hi, INK, 1.9, null);
      leaf(ctx, sp[0] + 2, sp[1] + 4, 12, 5, sp[2] + 0.9, pal.light, INK, 1.7, null);
    });
    // sparse golden berries on some trees
    if (rand() > 0.55) {
      for (let k = 0; k < 5; k++) {
        const bx = -43 + rand() * 85;
        const by = -140 + rand() * 56;
        fillEllipse(ctx, bx, by, 3.4, 3.4, '#f7c94d', INK, 1.5);
        fillEllipse(ctx, bx - 0.9, by - 1.1, 1.1, 1.1, '#fff2ad');
      }
    }
    ctx.restore();
  }

  function drawPine(ctx, x, y, s, seed) {
    const rand = rng(seed * 53 + 3);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 8, 3, 40, 11, 'rgba(14,27,17,.28)');
    ctx.fillStyle = '#5e4128';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.1;
    ctx.beginPath();
    ctx.moveTo(-8, 0); ctx.lineTo(-6, -50); ctx.lineTo(7, -50); ctx.lineTo(10, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    const tiers = [[0, -55, 54, 48], [3, -90, 45, 45], [0, -122, 36, 42]];
    tiers.forEach(function (tr, ti) {
      const cx = tr[0], cy = tr[1], half = tr[2], hh = tr[3];
      const pts = [[cx, cy - hh * 0.92]];
      const steps = 7;
      for (let i = steps; i >= 0; i--) {
        const px = cx - half + (half * 2 * i) / steps;
        const jag = (i % 2 ? -1 : 1) * (6 + rand() * 5);
        pts.push([px, cy - hh * 0.14 + (i % 2 ? -jag : jag * 0.45)]);
      }
      poly(ctx, pts, true);
      const g = ctx.createLinearGradient(cx - half, cy - hh, cx + half, cy);
      g.addColorStop(0, ti === 0 ? '#4b7c46' : '#447242');
      g.addColorStop(0.55, '#2e5b3d');
      g.addColorStop(1, '#1f4333');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      // snow / highlight zigzag
      ctx.beginPath();
      ctx.moveTo(cx - half * 0.58, cy - hh * 0.23);
      ctx.quadraticCurveTo(cx - half * 0.25, cy - hh * 0.43, cx - 2, cy - hh * 0.55);
      ctx.strokeStyle = 'rgba(197,227,153,.42)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawBush(ctx, x, y, s, seed, flowers) {
    const rand = rng(seed * 71 + 9);
    const pal = CANOPY_PALETTES[Math.floor(rand() * CANOPY_PALETTES.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 5, 1, 29, 8, 'rgba(22,38,23,.2)');
    drawCanopyBlob(ctx, -12, -14, 19, seed + 3, pal, 2.1);
    drawCanopyBlob(ctx, 13, -13, 20, seed + 14, pal, 2.1);
    drawCanopyBlob(ctx, 0, -25, 18, seed + 25, pal, 2.1);
    if (flowers) {
      for (let i = 0; i < 4; i++) {
        const fx = -17 + rand() * 35;
        const fy = -27 + rand() * 17;
        fillEllipse(ctx, fx, fy, 2.5, 2.5, flowers, INK, 1.2);
      }
    }
    ctx.restore();
  }

  function drawFlower(ctx, x, y, color, s, seed) {
    const rand = rng((seed || 1) * 17 + 5);
    const lean = (rand() - 0.5) * 0.4;
    const hgt = 13 + rand() * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 1, 1, 7, 2.5, 'rgba(17,33,18,.22)');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(lean * 8, -hgt * 0.55, lean * 13, -hgt);
    ctx.strokeStyle = '#346735';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    leaf(ctx, lean * 8, -hgt * 0.45, 9, 3.5, -0.5 + lean, '#558b43', 'rgba(36,55,28,.5)', 1.2, null);
    leaf(ctx, lean * 8, -hgt * 0.45, 8, 3, 2.6 + lean, '#5a9247', 'rgba(36,55,28,.5)', 1.2, null);
    const fx = lean * 13;
    const fy = -hgt;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + rand() * 0.25;
      fillEllipse(ctx, fx + Math.cos(a) * 3.3, fy + Math.sin(a) * 3.3, 3.1, 2.1, color, 'rgba(56,38,23,.55)', 1, a);
    }
    fillEllipse(ctx, fx, fy, 2.1, 2.1, '#f7cf55', 'rgba(70,42,23,.7)', 1);
    ctx.restore();
  }

  function drawRock(ctx, x, y, s, seed, tone) {
    const rand = rng(seed * 31 + 11);
    const pts = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1)) * Math.PI;
      const rx = 15 + rand() * 6;
      const ry = 11 + rand() * 6;
      pts.push([Math.cos(a) * rx, Math.sin(a) * ry]);
    }
    pts.push([17, 2]);
    pts.push([-17, 2]);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 4, 3, 20, 6, 'rgba(15,27,16,.24)');
    poly(ctx, pts, true);
    ctx.fillStyle = tone || (seed % 3 === 0 ? '#9c957d' : '#8c9380');
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // top light
    ctx.beginPath();
    ctx.moveTo(-13, -7);
    ctx.quadraticCurveTo(-4, -15, 8, -11);
    ctx.strokeStyle = 'rgba(231,232,203,.5)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    // moss
    fillEllipse(ctx, 6, -4, 7, 3.2, 'rgba(104,145,76,.74)', null, 0, -0.25);
    fillEllipse(ctx, -9, 0, 5, 2.5, 'rgba(91,132,66,.62)');
    ctx.restore();
  }

  function drawMushroom(ctx, x, y, s, capColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 2, 2, 12, 4, 'rgba(15,27,16,.24)');
    ctx.fillStyle = '#ead8ac';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(-7, -11, -4, -17);
    ctx.lineTo(5, -17);
    ctx.quadraticCurveTo(7, -9, 6, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-17, -15);
    ctx.quadraticCurveTo(-15, -32, 0, -33);
    ctx.quadraticCurveTo(15, -32, 18, -15);
    ctx.quadraticCurveTo(0, -10, -17, -15);
    ctx.closePath();
    ctx.fillStyle = capColor || '#d5573c';
    ctx.fill(); ctx.stroke();
    fillEllipse(ctx, -7, -23, 3.2, 2.2, 'rgba(255,244,211,.85)', null, 0, -0.4);
    fillEllipse(ctx, 4, -27, 4.2, 2.6, 'rgba(255,244,211,.8)', null, 0, 0.25);
    fillEllipse(ctx, 10, -20, 2.6, 1.8, 'rgba(255,244,211,.75)');
    // door
    ctx.beginPath();
    ctx.moveTo(-1, -1);
    ctx.lineTo(-1, -9);
    ctx.arc(1.5, -9, 2.5, Math.PI, 0);
    ctx.lineTo(4, -1);
    ctx.closePath();
    ctx.fillStyle = '#755133';
    ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    fillEllipse(ctx, 2.5, -5, 0.7, 0.7, '#ffd66b');
    ctx.restore();
  }

  function drawSignpost(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fillEllipse(ctx, 3, 2, 15, 4, 'rgba(14,27,17,.25)');
    ctx.fillStyle = '#775534';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    rrPath(ctx, -3, -44, 7, 46, 2);
    ctx.fill(); ctx.stroke();
    // arrow board pointing left
    poly(ctx, [[-30, -39], [12, -42], [18, -32], [12, -23], [-30, -25]], true);
    ctx.fillStyle = '#c1955b'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(72,44,22,.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-21, -31); ctx.lineTo(7, -32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-15, -35); ctx.lineTo(3, -36); ctx.stroke();
    ctx.restore();
  }

  function drawWarnPost(ctx, x, y, flip, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -1 : 1, 1);
    fillEllipse(ctx, 3, 2, 14, 4, 'rgba(13,24,15,.25)');
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1, -58); ctx.stroke();
    ctx.strokeStyle = '#704b2e'; ctx.lineWidth = 2.4; ctx.stroke();
    // blood-red tattered pennant
    ctx.beginPath();
    ctx.moveTo(2, -55);
    ctx.quadraticCurveTo(24, -64, 44, -51);
    ctx.lineTo(37, -43);
    ctx.lineTo(43, -33);
    ctx.quadraticCurveTo(23, -42, 3, -36);
    ctx.closePath();
    ctx.fillStyle = '#b23f34'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    // skull mark
    ctx.fillStyle = '#f3e6c1';
    fillEllipse(ctx, 19, -47, 6.2, 6.6, '#f3e6c1', INK, 1.8);
    rrPath(ctx, 16, -43, 6, 4.5, 1.5);
    ctx.fillStyle = '#f3e6c1'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    fillEllipse(ctx, 17, -48, 1.5, 1.8, INK);
    fillEllipse(ctx, 22, -48, 1.5, 1.8, INK);
    // little bones on the post
    fillEllipse(ctx, 1, -18, 6, 2, '#e7d7ae', INK, 1.4, 0.5);
    fillEllipse(ctx, 0, -22, 6, 2, '#e7d7ae', INK, 1.4, -0.5);
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*  Roads + pond + shrine base                                        */
  /* ------------------------------------------------------------------ */

  function drawRoad(ctx, path, state) {
    const pts = path.pts;
    const edgeSeen = state && state.edgeSeen ? state.edgeSeen : null;
    function strokePoly(offsetY, lw, color, alpha) {
      ctx.save();
      ctx.translate(0, offsetY || 0);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineWidth = lw;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.stroke();
      ctx.restore();
    }
    // Softer, narrower and lighter than the old high-contrast brown road.
    strokePoly(5, 62, 'rgba(29,43,25,.22)', 1);
    strokePoly(0, 55, '#8b6b4c', 1);
    strokePoly(0, 49, '#b39063', 1);
    strokePoly(0, 41, '#ceb080', 1);
    strokePoly(-1.5, 25, 'rgba(242,222,176,.34)', 1);
    strokePoly(0, 7, 'rgba(133,102,65,.1)', 1);

    const rnd = rng(9000 + path.id.charCodeAt(0) * 733);
    function tangentAt(idx) {
      const a = pts[Math.max(0, idx - 2)];
      const b = pts[Math.min(pts.length - 1, idx + 2)];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
    }

    // subdued pebbles and earth patches inside the road
    for (let i = 0; i < 100; i++) {
      const idx = 3 + Math.floor(rnd() * (pts.length - 6));
      const p = pts[idx];
      const t = tangentAt(idx);
      const nx = -t.y, ny = t.x;
      const off = (rnd() * 2 - 1) * 18;
      const px = p.x + nx * off + (rnd() - 0.5) * 4;
      const py = p.y + ny * off + (rnd() - 0.5) * 4;
      const col = rnd() > 0.45 ? 'rgba(111,82,55,.14)' : 'rgba(248,230,192,.22)';
      fillEllipse(ctx, px, py, 1.1 + rnd() * 2.6, 0.8 + rnd() * 1.5, col, null, 0, rnd() * 3);
    }

    // small, gentle cracks
    for (let c = 0; c < 8; c++) {
      const idx = 12 + Math.floor(rnd() * (pts.length - 24));
      const p = pts[idx];
      const t = tangentAt(idx);
      const nx = -t.y, ny = t.x;
      ctx.save();
      ctx.translate(p.x + nx * (rnd() - 0.5) * 24, p.y + ny * (rnd() - 0.5) * 24);
      ctx.rotate(Math.atan2(t.y, t.x) + (rnd() - 0.5) * 1.6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(6 + rnd() * 7, 2 + rnd() * 3);
      ctx.lineTo(12 + rnd() * 6, 1 + rnd() * 4);
      ctx.strokeStyle = 'rgba(91,67,43,.24)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // stones + edge grass. Shared connectors/trunk are drawn once via the edge key set.
    for (let idx = 8; idx < pts.length - 8; idx += 6) {
      const p = pts[idx];
      const key = Math.round(p.x / 7) + '_' + Math.round(p.y / 7);
      if (edgeSeen) {
        if (edgeSeen.has(key)) continue;
        edgeSeen.add(key);
      }
      const t = tangentAt(idx);
      const nx = -t.y, ny = t.x;
      for (let side = -1; side <= 1; side += 2) {
        if (rnd() < 0.6) {
          const off = 31 + rnd() * 5;
          const sx = p.x + nx * off * side;
          const sy = p.y + ny * off * side;
          const rr = 2.2 + rnd() * 2.5;
          fillEllipse(ctx, sx, sy + 1, rr + 1.2, rr * 0.55 + 0.7, 'rgba(24,38,24,.19)', null, 0, 0);
          fillEllipse(ctx, sx, sy, rr, rr * 0.62, rnd() > 0.5 ? '#b3ad95' : '#a0a690', 'rgba(67,58,43,.55)', 1.25, rnd());
          fillEllipse(ctx, sx - rr * 0.2, sy - rr * 0.25, rr * 0.42, rr * 0.22, 'rgba(241,239,211,.5)', null, 0, 0);
        }
        if (rnd() < 0.78) {
          const off = 35 + rnd() * 7;
          const gx = p.x + nx * off * side;
          const gy = p.y + ny * off * side;
          drawGrassTuft(ctx, gx, gy, 0.62 + rnd() * 0.42, rnd() > 0.5);
        }
      }
    }
  }

  function drawGrassTuft(ctx, x, y, s, warm) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const dx = (i - 1.5) * 4;
      ctx.beginPath();
      ctx.moveTo(dx, 0);
      ctx.quadraticCurveTo(dx * 1.3 + (i - 1.5), -6, dx * 1.7 + (i - 1.5) * 2.4, -11 - (i % 2) * 3);
      ctx.strokeStyle = warm ? 'rgba(172,196,104,.7)' : 'rgba(64,108,59,.7)';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPond(ctx) {
    const px = D.POND.x, py = D.POND.y, rx = D.POND.rx, ry = D.POND.ry;
    ctx.save();
    // bank
    fillEllipse(ctx, px + 3, py + 5, rx + 14, ry + 11, 'rgba(22,37,22,.18)');
    fillEllipse(ctx, px, py, rx + 11, ry + 9, '#9a9167', INK, 2.5);
    fillEllipse(ctx, px, py, rx + 5, ry + 4, '#74865a', '#4d4935', 2.1);
    // water
    ellipse(ctx, px, py, rx, ry);
    const g = ctx.createRadialGradient(px - 21, py - 16, 4, px, py, rx + 18);
    g.addColorStop(0, '#8fd0bf');
    g.addColorStop(0.45, '#559f99');
    g.addColorStop(1, '#2e6d76');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#3f5c51'; ctx.lineWidth = 2.4; ctx.stroke();
    // ripples
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#d4f0dc';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(px - 4, py - 3, rx * 0.7, ry * 0.64, 0, 3.35, 4.4); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px + 5, py + 5, rx * 0.45, ry * 0.4, 0, 0.2, 1.35); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px - 17, py + 13, rx * 0.25, ry * 0.18, 0, 3.1, 4.15); ctx.stroke();
    ctx.restore();
    // lily pads
    const pads = [[-23, -7, 12, 0.1], [15, 2, 15, -0.20], [28, -13, 9, 0.2], [-8, 16, 10, 0.8], [-32, 12, 8, 0.35]];
    pads.forEach(function (p) {
      const lx = px + p[0], ly = py + p[1], r = p[2];
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(p[3]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, 0.32, TAU - 0.32);
      ctx.closePath();
      ctx.fillStyle = '#5b9a4b'; ctx.fill();
      ctx.strokeStyle = '#274523'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.75, -r * 0.2);
      ctx.strokeStyle = 'rgba(36,73,37,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    });
    // lotus
    const lotus = [[px + 13, py - 2], [px - 21, py - 8]];
    const petals = ['#ffd7dc', '#f7a7b4', '#ffe8e4'];
    lotus.forEach(function (l, li) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + li * 0.4;
        fillEllipse(ctx, l[0] + Math.cos(a) * 4.2, l[1] + Math.sin(a) * 2.8, 4.8, 2.4, petals[i % petals.length], 'rgba(75,44,35,.6)', 1.1, a);
      }
      fillEllipse(ctx, l[0], l[1] + 0.6, 2.5, 2, '#f5c54a', 'rgba(80,52,25,.7)', 1);
    });
    // reeds at the right and upper-left bank
    for (let i = 0; i < 7; i++) {
      const bx = px + 36 + i * 5 + (i % 2) * 2;
      const by = py - 12 - i * 1.5;
      ctx.beginPath();
      ctx.moveTo(bx, by + 8);
      ctx.quadraticCurveTo(bx - 2, by - 8, bx + (i % 3 - 1) * 5, by - 26 - (i % 3) * 5);
      ctx.strokeStyle = '#3e6637'; ctx.lineWidth = 2.3; ctx.lineCap = 'round'; ctx.stroke();
      if (i % 2 === 0) {
        fillEllipse(ctx, bx + (i % 3 - 1) * 5, by - 29 - (i % 3) * 5, 3.2, 8, '#7b5438', INK, 1.5, 0.1);
      }
    }
    // frog on a lily pad
    ctx.save();
    ctx.translate(px + 15, py + 0);
    fillEllipse(ctx, 0, -3, 6.8, 5.5, '#7bb34a', INK, 1.7);
    fillEllipse(ctx, -4.2, -8, 2.6, 2.8, '#82b94e', INK, 1.4);
    fillEllipse(ctx, 3.4, -8.1, 2.6, 2.8, '#82b94e', INK, 1.4);
    fillEllipse(ctx, -4.4, -8.4, 1.2, 1.3, '#f8f0c8');
    fillEllipse(ctx, 3.2, -8.5, 1.2, 1.3, '#f8f0c8');
    fillEllipse(ctx, -4.5, -8.4, 0.6, 0.7, '#22190f');
    fillEllipse(ctx, 3.1, -8.5, 0.6, 0.7, '#22190f');
    ctx.beginPath(); ctx.arc(0, -4.4, 3, 0.15, Math.PI - 0.25);
    ctx.strokeStyle = 'rgba(35,48,22,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
    // shoreline stones
    [[-rx - 8, 10, 8], [rx + 9, 15, 9], [rx - 4, -ry - 5, 7], [-rx + 10, -ry - 4, 6]].forEach(function (s, i) {
      fillEllipse(ctx, px + s[0], py + s[1], s[2], s[2] * 0.62, '#8f917f', INK, 2.2, i);
      fillEllipse(ctx, px + s[0] - s[2] * 0.2, py + s[1] - s[2] * 0.24, s[2] * 0.38, s[2] * 0.2, 'rgba(234,234,207,.45)');
    });
    ctx.restore();
  }

  function drawCoreBase(ctx) {
    const cx = 112, cy = 397;
    ctx.save();
    fillEllipse(ctx, cx + 4, cy + 9, 137, 75, 'rgba(18,31,17,.28)');
    fillEllipse(ctx, cx, cy, 132, 71, '#857d59', INK, 3.8);
    fillEllipse(ctx, cx, cy - 2, 121, 63, '#8e9a78', '#3b3b2b', 2.8);
    // pavers
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + 0.13;
      const rr = 0.82 + (i % 3) * 0.055;
      const px = cx + Math.cos(a) * 118 * rr;
      const py = cy - 2 + Math.sin(a) * 61 * rr;
      fillEllipse(ctx, px, py, 10 + (i % 2) * 2, 4.2, 'rgba(223,221,185,.28)', 'rgba(54,51,36,.38)', 1.3, a);
    }
    fillEllipse(ctx, cx, cy - 3, 88, 43, 'rgba(54,82,43,.5)', 'rgba(37,44,28,.65)', 2);
    // moss ring
    ctx.strokeStyle = 'rgba(113,154,84,.72)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(cx, cy - 2, 104, 53, 0, 2.8, 3.55); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy - 2, 108, 56, 0, 5.3, 6.15); ctx.stroke();
    // embedded golden runes
    for (let i = 0; i < 7; i++) {
      const a = 0.2 + i * 0.74;
      const rr = 98;
      const px = cx + Math.cos(a) * rr;
      const py = cy - 4 + Math.sin(a) * 51;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a + Math.PI / 2);
      const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 14);
      gr.addColorStop(0, 'rgba(255,230,128,.55)');
      gr.addColorStop(1, 'rgba(255,230,128,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
      fillEllipse(ctx, 0, 0, 3.2, 5.4, '#f7d36a', 'rgba(79,54,23,.7)', 1.3);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawAncientTree(ctx, x, y, s, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // shadow
    fillEllipse(ctx, 28, 5, 105, 24, 'rgba(12,26,17,.34)');
    // giant roots
    const roots = [[-38, -2, -80, 11, -110, 3], [22, 0, 63, 12, 96, 4], [-18, 0, -40, 17, -59, 13], [38, 0, 58, 17, 74, 12]];
    roots.forEach(function (r, i) {
      ctx.beginPath();
      ctx.moveTo(r[0], r[1]);
      ctx.quadraticCurveTo(r[2], r[3], r[4], r[5]);
      ctx.strokeStyle = INK; ctx.lineWidth = 13 - i * 1.5; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = i % 2 ? '#76502e' : '#604127'; ctx.lineWidth = 8 - i; ctx.stroke();
    });
    // trunk
    ctx.beginPath();
    ctx.moveTo(-39, 0);
    ctx.quadraticCurveTo(-29, -32, -25, -72);
    ctx.quadraticCurveTo(-35, -104, -24, -138);
    ctx.lineTo(26, -138);
    ctx.quadraticCurveTo(34, -104, 25, -72);
    ctx.quadraticCurveTo(26, -36, 43, 0);
    ctx.closePath();
    const tg = ctx.createLinearGradient(-35, -130, 40, 0);
    tg.addColorStop(0, '#a16e3e');
    tg.addColorStop(0.5, '#855a34');
    tg.addColorStop(1, '#583b25');
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.stroke();
    // big trunk hollow with glow
    ctx.beginPath();
    ctx.moveTo(-9, -43);
    ctx.quadraticCurveTo(-20, -69, -7, -93);
    ctx.quadraticCurveTo(13, -96, 16, -68);
    ctx.quadraticCurveTo(15, -45, 2, -38);
    ctx.closePath();
    ctx.fillStyle = '#402919'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    const hg = ctx.createRadialGradient(3, -67, 1, 3, -67, 22);
    hg.addColorStop(0, 'rgba(255,231,123,.95)');
    hg.addColorStop(0.35, 'rgba(238,187,84,.5)');
    hg.addColorStop(1, 'rgba(238,187,84,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(3, -67, 22, 0, TAU); ctx.fill();
    // heart-shaped rune
    ctx.save();
    ctx.translate(3, -67);
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-19, -4, -9, -15, 0, -6);
    ctx.bezierCurveTo(10, -15, 20, -3, 0, 9);
    ctx.closePath();
    ctx.fillStyle = '#ffdb69'; ctx.fill();
    ctx.strokeStyle = 'rgba(79,49,22,.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    // bark lines
    ctx.strokeStyle = 'rgba(55,33,20,.55)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    const barks = [[-30, -14, -25, -48], [28, -22, 24, -53], [-17, -105, -15, -126], [18, -100, 20, -125], [-33, -58, -27, -83], [31, -77, 35, -50]];
    barks.forEach(function (b) {
      ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.quadraticCurveTo((b[0] + b[2]) / 2 - 4, (b[1] + b[3]) / 2, b[2], b[3]); ctx.stroke();
    });
    // canopy, dense and glowing
    const pal = { dark: '#1d4633', mid: '#2c6442', light: '#448648', hi: '#75b352', soft: '#b6dc7c' };
    const blobs = [
      [0, -190, 91, 0.2],
      [-76, -166, 61, 0.4],
      [72, -170, 64, -0.2],
      [-45, -228, 56, 0.1],
      [38, -240, 55, 0.4],
      [86, -218, 42, -0.3],
      [-92, -212, 43, 0.6],
      [4, -154, 57, 0.2]
    ];
    blobs.forEach(function (b, i) {
      drawCanopyBlob(ctx, b[0], b[1], b[2], seed + i * 51, i % 2 ? pal : CANOPY_PALETTES[3], 4.2);
    });
    // dangling luminous fruit
    const fruits = [[-76, -140], [-28, -150], [24, -142], [70, -148], [45, -191], [-48, -198], [2, -217]];
    fruits.forEach(function (f, i) {
      ctx.beginPath();
      ctx.moveTo(f[0], f[1] - 17);
      ctx.quadraticCurveTo(f[0] + 6, f[1] - 8, f[0], f[1] - 3);
      ctx.strokeStyle = '#3e5e2e'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
      glowDot(ctx, f[0], f[1] + 2, 17, 'rgba(255,216,96,.8)', 0.55);
      fillEllipse(ctx, f[0], f[1] + 2, 7.2, 8.2, '#f9c94e', INK, 2.3);
      fillEllipse(ctx, f[0] - 2.2, f[1] - 1, 2.3, 2.8, 'rgba(255,247,185,.9)');
    });
    // hanging leaf vines
    for (let i = 0; i < 8; i++) {
      const x0 = -112 + i * 32 + (i % 2) * 9;
      const y0 = -150 - (i % 3) * 18;
      const len = 28 + (i % 4) * 8;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + 10, y0 + len * 0.55, x0 - 4, y0 + len);
      ctx.strokeStyle = '#355b32'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.stroke();
      for (let k = 1; k <= 3; k++) {
        leaf(ctx, x0 + (k % 2 ? 4 : -3), y0 + (len * k) / 4, 10, 4, k % 2 ? 0.5 : 2.5, k % 2 ? '#71a54d' : '#568a42', 'rgba(30,44,24,.7)', 1.6, null);
      }
    }
    ctx.restore();
  }

  function drawPad(ctx, x, y, seed) {
    const rand = rng(seed * 41 + 7);
    ctx.save();
    ctx.translate(x, y);
    // soft ground shadow
    fillEllipse(ctx, 2, 5, 32, 20, 'rgba(22,37,22,.23)');
    // outer irregular stone ring
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.2;
      const sx = Math.cos(a) * 26;
      const sy = Math.sin(a) * 17;
      const w = 8.2 + rand() * 2.8;
      const h = 4.4 + rand() * 1.8;
      fillEllipse(ctx, sx, sy + 1.5, w, h, 'rgba(25,31,21,.16)');
      fillEllipse(ctx, sx, sy, w, h, i % 3 === 0 ? '#bbb397' : (i % 3 === 1 ? '#a9a88f' : '#c0b79b'), INK, 1.8, a + Math.PI / 2);
      fillEllipse(ctx, sx - 1.2, sy - 1.6, w * 0.55, h * 0.32, 'rgba(248,242,213,.42)', null, 0, a + Math.PI / 2);
      if (i % 4 === 0) fillEllipse(ctx, sx + 2.2, sy - 0.8, 4.2, 1.9, 'rgba(112,147,86,.74)', null, 0, a + Math.PI / 2);
    }
    // inner rim + soil
    fillEllipse(ctx, 0, 0, 22.5, 14.5, '#847254', '#514434', 2.2);
    fillEllipse(ctx, -1, -1.6, 19.5, 12, '#6b5942', '#5c4e3c', 1.4);
    fillEllipse(ctx, -2.5, -3.2, 17, 9.8, '#806a4c', null, 0);
    // little stones/moss at rim
    fillEllipse(ctx, 10, 3.2, 5.2, 2.4, 'rgba(120,152,92,.76)', null, 0, 0.3);
    fillEllipse(ctx, -11.5, 4, 4, 2, 'rgba(110,141,86,.66)', null, 0, -0.2);
    // sprout waiting for a plant
    ctx.beginPath(); ctx.moveTo(0, -1); ctx.quadraticCurveTo(1.5, -7, 0, -11);
    ctx.strokeStyle = '#54824a'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
    leaf(ctx, 0, -8, 8, 3.4, -2.6, '#88bf65', '#3d5330', 1.2, null);
    leaf(ctx, 0, -9.4, 7.4, 3.1, -0.55, '#79b255', '#3d5330', 1.2, null);
    ctx.restore();
  }

  function drawGrassTexture(ctx, seed) {
    const rand = rng(seed);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 720; i++) {
      const x = 10 + rand() * (W - 20);
      const y = 70 + rand() * 562;
      const len = 2.4 + rand() * 5.5;
      const lean = (rand() - 0.5) * 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lean * 0.3, y - len * 0.5, x + lean, y - len);
      ctx.strokeStyle = rand() > 0.54 ? 'rgba(58,95,47,.27)' : 'rgba(201,222,143,.24)';
      ctx.lineWidth = rand() > 0.7 ? 1.3 : 0.9;
      ctx.stroke();
    }
    // irregular patches of light and moss
    for (let i = 0; i < 28; i++) {
      const x = rand() * W;
      const y = 70 + rand() * 560;
      const rx = 20 + rand() * 55;
      const ry = 8 + rand() * 18;
      fillEllipse(ctx, x, y, rx, ry, rand() > 0.45 ? 'rgba(51,93,48,.08)' : 'rgba(196,218,130,.08)', null, 0, rand() * 0.5);
    }
    ctx.restore();
  }

  let _pathCoverCache = null;
  function pointNearAnyPath(x, y, radius) {
    const rr = radius * radius;
    const ids = D.ROUTE_IDS;
    for (let k = 0; k < ids.length; k++) {
      const pts = D.PATHS[ids[k]].pts;
      for (let i = 0; i < pts.length; i += 2) {
        const dx = pts[i].x - x;
        const dy = pts[i].y - y;
        if (dx * dx + dy * dy < rr) return true;
      }
    }
    return false;
  }

  function nearSlot(x, y, radius) {
    const rr = radius * radius;
    for (let i = 0; i < D.SLOTS.length; i++) {
      const dx = D.SLOTS[i].x - x;
      const dy = D.SLOTS[i].y - y;
      if (dx * dx + dy * dy < rr) return true;
    }
    return false;
  }

  function nearPond(x, y, pad) {
    const dx = (x - D.POND.x) / (D.POND.rx + (pad || 0));
    const dy = (y - D.POND.y) / (D.POND.ry + (pad || 0));
    return dx * dx + dy * dy < 1;
  }

  function nearCore(x, y, radius) {
    const dx = x - D.CORE.x;
    const dy = y - D.CORE.y;
    return dx * dx + dy * dy < radius * radius;
  }

  function isClearForDecor(x, y, pathPad, slotPad, pondPad, coreRadius) {
    if (x < 18 || x > W - 18 || y < 66 || y > H - 40) return false;
    if (x > 1200 && !nearPond(x, y, 0) && ((y < 220) || (y > 470))) return false; // keep the gate area readable
    if (pointNearAnyPath(x, y, pathPad)) return false;
    if (nearSlot(x, y, slotPad)) return false;
    if (nearPond(x, y, pondPad)) return false;
    if (nearCore(x, y, coreRadius == null ? 155 : coreRadius)) return false;
    return true;
  }

  function paintBackground(ctx) {
    const rand = rng(20261225);

    // Ground tone
    let g = ctx.createLinearGradient(0, 0, 80, H);
    g.addColorStop(0, '#95b574');
    g.addColorStop(0.45, '#84a763');
    g.addColorStop(1, '#6f9357');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const light = ctx.createRadialGradient(360, 150, 30, 360, 150, 820);
    light.addColorStop(0, 'rgba(255,241,185,.36)');
    light.addColorStop(0.45, 'rgba(249,231,165,.14)');
    light.addColorStop(1, 'rgba(23,48,26,.12)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);

    drawGrassTexture(ctx, 88771);
    drawPond(ctx);
    // Four wandering roads feeding into the same ancient tree.
    const roadState = { edgeSeen: new Set() };
    ['A', 'B', 'C', 'D'].forEach(function (id) { drawRoad(ctx, D.PATHS[id], roadState); });
    // Soften the three junctions with a light sandy wash and a few grass flecks.
    D.JUNCTIONS.forEach(function (p, i) {
      fillEllipse(ctx, p[0], p[1], 30, 22, 'rgba(217,188,139,.22)', null, 0, 0.2 * i);
      drawGrassTuft(ctx, p[0] - 35, p[1] + 25, 0.85, i % 2 === 0);
      drawGrassTuft(ctx, p[0] + 30, p[1] - 26, 0.78, i % 2 === 1);
    });

    drawCoreBase(ctx);
    drawAncientTree(ctx, 96, 404, 1.46, 108);

    // decorative cluster near the sanctuary
    drawMushroom(ctx, 56, 588, 1.05, '#d5573c');
    drawMushroom(ctx, 82, 600, 0.66, '#d97f3e');
    drawMushroom(ctx, 39, 605, 0.5, '#cd5b49');
    drawBush(ctx, 122, 594, 0.92, 41, '#f5d760');

    // Trees: edges + selected interior clusters
    const trees = [];
    const occupied = [];
    function addTree(x, y, s, seed, type) {
      if (!isClearForDecor(x, y, 74 * Math.min(1, s + 0.12), 65, 34, 162)) return false;
      for (let i = 0; i < occupied.length; i++) {
        if (Math.hypot(occupied[i][0] - x, occupied[i][1] - y) < 68) return false;
      }
      trees.push({ x: x, y: y, s: s, seed: seed, type: type });
      occupied.push([x, y]);
      return true;
    }

    let ts = 11;
    for (let x = 34; x < 1040; x += 62 + rand() * 38) {
      const y = 108 + rand() * 23;
      const s = 0.64 + rand() * 0.19;
      addTree(x, y, s, ts++, rand() > 0.8 ? 'pine' : 'round');
    }
    for (let x = 36; x < 1190; x += 64 + rand() * 38) {
      const y = 606 + rand() * 24;
      const s = 0.64 + rand() * 0.2;
      addTree(x, y, s, ts++, rand() > 0.85 ? 'pine' : 'round');
    }
    for (let y = 135; y < 585; y += 64 + rand() * 28) {
      const x = 24 + rand() * 26;
      if (y > 320 && y < 485) continue;
      addTree(x, y, 0.64 + rand() * 0.21, ts++, 'round');
    }
    // interior accent trees (hand-picked candidates, still validated)
    const interior = [
      [518, 104, 0.72], [640, 96, 0.8], [744, 98, 0.72], [828, 120, 0.68],
      [903, 116, 0.66], [396, 125, 0.72], [182, 128, 0.66],
      [470, 570, 0.7], [620, 592, 0.72], [812, 598, 0.7], [962, 594, 0.74],
      [1080, 96, 0.68], [570, 136, 0.55], [1004, 98, 0.58]
    ];
    interior.forEach(function (p) {
      addTree(p[0], p[1], p[2], ts++, 'round');
    });
    // Fill a handful of quiet interior pockets (still validated against roads/pads).
    const fillerRand = rng(4831);
    let fillerAdded = 0, fillerTries = 0;
    while (fillerAdded < 8 && fillerTries < 420) {
      fillerTries++;
      const fx = 50 + fillerRand() * 1170;
      const fy = 96 + fillerRand() * 500;
      const fs = 0.56 + fillerRand() * 0.16;
      if (addTree(fx, fy, fs, ts++, fillerRand() > 0.85 ? 'pine' : 'round')) fillerAdded++;
    }

    // sort trees by base y so lower ones overlap those behind
    trees.sort(function (a, b) { return a.y - b.y; });
    trees.forEach(function (t) {
      if (t.type === 'pine') drawPine(ctx, t.x, t.y, t.s, t.seed);
      else drawLeafTree(ctx, t.x, t.y, t.s, t.seed, t.seed % 4);
    });

    // Rocks pushed toward road edges (soft, sparse foreground details)
    const rockSeen = new Set();
    let rocksPlaced = 0, rockTries = 0;
    while (rocksPlaced < 30 && rockTries < 160) {
      rockTries++;
      const id = D.ROUTE_IDS[Math.floor(rand() * D.ROUTE_IDS.length)];
      const pts = D.PATHS[id].pts;
      const idx = 8 + Math.floor(rand() * (pts.length - 18));
      const p = pts[idx];
      const t = pts[Math.min(pts.length - 1, idx + 2)];
      const q = pts[Math.max(0, idx - 2)];
      const len = Math.hypot(t.x - q.x, t.y - q.y) || 1;
      const nx = -(t.y - q.y) / len;
      const ny = (t.x - q.x) / len;
      const side = rand() > 0.5 ? 1 : -1;
      const off = 32 + rand() * 15;
      const rx = p.x + nx * off * side;
      const ry = p.y + ny * off * side;
      const rkey = Math.round(rx / 13) + '_' + Math.round(ry / 13);
      if (rockSeen.has(rkey)) continue;
      rockSeen.add(rkey);
      if (!isClearForDecor(rx, ry, 28, 46, 14, 138)) continue;
      drawRock(ctx, rx, ry, 0.45 + rand() * 0.34, 200 + rocksPlaced, rand() > 0.5 ? '#aaa590' : '#b4ad95');
      rocksPlaced++;
    }

    // Bushes
    const bushes = [];
    for (let i = 0; i < 90; i++) {
      const x = 30 + rand() * 1210;
      const y = 92 + rand() * 535;
      if (!isClearForDecor(x, y, 62, 58, 25, 142)) continue;
      if (occupied.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 36; })) continue;
      if (bushes.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 42; })) continue;
      bushes.push([x, y]);
    }
    bushes.forEach(function (p, i) {
      drawBush(ctx, p[0], p[1], 0.6 + rand() * 0.32, 300 + i * 7, rand() > 0.64 ? '#f5d760' : null);
    });

    // Foreground flowers
    const flowerCols = ['#fff6dc', '#ffd45a', '#f6b1c1', '#b7d3ff', '#f7a65c'];
    for (let i = 0; i < 66; i++) {
      const x = 28 + rand() * 1220;
      const y = 84 + rand() * 548;
      if (!isClearForDecor(x, y, 35, 48, 8, 130)) continue;
      drawFlower(ctx, x + (rand() - 0.5) * 16, y, flowerCols[Math.floor(rand() * flowerCols.length)], 0.55 + rand() * 0.45, 900 + i);
    }

    // Tiny extra blossoms and grass tufts around the home meadow
    for (let i = 0; i < 18; i++) {
      const a = rand() * TAU;
      const rr = 128 + rand() * 56;
      const x = 150 + Math.cos(a) * rr * 1.05;
      const y = 398 + Math.sin(a) * rr * 0.55;
      if (!isClearForDecor(x, y, 37, 47, 8, 0)) continue;
      drawFlower(ctx, x, y, flowerCols[i % flowerCols.length], 0.8 + rand() * 0.35, 1200 + i);
    }

    // Empty planting pads
    D.SLOTS.forEach(function (p, i) { drawPad(ctx, p.x, p.y, i + 1); });

    // sunny volumetric shaft from top-left
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const shaft = ctx.createLinearGradient(120, 30, 560, 560);
    shaft.addColorStop(0, 'rgba(255,238,172,.12)');
    shaft.addColorStop(0.5, 'rgba(255,238,172,.03)');
    shaft.addColorStop(1, 'rgba(255,236,161,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(60, 55); ctx.lineTo(375, 55); ctx.lineTo(760, 600); ctx.lineTo(360, 600);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // vignette + subtle bottom shade
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, 180, W / 2, H * 0.48, 820);
    vg.addColorStop(0, 'rgba(10,25,13,0)');
    vg.addColorStop(0.73, 'rgba(18,34,19,.06)');
    vg.addColorStop(1, 'rgba(14,30,19,.25)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    const bottom = ctx.createLinearGradient(0, 540, 0, H);
    bottom.addColorStop(0, 'rgba(12,24,13,0)');
    bottom.addColorStop(1, 'rgba(16,30,20,.22)');
    ctx.fillStyle = bottom; ctx.fillRect(0, 540, W, 180);
  }

  /* ------------------------------------------------------------------ */
  /*  Title scene                                                        */
  /* ------------------------------------------------------------------ */

  function paintMenuBackground(ctx) {
    const rand = rng(771903);
    // sky
    let g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, '#102d33');
    g.addColorStop(0.38, '#2f5a54');
    g.addColorStop(0.68, '#7a9465');
    g.addColorStop(1, '#edc376');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sun glow behind tree
    glowDot(ctx, 940, 282, 480, 'rgba(255,217,123,.5)', 0.78);
    glowDot(ctx, 940, 282, 250, 'rgba(255,232,158,.75)', 0.8);
    fillEllipse(ctx, 940, 282, 78, 78, '#ffe6a3');
    // clouds
    const clouds = [[680, 160, 150, 28], [1090, 140, 120, 22], [870, 100, 90, 15], [520, 210, 130, 20]];
    clouds.forEach(function (c, i) {
      ctx.save();
      ctx.globalAlpha = 0.15 + i * 0.025;
      fillEllipse(ctx, c[0], c[1], c[2], c[3], '#ffe9bd');
      fillEllipse(ctx, c[0] - c[2] * 0.5, c[1] + c[3] * 0.35, c[2] * 0.6, c[3] * 0.8, '#ffe9bd');
      fillEllipse(ctx, c[0] + c[2] * 0.3, c[1] + c[3] * 0.3, c[2] * 0.7, c[3] * 0.9, '#ffe9bd');
      ctx.restore();
    });
    // far mountains
    const layers = [
      { y: 400, c: '#385e58', amp: 102, step: 170, alpha: 0.9 },
      { y: 445, c: '#2e564a', amp: 74, step: 143, alpha: 0.95 },
      { y: 487, c: '#22473d', amp: 48, step: 137, alpha: 1 }
    ];
    layers.forEach(function (ly, li) {
      ctx.beginPath();
      ctx.moveTo(-20, H);
      ctx.lineTo(-20, ly.y);
      for (let x = -20; x <= W + 40; x += ly.step) {
        const peakX = x + ly.step * 0.5;
        const peakY = ly.y - ly.amp * (0.7 + rand() * 0.45);
        ctx.quadraticCurveTo(peakX - 30, ly.y - ly.amp * 0.25, peakX, peakY);
        ctx.quadraticCurveTo(peakX + 45, ly.y - ly.amp * 0.4, x + ly.step, ly.y - ly.amp * 0.03);
      }
      ctx.lineTo(W + 40, H);
      ctx.closePath();
      ctx.fillStyle = ly.c; ctx.globalAlpha = ly.alpha; ctx.fill();
      ctx.globalAlpha = 1;
      // haze at foot
      const hz = ctx.createLinearGradient(0, ly.y - 70, 0, ly.y + 65);
      hz.addColorStop(0, 'rgba(239,212,157,0)');
      hz.addColorStop(0.6, 'rgba(239,212,157,.16)');
      hz.addColorStop(1, 'rgba(239,212,157,0)');
      ctx.fillStyle = hz; ctx.fillRect(0, ly.y - 70, W, 140);
    });
    // ground meadow at horizon
    let gg = ctx.createLinearGradient(0, 460, 0, H);
    gg.addColorStop(0, '#4d7448');
    gg.addColorStop(0.38, '#3c653d');
    gg.addColorStop(1, '#28452f');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(0, 510);
    ctx.bezierCurveTo(300, 460, 510, 492, 760, 478);
    ctx.bezierCurveTo(980, 466, 1140, 485, W, 468);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    // rolling mid hill
    ctx.fillStyle = '#345c3d';
    ctx.beginPath();
    ctx.moveTo(480, 590);
    ctx.bezierCurveTo(680, 480, 860, 508, 1040, 512);
    ctx.bezierCurveTo(1160, 514, 1250, 505, W, 490);
    ctx.lineTo(W, H); ctx.lineTo(470, H); ctx.closePath(); ctx.fill();
    // path winding from foreground toward tree
    const pathPts = [[1085, 722], [1010, 646], [925, 594], [925, 568], [960, 560], [1010, 568], [1000, 548], [950, 540], [886, 553]];
    smoothStroke(ctx, pathPts, 96, 'rgba(25,37,25,.26)', 'round');
    smoothStroke(ctx, pathPts, 78, '#5c472e', 'round');
    smoothStroke(ctx, pathPts, 66, '#b68f57', 'round');
    smoothStroke(ctx, pathPts, 48, '#d4af73', 'round');
    // ground grass tufts
    for (let i = 0; i < 420; i++) {
      const x = 560 + rand() * 720;
      const y = 500 + rand() * 215;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2, y - 4, x + (rand() - 0.5) * 5, y - 9);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(146,178,99,.42)' : 'rgba(18,45,28,.45)';
      ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
    }

    // distant tree silhouettes
    for (let i = 0; i < 18; i++) {
      const tx = 480 + rand() * 780;
      const ty = 510 + rand() * 30;
      const sz = 0.36 + rand() * 0.22;
      ctx.save();
      ctx.globalAlpha = 0.8;
      drawLeafTree(ctx, tx, ty, sz, 800 + i, 3, { noShadow: true });
      ctx.restore();
    }

    // the great tree
    drawAncientTree(ctx, 966, 587, 2.02, 311);
    // small extra lore details
    drawMushroom(ctx, 864, 650, 0.76, '#d5573c');
    drawMushroom(ctx, 886, 655, 0.5, '#d8873f');
    // foreground ground fog
    const fog = ctx.createLinearGradient(0, 520, 0, H);
    fog.addColorStop(0, 'rgba(225,210,161,0)');
    fog.addColorStop(0.55, 'rgba(206,194,143,.13)');
    fog.addColorStop(1, 'rgba(20,37,27,.36)');
    ctx.fillStyle = fog; ctx.fillRect(0, 500, W, 220);

    // soft dark blend for menu area
    const shade = ctx.createLinearGradient(0, 0, 850, 0);
    shade.addColorStop(0, 'rgba(8,19,15,.9)');
    shade.addColorStop(0.45, 'rgba(8,19,15,.68)');
    shade.addColorStop(0.8, 'rgba(8,19,15,.18)');
    shade.addColorStop(1, 'rgba(8,19,15,0)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, 900, H);
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.5, 220, W / 2, H * 0.5, 820);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.78, 'rgba(0,0,0,.10)');
    vg.addColorStop(1, 'rgba(0,0,0,.48)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* ------------------------------------------------------------------ */
  /*  Cached scenes + ambient                                            */
  /* ------------------------------------------------------------------ */

  let _bgCache = null;
  let _bgCacheId = null;
  let _menuBgCache = null;

  function getBackground() {
    const levelId = D.MAP_META.id || 'forest';
    if (_bgCache && _bgCacheId === levelId) return _bgCache;
    const c = document.createElement('canvas');
    c.width = W * 2; c.height = H * 2;
    const x = c.getContext('2d');
    x.setTransform(2, 0, 0, 2, 0, 0);
    if (D.MAP_META.art === 'farm' && typeof A.paintFarmBackground === 'function') A.paintFarmBackground(x);
    else paintBackground(x);
    _bgCache = c;
    _bgCacheId = levelId;
    return c;
  }

  function getMenuBackground() {
    if (_menuBgCache) return _menuBgCache;
    const c = document.createElement('canvas');
    c.width = W * 2; c.height = H * 2;
    const x = c.getContext('2d');
    x.setTransform(2, 0, 0, 2, 0, 0);
    paintMenuBackground(x);
    _menuBgCache = c;
    return c;
  }

  A.drawMapBackdrop = function (ctx) {
    ctx.drawImage(getBackground(), 0, 0, W, H);
  };

  const flies = [];
  {
    const r = rng(12501);
    for (let i = 0; i < 26; i++) flies.push({ x: 60 + r() * 1160, y: 100 + r() * 500, ph: r() * 6, sp: 0.4 + r() * 0.7, r: 2 + r() * 2.4 });
  }
  const driftLeaves = [];
  {
    const r = rng(31415);
    for (let i = 0; i < 15; i++) driftLeaves.push({ x: r() * W, y: 80 + r() * 500, ph: r() * 12, sp: 0.25 + r() * 0.3, s: 5 + r() * 4, sw: 20 + r() * 30, col: i % 3 === 0 ? '#a8c86c' : (i % 3 === 1 ? '#7fa64f' : '#d3b66b') });
  }

  A.drawMapAmbientBack = function (ctx, t) {
    if (D.MAP_META.art === 'farm' && typeof A.drawFarmAmbientBack === 'function') { A.drawFarmAmbientBack(ctx, t); return; }
    // drifting cloud shadows
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const x = ((t * 8 + i * 520) % 1780) - 250;
      fillEllipse(ctx, x, 230 + i * 180, 250, 72, i % 2 ? 'rgba(16,36,24,.07)' : 'rgba(15,34,23,.055)', null, 0, -0.18);
    }
    // glints on pond
    const px = D.POND.x, py = D.POND.y;
    for (let i = 0; i < 5; i++) {
      const a = 0.25 + 0.25 * Math.sin(t * 1.4 + i * 1.7);
      const dx = Math.cos(i * 2.1 + t * 0.1) * 30;
      const dy = Math.sin(i * 1.3 + t * 0.12) * 18;
      fillEllipse(ctx, px + dx, py + dy, 6 + i, 1.5, 'rgba(225,246,221,' + a.toFixed(2) + ')', null, 0, -0.2);
    }
    ctx.restore();
  };

  A.drawMapAmbientFront = function (ctx, t) {
    if (D.MAP_META.art === 'farm' && typeof A.drawFarmAmbientFront === 'function') { A.drawFarmAmbientFront(ctx, t); return; }
    // fireflies
    ctx.save();
    for (let i = 0; i < flies.length; i++) {
      const f = flies[i];
      const x = f.x + Math.sin(t * f.sp + f.ph) * 26;
      const y = f.y + Math.cos(t * f.sp * 0.8 + f.ph * 1.3) * 15;
      const a = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + f.ph));
      glowDot(ctx, x, y, f.r * 5.2, 'rgba(255,231,122,.9)', a * 0.8);
      fillEllipse(ctx, x, y, f.r * 0.75, f.r * 0.75, 'rgba(255,247,190,' + (a + 0.25).toFixed(2) + ')');
    }
    // drifting leaves
    for (let i = 0; i < driftLeaves.length; i++) {
      const l = driftLeaves[i];
      const x = ((l.x - t * 18 * l.sp * 2) % (W + 100) + (W + 100)) % (W + 100) - 40;
      const y = l.y + Math.sin(t * l.sp + l.ph) * l.sw;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(t * l.sp * 0.7 + l.ph) * 0.7);
      leaf(ctx, 0, 0, l.s, l.s * 0.42, 0, l.col, 'rgba(45,61,31,.42)', 1.2, null);
      ctx.restore();
    }
    // foreground sunny dust
    for (let i = 0; i < 12; i++) {
      const x = ((i * 197 + t * (3 + i % 3)) % W + W) % W;
      const y = 110 + ((i * 113 + Math.sin(t * 0.3 + i) * 18) % 470);
      fillEllipse(ctx, x, y, 1.5, 1.5, 'rgba(255,244,190,' + (0.22 + 0.15 * Math.sin(t + i)).toFixed(2) + ')');
    }
    ctx.restore();
  };

  A.drawMenuScene = function (ctx, t) {
    ctx.drawImage(getMenuBackground(), 0, 0, W, H);
    // animated golden motes around the tree
    for (let i = 0; i < 18; i++) {
      const a = i * 2.13;
      const x = 920 + Math.cos(a + t * 0.08 + i) * (150 + (i % 4) * 38);
      const y = 350 + Math.sin(a * 1.3 + t * 0.13) * (85 + (i % 3) * 25);
      const al = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.8));
      glowDot(ctx, x, y, 10 + (i % 3) * 3, 'rgba(255,224,114,.95)', al * 0.75);
    }
    // hero + defenders (art functions come from sprites.js)
    if (A.drawHero) {
      // Three small plant towers and the ranger gathered in front of the ancient tree.
      A.drawTower(ctx, 'pea', 'rapid', 2, 782, 676, t, 1, { scale: 0.86 });
      A.drawTower(ctx, 'sun', null, 1, 824, 660, t, 1, { scale: 0.86 });
      A.drawTower(ctx, 'nut', 'iron', 2, 866, 688, t, 1, { scale: 0.84 });
      // hero in the foreground, facing the incoming horde
      A.drawHero(ctx, 702, 660, { t: t, dir: 1, idle: true, scale: 1.2 });
    }
    if (A.drawEnemy) {
      const crowd = [
        ['balloon', 1150, 634, { air: true, walk: 0.35, menu: true }],
        ['bucket', 1074, 656, { walk: 0.5, menu: true }],
        ['cone', 1008, 648, { walk: 0.6, menu: true }],
        ['basic', 1180, 679, { walk: 0.5, menu: true }],
        ['runner', 1120, 696, { walk: 0.5, menu: true }]
      ];
      crowd.forEach(function (c) {
        ctx.save();
        ctx.translate(c[1], c[2]);
        ctx.scale(1.52, 1.52);
        A.drawEnemy(ctx, c[0], 0, 0, t, c[3]);
        ctx.restore();
      });
    }
    // foreground grass brushed across the bottom
    ctx.save();
    const gr = ctx.createLinearGradient(0, 650, 0, H);
    gr.addColorStop(0, 'rgba(15,36,23,0)');
    gr.addColorStop(1, 'rgba(11,29,20,.6)');
    ctx.fillStyle = gr; ctx.fillRect(0, 640, W, 80);
    for (let i = 0; i < 28; i++) {
      const x = 600 + i * 25 + Math.sin(i * 4.2) * 12;
      drawGrassTuft(ctx, x, H - 2 + (i % 3) * 4, 2.2 + (i % 4) * 0.3, i % 3 === 0);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // drifting leaf silhouettes foreground
    for (let i = 0; i < 6; i++) {
      const lx = ((t * (7 + i) + i * 260) % 1500) - 120;
      const ly = 120 + i * 93 + Math.sin(t * 0.4 + i) * 30;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(t * 0.1 + i);
      leaf(ctx, 0, 0, 13 + i * 2, 5 + i, 0, 'rgba(137,173,87,.45)', 'rgba(33,55,31,.35)', 1.4, null);
      ctx.restore();
    }
  };

  A.drawSlotMarker = function (ctx, x, y, t, flags) {
    ctx.save();
    ctx.translate(x, y);
    if (flags.empty) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.8 + (flags.index || 0) * 1.2);
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,235,165,' + (0.3 + pulse * 0.34).toFixed(2) + ')';
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -t * 9;
      ellipse(ctx, 0, 0, 31 + pulse * 1.6, 21 + pulse * 1.0);
      ctx.stroke();
      ctx.restore();
      // plus badge
      ctx.save();
      ctx.translate(0, 1);
      const rr = 8.2 + pulse * 0.9;
      glowDot(ctx, 0, 0, 15, 'rgba(255,222,134,.7)', 0.32 + pulse * 0.18);
      fillEllipse(ctx, 0, 0, rr, rr, 'rgba(61,47,29,.88)', '#ffe19a', 2);
      ctx.strokeStyle = '#fff0c3'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3.4, 0); ctx.lineTo(3.4, 0); ctx.moveTo(0, -3.4); ctx.lineTo(0, 3.4); ctx.stroke();
      ctx.restore();
    }
    if (flags.hover) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,241,184,.96)';
      ctx.lineWidth = 2.8;
      ctx.shadowColor = 'rgba(255,214,95,.75)'; ctx.shadowBlur = 11;
      ellipse(ctx, 0, 0, 32, 21.5);
      ctx.stroke();
      ctx.restore();
    }
    if (flags.selected) {
      ctx.save();
      ctx.strokeStyle = '#fff4c4';
      ctx.lineWidth = 3.2;
      ctx.shadowColor = 'rgba(255,213,84,.9)'; ctx.shadowBlur = 14;
      ellipse(ctx, 0, 0, 34, 23);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#b97d25';
      ctx.lineWidth = 1.2;
      ellipse(ctx, 0, 0, 36.5, 25);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  A.drawCoreAura = function (ctx, t) {
    if (D.MAP_META.art === 'farm' && typeof A.drawFarmCoreAura === 'function') { A.drawFarmCoreAura(ctx, t); return; }
    const cx = D.CORE.x + 2, cy = 399;
    ctx.save();
    const glow = 0.52 + 0.16 * Math.sin(t * 1.5);
    glowDot(ctx, cx, cy - 10, 150, 'rgba(255,219,102,.62)', glow * 0.25);
    // rotating rune sparks
    for (let i = 0; i < 7; i++) {
      const a = t * 0.22 + (i / 7) * TAU;
      const x = cx + Math.cos(a) * 100;
      const y = cy + Math.sin(a) * 50;
      fillEllipse(ctx, x, y, 2.4, 2.4, 'rgba(255,239,161,' + (0.4 + 0.3 * Math.sin(t * 2 + i)).toFixed(2) + ')');
    }
    ctx.restore();
  };

  A.pointNearAnyPath = pointNearAnyPath;
  A.nearSlot = nearSlot;
})();
