import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, RotateCcw, Trophy, FastForward } from 'lucide-react';
import { EventTheme } from '../themes';
import { DrawRecord, PoolItem } from '../types';
import { playLockIn, playTick, playWinFanfare } from '../utils/sound';
import { RoomSyncState } from '../utils/roomSync';

interface DrawStageProps {
  theme: EventTheme;
  availablePool: PoolItem[];
  totalPoolCount: number;
  drawCount: number;
  prizeName: string;
  scheduleLabel?: string | null;
  soundEnabled: boolean;
  lastRecord: DrawRecord | null;
  onDrawComplete: (drawnItems: PoolItem[], poolSizeBefore: number) => void;
  onResetDrawn: () => void;
  onOpenSettings: () => void;
  externalTriggerId?: number;
  onDrawingStateChange?: (isDrawing: boolean, rollingSlots: PoolItem[]) => void;
  viewerState?: RoomSyncState | null;
  isViewer?: boolean;
  onViewerTriggerDraw?: () => void;
}

function secureShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    let j: number;
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      j = buf[0] % (i + 1);
    } else {
      j = Math.floor(Math.random() * (i + 1));
    }
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const DrawStage: React.FC<DrawStageProps> = ({
  theme,
  availablePool,
  totalPoolCount,
  drawCount,
  prizeName,
  scheduleLabel = null,
  soundEnabled,
  lastRecord,
  onDrawComplete,
  onResetDrawn,
  onOpenSettings,
  externalTriggerId = 0,
  onDrawingStateChange,
  viewerState = null,
  isViewer = false,
  onViewerTriggerDraw,
}) => {
  const [isDrawing, setIsDrawing] = useState(false);
  const [rollingSlots, setRollingSlots] = useState<PoolItem[]>([]);
  const [lockedIndices, setLockedIndices] = useState<number[]>([]);
  const [justFinished, setJustFinished] = useState(false);

  const timersRef = useRef<number[]>([]);
  const finalWinnersRef = useRef<PoolItem[]>([]);
  const poolSizeBeforeRef = useRef<number>(0);
  const lastHandledTriggerRef = useRef<number>(externalTriggerId);

  const effectiveDrawCount = Math.min(Math.max(1, drawCount), availablePool.length);

  const clearAllTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  useEffect(() => {
    if (!isViewer && externalTriggerId > lastHandledTriggerRef.current) {
      lastHandledTriggerRef.current = externalTriggerId;
      handleStartDraw();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalTriggerId, isViewer]);

  useEffect(() => {
    if (!isViewer && onDrawingStateChange) {
      onDrawingStateChange(isDrawing, rollingSlots);
    }
  }, [isDrawing, rollingSlots, isViewer, onDrawingStateChange]);

  const fireConfetti = () => {
    const colors = theme.confettiColors;
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.58 },
      colors,
    });
    const t = window.setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 60,
        origin: { x: 0.15, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 60,
        origin: { x: 0.85, y: 0.65 },
        colors,
      });
    }, 220);
    timersRef.current.push(t);
  };

  const finishDraw = (winners: PoolItem[], poolSizeBefore: number) => {
    clearAllTimers();
    setRollingSlots(winners);
    setLockedIndices(winners.map((_, i) => i));
    setIsDrawing(false);
    setJustFinished(true);
    playWinFanfare(soundEnabled);
    fireConfetti();
    onDrawComplete(winners, poolSizeBefore);
  };

  const handleStartDraw = () => {
    if (isDrawing || availablePool.length === 0) return;

    const count = effectiveDrawCount;
    const shuffled = secureShuffle(availablePool);
    const winners = shuffled.slice(0, count);
    finalWinnersRef.current = winners;
    poolSizeBeforeRef.current = availablePool.length;

    setIsDrawing(true);
    setJustFinished(false);
    setLockedIndices([]);

    // Initialize slots with random items
    setRollingSlots(
      winners.map((_, i) => availablePool[(i * 7) % availablePool.length])
    );

    const totalTicks = 24;
    const baseDelay = 55;
    const lockedSet = new Set<number>();

    const runStep = (step: number) => {
      // Determine how many slots should be locked by this step
      const lockStartStep = 14;
      if (step >= lockStartStep) {
        const progress = (step - lockStartStep) / (totalTicks - lockStartStep);
        const targetLockedCount = Math.min(
          winners.length,
          Math.floor(progress * winners.length)
        );
        for (let idx = 0; idx < targetLockedCount; idx++) {
          if (!lockedSet.has(idx)) {
            lockedSet.add(idx);
            setLockedIndices(Array.from(lockedSet));
            playLockIn(soundEnabled, idx);
          }
        }
      }

      if (step >= totalTicks) {
        finishDraw(winners, poolSizeBeforeRef.current);
        return;
      }

      setRollingSlots(
        winners.map((winner, idx) => {
          if (lockedSet.has(idx)) return winner;
          const randIdx = Math.floor(Math.random() * availablePool.length);
          return availablePool[randIdx];
        })
      );

      playTick(soundEnabled, step % 6);

      // Ease-out deceleration
      const delay = baseDelay + Math.pow(step / totalTicks, 2) * 140;
      const timerId = window.setTimeout(() => runStep(step + 1), delay);
      timersRef.current.push(timerId);
    };

    const startId = window.setTimeout(() => runStep(0), 40);
    timersRef.current.push(startId);
  };

  const handleSkipAnimation = () => {
    if (!isDrawing) return;
    finishDraw(finalWinnersRef.current, poolSizeBeforeRef.current);
  };

  const activeTotalCount = isViewer && viewerState ? viewerState.totalCount : totalPoolCount;
  const activeAvailCount = isViewer && viewerState ? viewerState.availableCount : availablePool.length;
  const activeDrawCount = isViewer && viewerState ? viewerState.drawCount : effectiveDrawCount;
  const activePrizeName = isViewer && viewerState ? viewerState.prizeName : prizeName;
  const activeIsDrawing = isViewer && viewerState ? viewerState.isDrawing : isDrawing;
  const activeLastRecord = isViewer && viewerState ? viewerState.lastRecord : lastRecord;

  const displayItems: PoolItem[] = isViewer && viewerState
    ? viewerState.isDrawing
      ? viewerState.displayItems
      : viewerState.lastRecord?.drawnItems ?? []
    : isDrawing || justFinished
    ? rollingSlots
    : lastRecord?.drawnItems ?? [];

  const showResultHeader = !activeIsDrawing && (justFinished || Boolean(activeLastRecord));

  return (
    <section className="stage-card stage-front-centered stage-fullpage">
      {/* Upper-left Current Settings Indicator */}
      <div className="stage-corner-status" aria-label="Current draw settings">
        {isViewer ? (
          <>
            <span className="corner-stat-pill">
              Total: <strong>{activeTotalCount}</strong>
              {activeAvailCount !== activeTotalCount && (
                <> · Avail: <strong>{activeAvailCount}</strong></>
              )}
            </span>
            <span className="corner-stat-pill">
              Draw: <strong>{activeDrawCount}</strong>
            </span>
          </>
        ) : (
          <>
            <button
              type="button"
              className="corner-stat-pill corner-stat-btn"
              onClick={onOpenSettings}
              title="Go to Settings & Pool"
            >
              Total: <strong>{activeTotalCount}</strong>
              {activeAvailCount !== activeTotalCount && (
                <> · Avail: <strong>{activeAvailCount}</strong></>
              )}
            </button>
            <button
              type="button"
              className="corner-stat-pill corner-stat-btn"
              onClick={onOpenSettings}
              title="Go to Settings & Pool"
            >
              Draw: <strong>{activeDrawCount}</strong>
            </button>
            {scheduleLabel && (
              <button
                type="button"
                className="corner-stat-pill corner-stat-btn"
                onClick={onOpenSettings}
                title="Go to Draw Schedule"
              >
                Schedule: <strong>{scheduleLabel}</strong>
              </button>
            )}
          </>
        )}
      </div>

      {/* Center Display Stage */}
      <div className={`draw-arena ${activeIsDrawing ? 'is-drawing' : ''} ${justFinished ? 'is-winner' : ''}`}>
        {activeAvailCount === 0 && !activeIsDrawing ? (
          <div className="empty-stage">
            <div className="empty-emoji">{theme.emoji}</div>
            <h3>No Available Numbers Left in Pool</h3>
            <p>
              All {activeTotalCount} numbers have been drawn or excluded. Reset drawn exclusions or
              update your number pool to continue.
            </p>
            {!isViewer && (
              <div className="empty-actions">
                <button type="button" className="btn-primary" onClick={onResetDrawn}>
                  <RotateCcw size={16} />
                  Restore Drawn Numbers
                </button>
                <button type="button" className="btn-secondary" onClick={onOpenSettings}>
                  Edit Number Pool
                </button>
              </div>
            )}
          </div>
        ) : displayItems.length === 0 && !activeIsDrawing ? (
          <div className="ready-stage">
            <div className="ready-emblem">{theme.emoji}</div>
            <div className="stage-prize-heading">
              {activePrizeName.trim() || 'Lucky Draw'}
            </div>
            <h2>{theme.tagline}</h2>
            <p>
              Ready to draw <strong>{activeDrawCount}</strong>{' '}
              {activeDrawCount === 1 ? 'winner' : 'winners'} from{' '}
              <strong>{activeAvailCount}</strong> available entries.
            </p>
          </div>
        ) : (
          <div className="results-stage">
            <div className="stage-prize-heading">
              {activePrizeName.trim() || 'Lucky Draw'}
            </div>
            {showResultHeader && (
              <div className="result-banner result-banner-hero">
                <Trophy size={26} />
                <span>
                  {justFinished
                    ? `Winners — ${activePrizeName.trim() || 'Lucky Draw'}`
                    : `Last Draw (Round #${activeLastRecord?.round}) — ${activeLastRecord?.prizeName || 'Lucky Draw'}`}
                </span>
              </div>
            )}
            {activeIsDrawing && (
              <div className="rolling-banner result-banner-hero">
                <Sparkles size={26} className="spin-slow" />
                <span>Drawing {activeDrawCount} lucky {activeDrawCount === 1 ? 'number' : 'numbers'}...</span>
              </div>
            )}

            <div
              className={`winner-grid ${
                displayItems.length === 1
                  ? 'single'
                  : displayItems.length <= 3
                  ? 'few'
                  : 'many'
              }`}
            >
              {displayItems.map((item, idx) => {
                const isLocked = !activeIsDrawing || lockedIndices.includes(idx);
                return (
                  <div
                    key={`${item.id}-${idx}`}
                    className={`winner-ball-card ${activeIsDrawing && !isLocked ? 'rolling' : 'locked'}`}
                  >
                    <div className="winner-number">{item.value}</div>
                    {item.label && <div className="winner-label">{item.label}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Button */}
      <div className="stage-actions">
        {isViewer ? (
          viewerState?.allowAnyoneToDraw ? (
            <button
              type="button"
              className="draw-cta-btn"
              onClick={onViewerTriggerDraw}
              disabled={activeIsDrawing || activeAvailCount === 0}
            >
              <Sparkles size={22} />
              <span>
                DRAW {activeDrawCount} {activeDrawCount === 1 ? 'NUMBER' : 'NUMBERS'}
              </span>
            </button>
          ) : (
            <div className="viewer-wait-pill">
              {activeIsDrawing
                ? 'Drawing in progress...'
                : 'Watching live host draw'}
            </div>
          )
        ) : !isDrawing ? (
          <button
            type="button"
            className="draw-cta-btn"
            onClick={handleStartDraw}
            disabled={availablePool.length === 0}
          >
            <Sparkles size={22} />
            <span>
              DRAW {effectiveDrawCount} {effectiveDrawCount === 1 ? 'NUMBER' : 'NUMBERS'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            className="btn-secondary skip-btn"
            onClick={handleSkipAnimation}
          >
            <FastForward size={18} />
            Reveal Immediately
          </button>
        )}
      </div>
    </section>
  );
};
