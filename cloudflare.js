// The browser and API use one origin. Only dist/client is public.
import { DurableObject } from "cloudflare:workers";
import { advance, fresh, strike, noise } from "./dist/client/siege.js";
import { lifetime, publicPlayers, reply, validate } from "./protocol.js";

const maxBytes = 48000;
const tooLarge = () => reply({ error: "Too large" }, 413);
const invalid = () => reply({ error: "Invalid request" }, 400);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/" && !url.search)
      return Response.redirect(new URL("/?castle", url), 302);
    if (url.pathname !== "/api/room") return env.ASSETS.fetch(request);
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin)
      return reply({ error: "Wrong origin" }, 403);
    if (request.headers.get("Upgrade")?.toLowerCase() === "websocket") {
      const room = url.searchParams.get("room");
      if (!room || !/^[WGC]-[A-Z0-9]{8}$/.test(room)) return invalid();
      return env.ROOMS.getByName(room).fetch(request);
    }
    if (
      request.method !== "POST" ||
      !request.headers.get("Content-Type")?.startsWith("application/json")
    )
      return invalid();
    const length = Number(request.headers.get("Content-Length"));
    if (!length || length > maxBytes) return tooLarge();
    let body;
    try {
      body = await request.json();
    } catch {
      return invalid();
    }
    if (
      typeof body?.room !== "string" ||
      !/^[WGC]-[A-Z0-9]{8}$/.test(body.room)
    )
      return invalid();
    const response = await env.ROOMS.getByName(body.room).update(body);
    const result = new Response(response.body, response);
    result.headers.set("X-Room-Socket", "1");
    return result;
  },
};

// One live room per scene + invite code. State is intentionally ephemeral.
// All mutations after validation are synchronous, so concurrent moves serialize.
export class GameRoom extends DurableObject {
  guests = new Map();
  updated = 0;

  fetch(request) {
    const room = new URL(request.url).searchParams.get("room");
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    // A sleeping browser must not keep the room running indefinitely.
    const expire = () => server.close(1000, "Idle room");
    let idle = setTimeout(expire, lifetime);
    server.addEventListener("close", () => clearTimeout(idle));
    server.addEventListener("message", async ({ data }) => {
      if (
        typeof data !== "string" ||
        data.length > maxBytes ||
        new TextEncoder().encode(data).length > maxBytes
      )
        return server.close(1009, "Invalid message");
      clearTimeout(idle);
      idle = setTimeout(expire, lifetime);
      let payload;
      try {
        payload = JSON.parse(data);
      } catch {}
      const response =
        payload?.room === room ? await this.update(payload) : invalid();
      if (server.readyState === WebSocket.OPEN)
        server.send(JSON.stringify([response.status, await response.json()]));
    });
    return new Response(null, { status: 101, webSocket: client });
  }

  async update(body) {
    const checked = await validate(body);
    if (checked instanceof Response) return checked;
    const { token, name, pose, seq, action, leave, room } = body;
    if (leave) {
      this.guests.delete(token);
      return reply({ left: true });
    }
    const now = Date.now();
    const castle = room.startsWith("C-"),
      winter = room.startsWith("W-");
    for (const [key, guest] of this.guests)
      if (now - guest.seen > lifetime) this.guests.delete(key);
    if (now - this.updated > lifetime)
      this.state = castle
        ? fresh(now)
        : [1, ...(winter ? Array(20).fill(1) : [0, 1, 2])];
    const old = this.guests.get(token);
    if (!old && this.guests.size >= 6)
      return reply({ error: "Room full · 6 players" }, 409);
    const slot =
      old?.slot ??
      [0, 1, 2, 3, 4, 5].find(
        (id) => !Array.from(this.guests.values()).some((p) => p.slot === id),
      );
    const next = seq > (old?.seq ?? 0);
    if (next)
      this.guests.set(token, {
        seq,
        seen: now,
        slot,
        name,
        wave: action === "wave" ? now : old?.wave,
        data: { pose, voice: checked.storedVoice },
      });
    this.updated = now;
    const rows = Array.from(this.guests, ([key, p]) => ({
      slot: p.slot,
      name: p.name,
      data: p.data,
      me: key === token,
      waving: now - p.wave < 2300,
    })).sort((a, b) => a.slot - b.slot);
    const players = publicPlayers(rows);
    const event = next && action !== null && action !== "wave";
    if (castle && (event || now - this.state.time >= 85)) {
      const party = players.map((p) => ({
        x: p.pose[0],
        z: p.pose[2],
        sprint: !!p.pose[13],
        slot: p.slot,
        me: p.me,
      }));
      advance(this.state, party, now);
      if (event && action === "restart") {
        if (!this.state.nextWave && this.state.enemies.every((m) => !m.hp))
          this.state = fresh(now + 1);
      } else if (event && action === "alert")
        noise(
          this.state,
          party.find((p) => p.me),
          now,
        );
      else if (event)
        strike(
          this.state,
          action,
          party.find((p) => p.me),
          now,
        );
    } else if (!castle && event) {
      const index = action === "weather" ? 0 : 1 + action;
      this.state[index] =
        (this.state[index] + 1) % (index === 0 ? 3 : winter ? 2 : 5);
    }
    return reply({ state: this.state, players });
  }
}
