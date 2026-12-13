# Quest Lab 0.8 · Blackthorn

A six-player browser game for Meta Quest 3S, desktop and mobile. Cloudflare opens the castle by default. Use `/?winter` for the watchtower and `/?garden` for the original garden.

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

## Tests and editing

- `npm run check` runs the local suite and a Wrangler dry run without publishing.
- With `npm run dev` on port 8787, run `npm run test:cloudflare` in another terminal. Use a fresh test server. It exercises asset routing, WebSockets, HTTP recovery, multiplayer and room expiry. The expiry test takes about 16 seconds.
- `dist/client/main.js` sets up rendering and VR. Edit `controls.js` for mouse and touch, `night.js` for the castle, `siege.js` for shared gameplay and `transport.js` for networking. Keep these source files under version control.
- `cloudflare.js` owns live rooms. `protocol.js` validates messages and filters voice data. The alternate local Node server and older D1 deployment use `rooms.js`. Run `npm run build` to regenerate `dist/server/index.js` after changes to the shared protocol or simulation. Avoid editing the generated file.
- For headset verification, check separate eye views, physical leaning, controller tracking, movement, snap turns, trigger input, voice with a friend and sustained frame rate on the device. Desktop tests cannot verify these.

## Play Blackthorn

In Quest Browser, open Multiplayer, choose a nickname, create a room and share Copy invite. Friends can also open Blackthorn and enter the same room code. Confirm names, then enter VR. You can play solo by skipping the room. Everyone gets a pulse gun, including late arrivals. No friendly fire. The room holds up to six.

Cross the bridge, clear the courtyard and enter the vaulted hall. The two left exits lead to the Archives and Crypt. The two right exits lead to the Chapel and Vault. Each pair connects through its own passage. Walk toward the red markers. Two hits defeat a zombie. The team shares enemy positions, damage and remaining count. Your own three hearts reset at the bridge after three bites. Hold up the right controller to read the counter. After the team clears all 20, fire again for a new round.

- Quest 3S · Left stick moves, hold left grip to run, right stick turns 30°, trigger fires, B waves. Check your health bar on the right controller. X mutes after joining voice. Use the system menu to exit VR.
- Desktop · WASD moves, Shift runs. Select Mouse look to lock the crosshair, then move the mouse and hold the left button to fire. Escape releases the cursor. In unlocked mode drag to look, click a target or use Space for the crosshair. V hides or opens the menu. H waves.
- M pauses the background audio. Your own pulse sounds are separate. The old winter scene and garden remain available. Codes are scoped to the scene.

- Mobile · Choose Play with touch. Use the left pad to walk, toggle Run, swipe to look and hold Fire. You can drag on Fire to keep tracking a target. Tap a zombie directly for light aim assistance.
- The health bar shows three hits. The top counter and controller display identify the current area.

## Room voice
Join a room, then each participant who wants voice should select Join voice and allow microphone access before entering immersive mode. T or Quest X toggles mute. On mobile, reopen Menu and use Mute. Leave voice releases the microphone. Leaving the room ends voice. Other players with the code can also join voice. Only share codes with people you trust.

WebRTC sends audio directly between participants. The game server temporarily holds signaling descriptions with the guest pose and shares each description only with the intended voice peer. It does not record audio. Google STUN helps find a route and peers can learn one another’s network addresses. No paid TURN relay is configured. On networks that block peer connections, try the same Wi-Fi, leave voice, then rejoin. A tap may be needed to enable audio playback.

## Castle design

Client hit detection and room validation are designed for friendly co-op. The castle has no competitive anti-cheat.

The fortress layout and pulse gun are original. Explore the bridge, courtyard, hall and four side rooms with connecting passages. Upper towers are scenery. The two CC0 zombie meshes use custom procedural skeletons and motion. The castle uses its own night lighting and audio. The winter weather controls belong to the winter scene.

### Castle credits
- [Poly Haven Gothic Statue](https://polyhaven.com/a/gothic_statue) and [Large Castle Door](https://polyhaven.com/a/large_castle_door), CC0.
- [Castle Brick 01](https://polyhaven.com/a/castle_brick_01) and [Mossy Cobblestone](https://polyhaven.com/a/mossy_cobblestone), Poly Haven CC0. Local 1K color and normal maps.
- [Realistic Zombie Man](https://mint.gg/free-3d-models/realistic-zombie-man) and [Zombie Woman Character](https://mint.gg/free-3d-models/zombie-woman-character), Mint CC0. The app adds joint weights, movement and combat animation at runtime.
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

The server stores latest poses, names, wave timestamps and room state in SQLite. New joins purge expired entries. Exit VR alone keeps you connected. Players cannot physically block each other. The room uses HTTP snapshots with interpolation, so slight delays are expected.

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
