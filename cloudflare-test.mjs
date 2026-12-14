import { mapVersion, chambers } from "./dist/client/chambers.js";
// Run against Wrangler in a separate terminal. Only use a local test server.
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { roomTransport } from "./dist/client/transport.js";

const url = "http://127.0.0.1:8787";
const home = await fetch(url);
assert.equal(home.url, url + "/?castle");
assert.match(await home.text(), /Blackthorn/);
for (const file of [
  "main.js",
  "?winter",
  "?garden",
  "space/",
  "eldrath/",
  "eldrath/main.js",
  "eldrath/?court",
  "eldrath/wings.js",
  ...["winter", "census", "babel", "wedding", "harvest", "toledo"].map(
    (name) => "eldrath/art/" + name + ".webp",
  ),
  "eldrath/valley.js",
  "eldrath/land.js",
  "eldrath/buildings.js",
  "eldrath/kit.js",
  "eldrath/weather.js",
  "eldrath/audio.js",
  "eldrath/aerial_grass_rock.webp",
  "space/space.js",
  "space/lens.js",
  "space/space.css",
  "space/sky.webp",
  "space/gas.webp",
  "transport.js",
  "keep/moon.glb",
  "keep/ember.glb",
  "keep/hunter.glb",
  "keep/storm.wav",
])
  assert.equal((await fetch(url + "/" + file)).status, 200);
for (const file of ["cloudflare.js", "package.json", "rooms.js", ".env"])
  assert.equal((await fetch(url + "/" + file)).status, 404);
const wrong = await fetch(url + "/api/room", {
  method: "POST",
  headers: { Origin: "https://wrong.example" },
  body: "{}",
});
assert.equal(wrong.status, 403);
const room = "C-" + crypto.randomUUID().slice(0, 8).toUpperCase();
const a = roomTransport(room, url),
  b = roomTransport(room, url);
const make = (name) => ({
  mapVersion,
  room,
  name,
  token: crypto.randomUUID().replaceAll("-", ""),
  seq: 1,
  action: null,
  pose: [0, 1.6, -19, 0, 0, 0, 0, 0, 0, 0, 0, 0],
});
const red = make("One"),
  blue = make("Two");
try {
  const start = await (await a.send(red)).json();
  assert.equal((await (await b.send(blue)).json()).players.length, 2);
  for (let i = 0; i < 100 && !(a.connected && b.connected); i++)
    await sleep(50);
  assert(a.connected && b.connected, "Both clients should upgrade");
  const action = { id: 0, round: start.state.round, weapon: 1 };
  const hit = { ...red, seq: 2, action };
  assert.equal((await (await a.send(hit)).json()).state.enemies[0].hp, 1);
  assert.equal(
    (await (await b.send({ ...blue, seq: 2 })).json()).state.enemies[0].hp,
    1,
  );
  const waypoint = [0, 1.6, chambers.at(-1).seal, ...Array(9).fill(0)];
  await sleep(110);
  const visit = await b.send({
    ...blue,
    seq: 3,
    pose: waypoint,
  });
  assert.equal((await visit.json()).state.seals.at(-1), true);
  assert.equal(
    (await (await a.send({ ...red, seq: 3 })).json()).state.seals.at(-1),
    true,
  );
  // The server rejects a message that exceeds its limit and closes the socket.
  // The next valid request retries the same action over HTTP without double damage.
  const large = await a.send({ ...hit, padding: "x".repeat(49000) });
  assert.equal(large.status, 413);
  assert(!a.connected);
  assert.equal((await (await a.send(hit)).json()).state.enemies[0].hp, 1);
  assert.equal(
    (await (await b.send({ ...blue, seq: 4, action })).json()).state.enemies[0]
      .hp,
    0,
  );
  assert.equal((await b.send({ ...blue, room: "W-12345678" })).status, 400);
  console.log(
    "Cloudflare routes, two WebSockets, shared state, HTTP fallback and room isolation passed",
  );
} finally {
  a.close();
  b.close();
}
process.env.ROOM_TEST_URL = url;
await import("./multiplayer-test.mjs");
