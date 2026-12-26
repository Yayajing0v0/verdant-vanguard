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
  /*  v1.4: Slime / Slimelet — soft, bouncy jelly zombies                */
  /* ------------------------------------------------------------------ */

  function enemyWalkOf(o) {
    const w = o.walk == null ? 1 : Number(o.walk);
    return isFinite(w) ? A.clamp(w, 0, 1.5) : 1;
  }

  function slimeSquashOf(o) {
    const q = Number(o.squash);
    return isFinite(q) ? A.clamp(q, -0.5, 1.2) : 0;
  }

  function drawJellyBubble(ctx, x, y, rx, ry, rot, fill, lw) {
    A.fillEllipse(ctx, x, y, rx, ry, fill || 'rgba(214,255,214,.9)', INK, lw || 2.1, rot || 0);
    A.fillEllipse(ctx, x - rx * 0.3, y - ry * 0.34, rx * 0.32, ry * 0.26, 'rgba(255,255,242,.95)', null, 0, rot || 0);
  }

  function drawJellyEyeCross(ctx, x, y, r) {
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
    ctx.stroke();
    ctx.restore();
  }

  function drawSlime(ctx, t, o) {
    const walk = enemyWalkOf(o);
    const phase = Number(o.phase) || 0;
    const stun = !!o.stun;
    const sq = slimeSquashOf(o);
    const beat = t * 3.2 + phase;
    const wob = stun ? 0 : Math.sin(beat) * (0.25 + 0.75 * walk);
    const scaleX = 1 + wob * 0.022 + sq * 0.12;
    const scaleY = 1 - wob * 0.028 - sq * 0.16;

    if (o.icon) {
      // paintEnemyIcon centres on 0.57w and scales by cfg.top; compact the wide
      // jelly a touch so the drifting bubbles are not cropped by the icon frame.
      ctx.save();
      ctx.translate(-3.4, 0);
      ctx.scale(0.88, 0.88);
    }

    bodyShadow(ctx, 32, 6.2);

    // squash & stretch around the puddle so the base stays planted on y = 0
    ctx.save();
    ctx.scale(scaleX, scaleY);

    // --- puddle skirt hugging the ground ---
    ctx.beginPath();
    ctx.moveTo(-30.5, -5.8);
    ctx.bezierCurveTo(-36, -3.8, -33.5, -0.9, -26.5, -0.5);
    ctx.bezierCurveTo(-21, -0.2, -18, -2.2, -12.5, -1.1);
    ctx.bezierCurveTo(-7, 0, -2, -0.8, 2.5, -1.4);
    ctx.bezierCurveTo(8, -2.2, 11, -0.7, 17, -0.7);
    ctx.bezierCurveTo(25, -0.7, 35, -1.6, 34, -4.9);
    ctx.bezierCurveTo(27, -9.6, -24, -9.8, -30.5, -5.8);
    ctx.closePath();
    let g = ctx.createLinearGradient(-20, -8, 18, 5);
    g.addColorStop(0, '#48cbaa');
    g.addColorStop(0.5, '#22a596');
    g.addColorStop(1, '#11736f');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, -19.5, -3.6, 8, 1.5, 'rgba(226,255,202,.36)', null, 0, -0.08);
    A.fillEllipse(ctx, 21, -1.2, 7, 1.3, 'rgba(8,66,66,.3)');

    // --- main gumdrop body ---
    ctx.beginPath();
    ctx.moveTo(-28, -5.5);
    ctx.bezierCurveTo(-33.5, -19, -31.5, -35, -22.5, -45.5);
    ctx.bezierCurveTo(-15.5, -54.5, -4, -58.4, 7, -56.8);
    ctx.bezierCurveTo(19.5, -55, 30, -42, 31.5, -27);
    ctx.bezierCurveTo(32.3, -17, 30, -9.5, 26.5, -5.6);
    ctx.bezierCurveTo(12, -2.2, -12, -2.0, -28, -5.5);
    ctx.closePath();
    g = ctx.createLinearGradient(-22, -58, 22, 2);
    g.addColorStop(0, '#d6ffb2');
    g.addColorStop(0.16, '#9af2b8');
    g.addColorStop(0.42, '#55dca8');
    g.addColorStop(0.7, '#28b498');
    g.addColorStop(1, '#127c79');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();

    // inner jelly details, clipped to the body
    ctx.save();
    ctx.clip();
    A.fillEllipse(ctx, 2, 1, 32, 9, 'rgba(8,68,68,.44)');
    A.fillEllipse(ctx, 28, -27, 9, 21, 'rgba(8,76,76,.28)', null, 0, 0.1);
    A.fillEllipse(ctx, -18, -8, 15, 7, 'rgba(218,255,186,.28)', null, 0, -0.2);
    // glossy top-left highlight
    A.fillEllipse(ctx, -13.5, -40.5, 12.5, 6.2, 'rgba(252,255,228,.52)', null, 0, -0.55);
    A.fillEllipse(ctx, -19, -38.4, 4.6, 2.3, 'rgba(255,255,242,.88)', null, 0, -0.55);
    A.fillEllipse(ctx, -3, -48.6, 2.6, 1.4, 'rgba(255,255,238,.72)', null, 0, -0.3);
    // translucent inner pocket
    const core = ctx.createRadialGradient(1, -27, 2, 1, -27, 20);
    core.addColorStop(0, 'rgba(13,105,96,.34)');
    core.addColorStop(0.72, 'rgba(22,128,112,.16)');
    core.addColorStop(1, 'rgba(22,128,112,0)');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.ellipse(1, -27, 20, 16, -0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1, -27, 20, 16, -0.1, 0.35, 1.35);
    ctx.strokeStyle = 'rgba(226,255,200,.32)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.stroke();
    // a little bone suspended inside the jelly
    ctx.save();
    ctx.translate(16.8, -23.4);
    ctx.rotate(0.95);
    ctx.globalAlpha = 0.9;
    A.rrPath(ctx, -6.5, -1.8, 13, 3.6, 1.8);
    ctx.fillStyle = '#f3e6bd'; ctx.fill();
    ctx.strokeStyle = 'rgba(56,44,30,.82)'; ctx.lineWidth = 1.5; ctx.stroke();
    [[-6.5, -2.4], [-6.5, 2.4], [6.5, -2.4], [6.5, 2.4]].forEach(function (p) {
      A.fillEllipse(ctx, p[0], p[1], 2.6, 2.4, '#f7ecc8', 'rgba(56,44,30,.82)', 1.4);
    });
    A.fillEllipse(ctx, -2.6, -1.2, 2.4, 0.8, 'rgba(255,255,236,.75)', null, 0, -0.1);
    ctx.restore();
    // tiny air bubbles trapped in the gel
    [[18.5, -42, 2.6], [-2.5, -49, 1.8], [22, -13, 2.1], [-24, -16, 1.6]].forEach(function (b) {
      A.fillEllipse(ctx, b[0], b[1], b[2], b[2] * 0.94, 'rgba(238,255,214,.14)', 'rgba(244,255,226,.62)', 1.3);
      A.fillEllipse(ctx, b[0] - b[2] * 0.32, b[1] - b[2] * 0.34, b[2] * 0.32, b[2] * 0.24, 'rgba(255,255,244,.85)');
    });
    ctx.restore();

    // stitched seam up the right flank
    ctx.strokeStyle = 'rgba(23,82,74,.8)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10.5, -48.8); ctx.quadraticCurveTo(17.5, -45.6, 22.5, -40.2); ctx.stroke();
    ctx.lineWidth = 1.6;
    [[15.2, -48.0, 12.7, -44.4], [18.8, -45.3, 16.3, -41.7], [22.0, -43.0, 19.5, -39.4]].forEach(function (s) {
      ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
    });

    // gooey drips sliding down both flanks into the puddle
    [[-29.8, -19.2, 3.3, 5.4, -0.08, '#79ecc0', '#20a89b'], [30.9, -14.2, 2.9, 4.6, 0.06, '#48d4b2', '#15887f']].forEach(function (d) {
      ctx.save();
      ctx.translate(d[0], d[1]);
      ctx.rotate(d[4]);
      ctx.beginPath();
      ctx.moveTo(0, -d[3]);
      ctx.bezierCurveTo(d[2] * 0.7, -d[3] * 0.45, d[2], -d[3] * 0.15, d[2], d[3] * 0.28);
      ctx.bezierCurveTo(d[2], d[3] * 0.82, d[2] * 0.55, d[3], 0, d[3]);
      ctx.bezierCurveTo(-d[2] * 0.55, d[3], -d[2], d[3] * 0.82, -d[2], d[3] * 0.28);
      ctx.bezierCurveTo(-d[2], -d[3] * 0.15, -d[2] * 0.7, -d[3] * 0.45, 0, -d[3]);
      ctx.closePath();
      const dg = ctx.createLinearGradient(-d[2], -d[3], d[2], d[3]);
      dg.addColorStop(0, d[5]); dg.addColorStop(1, d[6]);
      ctx.fillStyle = dg; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.7; ctx.lineJoin = 'round'; ctx.stroke();
      A.fillEllipse(ctx, -d[2] * 0.3, d[3] * 0.25, d[2] * 0.34, d[3] * 0.26, 'rgba(255,255,238,.8)', null, 0, -0.4);
      ctx.restore();
    });

    // --- derpy zombie face ---
    // big left eye
    A.fillEllipse(ctx, -13.8, -33.2, 7.6, 8.6, '#fff7da', INK, 2.9);
    ctx.save();
    A.ellipse(ctx, -13.8, -33.2, 7.6, 8.6); ctx.clip();
    A.fillEllipse(ctx, -15.8, -30.2, 4.2, 3.2, 'rgba(196,108,86,.28)', null, 0, -0.3);
    if (!stun) {
      A.fillEllipse(ctx, -13.0, -31.8, 4.5, 5.2, '#3d7f6c');
      A.fillEllipse(ctx, -13.0, -31.8, 3.6, 4.2, '#241d16');
      A.fillEllipse(ctx, -14.5, -33.6, 1.5, 1.7, '#fffbe6');
      A.fillEllipse(ctx, -11.7, -29.7, 0.7, 0.8, 'rgba(255,251,230,.82)');
    }
    ctx.restore();
    if (stun) drawJellyEyeCross(ctx, -13.6, -33.0, 3.8);

    // half-lidded right eye (sleepy and a little cross-eyed)
    A.fillEllipse(ctx, 2.2, -31.8, 6.6, 7.4, '#fff7da', INK, 2.8);
    ctx.save();
    A.ellipse(ctx, 2.2, -31.8, 6.6, 7.4); ctx.clip();
    A.fillEllipse(ctx, 0.2, -28.8, 3.6, 2.8, 'rgba(196,108,86,.26)', null, 0, -0.3);
    if (!stun) {
      A.fillEllipse(ctx, 1.8, -29.8, 3.4, 3.7, '#3d7f6c');
      A.fillEllipse(ctx, 1.8, -29.8, 2.6, 3.0, '#241d16');
      A.fillEllipse(ctx, 0.7, -31.0, 1.1, 1.2, '#fffbe6');
      // heavy droopy eyelid
      ctx.beginPath();
      ctx.moveTo(-6.2, -42); ctx.lineTo(10.6, -42); ctx.lineTo(10.6, -32.6);
      ctx.quadraticCurveTo(2.2, -28.2, -6.2, -33.0);
      ctx.closePath();
      ctx.fillStyle = '#5cdca8'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-4.4, -32.6); ctx.quadraticCurveTo(2.2, -28.8, 8.6, -32.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1.0, -35.8); ctx.quadraticCurveTo(2.4, -37.4, 5.8, -35.9);
      ctx.strokeStyle = 'rgba(23,99,87,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.restore();
    if (stun) drawJellyEyeCross(ctx, 2.2, -31.8, 3.4);

    // lopsided brows
    ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-22.0, -43.6); ctx.quadraticCurveTo(-15.4, -47.0, -8.0, -45.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4.4, -43.6); ctx.quadraticCurveTo(2.6, -44.8, 9.6, -41.0); ctx.stroke();

    // gap-toothed open grin
    ctx.save();
    ctx.translate(-5.2, -17.2);
    ctx.rotate(-0.06);
    ctx.beginPath();
    ctx.moveTo(-10.5, -2.4);
    ctx.quadraticCurveTo(-1.0, 2.6, 10.6, -2.8);
    ctx.quadraticCurveTo(8.6, 7.0, 0.4, 7.6);
    ctx.quadraticCurveTo(-7.4, 7.2, -10.5, -2.4);
    ctx.closePath();
    ctx.fillStyle = '#3a211b'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.clip();
    A.fillEllipse(ctx, 1.0, 6.4, 6.2, 3.4, '#d9776c');
    A.fillEllipse(ctx, 0.0, 5.4, 3.2, 1.2, 'rgba(255,205,190,.5)');
    // buck teeth hanging from the top lip
    A.rrPath(ctx, -5.6, -3.4, 4.2, 5.6, 1.3);
    ctx.fillStyle = '#f7edc8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    A.rrPath(ctx, -0.4, -2.4, 4.0, 4.8, 1.2);
    ctx.fillStyle = '#f7edc8'; ctx.fill(); ctx.stroke();
    // one crooked little fang on the right
    A.poly(ctx, [[7.6, -3.0], [10.2, -2.4], [8.6, 3.6]], true);
    ctx.fillStyle = '#f7edc8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.restore();
    ctx.restore();

    // blush + warts + a drool bead when stunned
    A.fillEllipse(ctx, -22.4, -22.0, 4.2, 2.6, 'rgba(255,142,104,.42)', null, 0, -0.25);
    A.fillEllipse(ctx, 10.8, -20.4, 3.6, 2.2, 'rgba(255,142,104,.42)', null, 0, 0.2);
    A.fillEllipse(ctx, -21.8, -46.2, 2.2, 1.8, '#c9f7a4', INK, 1.5, -0.3);
    A.fillEllipse(ctx, -22.5, -46.7, 0.8, 0.6, 'rgba(255,255,238,.8)');
    A.fillEllipse(ctx, 16.2, -44.4, 1.8, 1.5, '#b9ee9d', INK, 1.4, 0.2);
    if (stun) {
      A.fillEllipse(ctx, 4.8, -10.0, 1.7, 2.8, 'rgba(186,246,214,.9)', INK, 1.4);
      A.fillEllipse(ctx, 4.3, -10.8, 0.6, 0.8, 'rgba(255,255,244,.9)');
    }

    ctx.restore(); // squash / stretch

    // drifting jelly bubbles (topmost decoration, y ~ -62)
    const drop = sq * 5;
    const b1x = 10.5 + Math.sin(t * 1.7 + phase) * 0.9;
    const b1y = -56.4 + Math.sin(t * 2.3 + phase + 0.6) * 0.85 + drop;
    drawJellyBubble(ctx, b1x, b1y, 3.5, 3.7, 0.2, 'rgba(202,255,214,.92)', 2.1);
    const b2x = -14.8 + Math.sin(t * 1.4 + phase + 1.2) * 0.8;
    const b2y = -55.0 + Math.sin(t * 2.0 + phase + 1.9) * 0.8 + drop;
    drawJellyBubble(ctx, b2x, b2y, 2.1, 2.2, -0.2, 'rgba(202,255,214,.92)', 1.8);
    const b3x = 25.6 + Math.sin(t * 1.8 + phase + 2.4) * 0.7;
    const b3y = -47.8 + Math.sin(t * 2.5 + phase + 0.3) * 1.0 + drop;
    drawJellyBubble(ctx, b3x, b3y, 2.4, 2.6, 0.3, 'rgba(202,255,214,.92)', 1.9);

    if (o.icon) ctx.restore();
  }

  function drawSlimelet(ctx, t, o) {
    const walk = enemyWalkOf(o);
    const phase = Number(o.phase) || 0;
    const stun = !!o.stun;
    const sq = slimeSquashOf(o);
    const icon = !!o.icon;
    const beat = t * 5.4 + phase;
    const wob = stun ? 0 : Math.sin(beat) * (0.3 + 0.7 * walk);
    const wave = stun ? 0 : Math.sin(beat + 1.1) * (0.4 + 0.6 * walk);
    const scaleX = 1 + wob * 0.05 + sq * 0.12;
    const scaleY = 1 - wob * 0.06 - sq * 0.16;
    const tiltAng = stun ? -0.1 : Math.sin(beat * 0.5 + 0.4) * 0.055 * walk;

    if (icon) {
      // paintEnemyIcon centres on 0.57w and scales by cfg.top; the wide, arms-out
      // little guy gets compacted a bit so both waving hands stay inside the icon.
      ctx.save();
      ctx.translate(-3.3, 0);
      ctx.scale(0.72, 0.94);
    }

    bodyShadow(ctx, 24.5, 4.8);

    // Shift + lightly compress the whole pose so the lowest puddle pixel sits on
    // y ~ 0 and the highest fizz bubble reaches about y = -38.
    ctx.save();
    ctx.translate(0, -2.1);
    ctx.rotate(tiltAng);
    ctx.scale(scaleX * 0.96, scaleY * 0.94);

    // stubby waving nub arms behind the body
    const tipL = [-24.2 - wave * 0.4, -24.6 - wave * 1.8 + (stun ? 3.5 : 0)];
    const tipR = [24.8 + wave * 0.4, -25.4 + wave * 1.8 + (stun ? 3.5 : 0)];
    [[[-14.2, -16.5], [-21.2, -19.8], tipL], [[14.6, -17.0], [22.0, -20.6], tipR]].forEach(function (arm, i) {
      A.smoothStroke(ctx, arm, 9.2, INK);
      A.smoothStroke(ctx, arm, 5.0, i ? '#7ce98b' : '#5fdf90');
      A.smoothStroke(ctx, [[arm[0][0], arm[0][1] - 1.2], [arm[1][0], arm[1][1] - 1.3], [arm[2][0] - 0.8, arm[2][1] - 0.8]], 1.5, 'rgba(240,255,200,.6)');
      A.fillEllipse(ctx, arm[2][0], arm[2][1], 3.5, 3.4, i ? '#7ce98b' : '#5fdf90', INK, 2.4);
      A.fillEllipse(ctx, arm[2][0] - 1.0, arm[2][1] - 1.1, 1.2, 1.0, 'rgba(244,255,220,.85)');
    });

    // --- puddle skirt ---
    ctx.beginPath();
    ctx.moveTo(-19.5, -5.2);
    ctx.bezierCurveTo(-24, -3.4, -22, -0.2, -16.5, 0.2);
    ctx.bezierCurveTo(-12, 0.5, -10, -1.4, -6, -0.4);
    ctx.bezierCurveTo(-2, 0.5, 2, -0.2, 5, -0.6);
    ctx.bezierCurveTo(8.5, -1.1, 11, 0.5, 15, 0.4);
    ctx.bezierCurveTo(21, 0.3, 25, -0.6, 24, -4.4);
    ctx.bezierCurveTo(18, -7.8, -15, -8.4, -19.5, -5.2);
    ctx.closePath();
    let g = ctx.createLinearGradient(-16, -8, 14, 4);
    g.addColorStop(0, '#6fe28f'); g.addColorStop(0.55, '#2fbe8f'); g.addColorStop(1, '#12857f');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.1; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, -11.5, -3.4, 6, 1.3, 'rgba(240,255,206,.38)', null, 0, -0.06);

    // --- round little lime-teal gumdrop ---
    ctx.beginPath();
    ctx.moveTo(-18.8, -4.5);
    ctx.bezierCurveTo(-22.4, -11.5, -21.4, -22.5, -14.2, -28.2);
    ctx.bezierCurveTo(-8.4, -32.8, 2.2, -33.6, 9.2, -30.4);
    ctx.bezierCurveTo(17.2, -26.6, 21.4, -18.6, 20.6, -11.2);
    ctx.bezierCurveTo(20.1, -7.2, 18.2, -4.4, 15.4, -3.2);
    ctx.bezierCurveTo(8.5, -0.8, -9, -0.8, -18.8, -4.5);
    ctx.closePath();
    g = ctx.createLinearGradient(-18, -33, 14, 2);
    g.addColorStop(0, '#f2ffb2');
    g.addColorStop(0.2, '#d3fb8e');
    g.addColorStop(0.45, '#8eef8d');
    g.addColorStop(0.7, '#43d596');
    g.addColorStop(1, '#179386');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();

    ctx.save();
    ctx.clip();
    A.fillEllipse(ctx, 1, 0, 22, 6.5, 'rgba(8,76,68,.38)');
    A.fillEllipse(ctx, 19, -12, 6, 14, 'rgba(10,86,76,.24)', null, 0, 0.05);
    A.fillEllipse(ctx, -7.5, -23.5, 8.8, 4.6, 'rgba(255,255,228,.58)', null, 0, -0.5);
    A.fillEllipse(ctx, -12.6, -22.3, 3.0, 1.6, 'rgba(255,255,244,.9)', null, 0, -0.5);
    A.fillEllipse(ctx, -2.2, -29.6, 1.9, 1.0, 'rgba(255,255,236,.78)', null, 0, -0.25);
    [[10.5, -13.5, 2.6], [15.2, -21.8, 1.7], [-2.2, -8.0, 1.5]].forEach(function (b) {
      A.fillEllipse(ctx, b[0], b[1], b[2], b[2] * 0.94, 'rgba(246,255,224,.12)', 'rgba(246,255,224,.58)', 1.2);
      A.fillEllipse(ctx, b[0] - b[2] * 0.3, b[1] - b[2] * 0.32, b[2] * 0.3, b[2] * 0.22, 'rgba(255,255,242,.85)');
    });
    ctx.restore();

    // tiny forehead stitches on the right flank
    ctx.strokeStyle = 'rgba(23,88,72,.8)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(9.2, -28.6); ctx.quadraticCurveTo(12.2, -27.2, 14.2, -24.8); ctx.stroke();
    ctx.lineWidth = 1.4;
    [[12.1, -28.9, 9.9, -26.1], [14.0, -27.4, 11.8, -24.6]].forEach(function (s) {
      ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke();
    });

    // --- big sparkly baby eyes ---
    A.fillEllipse(ctx, -7.8, -19.8, 5.8, 6.6, '#fffbe0', INK, 2.6);
    ctx.save();
    A.ellipse(ctx, -7.8, -19.8, 5.8, 6.6); ctx.clip();
    if (!stun) {
      A.fillEllipse(ctx, -6.9, -19.2, 4.3, 5.0, '#3f8f72');
      A.fillEllipse(ctx, -6.9, -19.2, 3.3, 3.9, '#231c16');
      A.fillEllipse(ctx, -8.2, -20.8, 1.4, 1.6, '#fffbe6');
      A.fillEllipse(ctx, -5.6, -17.4, 0.7, 0.8, 'rgba(255,251,230,.85)');
      A.fillEllipse(ctx, -4.0, -16.6, 1.6, 1.1, 'rgba(150,224,190,.5)');
    } else {
      A.fillEllipse(ctx, -7.8, -17.6, 3.4, 2.2, 'rgba(196,108,86,.28)');
    }
    ctx.restore();
    if (stun) drawJellyEyeCross(ctx, -7.6, -19.8, 3.0);

    A.fillEllipse(ctx, 5.6, -20.4, 6.2, 6.8, '#fffbe0', INK, 2.6);
    ctx.save();
    A.ellipse(ctx, 5.6, -20.4, 6.2, 6.8); ctx.clip();
    if (!stun) {
      A.fillEllipse(ctx, 4.6, -19.8, 4.5, 5.2, '#3f8f72');
      A.fillEllipse(ctx, 4.6, -19.8, 3.5, 4.2, '#231c16');
      A.fillEllipse(ctx, 3.2, -21.6, 1.5, 1.7, '#fffbe6');
      A.fillEllipse(ctx, 6.0, -17.8, 0.7, 0.8, 'rgba(255,251,230,.85)');
      A.fillEllipse(ctx, 7.8, -17.0, 1.7, 1.1, 'rgba(150,224,190,.5)');
    } else {
      A.fillEllipse(ctx, 5.6, -18.2, 3.6, 2.3, 'rgba(196,108,86,.28)');
    }
    ctx.restore();
    if (stun) drawJellyEyeCross(ctx, 5.6, -20.4, 3.0);

    // excited little brows
    ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(-13.8, -27.6); ctx.quadraticCurveTo(-9.4, -29.8, -4.6, -28.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1.8, -29.0); ctx.quadraticCurveTo(7.4, -30.6, 11.8, -27.9); ctx.stroke();

    // tiny happy mouth with one baby fang
    ctx.save();
    ctx.translate(-0.4, -11.8);
    ctx.beginPath();
    ctx.moveTo(-5.2, -1.0);
    ctx.quadraticCurveTo(-0.6, 1.0, 5.4, -1.2);
    ctx.quadraticCurveTo(4.8, 5.4, 0.0, 5.8);
    ctx.quadraticCurveTo(-4.8, 5.4, -5.2, -1.0);
    ctx.closePath();
    ctx.fillStyle = '#3b221c'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.clip();
    A.fillEllipse(ctx, 0.2, 4.2, 3.4, 2.2, '#dd7d72');
    A.fillEllipse(ctx, -0.4, 3.6, 1.8, 0.8, 'rgba(255,205,190,.5)');
    A.poly(ctx, [[-4.8, -1.4], [-2.2, -0.6], [-3.7, 2.6]], true);
    ctx.fillStyle = '#f9efcf'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.0; ctx.stroke();
    ctx.restore();
    ctx.restore();

    // rosy cheeks, a pimple and a drool bead
    A.fillEllipse(ctx, -15.6, -13.0, 3.3, 2.1, 'rgba(255,145,106,.52)', null, 0, -0.15);
    A.fillEllipse(ctx, 13.0, -13.4, 3.1, 2.0, 'rgba(255,145,106,.52)', null, 0, 0.12);
    A.fillEllipse(ctx, -14.6, -27.2, 1.6, 1.4, '#b8f292', INK, 1.3, -0.2);
    A.fillEllipse(ctx, -15.1, -27.6, 0.6, 0.5, 'rgba(255,255,238,.85)');
    if (stun) {
      A.fillEllipse(ctx, 4.6, -5.6, 1.5, 2.5, 'rgba(190,248,204,.92)', INK, 1.3);
      A.fillEllipse(ctx, 4.2, -6.3, 0.5, 0.7, 'rgba(255,255,244,.9)');
    }

    ctx.restore(); // tilt / squash / small compression

    // floating fizz bubbles above (topmost decoration reaches y ~ -38)
    ctx.save();
    ctx.translate(0, -2.1);
    ctx.scale(0.96, 0.94);
    const drop = sq * 4;
    drawJellyBubble(ctx, 8.0 + Math.sin(t * 2.4 + phase) * 0.9, -33.1 + Math.sin(t * 3.0 + phase + 0.5) * 0.8 + drop, 2.9, 3.0, 0.3, 'rgba(226,255,184,.92)', 2.1);
    drawJellyBubble(ctx, -6.2 + Math.sin(t * 2.0 + phase + 1.4) * 0.8, -31.6 + Math.sin(t * 2.7 + phase + 1.0) * 0.7 + drop, 1.8, 1.9, -0.2, 'rgba(226,255,184,.92)', 1.8);
    drawJellyBubble(ctx, 19.8 + Math.sin(t * 2.2 + phase + 2.2) * 0.7, -27.0 + Math.sin(t * 2.8 + phase + 0.2) * 1.0 + drop, 2.1, 2.2, 0.4, 'rgba(226,255,184,.92)', 1.9);
    ctx.restore();

    if (icon) ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*  v1.4: Dancer — purple & gold disco king boss                       */
  /* ------------------------------------------------------------------ */

  function drawDiscoStar(ctx, x, y, r, color, rot, alpha, outline) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.36;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color || '#ffe27a';
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.stroke();
    }
    ctx.restore();
  }

  function drawDiscoNote(ctx, x, y, s, color, rot, pair) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const fill = color || '#ffe07a';
    ctx.fillStyle = fill; ctx.strokeStyle = INK; ctx.lineWidth = 1.9;
    if (pair) {
      // beamed pair of eighth notes; noteheads sit near (0, 0)
      ctx.beginPath();
      ctx.moveTo(-4.4, -13.4); ctx.lineTo(9.2, -16.2); ctx.lineTo(9.2, -11.6); ctx.lineTo(-4.4, -8.8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      A.rrPath(ctx, -5.4, -14.2, 2.6, 13.4, 1.2); ctx.fill(); ctx.stroke();
      A.rrPath(ctx, 7.6, -16.8, 2.6, 14.2, 1.2); ctx.fill(); ctx.stroke();
      A.fillEllipse(ctx, -7.6, 0.4, 4.4, 3.3, fill, INK, 2.0, -0.35);
      A.fillEllipse(ctx, 5.4, -2.6, 4.3, 3.2, fill, INK, 2.0, -0.35);
      A.fillEllipse(ctx, -9.0, -0.8, 1.4, 0.8, 'rgba(255,252,224,.75)', null, 0, -0.4);
    } else {
      // single eighth note with a curled flag
      ctx.beginPath();
      ctx.moveTo(1.0, -15.4);
      ctx.bezierCurveTo(8.6, -14.2, 10.6, -8.6, 5.2, -3.4);
      ctx.bezierCurveTo(7.2, -8.2, 5.8, -11.0, 1.0, -10.6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      A.rrPath(ctx, 0.0, -15.8, 2.8, 15.4, 1.3); ctx.fill(); ctx.stroke();
      A.fillEllipse(ctx, -2.2, 0.6, 4.6, 3.4, fill, INK, 2.0, -0.35);
      A.fillEllipse(ctx, -3.8, -0.6, 1.5, 0.8, 'rgba(255,252,224,.75)', null, 0, -0.4);
    }
    ctx.restore();
  }

  function drawDancerBoot(ctx, ax, ay, ang) {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang || 0);
    // chunky gold platform sole (bottom edge sits at local y = +14.4)
    A.rrPath(ctx, -23.5, 8.0, 34.0, 6.4, 3.1);
    let g = ctx.createLinearGradient(0, 8, 0, 14.4);
    g.addColorStop(0, '#ffe693'); g.addColorStop(0.5, '#f2bf4c'); g.addColorStop(1, '#b67c26');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.0; ctx.lineJoin = 'round'; ctx.stroke();
    // sole grooves
    ctx.strokeStyle = 'rgba(92,58,24,.62)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-17 + i * 9, 10.2); ctx.lineTo(-16 + i * 9, 13.2); ctx.stroke();
    }
    // cream leather upper with an upturned toe
    ctx.beginPath();
    ctx.moveTo(-8.5, -4.0);
    ctx.lineTo(8.8, -4.0);
    ctx.bezierCurveTo(12.0, 0.5, 11.8, 6.0, 8.6, 8.8);
    ctx.lineTo(-15.5, 8.8);
    ctx.bezierCurveTo(-23.0, 8.6, -24.8, 4.0, -17.6, 1.8);
    ctx.bezierCurveTo(-13.2, 0.5, -10.6, -1.4, -8.5, -4.0);
    ctx.closePath();
    g = ctx.createLinearGradient(-18, -5, 8, 10);
    g.addColorStop(0, '#fffaea'); g.addColorStop(0.55, '#eadfc2'); g.addColorStop(1, '#b7a689');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.0; ctx.lineJoin = 'round'; ctx.stroke();
    // toe-cap highlight + gold star badge
    A.fillEllipse(ctx, 5.8, 2.6, 2.6, 4.6, 'rgba(255,255,242,.42)', null, 0, 0.1);
    drawDiscoStar(ctx, -7.6, 3.4, 3.4, '#f5c650', -0.15, 1, 'rgba(66,49,35,.7)');
    // gold cuff band
    A.rrPath(ctx, -9.4, -4.8, 18.8, 4.4, 2.2);
    g = ctx.createLinearGradient(-9, -5, 9, 0);
    g.addColorStop(0, '#ffe98f'); g.addColorStop(0.55, '#f1bf4a'); g.addColorStop(1, '#b87e28');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    // sole top highlight and a purple stud
    ctx.beginPath(); ctx.moveTo(-19.5, 9.4); ctx.lineTo(8.0, 9.4);
    ctx.strokeStyle = 'rgba(255,248,214,.65)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.stroke();
    A.fillEllipse(ctx, -14.2, 5.6, 1.5, 1.5, '#9b63d2', INK, 1.0);
    ctx.restore();
  }

  function drawDancerLeg(ctx, hip, knee, ankle, bootAng, back) {
    const base = back ? '#5a338c' : '#7643ae';
    const deep = back ? '#3d2264' : '#4d2a7d';
    const hi = back ? 'rgba(168,120,214,.42)' : 'rgba(203,160,240,.62)';
    // bell-bottom trouser leg
    A.smoothStroke(ctx, [hip, knee, ankle], 21.5, INK);
    A.smoothStroke(ctx, [hip, knee, ankle], 15.4, base);
    A.smoothStroke(ctx, [[hip[0] - 3.0, hip[1] - 0.6], [knee[0] - 3.4, knee[1] - 0.8], [ankle[0] - 3.0, ankle[1] - 0.2]], 3.0, hi);
    A.smoothStroke(ctx, [[hip[0] + 4.4, hip[1] + 1.0], [knee[0] + 4.4, knee[1] + 1.0], [ankle[0] + 3.8, ankle[1] + 0.8]], 2.6, deep);
    // flared bell-bottom cuff
    const dx = ankle[0] - knee[0], dy = ankle[1] - knee[1];
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l, uy = dy / l;
    const px = -uy, py = ux;
    const ex = ankle[0] + ux * 3.6, ey = ankle[1] + uy * 3.6;
    ctx.beginPath();
    ctx.moveTo(ankle[0] - ux * 4 + px * 8.0, ankle[1] - uy * 4 + py * 8.0);
    ctx.lineTo(ex + px * 11.6, ey + py * 11.6);
    ctx.quadraticCurveTo(ex + ux * 2.6, ey + uy * 2.6, ex - px * 11.6, ey - py * 11.6);
    ctx.lineTo(ankle[0] - ux * 4 - px * 8.0, ankle[1] - uy * 4 - py * 8.0);
    ctx.closePath();
    ctx.fillStyle = base; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.0; ctx.lineJoin = 'round'; ctx.stroke();
    // gold hem trim
    ctx.beginPath(); ctx.moveTo(ex + px * 9.6, ey + py * 9.6); ctx.lineTo(ex - px * 9.6, ey - py * 9.6);
    ctx.strokeStyle = '#f2c24c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = 'rgba(80,48,24,.55)'; ctx.lineWidth = 0.9; ctx.stroke();
    // platform boot
    drawDancerBoot(ctx, ankle[0], ankle[1], bootAng);
  }

  function drawDancerSleeve(ctx, shoulder, elbow, hand, back) {
    const base = back ? '#5c358f' : '#7c48b9';
    const hi = back ? 'rgba(166,116,214,.5)' : 'rgba(211,172,244,.66)';
    const deep = back ? '#39205e' : '#4a2876';
    A.smoothStroke(ctx, [shoulder, elbow, hand], 17.0, INK);
    A.smoothStroke(ctx, [shoulder, elbow, hand], 11.4, base);
    A.smoothStroke(ctx, [[shoulder[0] - 2.0, shoulder[1] - 2.4], [elbow[0] - 2.6, elbow[1] - 2.6], [hand[0] - 1.6, hand[1] - 2.0]], 3.0, hi);
    A.smoothStroke(ctx, [[shoulder[0] + 3.4, shoulder[1] + 1.2], [elbow[0] + 3.6, elbow[1] + 1.6], [hand[0] + 3.0, hand[1] + 1.4]], 2.4, deep);
    // a sequin star on the upper sleeve
    drawDiscoStar(ctx, (shoulder[0] + elbow[0]) / 2 - 1.0, (shoulder[1] + elbow[1]) / 2 - 1.6, 2.3, '#ffe27a', 0, 0.92, null);
    // gold cuff
    const dx = hand[0] - elbow[0], dy = hand[1] - elbow[1];
    const l = Math.hypot(dx, dy) || 1;
    const wx = hand[0] - (dx / l) * 6.4, wy = hand[1] - (dy / l) * 6.4;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(Math.atan2(dy, dx));
    A.rrPath(ctx, -4.0, -8.6, 8.0, 17.2, 3.4);
    const g = ctx.createLinearGradient(0, -8.6, 0, 8.6);
    g.addColorStop(0, '#ffe998'); g.addColorStop(0.5, '#f1c04b'); g.addColorStop(1, '#b77c27');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,249,214,.6)'; ctx.fillRect(-2.4, -6.4, 1.8, 8);
    ctx.restore();
  }

  function drawDancerHand(ctx, hand, elbow, mode) {
    const dx = hand[0] - elbow[0], dy = hand[1] - elbow[1];
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l, uy = dy / l;
    const ang = Math.atan2(dy, dx);
    const skin = '#b3ce87';
    // palm
    A.fillEllipse(ctx, hand[0], hand[1], 6.6, 5.9, skin, INK, 2.8, ang);
    A.fillEllipse(ctx, hand[0] - 1.6, hand[1] - 1.8, 2.6, 1.9, 'rgba(244,252,214,.5)', null, 0, ang - 0.4);
    A.fillEllipse(ctx, hand[0] + 2.4, hand[1] + 2.2, 3.4, 2.0, 'rgba(90,116,66,.35)', null, 0, ang);
    if (mode === 'point') {
      // one long index finger pointing up, three folded fingers below it
      const bx = hand[0] + ux * 4.2, by = hand[1] + uy * 4.2;
      const mx = bx + ux * 5.0 - uy * 0.7, my = by + uy * 5.0 + ux * 0.7;
      const ex = hand[0] + ux * 13.4 - uy * 1.0, ey = hand[1] + uy * 13.4 + ux * 1.0;
      A.smoothStroke(ctx, [[bx, by], [mx, my], [ex, ey]], 5.4, INK);
      A.smoothStroke(ctx, [[bx, by], [mx, my], [ex, ey]], 2.7, skin);
      A.fillEllipse(ctx, ex, ey, 2.0, 1.8, skin, INK, 1.4, ang);
      A.fillEllipse(ctx, hand[0] + ux * 1.8 - uy * 3.4, hand[1] + uy * 1.8 + ux * 3.4, 2.0, 1.6, '#c3da95', INK, 1.4, ang + 0.5);
      A.fillEllipse(ctx, hand[0] + ux * 1.8 + uy * 3.4, hand[1] + uy * 1.8 - ux * 3.4, 2.2, 1.7, '#aac780', INK, 1.4, ang - 0.5);
      A.fillEllipse(ctx, hand[0] - ux * 1.4 - uy * 3.2, hand[1] - uy * 1.4 + ux * 3.2, 2.0, 1.8, '#c3da95', INK, 1.4, ang + 0.2);
    } else if (mode === 'limp') {
      // slack fingers dangling down
      const fx = hand[0] - 1.4, fy = hand[1] + 4.0;
      A.smoothStroke(ctx, [[fx, fy], [fx - 1.0, fy + 4.6], [fx - 1.6, fy + 6.8]], 4.8, INK);
      A.smoothStroke(ctx, [[fx, fy], [fx - 1.0, fy + 4.6], [fx - 1.6, fy + 6.8]], 2.3, skin);
      A.smoothStroke(ctx, [[fx + 4.2, fy], [fx + 4.4, fy + 4.2], [fx + 4.2, fy + 6.2]], 4.6, INK);
      A.smoothStroke(ctx, [[fx + 4.2, fy], [fx + 4.4, fy + 4.2], [fx + 4.2, fy + 6.2]], 2.1, skin);
      A.fillEllipse(ctx, fx + 1.6, fy + 2.8, 4.0, 4.2, skin, INK, 2.0);
    } else {
      // three curled fingers wrapped around the microphone handle + thumb
      for (let i = -1; i <= 1; i++) {
        const ox = hand[0] + ux * (i * 2.9 + 0.5), oy = hand[1] + uy * (i * 2.9 + 0.5);
        A.fillEllipse(ctx, ox, oy, 2.1, 4.6, i === 0 ? '#c3da95' : '#b6d18a', INK, 1.7, ang);
        A.fillEllipse(ctx, ox - 0.5, oy - 1.2, 0.9, 1.4, 'rgba(250,255,224,.55)', null, 0, ang);
      }
      A.fillEllipse(ctx, hand[0] - uy * 4.6, hand[1] + ux * 4.6, 2.7, 2.1, skin, INK, 1.7, ang + 1.1);
    }
  }

  function drawDancerMic(ctx, gx, gy, handX, handY) {
    const dx = handX - gx, dy = handY - gy;
    const l = Math.hypot(dx, dy) || 1;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(Math.atan2(dy, dx));
    // dark purple handle (local +x points from the grille to the hand)
    A.rrPath(ctx, 4.6, -3.7, l + 4.2, 7.4, 3.3);
    let g = ctx.createLinearGradient(0, -4, 0, 4);
    g.addColorStop(0, '#7e6b90'); g.addColorStop(0.45, '#493a5c'); g.addColorStop(1, '#231b30');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
    // gold rings on the handle
    ctx.strokeStyle = '#eec14c'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(8.2, -3.3); ctx.lineTo(8.2, 3.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(l - 1.0, -3.3); ctx.lineTo(l - 1.0, 3.3); ctx.stroke();
    // gold mesh grille
    g = ctx.createRadialGradient(-2.6, -3.0, 1.0, 0, 0, 8.2);
    g.addColorStop(0, '#fff4bc'); g.addColorStop(0.45, '#f4c74f'); g.addColorStop(1, '#b97e28');
    A.fillEllipse(ctx, 0, 0, 7.6, 7.6, g, INK, 2.8);
    ctx.save();
    A.ellipse(ctx, 0, 0, 6.6, 6.6); ctx.clip();
    ctx.strokeStyle = 'rgba(95,60,22,.62)'; ctx.lineWidth = 1.3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.ellipse(i * 3.0, 0, 3.6, 7.2, 0, 0, TAU); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-7, -2.0); ctx.quadraticCurveTo(0, -0.4, 7, -2.0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, 2.4); ctx.quadraticCurveTo(0, 4.0, 7, 2.4); ctx.stroke();
    ctx.restore();
    // gold collar ring where the grille meets the handle
    ctx.beginPath(); ctx.ellipse(5.8, 0, 2.2, 5.2, 0, 0, TAU);
    ctx.fillStyle = '#e9bc4a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    // glint
    A.fillEllipse(ctx, -3.0, -3.4, 1.9, 1.3, 'rgba(255,255,240,.85)', null, 0, -0.5);
    ctx.restore();
  }

  // Head is drawn around its own centre (local origin); the caller positions and tilts it.
  function drawDancerHead(ctx, t, o) {
    const opt = o || {};
    const mouthMode = opt.mouth || 'smirk';
    const crownRot = opt.crownRot == null ? 0.09 : opt.crownRot;
    const glassesRot = opt.glassesRot || 0;
    const hair = '#3e2948', hairDeep = '#2b1b34';
    const skin = '#b0cb85', skinLight = '#d2e5a3', skinDark = '#839f63';

    // --- big funky afro (behind the face) ---
    const puffs = [
      [-14.6, -3.2, 8.4], [14.6, -3.7, 8.6], [0, -3.6, 11.0],
      [-8.7, -9.2, 5.8], [7.7, -9.6, 5.5],
      [-20.7, 3.0, 6.3], [20.2, 2.6, 6.7]
    ];
    puffs.forEach(function (p, i) {
      const pg = ctx.createRadialGradient(p[0] - p[2] * 0.35, p[1] - p[2] * 0.45, 1, p[0], p[1], p[2] * 1.2);
      pg.addColorStop(0, i % 2 ? '#553564' : '#4c2f5c');
      pg.addColorStop(0.62, hair);
      pg.addColorStop(1, hairDeep);
      A.fillEllipse(ctx, p[0], p[1], p[2], p[2] * 0.96, pg, INK, 3.1);
      // curly sheen
      ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2] - 2.6, p[2] * 0.96 - 2.6, 0, Math.PI * 1.05, Math.PI * 1.55);
      ctx.strokeStyle = 'rgba(161,115,196,.58)'; ctx.lineWidth = 2.1; ctx.lineCap = 'round'; ctx.stroke();
    });
    // gold glitter in the curls
    [[-18.0, -3.4, 1.5], [-8.2, -9.6, 1.4], [5.8, -10.0, 1.7], [16.0, -7.8, 1.4], [22.0, -0.4, 1.5], [-17.6, 4.0, 1.2], [11.6, -3.2, 1.2], [-2.8, -8.0, 1.3], [-14.8, 5.6, 1.1]].forEach(function (d, i) {
      A.fillEllipse(ctx, d[0], d[1], d[2], d[2], i % 3 === 0 ? '#ffe9a0' : '#f4c964', null, 0);
      A.fillEllipse(ctx, d[0] - 0.4, d[1] - 0.5, d[2] * 0.36, d[2] * 0.36, 'rgba(255,253,230,.8)');
    });

    // right ear + gold stud
    A.fillEllipse(ctx, 16.4, 1.6, 4.2, 5.4, skin, INK, 2.5, 0.12);
    A.fillEllipse(ctx, 16.8, 1.8, 1.9, 2.8, skinDark, null, 0, 0.12);
    A.fillEllipse(ctx, 15.4, 0.2, 1.6, 1.6, '#f4c74f', INK, 1.2);

    // --- face ---
    ctx.beginPath();
    ctx.ellipse(0, 0, 16.8, 17.6, 0, 0, TAU);
    const fg = ctx.createLinearGradient(-11, -15, 10, 17);
    fg.addColorStop(0, skinLight); fg.addColorStop(0.45, skin); fg.addColorStop(1, skinDark);
    ctx.fillStyle = fg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save();
    ctx.clip();
    A.fillEllipse(ctx, 10, 10.6, 14, 11, 'rgba(96,124,68,.55)');
    A.fillEllipse(ctx, -8.4, -11.6, 7.5, 4.2, 'rgba(240,250,208,.36)', null, 0, -0.4);
    A.fillEllipse(ctx, -13.4, 1.6, 3.2, 7.4, 'rgba(255,250,214,.16)', null, 0, 0.1);
    // shadow cast by the sunglasses
    A.fillEllipse(ctx, -1.2, 0.2, 15.6, 4.0, 'rgba(77,101,55,.32)');
    // tired cheek crease
    ctx.strokeStyle = 'rgba(93,121,68,.62)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-13.2, 5.4); ctx.quadraticCurveTo(-11.8, 7.8, -12.2, 10.2); ctx.stroke();
    ctx.restore();

    // sideburns
    A.fillEllipse(ctx, -15.4, 1.0, 3.0, 5.8, hair, INK, 2.1, 0.28);
    A.fillEllipse(ctx, 15.5, 0.8, 3.2, 6.0, hair, INK, 2.1, -0.28);

    // thick expressive brows above the shades
    ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 3.1;
    ctx.beginPath(); ctx.moveTo(-14.8, -10.2); ctx.quadraticCurveTo(-9.4, -12.4, -4.0, -10.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1.6, -10.6); ctx.quadraticCurveTo(7.2, -12.0, 13.2, -9.4); ctx.stroke();

    // nose (tucked behind the shades so the frames rest on it)
    A.fillEllipse(ctx, -1.4, 5.2, 3.7, 2.9, '#bdd78f', INK, 2.1);
    A.fillEllipse(ctx, -2.1, 4.4, 1.3, 0.8, 'rgba(248,255,220,.72)', null, 0, -0.3);
    A.fillEllipse(ctx, -3.1, 6.1, 0.9, 0.6, '#576f45');
    A.fillEllipse(ctx, -0.3, 6.1, 0.9, 0.6, '#576f45');

    // --- oversized black shades ---
    ctx.save();
    ctx.translate(0, -2.6);
    ctx.rotate(glassesRot);
    // temple arm reaching back to the ear
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10.6, -0.8); ctx.lineTo(18.4, -1.8); ctx.stroke();
    ctx.strokeStyle = '#eec14c'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(10.6, -0.8); ctx.lineTo(18.4, -1.8); ctx.stroke();
    [[-8.6, 0, 7.7, 6.0, -0.10], [5.3, 0.2, 7.5, 5.8, 0.08]].forEach(function (lens) {
      const lx = lens[0], ly = lens[1], rx = lens[2], ry = lens[3], rot = lens[4];
      const lg = ctx.createLinearGradient(lx - rx * 0.6, ly - ry, lx + rx * 0.6, ly + ry);
      lg.addColorStop(0, '#4a3c5d'); lg.addColorStop(0.42, '#241c31'); lg.addColorStop(1, '#120e19');
      A.fillEllipse(ctx, lx, ly, rx, ry, lg, INK, 3.0, rot);
      ctx.save();
      A.ellipse(ctx, lx, ly, rx - 0.8, ry - 0.8, rot); ctx.clip();
      // glossy diagonal reflection
      ctx.fillStyle = 'rgba(255,246,222,.56)';
      ctx.beginPath();
      ctx.moveTo(lx - rx * 0.72, ly - ry * 0.12);
      ctx.lineTo(lx - rx * 0.34, ly - ry * 1.0);
      ctx.lineTo(lx + rx * 0.02, ly - ry * 1.0);
      ctx.lineTo(lx - rx * 0.42, ly - ry * 0.06);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,222,.26)';
      ctx.beginPath();
      ctx.moveTo(lx - rx * 0.34, ly + ry * 0.44);
      ctx.lineTo(lx - rx * 0.06, ly - ry * 0.2);
      ctx.lineTo(lx + rx * 0.12, ly - ry * 0.2);
      ctx.lineTo(lx - rx * 0.2, ly + ry * 0.44);
      ctx.closePath(); ctx.fill();
      // warm gold rim glow along the lower edge
      ctx.beginPath(); ctx.ellipse(lx, ly, rx - 2.0, ry - 1.8, rot, 0.25, 1.15);
      ctx.strokeStyle = 'rgba(247,200,92,.55)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
    });
    // bridge and hinge
    ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3.2, -2.2); ctx.quadraticCurveTo(-1.6, -4.0, 0.0, -2.0); ctx.stroke();
    A.fillEllipse(ctx, 10.6, -0.8, 1.6, 1.6, '#f4c74f', INK, 1.1);
    ctx.restore();

    // --- mouth (clipped to the face so the grin never spills) ---
    ctx.save();
    A.ellipse(ctx, 0, 0, 16.6, 17.4); ctx.clip();
    if (mouthMode === 'stun') {
      A.fillEllipse(ctx, -0.8, 13.3, 4.4, 3.4, '#3a211b', INK, 2.3, -0.12);
      A.fillEllipse(ctx, -0.8, 14.7, 2.6, 1.5, '#d9736e');
      A.rrPath(ctx, -4.6, 9.0, 3.2, 2.4, 0.8);
      ctx.fillStyle = '#f8efd0'; ctx.fill(); ctx.strokeStyle = 'rgba(66,49,33,.72)'; ctx.lineWidth = 1.0; ctx.stroke();
    } else {
      const open = mouthMode === 'sing';
      ctx.save();
      ctx.translate(0.4, 10.0);
      ctx.rotate(open ? 0.04 : -0.03);
      ctx.beginPath();
      if (open) {
        ctx.moveTo(-11.0, 0.2);
        ctx.quadraticCurveTo(0.0, 2.4, 11.0, -0.6);
        ctx.quadraticCurveTo(9.4, 5.6, 0.8, 6.6);
        ctx.quadraticCurveTo(-8.2, 6.2, -11.0, 0.2);
      } else {
        ctx.moveTo(-10.6, 0.4);
        ctx.quadraticCurveTo(-0.6, 3.0, 10.8, -0.2);
        ctx.quadraticCurveTo(9.6, 5.6, 1.2, 6.4);
        ctx.quadraticCurveTo(-7.0, 6.4, -10.6, 0.4);
      }
      ctx.closePath();
      ctx.fillStyle = '#3a211b'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.save(); ctx.clip();
      A.fillEllipse(ctx, 1.8, open ? 5.9 : 5.4, 5.6, open ? 2.1 : 1.8, '#d9736e');
      A.fillEllipse(ctx, 0.6, open ? 5.1 : 4.8, 2.8, 0.9, 'rgba(255,205,190,.5)');
      // upper teeth band + one solid gold tooth
      A.rrPath(ctx, -7.6, -1.9, 14.4, 4.1, 1.5);
      ctx.fillStyle = '#f8efd0'; ctx.fill();
      ctx.strokeStyle = 'rgba(66,49,33,.72)'; ctx.lineWidth = 1.0; ctx.stroke();
      A.rrPath(ctx, -0.8, -1.9, 4.2, 4.6, 1.3);
      ctx.fillStyle = '#ffd35c'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.15; ctx.stroke();
      A.fillEllipse(ctx, 1.1, 0.0, 0.9, 1.1, 'rgba(255,250,214,.8)');
      ctx.beginPath(); ctx.moveTo(-3.4, -1.4); ctx.lineTo(-3.4, 1.8);
      ctx.strokeStyle = 'rgba(66,49,33,.6)'; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.restore();
      ctx.restore();
      // lip creases
      ctx.strokeStyle = 'rgba(70,94,52,.72)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12.6, 8.8); ctx.quadraticCurveTo(-11.8, 9.8, -10.6, 10.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12.2, 8.6); ctx.quadraticCurveTo(11.6, 9.6, 10.4, 10.2); ctx.stroke();
    }
    ctx.restore();

    // drool bead when stunned (outside the face clip so it hangs past the chin)
    if (mouthMode === 'stun') {
      A.fillEllipse(ctx, 4.4, 18.6, 2.0, 3.2, 'rgba(160,236,206,.92)', INK, 1.5);
      A.fillEllipse(ctx, 3.8, 17.4, 0.7, 0.9, 'rgba(255,255,246,.9)');
    }

    // cheek scar, wart
    ctx.strokeStyle = 'rgba(64,88,48,.75)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14.0, 5.6); ctx.lineTo(-11.6, 8.8); ctx.stroke();
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-14.2, 8.0); ctx.lineTo(-12.2, 6.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12.6, 9.6); ctx.lineTo(-10.6, 8.4); ctx.stroke();
    A.fillEllipse(ctx, 11.8, 7.2, 1.8, 1.5, '#90ad6c', INK, 1.3, 0.3);
    A.fillEllipse(ctx, 11.4, 6.7, 0.6, 0.5, 'rgba(240,250,208,.8)');

    // gold hoop earring
    ctx.beginPath(); ctx.arc(18.0, 7.4, 3.8, -0.35, Math.PI * 1.32);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#f5c74f'; ctx.lineWidth = 2.2; ctx.stroke();

    // twinkle on the right lens
    const tw = 0.55 + 0.45 * Math.sin(t * 5.0 + (opt.twinkle || 0));
    drawDiscoStar(ctx, 11.2, -8.8, 2.0 + tw * 1.6, '#fff6cc', 0.3, 0.45 + tw * 0.5, null);

    // --- tilted gold crown (topmost piece; tip reaches about local y = -26.4) ---
    ctx.save();
    ctx.translate(0.6, -16.4 + (opt.crownDy || 0));
    ctx.rotate(crownRot);
    ctx.beginPath();
    ctx.moveTo(-9.4, 0.6);
    ctx.lineTo(-10.0, -4.6);
    ctx.lineTo(-5.0, -1.6);
    ctx.lineTo(-0.8, -7.6);
    ctx.lineTo(3.4, -1.8);
    ctx.lineTo(8.6, -4.9);
    ctx.lineTo(9.6, 0.6);
    ctx.lineTo(9.6, 4.4);
    ctx.lineTo(-9.4, 4.4);
    ctx.closePath();
    const cg = ctx.createLinearGradient(-10, -8, 10, 5);
    cg.addColorStop(0, '#fff3b4'); cg.addColorStop(0.35, '#ffd866'); cg.addColorStop(0.72, '#eead3c'); cg.addColorStop(1, '#b4761f');
    ctx.fillStyle = cg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
    // highlight on the left spike
    ctx.beginPath(); ctx.moveTo(-8.4, -1.4); ctx.lineTo(-7.6, -3.2); ctx.lineTo(-6.0, -2.4);
    ctx.strokeStyle = 'rgba(255,251,214,.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.stroke();
    // band across the base
    A.rrPath(ctx, -10.0, 1.0, 20.0, 4.4, 2.2);
    const bg = ctx.createLinearGradient(0, 1, 0, 5.4);
    bg.addColorStop(0, '#ffe48a'); bg.addColorStop(0.55, '#eeb43e'); bg.addColorStop(1, '#b4761f');
    ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    // jewels on the band
    A.fillEllipse(ctx, 0.0, 3.2, 2.1, 2.1, '#d64963', INK, 1.4);
    A.fillEllipse(ctx, -0.7, 2.5, 0.6, 0.6, 'rgba(255,236,220,.9)');
    A.fillEllipse(ctx, -5.8, 3.2, 1.6, 1.6, '#3fa98f', INK, 1.2);
    A.fillEllipse(ctx, 5.8, 3.2, 1.6, 1.6, '#3fa98f', INK, 1.2);
    // little gold balls on each spike tip
    [[-10.0, -4.6, 1.6], [-0.8, -7.6, 1.8], [8.6, -4.9, 1.6]].forEach(function (b) {
      A.fillEllipse(ctx, b[0], b[1], b[2], b[2], '#ffe58e', INK, 1.7);
      A.fillEllipse(ctx, b[0] - 0.5, b[1] - 0.5, b[2] * 0.32, b[2] * 0.32, 'rgba(255,255,240,.9)');
    });
    ctx.restore();
  }

  function drawDancer(ctx, t, o) {
    const walk = enemyWalkOf(o);
    const phase = Number(o.phase) || 0;
    const stun = !!o.stun;
    const dance = !!o.dance && !stun;
    const icon = !!o.icon;
    const AY = -15.2;
    const beat = t * (dance ? 6.6 : stun ? 1.7 : 4.4) + phase;
    const s = Math.sin(beat);
    const P = {};

    if (stun) {
      P.bob = 0;
      P.tilt = -0.15 + Math.sin(t * 1.7 + phase) * 0.025;
      P.legF = { hip: [-10, -50], knee: [-17.5, -29.5], ankle: [-11.5, AY], boot: 0.0 };
      P.legB = { hip: [11, -50], knee: [17.5, -29.5], ankle: [12.5, AY], boot: 0.0 };
      P.armB = [[22.5, -84.5], [31.0, -72.0], [29.5, -58.0]];
      P.armF = [[-22.5, -84.5], [-33.0, -71.5], [-30.0, -58.0]];
      P.mic = [-33.5, -43.5];
      P.handBMode = 'limp'; P.handFMode = 'limp';
      P.head = [3.5, -101.3]; P.headTilt = -0.27; P.headDy = 0;
      P.headOpt = { mouth: 'stun', crownRot: 0.5, glassesRot: -0.16, crownDy: 1.0, twinkle: 1.0 };
    } else if (dance) {
      P.bob = (1 - Math.abs(s)) * 2.0;
      P.tilt = s * 0.085;
      P.legF = { hip: [-10, -50 + P.bob], knee: [-16.5 - s * 2.2, -30.5 + P.bob * 0.55], ankle: [-12.0, AY], boot: 0.0 };
      P.legB = { hip: [11, -50 + P.bob], knee: [27.0 + s * 2.4, -41.5 + P.bob * 0.45], ankle: [21.0 + s * 2.6, -27.5 + P.bob * 0.3 + s * 0.9], boot: 0.46 + s * 0.07 };
      P.armB = [[22.5, -84.5], [40.0 + s * 1.5, -92.0 - s * 1.5], [47.0 + s * 2.0, -102.0 - s * 2.2]];
      P.armF = [[-22.5, -84.5], [-41.0 - s * 1.6, -90.0 - s * 2.0], [-35.0 + s * 2.2, -101.0 - s * 2.0]];
      P.mic = [-30.5 + s * 2.6, -113.5 - s * 2.6];
      P.handBMode = 'point'; P.handFMode = 'grip';
      P.head = [1.0 + s * 2.2, -105.2]; P.headTilt = -0.1 + s * 0.1; P.headDy = 0;
      P.headOpt = { mouth: 'sing', crownRot: 0.08 + s * 0.03, glassesRot: s * 0.02, twinkle: 0.5 };
    } else {
      P.bob = Math.abs(Math.sin(beat)) * 1.1 * walk;
      P.tilt = s * 0.055 * (0.35 + 0.65 * walk) + 0.012;
      const stride = 0.2 + 0.8 * walk;
      const liftF = Math.max(0, s) * 5.0 * stride;
      const liftB = Math.max(0, -s) * 4.2 * stride;
      const ankF = [-9.5 - s * 12.5 * stride, AY - liftF];
      const ankB = [11.0 + s * 11.5 * stride, AY - liftB];
      P.legF = {
        hip: [-10, -50 + P.bob * 0.6],
        knee: [(-10 + ankF[0]) / 2 - 3.0 + s * 2.2, -31.5 - liftF * 0.42 + P.bob * 0.5],
        ankle: ankF,
        boot: liftF > 0.2 ? 0.17 * (liftF / 5.0) : 0.0
      };
      P.legB = {
        hip: [11, -50 + P.bob * 0.6],
        knee: [(11 + ankB[0]) / 2 + 3.0 + s * 2.2, -31.5 - liftB * 0.42 + P.bob * 0.5],
        ankle: ankB,
        boot: liftB > 0.2 ? -0.12 * (liftB / 4.2) : 0.0
      };
      P.armB = [[22.5, -84.5], [37.5 + s * 1.2, -76.5 + s * 1.8], [45.5 + s * 1.6, -90.0 - s * 2.8]];
      P.armF = [[-22.5, -84.5], [-37.5 + s * 1.4, -77.0 + s * 1.6], [-26.0 + s * 0.8, -84.6 + s * 1.2]];
      P.mic = [-14.6 + s * 0.8, -93.6 - s * 1.0];
      P.handBMode = 'point'; P.handFMode = 'grip';
      P.head = [1.0 + s * 1.6 * walk, -105.5]; P.headTilt = 0.02 + s * 0.075 * walk; P.headDy = Math.abs(s) * 0.5 * walk;
      P.headOpt = { mouth: 'smirk', crownRot: 0.1 + s * 0.025, glassesRot: 0, crownDy: 0, twinkle: phase };
    }

    bodyShadow(ctx, dance ? 45 : 42, 10.5);

    // --- golden disco aura (only while he stops to dance / summon) ---
    if (dance && !icon) {
      const pulse = 0.5 + 0.5 * Math.sin(beat);
      A.glowDot(ctx, 0, -62, 66, 'rgba(255,208,100,.95)', 0.2 + 0.1 * pulse);
      ctx.save();
      ctx.translate(0, -62);
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * TAU + t * 0.22;
        const a1 = a0 + TAU / 24;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * 32, Math.sin(a0) * 32);
        ctx.lineTo(Math.cos(a0) * 58, Math.sin(a0) * 58);
        ctx.lineTo(Math.cos(a1) * 58, Math.sin(a1) * 58);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? 'rgba(255,228,142,.14)' : 'rgba(255,247,200,.10)';
        ctx.fill();
      }
      A.ellipse(ctx, 0, 0, 49 + pulse * 2, 54 + pulse * 2);
      ctx.strokeStyle = 'rgba(255,228,140,.72)'; ctx.lineWidth = 3.2; ctx.stroke();
      A.ellipse(ctx, 0, 0, 55 + pulse * 2, 59 + pulse * 2);
      ctx.strokeStyle = 'rgba(255,238,176,.33)'; ctx.lineWidth = 1.8; ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = t * 1.1 + i * TAU / 8;
        drawDiscoStar(ctx, Math.cos(a) * 50, Math.sin(a) * 53, i % 2 ? 3.1 : 4.3, i % 3 === 0 ? '#fff6cf' : '#ffe07a', 0, 0.7 + 0.3 * Math.sin(t * 4 + i), null);
      }
      ctx.restore();
    }

    // --- legs (back leg first, bell-bottoms + platform boots) ---
    drawDancerLeg(ctx, P.legB.hip, P.legB.knee, P.legB.ankle, P.legB.boot, true);
    drawDancerLeg(ctx, P.legF.hip, P.legF.knee, P.legF.ankle, P.legF.boot, false);

    // --- upper body (rotates around the hips) ---
    ctx.save();
    ctx.translate(0, -50 + P.bob);
    ctx.rotate(P.tilt);
    ctx.translate(0, 50);

    // back arm, behind the jacket
    drawDancerSleeve(ctx, P.armB[0], P.armB[1], P.armB[2], true);
    drawDancerHand(ctx, P.armB[2], P.armB[1], P.handBMode);

    // purple sequined jacket
    ctx.beginPath();
    ctx.moveTo(-9.0, -95.5);
    ctx.bezierCurveTo(-19.0, -95.2, -27.0, -91.0, -29.0, -83.0);
    ctx.bezierCurveTo(-32.0, -74.0, -30.0, -64.0, -26.5, -57.0);
    ctx.bezierCurveTo(-29.0, -53.0, -31.0, -49.0, -33.0, -45.5);
    ctx.bezierCurveTo(-22.0, -42.4, -10.0, -43.6, 0.0, -44.6);
    ctx.bezierCurveTo(12.0, -43.2, 23.0, -42.6, 34.0, -46.2);
    ctx.bezierCurveTo(31.0, -50.0, 28.0, -54.0, 26.5, -58.0);
    ctx.bezierCurveTo(31.0, -67.0, 32.0, -78.0, 28.0, -87.0);
    ctx.bezierCurveTo(25.0, -93.0, 17.0, -95.5, 9.0, -95.5);
    ctx.closePath();
    const tg = ctx.createLinearGradient(-28, -92, 26, -46);
    tg.addColorStop(0, '#a066d8');
    tg.addColorStop(0.35, '#844dbf');
    tg.addColorStop(0.68, '#6938a4');
    tg.addColorStop(1, '#472672');
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.9; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save();
    ctx.clip();
    A.fillEllipse(ctx, -18.5, -78.0, 9.5, 16.0, 'rgba(219,178,252,.22)', null, 0, 0.25);
    A.fillEllipse(ctx, 22.0, -66.0, 13.0, 23.0, 'rgba(32,17,52,.36)');
    A.fillEllipse(ctx, 0.0, -49.0, 30.0, 8.0, 'rgba(28,15,48,.3)');
    // sequins: loose grid of tiny gold / lilac dabs
    for (let r = 0; r < 8; r++) {
      const yy = -90 + r * 5.8;
      for (let c = 0; c < 9; c++) {
        const xx = -30 + c * 7.4 + (r % 2) * 3.7;
        if ((r * 5 + c * 3) % 7 === 0) continue;
        const cc = (r * 3 + c * 5) % 4;
        const col = cc === 0 ? 'rgba(255,229,140,.86)' : cc === 1 ? 'rgba(240,214,255,.6)' : cc === 2 ? 'rgba(255,246,206,.46)' : 'rgba(48,24,82,.45)';
        A.fillEllipse(ctx, xx, yy + Math.sin(c * 1.7 + r * 0.9) * 0.8, 1.15, 0.95, col, null, 0, (r + c) * 0.6);
      }
    }
    // gold hem stripe
    A.smoothStroke(ctx, [[-33.5, -47.4], [-18.0, -45.6], [0.0, -46.7], [17.0, -45.4], [33.0, -47.9]], 2.8, '#f0c14c');
    A.smoothStroke(ctx, [[-33.5, -47.4], [-18.0, -45.6], [0.0, -46.7], [17.0, -45.4], [33.0, -47.9]], 1.0, 'rgba(255,244,196,.65)');
    // twinkling sequin stars
    [[-24.0, -72.0, 3.2, 0.0], [23.5, -76.5, 2.8, 1.7], [-14.0, -53.5, 2.6, 2.8], [18.5, -51.5, 3.0, 4.0], [-21.5, -86.0, 2.2, 5.1], [26.0, -85.0, 2.4, 0.9]].forEach(function (sp) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 3.2 + sp[3] + phase));
      drawDiscoStar(ctx, sp[0], sp[1], sp[2] * (0.7 + tw * 0.4), '#fff3b8', t * 0.6 + sp[3], tw, null);
    });
    ctx.restore();

    // gold belt with a star buckle
    A.rrPath(ctx, -27.5, -59.6, 55.0, 7.4, 3.2);
    const bg = ctx.createLinearGradient(0, -59.6, 0, -52.2);
    bg.addColorStop(0, '#ffe996'); bg.addColorStop(0.45, '#f3c64e'); bg.addColorStop(1, '#b87d27');
    ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
    A.fillEllipse(ctx, 0.6, -55.9, 5.8, 5.8, '#5a318f', INK, 2.4);
    drawDiscoStar(ctx, 0.6, -55.9, 4.2, '#ffe27a', 0, 1, 'rgba(66,45,22,.8)');
    A.fillEllipse(ctx, -19.0, -55.9, 1.9, 1.9, '#7a4c1e', INK, 1.1);
    A.fillEllipse(ctx, 19.6, -55.9, 1.9, 1.9, '#7a4c1e', INK, 1.1);

    // deep-V open chest (green zombie skin) under the gold lapels
    ctx.beginPath();
    ctx.moveTo(-8.6, -96.0);
    ctx.lineTo(9.6, -96.0);
    ctx.lineTo(5.4, -77.0);
    ctx.quadraticCurveTo(1.6, -69.0, -1.2, -69.0);
    ctx.quadraticCurveTo(-3.8, -72.0, -8.6, -96.0);
    ctx.closePath();
    const cg2 = ctx.createLinearGradient(-6, -95, 6, -70);
    cg2.addColorStop(0, '#c0d994'); cg2.addColorStop(0.55, '#a6c17d'); cg2.addColorStop(1, '#7f9d60');
    ctx.fillStyle = cg2; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
    // chest hair
    ctx.strokeStyle = '#4c3a28'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2.0, -90.0); ctx.quadraticCurveTo(0.2, -89.0, 1.6, -90.6);
    ctx.moveTo(0.8, -86.6); ctx.quadraticCurveTo(3.0, -85.8, 4.2, -87.4);
    ctx.stroke();
    // chunky gold chain + star medallion
    ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7.4, -93.2); ctx.quadraticCurveTo(-9.2, -80.0, 0.8, -74.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9.2, -93.2); ctx.quadraticCurveTo(11.2, -80.0, 2.4, -74.6); ctx.stroke();
    ctx.strokeStyle = '#f0c34e'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-7.4, -93.2); ctx.quadraticCurveTo(-9.2, -80.0, 0.8, -74.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9.2, -93.2); ctx.quadraticCurveTo(11.2, -80.0, 2.4, -74.6); ctx.stroke();
    A.fillEllipse(ctx, 1.6, -71.6, 7.4, 7.4, '#f3c64e', INK, 2.8);
    const mg = ctx.createRadialGradient(0.0, -73.4, 1.0, 1.6, -71.6, 7.6);
    mg.addColorStop(0, '#fff0ac'); mg.addColorStop(0.55, '#f4c750'); mg.addColorStop(1, '#b97e28');
    A.fillEllipse(ctx, 1.6, -71.6, 6.2, 6.2, mg, null, 0);
    A.fillEllipse(ctx, 1.6, -71.6, 4.8, 4.8, '#6a3aa2', INK, 1.6);
    drawDiscoStar(ctx, 1.6, -71.6, 3.6, '#ffe27a', 0, 1, null);

    // huge gold lapels
    ctx.beginPath();
    ctx.moveTo(-8.0, -96.6);
    ctx.quadraticCurveTo(-18.5, -95.6, -26.8, -89.6);
    ctx.quadraticCurveTo(-27.4, -84.6, -22.6, -80.6);
    ctx.quadraticCurveTo(-18.6, -75.4, -13.4, -71.4);
    ctx.quadraticCurveTo(-9.0, -73.4, -5.8, -74.6);
    ctx.quadraticCurveTo(-3.8, -84.6, -3.8, -92.0);
    ctx.quadraticCurveTo(-5.0, -95.6, -8.0, -96.6);
    ctx.closePath();
    let lg = ctx.createLinearGradient(-25, -94, -6, -74);
    lg.addColorStop(0, '#fff0ad'); lg.addColorStop(0.42, '#f7cf5c'); lg.addColorStop(1, '#c68d2c');
    ctx.fillStyle = lg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.9; ctx.lineJoin = 'round'; ctx.stroke();
    A.smoothStroke(ctx, [[-10.4, -93.6], [-19.6, -89.8], [-22.6, -84.8]], 2.2, 'rgba(255,251,216,.72)');
    A.fillEllipse(ctx, -22.6, -86.4, 1.2, 1.2, '#b8832a');
    A.fillEllipse(ctx, -16.8, -76.8, 1.2, 1.2, '#b8832a');

    ctx.beginPath();
    ctx.moveTo(8.6, -96.6);
    ctx.quadraticCurveTo(19.0, -95.6, 27.2, -89.8);
    ctx.quadraticCurveTo(27.8, -84.6, 23.0, -80.2);
    ctx.quadraticCurveTo(19.0, -74.8, 15.2, -71.6);
    ctx.quadraticCurveTo(11.0, -73.4, 7.8, -74.6);
    ctx.quadraticCurveTo(5.6, -84.6, 5.4, -92.0);
    ctx.quadraticCurveTo(6.0, -95.6, 8.6, -96.6);
    ctx.closePath();
    lg = ctx.createLinearGradient(8, -95, 26, -73);
    lg.addColorStop(0, '#ffe999'); lg.addColorStop(0.45, '#f1c34e'); lg.addColorStop(1, '#b97c27');
    ctx.fillStyle = lg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.9; ctx.lineJoin = 'round'; ctx.stroke();
    A.smoothStroke(ctx, [[11.6, -93.4], [20.2, -89.6], [23.6, -84.6]], 2.2, 'rgba(255,246,200,.62)');
    A.fillEllipse(ctx, 22.8, -86.0, 1.2, 1.2, '#b8832a');
    A.fillEllipse(ctx, 17.4, -76.8, 1.2, 1.2, '#b8832a');

    // neck
    A.rrPath(ctx, -6.4, -102.4, 13.6, 13.0, 4.6);
    ctx.fillStyle = '#8ea86a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    A.fillEllipse(ctx, 2.4, -95.6, 5.2, 3.0, 'rgba(62,84,44,.35)');

    // head
    ctx.save();
    ctx.translate(P.head[0], P.head[1] + P.headDy);
    ctx.rotate(P.headTilt);
    drawDancerHead(ctx, t, P.headOpt);
    ctx.restore();

    // front arm: sleeve -> mic -> hand gripping it
    drawDancerSleeve(ctx, P.armF[0], P.armF[1], P.armF[2], false);
    if (P.mic) drawDancerMic(ctx, P.mic[0], P.mic[1], P.armF[2][0], P.armF[2][1]);
    drawDancerHand(ctx, P.armF[2], P.armF[1], P.handFMode);

    ctx.restore(); // torso transform

    // --- musical notes & twinkles (all kept inside the crown's top line) ---
    if (dance) {
      const n1 = Math.sin(t * 2.5 + phase);
      const n2 = Math.sin(t * 2.1 + phase + 1.3);
      drawDiscoNote(ctx, -47.0 + Math.sin(t * 1.7 + phase) * 2.0, -112.5 + n1 * 2.3, 0.78, '#ffe487', -0.2 + Math.sin(t * 1.3) * 0.08, true);
      drawDiscoNote(ctx, 33.0 + Math.sin(t * 1.9 + phase + 0.6) * 2.0, -114.5 + n2 * 2.2, 0.72, '#fff3b8', 0.2 + Math.cos(t * 1.4) * 0.08, false);
      drawDiscoNote(ctx, -42.0 + Math.sin(t * 2.0 + phase + 2.0) * 1.8, -88.5 + n2 * 2.6, 0.62, '#ffe487', 0.15, true);
      drawDiscoNote(ctx, 38.0 + Math.sin(t * 2.3 + phase + 1.2) * 1.8, -92.0 + n1 * 2.4, 0.6, '#fff3b8', -0.22, false);
      [[-30.0, -103.0, 3.0, 0.3], [29.0, -100.0, 2.6, 2.2], [-13.0, -120.0, 2.4, 4.4], [14.0, -120.5, 2.8, 1.1], [-52.0, -71.0, 2.6, 3.3], [54.0, -66.0, 3.0, 5.0]].forEach(function (sp) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 4.2 + sp[3]));
        drawDiscoStar(ctx, sp[0] + Math.sin(t * 1.8 + sp[3]) * 1.5, sp[1] + Math.cos(t * 2.2 + sp[3]) * 1.5, sp[2] * (0.7 + tw * 0.45), '#fff4bd', t * 0.8 + sp[3], tw, null);
      });
    } else if (!stun) {
      const n1 = Math.sin(t * 2.2 + phase);
      drawDiscoNote(ctx, 40.5 + Math.sin(t * 1.7 + phase) * 1.5, -112.5 + n1 * 2.2, 0.66, '#ffe487', 0.12 + Math.sin(t * 1.3) * 0.08, true);
      drawDiscoNote(ctx, 33.0 + Math.sin(t * 2.0 + phase + 1.2) * 1.6, -97.5 + Math.cos(t * 2.3 + phase) * 2.0, 0.5, '#fff3b8', -0.2, false);
      [[30.0, -119.0, 3.2, 0.0], [-32.0, -69.0, 2.8, 2.0], [26.0, -101.0, 2.4, 4.0]].forEach(function (sp) {
        const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 3.6 + sp[3] + phase));
        drawDiscoStar(ctx, sp[0] + Math.sin(t * 1.9 + sp[3]) * 1.2, sp[1] + Math.cos(t * 2.1 + sp[3]) * 1.4, sp[2] * (0.7 + tw * 0.45), '#fff3b8', t * 0.7 + sp[3], tw, null);
      });
    } else {
      // stunned: big golden stars orbiting the dazed head
      for (let i = 0; i < 4; i++) {
        const a = t * 2.6 + i * Math.PI / 2 + 0.4;
        const sx = 2.0 + Math.cos(a) * 19.0;
        const sy = -120.2 + Math.sin(a) * 4.8 - (i % 2) * 1.1;
        drawDiscoStar(ctx, sx, sy, i % 2 ? 4.6 : 5.2, i % 2 ? '#fff3b8' : '#ffe07a', t * 1.5 + i, 0.95, INK);
      }
      ctx.strokeStyle = 'rgba(255,240,170,.85)'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-21.0, -124.0); ctx.lineTo(-24.5, -126.6); ctx.moveTo(24.0, -124.5); ctx.lineTo(27.5, -126.2); ctx.stroke();
    }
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
    } else if (type === 'slime') {
      drawSlime(ctx, t, o);
    } else if (type === 'slimelet') {
      drawSlimelet(ctx, t, o);
    } else if (type === 'dancer') {
      drawDancer(ctx, t, o);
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
