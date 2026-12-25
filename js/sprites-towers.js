(function () {
  'use strict';

  /*
   * Plant towers: small plant companions stand on hand-built, vine-wrapped
   * towers. The tower carries the visual weight so plants, guards and zombies
   * can all stay small and readable on the busy four-lane map.
   */

  const A = window.VGArt;
  const SP = A._sp;
  const INK = A.INK;
  const TAU = Math.PI * 2;

  const THEMES = {
    pea: {
      stone: '#b7b197', hi: '#d8cfb1', lo: '#8e8c77', wood: '#947151', woodHi: '#b18d63',
      moss: '#87a368', cloth: '#6f9b5e', clothLo: '#547a50', trim: '#e1c37c', sigil: '#fff0b4'
    },
    snow: {
      stone: '#acbdc0', hi: '#d3e2e0', lo: '#82969a', wood: '#7d9498', woodHi: '#a4babd',
      moss: '#8bb7b4', cloth: '#78a8b5', clothLo: '#4f7c90', trim: '#e4e8d8', sigil: '#f2fcff'
    },
    sun: {
      stone: '#c7b591', hi: '#e7d6ae', lo: '#9b8764', wood: '#a47d4c', woodHi: '#c39e69',
      moss: '#9da45d', cloth: '#dba945', clothLo: '#b37e31', trim: '#f3d47c', sigil: '#fff3bd'
    },
    nut: {
      stone: '#b2a892', hi: '#d5ccb0', lo: '#8a826d', wood: '#936c45', woodHi: '#b38e62',
      moss: '#879c63', cloth: '#77945a', clothLo: '#546e45', trim: '#d9bc77', sigil: '#fff1b8'
    }
  };

  const BRANCH_TINT = {
    rapid: { cloth: '#54855a', clothLo: '#3d6447' },
    fire: { cloth: '#c9754d', clothLo: '#9a4f32', glow: 'rgba(255,170,95,.85)' },
    shroom: { cloth: '#508298', clothLo: '#365c73', glow: 'rgba(185,239,255,.75)' },
    melon: { cloth: '#5d96a1', clothLo: '#3d6d7c' },
    gold: { cloth: '#e2b640', clothLo: '#b7852f' },
    solar: { cloth: '#c97848', clothLo: '#9c512e', glow: 'rgba(255,183,103,.8)' },
    iron: { cloth: '#6c8790', clothLo: '#486570' },
    spiky: { cloth: '#a9573a', clothLo: '#7d3a2a' }
  };

  function styleFor(type, branch) {
    const t = Object.assign({}, THEMES[type] || THEMES.pea);
    if (branch && BRANCH_TINT[branch]) Object.assign(t, BRANCH_TINT[branch]);
    return t;
  }

  function hashSeed(type, level, extra) {
    return (type.charCodeAt(0) * 31 + level * 17 + (extra || 0) * 7) % 997;
  }

  function drawBanner(ctx, px, py, width, height, cloth, clothLo, trim, sigil, t, seed, emblem) {
    const sway = Math.sin(t * 1.7 + seed * 0.9) * 2.2;
    const wave2 = Math.sin(t * 1.4 + seed * 0.9 + 1.1) * 1.8;
    // pole
    ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, 1); ctx.lineTo(px, py - height); ctx.stroke();
    ctx.strokeStyle = '#a17c52'; ctx.lineWidth = 1.6; ctx.stroke();
    A.fillEllipse(ctx, px, py - height - 1, 2.8, 2.8, trim, INK, 1.2);
    // swallow-tail cloth
    const x0 = px + 1;
    const topY = py - height + 5;
    ctx.beginPath();
    ctx.moveTo(x0, topY);
    ctx.quadraticCurveTo(x0 + width * 0.55, topY - 1 + sway, x0 + width, topY + 2 + sway);
    ctx.quadraticCurveTo(x0 + width * 0.78, topY + height * 0.42 + wave2, x0 + width - 3, topY + height + wave2);
    ctx.quadraticCurveTo(x0 + width * 0.45, topY + height * 0.8 + wave2, x0, topY + height);
    ctx.closePath();
    const g = ctx.createLinearGradient(x0, topY, x0 + width, topY + height);
    g.addColorStop(0, cloth); g.addColorStop(1, clothLo);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.1; ctx.lineJoin = 'round'; ctx.stroke();
    // trim stroke near pole
    ctx.beginPath();
    ctx.moveTo(x0 + 2.6, topY + 3);
    ctx.quadraticCurveTo(x0 + 2.2, topY + height * 0.5, x0 + 3, topY + height - 3);
    ctx.strokeStyle = 'rgba(255,230,164,.66)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.stroke();
    // tiny emblem
    const ex = x0 + width * 0.46;
    const ey = topY + height * 0.48 + wave2 * 0.5;
    if (emblem === 'leaf') {
      A.leaf(ctx, ex - 4.5, ey + 3.5, 10, 4.3, -0.8, sigil, 'rgba(52,40,23,.65)', 1.2, null);
    } else if (emblem === 'snow') {
      SP.drawIceShard(ctx, ex, ey, 6.4, 0, sigil, 'rgba(52,62,63,.65)');
    } else if (emblem === 'sun') {
      A.fillEllipse(ctx, ex, ey, 4.2, 4.2, sigil, 'rgba(76,53,25,.7)', 1.2);
      A.fillEllipse(ctx, ex - 1.1, ey - 1.2, 1.3, 1.3, 'rgba(255,255,224,.85)');
    } else if (emblem === 'shield') {
      A.fillEllipse(ctx, ex, ey, 4.6, 5.6, sigil, 'rgba(52,40,23,.72)', 1.3);
      A.fillEllipse(ctx, ex, ey, 2.2, 2.7, clothLo, 'rgba(255,240,190,.5)', 0.8);
    }
  }

  function drawVine(ctx, side, topY, t, tOne, level, seed) {
    const sway = Math.sin(t * 1.5 + seed) * 1.3;
    const pts = [
      [side * 8, 0],
      [side * 19, topY * 0.22 + sway],
      [side * 9, topY * 0.46 - sway * 0.6],
      [side * 17, topY * 0.68 + sway * 0.7],
      [side * 8, topY * 0.86]
    ];
    A.smoothStroke(ctx, pts, 4.6, 'rgba(53,46,30,.82)');
    A.smoothStroke(ctx, pts, 2.5, tOne.moss);
    A.smoothStroke(ctx, pts, 0.8, 'rgba(226,240,180,.45)');
    // leaves following the curve
    const lc = tOne.moss;
    A.leaf(ctx, side * 15, topY * 0.19, 10, 4.1, side > 0 ? -0.5 : Math.PI + 0.5, lc, INK, 1.3, null);
    A.leaf(ctx, side * 11, topY * 0.48, 9.5, 3.8, side > 0 ? 2.55 : -2.55, lc, INK, 1.3, null);
    A.leaf(ctx, side * 15, topY * 0.71, 9, 3.5, side > 0 ? -0.4 : Math.PI + 0.4, lc, INK, 1.3, null);
    // tiny curled tendril
    ctx.beginPath();
    ctx.moveTo(side * 8, topY * 0.84);
    ctx.bezierCurveTo(side * 1, topY * 0.9, side * 1, topY * 0.76, side * 6, topY * 0.78);
    ctx.strokeStyle = tOne.moss; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.stroke();

    // a second thinner sprout at the foot for level 2+
    if (level >= 2) {
      ctx.beginPath();
      ctx.moveTo(side * 12, -1);
      ctx.quadraticCurveTo(side * 24, topY * 0.1 + sway, side * 17, topY * 0.32);
      ctx.strokeStyle = tOne.moss; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
      A.leaf(ctx, side * 22, topY * 0.12, 9, 3.5, side > 0 ? 0.4 : Math.PI - 0.4, lc, INK, 1.2, null);
    }
  }

  function drawMossPatch(ctx, x, y, rx, ry, fill) {
    A.fillEllipse(ctx, x, y, rx, ry, fill, 'rgba(56,72,43,.36)', 0.9, -0.2);
    A.fillEllipse(ctx, x - rx * 0.25, y - ry * 0.22, rx * 0.42, ry * 0.4, 'rgba(236,245,199,.28)', null, 0, -0.3);
  }

  function drawShieldBadge(ctx, x, y, color, trim, icon) {
    // tiny wooden / iron shield mounted on the tower face
    ctx.beginPath();
    ctx.moveTo(x, y - 9);
    ctx.quadraticCurveTo(x + 8, y - 10, x + 9, y - 5);
    ctx.quadraticCurveTo(x + 8.4, y + 5, x, y + 10);
    ctx.quadraticCurveTo(x - 8.4, y + 5, x - 9, y - 5);
    ctx.quadraticCurveTo(x - 8, y - 10, x, y - 9);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - 6.5); ctx.quadraticCurveTo(x + 5.5, y - 6.5, x + 6, y - 3.8);
    ctx.quadraticCurveTo(x + 5.5, y + 3.2, x, y + 6.7);
    ctx.quadraticCurveTo(x - 5.5, y + 3.2, x - 6, y - 3.8);
    ctx.quadraticCurveTo(x - 5.5, y - 6.5, x, y - 6.5);
    ctx.closePath();
    ctx.strokeStyle = trim; ctx.lineWidth = 1.2; ctx.stroke();
    if (icon === 'leaf') A.leaf(ctx, x - 4.2, y + 3.2, 9.5, 3.8, -0.82, trim, 'rgba(54,40,22,.65)', 1, null);
    else SP.drawIceShard(ctx, x, y + 0.5, 5.6, 0, trim, 'rgba(42,48,46,.55)');
  }

  function drawTowerBase(ctx, type, branch, level, t, seed) {
    const st = styleFor(type, branch);
    const topY = -36 - (level - 1) * 3;
    const glow = st.glow || null;
    const isSnow = type === 'snow';
    const isSun = type === 'sun';
    const isNut = type === 'nut';
    const isIron = branch === 'iron';
    const isSpiky = branch === 'spiky';
    const isGold = branch === 'gold';
    const isSolar = branch === 'solar';

    // soft ground shadow
    A.fillEllipse(ctx, 1.5, 3, 27, 8.6, 'rgba(29,42,25,.25)');

    // banner mast behind the tower
    const poleX = 18.5;
    const bannerH = 25 + level * 2;
    const bannerW = 13 + level * 1.8;
    drawBanner(ctx, poleX, -3, bannerW, bannerH, st.cloth, st.clothLo, st.trim, st.sigil, t, seed,
      type === 'snow' ? 'snow' : (type === 'sun' ? 'sun' : (isNut ? 'shield' : 'leaf')));
    if (level >= 3) {
      drawBanner(ctx, -19, -3, 10.5, 23, st.clothLo, st.cloth, st.trim, st.sigil, t, seed + 5,
        type === 'snow' ? 'snow' : (type === 'sun' ? 'sun' : 'leaf'));
    }

    // stone footing / bottom step
    A.fillEllipse(ctx, 0, 0.5, 23, 7.2, st.lo, INK, 2.3);
    A.rrPath(ctx, -17.5, -5.5, 35, 7.4, 3.4);
    const footG = ctx.createLinearGradient(0, -6, 0, 2);
    footG.addColorStop(0, st.hi); footG.addColorStop(1, st.stone);
    ctx.fillStyle = footG; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();

    // tapered shaft
    ctx.beginPath();
    ctx.moveTo(-15, -1.5);
    ctx.quadraticCurveTo(-15.5, topY * 0.5, -12.2, topY + 9);
    ctx.lineTo(12.2, topY + 9);
    ctx.quadraticCurveTo(15.5, topY * 0.5, 15, -1.5);
    ctx.closePath();
    const shaftG = ctx.createLinearGradient(-16, 0, 16, topY);
    shaftG.addColorStop(0, st.hi); shaftG.addColorStop(0.4, st.stone); shaftG.addColorStop(1, st.lo);
    ctx.fillStyle = shaftG; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();

    // sunlit left face of shaft
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-15, -1.5);
    ctx.quadraticCurveTo(-15.5, topY * 0.5, -12.2, topY + 9);
    ctx.lineTo(-4, topY + 9);
    ctx.quadraticCurveTo(-6, topY * 0.5, -5, -1.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,247,216,.16)'; ctx.fill();
    ctx.restore();

    // stone courses / plank seams
    ctx.strokeStyle = 'rgba(64,52,37,.28)'; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.5, topY * 0.27);
    ctx.quadraticCurveTo(0, topY * 0.27 + 3, 13.5, topY * 0.27);
    ctx.moveTo(-12.5, topY * 0.57);
    ctx.quadraticCurveTo(0, topY * 0.57 + 3, 12.5, topY * 0.57);
    ctx.moveTo(-5.5, topY * 0.24); ctx.lineTo(-4.5, topY * 0.42);
    ctx.moveTo(6.2, topY * 0.58); ctx.lineTo(5.2, topY * 0.77);
    ctx.stroke();
    // tiny cracks
    ctx.beginPath();
    ctx.moveTo(-8, topY * 0.72); ctx.lineTo(-3.5, topY * 0.67); ctx.lineTo(-2.5, topY * 0.62);
    ctx.moveTo(8.5, topY * 0.44); ctx.lineTo(10, topY * 0.5);
    ctx.strokeStyle = 'rgba(57,47,33,.34)'; ctx.lineWidth = 1.1; ctx.stroke();

    // metal bands / bark strips depending on branch
    if (isIron) {
      ctx.strokeStyle = 'rgba(55,68,70,.8)'; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(-14, topY * 0.36); ctx.quadraticCurveTo(0, topY * 0.36 + 3.5, 14, topY * 0.36); ctx.stroke();
      ctx.strokeStyle = '#b8c7c7'; ctx.lineWidth = 2.1; ctx.stroke();
      ctx.strokeStyle = 'rgba(55,68,70,.8)'; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(-12.5, topY * 0.68); ctx.quadraticCurveTo(0, topY * 0.68 + 3.2, 12.5, topY * 0.68); ctx.stroke();
      ctx.strokeStyle = '#a9baba'; ctx.lineWidth = 1.8; ctx.stroke();
      A.fillEllipse(ctx, -10.5, topY * 0.36 + 0.6, 1.25, 1.25, '#e5d397', INK, 0.8);
      A.fillEllipse(ctx, 10.5, topY * 0.36 + 0.6, 1.25, 1.25, '#e5d397', INK, 0.8);
    } else if (isSpiky) {
      // wooden nails / thorns
      for (let i = -1; i <= 1; i += 2) {
        ctx.beginPath();
        ctx.moveTo(i * 12, topY * 0.55);
        ctx.lineTo(i * 19.5, topY * 0.55 - 2.5);
        ctx.lineTo(i * 12, topY * 0.55 + 4.0);
        ctx.closePath();
        ctx.fillStyle = '#be8357'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(83,45,30,.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-9, topY * 0.38); ctx.quadraticCurveTo(0, topY * 0.38 + 6, 8, topY * 0.44); ctx.stroke();
    } else if (type === 'pea') {
      // simple wooden support ring
      ctx.strokeStyle = 'rgba(88,64,40,.5)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-13.5, topY * 0.44); ctx.quadraticCurveTo(0, topY * 0.44 + 3.4, 13.5, topY * 0.44); ctx.stroke();
    } else if (isSun) {
      // little sun-petal rosette on the face
      const ry = topY * 0.5;
      ctx.save(); ctx.translate(0, ry);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(TAU / 8);
        A.fillEllipse(ctx, 0, -6.7, 2.2, 4.1, isGold ? '#f4d471' : '#f0c980', 'rgba(82,57,27,.6)', 0.8);
      }
      A.fillEllipse(ctx, 0, 0, 3.7, 3.7, isGold ? '#b5832d' : '#b9823c', 'rgba(60,41,21,.8)', 1.2);
      A.fillEllipse(ctx, -1, -1, 1.2, 1.2, 'rgba(255,246,193,.85)');
      ctx.restore();
    }

    // front shield badge for nut towers (and tiny leaf badges for peashooters)
    if (isNut) {
      drawShieldBadge(ctx, 0, topY * 0.5 + 1, isIron ? '#81979d' : (isSpiky ? '#9f5038' : '#9c764c'), st.trim, isIron ? 'snow' : 'leaf');
    } else if (type === 'pea' && level >= 2) {
      drawShieldBadge(ctx, 0, topY * 0.5 + 0.5, st.wood, st.trim, 'leaf');
    }

    // platform (balcony / battlement top)
    A.fillEllipse(ctx, 0, topY + 1, 22, 7.6, st.lo, INK, 2.3);
    A.fillEllipse(ctx, 0, topY - 0.6, 20.5, 6.6, st.hi, 'rgba(65,54,39,.62)', 1.6);
    // raised rim studs
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      A.fillEllipse(ctx, i * 8.3, topY + 2.8 - Math.abs(i) * 0.5, 2.2, 1.75, st.trim, INK, 1.15);
    }
    // gold trim at highest tier
    if (level >= 3) {
      ctx.strokeStyle = 'rgba(87,63,31,.72)'; ctx.lineWidth = 3.1;
      ctx.beginPath(); ctx.ellipse(0, topY - 0.2, 19.2, 6.2, 0, 0.12, Math.PI - 0.12); ctx.stroke();
      ctx.strokeStyle = '#efd37a'; ctx.lineWidth = 1.4; ctx.stroke();
    }

    // type-specific finials and effects
    if (isSnow) {
      SP.drawIceShard(ctx, -15.5, topY + 6.5, 9.5, -0.28, '#caeef4');
      SP.drawIceShard(ctx, 16, topY + 7, 8.2, 0.36, '#bfe8f1');
      A.fillEllipse(ctx, -7, topY - 2, 8, 2.3, 'rgba(246,253,255,.55)', null, 0, -0.08);
      if (level >= 2) SP.drawIceShard(ctx, 0, -4.5, 7.5, 0.08, '#dcf6fb');
    }
    if (isSolar || branch === 'fire') {
      A.glowDot(ctx, -12, topY + 11, 19, (glow || 'rgba(255,175,95,.75)'), 0.38);
      SP.drawFlame(ctx, -12, topY + 9, 7, 14, '#ff9a47', '#ffe276', '#ffd666', seed, t);
      A.glowDot(ctx, 12, topY + 10, 17, 'rgba(255,183,95,.6)', 0.32);
    }
    if (isGold) {
      A.fillEllipse(ctx, 11, topY * 0.75, 3.2, 3.2, '#ffe48a', INK, 1.2);
      A.fillEllipse(ctx, 10.2, topY * 0.75 - 0.9, 1.0, 1.0, 'rgba(255,253,214,.85)');
      A.fillEllipse(ctx, -8.5, topY * 0.32, 2.4, 2.4, '#f3cd69', INK, 1.05);
    }
    if (branch === 'shroom' || branch === 'melon') {
      SP.drawIceShard(ctx, 14.5, -5, 6.5, 0.28, '#c8edf5');
    }

    // climbing vines (two sides; thinner on snow/sun because of their frost/gold theme)
    drawVine(ctx, -1, topY + 6, t, st, level, seed + 1);
    drawVine(ctx, 1, topY + 6, t, st, level, seed + 2);

    // moss / leaf litter at the foot
    drawMossPatch(ctx, -11, -1.8, 7, 3.2, st.moss);
    drawMossPatch(ctx, 8, -0.6, 5.3, 2.5, st.moss);

    // tiny leaves sprouting around the foot
    A.leaf(ctx, -18, -1, 8.5, 3.3, -2.72, st.moss, INK, 1.25, null);
    A.leaf(ctx, 17, 0, 8, 3.0, -0.36, st.moss, INK, 1.25, null);
  }

  A.drawTower = function (ctx, type, branch, level, x, y, t, dir, opts) {
    const o = opts || {};
    const scale = o.scale || 1;
    const st = styleFor(type, branch);
    ctx.save();
    ctx.translate(x, y);
    if (dir > 0) ctx.scale(-scale, scale);
    else ctx.scale(scale, scale);

    // A soft contact shadow, then the tower body.
    drawTowerBase(ctx, type, branch, level, t, hashSeed(type, level, 3) + (branch ? branch.charCodeAt(0) : 0));

    const topY = -36 - (level - 1) * 3;
    // The plant painter still draws the same character, just smaller, standing at the top.
    const pScale = (type === 'nut' ? 0.61 : 0.63) + (level - 1) * 0.016;
    ctx.save();
    ctx.translate(0, topY - 1.5);
    ctx.scale(pScale, pScale);
    const painter = A._towerPainters && A._towerPainters[type];
    if (painter) painter(ctx, branch || null, level, t, Object.assign({}, o, { phase: (o.phase || 0) + 0.4, recoil: o.recoil || 0 }));
    ctx.restore();

    // A tiny rim of light where plant meets stone, to seat the character on the tower.
    ctx.save();
    ctx.globalAlpha = 0.42;
    A.fillEllipse(ctx, 0, topY + 1.2, 15.5, 3.6, 'rgba(26,35,22,.42)');
    ctx.restore();

    ctx.restore();
  };

  A._towerStyle = styleFor;
})();
