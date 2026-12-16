import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import {
  Sparkles,
  SlidersHorizontal,
  History,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { EVENT_THEMES } from './themes';
import { AppSettings, DrawRecord, PoolItem } from './types';
import { ThemeDecorations } from './components/ThemeDecorations';
import { DrawStage } from './components/DrawStage';
import { PoolSettingsPanel } from './components/PoolSettingsPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { RoomBar } from './components/RoomBar';
import { AdSpace, hasConfiguredAds } from './components/AdSpace';
import { PrivacyModal } from './components/PrivacyModal';
import { SiteInfoSection } from './components/SiteInfoSection';
import {
  ROOM_TTL_MS,
  RoomMessage,
  RoomSyncState,
  cleanupExpiredRooms,
  generateRoomCode,
  getHostPeerId,
  getRoomStorageKey,
  isRoomExpired,
  loadRoomSnapshot,
  parseRoomFromHash,
  removeRoomSnapshot,
  saveRoomSnapshot,
} from './utils/roomSync';

const STORAGE_KEY = 'party-lucky-draw-v1';

const DEFAULT_SETTINGS: AppSettings = {
  themeId: 'light',
  poolMode: 'range',
  rangeStart: 1,
  rangeEnd: 100,
  zeroPad: true,
  customInput: '001, 002, 003, 004, 005, 006, 007, 008, 009, 010',
  drawCount: 1,
  excludeDrawn: true,
  manualExcludedValues: [],
  prizeName: 'Grand Prize',
  soundEnabled: true,
  animationDurationMs: 2500,
  drawSchedule: [],
};

interface PersistedState {
  settings: AppSettings;
  excelPool: PoolItem[];
  records: DrawRecord[];
  drawnExcludedValues: string[];
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        settings: DEFAULT_SETTINGS,
        excelPool: [],
        records: [],
        drawnExcludedValues: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      excelPool: Array.isArray(parsed.excelPool) ? parsed.excelPool : [],
      records: Array.isArray(parsed.records) ? parsed.records : [],
      drawnExcludedValues: Array.isArray(parsed.drawnExcludedValues)
        ? parsed.drawnExcludedValues
        : [],
    };
  } catch {
    return {
      settings: DEFAULT_SETTINGS,
      excelPool: [],
      records: [],
      drawnExcludedValues: [],
    };
  }
}

type ActiveTab = 'stage' | 'pool' | 'history';

export function App() {
  const initial = useMemo(() => loadState(), []);

  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [excelPool, setExcelPool] = useState<PoolItem[]>(initial.excelPool);
  const [records, setRecords] = useState<DrawRecord[]>(initial.records);
  const [drawnExcludedValues, setDrawnExcludedValues] = useState<string[]>(
    initial.drawnExcludedValues
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('stage');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // Room state
  const initialHash = useMemo(() => parseRoomFromHash(), []);
  const [roomMode, setRoomMode] = useState<'host' | 'viewer' | 'remote' | null>(
    initialHash.mode
  );
  const [roomCode, setRoomCode] = useState<string | null>(initialHash.roomCode);
  const [allowAnyoneToDraw, setAllowAnyoneToDraw] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [remoteState, setRemoteState] = useState<RoomSyncState | null>(() =>
    initialHash.roomCode ? loadRoomSnapshot(initialHash.roomCode) : null
  );
  const [externalTriggerId, setExternalTriggerId] = useState(0);
  const [hostIsDrawing, setHostIsDrawing] = useState(false);
  const [hostRollingSlots, setHostRollingSlots] = useState<PoolItem[]>([]);
  const [roomNotice, setRoomNotice] = useState<string | null>(null);
  const [roomRecordIds, setRoomRecordIds] = useState<string[]>(() => {
    if (initialHash.mode !== 'host' || !initialHash.roomCode) return [];
    try {
      const raw = localStorage.getItem(`party-lucky-draw-room-recs-${initialHash.roomCode}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const clientIdRef = useRef<string>(
    `client-${Math.random().toString(36).slice(2, 9)}`
  );
  const channelRef = useRef<BroadcastChannel | null>(null);
  const viewersMapRef = useRef<Map<string, number>>(new Map());
  const peerRef = useRef<Peer | null>(null);
  const hostPeerConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const clientPeerConnRef = useRef<DataConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const wsViewerCountRef = useRef<number>(0);
  const hasReceivedSyncRef = useRef<boolean>(false);
  const latestHostSyncRef = useRef<RoomSyncState | null>(null);
  const allowAnyoneRef = useRef<boolean>(allowAnyoneToDraw);

  useEffect(() => {
    cleanupExpiredRooms();
  }, []);

  useEffect(() => {
    allowAnyoneRef.current = allowAnyoneToDraw;
  }, [allowAnyoneToDraw]);

  const activeThemeId =
    (roomMode === 'viewer' || roomMode === 'remote') && remoteState
      ? remoteState.themeId
      : settings.themeId;
  const theme = EVENT_THEMES[activeThemeId] || EVENT_THEMES.light;

  useEffect(() => {
    try {
      const payload: PersistedState = {
        settings,
        excelPool,
        records,
        drawnExcludedValues,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [settings, excelPool, records, drawnExcludedValues]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  // Compute total pool based on selected poolMode
  const totalPool: PoolItem[] = useMemo(() => {
    if (settings.poolMode === 'excel') {
      return excelPool;
    }

    if (settings.poolMode === 'custom') {
      const tokens = settings.customInput
        .split(/[\n,;]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      const unique = Array.from(new Set(tokens));
      return unique.map((val, idx) => ({
        id: `custom-${idx}-${val}`,
        value: val,
      }));
    }

    // Range mode
    const start = Math.min(settings.rangeStart, settings.rangeEnd);
    const end = Math.max(settings.rangeStart, settings.rangeEnd);
    const clampedEnd = Math.min(end, start + 9999);
    const padLength = settings.zeroPad ? String(clampedEnd).length : 0;

    const items: PoolItem[] = [];
    for (let n = start; n <= clampedEnd; n++) {
      const val = padLength > 0 ? String(n).padStart(padLength, '0') : String(n);
      items.push({ id: `range-${val}`, value: val });
    }
    return items;
  }, [
    settings.poolMode,
    settings.rangeStart,
    settings.rangeEnd,
    settings.zeroPad,
    settings.customInput,
    excelPool,
  ]);

  // Compute excluded set and available pool
  const excludedSet = useMemo(() => {
    const set = new Set<string>(settings.manualExcludedValues);
    if (settings.excludeDrawn) {
      drawnExcludedValues.forEach((v) => set.add(v));
    }
    return set;
  }, [settings.manualExcludedValues, settings.excludeDrawn, drawnExcludedValues]);

  const availablePool = useMemo(() => {
    return totalPool.filter((item) => !excludedSet.has(item.value));
  }, [totalPool, excludedSet]);

  const activeSchedulePart = useMemo(() => {
    return settings.drawSchedule.find((p) => p.completedTimes < p.times) ?? null;
  }, [settings.drawSchedule]);

  const effectiveDrawCount = activeSchedulePart
    ? activeSchedulePart.numbersPerDraw
    : settings.drawCount;

  const effectivePrizeName = activeSchedulePart
    ? `${activeSchedulePart.name || 'Part'} (${activeSchedulePart.completedTimes + 1}/${activeSchedulePart.times})`
    : settings.prizeName;

  const scheduleLabel = activeSchedulePart
    ? `${activeSchedulePart.name || 'Part'} (${activeSchedulePart.completedTimes + 1}/${activeSchedulePart.times})`
    : null;

  const handleDrawComplete = (drawnItems: PoolItem[], poolSizeBefore: number) => {
    const nextRound = records.length > 0 ? records[0].round + 1 : 1;
    const newRecord: DrawRecord = {
      id: `draw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      round: nextRound,
      prizeName: effectivePrizeName.trim() || `Round ${nextRound}`,
      drawnItems,
      timestamp: new Date().toISOString(),
      themeId: settings.themeId,
      poolSizeBefore,
    };

    setRecords((prev) => [newRecord, ...prev]);
    if (roomMode === 'host' && roomCode) {
      setRoomRecordIds((prev) => {
        const next = [newRecord.id, ...prev];
        try {
          localStorage.setItem(
            `party-lucky-draw-room-recs-${roomCode}`,
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
    }
    if (activeSchedulePart) {
      setSettings((prev) => ({
        ...prev,
        drawSchedule: prev.drawSchedule.map((p) =>
          p.id === activeSchedulePart.id
            ? { ...p, completedTimes: Math.min(p.times, p.completedTimes + 1) }
            : p
        ),
      }));
    }
    if (settings.excludeDrawn) {
      setDrawnExcludedValues((prev) =>
        Array.from(new Set([...prev, ...drawnItems.map((d) => d.value)]))
      );
    }
  };

  const clearExpiredRoom = useCallback(
    (code: string | null, noticeMessage?: string) => {
      if (code) {
        removeRoomSnapshot(code);
        try {
          localStorage.removeItem(`party-lucky-draw-room-recs-${code}`);
        } catch {
          // ignore
        }
      }
      viewersMapRef.current.clear();
      hostPeerConnsRef.current.clear();
      wsViewerCountRef.current = 0;
      hasReceivedSyncRef.current = false;
      setViewerCount(0);
      setRoomMode(null);
      setRoomCode(null);
      setRemoteState(null);
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
      if (noticeMessage) {
        setRoomNotice(noticeMessage);
      }
    },
    []
  );

  const roomRecords = useMemo(() => {
    if (roomMode !== 'host') return [];
    const idSet = new Set(roomRecordIds);
    return records.filter((r) => idSet.has(r.id));
  }, [roomMode, roomRecordIds, records]);

  // Room sync setup (BroadcastChannel + storage fallback)
  const buildHostSyncState = useCallback((): RoomSyncState | null => {
    if (roomMode !== 'host' || !roomCode) return null;
    const now = Date.now();
    return {
      roomCode,
      hostActive: true,
      allowAnyoneToDraw,
      themeId: settings.themeId,
      prizeName: effectivePrizeName,
      drawCount: effectiveDrawCount,
      availableCount: availablePool.length,
      totalCount: totalPool.length,
      isDrawing: hostIsDrawing,
      displayItems: hostIsDrawing ? hostRollingSlots : records[0]?.drawnItems ?? [],
      lastRecord: records[0] ?? null,
      roomRecords,
      updatedAt: now,
      expiresAt: now + ROOM_TTL_MS,
    };
  }, [
    roomMode,
    roomCode,
    allowAnyoneToDraw,
    settings.themeId,
    effectivePrizeName,
    effectiveDrawCount,
    availablePool.length,
    totalPool.length,
    hostIsDrawing,
    hostRollingSlots,
    records,
    roomRecords,
  ]);

  useEffect(() => {
    if (!roomCode || !roomMode) {
      channelRef.current?.close();
      channelRef.current = null;
      wsRef.current?.close();
      wsRef.current = null;
      peerRef.current?.destroy();
      peerRef.current = null;
      hostPeerConnsRef.current.clear();
      clientPeerConnRef.current = null;
      wsViewerCountRef.current = 0;
      hasReceivedSyncRef.current = false;
      return;
    }

    hasReceivedSyncRef.current = false;

    const updateTotalViewers = () => {
      setViewerCount(
        wsViewerCountRef.current +
          viewersMapRef.current.size +
          hostPeerConnsRef.current.size
      );
    };

    const channelName = `party-lucky-draw-room-${roomCode}`;
    const channel =
      typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel(channelName)
        : null;
    channelRef.current = channel;

    const handleMsg = (msg: RoomMessage | { type: 'VIEWER_COUNT'; count: number }) => {
      if (msg.type === 'VIEWER_COUNT') {
        wsViewerCountRef.current = msg.count;
        updateTotalViewers();
        return;
      }
      if (roomMode === 'host') {
        if (msg.type === 'VIEWER_PING') {
          viewersMapRef.current.set(msg.clientId, Date.now());
          updateTotalViewers();
          const snap = latestHostSyncRef.current;
          if (snap) {
            channel?.postMessage({ type: 'STATE_SYNC', payload: snap } satisfies RoomMessage);
          }
        } else if (msg.type === 'VIEWER_LEAVE') {
          viewersMapRef.current.delete(msg.clientId);
          updateTotalViewers();
        } else if (msg.type === 'TRIGGER_DRAW') {
          if (allowAnyoneRef.current || msg.clientId.startsWith('remote-')) {
            setActiveTab('stage');
            setExternalTriggerId((n) => n + 1);
          }
        }
      } else {
        if (msg.type === 'STATE_SYNC') {
          if (isRoomExpired(msg.payload)) {
            clearExpiredRoom(
              roomCode,
              'This live-shared room has expired and has been cleared.'
            );
          } else {
            hasReceivedSyncRef.current = true;
            setRemoteState(msg.payload);
          }
        } else if (msg.type === 'HOST_STOPPED') {
          clearExpiredRoom(
            roomCode,
            'This live-shared room has expired and has been cleared.'
          );
        }
      }
    };

    if (channel) {
      channel.onmessage = (ev) => handleMsg(ev.data as RoomMessage);
    }

    // 1) Cloudflare Worker WebSocket + HTTP relay (works across all phones & networks)
    let wsClosed = false;
    let wsReconnectTimer: number | undefined;
    let connectTimeout: number | undefined;
    let hasWorkerApi = false;

    const connectWorkerWs = () => {
      if (wsClosed) return;
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${proto}//${window.location.host}/api/room/${encodeURIComponent(
          roomCode
        )}?role=${encodeURIComponent(roomMode)}&clientId=${encodeURIComponent(
          clientIdRef.current
        )}`;
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          hasWorkerApi = true;
          if (roomMode === 'host' && latestHostSyncRef.current) {
            ws.send(
              JSON.stringify({
                type: 'STATE_SYNC',
                payload: latestHostSyncRef.current,
              })
            );
          }
        };

        ws.onmessage = (ev) => {
          hasWorkerApi = true;
          try {
            const parsed = JSON.parse(String(ev.data));
            handleMsg(parsed);
          } catch {
            // ignore
          }
        };

        ws.onclose = () => {
          wsRef.current = null;
          if (!wsClosed && hasWorkerApi) {
            wsReconnectTimer = window.setTimeout(connectWorkerWs, 2500);
          }
        };
      } catch {
        // ignore if WebSocket is unavailable
      }
    };

    // Check HTTP endpoint for initial state (and detect if Worker API is active)
    if (roomMode === 'host') {
      const snap = latestHostSyncRef.current;
      if (snap) {
        fetch(`/api/room/${encodeURIComponent(roomCode)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snap),
        }).catch(() => {});
      }
      connectWorkerWs();
    } else {
      fetch(`/api/room/${encodeURIComponent(roomCode)}`)
        .then(async (res) => {
          const ct = res.headers.get('content-type') || '';
          if (!ct.includes('application/json')) return; // Vite dev server returns HTML
          hasWorkerApi = true;
          if (res.status === 404) {
            clearExpiredRoom(
              roomCode,
              'This live-shared room has expired and has been cleared.'
            );
            return;
          }
          const data = (await res.json()) as { state?: RoomSyncState };
          if (data.state) {
            hasReceivedSyncRef.current = true;
            setRemoteState(data.state);
          }
          connectWorkerWs();
        })
        .catch(() => {
          connectWorkerWs();
        });
    }

    // 2) Cross-device WebRTC fallback via PeerJS (used on localhost / static hosts without Worker API)
    let peer: Peer | null = null;
    try {
      const peerId =
        roomMode === 'host'
          ? getHostPeerId(roomCode)
          : `${roomMode === 'remote' ? 'remote' : 'viewer'}-${clientIdRef.current}`;
      peer = new Peer(peerId, {
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });
      peerRef.current = peer;

      if (roomMode === 'host') {
        peer.on('connection', (conn) => {
          conn.on('open', () => {
            hostPeerConnsRef.current.set(conn.peer, conn);
            updateTotalViewers();
            const snap = latestHostSyncRef.current;
            if (snap) {
              conn.send({ type: 'STATE_SYNC', payload: snap } satisfies RoomMessage);
            }
          });
          conn.on('data', (data) => {
            if (data && typeof data === 'object' && 'type' in data) {
              handleMsg(data as RoomMessage);
            }
          });
          const removeConn = () => {
            hostPeerConnsRef.current.delete(conn.peer);
            updateTotalViewers();
          };
          conn.on('close', removeConn);
          conn.on('error', removeConn);
        });
      } else {
        peer.on('open', () => {
          if (!peer) return;
          const conn = peer.connect(getHostPeerId(roomCode), { reliable: true });
          clientPeerConnRef.current = conn;
          conn.on('data', (data) => {
            if (data && typeof data === 'object' && 'type' in data) {
              handleMsg(data as RoomMessage);
            }
          });
          conn.on('close', () => {
            clientPeerConnRef.current = null;
          });
        });
      }

      peer.on('error', () => {
        // Fallback silently
      });
    } catch {
      // Ignore WebRTC initialization errors
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === getRoomStorageKey(roomCode) && roomMode !== 'host') {
        if (!ev.newValue) {
          clearExpiredRoom(
            roomCode,
            'This live-shared room has expired and has been cleared.'
          );
          return;
        }
        try {
          const parsed = JSON.parse(ev.newValue) as RoomSyncState;
          if (isRoomExpired(parsed)) {
            clearExpiredRoom(
              roomCode,
              'This live-shared room has expired and has been cleared.'
            );
          } else {
            hasReceivedSyncRef.current = true;
            setRemoteState(parsed);
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    let pingInterval: number | undefined;
    let pruneInterval: number | undefined;

    if (roomMode === 'host') {
      pruneInterval = window.setInterval(() => {
        const now = Date.now();
        let changed = false;
        viewersMapRef.current.forEach((ts, id) => {
          if (now - ts > 12000) {
            viewersMapRef.current.delete(id);
            changed = true;
          }
        });
        if (changed) updateTotalViewers();

        const snap = latestHostSyncRef.current;
        if (snap && snap.expiresAt && now > snap.expiresAt) {
          const stopMsg: RoomMessage = { type: 'HOST_STOPPED', roomCode };
          channel?.postMessage(stopMsg);
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(stopMsg));
          }
          hostPeerConnsRef.current.forEach((conn) => {
            if (conn.open) conn.send(stopMsg);
          });
          fetch(`/api/room/${encodeURIComponent(roomCode)}`, { method: 'DELETE' }).catch(
            () => {}
          );
          clearExpiredRoom(
            roomCode,
            'This live-shared room has expired and has been cleared.'
          );
        }
      }, 4000);
    } else {
      const sendPing = () => {
        channel?.postMessage({
          type: 'VIEWER_PING',
          clientId: clientIdRef.current,
          ts: Date.now(),
        } satisfies RoomMessage);
      };
      sendPing();
      pingInterval = window.setInterval(sendPing, 4000);

      // Only expire on localhost/non-Worker hosts if NO sync has arrived after 12s
      connectTimeout = window.setTimeout(() => {
        if (hasWorkerApi || hasReceivedSyncRef.current) return;
        const snap = loadRoomSnapshot(roomCode);
        if (!snap && !clientPeerConnRef.current?.open) {
          clearExpiredRoom(
            roomCode,
            'This live-shared room has expired and has been cleared.'
          );
        }
      }, 12000);
    }

    return () => {
      wsClosed = true;
      if (wsReconnectTimer) window.clearTimeout(wsReconnectTimer);
      window.removeEventListener('storage', onStorage);
      if (pingInterval) window.clearInterval(pingInterval);
      if (pruneInterval) window.clearInterval(pruneInterval);
      if (connectTimeout) window.clearTimeout(connectTimeout);
      if (roomMode !== 'host') {
        channel?.postMessage({
          type: 'VIEWER_LEAVE',
          clientId: clientIdRef.current,
        } satisfies RoomMessage);
      }
      channel?.close();
      wsRef.current?.close();
      wsRef.current = null;
      clientPeerConnRef.current?.close();
      clientPeerConnRef.current = null;
      hostPeerConnsRef.current.clear();
      peer?.destroy();
      peerRef.current = null;
    };
  }, [roomCode, roomMode, clearExpiredRoom]);

  useEffect(() => {
    if (roomMode === 'host' && roomCode) {
      const snap = buildHostSyncState();
      if (snap) {
        latestHostSyncRef.current = snap;
        saveRoomSnapshot(snap);
        const msg: RoomMessage = { type: 'STATE_SYNC', payload: snap };
        channelRef.current?.postMessage(msg);
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify(msg));
        }
        // Always persist via HTTP as well so Durable Object storage stays up to date
        fetch(`/api/room/${encodeURIComponent(roomCode)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snap),
        }).catch(() => {});
        hostPeerConnsRef.current.forEach((conn) => {
          if (conn.open) {
            conn.send(msg);
          }
        });
      }
    }
  }, [roomMode, roomCode, buildHostSyncState]);

  const handleCreateRoom = () => {
    setRoomNotice(null);
    const code = generateRoomCode();
    viewersMapRef.current.clear();
    setRoomRecordIds([]);
    setViewerCount(0);
    setRoomCode(code);
    setRoomMode('host');
    window.location.hash = `host=${code}`;
  };

  const handleJoinRoom = (code: string) => {
    setRoomNotice(null);
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;
    setRoomCode(normalized);
    setRoomMode('viewer');
    setRemoteState(loadRoomSnapshot(normalized));
    window.location.hash = `room=${normalized}`;
  };

  const handleStopRoom = () => {
    if (roomMode === 'host' && roomCode) {
      const stopMsg: RoomMessage = { type: 'HOST_STOPPED', roomCode };
      channelRef.current?.postMessage(stopMsg);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(stopMsg));
      }
      hostPeerConnsRef.current.forEach((conn) => {
        if (conn.open) conn.send(stopMsg);
      });
      fetch(`/api/room/${encodeURIComponent(roomCode)}`, { method: 'DELETE' }).catch(
        () => {}
      );
    }
    clearExpiredRoom(roomCode);
  };

  const handleOpenRemote = () => {
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}#remote=${roomCode}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleTriggerRemoteDraw = (isRemoteDevice = false) => {
    const msg: RoomMessage = {
      type: 'TRIGGER_DRAW',
      clientId: isRemoteDevice ? `remote-${clientIdRef.current}` : clientIdRef.current,
    };
    channelRef.current?.postMessage(msg);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
    if (clientPeerConnRef.current?.open) {
      clientPeerConnRef.current.send(msg);
    }
  };

  const handleDrawingStateChange = useCallback(
    (drawing: boolean, slots: PoolItem[]) => {
      setHostIsDrawing(drawing);
      setHostRollingSlots(slots);
    },
    []
  );

  const handleResetDrawnExclusions = () => {
    setDrawnExcludedValues([]);
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleClearAllRecords = () => {
    setRecords([]);
    setDrawnExcludedValues([]);
  };

  const handleResetAllSettings = () => {
    setSettings((prev) => ({
      ...DEFAULT_SETTINGS,
      themeId: prev.themeId,
      soundEnabled: prev.soundEnabled,
    }));
    setExcelPool([]);
    setDrawnExcludedValues([]);
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      setActiveTab('stage');
      setIsFullscreen(true);
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }
  };

  return (
    <div
      className={`app-shell theme-${settings.themeId} ${isFullscreen ? 'is-fullscreen' : ''}`}
      style={theme.vars as React.CSSProperties}
    >
      <ThemeDecorations themeId={settings.themeId} />

      {isFullscreen && (
        <button
          type="button"
          className="icon-pill-btn fullscreen-exit-btn"
          onClick={toggleFullscreen}
          title="Exit fullscreen"
          aria-label="Exit fullscreen"
        >
          <Minimize2 size={18} />
        </button>
      )}

      <div className="app-container">
        {/* Header (hidden in fullscreen) */}
        {!isFullscreen && (
          <header className="app-header">
            <div className="header-left">
              <div className="brand">
                <div className="brand-icon">{theme.emoji}</div>
                <div>
                  <h1>Party Lucky Draw</h1>
                  <p className="brand-sub">{theme.name}</p>
                </div>
              </div>
            </div>

            <div className="header-right">
              {/* Navigation Tabs: hide Draw Stage & Settings & Pool when joined in a room */}
              <nav className="main-nav header-nav" aria-label="Primary">
                {roomMode !== 'viewer' && roomMode !== 'remote' && (
                  <>
                    <button
                      type="button"
                      className={`nav-tab ${activeTab === 'stage' ? 'active' : ''}`}
                      onClick={() => setActiveTab('stage')}
                    >
                      <Sparkles size={16} />
                      <span>Draw Stage</span>
                    </button>
                    <button
                      type="button"
                      className={`nav-tab ${activeTab === 'pool' ? 'active' : ''}`}
                      onClick={() => setActiveTab('pool')}
                    >
                      <SlidersHorizontal size={16} />
                      <span>Settings &amp; Pool</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`}
                  onClick={() => {
                    const nextTab =
                      (roomMode === 'viewer' || roomMode === 'remote') &&
                      activeTab === 'history'
                        ? 'stage'
                        : 'history';
                    setActiveTab(nextTab);
                    if (
                      nextTab === 'history' &&
                      (roomMode === 'viewer' || roomMode === 'remote') &&
                      roomCode
                    ) {
                      fetch(`/api/room/${encodeURIComponent(roomCode)}`)
                        .then(async (res) => {
                          const ct = res.headers.get('content-type') || '';
                          if (!ct.includes('application/json') || !res.ok) return;
                          const data = (await res.json()) as { state?: RoomSyncState };
                          if (data.state) {
                            hasReceivedSyncRef.current = true;
                            setRemoteState(data.state);
                          }
                        })
                        .catch(() => {});
                    }
                  }}
                >
                  <History size={16} />
                  <span>Draw Records</span>
                  {(roomMode === 'viewer' || roomMode === 'remote'
                    ? (remoteState?.roomRecords?.length ?? 0)
                    : records.length) > 0 && (
                    <span className="nav-badge">
                      {roomMode === 'viewer' || roomMode === 'remote'
                        ? remoteState?.roomRecords?.length ?? 0
                        : records.length}
                    </span>
                  )}
                </button>
              </nav>

              <div className="header-actions">
                <button
                  type="button"
                  className="icon-pill-btn"
                  onClick={() =>
                    updateSettings({ soundEnabled: !settings.soundEnabled })
                  }
                  title={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
                  aria-label="Toggle sound"
                >
                  {settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                <button
                  type="button"
                  className="icon-pill-btn"
                  onClick={toggleFullscreen}
                  title="Fullscreen party mode (hides ads & menus)"
                  aria-label="Toggle fullscreen"
                >
                  <Maximize2 size={18} />
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Room Bar (hidden in fullscreen) */}
        {!isFullscreen && (
          <RoomBar
            mode={roomMode}
            roomCode={roomCode}
            viewerCount={viewerCount}
            allowAnyoneToDraw={allowAnyoneToDraw}
            onAllowAnyoneChange={setAllowAnyoneToDraw}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onStopRoom={handleStopRoom}
            onOpenRemote={handleOpenRemote}
          />
        )}

        {!isFullscreen && roomNotice && (
          <div className="room-notice-banner" role="status">
            <span>{roomNotice}</span>
            <button
              type="button"
              className="btn-secondary small"
              onClick={() => setRoomNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Workspace with optional Side Ads (hidden in fullscreen) */}
        <div className={`workspace-with-ads ${isFullscreen ? 'fullscreen-workspace' : ''}`}>
          {!isFullscreen && <AdSpace variant="sidebar-left" />}

          {/* Main Content */}
          <main
            className={`main-content ${
              isFullscreen ||
              ((activeTab !== 'history' || (roomMode !== 'viewer' && roomMode !== 'remote')) &&
                (activeTab === 'stage' || roomMode === 'viewer' || roomMode === 'remote'))
                ? 'main-stage-centered'
                : ''
            }`}
          >
            {!isFullscreen && (roomMode === 'viewer' || roomMode === 'remote') && activeTab === 'history' ? (
              <HistoryPanel
                records={
                  remoteState?.roomRecords && remoteState.roomRecords.length > 0
                    ? remoteState.roomRecords
                    : remoteState?.lastRecord
                    ? [remoteState.lastRecord]
                    : []
                }
                onDeleteRecord={() => {}}
                onClearAll={() => {}}
                readOnly
                roomCode={roomCode}
                onBackToLive={() => setActiveTab('stage')}
              />
            ) : roomMode === 'remote' ? (
              <section className="stage-card stage-front-centered remote-panel">
                <div className="ready-emblem">{theme.emoji}</div>
                <h2>Remote Control — Room {roomCode}</h2>
                <p className="card-subtitle">
                  {remoteState
                    ? `Prize: ${remoteState.prizeName} · Drawing ${remoteState.drawCount} (${remoteState.availableCount}/${remoteState.totalCount} available)`
                    : 'Waiting for host connection...'}
                </p>
                <div className="stage-actions">
                  <button
                    type="button"
                    className="draw-cta-btn"
                    onClick={() => handleTriggerRemoteDraw(true)}
                    disabled={Boolean(remoteState?.isDrawing)}
                  >
                    <Sparkles size={22} />
                    <span>
                      {remoteState?.isDrawing ? 'DRAWING...' : 'TRIGGER DRAW'}
                    </span>
                  </button>
                </div>
                {remoteState?.lastRecord && (
                  <div className="remote-last-winners">
                    <span>Latest: </span>
                    {remoteState.lastRecord.drawnItems.map((item) => (
                      <strong key={item.id} className="history-chip">
                        {item.value}
                      </strong>
                    ))}
                  </div>
                )}
              </section>
            ) : (isFullscreen || activeTab === 'stage' || roomMode === 'viewer') ? (
              <DrawStage
                theme={theme}
                availablePool={availablePool}
                totalPoolCount={totalPool.length}
                drawCount={effectiveDrawCount}
                prizeName={effectivePrizeName}
                scheduleLabel={scheduleLabel}
                soundEnabled={settings.soundEnabled}
                lastRecord={records[0] ?? null}
                onDrawComplete={handleDrawComplete}
                onResetDrawn={handleResetDrawnExclusions}
                onOpenSettings={() => {
                  if (document.fullscreenElement) {
                    document.exitFullscreen().catch(() => {});
                  }
                  setActiveTab('pool');
                }}
                externalTriggerId={externalTriggerId}
                onDrawingStateChange={handleDrawingStateChange}
                viewerState={remoteState}
                isViewer={roomMode === 'viewer'}
                onViewerTriggerDraw={() => handleTriggerRemoteDraw(false)}
              />
            ) : null}

            {!isFullscreen && roomMode !== 'viewer' && roomMode !== 'remote' && activeTab === 'pool' && (
              <PoolSettingsPanel
                settings={settings}
                onUpdateSettings={updateSettings}
                excelPool={excelPool}
                onExcelPoolChange={setExcelPool}
                drawnExcludedValues={drawnExcludedValues}
                onClearDrawnHistoryExclusions={handleResetDrawnExclusions}
                onResetAllSettings={handleResetAllSettings}
                availablePool={availablePool}
                totalPool={totalPool}
              />
            )}

            {!isFullscreen && roomMode !== 'viewer' && roomMode !== 'remote' && activeTab === 'history' && (
              <HistoryPanel
                records={records}
                onDeleteRecord={handleDeleteRecord}
                onClearAll={handleClearAllRecords}
              />
            )}
          </main>

          {!isFullscreen && <AdSpace variant="sidebar-right" />}
        </div>

        {/* Bottom Ad Banner (hidden in fullscreen or when unconfigured) */}
        {!isFullscreen && hasConfiguredAds && (
          <>
            <AdSpace variant="bottom-banner" />
            <p className="ad-fullscreen-note">
              Tip: All ads are automatically hidden in Fullscreen mode.
            </p>
          </>
        )}

        {/* Helpful Guide, FAQ & About/Contact (hidden in fullscreen) */}
        {!isFullscreen && roomMode !== 'viewer' && roomMode !== 'remote' && (
          <SiteInfoSection />
        )}

        {/* Footer with Privacy Policy (hidden in fullscreen) */}
        {!isFullscreen && (
          <footer className="app-footer">
            <span>Party Lucky Draw</span>
            <span>·</span>
            <a className="footer-link-btn" href="mailto:support@luckydraw.space">
              Contact
            </a>
            <span>·</span>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setShowPrivacyModal(true)}
            >
              Privacy Policy
            </button>
          </footer>
        )}
      </div>

      {showPrivacyModal && (
        <PrivacyModal onClose={() => setShowPrivacyModal(false)} />
      )}
    </div>
  );
}

export default App;
