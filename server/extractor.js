import { createRequire } from 'module';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';

const require = createRequire(import.meta.url);
// Import core parser directly to avoid pdf-parse's index.js test-file side effect
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const LIGATURE_MAP = {
  'ﬀ': 'ff',
  'ﬁ': 'fi',
  'ﬂ': 'fl',
  'ﬃ': 'ffi',
  'ﬄ': 'ffl'
};

export function cleanExtractedText(text = '') {
  let out = String(text).normalize('NFKC');
  for (const [bad, rep] of Object.entries(LIGATURE_MAP)) {
    out = out.split(bad).join(rep);
  }
  out = out.replace(/[\uE000-\uF8FF]/g, '');
  return out.trim();
}

function rowsToMarkdownTable(rows) {
  const cleanedRows = [];
  for (const row of rows) {
    const cells = (row || []).map((c) =>
      String(c ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\|/g, '\\|')
    );
    if (cells.some(Boolean)) cleanedRows.push(cells);
  }
  if (cleanedRows.length === 0) return '';

  const maxCols = Math.max(...cleanedRows.map((r) => r.length));
  const padded = cleanedRows.map((r) => [...r, ...Array(maxCols - r.length).fill('')]);
  const header = `| ${padded[0].join(' | ')} |`;
  const sep = `| ${Array(maxCols).fill('---').join(' | ')} |`;
  const body = padded.slice(1).map((r) => `| ${r.join(' | ')} |`);
  return [header, sep, ...body].join('\n');
}

export async function extractTextFromBuffer(fileBuffer, filename) {
  const ext = filename.includes('.') ? filename.split('.').pop().toLowerCase() : '';

  if (ext === 'pdf') {
    const data = await pdfParse(fileBuffer);
    return cleanExtractedText(data.text || '');
  }

  if (ext === 'docx') {
    const result = await mammoth.extractRawText({ buffer: fileBuffer });
    return cleanExtractedText(result.value || '');
  }

  if (ext === 'xlsx' || ext === 'csv') {
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const sections = [];
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      const md = rowsToMarkdownTable(rows);
      if (md) {
        sections.push(workbook.SheetNames.length > 1 ? `### ${sheetName}\n\n${md}` : md);
      }
    }
    return sections.join('\n\n').trim();
  }

  if (ext === 'txt' || ext === 'md') {
    return fileBuffer.toString('utf-8').replace(/^\uFEFF/, '').trim();
  }

  throw new Error(`Format file '.${ext}' belum didukung. Gunakan PDF, DOCX, XLSX, CSV, atau TXT.`);
}
