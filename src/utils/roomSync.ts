import { DrawRecord, PoolItem, ThemeId } from '../types';

export interface RoomSyncState {
  roomCode: string;
  hostActive: boolean;
  allowAnyoneToDraw: boolean;
  themeId: ThemeId;
  prizeName: string;
  drawCount: number;
  availableCount: number;
  totalCount: number;
  isDrawing: boolean;
  displayItems: PoolItem[];
  lastRecord: DrawRecord | null;
  updatedAt: number;
}

export type RoomMessage =
  | { type: 'STATE_SYNC'; payload: RoomSyncState }
  | { type: 'VIEWER_PING'; clientId: string; ts: number }
  | { type: 'VIEWER_LEAVE'; clientId: string }
  | { type: 'TRIGGER_DRAW'; clientId: string }
  | { type: 'HOST_STOPPED'; roomCode: string };

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getHostPeerId(roomCode: string): string {
  return `party-lucky-draw-host-${roomCode.toUpperCase()}`;
}

export function getRoomStorageKey(roomCode: string): string {
  return `party-lucky-draw-room-${roomCode}`;
}

export function saveRoomSnapshot(state: RoomSyncState): void {
  try {
    localStorage.setItem(getRoomStorageKey(state.roomCode), JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function loadRoomSnapshot(roomCode: string): RoomSyncState | null {
  try {
    const raw = localStorage.getItem(getRoomStorageKey(roomCode));
    if (!raw) return null;
    return JSON.parse(raw) as RoomSyncState;
  } catch {
    return null;
  }
}

export function parseRoomFromHash(): {
  mode: 'host' | 'viewer' | 'remote' | null;
  roomCode: string | null;
} {
  if (typeof window === 'undefined') return { mode: null, roomCode: null };
  const hash = window.location.hash.replace(/^#/, '');
  const params = new URLSearchParams(hash);
  const host = params.get('host');
  if (host) return { mode: 'host', roomCode: host.toUpperCase() };
  const room = params.get('room');
  if (room) return { mode: 'viewer', roomCode: room.toUpperCase() };
  const remote = params.get('remote');
  if (remote) return { mode: 'remote', roomCode: remote.toUpperCase() };
  return { mode: null, roomCode: null };
}
