import * as XLSX from 'xlsx';
import { DatasetMeta, Transaction } from '../types/apriori';

export interface ParsedDatasetResult {
  transactions: Transaction[];
  meta: DatasetMeta;
}

const TX_HEADER_HINTS = [
  'transaccion',
  'transacción',
  'transaction',
  'tx',
  'id',
  'ticket',
  'factura',
  'invoice',
  'order',
  'orden',
  'pedido',
  'boleta',
  'folio',
  'basket',
  'cesta',
];

const ITEM_HEADER_HINTS = [
  'producto',
  'product',
  'item',
  'articulo',
  'artículo',
  'sku',
  'descripcion',
  'descripción',
  'description',
  'nombre',
  'name',
  'mercancia',
];

function cleanCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).replace(/^["']|["']$/g, '').trim();
}

function isBinaryToken(val: string): boolean {
  const lower = val.toLowerCase();
  return (
    lower === '0' ||
    lower === '1' ||
    lower === 'true' ||
    lower === 'false' ||
    lower === 'si' ||
    lower === 'sí' ||
    lower === 'no'
  );
}

function isPositiveBinary(val: string): boolean {
  const lower = val.toLowerCase();
  return lower === '1' || lower === 'true' || lower === 'si' || lower === 'sí';
}

function detectDelimiter(lines: string[]): string {
  const sample = lines.slice(0, 15).join('\n');
  const candidates = [',', ';', '\t', '|'];
  let bestDelim = ',';
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = lines
      .slice(0, 15)
      .map((line) => line.split(delim).length);
    const avg = counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length);
    if (avg > 1.2 && sample.includes(delim)) {
      const variance =
        counts.reduce((acc, c) => acc + Math.abs(c - avg), 0) / counts.length;
      const score = avg * 10 - variance;
      if (score > bestScore) {
        bestScore = score;
        bestDelim = delim;
      }
    }
  }
  return bestDelim;
}

function splitDelimitedLine(line: string, delim: string): string[] {
  if (delim !== ',') {
    return line.split(delim).map(cleanCell);
  }
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delim && !inQuotes) {
      result.push(cleanCell(current));
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(cleanCell(current));
  return result;
}

function rowsToTransactions(
  rows: string[][],
  fileName: string,
  format: string
): ParsedDatasetResult {
  const nonEmptyRows = rows
    .map((r) => r.map(cleanCell))
    .filter((r) => r.some((cell) => cell.length > 0));

  if (nonEmptyRows.length === 0) {
    throw new Error('El archivo no contiene filas válidas.');
  }

  const firstRow = nonEmptyRows[0];
  const lowerHeaders = firstRow.map((h) => h.toLowerCase());

  // 1. Detect Long Format (TransactionID, Product)
  const txColIdx = lowerHeaders.findIndex((h) =>
    TX_HEADER_HINTS.some((hint) => h === hint || h.includes(hint))
  );
  const itemColIdx = lowerHeaders.findIndex((h) =>
    ITEM_HEADER_HINTS.some((hint) => h === hint || h.includes(hint))
  );

  // Explicit 2-column long format or matching headers
  if (
    nonEmptyRows.length >= 2 &&
    ((txColIdx !== -1 && itemColIdx !== -1 && txColIdx !== itemColIdx) ||
      (firstRow.length === 2 &&
        nonEmptyRows.slice(1, 15).some((r, idx, arr) => idx > 0 && r[0] === arr[idx - 1][0])))
  ) {
    const useTxIdx = txColIdx !== -1 ? txColIdx : 0;
    const useItemIdx = itemColIdx !== -1 ? itemColIdx : 1;
    const hasHeader =
      txColIdx !== -1 ||
      itemColIdx !== -1 ||
      TX_HEADER_HINTS.some((h) => lowerHeaders[0].includes(h));

    const dataRows = hasHeader ? nonEmptyRows.slice(1) : nonEmptyRows;
    const grouped = new Map<string, string[]>();
    const order: string[] = [];

    for (const row of dataRows) {
      const txId = row[useTxIdx];
      const item = row[useItemIdx];
      if (!txId || !item) continue;
      if (!grouped.has(txId)) {
        grouped.set(txId, []);
        order.push(txId);
      }
      const list = grouped.get(txId)!;
      if (!list.includes(item)) {
        list.push(item);
      }
    }

    const transactions: Transaction[] = order.map((id) => ({
      id: id.startsWith('T') ? id : `T-${id}`,
      items: grouped.get(id) ?? [],
    }));

    return {
      transactions,
      meta: {
        name: fileName,
        source: 'file',
        sector: 'Archivo cargado',
        format,
        parseMode: 'long',
        rowCount: dataRows.length,
        notes: `Formato largo detectado (${firstRow[useTxIdx] || 'Col 1'} → ${firstRow[useItemIdx] || 'Col 2'}).`,
      },
    };
  }

  // 2. Detect Binary Matrix Format (Columns = Products, Cells = 0/1)
  if (nonEmptyRows.length >= 2 && firstRow.length >= 3) {
    const sampleBody = nonEmptyRows.slice(1, Math.min(10, nonEmptyRows.length));
    const offset = txColIdx === 0 ? 1 : 0;
    const binaryCells = sampleBody.flatMap((r) => r.slice(offset)).filter(Boolean);
    const binaryRatio =
      binaryCells.filter(isBinaryToken).length / Math.max(1, binaryCells.length);

    if (binaryRatio > 0.85) {
      const headers = firstRow.slice(offset);
      const transactions: Transaction[] = [];
      for (let i = 1; i < nonEmptyRows.length; i++) {
        const row = nonEmptyRows[i];
        const items: string[] = [];
        for (let c = offset; c < headers.length + offset; c++) {
          if (row[c] && isPositiveBinary(row[c])) {
            const productName = headers[c - offset];
            if (productName) items.push(productName);
          }
        }
        if (items.length > 0) {
          const id = offset === 1 && row[0] ? row[0] : `T-${i}`;
          transactions.push({ id, items });
        }
      }

      return {
        transactions,
        meta: {
          name: fileName,
          source: 'file',
          sector: 'Archivo cargado',
          format,
          parseMode: 'binary',
          rowCount: nonEmptyRows.length - 1,
          notes: `Matriz binaria (0/1) convertida en ${transactions.length} cestas.`,
        },
      };
    }
  }

  // 3. Wide / Basket Format (Each row is a transaction of items)
  const firstIsHeader =
    TX_HEADER_HINTS.some((h) => lowerHeaders[0].includes(h)) ||
    ITEM_HEADER_HINTS.some((h) => lowerHeaders[0].includes(h)) ||
    lowerHeaders.some((h) => h === 'item1' || h === 'item 1' || h === 'producto 1');

  const startIdx = firstIsHeader ? 1 : 0;
  const hasIdPrefixCol =
    firstIsHeader && TX_HEADER_HINTS.some((h) => lowerHeaders[0].includes(h));

  const transactions: Transaction[] = [];
  for (let i = startIdx; i < nonEmptyRows.length; i++) {
    const row = nonEmptyRows[i].filter(Boolean);
    if (row.length === 0) continue;

    let id = `T-${transactions.length + 1}`;
    let items = row;

    if (hasIdPrefixCol && row.length >= 2) {
      id = row[0].startsWith('T') ? row[0] : `T-${row[0]}`;
      items = row.slice(1);
    } else if (
      row.length >= 2 &&
      /^(t?\d+|tx-?\d+)$/i.test(row[0]) &&
      !row.slice(1).every((cell) => /^\d+$/.test(cell))
    ) {
      // Heuristic: first column is numeric/Tx ID and remaining columns are product names
      id = row[0].startsWith('T') ? row[0] : `T-${row[0]}`;
      items = row.slice(1);
    }

    const uniqueItems = Array.from(new Set(items.map((s) => s.trim()).filter(Boolean)));
    if (uniqueItems.length > 0) {
      transactions.push({ id, items: uniqueItems });
    }
  }

  return {
    transactions,
    meta: {
      name: fileName,
      source: 'file',
      sector: 'Archivo cargado',
      format,
      parseMode: 'wide',
      rowCount: nonEmptyRows.length - startIdx,
      notes: `Formato de cestas por fila detectado (${transactions.length} transacciones).`,
    },
  };
}

export function parseCsvOrTxtContent(
  content: string,
  fileName: string
): ParsedDatasetResult {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error('El archivo está vacío.');
  }

  const ext = fileName.split('.').pop()?.toUpperCase() || 'TXT';

  // Try JSON if extension is .json or content starts with [ or {
  if (ext === 'JSON' || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    return parseJsonContent(trimmed, fileName);
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const delim = detectDelimiter(lines);
  const rows = lines.map((line) => splitDelimitedLine(line, delim));

  // Single-column TXT fallback: split by spaces if no delimiter found
  if (rows.every((r) => r.length === 1) && lines.some((l) => l.includes(' '))) {
    const spaceRows = lines.map((l) => l.split(/\s+/).map(cleanCell).filter(Boolean));
    return rowsToTransactions(spaceRows, fileName, ext);
  }

  return rowsToTransactions(rows, fileName, ext);
}

function parseJsonContent(content: string, fileName: string): ParsedDatasetResult {
  const parsed = JSON.parse(content);
  const arr = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.transactions)
      ? parsed.transactions
      : Array.isArray(parsed?.data)
        ? parsed.data
        : null;

  if (!arr || arr.length === 0) {
    throw new Error('El archivo JSON no contiene un arreglo de transacciones válido.');
  }

  // Case A: Array of string arrays [["Leche", "Pan"], ...]
  if (Array.isArray(arr[0])) {
    const transactions: Transaction[] = arr
      .map((items: unknown[], idx: number) => ({
        id: `T-${idx + 1}`,
        items: Array.from(new Set(items.map(cleanCell).filter(Boolean))),
      }))
      .filter((t: Transaction) => t.items.length > 0);

    return {
      transactions,
      meta: {
        name: fileName,
        source: 'file',
        sector: 'Archivo cargado',
        format: 'JSON',
        parseMode: 'json',
        rowCount: arr.length,
        notes: 'Arreglo JSON de cestas importado.',
      },
    };
  }

  // Case B: Array of objects [{id, items}] or [{Transaccion, Producto}]
  if (typeof arr[0] === 'object' && arr[0] !== null) {
    const sample = arr[0] as Record<string, unknown>;
    if (Array.isArray(sample.items) || Array.isArray(sample.productos)) {
      const transactions: Transaction[] = arr
        .map((obj: Record<string, unknown>, idx: number) => {
          const rawItems = (obj.items ?? obj.productos ?? []) as unknown[];
          const id = cleanCell(obj.id ?? obj.transaccion ?? `T-${idx + 1}`);
          return {
            id: id.startsWith('T') ? id : `T-${id}`,
            items: Array.from(new Set(rawItems.map(cleanCell).filter(Boolean))),
          };
        })
        .filter((t: Transaction) => t.items.length > 0);

      return {
        transactions,
        meta: {
          name: fileName,
          source: 'file',
          sector: 'Archivo cargado',
          format: 'JSON',
          parseMode: 'json',
          rowCount: arr.length,
          notes: 'Objetos JSON con listas de productos importados.',
        },
      };
    }

    // Flat records -> convert to rows
    const keys = Object.keys(sample);
    const rows = [
      keys,
      ...arr.map((obj: Record<string, unknown>) =>
        keys.map((k) => cleanCell(obj[k]))
      ),
    ];
    return rowsToTransactions(rows, fileName, 'JSON');
  }

  throw new Error('Estructura JSON no compatible para análisis transaccional.');
}

export async function parseUploadedFile(file: File): Promise<ParsedDatasetResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('El libro de Excel no contiene hojas.');
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
    });
    const stringRows = rows.map((r) => (Array.isArray(r) ? r.map(cleanCell) : []));
    return rowsToTransactions(stringRows, file.name, ext.toUpperCase());
  }

  const text = await file.text();
  return parseCsvOrTxtContent(text, file.name);
}

export function exportTransactionsToExcel(
  transactions: Transaction[],
  fileName: string
): void {
  const rows: Array<{ Transaccion: string; Producto: string }> = [];
  for (const tx of transactions) {
    for (const item of tx.items) {
      rows.push({ Transaccion: tx.id, Producto: item });
    }
  }
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transacciones');
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  fileName: string
): void {
  const lines = ['Transaccion,Producto'];
  for (const tx of transactions) {
    for (const item of tx.items) {
      const safeId = tx.id.includes(',') ? `"${tx.id}"` : tx.id;
      const safeItem = item.includes(',') ? `"${item}"` : item;
      lines.push(`${safeId},${safeItem}`);
    }
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
