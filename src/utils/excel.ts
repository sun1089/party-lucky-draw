import * as XLSX from 'xlsx';
import { DrawRecord, ExcelPreviewData, PoolItem } from '../types';

export function parseWorkbookSheet(
  workbook: XLSX.WorkBook,
  fileName: string,
  sheetName?: string
): ExcelPreviewData {
  const activeSheet = sheetName && workbook.SheetNames.includes(sheetName)
    ? sheetName
    : workbook.SheetNames[0];

  const sheet = workbook.Sheets[activeSheet];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  const nonEmptyRows = rawMatrix.filter((row) =>
    Array.isArray(row) && row.some((cell) => String(cell).trim() !== '')
  );

  if (nonEmptyRows.length === 0) {
    return {
      fileName,
      sheetNames: workbook.SheetNames,
      activeSheet,
      headers: [],
      rows: [],
    };
  }

  const firstRow = nonEmptyRows[0].map((cell, idx) => {
    const text = String(cell ?? '').trim();
    return text || `Column ${idx + 1}`;
  });

  const rows: Record<string, string>[] = nonEmptyRows.slice(1).map((row) => {
    const record: Record<string, string> = {};
    firstRow.forEach((header, idx) => {
      record[header] = String(row[idx] ?? '').trim();
    });
    return record;
  });

  return {
    fileName,
    sheetNames: workbook.SheetNames,
    activeSheet,
    headers: firstRow,
    rows,
  };
}

export async function readExcelFile(file: File): Promise<{
  workbook: XLSX.WorkBook;
  preview: ExcelPreviewData;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const preview = parseWorkbookSheet(workbook, file.name);
  return { workbook, preview };
}

export function buildPoolFromExcel(
  rows: Record<string, string>[],
  valueColumn: string,
  labelColumn?: string
): PoolItem[] {
  const seen = new Set<string>();
  const items: PoolItem[] = [];

  rows.forEach((row, index) => {
    const val = (row[valueColumn] ?? '').trim();
    if (!val || seen.has(val)) return;
    seen.add(val);
    const label = labelColumn && labelColumn !== '__none__'
      ? (row[labelColumn] ?? '').trim()
      : undefined;
    items.push({
      id: `excel-${index}-${val}`,
      value: val,
      label: label || undefined,
    });
  });

  return items;
}

export function downloadSampleTemplate(): void {
  const sampleRows = [
    { Number: '001', Name: 'Alice Chen', Department: 'Engineering' },
    { Number: '002', Name: 'Bob Martinez', Department: 'Design' },
    { Number: '003', Name: 'Clara Wong', Department: 'Marketing' },
    { Number: '004', Name: 'David Kim', Department: 'Product' },
    { Number: '005', Name: 'Eva Patel', Department: 'Operations' },
    { Number: '006', Name: 'Frank Liu', Department: 'Finance' },
    { Number: '007', Name: 'Grace Tan', Department: 'Sales' },
    { Number: '008', Name: 'Henry Park', Department: 'Engineering' },
    { Number: '009', Name: 'Ivy Zhou', Department: 'HR' },
    { Number: '010', Name: 'Jack Wilson', Department: 'Support' },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Participants');
  XLSX.writeFile(workbook, 'party-lucky-draw-template.xlsx');
}

export function exportHistoryToExcel(records: DrawRecord[]): void {
  const exportRows: Record<string, string | number>[] = [];

  records.forEach((rec) => {
    rec.drawnItems.forEach((item, idx) => {
      exportRows.push({
        Round: rec.round,
        Prize: rec.prizeName || `Round ${rec.round}`,
        Order: idx + 1,
        Number: item.value,
        Name_Or_Label: item.label || '',
        Theme: rec.themeId.toUpperCase(),
        Timestamp: new Date(rec.timestamp).toLocaleString(),
      });
    });
  });

  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Draw Records');
  XLSX.writeFile(workbook, `lucky-draw-records-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
