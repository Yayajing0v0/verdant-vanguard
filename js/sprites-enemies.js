(function () {
  'use strict';

  const A = window.VGArt;
  const D = window.VGData;
  const SP = A._sp;
  const INK = A.INK;
  const TAU = Math.PI * 2;

  function bodyShadow(ctx, rx, ry) {
    A.fillEllipse(ctx, 1, 2, rx, ry, 'rgba(12,22,13,.34)');
  }

  /* ------------------------------------------------------------------ */
  /*  Shared zombie body                                                 */
  /* ------------------------------------------------------------------ */

  function drawZombieLeg(ctx, x, swing, o) {
    ctx.save();
    ctx.translate(x, -27);
    ctx.rotate(swing);
    A.rrPath(ctx, -4.6, 0, 9.2, 20, 3.5);
    ctx.fillStyle = o.pants;
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.7; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); A.rrPath(ctx, -4.6, 0, 9.2, 20, 3.5); ctx.clip();
    A.fillEllipse(ctx, 3.5, 10, 5, 12, o.pantsDark); ctx.restore();
    // long, worn shoe pointing left
    ctx.beginPath();
    ctx.moveTo(-4, 16);
    ctx.lineTo(6.5, 16);
    ctx.quadraticCurveTo(9, 23, 2.5, 25);
    ctx.lineTo(-15, 25);
    ctx.quadraticCurveTo(-18, 20.5, -8, 17.5);
    ctx.closePath();
    ctx.fillStyle = o.shoes; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, -9, 19.5, 4.5, 1.3, 'rgba(255,223,171,.16)');
    // torn trouser cuff
    A.poly(ctx, [[-5, 12], [-1, 16], [0, 10], [4, 15], [4.5, 11]], true);
    ctx.fillStyle = o.pants; ctx.fill();
    ctx.restore();
  }

  function drawZombieArm(ctx, shoulder, elbow, hand, color, dark, handColor, handColorDark, thick) {
    A.smoothStroke(ctx, [shoulder, elbow, hand], (thick || 8) + 4.6, INK);
    A.smoothStroke(ctx, [shoulder, elbow, hand], thick || 8, color);
    A.smoothStroke(ctx, [shoulder, elbow, hand], Math.max(1.2, (thick || 8) * 0.22), dark);
    // frayed cuff
    const dx = hand[0] - elbow[0];
    const dy = hand[1] - elbow[1];
    const l = Math.hypot(dx, dy) || 1;
    const cx = hand[0] - (dx / l) * 3.5;
    const cy = hand[1] - (dy / l) * 3.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2);
    A.poly(ctx, [[-6, 0], [-3, 5], [0, 0], [3, 5], [6, 0]], true);
    ctx.fillStyle = dark; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
    // hand
    A.fillEllipse(ctx, hand[0], hand[1], 5.8, 5.2, handColor || '#a9be7a', INK, 2.3);
    A.fillEllipse(ctx, hand[0] - 1.5, hand[1] - 1.3, 2.2, 1.8, 'rgba(243,248,206,.35)');
    // stubby fingers extending left
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hand[0] - 3, hand[1] - 2); ctx.lineTo(hand[0] - 9, hand[1] - 3.5);
    ctx.moveTo(hand[0] - 4, hand[1] + 1); ctx.lineTo(hand[0] - 10, hand[1] + 1.5);
    ctx.stroke();
    ctx.strokeStyle = handColorDark || '#7e9c5b'; ctx.lineWidth = 1.8; ctx.stroke();
  }

  function drawZombieBase(ctx, t, o) {
    const walk = o.walk == null ? 1 : o.walk;
    const phase = o.phase || 0;
    const speed = o.speed || 5.2;
    const st = Math.sin(t * speed + phase);
    const st2 = Math.sin(t * speed + phase + Math.PI);
    const bob = -Math.abs(Math.sin(t * speed + phase)) * 1.4 * walk;
    const stride = (0.1 + 0.9 * walk) * (o.strideMul || 1);
    const skin = o.skin || '#a8bf7b';
    const skinDark = o.skinDark || '#7b9a5d';
    const skinLight = o.skinLight || '#c6d899';
    const cloth = o.cloth || '#7a5b3e';
    const clothDark = o.clothDark || '#523c2a';
    const pants = o.pants || '#455a7c';
    const pantsDark = o.pantsDark || '#33445f';
    const shoes = o.shoes || '#2d2620';
    const shirt = o.shirt || '#e8dfc0';

    if (!o.noShadow) bodyShadow(ctx, o.shadowRx || 22, o.shadowRy || 7);

    // back arm
    const swingArm = st * 1.8 * walk;
    if (o.armsUp) {
      drawZombieArm(ctx, [-8, -52], [-20, -60], [-20 + st, -75], cloth, clothDark, skin, skinDark, 7.2);
    } else {
      drawZombieArm(ctx, [-8, -51], [-21, -48 + swingArm * 0.4], [-36, -46 + swingArm], cloth, clothDark, skin, skinDark, 7.4);
    }

    // legs
    drawZombieLeg(ctx, -7, -st * 0.58 * stride, { pants: pantsDark, pantsDark: 'rgba(16,24,34,.4)', shoes: shoes });
    drawZombieLeg(ctx, 5, st * 0.58 * stride, { pants: pants, pantsDark: pantsDark, shoes: shoes });

    ctx.save();
    ctx.translate(0, bob);

    // torso
    A.rrPath(ctx, -14, -60, 28, 35, 12);
    const tg = ctx.createLinearGradient(-14, -60, 15, -25);
    tg.addColorStop(0, cloth);
    tg.addColorStop(1, clothDark);
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); A.rrPath(ctx, -14, -60, 28, 35, 12); ctx.clip();
    A.fillEllipse(ctx, -9, -53, 9, 9, 'rgba(255,241,188,.13)');
    A.fillEllipse(ctx, 11, -34, 12, 15, 'rgba(22,17,12,.22)');
    ctx.restore();
    // ragged hem
    A.poly(ctx, [[-12, -27], [-8, -21], [-4, -26], [1, -20], [5, -26], [9, -22], [12, -28]], true);
    ctx.fillStyle = clothDark; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();

    if (o.jersey) {
      // football jersey panel
      A.rrPath(ctx, -10, -55, 22, 24, 6);
      ctx.fillStyle = 'rgba(255,255,238,.12)'; ctx.fill();
      ctx.save();
      ctx.font = '900 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(46,25,18,.85)';
      ctx.strokeText(o.jersey, 3, -44);
      ctx.fillStyle = '#f8edcf';
      ctx.fillText(o.jersey, 3, -44);
      ctx.restore();
    } else {
      // shirt V and tie
      A.poly(ctx, [[-8, -60], [0, -43], [7, -60]], true);
      ctx.fillStyle = shirt; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
      if (o.tie !== false) {
        const tie = o.tieColor || '#c94334';
        A.poly(ctx, [[-2.4, -55], [2.2, -55], [2.2, -38], [0.2, -33], [-2, -38]], true);
        ctx.fillStyle = tie; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
        A.poly(ctx, [[-2.8, -57], [2.6, -57], [2, -52.5], [-2, -52.5]], true);
        ctx.fillStyle = tie; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-1.8, -50); ctx.lineTo(1.7, -47); ctx.strokeStyle = 'rgba(255,227,170,.32)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      // buttons
      A.fillEllipse(ctx, 6.3, -38.5, 1.4, 1.4, '#d7c48d', INK, 0.8);
      A.fillEllipse(ctx, 6.3, -31.2, 1.4, 1.4, '#d7c48d', INK, 0.8);
    }

    // front arm
    if (o.armsUp) {
      drawZombieArm(ctx, [5, -52], [11, -62], [6 + st, -76], cloth, clothDark, skin, skinDark, 7.2);
    } else {
      drawZombieArm(ctx, [4, -51], [-9, -46 - swingArm * 0.5], [-24, -42 - swingArm], cloth, clothDark, skin, skinDark, 7.8);
    }

    // neck
    A.rrPath(ctx, -7, -63, 14, 10, 4);
    ctx.fillStyle = skinDark; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.3; ctx.stroke();

    // ear
    A.fillEllipse(ctx, 16.5, -71, 4.8, 5.8, skin, INK, 2.3, 0.2);
    A.fillEllipse(ctx, 16.8, -71, 2, 2.7, skinDark);

    // head
    ctx.beginPath();
    ctx.moveTo(-20, -68);
    ctx.bezierCurveTo(-24, -82, -13, -90, 0, -89);
    ctx.bezierCurveTo(14, -89, 22, -79, 19, -66);
    ctx.bezierCurveTo(18, -55, 8, -50, -2, -51);
    ctx.bezierCurveTo(-13, -51, -21, -57, -20, -68);
    ctx.closePath();
    ctx.fillStyle = skin; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save();
    ctx.clip();
    A.fillEllipse(ctx, 8, -58, 17, 12, skinDark);
    A.fillEllipse(ctx, -11, -81, 9, 5.5, 'rgba(237,249,196,.32)', null, 0, -0.35);
    A.fillEllipse(ctx, 14, -66, 6, 11, 'rgba(62,83,43,.22)');
    ctx.restore();

    // sparse hair tufts
    const hair = o.hair || '#3e3b27';
    [[-14, -86, 7, 4.2, -0.4], [-4, -90.5, 7.5, 4.2, 0.1], [7, -88, 6.4, 4, 0.5]].forEach(function (h) {
      A.fillEllipse(ctx, h[0], h[1], h[2], h[3], hair, INK, 2.1, h[4]);
    });

    // eyes
    A.fillEllipse(ctx, -12, -77, 5.4, 6, '#f2edcf', INK, 2);
    A.fillEllipse(ctx, -13.2, -76.6, 2.35, 2.8, '#1e1a12');
    A.fillEllipse(ctx, -14, -77.7, 0.8, 0.9, '#fffbe6');
    A.fillEllipse(ctx, -1.5, -77.5, 4.5, 5.2, '#f2edcf', INK, 1.9);
    A.fillEllipse(ctx, -2.6, -77.1, 2.05, 2.5, '#1e1a12');
    A.fillEllipse(ctx, -3.2, -78, 0.7, 0.8, '#fffbe6');
    // brows and shadows
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -85); ctx.lineTo(-8, -83.8);
    ctx.moveTo(-5.8, -84.8); ctx.lineTo(2.8, -85.6);
    ctx.stroke();
    ctx.beginPath(); ctx.quadraticCurveTo(-8, -71.2, -2.5, -72.2);
    ctx.strokeStyle = 'rgba(82,105,56,.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    // warts
    A.fillEllipse(ctx, -19, -68, 1.4, 1.8, 'rgba(73,106,59,.75)');
    A.fillEllipse(ctx, 9, -64, 1.8, 1.3, 'rgba(73,106,59,.65)');

    // mouth
    A.fillEllipse(ctx, -12, -64, 6.7, 5, '#3e2319', INK, 2.1);
    A.fillEllipse(ctx, -12, -61.6, 3.5, 2.2, 'rgba(189,83,77,.55)');
    // crooked teeth
    ctx.fillStyle = '#f3e8c5'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    A.rrPath(ctx, -17.2, -68, 4.4, 4.3, 1); ctx.fill(); ctx.stroke();
    A.rrPath(ctx, -11.6, -67.5, 4.6, 5, 1); ctx.fill(); ctx.stroke();
    A.rrPath(ctx, -6.8, -67.2, 3.8, 3.7, 1); ctx.fill(); ctx.stroke();
    // hair over shirt collar
    A.smoothStroke(ctx, [[-10, -58], [-1, -55], [9, -59]], 4.5, 'rgba(37,31,22,.35)');

    ctx.restore();
  }

  function drawConeHat(ctx, t) {
    ctx.save();
    ctx.translate(-4, -83);
    ctx.rotate(-0.08);
    // shadow under cone
    A.fillEllipse(ctx, 1, 2, 20, 4.5, 'rgba(25,18,12,.28)');
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-1, -36);
    ctx.quadraticCurveTo(3, -39, 6, -35);
    ctx.lineTo(18, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(-20, -30, 18, 2);
    g.addColorStop(0, '#ffad3d'); g.addColorStop(0.5, '#f08724'); g.addColorStop(1, '#c95e1d');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.9; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save();
    ctx.clip();
    A.poly(ctx, [[-16, -11], [17, -14], [18, -6], [-17, -3]], true);
    ctx.fillStyle = '#f4ead0'; ctx.fill();
    ctx.strokeStyle = 'rgba(69,47,26,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    A.poly(ctx, [[-11, -15], [11, -16.5], [12, -12], [-11.5, -10.5]], true);
    ctx.fillStyle = 'rgba(94,47,17,.24)'; ctx.fill();
    A.fillEllipse(ctx, -8, -24, 3, 8, 'rgba(255,235,183,.35)', null, 0, 0.25);
    ctx.restore();
    // base lip
    A.rrPath(ctx, -23, -3, 46, 7, 3.5);
    ctx.fillStyle = '#c76621'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  function drawBucket(ctx) {
    ctx.save();
    ctx.translate(-4, -81);
    ctx.rotate(-0.04);
    A.fillEllipse(ctx, 1, 3, 21, 5, 'rgba(22,18,12,.28)');
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-14, -29);
    ctx.quadraticCurveTo(0, -36, 14, -29);
    ctx.lineTo(18, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(-18, -25, 18, 0);
    g.addColorStop(0, '#e2e8e3'); g.addColorStop(0.32, '#adb8b4'); g.addColorStop(0.72, '#778782'); g.addColorStop(1, '#4f615e');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.clip();
    A.fillEllipse(ctx, -9, -21, 3.6, 12, 'rgba(255,255,255,.36)', null, 0, 0.25);
    // armoured dent and rusty rim
    ctx.beginPath(); ctx.moveTo(4, -26); ctx.quadraticCurveTo(11, -17, 8, -11);
    ctx.strokeStyle = 'rgba(43,55,55,.45)'; ctx.lineWidth = 2.1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-15, -5); ctx.lineTo(16, -7);
    ctx.strokeStyle = 'rgba(65,44,26,.45)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.restore();
    A.rrPath(ctx, -21, -4, 42, 8, 4);
    ctx.fillStyle = '#94a19d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.7; ctx.stroke();
    A.fillEllipse(ctx, -10, -1, 6, 1.4, 'rgba(255,255,255,.32)');
    // bent handle
    ctx.beginPath(); ctx.moveTo(-19, -8); ctx.bezierCurveTo(-28, 2, 22, 4, 18, -9);
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#8a9894'; ctx.lineWidth = 1.8; ctx.stroke();
    // red paint mark
    ctx.strokeStyle = 'rgba(166,59,45,.8)'; ctx.lineWidth = 2.7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, -16); ctx.lineTo(4, -19); ctx.lineTo(1, -12); ctx.stroke();
    ctx.restore();
  }

  function drawBalloon(ctx, t, o) {
    const air = o.air !== false;
    if (air) {
      bodyShadow(ctx, 23, 7);
      const bob = Math.sin(t * 2.2 + (o.phase || 0)) * 3.5;
      ctx.save();
      ctx.translate(0, -34 + bob);
      drawZombieBase(ctx, t, {
        noShadow: true, armsUp: true, walk: 0.15, phase: o.phase || 0,
        cloth: '#6d5a46', clothDark: '#493a2d', pants: '#4e607d', pantsDark: '#37465e',
        skin: '#a6be7f', skinDark: '#7a985d', skinLight: '#c5d799'
      });
      // string
      ctx.beginPath();
      ctx.moveTo(-1, -72);
      ctx.bezierCurveTo(-13, -67, -30, -59, -35, -43);
      ctx.strokeStyle = '#eadcaf'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = 'rgba(52,36,22,.65)'; ctx.lineWidth = 0.8; ctx.stroke();
      // balloon body
      const bx = 0, by = -105;
      ctx.beginPath();
      ctx.ellipse(bx, by, 24, 29, 0.05, 0, TAU);
      const g = ctx.createRadialGradient(bx - 9, by - 12, 2, bx, by, 32);
      g.addColorStop(0, '#f48665'); g.addColorStop(0.42, '#df5149'); g.addColorStop(1, '#9f302f');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.save(); ctx.clip();
      A.fillEllipse(ctx, bx - 10, by - 14, 6, 10, 'rgba(255,238,205,.42)', null, 0, 0.35);
      A.fillEllipse(ctx, bx + 10, by + 15, 13, 32, 'rgba(72,24,28,.25)', null, 0, 0.2);
      ctx.restore();
      // knot
      A.poly(ctx, [[-4, by + 26], [4, by + 26], [0, by + 34]], true);
      ctx.fillStyle = '#b43a36'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      // cream skull patch
      A.fillEllipse(ctx, bx - 2, by - 1, 10, 11, '#f3e5bd', INK, 2.2);
      A.rrPath(ctx, bx - 6, by + 5, 8.5, 7, 2);
      ctx.fillStyle = '#f3e5bd'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
      A.fillEllipse(ctx, bx - 5.2, by - 2, 2.1, 2.5, '#3c2b1e');
      A.fillEllipse(ctx, bx + 1.6, by - 2, 2.1, 2.5, '#3c2b1e');
      ctx.strokeStyle = '#3c2b1e'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(bx - 2, by + 8); ctx.lineTo(bx - 2, by + 11); ctx.moveTo(bx + 1, by + 8); ctx.lineTo(bx + 1, by + 11); ctx.stroke();
      ctx.restore();
    } else {
      drawZombieBase(ctx, t, {
        walk: o.walk, phase: o.phase || 0,
        cloth: '#6d5a46', clothDark: '#493a2d', pants: '#4e607d', pantsDark: '#37465e'
      });
      // broken string fluttering from wrist
      ctx.beginPath(); ctx.moveTo(-38, -45); ctx.quadraticCurveTo(-44, -42, -42, -36);
      ctx.strokeStyle = '#eadcaf'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
    }
  }

  function drawAllstar(ctx, t, o) {
    const zopts = {
      walk: o.walk == null ? 1 : o.walk, phase: o.phase || 0, speed: 6.4,
      cloth: '#b43f36', clothDark: '#7b2e2a', shirt: '#b43f36', pants: '#e4dcc2', pantsDark: '#b9ad8f',
      shoes: '#392d26', jersey: '7', tie: false, skin: '#a7c07b', skinDark: '#7d9a5f',
      shadowRx: 25, shadowRy: 8, strideMul: 1.08
    };
    drawZombieBase(ctx, t, zopts);
    const bob = -Math.abs(Math.sin(t * 6.4 + (o.phase || 0))) * 1.4 * (o.walk == null ? 1 : o.walk);
    ctx.save();
    ctx.translate(0, bob);
    // shoulder pads
    const padG = ctx.createLinearGradient(-28, -68, 15, -45);
    padG.addColorStop(0, '#da5d4d'); padG.addColorStop(0.55, '#b33e36'); padG.addColorStop(1, '#742b29');
    A.fillEllipse(ctx, -16, -54, 14, 11, padG, INK, 2.8, -0.28);
    A.fillEllipse(ctx, 10, -54, 14, 11, padG, INK, 2.8, 0.25);
    ctx.beginPath(); ctx.ellipse(-17, -56, 9.5, 4, -0.28, Math.PI * 1.02, Math.PI * 1.65);
    ctx.strokeStyle = 'rgba(255,241,226,.72)'; ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(11, -56, 9.5, 4, 0.25, Math.PI * 1.25, Math.PI * 1.88);
    ctx.stroke();
    A.fillEllipse(ctx, -25, -51, 1.4, 1.4, '#f5ead0', INK, 0.7);
    A.fillEllipse(ctx, 19, -51, 1.4, 1.4, '#f5ead0', INK, 0.7);
    // helmet crown and white stripe
    ctx.beginPath();
    ctx.moveTo(-20, -80);
    ctx.quadraticCurveTo(-19, -96, 1, -96);
    ctx.quadraticCurveTo(22, -95, 21, -77);
    ctx.quadraticCurveTo(9, -86, -8, -82);
    ctx.closePath();
    const hg = ctx.createLinearGradient(-18, -96, 18, -76);
    hg.addColorStop(0, '#e76654'); hg.addColorStop(0.55, '#b73e36'); hg.addColorStop(1, '#742c29');
    ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.9; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -95); ctx.quadraticCurveTo(1, -94, 6, -93);
    ctx.lineTo(11, -80); ctx.quadraticCurveTo(4, -85, -1, -85); ctx.closePath();
    ctx.fillStyle = '#f2e6cd'; ctx.fill(); ctx.strokeStyle = 'rgba(50,32,23,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -90); ctx.quadraticCurveTo(-4, -94, 0, -94);
    ctx.strokeStyle = 'rgba(255,244,220,.42)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
    // facemask cage
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const yy = -76 + i * 5;
      ctx.beginPath(); ctx.moveTo(-27, yy); ctx.quadraticCurveTo(-20, yy + 3, -9, yy + 1); ctx.stroke();
    }
    ctx.strokeStyle = '#d7d5c7'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      const yy = -76 + i * 5;
      ctx.beginPath(); ctx.moveTo(-27, yy); ctx.quadraticCurveTo(-20, yy + 3, -9, yy + 1); ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(-25, -78); ctx.lineTo(-22, -63); ctx.stroke();
    ctx.strokeStyle = '#d7d5c7'; ctx.lineWidth = 2.1; ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*  Boss: Zombot mech                                                  */
  /* ------------------------------------------------------------------ */

  function drawMechLimb(ctx, pts, thick, fill, dark) {
    A.smoothStroke(ctx, pts, thick + 4.8, INK);
    A.smoothStroke(ctx, pts, thick, fill);
    A.smoothStroke(ctx, pts, Math.max(1.4, thick * 0.2), dark);
  }

  function drawBoss(ctx, t, o) {
    const bob = Math.sin(t * 1.9) * 1.8;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.3);
    bodyShadow(ctx, 52, 16);
    ctx.save();
    ctx.translate(0, bob);

    // tattered cape behind (right side)
    ctx.beginPath();
    ctx.moveTo(20, -82);
    ctx.quadraticCurveTo(44, -91, 58, -70);
    ctx.lineTo(48, -62);
    ctx.lineTo(55, -44);
    ctx.lineTo(43, -45);
    ctx.lineTo(46, -24);
    ctx.lineTo(32, -36);
    ctx.lineTo(20, -37);
    ctx.closePath();
    ctx.fillStyle = '#4b325d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(27, -76); ctx.quadraticCurveTo(42, -78, 49, -65);
    ctx.strokeStyle = 'rgba(160,116,187,.42)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(35, -56); ctx.lineTo(35, -40);
    ctx.strokeStyle = 'rgba(35,20,45,.5)'; ctx.lineWidth = 2; ctx.stroke();

    // back arm with buzzsaw
    drawMechLimb(ctx, [[26, -78], [43, -63], [43, -47]], 13, '#536255', '#2e3d34');
    A.fillEllipse(ctx, 40, -54, 8, 8, '#8c9b8d', INK, 2.8);
    A.fillEllipse(ctx, 40, -54, 3.4, 3.4, '#c7b155', INK, 1.6);
    // buzzsaw hand
    ctx.save();
    ctx.translate(43, -34);
    ctx.rotate(t * 3.0);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const rr = i % 2 === 0 ? 17 : 12.5;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#b8c2ba'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, 0, 0, 6, 6, '#d8513f', INK, 2);
    A.fillEllipse(ctx, -1.5, -1.8, 2, 2, 'rgba(255,238,207,.6)');
    ctx.restore();

    // back leg (right)
    ctx.save();
    ctx.translate(12, -31);
    A.rrPath(ctx, -7, 0, 21, 29, 7);
    ctx.fillStyle = '#4c5d50'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.stroke();
    A.fillEllipse(ctx, 12, -3, 19, 8, '#3a453b', INK, 3.2, 0.04);
    A.fillEllipse(ctx, 4, 12, 8, 8, '#77877a', INK, 2.4);
    A.fillEllipse(ctx, 4, 12, 3.2, 3.2, '#c9b358', INK, 1.4);
    ctx.restore();

    // front leg (left)
    ctx.save();
    ctx.translate(-23, -30);
    A.rrPath(ctx, -8, -1, 23, 31, 7);
    const lg = ctx.createLinearGradient(-8, 0, 15, 28);
    lg.addColorStop(0, '#6d7d6d'); lg.addColorStop(1, '#3a493f');
    ctx.fillStyle = lg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.stroke();
    A.fillEllipse(ctx, -3, -3, 23, 9, '#3b473d', INK, 3.3, -0.03);
    A.fillEllipse(ctx, -10, 10, 9, 9, '#7b8d7e', INK, 2.6);
    A.fillEllipse(ctx, -10, 10, 3.6, 3.6, '#d4bb5b', INK, 1.5);
    // mech knee piston
    A.smoothStroke(ctx, [[8, 2], [14, 15]], 5.5, INK);
    A.smoothStroke(ctx, [[8, 2], [14, 15]], 2.4, '#a7b3a4');
    ctx.restore();

    // torso
    ctx.beginPath();
    ctx.moveTo(-29, -32);
    ctx.bezierCurveTo(-39, -47, -40, -70, -28, -83);
    ctx.lineTo(20, -83);
    ctx.bezierCurveTo(37, -69, 36, -48, 26, -32);
    ctx.bezierCurveTo(10, -24, -11, -24, -29, -32);
    ctx.closePath();
    const tg = ctx.createLinearGradient(-35, -83, 30, -29);
    tg.addColorStop(0, '#87937c'); tg.addColorStop(0.35, '#5f705e'); tg.addColorStop(0.72, '#45564a'); tg.addColorStop(1, '#2d3b34');
    ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.1; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.clip();
    A.fillEllipse(ctx, -22, -72, 15, 10, 'rgba(232,239,207,.16)', null, 0, -0.5);
    A.fillEllipse(ctx, 25, -41, 24, 20, 'rgba(14,21,18,.25)');
    // chest armor seam
    ctx.beginPath(); ctx.moveTo(-27, -66); ctx.quadraticCurveTo(0, -73, 28, -65);
    ctx.moveTo(-28, -42); ctx.quadraticCurveTo(0, -49, 27, -41);
    ctx.strokeStyle = 'rgba(29,39,31,.6)'; ctx.lineWidth = 2.6; ctx.stroke();
    // hazard stripes on belly band
    ctx.save();
    A.rrPath(ctx, -26, -39, 53, 7.5, 3); ctx.clip();
    ctx.fillStyle = '#d8b94b'; ctx.fillRect(-28, -40, 58, 10);
    ctx.strokeStyle = 'rgba(43,38,23,.86)'; ctx.lineWidth = 5;
    for (let i = -5; i < 7; i++) {
      ctx.beginPath(); ctx.moveTo(-30 + i * 11, -39); ctx.lineTo(-20 + i * 11, -31); ctx.stroke();
    }
    ctx.restore();
    // rivets
    [[-22, -58], [22, -58], [-19, -77], [17, -77]].forEach(function (p) {
      A.fillEllipse(ctx, p[0], p[1], 2.2, 2.2, '#c5c29c', INK, 1.2);
    });
    // hazard plate bolts
    A.fillEllipse(ctx, -17, -35, 1.7, 1.7, '#d6c27f', INK, 0.8);
    A.fillEllipse(ctx, 18, -35, 1.7, 1.7, '#d6c27f', INK, 0.8);
    // purple corrupted energy
    A.glowDot(ctx, 1, -56, 24 + pulse * 7, 'rgba(192,120,255,.9)', 0.4 + pulse * 0.16);
    A.fillEllipse(ctx, 1, -56, 10.5, 10.5, '#7e50a6', INK, 3);
    A.fillEllipse(ctx, 1, -56, 6.8, 6.8, 'rgba(234,194,255,' + (0.72 + pulse * 0.28).toFixed(2) + ')');
    A.fillEllipse(ctx, -1.2, -58.2, 2.1, 2.1, 'rgba(255,255,255,.75)');
    ctx.strokeStyle = 'rgba(37,25,47,.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -59); ctx.lineTo(-10, -63); ctx.lineTo(-11, -58);
    ctx.moveTo(5, -53); ctx.lineTo(11, -48); ctx.lineTo(7, -45);
    ctx.moveTo(4, -61); ctx.lineTo(9, -67);
    ctx.stroke();
    ctx.restore();

    // front arm and claw
    drawMechLimb(ctx, [[-28, -76], [-45, -61], [-47, -45]], 15, '#657666', '#39483e');
    A.fillEllipse(ctx, -45, -61, 10, 10, '#7c8d7d', INK, 2.8);
    A.fillEllipse(ctx, -45, -61, 4, 4, '#cdb75b', INK, 1.6);
    // shoulder pauldron
    A.fillEllipse(ctx, -28, -80, 17, 12, '#7a8976', INK, 3.4, -0.25);
    A.fillEllipse(ctx, -28, -82, 8, 4.2, 'rgba(231,236,207,.25)', null, 0, -0.3);
    A.fillEllipse(ctx, -31, -82, 2.2, 2.2, '#d6c27f', INK, 1.3);
    // elbow rivet on torso arm
    A.fillEllipse(ctx, -14, -69, 2.8, 2.8, '#cdb657', INK, 1.3);
    // claw
    ctx.save();
    ctx.translate(-47, -43);
    A.fillEllipse(ctx, 0, 0, 11, 11, '#7e8f80', INK, 3.2);
    A.fillEllipse(ctx, -2.5, -2.5, 4.2, 3.4, 'rgba(244,246,217,.35)', null, 0, -0.4);
    A.fillEllipse(ctx, 0, 1, 4.2, 4.2, '#c9b24d', INK, 1.6);
    const clawOpen = 0.5 + 0.5 * Math.sin(t * 2.6);
    ctx.save();
    ctx.rotate(-0.35 - clawOpen * 0.15);
    A.poly(ctx, [[-3, -7], [-18, -15], [-22, -10], [-9, -2]], true);
    ctx.fillStyle = '#a5b2a7'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.35 + clawOpen * 0.15);
    A.poly(ctx, [[-3, 7], [-18, 15], [-22, 10], [-9, 2]], true);
    ctx.fillStyle = '#93a396'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.restore();
    ctx.restore();
    // front arm gold bolt
    A.fillEllipse(ctx, -35, -67, 2.4, 2.4, '#d8c35f', INK, 1.2);

    // neck collar
    A.rrPath(ctx, -18, -87, 36, 9, 4);
    ctx.fillStyle = '#6e7e70'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
    A.fillEllipse(ctx, -12, -82.5, 3, 3, '#cdb557', INK, 1.4);
    A.fillEllipse(ctx, 12, -82.5, 3, 3, '#cdb557', INK, 1.4);

    // antenna
    A.smoothStroke(ctx, [[-8, -103], [-13, -111], [-16, -120]], 4.5, INK);
    A.smoothStroke(ctx, [[-8, -103], [-13, -111], [-16, -120]], 2, '#a8b6a7');
    A.glowDot(ctx, -16, -122, 11, 'rgba(255,95,74,.9)', 0.55 + 0.4 * Math.sin(t * 4));
    A.fillEllipse(ctx, -16, -122, 3.8, 3.8, '#e65745', INK, 1.7);
    A.fillEllipse(ctx, -17.2, -123.3, 1.2, 1.2, '#ffe1b5');

    // glass dome / zombie pilot
    A.fillEllipse(ctx, 0, -97, 18, 16.5, 'rgba(124,203,211,.7)', INK, 3.3);
    // zombie head inside
    A.fillEllipse(ctx, -1, -96, 10.5, 10.5, '#9fc276', INK, 2.1);
    A.fillEllipse(ctx, -5, -99, 2.8, 3.3, '#f2edcf', INK, 1.1);
    A.fillEllipse(ctx, 3, -99, 2.8, 3.3, '#f2edcf', INK, 1.1);
    A.fillEllipse(ctx, -5.8, -99, 1.4, 1.7, '#1e1a12');
    A.fillEllipse(ctx, 2.2, -99, 1.4, 1.7, '#1e1a12');
    A.fillEllipse(ctx, -1, -90, 4.2, 2.6, '#3a2119', INK, 1.2);
    // brain cap
    A.fillEllipse(ctx, 0, -106, 7.5, 4.5, '#da7ca1', INK, 1.7, 0.1);
    A.smoothStroke(ctx, [[-5, -106], [-2, -109], [1, -106], [4, -108]], 1.3, 'rgba(115,47,73,.7)');
    // glass sheen + outline
    ctx.save();
    A.ellipse(ctx, 0, -97, 18, 16.5); ctx.clip();
    A.fillEllipse(ctx, -9, -106, 4.6, 9, 'rgba(255,255,255,.42)', null, 0, 0.45);
    A.fillEllipse(ctx, 11, -92, 10, 12, 'rgba(18,68,80,.2)');
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, -97, 17, Math.PI * 1.08, Math.PI * 1.65);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();

    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*  Dispatcher                                                         */
  /* ------------------------------------------------------------------ */

  A.drawEnemy = function (ctx, type, x, y, t, state) {
    const cfg = D.ENEMIES[type];
    if (!cfg) return;
    const o = state || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(cfg.scale, cfg.scale);
    if (type === 'boss') {
      drawBoss(ctx, t, o);
    } else if (type === 'balloon') {
      drawBalloon(ctx, t, o);
    } else if (type === 'allstar') {
      drawAllstar(ctx, t, o);
    } else {
      const baseOpts = {
        walk: o.walk, phase: o.phase || 0, speed: type === 'runner' ? 8.2 : 5.2
      };
      if (type === 'cone') {
        baseOpts.cloth = '#775c42'; baseOpts.clothDark = '#513a28';
        drawZombieBase(ctx, t, baseOpts);
        drawConeHat(ctx, t);
      } else if (type === 'bucket') {
        baseOpts.cloth = '#5c6a6a'; baseOpts.clothDark = '#3b4749'; baseOpts.pants = '#4f4f5f'; baseOpts.pantsDark = '#363646';
        drawZombieBase(ctx, t, baseOpts);
        drawBucket(ctx);
      } else if (type === 'runner') {
        baseOpts.cloth = '#be5a3e'; baseOpts.clothDark = '#8c3e2d'; baseOpts.pants = '#3c506c'; baseOpts.pantsDark = '#2a3a50';
        baseOpts.shirt = '#e8d6a9'; baseOpts.strideMul = 1.35;
        drawZombieBase(ctx, t, baseOpts);
        // sweat droplets
        for (let i = 0; i < 2; i++) {
          const sx = 22 + i * 8 + Math.sin(t * 6 + i * 2) * 3;
          const sy = -82 + i * 13 - ((t * 20 + i * 10) % 14);
          A.fillEllipse(ctx, sx, sy, 2.2, 3.2, 'rgba(185,236,246,.82)', INK, 1.2, 0.4);
        }
      } else if (type === 'imp') {
        baseOpts.cloth = '#5f497a'; baseOpts.clothDark = '#412f59'; baseOpts.pants = '#3e3a4e'; baseOpts.pantsDark = '#2b2837';
        baseOpts.strideMul = 1.2; baseOpts.hair = '#2e3e27';
        drawZombieBase(ctx, t, baseOpts);
        // little horns / pointed ears
        A.poly(ctx, [[-14, -88], [-19, -98], [-9, -90]], true);
        ctx.fillStyle = '#b2cb82'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.join = 'round'; ctx.stroke();
        A.poly(ctx, [[9, -88], [14, -99], [4, -90]], true);
        ctx.fill();
      } else {
        drawZombieBase(ctx, t, baseOpts);
      }
    }
    ctx.restore();
  };
})();
