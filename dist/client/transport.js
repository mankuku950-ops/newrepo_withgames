// One request in flight per player. A retry keeps the same sequence number.
export function roomTransport(room, origin = location.origin) {
  const url = new URL("/api/room", origin);
  let socket,
    pending,
    closed = false,
    retryAt = 0;

  function connect() {
    if (closed || socket || Date.now() < retryAt || !globalThis.WebSocket)
      return;
    const ws = new URL(url);
    ws.protocol = ws.protocol === "https:" ? "wss:" : "ws:";
    ws.searchParams.set("room", room);
    try {
      socket = new WebSocket(ws);
    } catch {
      retryAt = Date.now() + 30000;
      return;
    }
    const connection = socket;
    const handshake = setTimeout(() => connection.close(), 5000);
    connection.onopen = () => clearTimeout(handshake);
    connection.onclose = () => {
      clearTimeout(handshake);
      if (connection !== socket) return;
      socket = null;
      retryAt = Date.now() + 30000;
      if (pending?.socket === connection)
        pending.reject(Error("Socket closed"));
    };
    connection.onmessage = ({ data }) => {
      if (pending?.socket !== connection) return;
      try {
        const [status, body] = JSON.parse(data);
        pending.resolve(Response.json(body, { status }));
      } catch (error) {
        pending.reject(error);
      }
    };
  }

  async function send(message) {
    const body = JSON.stringify(message);
    if (socket && socket.readyState === WebSocket.OPEN) {
      let timer;
      try {
        return await new Promise((resolve, reject) => {
          pending = { resolve, reject, socket };
          timer = setTimeout(() => reject(Error("Socket timeout")), 3500);
          socket.send(body);
        });
      } catch {
        socket?.close();
        if (closed) throw Error("Room closed");
      } finally {
        clearTimeout(timer);
        pending = null;
      }
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    pending = { reject: () => controller.abort() };
    try {
      const response = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (response.ok && response.headers.get("X-Room-Socket") === "1")
        connect();
      return response;
    } finally {
      clearTimeout(timer);
      pending = null;
    }
  }

  return {
    send,
    get connected() {
      return !!socket && socket.readyState === WebSocket.OPEN;
    },
    close() {
      closed = true;
      pending?.reject(Error("Room closed"));
      socket?.close();
    },
  };
}
