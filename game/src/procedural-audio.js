// Procedural WebAudio: granite rumble, stone click, brush swish, score
// chime and a soft rink ambience. No audio files, no network.

export function createRinkAudio() {
  let ctx = null;
  let master = null;
  let rumble = null;
  let muted = false;

  function ensureContext(unlock) {
    if (!ctx && !unlock) return false; // never create before a user gesture
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    return true;
  }

  function noiseBuffer(seconds) {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  // Continuous slide rumble whose gain/filter track the fastest stone.
  function setSlideRumble(speed, sweeping) {
    if (!ctx) return;
    if (speed > 12 && !rumble) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(2); src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 320;
      const gain = ctx.createGain(); gain.gain.value = 0;
      src.connect(filter); filter.connect(gain); gain.connect(master);
      src.start();
      rumble = { src, filter, gain };
    }
    if (rumble) {
      const t = ctx.currentTime;
      const level = Math.min(0.30, speed / 1500) + (sweeping ? 0.05 : 0);
      rumble.gain.gain.setTargetAtTime(speed > 12 ? level : 0, t, 0.08);
      rumble.filter.frequency.setTargetAtTime(240 + speed * 1.1 + (sweeping ? 500 : 0), t, 0.1);
      if (speed <= 12) {
        const dying = rumble; rumble = null;
        setTimeout(() => { try { dying.src.stop(); } catch (e) { /* already stopped */ } }, 600);
      }
    }
  }

  function stoneClick(strength) {
    if (!ensureContext()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1900 + Math.min(900, strength * 3), t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.07);
    const gain = ctx.createGain();
    const level = Math.min(0.5, 0.08 + strength / 420);
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + 0.16);
    // Granite knock body.
    const knock = ctx.createOscillator();
    knock.type = 'triangle'; knock.frequency.value = 210;
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(level * 0.7, t);
    kg.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    knock.connect(kg); kg.connect(master);
    knock.start(t); knock.stop(t + 0.1);
  }

  function sweepSwish() {
    if (!ensureContext()) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.35);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.linearRampToValueAtTime(2100, t + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t);
  }

  function releaseWhoosh() {
    if (!ensureContext()) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.5);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.exponentialRampToValueAtTime(1600, t + 0.3);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t);
  }

  function scoreChime(points, good) {
    if (!ensureContext()) return;
    const base = good ? [523.25, 659.25, 783.99, 1046.5] : [392, 329.63, 261.63];
    const notes = base.slice(0, Math.max(2, Math.min(4, points + 1)));
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.13;
      const osc = ctx.createOscillator();
      osc.type = 'sine'; osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain); gain.connect(master);
      osc.start(t); osc.stop(t + 0.6);
    });
  }

  function bannerSting() {
    if (!ensureContext()) return;
    const t = ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle'; osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.10, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain); gain.connect(master);
      osc.start(t); osc.stop(t + 0.45);
    });
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.55;
    return muted;
  }

  return {
    ensureContext, setSlideRumble, stoneClick, sweepSwish,
    releaseWhoosh, scoreChime, bannerSting, toggleMute,
    get muted() { return muted; },
  };
}
