// Audio only. The game server exchanges descriptions, never media.
export function voiceChat({
  iceServers = [{ urls: "stun:stun.l.google.com:19302" }],
} = {}) {
  const el = (id) => document.getElementById(id);
  const join = el("mic"),
    mute = el("mute"),
    status = el("micStatus"),
    hud = el("micHud");
  const links = new Map();
  let stream,
    epoch,
    me,
    pending = 0,
    muted = false,
    busy = false;
  function show(msg) {
    const connected = [...links.values()].filter(
      (l) => l.pc.connectionState === "connected",
    ).length;
    join.textContent = stream ? "Leave voice" : "Join voice";
    mute.hidden = !stream;
    mute.textContent = muted ? "Unmute" : "Mute";
    hud.textContent = stream ? (muted ? "Muted" : "Mic on") : "";
    status.textContent =
      msg ||
      (!stream
        ? ""
        : (muted ? "Muted" : "Mic live") +
          " · " +
          connected +
          " connected" +
          (links.size > connected ? " · connecting" : ""));
  }
  function drop(id) {
    const l = links.get(id);
    if (!l) return;
    links.delete(id);
    l.pc.onconnectionstatechange = null;
    l.pc.close();
    l.audio.pause();
    l.audio.srcObject = null;
    l.audio.remove();
  }
  function stop(message = "") {
    pending++;
    epoch = null;
    me = null;
    muted = false;
    join.disabled = false;
    for (const id of links.keys()) drop(id);
    const old = stream;
    stream = null;
    old?.getTracks().forEach((t) => t.stop());
    show(message);
  }
  async function start() {
    if (stream) return stop();
    if (
      !navigator.mediaDevices?.getUserMedia ||
      !globalThis.RTCPeerConnection
    ) {
      show("Voice requires microphone access and HTTPS");
      return;
    }
    const ticket = ++pending;
    join.disabled = true;
    show("Waiting for microphone permission…");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      if (ticket !== pending) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = media;
      epoch = crypto.randomUUID().replaceAll("-", "");
      stream.getAudioTracks()[0].onended = () => {
        if (stream === media) stop("Microphone disconnected");
      };
      show();
    } catch {
      if (ticket === pending)
        stop("Microphone unavailable. Check browser permissions and retry.");
    } finally {
      join.disabled = false;
    }
  }
  function toggle() {
    if (!stream) return;
    muted = !muted;
    for (const t of stream.getAudioTracks()) t.enabled = !muted;
    show();
  }
  join.onclick = () => start();
  mute.onclick = toggle;
  window.addEventListener("keydown", (e) => {
    if (!e.repeat && e.code === "KeyT" && e.target.tagName !== "INPUT")
      toggle();
  });
  function connect(id) {
    const pc = new RTCPeerConnection({ iceServers }),
      audio = new Audio();
    audio.autoplay = true;
    audio.playsInline = true;
    const l = { pc, audio, id };
    links.set(id, l);
    pc.ontrack = (e) => {
      const media = e.streams[0] || new MediaStream([e.track]);
      audio.srcObject = media;
      audio.play().catch(() => {
        show("Tap the page to hear voice");
        window.addEventListener(
          "pointerdown",
          () => {
            if (links.get(id) === l) audio.play().catch(() => {});
          },
          { once: true },
        );
      });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        l.connectedAt = Date.now();
        show();
      } else if (pc.connectionState === "failed") {
        show("Voice connection failed. Rejoin voice or try the same Wi-Fi.");
      } else show();
    };
    for (const track of stream.getAudioTracks()) pc.addTrack(track, stream);
    return l;
  }
  async function describe(l, type, remote) {
    const pc = l.pc;
    if (remote) await pc.setRemoteDescription(remote);
    if (!type) return;
    await pc.setLocalDescription(
      type === "offer" ? await pc.createOffer() : await pc.createAnswer(),
    );
    if (pc.iceGatheringState !== "complete")
      await new Promise((resolve) => {
        const timeout = setTimeout(resolve, 3000);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === "complete") {
            clearTimeout(timeout);
            resolve();
          }
        };
      });
    if (links.get(l.id) === l)
      l.out = { to: l.id, type, sdp: pc.localDescription.sdp };
  }
  async function sync(players) {
    if (!stream || busy) return;
    const own = players.find((p) => p.me)?.voice;
    if (!own || own.epoch !== epoch) return;
    me = own.id;
    const others = players.filter((p) => !p.me && p.voice);
    const ids = new Set(others.map((p) => p.voice.id));
    for (const id of links.keys()) if (!ids.has(id)) drop(id);
    busy = true;
    try {
      await Promise.all(
        others.map(async ({ voice: { id, signal } }) => {
          let l = links.get(id);
          if (!l) {
            if (me < id) {
              l = connect(id);
              await describe(l, "offer");
            } else if (signal?.type === "offer") {
              l = connect(id);
              await describe(l, "answer", signal);
            }
          } else if (signal?.type === "answer" && !l.pc.remoteDescription)
            await describe(l, null, signal);
        }),
      );
    } catch {
      if (stream) show("Could not link audio. Leave and rejoin voice.");
    } finally {
      busy = false;
    }
  }
  return {
    start,
    stop,
    sync,
    toggle,
    get label() {
      return stream ? (muted ? "MUTED" : "MIC ON") : "";
    },
    snapshot() {
      if (!stream) return null;
      return {
        epoch,
        muted,
        signals: [...links.values()]
          .filter(
            (l) =>
              l.out && (!l.connectedAt || Date.now() - l.connectedAt < 4000),
          )
          .map((l) => l.out),
      };
    },
  };
}
