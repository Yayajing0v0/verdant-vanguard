(function () {
  'use strict';

  let ctx = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;
  let enabled = true;
  let musicStarted = false;
  let scheduler = null;
  let nextStepTime = 0;
  let stepIndex = 0;
  let noiseBuffer = null;
  const lastPlayed = {};

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = enabled ? 0.62 : 0;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.74;
      sfxBus.connect(master);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.25;
      musicBus.connect(master);
      // reusable white-noise buffer
      const len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return ctx;
    } catch (e) {
      ctx = null;
      return null;
    }
  }

  function resume() {
    ensure();
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) { /* ignore */ }
    }
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!ctx) {
      if (enabled) { resume(); startMusic(); }
      return;
    }
    const t = ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(enabled ? 0.62 : 0, t, 0.03);
    } catch (e) { master.gain.value = enabled ? 0.62 : 0; }
    if (enabled) { resume(); startMusic(); }
  }

  function isEnabled() { return enabled; }

  function tone(o) {
    if (!ctx || !enabled) return;
    try {
      const t0 = ctx.currentTime + (o.delay || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.freq), t0);
      if (o.freqEnd != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.freqEnd), t0 + (o.dur || 0.15));
      const peak = Math.max(0.0002, o.vol == null ? 0.1 : o.vol);
      const attack = Math.max(0.004, o.attack == null ? 0.01 : o.attack);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.dur || 0.15));
      osc.connect(g).connect(o.bus || sfxBus);
      osc.start(t0);
      osc.stop(t0 + (o.dur || 0.15) + 0.03);
    } catch (e) { /* audio failure should never break the game */ }
  }

  function noise(o) {
    if (!ctx || !enabled || !noiseBuffer) return;
    try {
      const t0 = ctx.currentTime + (o.delay || 0);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = o.filter || 'lowpass';
      f.frequency.setValueAtTime(o.freq || 900, t0);
      if (o.freqEnd != null) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.freqEnd), t0 + (o.dur || 0.2));
      f.Q.value = o.q == null ? 0.8 : o.q;
      const g = ctx.createGain();
      const peak = Math.max(0.0002, o.vol == null ? 0.12 : o.vol);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.03, (o.dur || 0.2) * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.dur || 0.2));
      src.connect(f).connect(g).connect(o.bus || sfxBus);
      src.start(t0);
      src.stop(t0 + (o.dur || 0.2) + 0.04);
    } catch (e) { /* ignore */ }
  }

  function seq(notes, type, step, vol, bus) {
    notes.forEach(function (freq, i) {
      if (freq == null) return;
      tone({ freq: freq, dur: step * 1.6, type: type || 'triangle', vol: vol == null ? 0.09 : vol, delay: i * step, bus: bus || sfxBus });
    });
  }

  function play(name) {
    if (!ctx || !enabled) return;
    const B = sfxBus;
    switch (name) {
      case 'click':
        tone({ freq: 520, freqEnd: 390, dur: 0.05, type: 'triangle', vol: 0.07 });
        break;
      case 'select':
        tone({ freq: 440, freqEnd: 620, dur: 0.08, type: 'triangle', vol: 0.06 });
        break;
      case 'build':
        tone({ freq: 150, freqEnd: 75, dur: 0.16, type: 'sine', vol: 0.17 });
        tone({ freq: 420, freqEnd: 690, dur: 0.13, type: 'triangle', vol: 0.09, delay: 0.06 });
        noise({ dur: 0.08, vol: 0.05, freq: 650, filter: 'lowpass' });
        break;
      case 'upgrade':
        seq([523.25, 659.25, 783.99, 1046.5], 'triangle', 0.07, 0.08);
        tone({ freq: 130.8, dur: 0.3, type: 'sine', vol: 0.08 });
        break;
      case 'sell':
        tone({ freq: 900, freqEnd: 1280, dur: 0.08, type: 'triangle', vol: 0.06 });
        tone({ freq: 620, freqEnd: 480, dur: 0.1, type: 'triangle', vol: 0.045, delay: 0.05 });
        break;
      case 'coin':
        tone({ freq: 1060, freqEnd: 1430, dur: 0.085, type: 'triangle', vol: 0.045 });
        break;
      case 'error':
        tone({ freq: 170, freqEnd: 140, dur: 0.09, type: 'square', vol: 0.035 });
        tone({ freq: 140, freqEnd: 110, dur: 0.1, type: 'square', vol: 0.03, delay: 0.1 });
        break;
      case 'shoot_pea':
        tone({ freq: 540, freqEnd: 880, dur: 0.065, type: 'sine', vol: 0.045 });
        break;
      case 'shoot_fire':
        noise({ dur: 0.12, vol: 0.06, freq: 650, freqEnd: 240, filter: 'bandpass', q: 1.3 });
        tone({ freq: 250, freqEnd: 96, dur: 0.13, type: 'sawtooth', vol: 0.035 });
        break;
      case 'shoot_ice':
        tone({ freq: 1320, freqEnd: 760, dur: 0.11, type: 'sine', vol: 0.045 });
        tone({ freq: 1800, dur: 0.05, type: 'triangle', vol: 0.025, delay: 0.025 });
        break;
      case 'shoot_sun':
        tone({ freq: 880, freqEnd: 1100, dur: 0.08, type: 'triangle', vol: 0.04 });
        break;
      case 'shoot_melon':
        tone({ freq: 175, freqEnd: 82, dur: 0.16, type: 'sine', vol: 0.08 });
        noise({ dur: 0.07, vol: 0.035, freq: 420, filter: 'lowpass' });
        break;
      case 'shoot_hero':
        tone({ freq: 660, freqEnd: 1080, dur: 0.065, type: 'triangle', vol: 0.05 });
        break;
      case 'pop':
        noise({ dur: 0.13, vol: 0.11, freq: 1900, freqEnd: 700, filter: 'bandpass', q: 0.9 });
        tone({ freq: 640, freqEnd: 260, dur: 0.1, type: 'sine', vol: 0.06 });
        break;
      case 'vine':
        noise({ dur: 0.4, vol: 0.085, freq: 260, freqEnd: 880, filter: 'bandpass', q: 1.5 });
        tone({ freq: 196, freqEnd: 294, dur: 0.32, type: 'sine', vol: 0.07 });
        tone({ freq: 392, freqEnd: 523, dur: 0.22, type: 'triangle', vol: 0.04, delay: 0.07 });
        break;
      case 'cherryCast':
        noise({ dur: 0.42, vol: 0.045, freq: 2600, freqEnd: 1200, filter: 'highpass' });
        tone({ freq: 392, freqEnd: 523, dur: 0.4, type: 'triangle', vol: 0.045 });
        break;
      case 'explosion':
        noise({ dur: 0.6, vol: 0.25, freq: 700, freqEnd: 70, filter: 'lowpass' });
        tone({ freq: 96, freqEnd: 34, dur: 0.5, type: 'sine', vol: 0.22 });
        tone({ freq: 170, freqEnd: 48, dur: 0.3, type: 'sawtooth', vol: 0.08, delay: 0.02 });
        break;
      case 'nova':
        tone({ freq: 1720, freqEnd: 880, dur: 0.3, type: 'sine', vol: 0.045 });
        noise({ dur: 0.28, vol: 0.035, freq: 2400, freqEnd: 1400, filter: 'bandpass', q: 1.6 });
        break;
      case 'waveHorn':
        tone({ freq: 196, dur: 0.5, type: 'sawtooth', vol: 0.055, attack: 0.07 });
        tone({ freq: 293.7, dur: 0.46, type: 'sawtooth', vol: 0.045, attack: 0.07, delay: 0.15 });
        tone({ freq: 392, dur: 0.48, type: 'triangle', vol: 0.06, attack: 0.07, delay: 0.32 });
        break;
      case 'bossRoar':
        tone({ freq: 82, freqEnd: 48, dur: 0.85, type: 'sawtooth', vol: 0.13, attack: 0.05 });
        tone({ freq: 123, freqEnd: 61, dur: 0.7, type: 'square', vol: 0.045, attack: 0.06, delay: 0.08 });
        noise({ dur: 0.8, vol: 0.13, freq: 240, freqEnd: 60, filter: 'lowpass' });
        break;
      case 'shock':
        noise({ dur: 0.45, vol: 0.17, freq: 320, freqEnd: 50, filter: 'lowpass' });
        tone({ freq: 74, freqEnd: 37, dur: 0.45, type: 'sine', vol: 0.18 });
        break;
      case 'slam':
        noise({ dur: 0.2, vol: 0.1, freq: 260, freqEnd: 70, filter: 'lowpass' });
        tone({ freq: 96, freqEnd: 52, dur: 0.2, type: 'sine', vol: 0.1 });
        break;
      case 'guardDown':
        tone({ freq: 230, freqEnd: 105, dur: 0.24, type: 'triangle', vol: 0.075 });
        noise({ dur: 0.12, vol: 0.055, freq: 380, filter: 'lowpass' });
        break;
      case 'summon':
        tone({ freq: 180, freqEnd: 430, dur: 0.3, type: 'sawtooth', vol: 0.05 });
        noise({ dur: 0.25, vol: 0.05, freq: 500, freqEnd: 1600, filter: 'bandpass' });
        break;
      case 'leak':
        tone({ freq: 116, freqEnd: 58, dur: 0.28, type: 'sine', vol: 0.16 });
        noise({ dur: 0.2, vol: 0.09, freq: 500, freqEnd: 100, filter: 'lowpass' });
        break;
      case 'heroDown':
        tone({ freq: 392, freqEnd: 196, dur: 0.38, type: 'triangle', vol: 0.08 });
        tone({ freq: 293, freqEnd: 147, dur: 0.42, type: 'triangle', vol: 0.06, delay: 0.1 });
        break;
      case 'heroUp':
        seq([392, 523, 659], 'triangle', 0.07, 0.055);
        break;
      case 'victory':
        seq([523.25, 659.25, 783.99, 1046.5, 1318.5], 'triangle', 0.13, 0.095);
        seq([130.8, 196, 261.6], 'sine', 0.24, 0.1);
        noise({ dur: 0.5, vol: 0.04, freq: 5000, filter: 'highpass', delay: 0.1 });
        break;
      case 'defeat':
        seq([392, 329.6, 261.6, 196], 'triangle', 0.18, 0.075);
        tone({ freq: 98, freqEnd: 49, dur: 0.9, type: 'sine', vol: 0.12, delay: 0.35 });
        break;
      default:
        break;
    }
  }

  function playThrottled(name, ms) {
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const gap = ms == null ? 60 : ms;
    if (lastPlayed[name] && now - lastPlayed[name] < gap) return;
    lastPlayed[name] = now;
    play(name);
  }

  /* ------------------------------------------------------------------ */
  /*  A quiet procedural forest tune                                     */
  /* ------------------------------------------------------------------ */

  const STEP = 60 / 86 / 2; // eighth note at 86 bpm
  // D Dorian-ish modal melody. null = rest
  const MELODY = [
    62, null, 69, 67, 66, null, 64, 62,
    65, null, 69, 72, 71, null, 69, 66,
    62, null, 64, 66, 69, null, 67, 64,
    65, 67, 69, 74, 72, null, 69, null
  ];
  const BASS = [38, 38, 45, 45, 41, 41, 43, 43, 38, 38, 45, 45, 43, 43, 45, 45];
  const CHORDS = [
    [50, 57, 66], [50, 57, 66],
    [53, 60, 69], [53, 60, 69],
    [55, 62, 69], [55, 62, 69],
    [57, 64, 69], [57, 64, 69],
    [50, 57, 66], [50, 57, 66],
    [53, 60, 69], [53, 60, 69],
    [55, 62, 69], [57, 64, 72],
    [50, 57, 66], [50, 57, 66]
  ];

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function scheduleStep(i, when) {
    if (!ctx || !enabled) return;
    // melody: soft pluck with an occasional grace octave
    const m = MELODY[i % MELODY.length];
    if (m != null) {
      const f = midiToFreq(m);
      tone({ freq: f, dur: STEP * 1.6, type: 'triangle', vol: 0.17, delay: when - ctx.currentTime, bus: musicBus });
      if (i % 8 === 2) tone({ freq: f * 2, dur: STEP * 0.8, type: 'sine', vol: 0.045, delay: when - ctx.currentTime + 0.015, bus: musicBus });
    }
    // low flute pad / bass on every other phrase
    if (i % 4 === 0) {
      tone({ freq: midiToFreq(BASS[(i / 4) % BASS.length]), dur: STEP * 3.4, type: 'sine', vol: 0.13, attack: 0.12, delay: when - ctx.currentTime, bus: musicBus });
    }
    // airy chord swell at the top of each bar
    if (i % 8 === 0) {
      const chord = CHORDS[(i / 4) % CHORDS.length];
      chord.forEach(function (note, k) {
        tone({ freq: midiToFreq(note), dur: STEP * 7.2, type: 'sine', vol: 0.04, attack: 0.35, delay: when - ctx.currentTime + k * 0.03, bus: musicBus });
      });
    }
    // distant wooden percussion
    if (i % 2 === 0) {
      noise({ dur: 0.045, vol: i % 8 === 0 ? 0.022 : 0.013, freq: 1500, filter: 'bandpass', q: 2.8, delay: when - ctx.currentTime, bus: musicBus });
    }
  }

  function startMusic() {
    if (!ctx) return;
    musicStarted = true;
    if (scheduler) return;
    nextStepTime = ctx.currentTime + 0.12;
    scheduler = setInterval(function () {
      if (!ctx) return;
      if (!enabled || ctx.state !== 'running') {
        nextStepTime = ctx.currentTime + 0.2;
        return;
      }
      while (nextStepTime < ctx.currentTime + 0.4) {
        scheduleStep(stepIndex, nextStepTime);
        stepIndex++;
        nextStepTime += STEP;
      }
    }, 100);
  }

  function stopMusic() {
    if (scheduler) { clearInterval(scheduler); scheduler = null; }
    musicStarted = false;
  }

  // Audio may only begin after a gesture: unlock on the first pointer/key event.
  function unlockFromGesture() {
    ensure();
    resume();
    if (enabled) startMusic();
  }
  window.addEventListener('pointerdown', unlockFromGesture, { passive: true });
  window.addEventListener('keydown', unlockFromGesture, { passive: true });

  window.VGAudio = {
    init: ensure,
    resume: resume,
    unlock: unlockFromGesture,
    setEnabled: setEnabled,
    isEnabled: isEnabled,
    toggle: function () { setEnabled(!enabled); return enabled; },
    startMusic: startMusic,
    stopMusic: stopMusic,
    play: play,
    playThrottled: playThrottled
  };
})();
