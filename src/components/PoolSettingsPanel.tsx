import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Upload,
  Download,
  Hash,
  List,
  Ban,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Palette,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { THEME_LIST } from '../themes';
import {
  AppSettings,
  DrawScheduleItem,
  ExcelPreviewData,
  PoolItem,
  PoolMode,
  ThemeId,
} from '../types';
import {
  buildPoolFromExcel,
  downloadSampleTemplate,
  parseWorkbookSheet,
  readExcelFile,
} from '../utils/excel';

interface PoolSettingsPanelProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  excelPool: PoolItem[];
  onExcelPoolChange: (items: PoolItem[]) => void;
  drawnExcludedValues: string[];
  onClearDrawnHistoryExclusions: () => void;
  onResetAllSettings: () => void;
  availablePool: PoolItem[];
  totalPool: PoolItem[];
}

export const PoolSettingsPanel: React.FC<PoolSettingsPanelProps> = ({
  settings,
  onUpdateSettings,
  excelPool,
  onExcelPoolChange,
  drawnExcludedValues,
  onClearDrawnHistoryExclusions,
  onResetAllSettings,
  availablePool,
  totalPool,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const workbookRef = useRef<XLSX.WorkBook | null>(null);

  const [excelPreview, setExcelPreview] = useState<ExcelPreviewData | null>(null);
  const [valueColumn, setValueColumn] = useState<string>('');
  const [labelColumn, setLabelColumn] = useState<string>('__none__');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [manualExcludeInput, setManualExcludeInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [showResetWarning, setShowResetWarning] = useState(false);
  const [showAllPreview, setShowAllPreview] = useState(false);

  const PREVIEW_LIMIT = 200;
  const displayedPreviewPool = showAllPreview
    ? totalPool
    : totalPool.slice(0, PREVIEW_LIMIT);

  const applyExcelColumns = (
    preview: ExcelPreviewData,
    valCol: string,
    lblCol: string
  ) => {
    const items = buildPoolFromExcel(preview.rows, valCol, lblCol);
    onExcelPoolChange(items);
    onUpdateSettings({ poolMode: 'excel' });
  };

  const handleFile = async (file: File) => {
    setUploadError(null);
    try {
      const { workbook, preview } = await readExcelFile(file);
      if (preview.headers.length === 0 || preview.rows.length === 0) {
        setUploadError('The uploaded spreadsheet appears to be empty.');
        return;
      }
      workbookRef.current = workbook;
      setExcelPreview(preview);

      // Smart column auto-detection
      const guessedValueCol =
        preview.headers.find((h) =>
          /^(no|num|number|ticket|id|code|entry)$/i.test(h.trim())
        ) || preview.headers[0];
      const guessedLabelCol =
        preview.headers.find(
          (h) =>
            h !== guessedValueCol &&
            /^(name|participant|guest|person|label|title)$/i.test(h.trim())
        ) || '__none__';

      setValueColumn(guessedValueCol);
      setLabelColumn(guessedLabelCol);
      applyExcelColumns(preview, guessedValueCol, guessedLabelCol);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? `Could not read file: ${err.message}`
          : 'Failed to parse Excel/CSV file.'
      );
    }
  };

  const handleSheetChange = (sheetName: string) => {
    if (!workbookRef.current || !excelPreview) return;
    const preview = parseWorkbookSheet(
      workbookRef.current,
      excelPreview.fileName,
      sheetName
    );
    setExcelPreview(preview);
    const valCol = preview.headers[0] || '';
    setValueColumn(valCol);
    setLabelColumn('__none__');
    if (valCol) {
      applyExcelColumns(preview, valCol, '__none__');
    }
  };

  const handleAddManualExclude = () => {
    const tokens = manualExcludeInput
      .split(/[\n,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const merged = Array.from(
      new Set([...settings.manualExcludedValues, ...tokens])
    );
    onUpdateSettings({ manualExcludedValues: merged });
    setManualExcludeInput('');
  };

  const handleRemoveManualExclude = (val: string) => {
    onUpdateSettings({
      manualExcludedValues: settings.manualExcludedValues.filter(
        (v) => v !== val
      ),
    });
  };

  const handleAddSchedulePart = () => {
    const nextIndex = settings.drawSchedule.length + 1;
    const defaultPart: DrawScheduleItem = {
      id: `part-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `Part ${nextIndex}`,
      numbersPerDraw: nextIndex === 1 ? 3 : 5,
      times: nextIndex === 1 ? 5 : 2,
      completedTimes: 0,
    };
    onUpdateSettings({
      drawSchedule: [...settings.drawSchedule, defaultPart],
    });
  };

  const handleUpdateSchedulePart = (
    id: string,
    patch: Partial<DrawScheduleItem>
  ) => {
    onUpdateSettings({
      drawSchedule: settings.drawSchedule.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const handleDeleteSchedulePart = (id: string) => {
    onUpdateSettings({
      drawSchedule: settings.drawSchedule.filter((item) => item.id !== id),
    });
  };

  const handleResetScheduleProgress = () => {
    onUpdateSettings({
      drawSchedule: settings.drawSchedule.map((item) => ({
        ...item,
        completedTimes: 0,
      })),
    });
  };

  const modeTabs: { id: PoolMode; label: string; icon: React.ReactNode }[] = [
    { id: 'range', label: 'Number Range', icon: <Hash size={15} /> },
    { id: 'custom', label: 'Custom List', icon: <List size={15} /> },
    { id: 'excel', label: 'Excel / CSV', icon: <FileSpreadsheet size={15} /> },
  ];

  return (
    <div className="panel-stack">
      {/* Event Theme Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>
              <Palette size={17} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Event Theme
            </h3>
            <p className="card-subtitle">
              Choose the party theme and festive decorations (White Classic is the default).
            </p>
          </div>
        </div>

        <div className="theme-switcher settings-theme-grid" role="group" aria-label="Event Theme">
          {THEME_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-pill ${settings.themeId === t.id ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ themeId: t.id as ThemeId })}
            >
              <span>{t.emoji}</span>
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Draw Settings Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Draw Settings</h3>
            <p className="card-subtitle">
              Set the prize/round label and how many numbers to draw each round.
            </p>
          </div>
          <span className="badge">
            {availablePool.length} available / {totalPool.length} total
          </span>
        </div>

        <div className="stage-controls" style={{ marginBottom: 0 }}>
          <div className="control-group prize-input-group">
            <label htmlFor="prize-input">Prize / Round</label>
            <input
              id="prize-input"
              type="text"
              value={settings.prizeName}
              onChange={(e) => onUpdateSettings({ prizeName: e.target.value })}
              placeholder="e.g. Grand Prize, Lucky Bonus..."
            />
          </div>

          <div className="control-group count-group">
            <label htmlFor="draw-count-input">Numbers to Draw</label>
            <div className="count-pills">
              {[1, 2, 3, 5, 10].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`pill-btn ${settings.drawCount === preset ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ drawCount: preset })}
                >
                  {preset}
                </button>
              ))}
              <input
                id="draw-count-input"
                type="number"
                min={1}
                max={Math.max(1, availablePool.length)}
                value={settings.drawCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  onUpdateSettings({
                    drawCount: Number.isNaN(val) ? 1 : Math.max(1, val),
                  });
                }}
                aria-label="Custom draw count"
              />
            </div>
          </div>
        </div>

        {/* Draw Schedule (Multi-Part) */}
        <div className="schedule-section">
          <div className="row-between schedule-header">
            <div>
              <h4>Draw Schedule (Optional Multi-Part)</h4>
              <p className="card-subtitle">
                Queue multiple parts (e.g. Part 1: draw 3 numbers 5 times, Part 2: draw 5 numbers 2 times).
              </p>
            </div>
            <div className="schedule-header-actions">
              {settings.drawSchedule.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary small"
                  onClick={handleResetScheduleProgress}
                >
                  <RotateCcw size={14} />
                  Reset Progress
                </button>
              )}
              <button
                type="button"
                className="btn-primary small"
                onClick={handleAddSchedulePart}
                aria-label="Add draw schedule part"
              >
                <Plus size={15} />
                Add
              </button>
            </div>
          </div>

          {settings.drawSchedule.length > 0 && (
            <div className="schedule-list">
              {settings.drawSchedule.map((part, idx) => {
                const isDone = part.completedTimes >= part.times;
                return (
                  <div
                    key={part.id}
                    className={`schedule-row ${isDone ? 'is-done' : ''}`}
                  >
                    <span className="schedule-index">#{idx + 1}</span>
                    <div className="schedule-field-name">
                      <label htmlFor={`sched-name-${part.id}`}>Part Name</label>
                      <input
                        id={`sched-name-${part.id}`}
                        type="text"
                        value={part.name}
                        onChange={(e) =>
                          handleUpdateSchedulePart(part.id, { name: e.target.value })
                        }
                        placeholder="Part name..."
                      />
                    </div>
                    <div className="schedule-field-num">
                      <label htmlFor={`sched-num-${part.id}`}>Numbers</label>
                      <input
                        id={`sched-num-${part.id}`}
                        type="number"
                        min={1}
                        value={part.numbersPerDraw}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          handleUpdateSchedulePart(part.id, {
                            numbersPerDraw: Number.isNaN(v) ? 1 : Math.max(1, v),
                          });
                        }}
                      />
                    </div>
                    <div className="schedule-field-num">
                      <label htmlFor={`sched-times-${part.id}`}>Times</label>
                      <input
                        id={`sched-times-${part.id}`}
                        type="number"
                        min={1}
                        value={part.times}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          handleUpdateSchedulePart(part.id, {
                            times: Number.isNaN(v) ? 1 : Math.max(1, v),
                          });
                        }}
                      />
                    </div>
                    <span className="schedule-progress-badge">
                      {part.completedTimes}/{part.times}
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleDeleteSchedulePart(part.id)}
                      title="Remove part"
                      aria-label={`Remove ${part.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Pool Source Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>Number Pool Source</h3>
            <p className="card-subtitle">
              Choose a number range, paste custom entries, or upload an Excel spreadsheet.
            </p>
          </div>
          <span className="badge">
            {totalPool.length} total · {availablePool.length} available
          </span>
        </div>

        <div className="segmented-tabs" role="tablist">
          {modeTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={settings.poolMode === tab.id}
              className={`seg-tab ${settings.poolMode === tab.id ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ poolMode: tab.id })}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Range Mode */}
        {settings.poolMode === 'range' && (
          <div className="tab-body">
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="range-start">Start Number</label>
                <input
                  id="range-start"
                  type="number"
                  value={settings.rangeStart}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    onUpdateSettings({ rangeStart: Number.isNaN(val) ? 1 : val });
                  }}
                />
              </div>
              <div className="field">
                <label htmlFor="range-end">End Number</label>
                <input
                  id="range-end"
                  type="number"
                  value={settings.rangeEnd}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    onUpdateSettings({ rangeEnd: Number.isNaN(val) ? 100 : val });
                  }}
                />
              </div>
            </div>

            <div className="row-between">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={settings.zeroPad}
                  onChange={(e) => onUpdateSettings({ zeroPad: e.target.checked })}
                />
                <span>Zero-pad numbers (e.g. 001, 002...)</span>
              </label>

              <div className="preset-row">
                <span>Presets:</span>
                {[
                  { label: '1–50', start: 1, end: 50 },
                  { label: '1–100', start: 1, end: 100 },
                  { label: '1–200', start: 1, end: 200 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className="mini-btn"
                    onClick={() =>
                      onUpdateSettings({ rangeStart: p.start, rangeEnd: p.end })
                    }
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Custom List Mode */}
        {settings.poolMode === 'custom' && (
          <div className="tab-body">
            <div className="field">
              <label htmlFor="custom-pool-input">
                Enter numbers or ticket IDs (separated by commas or new lines)
              </label>
              <textarea
                id="custom-pool-input"
                rows={5}
                value={settings.customInput}
                onChange={(e) => onUpdateSettings({ customInput: e.target.value })}
                placeholder={'101, 102, 103\nA-01\nVIP-88'}
              />
            </div>
          </div>
        )}

        {/* Excel Upload Mode */}
        {settings.poolMode === 'excel' && (
          <div className="tab-body">
            <div
              className={`dropzone ${isDragging ? 'dragging' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
              />
              <Upload size={26} />
              <div className="dropzone-text">
                <strong>Click to upload Excel / CSV</strong> or drag &amp; drop here
              </div>
              <span className="dropzone-hint">
                Supports .xlsx, .xls, and .csv files
              </span>
            </div>

            <div className="row-between">
              <button
                type="button"
                className="btn-secondary small"
                onClick={downloadSampleTemplate}
              >
                <Download size={14} />
                Download Sample Excel Template
              </button>

              {excelPool.length > 0 && (
                <span className="success-pill">
                  <CheckCircle2 size={14} />
                  Loaded {excelPool.length} entries
                </span>
              )}
            </div>

            {uploadError && (
              <div className="error-banner">
                <AlertCircle size={16} />
                <span>{uploadError}</span>
              </div>
            )}

            {excelPreview && (
              <div className="excel-mapper">
                <div className="form-grid-3">
                  {excelPreview.sheetNames.length > 1 && (
                    <div className="field">
                      <label htmlFor="excel-sheet">Sheet</label>
                      <select
                        id="excel-sheet"
                        value={excelPreview.activeSheet}
                        onChange={(e) => handleSheetChange(e.target.value)}
                      >
                        {excelPreview.sheetNames.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="field">
                    <label htmlFor="excel-val-col">Number / Ticket Column</label>
                    <select
                      id="excel-val-col"
                      value={valueColumn}
                      onChange={(e) => {
                        const col = e.target.value;
                        setValueColumn(col);
                        applyExcelColumns(excelPreview, col, labelColumn);
                      }}
                    >
                      {excelPreview.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="excel-lbl-col">Name / Label Column (Optional)</label>
                    <select
                      id="excel-lbl-col"
                      value={labelColumn}
                      onChange={(e) => {
                        const col = e.target.value;
                        setLabelColumn(col);
                        applyExcelColumns(excelPreview, valueColumn, col);
                      }}
                    >
                      <option value="__none__">(None)</option>
                      {excelPreview.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Exclusions Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>
              <Ban size={17} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Exclusions &amp; Repeat Prevention
            </h3>
            <p className="card-subtitle">
              Prevent already-drawn numbers from winning again, or manually exclude specific numbers.
            </p>
          </div>
        </div>

        <div className="row-between exclusion-toggle-row">
          <label className="checkbox-label strong">
            <input
              type="checkbox"
              checked={settings.excludeDrawn}
              onChange={(e) =>
                onUpdateSettings({ excludeDrawn: e.target.checked })
              }
            />
            <span>Automatically exclude numbers that have already been drawn</span>
          </label>

          {drawnExcludedValues.length > 0 && (
            <button
              type="button"
              className="btn-secondary small"
              onClick={onClearDrawnHistoryExclusions}
            >
              <RotateCcw size={14} />
              Restore {drawnExcludedValues.length} Drawn
            </button>
          )}
        </div>

        <div className="manual-exclude-box">
          <label htmlFor="manual-exclude-input">Manually Exclude Specific Numbers</label>
          <div className="input-with-btn">
            <input
              id="manual-exclude-input"
              type="text"
              value={manualExcludeInput}
              onChange={(e) => setManualExcludeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddManualExclude();
                }
              }}
              placeholder="e.g. 004, 013, 044 (comma-separated)"
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={handleAddManualExclude}
            >
              Exclude
            </button>
          </div>

          {settings.manualExcludedValues.length > 0 && (
            <div className="chip-list">
              {settings.manualExcludedValues.map((val) => (
                <span key={val} className="exclude-chip">
                  {val}
                  <button
                    type="button"
                    onClick={() => handleRemoveManualExclude(val)}
                    aria-label={`Restore ${val}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Live Pool Preview */}
        <div className="pool-preview-box">
          <div className="pool-preview-header">
            <span>
              Pool Preview (showing {displayedPreviewPool.length} of {totalPool.length})
            </span>
            <div className="pool-preview-right">
              <span className="muted">
                Green = Available · Strikethrough = Excluded
              </span>
              {totalPool.length > PREVIEW_LIMIT && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setShowAllPreview((v) => !v)}
                >
                  {showAllPreview
                    ? `Show first ${PREVIEW_LIMIT}`
                    : `Show all (${totalPool.length})`}
                </button>
              )}
            </div>
          </div>
          <div className="pool-preview-grid">
            {displayedPreviewPool.map((item) => {
              const isAvail = availablePool.some((a) => a.value === item.value);
              return (
                <span
                  key={item.id}
                  className={`preview-pill ${isAvail ? 'avail' : 'excl'}`}
                  title={item.label ? `${item.value} — ${item.label}` : item.value}
                >
                  {item.value}
                </span>
              );
            })}
            {!showAllPreview && totalPool.length > PREVIEW_LIMIT && (
              <button
                type="button"
                className="mini-btn"
                onClick={() => setShowAllPreview(true)}
              >
                +{totalPool.length - PREVIEW_LIMIT} more (show all)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Reset Settings Card */}
      <div className="card reset-card">
        <div className="row-between">
          <div>
            <h3>Reset Pool &amp; Settings</h3>
            <p className="card-subtitle">
              Restore default number range (1–100), clear uploaded Excel data, and remove all exclusions.
            </p>
          </div>
          <button
            type="button"
            className="btn-danger"
            onClick={() => setShowResetWarning(true)}
          >
            <RotateCcw size={15} />
            Reset All Settings
          </button>
        </div>
      </div>

      {/* Warning Confirmation Modal */}
      {showResetWarning && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-warning-title"
        >
          <div className="modal-card">
            <div className="modal-icon-warn">
              <AlertTriangle size={28} />
            </div>
            <h3 id="reset-warning-title">Reset All Settings?</h3>
            <p className="modal-body-text">
              Warning: This will reset your number pool back to <strong>1–100</strong>, clear any
              uploaded Excel/CSV entries, and remove all manual and drawn number exclusions.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowResetWarning(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  workbookRef.current = null;
                  setExcelPreview(null);
                  setValueColumn('');
                  setLabelColumn('__none__');
                  setUploadError(null);
                  setManualExcludeInput('');
                  onResetAllSettings();
                  setShowResetWarning(false);
                }}
              >
                <RotateCcw size={15} />
                Yes, Reset Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
