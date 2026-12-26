// Navi Online — Worker do Cloudflare.
// Arquivos estáticos saem de ./public; /ws/<codigo> abre a sala (um Durable Object por código).
// A sala só repassa o estado que cada jogador publica: os navios nunca passam pelo servidor,
// só os tiros e as respostas (água / acerto / afundou).

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/ws\/([A-Za-z]{4})$/);
    if (m) {
      const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1].toUpperCase()));
      return stub.fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
};

const MAX_PEERS = 8;
const MAX_STATE = 1800; // bytes; cabe no limite de 2 KB do attachment

export class Room {
  constructor(ctx) {
    this.ctx = ctx;
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
    if (this.ctx.getWebSockets().length >= MAX_PEERS) return new Response('sala cheia', { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), s: null });
    this.broadcast();
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > MAX_STATE + 20) return;
    let m;
    try { m = JSON.parse(msg); } catch { return; }
    if (m.t !== 'state' || !m.s || typeof m.s !== 'object' || Array.isArray(m.s)) return;
    if (JSON.stringify(m.s).length > MAX_STATE) return;
    const a = ws.deserializeAttachment();
    a.s = m.s;
    ws.serializeAttachment(a);
    this.broadcast();
  }

  webSocketClose(ws) { this.broadcast(ws); }
  webSocketError(ws) { this.broadcast(ws); }

  broadcast(gone) {
    const socks = this.ctx.getWebSockets().filter(w => w !== gone);
    const all = socks.map(w => w.deserializeAttachment());
    socks.forEach((w, j) => {
      const me = all[j];
      try { w.send(JSON.stringify({ t: 'peers', you: me.id, list: all.filter(a => a.id !== me.id) })); } catch {}
    });
  }
}
