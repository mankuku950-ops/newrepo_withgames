import { mapVersion, chambers, northWall } from "./dist/client/chambers.js";
import { localServer } from "./local.mjs";
import { once } from "node:events";
import assert from "node:assert/strict";
import { person } from "./dist/client/people.js";
import * as T from "./dist/client/vendor/three.module.min.js";
const external = process.env.ROOM_TEST_URL;
const { http, db } = external ? {} : localServer();
if (http) {
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
}
const url = external || "http://127.0.0.1:" + http.address().port;
function guest(name, room = "W-XW45ABCD") {
  const identity = {
    mapVersion,
    room,
    name,
    token: crypto.randomUUID().replaceAll("-", ""),
    pose: [1, 1.6, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    seq: 0,
  };
  return async (action = null, overrides = {}, expected = 200) => {
    identity.seq++;
    const r = await fetch(url + "/api/room", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...identity, action, ...overrides }),
    });
    const data = await r.json();
    assert.equal(r.status, expected, JSON.stringify(data));
    return data;
  };
}
try {
  const hero = guest("Red", "C-CASTLE33"),
    ally = guest("Blue", "C-CASTLE33");
  const inside = { pose: [0, 1.6, -19, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
  await guest("Old", "C-CASTLE33")(null, { mapVersion: "old" }, 409);
  await guest("Far", "C-CASTLE33")(
    null,
    { pose: [0, 1.6, northWall - 10, ...Array(9).fill(0)] },
    400,
  );
  const castle = (await hero(null, inside)).state;
  assert.equal(castle.mapVersion, mapVersion);
  assert.equal(
    castle.enemies.length,
    20 + chambers.flatMap((r) => r.enemies).length,
  );
  await ally(null, inside);
  const jumped = [...inside.pose];
  jumped[1] += 0.8;
  jumped[11] = 0.8;
  await hero(null, { pose: jumped });
  const airborne = (await ally(null, inside)).players.find((p) => !p.me);
  assert.deepEqual(airborne.pose, jumped);
  const teammate = person(
    new T.Scene(),
    airborne,
    () => new T.Sprite(new T.SpriteMaterial({ map: new T.Texture() })),
    true,
  );
  const wrist = teammate.root.getObjectByName("Stormcoil").parent;
  const eye = new T.Vector3();
  for (let i = 0; i < 30; i++) teammate.animate(1 / 30, i * 33, eye);
  assert(Math.abs(teammate.root.scale.y - 1) < 1e-6);
  assert(Math.abs(teammate.root.position.y - 0.8) < 1e-6);
  const raised = wrist.position.y;
  teammate.receive({ ...airborne, ...inside });
  for (let i = 0; i < 30; i++) teammate.animate(1 / 30, 1000 + i * 33, eye);
  assert(teammate.root.position.y < 0.001);
  assert(wrist.position.y < raised - 0.04);
  const idle = wrist.position.x;
  teammate.receive({ ...airborne, pose: [1, ...inside.pose.slice(1)] });
  for (let i = 0; i < 6; i++) teammate.animate(1 / 30, 2000 + i * 33, eye);
  assert(Math.abs(wrist.position.x - idle) > 0.005);
  teammate.dispose();
  console.log("Passed co-op jump, landing and hand movement");
  const hit = { id: 0, round: castle.round };
  await Promise.all([hero({ ...hit, weapon: 1 }, inside), ally(hit, inside)]);
  const cleared = (await ally(null, inside)).state;
  assert.equal(cleared.enemies[0].hp, 0);
  assert.equal(cleared.shots.length, 2);
  assert.equal(
    (await hero({ ...hit, id: 1 }, { ...inside, seq: 2 })).state.enemies[1].hp,
    4,
  );
  await hero({ ...hit, weapon: 3 }, inside, 400);
  await hero(null, { pose: [...inside.pose, 2, 3] }, 400);
  const extended = [...inside.pose, 1, 1];
  await hero({ ...hit, head: 1 }, inside, 400);
  await hero({ ...hit, id: 1, weapon: 1, head: true }, { pose: extended });
  const observer = await ally(null, inside);
  assert.deepEqual(observer.players.find((p) => !p.me).pose, extended);
  assert.equal(observer.state.enemies[1].hp, 0);
  assert.equal(observer.state.enemies[1].leap, null);
  assert.equal(observer.state.shots.at(-1)[3], 1);
  assert.equal(observer.state.points, 250);
  assert.equal(observer.state.headshots, 1);
  const lastSeal = chambers.at(-1).seal;
  const remote = { pose: [0, 1.6, lastSeal, ...Array(9).fill(0)] };
  await hero({ id: 0, round: castle.round }, remote);
  assert.equal((await ally()).state.seals.at(-1), true);
  const late = guest("Late", "C-CASTLE33");
  assert.equal((await late()).state.seals.at(-1), true);
  assert.equal((await late()).state.enemies[0].hp, 0);
  assert.equal((await hero("restart")).state.round, castle.round);
  let current = (await hero(null, inside)).state;
  for (let wave = 1; wave <= 3; wave++) {
    assert.equal(current.wave, wave);
    for (let id = 0; id < current.enemies.length; id++) {
      while (current.enemies[id].hp) {
        const e = current.enemies[id];
        const pose = [e.x, 1.6, e.z, ...Array(9).fill(0)];
        const before = e.hp;
        current = (await hero({ ...hit, id, weapon: 1, head: true }, { pose }))
          .state;
        assert(current.enemies[id].hp < before);
      }
    }
    if (wave < 3) {
      assert(current.nextWave);
      assert.equal((await hero("restart", inside)).state.round, castle.round);
      await new Promise((r) => setTimeout(r, 4700));
      current = (await hero(null, inside)).state;
    }
  }
  assert.equal(current.headshots, 36);
  assert.equal(current.points, 5900);
  assert.equal((await late()).state.points, current.points);
  assert((await hero()).state.enemies.every((m) => m.hp === 0));
  const again = (await hero("restart")).state;
  assert.notEqual(again.round, castle.round);
  assert(!again.seals.some(Boolean));
  assert.equal((await late()).state.round, again.round);
  assert.equal((await ally(hit, inside)).state.enemies[0].hp, 3);
  console.log(
    `Passed co-op, checkpoints, late join, full ${castle.enemies.length}-zombie clear and replay`,
  );
  const speaker = guest("One", "C-VOICETST"),
    listener = guest("Two", "C-VOICETST"),
    silent = guest("Three", "C-VOICETST");
  const voice = { epoch: "a".repeat(32), muted: false, signals: [] };
  const own = (await listener(null, { voice })).players.find((p) => p.me).voice;
  const signal = {
    to: own.id,
    type: "offer",
    sdp: "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111",
  };
  await speaker(null, { voice: { ...voice, signals: [signal] } });
  assert.equal(
    (await listener(null, { voice })).players.find((p) => !p.me).voice.signal
      .sdp,
    signal.sdp,
  );
  assert(!(await silent()).players.some((p) => p.voice?.signal));
  await speaker(
    null,
    { voice: { ...voice, signals: [{ ...signal, sdp: "m=video" }] } },
    400,
  );
  console.log("Voice recipient and media validation passed");
  const a = guest("Ali"),
    b = guest("Дина"),
    c = guest("Max", "W-ABCDEFGH");
  await Promise.all([a(), b()]);
  const snapshot = await a();
  assert.equal(snapshot.players.length, 2);
  assert.notEqual(snapshot.players[0].slot, snapshot.players[1].slot);
  assert.equal(snapshot.players.find((p) => !p.me).name, "Дина");
  assert(!JSON.stringify(snapshot).includes("token"));
  const coords = [2.3, 1.68, 1, 0.25, 0.17, 0.15, 1.2, 0.3, 0.4, 1.1, -0.3, 0];
  await b("wave", { pose: coords });
  const other = (await a()).players.find((p) => !p.me);
  assert.deepEqual(other.pose, coords);
  assert(other.waving);
  const scene = new T.Scene();
  const figure = person(
    scene,
    other,
    () => new T.Sprite(new T.SpriteMaterial({ map: new T.Texture() })),
  );
  figure.animate(0.05, 400, new T.Vector3());
  assert(figure.root.visible);
  assert.equal(figure.name, "Дина");
  figure.receive({ ...other, pose: [3, ...coords.slice(1)] });
  figure.animate(0.05, 500, new T.Vector3());
  assert(figure.root.position.x > 2.3);
  figure.dispose();
  assert.equal(scene.children.length, 0);
  await Promise.all([a("weather"), b(0)]);
  assert.deepEqual((await a()).state.slice(0, 2), [2, 0]);
  await b(0, { seq: 3 });
  assert.equal((await a()).state[1], 0);
  assert.equal((await c()).players.length, 1);
  assert.deepEqual((await c()).state.slice(0, 2), [1, 1]);
  const garden = guest("Garden", "G-XW45ABCD");
  assert.deepEqual((await garden(1)).state, [1, 0, 2, 2]);
  await b(null, { name: "<bad>" }, 400);
  await b(null, { pose: [0] }, 400);
  await Promise.all(["Ann", "Joe", "Bo", "Ed"].map((n) => guest(n)()));
  await guest("Overflow")(null, {}, 409);
  await b(null, { leave: true });
  assert.equal((await a()).players.length, 5);
  if (db) db.exec("UPDATE guests SET seen=0; UPDATE worlds SET updated=0");
  else await new Promise((resolve) => setTimeout(resolve, 15500));
  assert.equal((await a()).players.length, 1);
  assert.equal((await a()).state[0], 1);
  console.log(
    "Passed HTTP room tests, movement, avatar, wave, concurrent actions, replay, isolation, validation, capacity, leave and expiry",
  );
} finally {
  http?.close();
}
