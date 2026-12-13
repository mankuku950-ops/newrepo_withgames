// Shared by both hosting options. Never expose tokens or another peer's SDP.
import { northWall, mapVersion } from "./dist/client/chambers.js";
import { spawns } from "./dist/client/siege.js";
export const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const lifetime = 15000;

export async function validate(body) {
  if (!body || typeof body !== "object")
    return reply({ error: "Invalid request" }, 400);
  const { room, token, name, seq, pose, action, leave } = body;
  if (
    typeof room !== "string" ||
    !/^[WGC]-[A-Z0-9]{8}$/.test(room) ||
    typeof token !== "string" ||
    !/^[a-f0-9]{32}$/.test(token)
  )
    return reply({ error: "Check the room code" }, 400);
  if (leave) return {};
  const castle = room[0] === "C";
  if (castle && body.mapVersion !== mapVersion)
    return reply({ error: "Castle updated. Reload the page and rejoin." }, 409);
  const winter = room[0] === "W",
    count = castle ? 0 : winter ? 20 : 3;
  if (
    typeof name !== "string" ||
    !/^[-\p{L}\p{M}\p{N} _’']{1,18}$/u.test(name) ||
    !name.trim() ||
    !Number.isSafeInteger(seq) ||
    seq < 1 ||
    !Array.isArray(pose) ||
    !(
      pose.length === 12 ||
      (castle &&
        pose.length === 14 &&
        [0, 1, 2].includes(pose[12]) &&
        [0, 1].includes(pose[13]))
    ) ||
    !pose.every(
      (n, i) =>
        Number.isFinite(n) &&
        (castle && i === 2 ? n >= northWall - 4 && n < 100 : Math.abs(n) < 100),
    ) ||
    !(
      action === null ||
      (castle &&
        (action === "restart" ||
          action === "alert" ||
          (action &&
            Number.isSafeInteger(action.round) &&
            (action.weapon === undefined ||
              [0, 1, 2].includes(action.weapon)) &&
            (action.head === undefined || typeof action.head === "boolean") &&
            Number.isInteger(action.id) &&
            action.id >= 0 &&
            action.id < spawns.length))) ||
      action === "wave" ||
      (action === "weather" && winter) ||
      (Number.isInteger(action) && action >= 0 && action < count)
    )
  )
    return reply({ error: "Check nickname or controls" }, 400);
  let storedVoice = null;
  if (body.voice) {
    const { epoch, muted, signals } = body.voice;
    if (
      typeof epoch !== "string" ||
      !/^[a-f0-9]{32}$/.test(epoch) ||
      !Array.isArray(signals) ||
      signals.length > 5 ||
      !signals.every(
        (m) =>
          m &&
          typeof m.to === "string" &&
          /^[a-f0-9]{32}$/.test(m.to) &&
          ["offer", "answer"].includes(m.type) &&
          typeof m.sdp === "string" &&
          m.sdp.length < 7800 &&
          !m.sdp.includes("m=video") &&
          m.sdp.includes("m=audio"),
      )
    )
      return reply({ error: "Invalid voice description" }, 400);
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(room + token + epoch),
    );
    const id = Array.from(new Uint8Array(digest, 0, 16), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    storedVoice = {
      id,
      epoch,
      muted: !!muted,
      signals: signals.map(({ to, type, sdp }) => ({ to, type, sdp })),
    };
  }
  return { storedVoice };
}

export function publicPlayers(rows) {
  const myVoice = rows.find((p) => p.me)?.data.voice;
  return rows.map(({ data, pose, ...p }) => {
    const v = data.voice;
    let voice;
    if (v) {
      voice = { id: v.id, muted: v.muted };
      if (p.me) voice.epoch = v.epoch;
      else if (myVoice) {
        const signal = v.signals.find((m) => m.to === myVoice.id);
        if (signal) voice.signal = { type: signal.type, sdp: signal.sdp };
      }
    }
    return { ...p, pose: data.pose || data, voice };
  });
}
