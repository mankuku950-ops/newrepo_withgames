// One mono WAV, with a short silent guard between clips.
export const durations = {
  pulse: 0.36,
  hit: 0.24,
  growl: 1.94,
  moan: 2.35,
  rasp: 1.56,
  lunge: 0.64,
  hurt: 0.62,
  fall: 1.05,
  roar: 0.73,
  shriek: 0.85,
  chime: 0.45,
  reload: 0.36,
  draw: 0.23,
  lock: 0.28,
  stepLeft: 0.27,
  stepRight: 0.29,
  land: 0.41,
  skull: 0.47,
  horn: 1.8,
  victory: 2.2,
  boss: 1.58,
  pain: 0.58,
  gasp: 0.82,
  dying: 1.52,
  skitter: 0.5,
  alarm: 0.82,
  rift: 1.22,
  release: 0.25,
  seat: 0.36,
  cock: 0.35,
};
export const clips = {};
let offset = 0;
for (const [name, duration] of Object.entries(durations)) {
  clips[name] = { offset, duration };
  offset += duration + 0.04;
}
export const bankLength = offset;
