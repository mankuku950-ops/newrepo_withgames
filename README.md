# Quest Lab 0.13 · Blackthorn

A six-player browser game for Meta Quest 3S, desktop and mobile. Cloudflare opens the castle by default. Use `/?winter` for the watchtower and `/?garden` for the original garden.

## The Kingdom of Eldrath

Visit [Eldrath](https://blackthorn-quest.mankuku950.workers.dev/eldrath/) or choose **Eldrath** on the Quest Lab menu. Use [the castle shortcut](https://blackthorn-quest.mankuku950.workers.dev/eldrath/?court) to start in the courtyard. This is a separate solo exploration scene. Blackthorn remains the default multiplayer game.

- **Quest 3S** — Open the HTTPS link directly in Meta Quest Browser, choose **Sound off** to enable ambience if desired, then **Enter VR**. Allow immersive access. Walk with the left stick, hold the left grip to run, snap turn 30° with the right and press either trigger near a door. Entering VR enables audio unless you've already muted it.
- **Desktop** — Use WASD to walk, either Shift key to run, drag to look and press E near doors. Select **Sound off** to start audio. Move the pointer to reveal hidden controls.
- **Touch** — Walk with the lower-left pad and drag elsewhere to look. Tap the door prompt to interact. Tap **Run** to toggle speed, **Courtyard** to start by the gate or **Trail** to reset.
- **Explore** — Follow the trail downhill, enter one of nine houses, cross the stone bridge and head through the gate to the great hall. Look west of the village for broken columns and a mushroom-lit tunnel with two entrances. From the courtyard, turn left through the arch into the library and continue into the observatory. Turn right for the banquet hall and apothecary. All four rooms open onto the throne room. The spires and distant peaks are scenery. A day lasts nine minutes and rain arrives periodically.
- **Test** — Run `npm run dev` and open [the local valley](http://127.0.0.1:8787/eldrath/). Run `npm run check` for geometry and door tests plus the game suite. With Wrangler running, use `npm run test:cloudflare` to verify HTTP routes and co-op regression tests. On hardware check head movement, snap turns, crossing both bridge ramps, doors from both sides, rain and frame rate in the village. The target is 72 FPS, pending measurement on Quest 3S.

The world lives in `dist/client/eldrath/`. Its terrain uses variable mesh spacing, a baked ground shading texture and a cached directional shadow map. Forests and grass are instanced, nearby trees gain detail, and interior models load by proximity. The dragon, architecture and vegetation are procedural. Lighting, weather, water, light shafts and synthesized positional audio approximate the scene for mobile hardware.

The five additional [Poly Haven CC0](https://polyhaven.com/license) texture maps are [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), [Forest Floor](https://polyhaven.com/a/forest_floor), [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02), [Roof Tiles 14](https://polyhaven.com/a/roof_tiles_14) and [Wood Table 001](https://polyhaven.com/a/wood_table_001), encoded locally as WebP. The stone and cobblestone maps, rock, barrel, stool and lantern models are reused from the CC0 collection below. The weather and fireplace shaders use the existing procedural noise texture from Event Horizon.

### Castle interiors

The castle wings and their contents live in `dist/client/eldrath/wings.js`. Walk and run speeds are 2.35 and 4.8 metres per second in VR, 4 and 7.4 on desktop and touch. Test both courtyard entrances, the cross passages and the throne room with `node eldrath-test.mjs`. Check grip, snap turning, audio and frame rate on a real headset after deployment.

The art collection uses WebP copies of public-domain paintings from Wikimedia Commons. The five works by Pieter Bruegel the Elder and the El Greco landscape are displayed in gold frames with labels.

- [Hunters in the Snow](https://commons.wikimedia.org/wiki/File:Pieter_Bruegel_the_Elder_-_Hunters_in_the_Snow_%28Winter%29_-_Google_Art_Project.jpg) by Pieter Bruegel the Elder
- [The Harvesters](https://commons.wikimedia.org/wiki/File:Pieter_Bruegel_the_Elder-_The_Harvesters_-_Google_Art_Project.jpg) by Pieter Bruegel the Elder
- [The Census at Bethlehem](https://commons.wikimedia.org/wiki/File:Pieter_Bruegel_der_%C3%84ltere_-_Volksz%C3%A4hlung_zu_Bethlehem.jpg) by Pieter Bruegel the Elder
- [The Tower of Babel](https://commons.wikimedia.org/wiki/File:Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project_-_edited.jpg) by Pieter Bruegel the Elder
- [The Peasant Wedding](https://commons.wikimedia.org/wiki/File:Pieter_Bruegel_the_Elder_-_Peasant_Wedding_-_Google_Art_Project_2.jpg) by Pieter Bruegel the Elder
- [View of Toledo](https://commons.wikimedia.org/wiki/File:El_Greco_View_of_Toledo.jpg) by El Greco

## Event Horizon · Space world

Open [Event Horizon](https://blackthorn-quest.mankuku950.workers.dev/space/) or choose **Black hole** in the world menu. This is a solo observation scene. It loads separately and never joins a multiplayer room.

- **Quest 3S** — Open the HTTPS link in Meta Quest Browser. Face forward, choose **Enter VR** and allow immersive access. Look around freely. Click either controller trigger to bring the black hole back in front of you. Use the headset's Exit VR action to return.
- **Desktop** — Drag to look, scroll to zoom, press R to reset or F for fullscreen. Move the pointer to show the controls again.
- **Phone** — Drag to look, pinch to zoom and tap the crosshair to reset.
- **Local preview** — Run `npm run dev` and open [the space world](http://127.0.0.1:8787/space/). With `npm start`, use port 8000.

The WebGL 2 shader in `dist/client/space/lens.js` uses a lookup table of light paths around a non-spinning black hole. It samples three possible disk crossings per ray. The animated gas, brightness, glow and scale are artistic approximations. The star field and gas textures are original procedural artwork. They are bundled locally with Three.js.

Run `npm run check` for lens calculations, game tests and Worker packaging. With Wrangler running locally, `npm run test:cloudflare` checks the published paths and room transport. On a physical headset, check both eyes, head rotation and leaning, trigger recentering, exit and re-entry, then measure sustained frame rate against the 72 FPS target. Desktop and emulated stereo tests cannot verify headset performance.

## Run on a Mac

Install Node.js 24. Open Terminal in the project folder containing `package.json`.

```sh
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:8787/) in Chrome with graphics acceleration enabled. Create a room and paste its invite into a second window. Use a different nickname. Check movement, names and shared damage. Stop the server with Control+C. Use the public HTTPS address below for a headset or a phone.

## Publish to Cloudflare Workers

1. In the project folder, run `npx wrangler login` and authorize Cloudflare in your browser. Run `npx wrangler whoami` to confirm the account.
2. Run `npm run deploy`. It runs the game tests and checks the Worker bundle before publishing. If prompted, choose a workers.dev subdomain. The Worker name is `blackthorn-quest` in `wrangler.jsonc`. Change it first if an unrelated Worker already uses this name in your account.
3. Copy the HTTPS address printed after deployment. Open it directly in Meta Quest Browser. For multiplayer, create or join a room before choosing **Enter VR**. Allow immersive access. The Mac can be switched off once deployed.
4. After editing, use `npm run dev` for a preview and `npm run deploy` to publish again. Pushing to GitHub alone does not publish the game.

Only `dist/client` is public. The Worker runs `/api/room` and creates one Durable Object per room. No D1 database, manual migration, API key in the code or separate multiplayer service is required. State is held in memory. Players expire after 15 seconds of inactivity. Idle rooms, restarts and redeployments can reset a match. The client uses WebSockets when available and retries over HTTP if a socket drops. Share invite links privately.

Designed for small groups on [Workers Free](https://developers.cloudflare.com/durable-objects/platform/pricing/). Check usage in your Cloudflare dashboard. Requests and active room time count toward limits. Heavy usage, especially HTTP fallback, can exhaust the daily allowance. Never commit login credentials.

## Add another room

Open [chambers.js](dist/client/chambers.js) and add an object just before the closing bracket of `chamberPlan`. This example adds a 20 m gallery with two guards.

```js
{
  name: "Sun Gallery",
  theme: "stars",
  color: 0xffc95e,
  depth: 20,
  width: 22,
  guards: [[-3, 7], [4, 14]],
},
```

Choose a unique name, a theme (`forge`, `well`, or `stars`), a hex color, a depth of 18–40 m and a width of 18–36 m. Each guard position is a pair of distances in metres. The first is left (negative) or right (positive) of the centre line. The second is the distance into the room. Keep the centre lane at the entrance clear for the glowing checkpoint.

Run `npm run check`, then `npm run dev`. Walk through the far arch in the Great Hall. In a second terminal, run `npm run test:cloudflare` before publishing. After a map change, reload all open player tabs. The new map version prevents old enemy IDs from being applied to a different room layout.

The plan drives walls, floor, collision, checkpoint positions, area names, multiplayer bounds and enemy placement. [wing.js](dist/client/wing.js) draws the themes. [siege.js](dist/client/siege.js) runs the same rules in solo and multiplayer. [expansion-test.mjs](expansion-test.mjs) verifies the walkable aisle, floor, checkpoints and landing positions for all six players.

The engine skips distant enemy simulation, hides distant chambers and builds each animated skeleton when it first becomes visible. The full map geometry is still built at startup and each snapshot includes all enemies. Check actual headset frame time and network usage before adding many more rooms. The six-player cap remains in place.

## Tests and editing

- `npm run check` runs the local suite and a Wrangler dry run without publishing.
- With `npm run dev` on port 8787, run `npm run test:cloudflare` in another terminal. Use a fresh test server. It exercises asset routing, WebSockets, HTTP recovery, multiplayer and room expiry. The expiry test takes about 16 seconds.
- `dist/client/main.js` sets up rendering and VR. Edit `controls.js` for mouse and touch, `night.js` for the castle, `siege.js` for shared gameplay and `transport.js` for networking. Keep these source files under version control.
- `cloudflare.js` owns live rooms. `protocol.js` validates messages and filters voice data. The alternate local Node server and older D1 deployment use `rooms.js`. Run `npm run build` to regenerate `dist/server/index.js` after changes to the shared protocol or simulation. Avoid editing the generated file.
- For headset verification, check separate eye views, physical leaning, controller tracking, movement, snap turns, trigger input, voice with a friend and sustained frame rate on the device. Desktop tests cannot verify these.

## Play Blackthorn

In Quest Browser, open Multiplayer, choose a nickname, create a room and share Copy invite. Friends can also open Blackthorn and enter the same room code. Confirm names, then enter VR. You can play solo by skipping the room. Everyone gets a Stormcoil automatic pulse gun, including late arrivals. No friendly fire. The room holds up to six.

The bridge and entrance are safe. Six enemies wait inside the courtyard. Walk quietly past enemies facing away, or sprint to draw them out. A clear view, nearby footsteps or a shot can alert a local group. When they lose sight of you, enemies investigate the last known location for 3.8 seconds before returning home.

Press **N** or tap the minimap to see the full castle. Your arrow points in the direction you face. Blue dots are teammates. Red dots mark ordinary zombies, violet marks Hunters, orange marks spiders and the gold marker identifies the boss. Hollow rings mark unopened rifts. On Quest the local map is on the left controller.

The first wave guards the courtyard. The second controls the great hall and its northern side rooms. The last guards the crypt, vault and the three chambers beyond the hall. Approach a marked rift to see the undead emerge. The next two waves send ten and sixteen enemies, respectively, with a 4.5 second break and a health refill between waves. Zombies follow players through doorways and around obstacles. The Ash King appears in the last wave. His crown and amber warning ring distinguish him from the other Hunters. He charges and leaps more often below half health.

The team earns 100 points per defeat and 1,000 for the Ash King. A headshot (HS) adds 50 points and triples damage. Only a direct hit can earn the bonus. The counter shows the team's combined points. The server counts points and shared damage once per accepted hit. As with ordinary hits, the game trusts the co-op client to classify headshots.

Cross the bridge, clear the courtyard and enter the vaulted hall. The two left exits lead to the Archives and Crypt. The two right exits lead to the Chapel and Vault. Each pair connects through its own passage. Red markers identify ordinary zombies. Six of the 32 enemies are masked Hunters, including the Ash King. Eight are crypt spiders. When a Hunter crouches, step out of the violet circle before it lands. The landing spot stays fixed once the warning starts. The team shares enemy positions, damage and remaining count. Follow the central carpet through the far arch to the Ember Forge, Moonwell and Star Chamber. Pass through each floating crystal to light a team checkpoint. The crystal rises and turns gold. The counter shows the current area, enemies remaining and seals collected. Hold up the right controller to read it in VR.

Walk up to the glowing pedestals to collect the Moon Pistol on the bridge and the Ember Repeater in the courtyard. Both are also available in the great hall. Each player has their own pickups and keeps them through respawns until the next round.

The Stormcoil and Ember Repeater each hold 30 shots and deal one point of damage. The Moon Pistol holds 12 shots and deals two points. Spiders have 2 HP, zombies 3 HP, Hunters 4 HP and the Ash King 36 HP. Each weapon remembers its remaining shots. Empty magazines reload automatically from an unlimited reserve. Switching interrupts a reload.

A new checkpoint heals the team. A heartbeat warns you when only one hit remains. After the third hit a red death screen appears for 2.85 seconds, then you respawn at the team's furthest checkpoint or at the bridge if no crystal is active. Late arrivals use that checkpoint too. Seals last for the current round. After the team clears all 32 enemies, fire again for a new round.

- Quest 3S · Left stick moves, hold left grip to run, right stick turns 30°, hold the right trigger for automatic fire, A switches weapons, B waves. Check your health bar on the right controller. X mutes after joining voice. Use the system menu to exit VR.
- Desktop · WASD moves, Shift runs, Space jumps. Select Mouse look to lock the crosshair, then move the mouse and hold the left button to fire. Escape releases the cursor. In unlocked mode drag to look, click a target or hold F for continuous fire at the crosshair. R reloads. Q cycles weapons and 1–3 select a collected weapon. V hides or opens the menu. H waves.
- M pauses the background audio. The Effects button toggles game sounds independently of music and voice chat. The old winter scene and garden remain available. Codes are scoped to the scene.

- Mobile · Choose Play with touch. Use the left pad to walk, toggle Run, tap Jump, swipe to look and hold Fire. You can drag on Fire to keep tracking a target. Tap a zombie directly for light aim assistance. Use the Switch and Reload buttons beside the ammo count.
- The health bar shows three hits. The top counter and controller display identify the current area.

## Movement and feedback

Space and the touch Jump button launch one jump per press. You can steer and fire in the air. Jumping keeps the same wall collisions and bite rules. Other players see your avatar rise and land. VR uses physical head and controller tracking.

On desktop and mobile, the gauntlets follow your stride, raise the weapon while sprinting and settle after landing. Firing brings the weapon back down. The system reduced-motion preference softens this movement. The reticle expands on each pulse. White marks indicate a hit, gold marks indicate a finishing hit. Confirmed hits produce a brief spray of blood and a low roar or high shriek according to the creature model. In co-op these are local predictions and the shared enemy count confirms the result.

## Lighting

The Ray tracing button toggles a WebGL 2 shader on the cobblestone floor. Each fragment traces a reflection ray toward nearby torch flames and a shadow ray toward the moon. The shader uses boxes for gate walls and ellipsoids for up to six nearby creatures. This effect is limited to the stone floor. It does not require hardware ray tracing. The setting is saved on this device.

## Castle sound

Click, tap or select Enter VR to enable sound. Stone footsteps follow travel distance, and landing has its own sound. During a reload the gauntlet exchanges a blue coil, lunar disc or ember drum with four timed sounds. The mixer prioritizes the player’s voice and reload cues during combat. VR leaves hands under physical tracking and animates the cell on the controller. Turn your head or camera to hear growls change direction. A snarl warns of a lunge. Back out of reach during the 360 ms warning to avoid damage. A low double thump confirms health loss. Close the menu or release the control after clearing the castle, then press again to replay.

The original sound effects live in `dist/client/keep/storm.wav`. Use `npm run sound` after editing `sound-bank.mjs` or the timing in `dist/client/clips.js`. Commit the rebuilt WAV with the source. The mixer loads the bank once, limits simultaneous effects and remembers mute on this device. `npm test` checks the clips, timing, attack cancellation and held fire. Test stereo and trigger release on the headset as well.

## Room voice
Join a room, then each participant who wants voice should select Join voice and allow microphone access before entering immersive mode. T or Quest X toggles mute. On mobile, reopen Menu and use Mute. Leave voice releases the microphone. Leaving the room ends voice. Other players with the code can also join voice. Only share codes with people you trust.

WebRTC sends audio directly between participants. The game server temporarily holds signaling descriptions with the guest pose and shares each description only with the intended voice peer. It does not record audio. Google STUN helps find a route and peers can learn one another’s network addresses. No paid TURN relay is configured. On networks that block peer connections, try the same Wi-Fi, leave voice, then rejoin. A tap may be needed to enable audio playback.

## Castle design

Client hit detection and room validation are designed for friendly co-op. The castle has no competitive anti-cheat.

The fortress layout and Stormcoil are original. Explore the bridge, courtyard, hall, four side rooms and the 72 m north wing. Upper towers are scenery. The two CC0 zombie meshes use custom procedural skeletons and motion. The castle uses its own night lighting and audio. The winter weather controls belong to the winter scene.

### Castle credits
- [Poly Haven Gothic Statue](https://polyhaven.com/a/gothic_statue) and [Large Castle Door](https://polyhaven.com/a/large_castle_door), CC0.
- [Castle Brick 01](https://polyhaven.com/a/castle_brick_01) and [Mossy Cobblestone](https://polyhaven.com/a/mossy_cobblestone), Poly Haven CC0. Local 1K color and normal maps.
- Kenney Blaster Kit, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), from [Hidencod/tge-assets on GitHub](https://github.com/Hidencod/tge-assets/tree/910146fb1a9e598f9eafd3bf0fa6ef8294d5f693/packs/blaster-kit). The Moon Pistol uses `blaster-b.glb` and the Ember Repeater uses `blaster-p.glb`. The original files are bundled as `moon.glb` and `ember.glb` with colors and magic seals added at runtime.
- Legacy Hunter model used only for compatibility testing from [Quaternius Ultimate Monsters](https://quaternius.com/packs/ultimatemonsters.html), CC0 1.0, via [monster_Demon.gltf on GitHub](https://github.com/yerdaulet-damir/liminal/blob/ff9ee5b57e2531b4f8841d6e7564283f943f6d34/client/public/models/monster_Demon.gltf). Repacked as `hunter.glb` with Walk, Run, Duck, Jump_Idle, Punch and Death clips.
- [Realistic Zombie Man](https://mint.gg/free-3d-models/realistic-zombie-man) and [Zombie Woman Character](https://mint.gg/free-3d-models/zombie-woman-character), Mint CC0. The app adds joint weights, movement and combat animation at runtime. Hunters and the Ash King use these same two bodies with custom armour, masks and leap poses. Crypt spiders are built and animated in code.
- Earlier model retained for compatibility tests only · [Kenney Mini Characters](https://kenney.nl/assets/mini-characters), CC0, animated zombie GLB from [VibeGamer](https://vibegamer.io/assets/free-glb-models#mini-characters-zombie-kenney).
- Three.js GLTFLoader and SkeletonUtils, MIT. Meshoptimizer decoder, MIT. Licenses are in dist/client/vendor.

## Winter watchtower

Append `/?winter` to the HTTPS origin in Meta Quest Browser. Use controllers. Choose Enter VR and allow immersive access. Stay inside your cleared boundary. Stop if uncomfortable.

## First test
Look around and lean sideways. The nearby grasses should shift against the distant mountains. Aim each controller at a tower window and press its trigger to toggle the light. Push the left stick gently forward. Flick the right stick sideways for a 30° snap, release to center, then repeat. Forward should follow the new heading. After 60 seconds exit VR via the headset menu. Record two views, left and right inputs, average frame rate (target 72+), and any stutter. The average includes startup and interruptions and cannot establish sustained performance. Try entering again.

## Multiplayer
1. Open Multiplayer on the flat screen. Choose a nickname and Create room.
2. Share Copy invite with up to five others. On a headset, you can also open the same scene, enter the 8-character code and nickname, then Join room.
3. Check both names appear before entering VR. Look to the sides and behind you. Each person sees the others as walkers in winter coats, with their nicknames overhead.
4. Press right B or H to wave. Move your controllers, switch weather with right A or F, or select a window. In the garden select a shape. Only the active scene is shared. Each device controls its own audio.
5. Exit VR to access Leave. A guest stops appearing after 15 seconds without updates. The scene resets after the last active player times out. Room links are bearer invitations. Use nicknames, as anyone with the code can join. Voice is optional. There is no text chat.

Cloudflare keeps the latest poses, names, wave timestamps and room state in memory. The alternate local server uses SQLite. Exiting VR alone keeps you connected. Players cannot physically block each other. Snapshots are interpolated, so slight delays are expected.

## Alternative local preview

For a local SQLite session with Node 24, run `npm start` and open [the tower](http://127.0.0.1:8000/?winter) or [the castle](http://127.0.0.1:8000/?castle). This local preview uses HTTP and an in-memory database. It requires no package installation. The Cloudflare preview above tests the actual Worker.

## Troubleshooting

A static-only upload supports solo play. Deploy the Worker from the project root for multiplayer. If Enter VR is missing, open the HTTPS link directly in Quest Browser and check permissions. For a rendering error, check WebGL 2 support.

Follow the tracks into the ground floor. At the gate sets a closer start before entering VR. Walk straight forward, then reverse to exit. Select Garden demo to test larger targets and trigger color changes. Use the winter scene link to return.

## Music
Choose YouTube music and press play in the visible player for the requested video. It needs internet and permission from the uploader to embed. VR entry closes the video. To use that recording in VR, select Load audio file with an authorized MP3 before entering VR. The file stays on your device for this session. The built-in 96-second instrumental starts on interaction unless muted or YouTube was selected. Use M or Pause music before entering VR to mute it.

## Weather and light
Snow starts by default. Press F, use the weather button or press right A in VR to cycle through snow, blizzard and clear skies. Clear reduces particle work. The flakes do not accumulate. Fog, sunlight, sky tint and wind change with the preset.

The ground uses offline ray-traced ambient occlusion with 48 cosine-weighted rays per sampled vertex within the central area, a 5 m range and a Blender BVH. Directional shadows use a cached shadow map. No live ray tracing. After a terrain or prop change, run node bake.mjs then blender -b --python-exit-code 1 -P bake.py from this directory on a Mac with Node 22+ and Blender in PATH. Run node test.mjs to test the doorway and weather.

## CC0 assets
Poly Haven models and textures, resized to 512 px for VR. See https://polyhaven.com/license
- https://polyhaven.com/a/wooden_lantern_01
- https://polyhaven.com/a/wooden_stool_01
- https://polyhaven.com/a/wooden_bucket_01
- https://polyhaven.com/a/wine_barrel_01
- https://polyhaven.com/a/rock_07
- https://polyhaven.com/a/tree_stump_01
- https://polyhaven.com/a/snow_02
