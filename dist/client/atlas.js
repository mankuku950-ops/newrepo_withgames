import { solid, zone, leapPose } from "./siege.js";
import { chambers, northWall } from "./chambers.js";
import { drops } from "./arsenal.js";
import * as T from "./vendor/three.module.min.js";
export function atlas(controllers, renderer) {
  const toggle = document.querySelector("#atlas"),
    canvas = toggle.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const tiles = document.createElement("canvas"),
    ink = tiles.getContext("2d");
  const length = 10 - northWall;
  tiles.width = 56 * 6;
  tiles.height = length * 6;
  // Rasterise the collision layout once, including doors, columns and walls.
  for (let i = 0; i < tiles.width; i++)
    for (let j = 0; j < tiles.height; j++) {
      const x = i / 6 - 28,
        z = j / 6 + northWall;
      if (solid(x, z, 0)) continue;
      ink.fillStyle = solid(x, z, 0.29)
        ? "#c8ac82"
        : i % 6 === 0 || j % 6 === 0
          ? "#314353"
          : "#2b3946";
      ink.fillRect(i, j, 1, 1);
    }
  const front = new T.Vector3();
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const wrist = new T.Mesh(
    new T.PlaneGeometry(0.18, 0.18),
    new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
  );
  wrist.position.set(0, 0.14, -0.12);

  let full = false,
    next = 0;
  function expand() {
    full = !full;
    toggle.classList.toggle("expanded", full);
    toggle.setAttribute("aria-expanded", String(full));
    toggle.blur();
    next = 0;
  }
  toggle.onclick = expand;
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyN" && e.target.tagName !== "INPUT" && !e.repeat)
      expand();
  });
  function dot(x, y, r, fill, stroke = "#090d17") {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  return (time, eye, camera, game, party, owned, roomTime) => {
    if (time < next) return;
    next = time + 80;
    const h = full ? 690 : 314;
    if (canvas.height !== h) canvas.height = h;
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, 314, h);
    if (renderer.xr.isPresenting) {
      const hand = controllers.find((c) => c.userData.side === "left");
      if (hand && wrist.parent !== hand) hand.add(wrist);
      tex.needsUpdate = true;
    } else wrist.removeFromParent();
    const scale = full ? (h - 32) / length : 6.45;
    const midX = full ? 0 : eye.x,
      midZ = full ? northWall + length / 2 : eye.z - 6;
    const X = (x) => 157 + (x - midX) * scale,
      Y = (z) => h / 2 + (z - midZ) * scale;
    ctx.drawImage(tiles, X(-28), Y(northWall), 56 * scale, length * scale);
    for (const [i, room] of chambers.entries())
      dot(X(0), Y(room.seal), 5, game.seals[i] ? "#fac860" : "#81f4ff");
    for (const p of drops)
      if (!owned.has(p.id)) {
        ctx.fillStyle = "#ffc967";
        ctx.fillRect(X(p.x) - 4, Y(p.z) - 4, 8, 8);
      }
    for (const p of party)
      if (!p.me) dot(X(p.pose[0]), Y(p.pose[2]), 6, "#78daff");
    let offscreen;
    for (const m of game.enemies) {
      if (!m.hp) continue;
      const v = m.leap ? leapPose(m.leap, roomTime) : m;
      const x = X(v.x),
        y = Y(v.z);
      if (!full && (x < 8 || x > 306 || y < 8 || y > 306)) {
        const d = Math.hypot(eye.x - v.x, eye.z - v.z);
        if (!offscreen || d < offscreen.d) offscreen = { x, y, d };
        continue;
      }
      const c = m.boss
        ? "#ffb139"
        : m.spider
          ? "#ff9149"
          : m.hunter
            ? "#dc90ff"
            : "#ff465a";
      if (m.alert)
        dot(x, y, 10 + 2 * Math.sin(time * 0.009), c + "38", c + "77");
      dot(
        x,
        y,
        m.boss ? 9 : m.hunter ? 7 : 5,
        m.buried ? "#14131d" : c,
        m.buried ? c : "#270c19",
      );
    }
    const x = X(eye.x),
      y = Y(eye.z);
    if (offscreen) {
      const dx = offscreen.x - x,
        dy = offscreen.y - y;
      const k = Math.min(
        dx ? (dx > 0 ? 301 - x : 13 - x) / dx : Infinity,
        dy ? (dy > 0 ? 301 - y : 13 - y) / dy : Infinity,
      );
      if (Number.isFinite(k))
        dot(x + k * dx, y + k * dy, 6, "#ff4d65", "#fce2b4");
    }
    camera.getWorldDirection(front);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(front.x, -front.z));
    const cone = ctx.createRadialGradient(0, 0, 0, 0, 0, 81);
    cone.addColorStop(0, "#84ffe2aa");
    cone.addColorStop(1, "#84ffe200");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 81, -2.15, -0.99);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 11);
    ctx.lineTo(0, 7);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.strokeStyle = "#0c2733";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#87ffdc";
    ctx.fill();
    ctx.restore();
    ctx.font = "bold 19px system-ui";
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffde9f";
    ctx.fillText("N", 12, 25);
    if (full) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff4ca";
      ctx.font = "bold 13px system-ui";
      for (const z of [-7, -18, -38, ...chambers.map((room) => room.center)])
        ctx.fillText(zone(0, z).toUpperCase(), 157, Y(z));
    }
  };
}
