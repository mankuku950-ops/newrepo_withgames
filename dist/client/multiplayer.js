import { mapVersion, landing } from "./chambers.js";
import { roomTransport } from "./transport.js";
import { voiceChat } from "./voice.js";
import * as T from "./vendor/three.module.min.js";
import { person } from "./people.js";
const $ = (id) => document.getElementById(id);
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (v) => alphabet[v % 32],
  ).join("");
export function multiplayer({
  scene,
  snowy,
  castle,
  rig,
  camera,
  renderer,
  controllers,
  apply,
  spawn,
  gear,
}) {
  const voice = voiceChat();
  const invite = new URL(location.href).searchParams.get("room")?.toUpperCase();
  const code = $("code"),
    name = $("nickname"),
    notice = $("presence"),
    list = $("roster");
  const peers = new Map(),
    forward = new T.Vector3(),
    head = new T.Vector3(),
    palm = new T.Vector3();
  let session = null,
    slot = 0,
    held = false;
  if (invite && /^[A-Z0-9]{8}$/.test(invite)) {
    code.value = invite;
    $("friends").open = true;
  }
  const pose = () => {
    const c = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
    if (renderer.xr.isPresenting) {
      head.setFromMatrixPosition(c.matrixWorld);
      forward.set(0, 0, -1).transformDirection(c.matrixWorld);
    } else {
      camera.getWorldPosition(head);
      camera.getWorldDirection(forward);
    }
    const yaw = Math.atan2(-forward.x, -forward.z),
      pitch = Math.asin(T.MathUtils.clamp(forward.y, -1, 1));
    const data = [
      head.x,
      head.y,
      head.z,
      yaw,
      pitch,
      0,
      0,
      0,
      0,
      0,
      0,
      rig.position.y,
    ];
    for (const controller of controllers) {
      if (
        !renderer.xr.isPresenting ||
        !controller.visible ||
        !controller.userData.side
      )
        continue;
      controller.getWorldPosition(palm).sub(head);
      const j = controller.userData.side === "left" ? 5 : 8;
      data[j] = palm.x * Math.cos(yaw) - palm.z * Math.sin(yaw);
      data[j + 1] = palm.y + head.y - rig.position.y;
      data[j + 2] = palm.x * Math.sin(yaw) + palm.z * Math.cos(yaw);
    }
    if (castle) data.push(...gear());
    return data.map((v) => Math.round(v * 1000) / 1000);
  };
  function address(room) {
    const u = new URL(location.href);
    if (room) u.searchParams.set("room", room);
    else u.searchParams.delete("room");
    history.replaceState(null, "", u);
  }
  function leave(message = "Solo mode") {
    voice.stop();
    const old = session;
    session = null;
    slot = 0;
    if (old) {
      clearTimeout(old.timer);
      old.transport.close();
      fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: old.room, token: old.token, leave: true }),
        keepalive: true,
      }).catch(() => {});
    }
    peers.forEach((p) => p.dispose());
    peers.clear();
    $("lobby").hidden = false;
    $("online").hidden = true;
    list.textContent = "";
    notice.textContent = message;
    address(null);
  }
  async function poll(s) {
    if (s !== session || s.busy) return;
    s.busy = true;
    const action = s.queue[0] ?? null;
    const current =
        castle && !s.joined ? [0, 1.6, 4, ...Array(9).fill(0)] : pose(),
      sig = current.join(",");
    let delay = 300;
    try {
      const response = await s.transport.send({
        mapVersion: castle ? mapVersion : undefined,
        token: s.token,
        room: s.room,
        name: s.name,
        seq: s.seq,
        pose: current,
        voice: voice.snapshot(),
        action,
      });
      if (s !== session) return;
      if ([400, 403, 409, 413].includes(response.status)) {
        const msg = await response.json();
        if (s === session) leave(msg.error);
        return;
      }
      if (!response.ok) throw Error("Server unavailable");
      const { state, players } = await response.json();
      if (s !== session) return;
      if (castle && state.mapVersion !== mapVersion) {
        leave("Castle updated. Reload the page and rejoin.");
        return;
      }
      const me = players.find((x) => x.me);
      const replay = castle && s.round !== undefined && s.round !== state.round;
      if (!s.joined || slot !== me.slot || replay) {
        slot = me.slot;
        spawn(slot, castle ? landing(state.seals, slot) : undefined);
        s.joined = true;
      }
      if (castle) s.round = state.round;
      s.seq++;
      s.failures = 0;
      if (action !== null) s.queue.shift();
      apply(state, players);
      void voice.sync(players);
      for (const [key, peer] of peers)
        if (
          !players.some((x) => !x.me && x.slot === key && x.name === peer.name)
        ) {
          peer.dispose();
          peers.delete(key);
        }
      for (const other of players.filter((x) => !x.me)) {
        if (!peers.has(other.slot))
          peers.set(other.slot, person(scene, other, undefined, castle));
        peers.get(other.slot).receive(other);
      }
      notice.textContent =
        "Room " + s.room.slice(2) + " · " + players.length + "/6";
      list.textContent = players
        .map(
          (x) =>
            x.name +
            (x.voice ? (x.voice.muted ? " [muted]" : " [mic]") : "") +
            (x.me ? " (you)" : "") +
            (x.waving ? " 👋" : ""),
        )
        .join(" · ");
      delay = s.queue.length
        ? 15
        : castle
          ? 145
          : players.length === 1
            ? 1100
            : s.sig === sig
              ? 420
              : 180;
      s.sig = sig;
    } catch {
      if (s !== session) return;
      s.failures++;
      if (s.failures >= 2) voice.stop("Voice paused. Rejoin once online.");
      if (s.failures > 5) {
        leave("Could not connect. Check your network and rejoin.");
        return;
      }
      notice.textContent = "Reconnecting · " + s.room.slice(2);
      delay = Math.min(4000, 500 * s.failures);
    } finally {
      s.busy = false;
      if (session === s) s.timer = setTimeout(() => poll(s), delay);
    }
  }
  function join(newRoom) {
    if (session) return;
    const nick = name.value.trim();
    if (!/^[-\p{L}\p{M}\p{N} _’']{1,18}$/u.test(nick)) {
      notice.textContent = "Enter a nickname (1–18 letters or numbers)";
      name.focus();
      return;
    }
    const key = newRoom ? randomCode() : code.value.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(key)) {
      notice.textContent = "Enter the 8-character room code";
      code.focus();
      return;
    }
    session = {
      room: (castle ? "C-" : snowy ? "W-" : "G-") + key,
      name: nick,
      token: crypto.randomUUID().replaceAll("-", ""),
      queue: [],
      seq: 1,
      failures: 0,
    };
    session.transport = roomTransport(session.room);
    address(key);
    code.value = key;
    document.activeElement?.blur();
    $("lobby").hidden = true;
    $("online").hidden = false;
    notice.textContent = "Connecting · " + key;
    poll(session);
  }
  function send(action) {
    if (!session) return false;
    if (session.queue.length < 12) session.queue.push(action);
    if (!session.busy) {
      clearTimeout(session.timer);
      poll(session);
    }
    return true;
  }
  $("create").onclick = () => join(true);
  $("join").onclick = () => join(false);
  $("leave").onclick = () => leave();
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $("copy").textContent = "Link copied";
      setTimeout(() => ($("copy").textContent = "Copy invite"), 1800);
    } catch {
      prompt("Copy the room link", location.href);
    }
  };
  $("wave").onclick = () => send("wave");
  window.addEventListener("keydown", (e) => {
    if (!e.repeat && e.code === "KeyH" && e.target.tagName !== "INPUT")
      send("wave");
  });
  window.addEventListener("pagehide", () => {
    if (session) leave();
  });
  return {
    send,
    toggleMute: voice.toggle,
    get mic() {
      return voice.label;
    },
    get active() {
      return !!session;
    },
    respawn(point) {
      spawn(slot, point);
    },
    get slot() {
      return slot;
    },
    frame(dt, time) {
      peers.forEach((peer) => peer.animate(dt, time, head));
    },
    waveButton(pressed) {
      if (pressed && !held) send("wave");
      held = pressed;
    },
  };
}
