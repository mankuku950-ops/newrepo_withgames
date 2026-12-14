export function ambience() {
  const ctx = new AudioContext();
  const loop = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    a = loop.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  function source(x, y, z) {
    const p = ctx.createPanner();
    p.setPosition(x, y, z);
    p.refDistance = 5;
    p.rolloffFactor = 0.85;
    p.connect(ctx.destination);
    return p;
  }
  function noise(hz, gain, out) {
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    s.buffer = loop;
    s.loop = true;
    f.type = "bandpass";
    f.frequency.value = hz;
    g.gain.value = gain;
    s.connect(f).connect(g).connect(out);
    s.start();
    return g;
  }
  const wind = noise(280, 0.102, ctx.destination);
  for (const x of [-18, 0, 18]) noise(1400, 0.085, source(x, 1, 4));
  function note(p, f, h, d, v, delay = 0) {
    const s = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + delay;
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(h, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(g).connect(p);
    s.start(t);
    s.stop(t + d);
  }
  const bell = source(0, 20, -24),
    bird = source(-6, 12, 54),
    inn = source(9, 2, 26);
  const planets = source(-14.2, 10, -45.6),
    cauldron = source(14.18, 8.7, -44.76);
  let chime = 0,
    bubble = 0,
    step = 0;
  let strike = 2,
    song = 1,
    knock = 3,
    taps = 0;
  return {
    ctx,
    update(t, p, d, breeze) {
      const l = ctx.listener;
      l.setPosition(p.x, p.y + 1.6, p.z);
      l.setOrientation(d.x, d.y, d.z, 0, 1, 0);
      wind.gain.value = 0.09 * breeze;
      if (ctx.state !== "running") return;
      if (p.z < -36 && p.x < -6 && t > chime) {
        chime = t + 3.8;
        const f = [392, 523.25, 587.33, 440][step++ % 4];
        note(planets, f, f, 3, 0.033);
        note(planets, f * 2.004, f * 2, 1.7, 0.012, 0.03);
      }
      if (p.z < -36 && p.x > 6 && t > bubble) {
        bubble = t + 0.14 + 0.64 * Math.random();
        note(cauldron, 173 + Math.random() * 87, 475, 0.12, 0.028);
      }
      if (t > strike) {
        strike = t + 45;
        for (const f of [196, 391, 587, 807, 1054]) note(bell, f, f, 6, 0.16);
      }
      if (t > song) {
        song = t + 4 + Math.random() * 8;
        for (let j = 0; j < 3; j++)
          note(bird, 2400 + j * 150, 3700, 0.22, 0.052, j * 0.19);
      }
      if (t > knock) {
        knock = t + (++taps % 4 === 0 ? 4 : 0.57);
        note(inn, 560, 310, 0.17, 0.072);
        note(inn, 131, 63, 0.19, 0.14);
      }
    },
  };
}
