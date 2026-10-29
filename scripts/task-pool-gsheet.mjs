// task-pool-01: two-way sync with the owner's review Google Sheet via the Sheets API (service account in the
// GOOGLE_SERVICE_ACCOUNT_JSON env var, shared on the sheet as Editor).
//   node scripts/task-pool-gsheet.mjs pull   → owner's Status + Notes into art/task-pool-status.json (lists changes)
//   node scripts/task-pool-gsheet.mjs push   → pull, regenerate (task-pool-sim), write every task into the sheet
// Rows are keyed by task ID; Status + Notes are always pulled first, so a push never loses the owner's edits.
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import ExcelJS from 'exceljs';

const SHEET_ID = '1Nleq3cDOlPhMFvCD7BBrlJwcGtkZWjQLROajjBS-uoE';
const TAB = 'Tasks';
const STATUS_FILE = 'art/task-pool-status.json';
const XLSX = 'client/public/art/TASK-POOL.xlsx';
const STATUSES = ['Approved', 'Not approved', 'Discussing'];
const API = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}`;

async function token() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set (Environment tab → dev, then /restart)');
  const key = JSON.parse(raw);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const jwt = `${body}.${crypto.sign('RSA-SHA256', Buffer.from(body), key.private_key).toString('base64url')}`;
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const j = await res.json();
  if (!j.access_token) throw new Error(`Google token refused: ${JSON.stringify(j)}`);
  return { email: key.client_email, auth: { Authorization: `Bearer ${j.access_token}`, 'Content-Type': 'application/json' } };
}
const { email, auth } = await token();
async function api(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: auth });
  const j = await res.json();
  if (!res.ok) throw new Error(`Sheets API ${res.status}: ${j.error?.message ?? JSON.stringify(j)}${res.status === 403 ? ` — share the sheet with ${email} as Editor and enable the Google Sheets API` : ''}`);
  return j;
}

async function pull() {
  const { values = [] } = await api(`/values/${encodeURIComponent(TAB)}!A1:Z1000`);
  const [head = [], ...rows] = values;
  const col = (n) => head.findIndex((h) => String(h).trim().toLowerCase() === n.toLowerCase());
  const [ID, STATUS, NOTES] = ['ID', 'Status', 'Notes'].map(col);
  if (ID < 0 || STATUS < 0) throw new Error(`no ID / Status column in the ${TAB} tab`);
  const old = fs.existsSync(STATUS_FILE) ? JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8')) : {};
  const out = {};
  const changes = [];
  for (const r of rows) {
    const id = String(r[ID] ?? '').trim();
    if (!id) continue;
    const s = String(r[STATUS] ?? '').trim();
    const status = STATUSES.find((x) => x.toLowerCase() === s.toLowerCase()) ?? '';
    const notes = NOTES >= 0 ? String(r[NOTES] ?? '').trim() : '';
    if (s && !status) console.warn(`${id}: unknown status "${s}" ignored`);
    if (status || notes) out[id] = { status, notes };
    if ((old[id]?.status ?? '') !== status || (old[id]?.notes ?? '') !== notes) changes.push(`${id}: ${status || '—'}${notes ? ` · "${notes}"` : ''}`);
  }
  fs.writeFileSync(STATUS_FILE, `${JSON.stringify(out, null, 2)}\n`);
  const n = (s) => Object.values(out).filter((x) => x.status === s).length;
  console.log(`${rows.length} rows · ${STATUSES.map((s) => `${s} ${n(s)}`).join(' · ')} · open ${rows.length - Object.values(out).filter((x) => x.status).length}`);
  console.log(changes.length ? `changed:\n${changes.join('\n')}` : 'no changes');
}

async function push() {
  await pull();
  execFileSync('node', ['scripts/task-pool-sim.mjs'], { stdio: 'ignore' });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(XLSX);
  const ws = wb.getWorksheet(TAB);
  const values = [];
  ws.eachRow((row) => values.push(Array.from({ length: ws.columnCount }, (_, i) => row.getCell(i + 1).value ?? '')));
  const widths = ws.columns.map((c) => Math.round((c.width ?? 10) * 7));
  const meta = await api('?fields=sheets(properties(sheetId,title),conditionalFormats)');
  const sheet = meta.sheets.find((s) => s.properties.title === TAB);
  if (!sheet) throw new Error(`no "${TAB}" tab in the sheet`);
  const sheetId = sheet.properties.sheetId;
  const nRows = values.length, nCols = values[0].length;
  const range = (r0, r1, c0, c1) => ({ sheetId, startRowIndex: r0, endRowIndex: r1, startColumnIndex: c0, endColumnIndex: c1 });
  const colOf = (name) => values[0].indexOf(name);
  const [B, L] = [colOf('Status'), values[0].findIndex((h) => h === 'Wilderness')];
  const fill = (hex) => ({ backgroundColor: { red: parseInt(hex.slice(0, 2), 16) / 255, green: parseInt(hex.slice(2, 4), 16) / 255, blue: parseInt(hex.slice(4, 6), 16) / 255 } });
  const statusCol = String.fromCharCode(65 + B);
  const requests = [
    ...(sheet.conditionalFormats ?? []).map(() => ({ deleteConditionalFormatRule: { sheetId, index: 0 } })),
    { updateCells: { range: range(0, 1000, 0, 26), fields: 'userEnteredValue,dataValidation' } },
    { updateCells: { range: range(0, nRows, 0, nCols), fields: 'userEnteredValue', rows: values.map((r) => ({ values: r.map((v) => ({ userEnteredValue: typeof v === 'number' ? { numberValue: v } : typeof v === 'boolean' ? { boolValue: v } : { stringValue: String(v) } })) })) } },
    { setDataValidation: { range: range(1, nRows, B, B + 1), rule: { condition: { type: 'ONE_OF_LIST', values: STATUSES.map((userEnteredValue) => ({ userEnteredValue })) }, showCustomUi: true, strict: true } } },
    { setDataValidation: { range: range(1, nRows, L, L + 1), rule: { condition: { type: 'BOOLEAN' } } } },
    ...[['Approved', 'C6EFCE'], ['Not approved', 'FFC7CE'], ['Discussing', 'FFE0B2']].map(([s, hex], index) => ({
      addConditionalFormatRule: { index, rule: { ranges: [range(1, nRows, 0, nCols)], booleanRule: { condition: { type: 'CUSTOM_FORMULA', values: [{ userEnteredValue: `=$${statusCol}2="${s}"` }] }, format: fill(hex) } } },
    })),
    { repeatCell: { range: range(0, 1, 0, nCols), cell: { userEnteredFormat: { textFormat: { bold: true }, ...fill('D9D9D9'), wrapStrategy: 'WRAP', verticalAlignment: 'TOP' } }, fields: 'userEnteredFormat(textFormat,backgroundColor,wrapStrategy,verticalAlignment)' } },
    { repeatCell: { range: range(1, nRows, 0, nCols), cell: { userEnteredFormat: { wrapStrategy: 'WRAP', verticalAlignment: 'TOP' } }, fields: 'userEnteredFormat(wrapStrategy,verticalAlignment)' } },
    { repeatCell: { range: range(1, nRows, L, L + 1), cell: { userEnteredFormat: { horizontalAlignment: 'CENTER' } }, fields: 'userEnteredFormat.horizontalAlignment' } },
    { updateSheetProperties: { properties: { sheetId, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
    ...widths.map((pixelSize, i) => ({ updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: i, endIndex: i + 1 }, properties: { pixelSize }, fields: 'pixelSize' } })),
  ];
  await api(':batchUpdate', { method: 'POST', body: JSON.stringify({ requests }) });
  console.log(`pushed ${nRows - 1} tasks to https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`);
}

const cmd = process.argv[2];
if (cmd === 'pull') await pull();
else if (cmd === 'push') await push();
else throw new Error('usage: node scripts/task-pool-gsheet.mjs pull|push');
