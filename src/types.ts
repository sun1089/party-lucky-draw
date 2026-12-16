export type ThemeId = 'cny' | 'newyear' | 'easter' | 'christmas' | 'light' | 'dark';

export type PoolMode = 'range' | 'custom' | 'excel';

export interface PoolItem {
  id: string;
  value: string;
  label?: string;
}

export interface DrawRecord {
  id: string;
  round: number;
  prizeName: string;
  drawnItems: PoolItem[];
  timestamp: string;
  themeId: ThemeId;
  poolSizeBefore: number;
}

export interface ExcelPreviewData {
  fileName: string;
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: Record<string, string>[];
}

export interface DrawScheduleItem {
  id: string;
  name: string;
  numbersPerDraw: number;
  times: number;
  completedTimes: number;
}

export interface AppSettings {
  themeId: ThemeId;
  poolMode: PoolMode;
  rangeStart: number;
  rangeEnd: number;
  zeroPad: boolean;
  customInput: string;
  drawCount: number;
  excludeDrawn: boolean;
  manualExcludedValues: string[];
  prizeName: string;
  soundEnabled: boolean;
  animationDurationMs: number;
  drawSchedule: DrawScheduleItem[];
}
