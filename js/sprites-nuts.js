(function () {
  'use strict';

  const A = window.VGArt;
  const SP = A._sp;
  const INK = A.INK;
  const TAU = Math.PI * 2;
  const drawEye = SP.drawEye;
  const drawSnout = SP.drawSnout;
  const shadow = SP.shadow;

  /* ------------------------------------------------------------------ */
  /*  Wall-nut tower                                                     */
  /* ------------------------------------------------------------------ */

  function drawNutFace(ctx, cy, angry) {
    drawEye(ctx, -8.5, cy - 7.5, 4.4);
    drawEye(ctx, 5.5, cy - 7.5, 4.4);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-15, cy - 14.5); ctx.lineTo(-4.5, cy - 11.8);
    ctx.moveTo(11.5, cy - 14.5); ctx.lineTo(1.5, cy - 11.8);
    ctx.stroke();
    ctx.beginPath();
    if (angry) {
      ctx.moveTo(-5.2, cy + 6.2); ctx.quadraticCurveTo(0, cy + 4.2, 5.5, cy + 6.2);
    } else {
      ctx.arc(0, cy + 3.2, 5.3, 0.25, Math.PI - 0.25);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
  }

  function drawNutShield(ctx, kind) {
    ctx.save();
    ctx.translate(-22, -37);
    ctx.rotate(-0.12);
    if (kind === 'spiky') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        A.poly(ctx, [
          [Math.cos(a) * 11, Math.sin(a) * 14],
          [Math.cos(a - 0.2) * 10, Math.sin(a - 0.2) * 13],
          [Math.cos(a) * 21, Math.sin(a) * 25],
          [Math.cos(a + 0.2) * 10, Math.sin(a + 0.2) * 13]
        ], true);
        ctx.fillStyle = '#9d4e2f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    const g = ctx.createLinearGradient(-12, -18, 13, 17);
    if (kind === 'iron') { g.addColorStop(0, '#d9dfdb'); g.addColorStop(0.45, '#97a4a2'); g.addColorStop(1, '#63716f'); }
    else if (kind === 'spiky') { g.addColorStop(0, '#ab6838'); g.addColorStop(1, '#6d3f28'); }
    else { g.addColorStop(0, '#b38145'); g.addColorStop(1, '#7a512d'); }
    A.fillEllipse(ctx, 0, 0, 13.5, 18.5, g, INK, 2.8);
    A.fillEllipse(ctx, 0, 0, 10.8, 15.6, null, kind === 'iron' ? '#f1cd77' : 'rgba(58,38,22,.75)', 2.2);
    if (kind === 'iron') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        A.fillEllipse(ctx, Math.cos(a) * 9.7, Math.sin(a) * 14.1, 1.25, 1.25, '#e8c671', INK, 0.7);
      }
    }
    A.leaf(ctx, -4.5, 4.2, 11.5, 4.8, -0.75, kind === 'iron' ? '#f0cb6a' : '#e9c35d', INK, 1.4, null);
    ctx.restore();
  }

  function drawNutTower(ctx, branch, level, t, opts) {
    const isIron = branch === 'iron';
    const isSpiky = branch === 'spiky';
    const l3 = level === 3;
    const bob = Math.sin(t * 1.8 + (opts.phase || 0)) * 1.0;
    shadow(ctx, 29, 8, 0.36);
    A.leaf(ctx, -4, -6, 31, 10.5, 2.74, isSpiky ? '#777d3f' : '#528b51', INK, 2.7, null);
    A.leaf(ctx, 4, -6, 29, 9.5, 0.36, isSpiky ? '#8a8644' : '#649b54', INK, 2.7, null);

    // banner pole behind the nut
    const cloth = isIron ? '#5f827d' : (isSpiky ? '#a84732' : '#5b9a56');
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(27, 1); ctx.lineTo(28, -92); ctx.stroke();
    ctx.strokeStyle = '#855a35'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(28, -89);
    ctx.quadraticCurveTo(44, -90 + Math.sin(t * 2.2) * 2, 53, -79 + Math.sin(t * 2.2 + 0.6) * 2.5);
    ctx.quadraticCurveTo(45, -74, 47, -66 + Math.sin(t * 2.2 + 1) * 2);
    ctx.quadraticCurveTo(36, -73, 28, -72);
    ctx.closePath();
    ctx.fillStyle = cloth; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, 38, -79 + Math.sin(t * 2.2 + 0.4) * 1.8, 4.4, 5.2, '#f0d061', INK, 1.4);

    ctx.save();
    ctx.translate(0, bob - 1);
    const scale = (isIron && l3) ? 1.08 : (isSpiky && l3 ? 1.06 : 1.0);
    ctx.scale(scale, scale);

    if (isSpiky) {
      for (let i = 0; i < 8; i++) {
        const a = Math.PI + 0.25 + (i / 7) * (Math.PI - 0.5);
        const bx = Math.cos(a) * 25;
        const by = -39 + Math.sin(a) * 33;
        const tx = Math.cos(a) * 36;
        const ty = -39 + Math.sin(a) * 45;
        const nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6;
        A.poly(ctx, [[bx - nx, by - ny], [tx, ty], [bx + nx, by + ny]], true);
        ctx.fillStyle = i % 2 ? '#cb6634' : '#b7552f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
      }
    }

    const bodyGrad = ctx.createLinearGradient(-23, -72, 24, 0);
    if (isIron) { bodyGrad.addColorStop(0, '#c9a66a'); bodyGrad.addColorStop(0.5, '#a68356'); bodyGrad.addColorStop(1, '#6d5135'); }
    else if (isSpiky) { bodyGrad.addColorStop(0, '#d39858'); bodyGrad.addColorStop(0.5, '#b27a43'); bodyGrad.addColorStop(1, '#77492e'); }
    else { bodyGrad.addColorStop(0, '#d6aa6d'); bodyGrad.addColorStop(0.5, '#b98a52'); bodyGrad.addColorStop(1, '#805c38'); }
    A.fillEllipse(ctx, 0, -40, 26, 34, bodyGrad, INK, 3.3);
    ctx.save(); A.ellipse(ctx, 0, -40, 26, 34); ctx.clip();
    A.fillEllipse(ctx, -10, -57, 13, 9, 'rgba(255,237,183,.26)', null, 0, -0.45);
    A.fillEllipse(ctx, 14, -11, 22, 16, 'rgba(52,33,20,.22)', null, 0, -0.3);
    ctx.strokeStyle = 'rgba(76,47,26,.38)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, -20); ctx.quadraticCurveTo(-6, -11, 4, -15);
    ctx.moveTo(11, -24); ctx.quadraticCurveTo(18, -17, 16, -8);
    ctx.moveTo(-13, -65); ctx.quadraticCurveTo(-4, -71, 5, -66);
    ctx.stroke();
    ctx.restore();

    drawNutFace(ctx, -45, isIron || isSpiky);
    A.fillEllipse(ctx, -15, -39, 3.8, 2.5, 'rgba(255,190,140,.34)');
    A.fillEllipse(ctx, 13, -39, 3.8, 2.5, 'rgba(255,190,140,.34)');

    if (isIron) {
      ctx.save();
      ctx.translate(0, -67);
      ctx.beginPath();
      ctx.moveTo(-26, 2);
      ctx.quadraticCurveTo(-27, -17, 0, -20);
      ctx.quadraticCurveTo(27, -17, 26, 2);
      ctx.closePath();
      const hg = ctx.createLinearGradient(-25, -20, 23, 5);
      hg.addColorStop(0, '#e7ece7'); hg.addColorStop(0.4, '#a5b1ad'); hg.addColorStop(1, '#667471');
      ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
      A.rrPath(ctx, -29, 0, 58, 7, 3.5); ctx.fillStyle = l3 ? '#d7b761' : '#8a9896'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      A.rrPath(ctx, -3.4, 4, 6.8, 15, 3); ctx.fillStyle = l3 ? '#c4a252' : '#7e8b89'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      A.fillEllipse(ctx, 0, -9, 5.5, 5.5, l3 ? '#f3ca5a' : '#b8c3bd', INK, 1.8);
      A.fillEllipse(ctx, -1.5, -10.5, 1.8, 1.8, '#fff1b6');
      if (l3) {
        A.smoothStroke(ctx, [[-24, -6], [-37, -16], [-34, -29]], 7, INK);
        A.smoothStroke(ctx, [[-24, -6], [-37, -16], [-34, -29]], 3.5, '#d5b25c');
        A.smoothStroke(ctx, [[24, -6], [37, -16], [34, -29]], 7, INK);
        A.smoothStroke(ctx, [[24, -6], [37, -16], [34, -29]], 3.5, '#d5b25c');
      }
      ctx.restore();
    }

    if (isSpiky) {
      if (l3) {
        SP.drawCrown(ctx, 0, -73, 15, '#e5ad43', '#d24e32');
      } else {
        for (let i = -1; i <= 1; i++) {
          A.poly(ctx, [[i * 9 - 5, -70], [i * 12, -82], [i * 9 + 4, -70]], true);
          ctx.fillStyle = '#c96633'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      if (l3) {
        ctx.strokeStyle = 'rgba(255,194,82,.9)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-17, -28); ctx.lineTo(-11, -23); ctx.lineTo(-14, -18);
        ctx.moveTo(8, -32); ctx.lineTo(13, -26); ctx.lineTo(10, -21); ctx.stroke();
      }
    }

    drawNutShield(ctx, isIron ? 'iron' : (isSpiky ? 'spiky' : 'wood'));

    A.smoothStroke(ctx, [[-12, -42], [-23, -40], [-28, -33]], 7.5, INK);
    A.smoothStroke(ctx, [[-12, -42], [-23, -40], [-28, -33]], 3.6, isSpiky ? '#9a6a3f' : '#7f9a55');
    ctx.restore();
  }

  const TP = A._towerPainters = A._towerPainters || {};
  TP.nut = function (ctx, branch, level, t, opts) {
    if (branch === 'iron' || branch === 'spiky') drawNutTower(ctx, branch, level, t, opts);
    else drawNutTower(ctx, null, 1, t, opts);
  };

  /* ------------------------------------------------------------------ */
  /*  Nut guard                                                          */
  /* ------------------------------------------------------------------ */

  A.drawGuard = function (ctx, type, branch, level, x, y, t, dir, opts) {
    const o = opts || {};
    const isIron = branch === 'iron';
    const isSpiky = branch === 'spiky';
    const l3 = level === 3;
    const baseScale = (0.82 + (level - 1) * 0.045) * (o.scale || 1);
    const bob = Math.sin(t * 7 + (o.phase || 0)) * (o.attackT > 0 ? 2.0 : 0.8);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(baseScale, baseScale);
    shadow(ctx, 17, 5, 0.34);

    const thrust = o.attackT > 0 ? o.attackT * 4 : 0;
    ctx.save();
    ctx.translate(thrust, 0);
    A.smoothStroke(ctx, [[12, -1], [15, -36], [13, -50]], 4.8, INK);
    A.smoothStroke(ctx, [[12, -1], [15, -36], [13, -50]], 2.2, '#94683c');
    A.poly(ctx, [[13, -72], [21, -53], [13, -49], [5, -53]], true);
    ctx.fillStyle = '#c8d4cf'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13, -66); ctx.lineTo(13, -52);
    ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 1.5; ctx.stroke();
    A.poly(ctx, [[17, -44], [28, -47], [24, -39], [28, -32], [17, -35]], true);
    ctx.fillStyle = isSpiky ? '#c1512f' : (isIron ? '#5c7f7b' : '#5a9a58'); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();

    A.fillEllipse(ctx, -6, -1, 5.2, 2.8, '#5b402a', INK, 1.9);
    A.fillEllipse(ctx, 6, -1, 5.2, 2.8, '#5b402a', INK, 1.9);

    A.smoothStroke(ctx, [[8, -26], [16, -24], [21, -18 + bob * 0.3]], 6.5, INK);
    A.smoothStroke(ctx, [[8, -26], [16, -24], [21, -18 + bob * 0.3]], 3, isSpiky ? '#ad7945' : '#a48353');

    ctx.save();
    ctx.translate(0, bob);
    const angle = o.attackT > 0 ? -0.08 + o.attackT * 0.15 : 0;
    ctx.rotate(angle);
    if (isSpiky) {
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + 0.3 + (i / 6) * (Math.PI - 0.6);
        const bx = Math.cos(a) * 12, by = -24 + Math.sin(a) * 17;
        A.poly(ctx, [[bx - 3, by + Math.cos(a) * 0.5], [Math.cos(a) * 22, -24 + Math.sin(a) * 28], [bx + 3, by + 1]], true);
        ctx.fillStyle = i % 2 ? '#c35a31' : '#b04d2c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.9; ctx.stroke();
      }
    }
    const bg = ctx.createLinearGradient(-12, -38, 12, -3);
    if (isIron) { bg.addColorStop(0, '#dcc18d'); bg.addColorStop(0.5, '#b08d60'); bg.addColorStop(1, '#70543a'); }
    else if (isSpiky) { bg.addColorStop(0, '#d59a5b'); bg.addColorStop(1, '#855333'); }
    else { bg.addColorStop(0, '#d7ac70'); bg.addColorStop(0.5, '#b88a53'); bg.addColorStop(1, '#80603c'); }
    A.fillEllipse(ctx, 0, -22, 13, 18, bg, INK, 2.6);
    drawEye(ctx, -4.4, -27, 2.6);
    drawEye(ctx, 4.4, -27, 2.6);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8.2, -32); ctx.lineTo(-2.2, -30.2); ctx.moveTo(8.2, -32); ctx.lineTo(2.2, -30.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.8, -18); ctx.quadraticCurveTo(0, -16.5, 3, -18); ctx.stroke();

    if (isIron) {
      ctx.beginPath();
      ctx.moveTo(-14, -31);
      ctx.quadraticCurveTo(-14, -45, 0, -47);
      ctx.quadraticCurveTo(14, -45, 14, -31);
      ctx.closePath();
      ctx.fillStyle = l3 ? '#d4b35b' : '#99a7a4'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      A.rrPath(ctx, -16, -32, 32, 4.5, 2.2); ctx.fillStyle = l3 ? '#c6a14b' : '#7d8b89'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      A.fillEllipse(ctx, 0, -39, 3.2, 3.2, l3 ? '#f4ce64' : '#b9c5bf', INK, 1.2);
    } else if (isSpiky) {
      ctx.beginPath();
      ctx.moveTo(-14, -33);
      ctx.quadraticCurveTo(-10, -44, 0, -45);
      ctx.quadraticCurveTo(10, -44, 14, -33);
      ctx.closePath();
      ctx.fillStyle = '#7c4c2c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.stroke();
      if (l3) SP.drawCrown(ctx, 0, -43, 8, '#edb94b', '#d94e34');
      else {
        A.poly(ctx, [[-8, -40], [-5, -51], [-1, -41]], true);
        ctx.fillStyle = '#c55e31'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke();
        A.poly(ctx, [[1, -41], [6, -52], [8, -40]], true);
        ctx.fillStyle = '#d66a35'; ctx.fill(); ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(-14, -33);
      ctx.quadraticCurveTo(-10, -45, 0, -46);
      ctx.quadraticCurveTo(10, -45, 14, -33);
      ctx.closePath();
      ctx.fillStyle = '#7b5131'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.stroke();
      ctx.strokeStyle = 'rgba(45,30,18,.5)'; ctx.lineWidth = 1.4;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 6, -44); ctx.lineTo(i * 6, -35); ctx.stroke(); }
      A.leaf(ctx, 0, -45, 9, 3.2, -2.1, '#75ab50', INK, 1.5, null);
    }

    ctx.save();
    ctx.translate(-11.5, -24);
    ctx.rotate(-0.12);
    A.fillEllipse(ctx, 0, 0, 9, 12.5, isIron ? '#9ba8a5' : (isSpiky ? '#8e4f31' : '#9a6c40'), INK, 2.4);
    A.fillEllipse(ctx, 0, 0, 6.4, 9.6, null, isIron ? '#efcb74' : 'rgba(51,32,19,.8)', 1.6);
    A.fillEllipse(ctx, 0, 0, 3.2, 4.2, '#f0cd6c', INK, 1.2);
    ctx.restore();
    ctx.restore();
    ctx.restore();
  };

  /* ------------------------------------------------------------------ */
  /*  Hero: Pea Ranger A-Dou                                             */
  /* ------------------------------------------------------------------ */

  function drawHeroLeg(ctx, hipX, swing, fill, dark, bootFill) {
    ctx.save();
    ctx.translate(hipX, -29);
    ctx.rotate(swing);
    A.rrPath(ctx, -4.6, 0, 9.2, 21, 3.6);
    ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); A.rrPath(ctx, -4.6, 0, 9.2, 21, 3.6); ctx.clip(); A.fillEllipse(ctx, 3, 11, 5, 13, dark); ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-5, 17);
    ctx.quadraticCurveTo(-7, 24, -3, 26);
    ctx.lineTo(9, 26);
    ctx.quadraticCurveTo(12, 23, 8, 18);
    ctx.closePath();
    ctx.fillStyle = bootFill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, 4, 23.5, 4.5, 1.5, 'rgba(255,215,148,.25)');
    ctx.restore();
  }

  A.drawHero = function (ctx, x, y, state) {
    const s = state.scale || 1;
    const dir = state.dir || 1;
    const t = state.t || 0;
    const walk = state.moving ? 1 : 0;
    const attacking = !!state.attacking;
    const swing = Math.sin(t * (walk ? 11 : 2.3)) * (walk ? 0.56 : 0.02);
    const bob = walk ? -Math.abs(Math.sin(t * 11 + 0.3)) * 1.5 : Math.sin(t * 2.1) * 0.9;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir < 0 ? -s : s, s);
    shadow(ctx, 23, 7.5, 0.36);

    drawHeroLeg(ctx, -7, -swing, '#4b7d3a', 'rgba(25,47,22,.38)', '#7a4f2c');
    drawHeroLeg(ctx, 6, swing, '#5a8f43', 'rgba(25,47,22,.28)', '#8a5a31');

    ctx.save();
    ctx.translate(0, bob);

    // cape
    ctx.beginPath();
    ctx.moveTo(-8, -60);
    ctx.quadraticCurveTo(-25, -63, -33, -52);
    ctx.quadraticCurveTo(-27, -49, -31, -39);
    ctx.quadraticCurveTo(-22, -41, -18, -29);
    ctx.quadraticCurveTo(-10, -35, -5, -39);
    ctx.closePath();
    ctx.fillStyle = '#2f6653'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, -51); ctx.quadraticCurveTo(-23, -43, -21, -36);
    ctx.strokeStyle = 'rgba(133,188,124,.42)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();

    // back arm
    A.smoothStroke(ctx, [[-10, -55], [-21, -46], [-12, -38]], 11, INK);
    A.smoothStroke(ctx, [[-10, -55], [-21, -46], [-12, -38]], 6.5, '#5a9244');

    // torso
    A.rrPath(ctx, -14, -60, 28, 34, 12);
    const tg = ctx.createLinearGradient(-14, -60, 15, -26);
    tg.addColorStop(0, '#88c75a'); tg.addColorStop(0.55, '#6ba94a'); tg.addColorStop(1, '#4b8239');
    ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.1; ctx.lineJoin = 'round'; ctx.stroke();
    // leather jerkin
    ctx.beginPath();
    ctx.moveTo(-11, -56);
    ctx.quadraticCurveTo(0, -63, 12, -56);
    ctx.lineTo(11, -38);
    ctx.quadraticCurveTo(0, -33, -11, -38);
    ctx.closePath();
    ctx.fillStyle = '#996537'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -52); ctx.quadraticCurveTo(0, -45, 7, -52);
    ctx.strokeStyle = 'rgba(241,211,147,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
    A.fillEllipse(ctx, 0, -50, 3.6, 3.6, '#f2c95f', INK, 1.4);
    A.fillEllipse(ctx, -1.1, -51.1, 1.1, 1.1, '#fff3b7');
    // belt
    A.rrPath(ctx, -15, -37, 30, 6.5, 2.5);
    ctx.fillStyle = '#583a23'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    A.rrPath(ctx, -1.8, -37.8, 8, 8, 2);
    ctx.fillStyle = '#f1c85a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke();
    A.fillEllipse(ctx, 2.2, -33.8, 1.4, 1.6, '#795221');
    // satchel
    A.rrPath(ctx, -19, -36, 9.5, 11, 3);
    ctx.fillStyle = '#7a5332'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    A.fillEllipse(ctx, -14.2, -33, 2.2, 2.2, '#e7bf5b', INK, 1);

    // scarf
    ctx.beginPath();
    ctx.moveTo(-12, -61);
    ctx.quadraticCurveTo(-29, -58 + Math.sin(t * 3.1) * 2, -38, -49 + Math.sin(t * 3.1 + 0.7) * 3);
    ctx.quadraticCurveTo(-28, -49, -21, -43);
    ctx.quadraticCurveTo(-14, -46, -8, -55);
    ctx.closePath();
    ctx.fillStyle = '#eba13f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, 0, -59, 15.5, 5.3, '#f3ad47', INK, 2.3, -0.03);
    ctx.beginPath(); ctx.moveTo(-9, -57); ctx.quadraticCurveTo(0, -53, 9, -57);
    ctx.strokeStyle = 'rgba(255,226,147,.55)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();

    // head
    const hx = 1 - (attacking ? 1.6 : 0);
    const hy = -75;
    // The shared snout helper draws to the left; the hero faces right in local space,
    // so flip it around its base to point forward.
    ctx.save();
    ctx.translate(hx + 12, hy + 1);
    ctx.scale(-1, 1);
    drawSnout(ctx, 0, 0, 25, 11.5, '#7fbe51', '#4a8638', false);
    ctx.restore();
    A.fillEllipse(ctx, hx, hy, 18, 17, '#7ebe50', INK, 3.1);
    ctx.save(); A.ellipse(ctx, hx, hy, 18, 17); ctx.clip();
    A.fillEllipse(ctx, hx - 6, hy - 7, 10, 7, 'rgba(255,255,214,.25)');
    A.fillEllipse(ctx, hx + 9, hy + 10, 14, 10, 'rgba(31,55,22,.18)');
    ctx.restore();
    drawEye(ctx, hx + 5.2, hy - 3.6, 4.2);
    A.fillEllipse(ctx, hx - 5.5, hy - 4.1, 2.8, 3.2, '#1d1912');
    A.fillEllipse(ctx, hx - 6.5, hy - 5.2, 1, 1.1, '#fff8de');
    ctx.beginPath(); ctx.moveTo(hx - 1, hy + 6.4); ctx.quadraticCurveTo(hx + 4, hy + 8.6, hx + 8, hy + 6.1);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
    A.leaf(ctx, hx - 14, hy - 4, 14, 5.2, 2.85, '#5d9c42', INK, 2.1, null);

    // ranger hat
    ctx.save();
    ctx.translate(hx - 1, hy - 14);
    ctx.rotate(-0.04);
    A.leaf(ctx, -15, -5, 25, 6.8, 3.96, '#f5ca50', INK, 2.4, 'rgba(150,102,30,.6)');
    A.leaf(ctx, -13, -4, 17, 4.8, 3.65, '#ffe283', INK, 2, null);
    ctx.beginPath();
    ctx.moveTo(-16, 1);
    ctx.quadraticCurveTo(-18, -14, -8, -19);
    ctx.quadraticCurveTo(-2, -24, 5, -21);
    ctx.quadraticCurveTo(16, -16, 18, 1);
    ctx.closePath();
    const hg = ctx.createLinearGradient(-18, -22, 16, 2);
    hg.addColorStop(0, '#a47443'); hg.addColorStop(0.5, '#83592f'); hg.addColorStop(1, '#5d3d25');
    ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15, -4.5);
    ctx.quadraticCurveTo(0, -9.5, 17, -4.5);
    ctx.lineTo(17, -0.5);
    ctx.quadraticCurveTo(0, -5.5, -15, -0.5);
    ctx.closePath();
    ctx.fillStyle = '#345f46'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
    A.fillEllipse(ctx, 8, -4.5, 3.2, 3.4, '#f3c65a', INK, 1.4);
    ctx.beginPath();
    ctx.ellipse(0, 1, 27, 7.2, -0.03, 0, TAU);
    ctx.fillStyle = '#7b5430'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-4, 0.4, 21, 4.3, -0.03, Math.PI * 1.06, Math.PI * 1.65);
    ctx.strokeStyle = 'rgba(230,190,126,.4)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();

    // front arm
    const armSwing = walk ? Math.sin(t * 11 + Math.PI) * 4 : 0;
    A.smoothStroke(ctx, [[8, -52], [20, -43 + armSwing], [31, -47 + armSwing * 0.7]], 11, INK);
    A.smoothStroke(ctx, [[8, -52], [20, -43 + armSwing], [31, -47 + armSwing * 0.7]], 6.6, '#6eae4c');
    A.fillEllipse(ctx, 33, -47 + armSwing * 0.7, 5.4, 5.0, '#86c157', INK, 2.3);
    A.fillEllipse(ctx, 34.5, -48.4, 2, 1.7, 'rgba(255,255,212,.4)');

    if (attacking) {
      A.glowDot(ctx, 40, -74, 18, 'rgba(223,255,133,.95)', 0.75);
      A.fillEllipse(ctx, 40, -74, 4.5, 4.5, '#e9ff9e');
    }
    ctx.restore();
    ctx.restore();
  };
})();
