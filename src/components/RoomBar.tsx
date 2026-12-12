import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Radio,
  Copy,
  Check,
  Square,
  ChevronUp,
  ChevronDown,
  Smartphone,
  Users,
  LogOut,
} from 'lucide-react';

interface RoomBarProps {
  mode: 'host' | 'viewer' | 'remote' | null;
  roomCode: string | null;
  viewerCount: number;
  allowAnyoneToDraw: boolean;
  onAllowAnyoneChange: (allow: boolean) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onStopRoom: () => void;
  onOpenRemote: () => void;
}

export const RoomBar: React.FC<RoomBarProps> = ({
  mode,
  roomCode,
  viewerCount,
  allowAnyoneToDraw,
  onAllowAnyoneChange,
  onCreateRoom,
  onJoinRoom,
  onStopRoom,
  onOpenRemote,
}) => {
  const [collapsed, setCollapsed] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [joinInput, setJoinInput] = useState('');

  const shareUrl =
    typeof window !== 'undefined' && roomCode
      ? `${window.location.origin}${window.location.pathname}#room=${roomCode}`
      : '';

  useEffect(() => {
    if (mode === 'host') {
      setCollapsed(false);
    }
  }, [mode]);

  useEffect(() => {
    if (!shareUrl || mode !== 'host') {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(shareUrl, {
      width: 96,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [shareUrl, mode]);

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (mode === 'viewer' || mode === 'remote') {
    return (
      <div className="room-bar room-bar-active">
        <div className="room-bar-inner">
          <div className="room-status-group">
            <span className="live-dot" />
            <strong>
              {mode === 'remote' ? 'Remote Control' : 'Live Room'}: {roomCode}
            </strong>
          </div>
          <button type="button" className="btn-secondary small" onClick={onStopRoom}>
            <LogOut size={14} />
            Leave Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`room-bar ${mode === 'host' ? 'room-bar-active' : ''} ${collapsed ? 'room-bar-collapsed' : ''}`}>
      {!collapsed && (
        <div className="room-bar-inner">
          {mode !== 'host' ? (
            <>
              <div className="room-status-group">
                <Radio size={16} />
                <span>
                  <strong>Party Room</strong> — Share a QR code or link so guests can watch live or use a remote
                </span>
              </div>
              <div className="room-idle-actions">
                <button
                  type="button"
                  className="btn-primary small"
                  onClick={onCreateRoom}
                >
                  <Radio size={14} />
                  Create Room
                </button>
                <div className="room-join-inline">
                  <input
                    type="text"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                    placeholder="Room code..."
                    maxLength={8}
                    aria-label="Join room code"
                  />
                  <button
                    type="button"
                    className="btn-secondary small"
                    disabled={!joinInput.trim()}
                    onClick={() => {
                      if (joinInput.trim()) {
                        onJoinRoom(joinInput.trim());
                        setJoinInput('');
                      }
                    }}
                  >
                    Join
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="room-host-grid">
              <div className="room-host-left">
                <span className="live-dot" />
                <span className="room-code-text">
                  Room <strong>{roomCode}</strong>
                </span>
                <span className="room-viewers-pill">
                  <Users size={14} />
                  Viewers: <strong>{viewerCount}</strong>
                </span>
                <button
                  type="button"
                  className="btn-danger small"
                  onClick={onStopRoom}
                >
                  <Square size={12} />
                  Stop
                </button>
              </div>

              <div className="room-qr-wrap">
                {qrDataUrl && (
                  <div className="qr-box">
                    <span className="qr-caption">QR Code</span>
                    <img src={qrDataUrl} alt={`QR code for room ${roomCode}`} />
                  </div>
                )}
              </div>

              <div className="room-share-controls">
                <div className="room-url-row">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    aria-label="Shareable room link"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    type="button"
                    className="btn-secondary small"
                    onClick={handleCopy}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="room-share-sub">
                  <span className="room-hint">
                    Scan to open this lucky draw on mobile
                  </span>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={allowAnyoneToDraw}
                      onChange={(e) => onAllowAnyoneChange(e.target.checked)}
                    />
                    <span>Allow anyone to draw</span>
                  </label>
                  <button
                    type="button"
                    className="btn-secondary small"
                    onClick={onOpenRemote}
                  >
                    <Smartphone size={14} />
                    Remote Control
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        className="room-collapse-btn"
        onClick={() => setCollapsed((c) => !c)}
        title={collapsed ? 'Show Room Panel' : 'Collapse Room Panel'}
        aria-label={collapsed ? 'Show Room Panel' : 'Collapse Room Panel'}
      >
        {collapsed ? (
          <>
            <ChevronDown size={14} />
            <span>{mode === 'host' ? `Room ${roomCode}` : 'Room'}</span>
          </>
        ) : (
          <ChevronUp size={14} />
        )}
      </button>
    </div>
  );
};
