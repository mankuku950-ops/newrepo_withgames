import { firstPerson } from "./hands.js";
import { impacts } from "./impacts.js";
import { landing, chambers } from "./chambers.js";
import * as T from "./vendor/three.module.min.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { walker } from "./walkers.js";

import { fortress } from "./fortress.js";
import { fresh, advance, strike, clearPath, zone } from "./siege.js";
import { effects, encounters } from "./effects.js";
import { pulse, animatePulse, tip, automatic } from "./pulse.js";

export function night(scene, camera, rig, controllers, renderer) {
  const audio = effects(),
    encounter = encounters(audio.play, clearPath);
  const cadence = automatic();
  const surfaces = [],
    sparks = impacts(scene);
  const cross = document.querySelector("#cross"),
    marker = document.querySelector("#hit");
  const scenery = fortress(scene, true, surfaces),
    hud = document.querySelector("#score");
  const eye = new T.Vector3(),
    hands = firstPerson(camera, renderer),
    right = new T.Group(),
    heldModel = pulse();
  right.add(heldModel);
  const panel = document.createElement("canvas");
  panel.width = 512;
  panel.height = 96;
  const pen = panel.getContext("2d"),
    map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  const display = new T.Mesh(
    new T.PlaneGeometry(0.29, 0.055),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  display.position.set(0, 0.125, -0.18);
  right.add(display);
  let game = fresh(Date.now()),
    hearts = 3,
    invincible = 0,
    firedAt = -Infinity,
    ready = false,
    lastText = "",
    party = [],
    lastShot = 0,
    models,
    lastSeals = 0,
    noticeUntil = 0,
    notice = "";
  const footprint = new T.CircleGeometry(0.54, 18);
  const markerGeometry = new T.BoxGeometry(0.24, 0.116, 0.08);
  const group = game.enemies.map((m, i) => {
    const node = new T.Group();
    node.position.set(m.x, 0, m.z);
    scene.add(node);
    const disk = new T.Mesh(
      footprint,
      new T.MeshBasicMaterial({
        color: 0x030409,
        transparent: true,
        opacity: 0.63,
        depthWrite: false,
      }),
    );
    disk.rotation.x = -Math.PI / 2;
    disk.position.y = 0.045;
    node.add(disk);
    const marker = new T.Mesh(
      markerGeometry,
      new T.MeshBasicMaterial({ color: 0xf13846 }),
    );
    marker.position.y = 2.04;
    node.add(marker);
    return { node, marker, hp: 2 };
  });
  const loader = new GLTFLoader();
  Promise.all(
    ["realistic-zombie-man", "zombie-woman-character"].map((name) =>
      loader.loadAsync("./keep/" + name + ".glb"),
    ),
  )
    .then((loaded) => {
      models = loaded;
      ready = true;
    })
    .catch((e) => {
      hud.textContent = "Undead unavailable. Reload to retry.";
      console.error(e);
    });
  const beams = Array.from({ length: 7 }, () => {
    const beam = new T.Mesh(
      new T.CylinderGeometry(0.013, 0.017, 1, 6),
      new T.MeshBasicMaterial({
        color: 0x70ffff,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    );
    beam.visible = false;
    scene.add(beam);
    return beam;
  });
  let beamIndex = 0;
  const axis = new T.Vector3(0, 1, 0);
  function trace(a, b) {
    const line = beams[beamIndex++ % beams.length];
    line.position.lerpVectors(a, b, 0.5);
    line.scale.set(1, a.distanceTo(b), 1);
    line.quaternion.setFromUnitVectors(axis, b.clone().sub(a).normalize());
    line.visible = true;
    line.material.opacity = 1;
  }
  const count = () => game.enemies.filter((e) => e.hp > 0).length;
  function apply(state, players) {
    if (state?.enemies?.length !== group.length) return;
    const first = game.round !== state.round;
    if (first) {
      encounter.reset();
      // A late join is a snapshot, not a burst of old defeat sounds.
      group.forEach((e, i) => {
        const m = state.enemies[i];
        e.hp = m.hp;
        e.expire = m.hp ? 0 : -1;
        e.node.visible = !!m.hp;
        e.node.position.set(m.x, 0, m.z);
      });
      hearts = 3;
      invincible = noticeUntil = lastSeals = 0;
      lastShot = state.time;
    }
    game = state;
    party = players;
    for (const [slot, id, time] of game.shots) {
      const p = players.find((p) => p.slot === slot);
      if (time > lastShot && p && !p.me) {
        const from = { x: p.pose[0], z: p.pose[2] };
        if (Math.hypot(eye.x - from.x, eye.z - from.z) < 24)
          audio.play("pulse", from, 0.32);
        trace(
          new T.Vector3(...p.pose.slice(0, 3)).add(new T.Vector3(0, -0.32, 0)),
          group[id].node.position.clone().add(new T.Vector3(0, 1, 0)),
        );
      }
      lastShot = Math.max(lastShot, time);
    }
  }
  function restart(room) {
    if (count() === 0 && !room.send("restart")) {
      room.respawn();
      apply(fresh(Date.now()), []);
    }
  }
  const bounds = new T.Box3(),
    impact = new T.Vector3();
  function fire(ray, room, assist = false, held = false) {
    if (!ready) return;
    if (!count()) {
      if (!held) restart(room);
      return;
    }
    const now = performance.now();
    if (!cadence(now)) return;
    firedAt = now;
    audio.play("pulse", null, 0.53);
    let assisted = false,
      dist = 38,
      id = -1;
    for (const [i, e] of group.entries()) {
      if (!game.enemies[i].hp || !e.node.visible) continue;
      const v = e.node.position;
      bounds.min.set(v.x - 0.48, 0, v.z - 0.48);
      bounds.max.set(v.x + 0.48, 1.96, v.z + 0.48);
      if (
        ray.ray.intersectBox(bounds, impact) &&
        clearPath(ray.ray.origin, v)
      ) {
        const length = impact.distanceTo(ray.ray.origin);
        if (length < dist) {
          dist = length;
          id = i;
        }
      }
    }
    if (id < 0 && assist) {
      let best = 0.994;
      const target = new T.Vector3();
      group.forEach((e, i) => {
        if (!game.enemies[i].hp || !e.node.visible) return;
        target.copy(e.node.position);
        target.y = 1.15;
        const delta = target.clone().sub(ray.ray.origin),
          d = delta.length(),
          dot = delta.normalize().dot(ray.ray.direction);
        if (dot > best && d < 26 && clearPath(ray.ray.origin, target)) {
          assisted = true;
          best = dot;
          id = i;
          dist = d;
        }
      });
    }
    const vr = renderer.xr.isPresenting;
    const from = new T.Vector3(),
      end = new T.Vector3();
    if (vr) from.copy(ray.ray.origin).addScaledVector(ray.ray.direction, -tip);
    else {
      hands.origin(from);
      cross.animate([{ scale: "1.48" }, { scale: "1" }], 105);
    }
    if (assisted) {
      end.copy(group[id].node.position);
      end.y = 1.15;
    } else ray.ray.at(dist, end);
    // A missed pulse stops on masonry instead of travelling through the wall.
    if (id < 0) {
      const surface = ray.intersectObjects(surfaces, false)[0];
      if (surface && surface.distance < dist) {
        end.copy(surface.point);
        sparks.burst(end, false);
      }
    }
    trace(from, end);
    if (id >= 0) {
      sparks.burst(end, true);
      if (!vr) {
        const screen = end.clone().project(camera);
        marker.style.left = 50 + screen.x * 50 + "%";
        marker.style.top = 50 - screen.y * 50 + "%";
        marker.style.color = game.enemies[id].hp === 1 ? "#ffb34f" : "#fff";
        marker.animate(
          [
            { opacity: 1, scale: "1.4" },
            { opacity: 0, scale: "0.75" },
          ],
          205,
        );
      }
      const action = { id, round: game.round };
      if (!room.send(action)) strike(game, action, eye, Date.now());
      group[id].flash = performance.now() + 140;
    }
  }
  function step(t, dt, room, motion) {
    const vr = renderer.xr.isPresenting;
    const age = performance.now() - firedAt;
    if (vr) animatePulse(heldModel, age, dt);
    else hands.update(t, dt, motion, age);
    sparks.step(dt);
    if (vr) {
      const c =
        controllers.find((c) => c.userData.side === "right") || controllers[0];
      if (right.parent !== c) c.add(right);
      eye.setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);
    } else camera.getWorldPosition(eye);

    audio.listen(t, eye, vr ? renderer.xr.getCamera() : camera);
    for (const beam of beams)
      if (beam.visible) {
        beam.material.opacity -= dt * 8;
        beam.scale.x = beam.scale.z = Math.max(0, beam.material.opacity);
        beam.visible = beam.material.opacity > 0;
      }
    if (ready && !room.active) advance(game, [eye], Date.now());
    scenery(t, eye, game.seals);
    if (!ready) return;
    const found = game.seals.filter(Boolean).length;
    if (found > lastSeals) {
      notice =
        "TEAM CHECKPOINT · " + chambers[game.seals.lastIndexOf(true)].name;
      noticeUntil = t + 2300;
    }
    lastSeals = found;
    for (const [i, e] of group.entries()) {
      const m = game.enemies[i],
        node = e.node;
      if (e.hp !== m.hp) {
        if (
          m.hp < e.hp &&
          Math.hypot(eye.x - m.x, eye.z - m.z) < 24 &&
          clearPath(eye, m)
        )
          audio.play(m.hp ? "hit" : "fall", m, m.hp ? 0.46 : 0.64);
        if (!m.hp) {
          e.expire = t + 1500;
        } else if (!e.hp) {
          node.visible = true;
          e.expire = 0;
        }
        e.hp = m.hp;
      }
      if (e.expire && t > e.expire) {
        node.visible = false;
        continue;
      }
      e.marker.visible = !!m.hp;
      e.marker.material.color.setHex(
        e.flash > performance.now()
          ? 0xffffff
          : m.hp === 1
            ? 0xffa136
            : 0xff2646,
      );
      const a = 1 - Math.exp(-dt * 10);
      node.position.x += (m.x - node.position.x) * a;
      node.position.z += (m.z - node.position.z) * a;
      const delta = m.yaw - node.rotation.y;
      node.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * a;
      const near = Math.hypot(m.x - eye.x, m.z - eye.z);
      const fighting =
        near < 1.4 ||
        (room.active &&
          party.some(
            (p) => Math.hypot(m.x - p.pose[0], m.z - p.pose[2]) < 1.4,
          ));
      const visible = near < 31 && (near < 6 || clearPath(eye, m));
      node.visible = visible;
      if (visible && !e.rig) {
        const f = i % 2;
        e.rig = walker(models[f].scene, !!f, i);
        node.add(e.rig.body);
      }
      if (visible)
        e.rig.animate(
          dt,
          fighting,
          e.expire
            ? T.MathUtils.smoothstep(t, e.expire - 1500, e.expire - 720)
            : 0,
        );
      e.marker.scale.set(m.hp === 1 ? 1.2 : 2.4, 0.42, 0.42);
      e.marker.quaternion.copy(camera.quaternion);
    }
    if (encounter.tick(t, eye, game.enemies, invincible)) {
      hearts--;
      invincible = t + 1450;
      if (!hearts) {
        const point = landing(game.seals, room.slot);
        room.respawn(point);
        notice = point ? "BACK AT CHECKPOINT" : "RETURNED TO BRIDGE";
        noticeUntil = t + 1800;
        hearts = 3;
        invincible = t + 3300;
      }
    }
    const remaining = count();
    const line = !remaining
      ? "CASTLE CLEAR · FIRE TO REPLAY"
      : t < noticeUntil
        ? notice
        : zone(eye.x, eye.z) +
          " · " +
          remaining +
          "/" +
          group.length +
          " undead · " +
          found +
          "/" +
          chambers.length +
          " seals";
    const health = document.querySelector("#hp");
    const key = line + hearts + room.mic;
    if (key !== lastText) {
      lastText = key;
      health.value = hearts;
      health.setAttribute("aria-label", "Health " + hearts + " of 3");
      hud.textContent = line;
      pen.fillStyle = "#101625";
      pen.fillRect(0, 0, 512, 96);
      pen.fillStyle = "#ffddac";
      pen.font = "bold 31px system-ui";
      pen.textAlign = "center";
      pen.fillText(line + (room.mic ? " · " + room.mic : ""), 256, 40, 485);
      pen.fillStyle = "#433441";
      pen.fillRect(14, 61, 484, 19);
      pen.fillStyle = hearts === 1 ? "#ff5248" : "#66dbb5";
      pen.fillRect(14, 61, (484 * hearts) / 3, 19);
      map.needsUpdate = true;
    }
  }
  return {
    step,
    drawHands: hands.draw,
    apply,
    fire,
    unlock: audio.unlock,
    checkpoint: (slot) => landing(game.seals, slot),
  };
}
