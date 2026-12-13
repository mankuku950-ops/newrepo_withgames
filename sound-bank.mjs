// Original effects, rendered once with Node. No sample downloads or runtime synth.
import fs from "node:fs";
import { clips, bankLength } from "./dist/client/clips.js";
const rate = 32000,
  tau = 2 * Math.PI;
const out = new Int16Array(Math.round(rate * bankLength));
let seed = 13661;
const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
const sin = Math.sin,
  exp = Math.exp;
const fades = (t, rise, decay) => (1 - exp(-t / rise)) * exp(-t / decay);
const sweep = (t, from, to, decay) =>
  sin(tau * (to * t + (from - to) * decay * (1 - exp(-t / decay))));
function resonator(hz, width) {
  const r = exp((-Math.PI * width) / rate),
    c = 2 * r * Math.cos((tau * hz) / rate),
    scale = 2 * (1 - r) * sin((tau * hz) / rate);
  let y = 0,
    z = 0;
  return (x) => {
    const next = scale * x + c * y - r * r * z;
    z = y;
    y = next;
    return next;
  };
}
function render(name, sample, peak = 0.88) {
  const { offset, duration } = clips[name];
  const pcm = new Float32Array(Math.round(duration * rate));
  let max = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate;
    const dry = sample(t, t / duration, noise());
    // Early reflections from three different stone surfaces.
    const value =
      dry +
      0.16 * (pcm[i - 1357] || 0) +
      0.095 * (pcm[i - 2518] || 0) -
      0.07 * (pcm[i - 3747] || 0);
    pcm[i] = Math.tanh(value) * Math.min(1, t * 1800, (duration - t) * 44);
    max = Math.max(max, Math.abs(pcm[i]));
  }
  for (let i = 0; i < pcm.length; i++)
    out[Math.round(offset * rate) + i] = Math.round(
      (pcm[i] * 32767 * peak) / max,
    );
}
const rumble = resonator(127, 104),
  grit = resonator(1480, 620);
render("pulse", (t, u, n) => {
  const pop = 1.2 * sweep(t, 270, 67, 0.017) * fades(t, 0.001, 0.049);
  const crack = (n * 0.87 + grit(n) * 2) * exp(-t * 71);
  const tail = rumble(n) * 0.94 * exp(-t * 11);
  const arc = sweep(t, 1710, 290, 0.009) * exp(-t * 46) * 0.4;
  const tick =
    t > 0.055 ? 0.22 * (n + sin(7700 * t)) * exp(-(t - 0.055) * 105) : 0;
  return pop + crack + arc + tail + tick;
});
render(
  "hit",
  (t, u, n) =>
    0.8 * n * exp(-t * 57) +
    (sin(tau * 978 * t) + sin(tau * 1452 * t) * 0.6) *
      fades(t, 0.006, 0.037) *
      0.46 +
    0.5 * sweep(t, 300, 90, 0.02) * exp(-t * 26),
);

// Irregular glottal pulses, breath and two interpolating vowel shapes.
function voice(name, pitch, open, close, rough, contour, shape) {
  const filters = (v) => [
    resonator(v[0], 95),
    resonator(v[1], 160),
    resonator(v[2], 260),
  ];
  const a = filters(open),
    b = filters(close),
    breath = resonator(2200, 1200);
  let phase = 0,
    drift = 0;
  render(name, (t, u, n) => {
    drift = drift * 0.989 + 0.011 * n;
    phase +=
      (tau *
        pitch *
        contour(u) *
        (1 + 0.043 * sin(37 * t) + 0.08 * sin(15 * t) + 0.49 * drift)) /
      rate;
    const source =
      Math.tanh(3.2 * sin(phase) + 0.77 * sin(phase * 0.5)) +
      0.36 * sin(phase * 0.5) +
      rough * noise() * (0.5 + 0.5 * sin(phase));
    const vowel = (f) =>
      f[0](source) + f[1](source) * 1.45 + f[2](source) * 1.05;
    const mix = u + 0.16 * sin(t * 9);
    const tone = (1 - mix) * vowel(a) + mix * vowel(b);
    const rasp = breath(n) * rough * 0.18;
    return (
      shape(u) *
      (0.78 + 0.19 * sin(phase / 3) + drift) *
      (tone * 1.7 + 0.1 * source + rasp)
    );
  });
}
const oo = [325, 680, 2130],
  ah = [678, 1180, 2540],
  eh = [498, 1590, 2410],
  oh = [447, 918, 2250];
voice(
  "growl",
  82,
  oo,
  ah,
  0.67,
  (u) => 0.72 + 0.43 * sin(u * 3.9) + 0.07 * sin(u * 13),
  (u) => sin(Math.PI * u) ** 0.76,
);
voice(
  "moan",
  126,
  ah,
  oo,
  0.36,
  (u) => 0.78 + 0.51 * sin(u * 3.5) + 0.04 * sin(19 * u),
  (u) => sin(Math.PI * u) * (0.72 + 0.26 * sin(9 * u)),
);
voice(
  "rasp",
  73,
  eh,
  oh,
  1.21,
  (u) => 1.24 - 0.51 * u,
  (u) => sin(Math.PI * u) ** 0.6 * (0.75 + 0.22 * sin(12 * u)),
);
voice(
  "lunge",
  148,
  oh,
  ah,
  0.95,
  (u) => 0.89 + 0.54 * sin(u * 4.5),
  (u) => (1 - exp(-u * 24)) * (1 - u) ** 0.75,
);
voice(
  "fall",
  117,
  ah,
  oo,
  0.68,
  (u) => 1.23 - 0.82 * u,
  (u) => (1 - exp(-u * 36)) * (1 - u),
);
const thud = resonator(104, 78),
  tear = resonator(720, 300);
render("hurt", (t, u, n) => {
  const beat = (x) =>
    x < 0 ? 0 : sweep(x, 174, 49, 0.022) * fades(x, 0.002, 0.082);
  return (
    1.25 * beat(t) +
    0.6 * beat(t - 0.19) +
    (0.8 * n + 1.7 * tear(n)) * exp(-t * 24) +
    0.7 * thud(n) * exp(-t * 7) +
    0.18 * noise() * exp(-Math.abs(t - 0.074) * 55)
  );
});
// Two distinct cries. The lower voice cracks, the higher one breaks twice.
voice(
  "roar",
  156,
  [715, 1100, 2190],
  oo,
  1.13,
  (u) => 1.32 - 0.73 * u + 0.23 * sin(9 * u),
  (u) => (1 - exp(-60 * u)) * (1 - u) ** 0.8 * (0.86 + 0.14 * sin(42 * u)),
);
voice(
  "shriek",
  322,
  [920, 1910, 3010],
  [517, 2180, 3200],
  0.65,
  (u) => 0.87 + 0.55 * sin(4.2 * u) + 0.12 * sin(23 * u),
  (u) =>
    (1 - exp(-45 * u)) *
    (1 - u) ** 0.65 *
    (1 - 0.54 * exp(-(((u - 0.37) * 18) ** 2))),
);
render("chime", (t, u, n) =>
  [587, 880, 1174].reduce((v, h, i) => {
    const s = t - 0.065 * i;
    return v + (s > 0 ? sin(tau * h * s) * fades(s, 0.006, 0.117) : 0);
  }, 0),
);
render(
  "reload",
  (t, u, n) =>
    0.5 * sweep(t, 270, 1040, 0.1) * fades(t, 0.018, 0.11) +
    n * 0.6 * exp(-Math.abs(t - 0.22) * 69) +
    0.28 * sin(tau * 944 * t) * exp(-Math.abs(t - 0.24) * 33),
);
// Heel, gritty sole and toe on dressed stone. Vary material resonance by foot.
for (const [name, freq, weight] of [
  ["stepLeft", 148, 0.55],
  ["stepRight", 132, 0.59],
  ["land", 88, 0.82],
]) {
  const leather = resonator(freq, 98),
    grit = resonator(1350, 550);
  render(
    name,
    (t, u, n) => {
      const heel = fades(t, 0.002, 0.036);
      const toe = t > 0.067 ? fades(t - 0.067, 0.003, 0.041) : 0;
      return (
        (sweep(t, freq * 1.5, freq * 0.5, 0.016) + leather(n) * 3) *
          (heel + toe * 0.65) +
        (0.3 * n + 0.68 * grit(n)) * (heel * 0.8 + toe)
      );
    },
    weight,
  );
}
render(
  "draw",
  (t, u, n) =>
    0.4 * n * fades(t, 0.018, 0.064) +
    sweep(t, 610, 138, 0.056) * fades(t, 0.002, 0.052),
);
render(
  "lock",
  (t, u, n) =>
    (n + sweep(t, 410, 170, 0.012)) * Math.exp(-t * 52) +
    (0.45 * n + sin(t * 6200) + sin(t * 4100)) *
      0.49 *
      Math.exp(-Math.abs(t - 0.069) * 51),
);
render(
  "skull",
  (t, u, n) =>
    n * exp(-t * 63) +
    (0.58 * sin(t * 8211) + 0.32 * sin(t * 12316)) * fades(t, 0.003, 0.096),
);
for (const [name, notes] of [
  ["horn", [110, 165, 138.59]],
  ["victory", [220, 329.63, 440, 554.37, 659.26]],
]) {
  render(name, (t, u, n) =>
    notes.reduce((v, h, i) => {
      const d = t - i * 0.21;
      return d < 0
        ? v
        : v +
            fades(d, 0.04, 0.51) *
              (sin(tau * h * d) +
                0.27 * sin(tau * h * 2.01 * d) +
                0.22 * sin(tau * h * 3 * d));
    }, 0),
  );
}
voice(
  "boss",
  66,
  oh,
  ah,
  1.2,
  (u) => 1.42 - 0.59 * u + 0.13 * sin(17 * u),
  (u) => sin(Math.PI * u) ** 0.52,
);
// Short breath-led human reactions, with a falling pitch and breathy tails.
voice(
  "pain",
  157,
  ah,
  oh,
  0.32,
  (u) => 1.15 + 0.34 * Math.sin(5.7 * u) - 0.44 * u,
  (u) => (1 - exp(-42 * u)) * (1 - u) ** 1.7,
);
voice(
  "gasp",
  142,
  eh,
  ah,
  0.57,
  (u) => 0.84 + 0.42 * sin(4.8 * u),
  (u) => (1 - exp(-18 * u)) * (1 - u) ** 1.3,
);
voice(
  "dying",
  131,
  ah,
  oo,
  0.47,
  (u) => 1.37 - 0.81 * u + 0.042 * sin(21 * u),
  (u) => Math.sin(Math.PI * u ** 0.64) ** 0.8,
);
voice(
  "alarm",
  102,
  oo,
  eh,
  1.22,
  (u) => 0.8 + u * 0.65 + 0.16 * sin(18 * u),
  (u) => Math.sin(Math.PI * u) ** 0.6,
);
render(
  "skitter",
  (t, u, n) =>
    n * Math.exp(-((t * 17) % 1) * 8) * Math.sin(Math.PI * u) +
    0.3 * sweep(t, 1260, 336, 0.1) * exp(-t * 10),
);
const earth = resonator(152, 70);
render(
  "rift",
  (t, u, n) =>
    (earth(n) * 3 + n * 0.13 + 0.24 * sweep(t, 54, 124, 0.43)) *
    sin(Math.PI * u) ** 0.63,
);
function snap(t, n, h) {
  if (t < 0) return 0;
  return (
    (0.93 * n + 0.72 * sweep(t, h, h * 0.38, 0.011)) * exp(-t * 50) +
    0.28 * sin(h * 17 * t) * exp(-t * 21)
  );
}
render(
  "release",
  (t, u, n) =>
    snap(t, n, 820) +
    0.86 * snap(t - 0.085, n, 412) +
    0.24 * n * sin(Math.PI * u),
);
render(
  "seat",
  (t, u, n) =>
    snap(t, n, 315) +
    1.21 * snap(t - 0.071, n, 248) +
    0.7 * sweep(t, 175, 58, 0.032) * exp(-t * 12),
);
render(
  "cock",
  (t, u, n) =>
    0.54 * n * sin(Math.PI * u) * exp(-u * 1.8) +
    snap(t, n, 602) +
    1.32 * snap(t - 0.137, n, 941) +
    0.54 * snap(t - 0.19, n, 510),
);
const wav = Buffer.alloc(44 + out.byteLength);
wav.write("RIFF");
wav.writeUInt32LE(wav.length - 8, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(out.byteLength, 40);
out.forEach((n, i) => wav.writeInt16LE(n, 44 + i * 2));
fs.writeFileSync("dist/client/keep/storm.wav", wav);
