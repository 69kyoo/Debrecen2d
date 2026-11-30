/* ============================================================
   DEBRECEN 8 BIT — chiptune engine
   Two pulse channels, triangle bass, noise percussion.
   All sound is synthesized; no audio files required.
   ============================================================ */
(function (global) {
  'use strict';

  const AC = global.AudioContext || global.webkitAudioContext;
  let ac = null, master = null, musicBus = null, sfxBus = null;
  let muted = false;
  let started = false;

  const timer = { id: null, track: null, step: 0, next: 0 };
  let noiseBuf = null;

  const NOTE = (name) => {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    if (!m) return 0;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const semi = base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 12 * (parseInt(m[3], 10) + 1) + semi;
  };
  const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // ---- score -------------------------------------------------
  // 32 eighth-step loops. 0 = rest.
  const TRACKS = {
    title: {
      bpm: 84,
      lead: ['A4', 0, 'C5', 0, 'E5', 0, 'D5', 0, 'C5', 0, 'B4', 0, 'A4', 0, 0, 0,
             'G4', 0, 'B4', 0, 'D5', 0, 'C5', 0, 'B4', 0, 'A4', 0, 'E4', 0, 0, 0],
      bass: ['A2', 0, 0, 0, 'E2', 0, 0, 0, 'F2', 0, 0, 0, 'G2', 0, 0, 0,
             'C3', 0, 0, 0, 'G2', 0, 0, 0, 'F2', 0, 0, 0, 'E2', 0, 0, 0],
      hat:  '0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.',
      leadType: 'square', leadGain: 0.05, leadDur: 0.42
    },
    field: {
      bpm: 126,
      lead: ['D5', 'F#5', 'A5', 'F#5', 'E5', 'D5', 'B4', 'D5',
             'E5', 'G5', 'B5', 'G5', 'F#5', 'E5', 'D5', 'A4',
             'D5', 'F#5', 'A5', 'D6', 'C#6', 'B5', 'A5', 'F#5',
             'G5', 'F#5', 'E5', 'D5', 'E5', 'F#5', 'G5', 'A5'],
      bass: ['D3', 0, 'D3', 0, 'F#3', 0, 0, 0,
             'B2', 0, 'B2', 0, 'D3', 0, 0, 0,
             'G2', 0, 'G2', 0, 'B2', 0, 0, 0,
             'A2', 0, 'A2', 0, 'C#3', 0, 0, 0],
      hat:  '1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.',
      leadType: 'square', leadGain: 0.038, leadDur: 0.16
    },
    church: {
      bpm: 62,
      lead: ['A4', 0, 0, 0, 'C5', 0, 0, 0, 'F4', 0, 0, 0, 'A4', 0, 0, 0,
             'C5', 0, 0, 0, 'E5', 0, 0, 0, 'D5', 0, 0, 0, 'B4', 0, 0, 0],
      bass: ['A2', 0, 0, 0, 0, 0, 0, 0, 'F2', 0, 0, 0, 0, 0, 0, 0,
             'C3', 0, 0, 0, 0, 0, 0, 0, 'E2', 0, 0, 0, 0, 0, 0, 0],
      hat:  '0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.',
      leadType: 'organ', leadGain: 0.05, leadDur: 0.9
    },
    ending: {
      bpm: 112,
      lead: ['D5', 'F#5', 'A5', 'D6', 'C#6', 'A5', 'F#5', 'A5',
             'B5', 'G5', 'D5', 'G5', 'A5', 'F#5', 'D5', 'F#5',
             'A5', 0, 'D6', 0, 'E6', 'D6', 'B5', 'A5',
             'D6', 0, 0, 0, 0, 0, 0, 0],
      bass: ['D3', 0, 'D3', 0, 'A2', 0, 'A2', 0, 'G2', 0, 'G2', 0, 'D3', 0, 'D3', 0,
             'B2', 0, 'B2', 0, 'G2', 0, 'G2', 0, 'D3', 0, 0, 0, 0, 0, 0, 0],
      hat:  '1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.1.0.0.0.0.',
      leadType: 'square', leadGain: 0.05, leadDur: 0.28
    }
  };

  // ---- graph -------------------------------------------------
  function ensure() {
    if (!ac) {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ac.destination);

      musicBus = ac.createGain();
      musicBus.gain.value = 0.55;
      musicBus.connect(master);

      sfxBus = ac.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);

      // tiny echo for space
      const delay = ac.createDelay(0.5);
      delay.delayTime.value = 0.22;
      const fb = ac.createGain();
      fb.gain.value = 0.16;
      const wet = ac.createGain();
      wet.gain.value = 0.22;
      musicBus.connect(delay);
      delay.connect(fb); fb.connect(delay);
      delay.connect(wet); wet.connect(master);

      const len = ac.sampleRate * 0.5;
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

      started = true;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone(t, midi, dur, type, gain, bus, detune) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'square';
    o.frequency.value = freq(midi);
    if (detune) o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, dur));
    o.connect(g); g.connect(bus || musicBus);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  function organ(t, midi, dur, gain) {
    tone(t, midi, dur, 'square', gain, musicBus, -6);
    tone(t, midi, dur, 'triangle', gain * 0.9, musicBus, +7);
    tone(t, midi + 12, dur * 0.8, 'sine', gain * 0.25, musicBus, 0);
  }

  function noise(t, dur, gain, hp) {
    if (!noiseBuf) return;
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp || 4000;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t); s.stop(t + dur + 0.02);
  }

  // ---- sequencer --------------------------------------------
  function scheduleStep(tr, step, t) {
    const eighth = 30 / tr.bpm;
    const noteName = tr.lead[step % tr.lead.length];
    if (noteName) {
      const dur = tr.leadDur;
      if (tr.leadType === 'organ') organ(t, NOTE(noteName), dur, tr.leadGain);
      else {
        tone(t, NOTE(noteName), dur, 'square', tr.leadGain, musicBus, 0);
        tone(t, NOTE(noteName), dur * 0.9, 'square', tr.leadGain * 0.5, musicBus, 9);
      }
    }
    const bn = tr.bass[step % tr.bass.length];
    if (bn) tone(t, NOTE(bn), eighth * 1.7, 'triangle', 0.075, musicBus, 0);

    if (tr.hat[step % tr.hat.length] === '1') noise(t, 0.045, 0.02, 6500);
  }

  function tick() {
    if (!ac || !timer.track) return;
    const tr = TRACKS[timer.track];
    if (!tr) return;
    const stepDur = 30 / tr.bpm; // eighth note in seconds
    while (timer.next < ac.currentTime + 0.15) {
      scheduleStep(tr, timer.step, Math.max(timer.next, ac.currentTime + 0.01));
      timer.step++;
      timer.next += stepDur;
    }
  }

  function play(name) {
    if (!TRACKS[name]) return;
    ensure();
    if (timer.track === name) return;
    timer.track = name;
    timer.step = 0;
    timer.next = ac.currentTime + 0.08;
    if (!timer.id) timer.id = setInterval(tick, 25);
    tick();
  }

  // ---- sfx ---------------------------------------------------
  const SFX = {
    blip() { const t = ac.currentTime; tone(t, 78, 0.028, 'square', 0.028, sfxBus); },
    select() { const t = ac.currentTime; tone(t, 76, 0.06, 'square', 0.05, sfxBus); tone(t + 0.06, 83, 0.1, 'square', 0.05, sfxBus); },
    back() { const t = ac.currentTime; tone(t, 72, 0.06, 'square', 0.045, sfxBus); tone(t + 0.06, 65, 0.1, 'square', 0.045, sfxBus); },
    deny() { const t = ac.currentTime; tone(t, 45, 0.13, 'sawtooth', 0.04, sfxBus); },
    pickup() {
      const t = ac.currentTime;
      [76, 80, 83, 88].forEach((n, i) => tone(t + i * 0.07, n, 0.16, 'square', 0.045, sfxBus));
    },
    door() {
      const t = ac.currentTime;
      noise(t, 0.22, 0.05, 500);
      tone(t + 0.02, 40, 0.28, 'triangle', 0.07, sfxBus);
    },
    bell() {
      const t = ac.currentTime;
      [196, 392, 588, 784].forEach((f, i) => {
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = i % 2 ? 'sine' : 'triangle';
        o.frequency.value = f * (1 + i * 0.002);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.10 / (1 + i), t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
        o.connect(g); g.connect(sfxBus);
        o.start(t); o.stop(t + 2.7);
      });
      noise(t, 0.2, 0.03, 2500);
    },
    tramBell() {
      const t = ac.currentTime;
      [96, 96].forEach((n, i) => tone(t + i * 0.16, n, 0.22, 'sine', 0.06, sfxBus));
    },
    chime() {
      const t = ac.currentTime;
      tone(t, 84, 0.7, 'sine', 0.05, sfxBus);
      tone(t + 0.12, 91, 0.9, 'sine', 0.035, sfxBus);
    }
  };

  function sfx(name) {
    if (muted) return;
    ensure();
    if (SFX[name]) SFX[name]();
  }

  function toggleMute() {
    ensure();
    muted = !muted;
    master.gain.setTargetAtTime(muted ? 0 : 0.5, ac.currentTime, 0.02);
    return muted;
  }

  function boot() { ensure(); }

  global.Audio8 = {
    boot, play, sfx, toggleMute,
    get muted() { return muted; },
    get ready() { return started; }
  };
})(window);
