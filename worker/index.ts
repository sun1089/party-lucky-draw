interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  ROOM_HUB: {
    idFromName: (name: string) => unknown;
    get: (id: unknown) => { fetch: (req: Request) => Promise<Response> };
  };
}

interface StoredRoomState {
  roomCode: string;
  hostActive: boolean;
  expiresAt?: number;
  updatedAt: number;
  [key: string]: unknown;
}

const ROOM_TTL_MS = 2 * 60 * 60 * 1000;

export class RoomHub {
  private state: {
    storage: {
      get: <T>(key: string) => Promise<T | undefined>;
      put: (key: string, val: unknown) => Promise<void>;
      delete: (key: string) => Promise<void>;
    };
  };
  private sockets: Map<WebSocket, { role: string; clientId: string }> = new Map();

  constructor(state: { storage: RoomHub['state']['storage'] }) {
    this.state = state;
  }

  private getViewerCount(): number {
    let count = 0;
    this.sockets.forEach((meta) => {
      if (meta.role === 'viewer' || meta.role === 'remote') count++;
    });
    return count;
  }

  private broadcast(msg: unknown, onlyRole?: 'host' | 'clients'): void {
    const raw = JSON.stringify(msg);
    this.sockets.forEach((meta, ws) => {
      if (onlyRole === 'host' && meta.role !== 'host') return;
      if (onlyRole === 'clients' && meta.role === 'host') return;
      try {
        ws.send(raw);
      } catch {
        this.sockets.delete(ws);
      }
    });
  }

  private notifyViewerCount(): void {
    this.broadcast({ type: 'VIEWER_COUNT', count: this.getViewerCount() }, 'host');
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // WebSocket upgrade for real-time room sync
    if (request.headers.get('Upgrade') === 'websocket') {
      const role = url.searchParams.get('role') || 'viewer';
      const clientId = url.searchParams.get('clientId') || crypto.randomUUID();

      // @ts-expect-error Cloudflare Workers WebSocketPair global
      const pair = new WebSocketPair();
      const client = pair[0] as WebSocket;
      const server = pair[1] as WebSocket;

      // @ts-expect-error Cloudflare Workers server.accept()
      server.accept();
      this.sockets.set(server, { role, clientId });

      const current = await this.state.storage.get<StoredRoomState>('room');
      const now = Date.now();
      const expired =
        !current ||
        !current.hostActive ||
        (current.expiresAt ? now > current.expiresAt : now > current.updatedAt + ROOM_TTL_MS);

      if (role !== 'host') {
        if (expired) {
          server.send(JSON.stringify({ type: 'HOST_STOPPED', roomCode: current?.roomCode || '' }));
        } else {
          server.send(JSON.stringify({ type: 'STATE_SYNC', payload: current }));
        }
        this.notifyViewerCount();
      } else {
        this.notifyViewerCount();
      }

      server.addEventListener('message', async (ev: MessageEvent) => {
        try {
          const msg = JSON.parse(String(ev.data)) as { type: string; payload?: StoredRoomState };
          if (msg.type === 'STATE_SYNC' && msg.payload && role === 'host') {
            const payload: StoredRoomState = {
              ...msg.payload,
              updatedAt: Date.now(),
              expiresAt: Date.now() + ROOM_TTL_MS,
            };
            await this.state.storage.put('room', payload);
            this.broadcast({ type: 'STATE_SYNC', payload }, 'clients');
          } else if (msg.type === 'TRIGGER_DRAW') {
            this.broadcast(msg, 'host');
          } else if (msg.type === 'HOST_STOPPED' && role === 'host') {
            await this.state.storage.delete('room');
            this.broadcast(msg, 'clients');
          }
        } catch {
          // ignore malformed messages
        }
      });

      const cleanup = () => {
        this.sockets.delete(server);
        if (role !== 'host') {
          this.notifyViewerCount();
        }
      };
      server.addEventListener('close', cleanup);
      server.addEventListener('error', cleanup);

      // @ts-expect-error Cloudflare Workers WebSocket 101 Response
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === 'GET') {
      const current = await this.state.storage.get<StoredRoomState>('room');
      const now = Date.now();
      if (
        !current ||
        !current.hostActive ||
        (current.expiresAt ? now > current.expiresAt : now > current.updatedAt + ROOM_TTL_MS)
      ) {
        if (current) await this.state.storage.delete('room');
        return Response.json({ expired: true }, { status: 404 });
      }
      return Response.json({ ok: true, state: current, viewerCount: this.getViewerCount() });
    }

    if (request.method === 'POST') {
      const payload = (await request.json()) as StoredRoomState;
      const saved: StoredRoomState = {
        ...payload,
        updatedAt: Date.now(),
        expiresAt: Date.now() + ROOM_TTL_MS,
      };
      await this.state.storage.put('room', saved);
      this.broadcast({ type: 'STATE_SYNC', payload: saved }, 'clients');
      return Response.json({ ok: true, viewerCount: this.getViewerCount() });
    }

    if (request.method === 'DELETE') {
      await this.state.storage.delete('room');
      this.broadcast({ type: 'HOST_STOPPED' }, 'clients');
      return Response.json({ ok: true });
    }

    return new Response('Method Not Allowed', { status: 405 });
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/room\/([A-Za-z0-9_-]{2,16})$/);
    if (match) {
      const roomCode = match[1].toUpperCase();
      const id = env.ROOM_HUB.idFromName(roomCode);
      const stub = env.ROOM_HUB.get(id);
      return stub.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
