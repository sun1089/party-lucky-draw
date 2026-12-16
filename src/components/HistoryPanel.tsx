import React, { useState } from 'react';
import { History, Download, Trash2, Search, RotateCcw } from 'lucide-react';
import { EVENT_THEMES } from '../themes';
import { DrawRecord } from '../types';
import { exportHistoryToExcel } from '../utils/excel';

interface HistoryPanelProps {
  records: DrawRecord[];
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  readOnly?: boolean;
  roomCode?: string | null;
  onBackToLive?: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  records,
  onDeleteRecord,
  onClearAll,
  readOnly = false,
  roomCode = null,
  onBackToLive,
}) => {
  const [query, setQuery] = useState('');

  const filtered = records.filter((rec) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      rec.prizeName.toLowerCase().includes(q) ||
      `#${rec.round}`.includes(q) ||
      rec.drawnItems.some(
        (item) =>
          item.value.toLowerCase().includes(q) ||
          (item.label && item.label.toLowerCase().includes(q))
      )
    );
  });

  return (
    <div className="card history-card">
      <div className="card-header">
        <div>
          <h3>
            <History size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            {roomCode ? `Room ${roomCode} Draw Records` : 'Previous Draw Records'} ({records.length})
          </h3>
          <p className="card-subtitle">
            {readOnly
              ? 'Live draw records shared from this room.'
              : 'All winning numbers are saved automatically in your browser.'}
          </p>
        </div>

        <div className="history-actions">
          {onBackToLive && (
            <button
              type="button"
              className="btn-primary small"
              onClick={onBackToLive}
            >
              Back to Live Draw
            </button>
          )}
          <button
            type="button"
            className="btn-secondary small"
            disabled={records.length === 0}
            onClick={() => exportHistoryToExcel(records)}
          >
            <Download size={14} />
            Export Excel
          </button>
          {!readOnly && (
            <button
              type="button"
              className="btn-danger small"
              disabled={records.length === 0}
              onClick={onClearAll}
            >
              <RotateCcw size={14} />
              Clear All
            </button>
          )}
        </div>
      </div>

      {records.length > 0 && (
        <div className="search-bar">
          <Search size={15} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by number, name, or prize..."
          />
        </div>
      )}

      {records.length === 0 ? (
        <div className="empty-history">
          <p>No draws recorded yet. Click DRAW on the stage to start!</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-history">
          <p>No draw records match "{query}".</p>
        </div>
      ) : (
        <div className="history-list">
          {filtered.map((rec) => {
            const theme = EVENT_THEMES[rec.themeId];
            return (
              <div key={rec.id} className="history-item">
                <div className="history-item-top">
                  <div className="history-meta">
                    <span className="round-badge">Round #{rec.round}</span>
                    <strong className="prize-title">
                      {rec.prizeName || 'Lucky Draw'}
                    </strong>
                    <span className="theme-tag">
                      {theme.emoji} {theme.shortName}
                    </span>
                  </div>
                  <div className="history-right">
                    <span className="timestamp">
                      {new Date(rec.timestamp).toLocaleString()}
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Delete this record"
                        onClick={() => onDeleteRecord(rec.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="history-numbers">
                  {rec.drawnItems.map((item, idx) => (
                    <span key={`${rec.id}-${item.id}-${idx}`} className="history-chip">
                      <strong>{item.value}</strong>
                      {item.label && <small> · {item.label}</small>}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
