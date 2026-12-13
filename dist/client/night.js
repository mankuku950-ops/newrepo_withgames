import { atlas } from "./atlas.js";
import { spider } from "./spider.js";
import { rifts } from "./rifts.js";
import { firstPerson } from "./hands.js";
import { hunter, warning } from "./hunter.js";
import { Loadout, weapons } from "./arsenal.js";
import { pickups } from "./pickups.js";
import { impacts, blood } from "./impacts.js";
import { landing, chambers } from "./chambers.js";
import * as T from "./vendor/three.module.min.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { walker } from "./walkers.js";

import { fortress } from "./fortress.js";
import {
  fresh,
  advance,
  strike,
  clearPath,
  zone,
  leapPose,
  damage,
  lastWave,
  safeLine,
  riseTime,
  noise,
} from "./siege.js";
import { effects, encounters, movementSounds } from "./effects.js";
import { pulse, animatePulse, loadBlasters } from "./pulse.js";

export async function night(scene, camera, rig, controllers, renderer) {
  const audio = effects(),
    steps = movementSounds(audio.play),
    encounter = encounters(audio.play, clearPath);
  const loader = new GLTFLoader();
  await loadBlasters(loader);
  const mapView = atlas(controllers, renderer),
    portals = rifts(scene);
  const injury = document.querySelector("#injury"),
    fallen = document.querySelector("#fallen"),
    returning = document.querySelector("#returning");
  let downUntil = 0,
    heartbeat = 0,
    threatAt = 0;
  const pack = new Loadout(),
    stations = pickups(scene),
    spray = blood(scene);
  const ammo = document.querySelector("#ammo"),
    ammoName = document.querySelector("#weaponName"),
    rounds = document.querySelector("#rounds"),
    capacity = document.querySelector("#capacity"),
    info = document.querySelector("#ammoInfo"),
    swapButton = document.querySelector("#swap");
  ammo.hidden = false;
  const surfaces = [],
    sparks = impacts(scene);
  const cross = document.querySelector("#cross"),
    marker = document.querySelector("#hit");
  const scenery = fortress(scene, true, surfaces),
    hud = document.querySelector("#score");
  const eye = new T.Vector3(),
    hands = firstPerson(camera, renderer),
    right = new T.Group(),
    heldModels = weapons.map((_, i) => pulse(i));
  let lastMotion;
  let heldModel = heldModels[0],
    syncTime = performance.now(),
    lastWaveSeen = 1,
    lastPoints = 0,
    lastBreak = 0,
    lastNoise = -Infinity;
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      color: 0x780010,
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
      depthTest: false,
    }),
  );
  veil.position.z = -0.26;
  veil.renderOrder = 2000;
  veil.visible = false;
  camera.add(veil);
  const points = document.querySelector("#points"),
    toast = document.querySelector("#award"),
    bossHud = document.querySelector("#boss"),
    bossLife = document.querySelector("#bossLife"),
    waveHud = document.querySelector("#wave");
  const flashLight = new T.PointLight(0x82ffff, 0, 5, 1.6);
  scene.add(flashLight);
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
    const gauge = new T.Group();
    const back = new T.Mesh(
      markerGeometry,
      new T.MeshBasicMaterial({ color: 0x170f21 }),
    );
    back.scale.set(3.5, 0.62, 0.45);
    gauge.add(back, marker);
    marker.position.z = 0.018;
    gauge.position.y = m.boss ? 4.18 : m.spider ? 1.05 : m.hunter ? 2.58 : 2.32;
    if (m.boss) gauge.scale.setScalar(1.5);
    node.add(gauge);
    node.visible = !!m.hp;
    return {
      node,
      marker,
      disk,
      warn: m.hunter ? warning(scene, m.boss) : null,
      hp: m.hp,
      gauge,
      boss: m.boss,
      spider: m.spider,
      expire: m.hp ? 0 : -1,
    };
  });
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
  function equip() {
    hands.equip(pack.current);
    right.remove(heldModel);
    heldModel = heldModels[pack.current];
    right.add(heldModel);
    firedAt = -Infinity;
    ammo.style.setProperty("--glow", "#" + pack.weapon.color.toString(16));
    ammoName.textContent = pack.weapon.name;
    capacity.textContent = "/ " + pack.weapon.size;
    swapButton.hidden = pack.owned.size < 2;
    lastText = "";
  }
  function swap(id) {
    if (downUntil) return;
    if (id === undefined ? pack.cycle() : pack.select(id)) {
      equip();
      if (notice.endsWith("EQUIPPED")) noticeUntil = 0;
      audio.play("chime", null, 0.26, 1.24);
    }
  }
  function reload() {
    if (downUntil) return;
    pack.reload(performance.now());
  }
  swapButton.onclick = () => swap();
  document.querySelector("#reload").onclick = reload;
  equip();
  function trace(a, b, weapon = 0) {
    const line = beams[beamIndex++ % beams.length];
    line.material.color.setHex(weapons[weapon].color);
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
      encounter.reset(state.enemies);
      spray.clear();
      pack.reset();
      equip();
      // A late join is a snapshot, not a burst of old defeat sounds.
      group.forEach((e, i) => {
        const m = state.enemies[i];
        e.hp = m.hp;
        e.warn?.(null);
        e.warned = m.leap?.start;
        e.contact = null;
        e.expire = m.hp ? 0 : -1;
        e.node.visible = !!m.hp;
        e.node.position.set(m.x, 0, m.z);
      });
      hearts = 3;
      invincible = noticeUntil = lastSeals = 0;
      lastShot = state.time;
      lastNoise = -Infinity;
      downUntil = 0;
      fallen.hidden = true;
      injury.style.opacity = 0;
      lastPoints = state.points;
      lastWaveSeen = state.wave;
      lastBreak = state.nextWave;
    }
    syncTime = performance.now();
    game = state;
    party = players;
    for (const [slot, id, time, weapon = 0] of game.shots) {
      const p = players.find((p) => p.slot === slot);
      if (time > lastShot && p && !p.me) {
        const from = { x: p.pose[0], z: p.pose[2] };
        if (Math.hypot(eye.x - from.x, eye.z - from.z) < 24)
          audio.play("pulse", from, 0.32, weapons[weapon].pitch);
        trace(
          new T.Vector3(...p.pose.slice(0, 3)).add(new T.Vector3(0, -0.32, 0)),
          group[id].node.position.clone().add(new T.Vector3(0, 1, 0)),
          weapon,
        );
      }
      lastShot = Math.max(lastShot, time);
    }
  }
  function shotNoise(room, now) {
    if (eye.z > safeLine || now - lastNoise < 375) return;
    lastNoise = now;
    if (!room.send("alert")) noise(game, eye, Date.now());
  }
  function restart(room) {
    if (count() === 0 && !room.send("restart")) {
      room.respawn();
      apply(fresh(Date.now()), []);
    }
  }
  const viewRotation = new T.Quaternion();
  const bounds = new T.Box3(),
    impact = new T.Vector3();
  function fire(ray, room, assist = false, held = false) {
    if (!ready || downUntil) return;
    if (!count()) {
      if (!held && !game.nextWave) restart(room);
      return;
    }
    const now = performance.now();
    if (!pack.shoot(now)) return;
    firedAt = now;
    audio.play("pulse", null, 0.53, pack.weapon.pitch);
    let assisted = false,
      head = false,
      dist = 38,
      id = -1;
    for (const [i, e] of group.entries()) {
      if (
        !game.enemies[i].hp ||
        game.enemies[i].buried ||
        !e.node.visible ||
        !e.rig
      )
        continue;
      const v = e.node.position;
      const radius = e.boss ? 0.9 : e.spider ? 0.56 : e.warn ? 0.59 : 0.48;
      bounds.min.set(v.x - radius, v.y, v.z - radius);
      bounds.max.set(
        v.x + radius,
        v.y + (e.boss ? 3.48 : e.spider ? 0.73 : e.warn ? 2.15 : 1.96),
        v.z + radius,
      );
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
        if (
          !game.enemies[i].hp ||
          game.enemies[i].buried ||
          !e.node.visible ||
          !e.rig
        )
          return;
        target.copy(e.node.position);
        target.y += e.spider ? 0.33 : 1.15;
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
    if (id >= 0 && !assisted) {
      const e = group[id];
      const center = new T.Vector3();
      e.rig.head.localToWorld(center.set(0, e.spider ? 0 : 0.108, 0.02));
      const r = e.boss ? 0.34 : e.warn ? 0.218 : 0.189;
      head = ray.ray.distanceSqToPoint(center) < r * r;
      if (head)
        dist = ray.ray
          .closestPointToPoint(center, impact)
          .distanceTo(ray.ray.origin);
    }
    const vr = renderer.xr.isPresenting;
    const from = new T.Vector3(),
      end = new T.Vector3();
    if (vr)
      from
        .copy(ray.ray.origin)
        .addScaledVector(ray.ray.direction, -pack.weapon.tip);
    else {
      // Compute the trail after lowering the sprint pose.
      if (lastMotion) hands.update(now, 0, lastMotion, 0, 0);
      hands.origin(from);
      cross.animate([{ scale: "1.48" }, { scale: "1" }], 105);
    }
    if (assisted) {
      end.copy(group[id].node.position);
      end.y += group[id].spider ? 0.33 : 1.15;
    } else ray.ray.at(dist, end);
    // A missed pulse stops on masonry instead of travelling through the wall.
    if (id < 0) {
      shotNoise(room, now);
      const surface = ray.intersectObjects(surfaces, false)[0];
      if (surface && surface.distance < dist) {
        end.copy(surface.point);
        sparks.burst(end, false);
      }
    }
    flashLight.position.copy(from);
    flashLight.color.setHex(pack.weapon.color);
    trace(from, end, pack.current);
    if (id >= 0) {
      group[id].contact = { at: end, time: now };
      if (!vr) {
        const screen = end.clone().project(camera);
        marker.style.left = 50 + screen.x * 50 + "%";
        marker.style.top = 50 - screen.y * 50 + "%";
        marker.style.color = head
          ? "#ffe174"
          : game.enemies[id].hp <= damage({ weapon: pack.current, head })
            ? "#ffb34f"
            : "#fff";
        marker.animate(
          [
            { opacity: 1, scale: "1.4" },
            { opacity: 0, scale: "0.75" },
          ],
          205,
        );
      }
      const action = { id, round: game.round, weapon: pack.current, head };
      if (!room.send(action)) strike(game, action, eye, Date.now());
      group[id].flash = performance.now() + 140;
    }
  }
  function step(t, dt, room, motion) {
    const vr = renderer.xr.isPresenting;
    const now = performance.now();
    lastMotion = motion;
    sparks.step(dt);
    if (vr) {
      const c =
        controllers.find((c) => c.userData.side === "right") || controllers[0];
      if (right.parent !== c) c.add(right);
      eye.setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);
    } else camera.getWorldPosition(eye);

    eye.sprint = !!motion.sprint;
    if (ready && !downUntil && count() && pack.collect(eye.x, eye.z)) {
      equip();
      audio.play("chime", null, 0.5);
      notice = pack.weapon.name.toUpperCase() + "  ·  EQUIPPED";
      noticeUntil = t + 1450;
    }
    stations(eye, t, dt, pack.owned);
    pack.update(now);
    flashLight.intensity = 5 * Math.max(0, 1 - (now - firedAt) / 115);
    const progress = pack.until
      ? 1 - (pack.until - now) / pack.weapon.reload
      : 0;
    if (!downUntil)
      steps(eye, motion, pack.until ? progress : null, pack.current);
    if (vr) animatePulse(heldModel, now - firedAt, dt, progress);
    else hands.update(t, dt, motion, now - firedAt, progress);
    spray.step(dt);
    audio.listen(t, eye, vr ? renderer.xr.getCamera() : camera);
    for (const beam of beams)
      if (beam.visible) {
        beam.material.opacity -= dt * 8;
        beam.scale.x = beam.scale.z = Math.max(0, beam.material.opacity);
        beam.visible = beam.material.opacity > 0;
      }
    if (ready && !room.active)
      advance(game, downUntil ? [] : [eye], Date.now());
    scenery(t, eye, game.seals, group);
    if (!ready) return;
    if (game.points !== lastPoints) {
      const award = game.award;
      if (award && (!room.active || award.slot === room.slot)) {
        toast.textContent =
          (award.boss ? "BOSS DOWN" : award.head ? "HEADSHOT" : "UNDEAD DOWN") +
          "  +" +
          award.earned;
        toast.animate(
          [
            { opacity: 1, transform: "translateY(0)" },
            { opacity: 1, offset: 0.66 },
            { opacity: 0, transform: "translateY(-24px)" },
          ],
          960,
        );
        if (award.head) audio.play("skull", null, 0.64);
      }
      lastPoints = game.points;
      if (!count() && !game.nextWave) audio.play("victory", null, 0.64);
    }
    if (game.nextWave !== lastBreak) {
      lastBreak = game.nextWave;
      if (lastBreak) audio.play("chime", null, 0.49, 0.72);
    }
    if (game.wave !== lastWaveSeen) {
      lastWaveSeen = game.wave;
      audio.play(game.wave === lastWave ? "boss" : "horn", null, 0.71);
      if (!downUntil) hearts = 3;
      notice =
        game.wave === lastWave
          ? "THE ASH KING HAS RISEN"
          : "WAVE " + game.wave + " · INCOMING";
      noticeUntil = t + 1800;
    }
    const found = game.seals.filter(Boolean).length;
    if (found > lastSeals) {
      if (!downUntil) hearts = 3;
      audio.play("chime", null, 0.65);
      notice =
        "TEAM CHECKPOINT · " + chambers[game.seals.lastIndexOf(true)].name;
      noticeUntil = t + 2300;
    }
    lastSeals = found;
    (vr ? renderer.xr.getCamera() : camera).getWorldQuaternion(viewRotation);
    const roomTime =
      game.time + (room.active ? Math.min(220, now - syncTime) : 0);
    mapView(
      t,
      eye,
      vr ? renderer.xr.getCamera() : camera,
      game,
      party,
      pack.owned,
      roomTime,
    );
    portals.begin();
    let threat;
    for (const [i, e] of group.entries()) {
      const m = game.enemies[i],
        node = e.node;
      if (m.buried) {
        e.hp = 0;
        e.expire = -1;
        node.visible = false;
        continue;
      }
      const age = roomTime - m.opened;
      const rising = m.opened && age < riseTime && m.hp;
      const near = Math.hypot(m.x - eye.x, m.z - eye.z);
      if (m.opened && m.hp && age < riseTime + 690 && near < 23) {
        portals.show(m, roomTime);
        if (e.opened !== m.opened && age >= 0) {
          e.opened = m.opened;
          audio.play("rift", m, 0.79, m.spider ? 1.48 : 0.86);
        }
      }
      if (m.alert && m.hp && near < 14) {
        if (!e.wasAlert && near < 11 && t >= threatAt) {
          audio.play(
            m.spider ? "skitter" : "alarm",
            m,
            0.93,
            m.hunter ? 0.74 : 1,
          );
          threatAt = t + 850;
        }
        if (m.walking && (!threat || near < threat.near)) threat = { m, near };
      }
      e.wasAlert = m.alert;
      const pose = m.leap ? leapPose(m.leap, roomTime) : m;
      if (e.warn) {
        e.warn(m.leap, t);
        if (m.leap && e.warned !== m.leap.start) {
          e.warned = m.leap.start;
          audio.play("lunge", m, 0.91, 0.69);
        }
      }
      if (e.hp !== m.hp) {
        if (
          m.hp < e.hp &&
          Math.hypot(eye.x - m.x, eye.z - m.z) < 39 &&
          clearPath(eye, m)
        ) {
          const local = e.contact && now - e.contact.time < 900;
          const point = local
            ? e.contact.at
            : node.position.clone().add(new T.Vector3(0, 1.28, 0));
          spray.burst(point, !m.hp);
          e.contact = null;
          audio.play(
            m.spider ? "skitter" : i % 2 ? "shriek" : "roar",
            m,
            0.78,
            m.hp ? 1.11 : 0.88,
          );
          audio.play(m.hp ? "hit" : "fall", m, 0.31);
        }
        if (!m.hp) {
          e.expire = t + 2450;
          e.impactAt = t + 715;
        } else if (!e.hp) {
          node.visible = true;
          node.position.set(m.x, 0, m.z);
          e.expire = 0;
        }
        e.hp = m.hp;
      }
      if (e.expire && t > e.expire) {
        node.visible = false;
        continue;
      }
      if (e.impactAt && t >= e.impactAt) {
        if (!m.hp && Math.hypot(m.x - eye.x, m.z - eye.z) < 17)
          audio.play("land", m, 0.65, m.boss ? 0.58 : 0.78);
        e.impactAt = 0;
      }
      e.gauge.visible = !!m.hp && !rising;
      e.marker.material.color.setHex(
        e.flash > performance.now()
          ? 0xffffff
          : m.boss
            ? 0xff822a
            : m.spider
              ? 0xff8859
              : m.hunter
                ? 0xe479ff
                : m.hp === 1
                  ? 0xffa136
                  : 0xff2646,
      );
      const a = 1 - Math.exp(-dt * 10);
      if (m.leap) node.position.set(pose.x, pose.y, pose.z);
      else {
        node.position.x += (m.x - node.position.x) * a;
        node.position.z += (m.z - node.position.z) * a;
        node.position.y = m.hp ? 0 : Math.max(0, node.position.y - dt * 6);
      }
      if (rising)
        node.position.y =
          -(m.boss ? 3.7 : m.spider ? 0.76 : 2.23) *
          (1 - T.MathUtils.smoothstep(age, 140, riseTime));
      e.disk.position.y = 0.045 - node.position.y;

      const delta = m.yaw - node.rotation.y;
      node.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * a;

      const fighting =
        near < 1.4 ||
        (room.active &&
          party.some(
            (p) => Math.hypot(m.x - p.pose[0], m.z - p.pose[2]) < 1.4,
          ));
      const visible = near < 39 && clearPath(eye, m);
      node.visible = visible;
      if (visible && !e.rig) {
        const f = i % 2;
        e.rig = m.spider
          ? spider(i)
          : m.hunter
            ? hunter(models[f].scene, !!f, i, m.boss)
            : walker(models[f].scene, !!f, i);
        node.add(e.rig.body);
      }
      if (visible)
        e.rig.animate(
          dt,
          fighting,
          e.expire
            ? T.MathUtils.smoothstep(t, e.expire - 2450, e.expire - 1450)
            : 0,
          pose.crouch || 0,
          (pose.y || 0) / 1.45,
          m.walking || m.alert,
          m.boss && m.hp <= m.maxHp / 2,
        );
      const fraction = m.hp / m.maxHp;
      e.marker.scale.set(3.28 * fraction, 0.43, 0.35);
      e.marker.position.x = -0.394 * (1 - fraction);
      // Cancel the enemy's changing yaw when facing the camera.
      e.gauge.quaternion.copy(node.quaternion).invert().multiply(viewRotation);
    }
    portals.end();
    if (threat && t >= threatAt) {
      const { m } = threat;
      audio.play(
        m.spider ? "skitter" : "stepRight",
        m,
        0.76,
        m.hunter ? 0.66 : 0.82,
      );
      threatAt = t + (m.spider ? 435 : m.hunter ? 255 : 510);
    }
    if (downUntil && t >= downUntil) {
      const point = landing(game.seals, room.slot);
      room.respawn(point);
      fallen.hidden = true;
      downUntil = 0;
      encounter.reset(game.enemies);
      hearts = 3;
      invincible = t + 4250;
      notice = point ? "BACK AT CHECKPOINT" : "RETURNED TO BRIDGE";
      noticeUntil = t + 1800;
      audio.play("gasp", null, 0.52);
    } else if (
      !downUntil &&
      eye.z <= safeLine &&
      encounter.tick(t, eye, game.enemies, invincible, roomTime)
    ) {
      hearts--;
      invincible = t + 1450;
      audio.play(
        !hearts ? "dying" : hearts === 1 ? "gasp" : "pain",
        null,
        1.12,
      );
      injury.animate(
        [{ opacity: 0.94 }, { opacity: 0.22, offset: 0.52 }, { opacity: 0 }],
        710,
      );
      if (!hearts) {
        downUntil = t + 2850;
        fallen.hidden = false;
        returning.textContent = game.seals.some(Boolean)
          ? "RETURNING TO THE LAST SEAL"
          : "RETURNING TO THE BRIDGE";
      }
    }
    if (hearts === 1 && t >= heartbeat) {
      audio.play("hurt", null, 0.32, 0.74);
      heartbeat = t + 1250;
      injury.animate(
        [{ opacity: 0.08 }, { opacity: 0.33 }, { opacity: 0.08 }],
        1080,
      );
    }
    veil.visible = vr && !!downUntil;
    const remaining = count();
    const boss = game.enemies.find((e) => e.boss);
    const countdown = Math.max(1, Math.ceil((game.nextWave - roomTime) / 1000));
    const line = downUntil
      ? "YOU DIED · RETURNING"
      : game.nextWave
        ? "WAVE " + (game.wave + 1) + " IN " + countdown + "s"
        : !remaining
          ? "CASTLE CLEAR · FIRE TO REPLAY"
          : t < noticeUntil
            ? notice
            : zone(eye.x, eye.z) +
              " · " +
              remaining +
              " undead · " +
              found +
              "/" +
              chambers.length +
              " seals";
    const health = document.querySelector("#hp");
    const key =
      line +
      ":" +
      game.wave +
      ":" +
      game.points +
      ":" +
      boss.hp +
      ":" +
      hearts +
      room.mic +
      ":" +
      pack.rounds +
      ":" +
      pack.until;
    if (pack.until) ammo.style.setProperty("--charge", progress * 100 + "%");
    if (key !== lastText) {
      lastText = key;
      rounds.textContent = String(pack.rounds).padStart(2, "0");
      ammo.classList.toggle(
        "low",
        pack.rounds <= Math.ceil(pack.weapon.size / 5),
      );
      ammo.classList.toggle("loading", !!pack.until);
      info.textContent = pack.until
        ? "Reloading"
        : pack.owned.size > 1
          ? "Q  Switch    R  Reload"
          : "R  Reload";
      if (!pack.until)
        ammo.style.setProperty(
          "--charge",
          (100 * pack.rounds) / pack.weapon.size + "%",
        );
      health.value = hearts;
      health.setAttribute("aria-label", "Health " + hearts + " of 3");
      hud.textContent = line;
      waveHud.textContent = "WAVE " + game.wave + " / " + lastWave;
      points.textContent = game.points + " PTS  ·  " + game.headshots + " HS";
      bossHud.hidden = !boss.hp;
      bossLife.max = boss.maxHp;
      bossLife.value = boss.hp;
      document.querySelector("#bossName").textContent =
        boss.hp > boss.maxHp / 2 ? "THE ASH KING" : "THE ASH KING  ·  ENRAGED";
      pen.fillStyle = "#101625";
      pen.fillRect(0, 0, 512, 96);
      pen.fillStyle = "#ffddac";
      pen.font = "bold 31px system-ui";
      pen.textAlign = "center";
      pen.fillText(
        "W" +
          game.wave +
          " · " +
          game.points +
          " pts · " +
          line +
          (room.mic ? " · " + room.mic : ""),
        256,
        40,
        485,
      );
      pen.fillStyle = "#433441";
      pen.fillRect(14, 61, 146, 19);
      pen.fillStyle = hearts === 1 ? "#ff5248" : "#66dbb5";
      pen.fillRect(14, 61, (146 * hearts) / 3, 19);
      pen.font = "bold 23px system-ui";
      pen.fillText(
        pack.weapon.name +
          "  " +
          (pack.until ? "Reloading" : pack.rounds + " / " + pack.weapon.size),
        332,
        80,
        315,
      );
      map.needsUpdate = true;
    }
  }
  return {
    step,
    down: () => !!downUntil,
    drawHands: hands.draw,
    swap,
    reload,
    equipped: () => pack.current,
    apply,
    fire,
    unlock: audio.unlock,
    checkpoint: (slot) => landing(game.seals, slot),
  };
}
