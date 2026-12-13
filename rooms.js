// One transaction per snapshot. Player keys stay on their own device and the server.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname != "/api/room")
      return env.ASSETS
        ? env.ASSETS.fetch(req)
        : new Response("Missing page", { status: 404 });
    if (
      req.method !== "POST" ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      return reply({ error: "POST JSON required" }, 400);
    if (Number(req.headers.get("content-length")) > 48000)
      return reply({ error: "Too large" }, 413);
    let body;
    try {
      body = await req.json();
    } catch {}
    const checked = await validate(body);
    if (checked instanceof Response) return checked;
    const { storedVoice } = checked;
    const { room, token, name, seq, pose, action, leave } = body;
    const sql = (q, ...args) => env.DB.prepare(q).bind(...args);
    if (leave) {
      await sql(
        "DELETE FROM guests WHERE room=? AND token=?",
        room,
        token,
      ).run();
      return reply({ left: true });
    }
    const castle = room[0] === "C";
    const winter = room[0] === "W";
    const packed = JSON.stringify(
      storedVoice ? { pose, voice: storedVoice } : pose,
    );
    const now = Date.now(),
      cutoff = now - lifetime;
    const start = castle
      ? fresh(now)
      : [1, ...(winter ? Array(20).fill(1) : [0, 1, 2])];
    const batch = [
      sql("DELETE FROM guests WHERE room=? AND seen<?", room, cutoff),
      sql(
        `INSERT OR IGNORE INTO guests(room,token,slot,name,pose,seen,seq,wave)
     SELECT ?,?,column1,?,?,?,0,0 FROM (VALUES(0),(1),(2),(3),(4),(5))
     WHERE column1 NOT IN (SELECT slot FROM guests WHERE room=?) AND NOT EXISTS(SELECT 1 FROM guests WHERE room=? AND token=?) LIMIT 1`,
        room,
        token,
        name,
        packed,
        now,
        room,
        room,
        token,
      ),
      sql(
        `INSERT INTO worlds(room,state,updated) VALUES(?,?,?) ON CONFLICT(room) DO UPDATE SET
    state=CASE WHEN updated<? THEN excluded.state ELSE state END,updated=excluded.updated`,
        room,
        JSON.stringify(start),
        now,
        cutoff,
      ),
    ];
    if (!castle && action !== null && action !== "wave") {
      const path = "$[" + (action === "weather" ? 0 : 1 + action) + "]";
      batch.push(
        sql(
          `UPDATE worlds SET state=json_set(state,?,(json_extract(state,?)+1)%?) WHERE room=?
      AND EXISTS (SELECT 1 FROM guests WHERE room=? AND token=? AND seq<?)`,
          path,
          path,
          action === "weather" ? 3 : winter ? 2 : 5,
          room,
          room,
          token,
          seq,
        ),
      );
    }
    if (seq === 1) {
      batch.push(
        sql("DELETE FROM guests WHERE seen<?", cutoff),
        sql("DELETE FROM worlds WHERE updated<?", cutoff),
      );
    }

    batch.push(
      sql(
        `UPDATE guests SET pose=?,seen=?,seq=?,wave=CASE WHEN ? THEN ? ELSE wave END WHERE room=? AND token=? AND seq<?`,
        packed,
        now,
        seq,
        action === "wave" ? 1 : 0,
        now,
        room,
        token,
        seq,
      ),
      sql("SELECT state FROM worlds WHERE room=?", room),
      sql(
        "SELECT slot,name,pose,token=? AS me,wave>? AS waving FROM guests WHERE room=? ORDER BY slot",
        token,
        now - 2300,
        room,
      ),
    );
    const result = await env.DB.batch(batch);
    const rows = result
      .at(-1)
      .results.map((p) => ({ ...p, data: JSON.parse(p.pose) }));
    const players = publicPlayers(rows);
    if (!players.some((p) => p.me))
      return reply({ error: "Room full · 6 players" }, 409);
    if (castle) {
      let previous = result.at(-2).results[0].state;
      const party = players.map((p) => ({
        x: p.pose[0],
        z: p.pose[2],
        sprint: !!p.pose[13],
        slot: p.slot,
        me: p.me,
      }));
      const mine = party.find((p) => p.me);
      // The compare-and-swap serializes simultaneous hits without a dedicated host.
      for (let attempt = 0; attempt < 6; attempt++) {
        let game = JSON.parse(previous);
        const newMap =
          game.mapVersion !== mapVersion ||
          game.enemies.length !== spawns.length ||
          game.seals?.length !== chambers.length;
        if (newMap) game = fresh(now);
        const tick = Math.max(game.time, Date.now());
        const key = token.slice(0, 16);
        game.last ??= {};
        const event =
          action && action !== "wave" && seq > (game.last[key] || 0);
        if (!event && tick - game.time < 85 && !newMap) {
          delete game.last;
          return reply({ state: game, players });
        }
        advance(game, party, tick);
        if (event) {
          if (action === "restart") {
            if (!game.nextWave && game.enemies.every((m) => !m.hp))
              game = fresh(tick + 1);
          } else if (action === "alert") noise(game, mine, tick);
          else strike(game, action, mine, tick);
          game.last ??= {};
          game.last[key] = seq;
          if (Object.keys(game.last).length > 24)
            delete game.last[Object.keys(game.last)[0]];
        }
        const stored = await sql(
          "UPDATE worlds SET state=? WHERE room=? AND state=?",
          JSON.stringify(game),
          room,
          previous,
        ).run();
        if (stored.meta?.changes || stored.changes) {
          delete game.last;
          return reply({ state: game, players });
        }
        previous = (
          await sql("SELECT state FROM worlds WHERE room=?", room).first()
        ).state;
      }
      return reply({ error: "Retry" }, 503);
    }
    return reply({
      state: JSON.parse(result.at(-2).results[0].state),
      players,
    });
  },
};
