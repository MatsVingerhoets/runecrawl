// task-pool-01: two-way sync with the owner's review Google Sheet via the Sheets API (service account in the
// GOOGLE_SERVICE_ACCOUNT_JSON env var, shared on the sheet as Editor).
//   node scripts/task-pool-gsheet.mjs pull   → owner's Status + Notes into art/task-pool-status.json (lists changes)
//   node scripts/task-pool-gsheet.mjs push   → pull, regenerate (task-pool-sim), write my columns (never Status / Notes; --dry = preview)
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

/**
 * Writes my tasks into the sheet WITHOUT touching the owner's Status / Notes (owner 2026-10-30: "stop undoing that whenever you
 * change something, only remove the approved status from the rows you changed"). Rows keep their place; removed tasks' rows are
 * deleted, new tasks appended — all in ONE batchUpdate, so edits the owner makes meanwhile stay where they are. A row counts as
 * changed when its Task or Requirement text differs, or its hours move by more than CHANGED_HOURS; only then is an
 * "Approved" cleared (Not approved / Discussing / Notes are never touched).
 */
const CHANGED_HOURS = 1; // ≈ 10 % of a room; unchanged tasks keep identical hours (fixed seed per task in the sim)
const DRY = process.argv.includes('--dry'); // push --dry: show what would change, write nothing
async function push() {
  await pull();
  execFileSync('node', ['scripts/task-pool-sim.mjs'], { stdio: 'ignore' });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(XLSX);
  const ws = wb.getWorksheet(TAB);
  const mine = [];
  ws.eachRow((row) => mine.push(Array.from({ length: ws.columnCount }, (_, i) => row.getCell(i + 1).value ?? '')));
  const head = mine[0].map(String);
  const meta = await api('?fields=sheets(properties(sheetId,title),conditionalFormats,basicFilter)');
  const sheet = meta.sheets.find((x) => x.properties.title === TAB);
  if (!sheet) throw new Error(`no "${TAB}" tab in the sheet`);
  const sheetId = sheet.properties.sheetId;
  const { values: theirs = [] } = await api(`/values/${encodeURIComponent(TAB)}!A1:Z1000?valueRenderOption=UNFORMATTED_VALUE`);
  const sameLayout = theirs.length > 0 && head.every((h, i) => String(theirs[0][i] ?? '') === h) && (theirs[0].length ?? 0) <= head.length;
  if (!sameLayout) throw new Error(`the sheet's columns differ from mine (${(theirs[0] ?? []).join(', ')}) — not writing; a layout change needs a one-off full rewrite`);

  const col = (h) => head.indexOf(h);
  const [ID, S, N, TASK, REQ, HOURS, WILD] = ['ID', 'Status', 'Notes', 'Task', 'Requirement', 'Team hours', 'Wilderness'].map(col);
  const newById = new Map(mine.slice(1).map((r) => [String(r[ID]), r]));
  const oldRows = theirs.slice(1).map((r, i) => ({ id: String(r[ID] ?? ''), row: i + 1, r }));
  const range = (r0, r1, c0, c1) => ({ sheetId, startRowIndex: r0, endRowIndex: r1, startColumnIndex: c0, endColumnIndex: c1 });
  const cell = (v) => ({ userEnteredValue: typeof v === 'number' ? { numberValue: v } : typeof v === 'boolean' ? { boolValue: v } : { stringValue: String(v) } });
  const requests = [];
  // 1. delete rows of tasks that no longer exist (and empty rows), bottom-up so indexes stay valid
  const gone = oldRows.filter((o) => !newById.has(o.id));
  for (const o of [...gone].sort((a, b) => b.row - a.row)) requests.push({ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: o.row, endIndex: o.row + 1 } } });
  // 2. remaining rows keep their order; new tasks go to the bottom
  const kept = oldRows.filter((o) => newById.has(o.id));
  const added = [...newById.keys()].filter((id) => !kept.some((o) => o.id === id));
  const order = [...kept.map((o) => ({ id: o.id, old: o.r })), ...added.map((id) => ({ id, old: null }))];
  const status = JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8'));
  const changed = [], unapproved = [];
  requests.push({ updateCells: { range: range(0, 1, 0, head.length), fields: 'userEnteredValue', rows: [{ values: head.map(cell) }] } });
  order.forEach(({ id, old }, i) => {
    const r = newById.get(id), row = i + 1;
    const isChanged = !old || String(old[TASK]) !== String(r[TASK]) || String(old[REQ]) !== String(r[REQ]) || Math.abs(Number(old[HOURS]) - Number(r[HOURS])) > CHANGED_HOURS;
    if (old && isChanged) changed.push(id);
    // my columns: everything except Status and Notes
    for (const [c0, c1] of [[0, Math.min(S, N)], [Math.max(S, N) + 1, head.length]]) {
      if (c1 > c0) requests.push({ updateCells: { range: range(row, row + 1, c0, c1), fields: 'userEnteredValue', rows: [{ values: r.slice(c0, c1).map(cell) }] } });
    }
    if (!old) requests.push({ updateCells: { range: range(row, row + 1, Math.min(S, N), Math.max(S, N) + 1), fields: 'userEnteredValue', rows: [{ values: [cell(''), cell('')] }] } });
    else if (isChanged && String(old[S]) === 'Approved') {
      requests.push({ updateCells: { range: range(row, row + 1, S, S + 1), fields: 'userEnteredValue', rows: [{ values: [cell('')] }] } });
      unapproved.push(id);
      if (status[id]) status[id].status = '';
    }
  });
  const nRows = order.length + 1, nCols = head.length;
  const fill = (hex) => ({ backgroundColor: { red: parseInt(hex.slice(0, 2), 16) / 255, green: parseInt(hex.slice(2, 4), 16) / 255, blue: parseInt(hex.slice(4, 6), 16) / 255 } });
  const statusCol = String.fromCharCode(65 + S);
  requests.push(
    ...(sheet.conditionalFormats ?? []).map(() => ({ deleteConditionalFormatRule: { sheetId, index: 0 } })),
    { setDataValidation: { range: range(1, nRows, S, S + 1), rule: { condition: { type: 'ONE_OF_LIST', values: STATUSES.map((userEnteredValue) => ({ userEnteredValue })) }, showCustomUi: true, strict: true } } },
    { setDataValidation: { range: range(1, nRows, WILD, WILD + 1), rule: { condition: { type: 'BOOLEAN' } } } },
    ...[['Approved', 'C6EFCE'], ['Not approved', 'FFC7CE'], ['Discussing', 'FFE0B2']].map(([st, hex], index) => ({
      addConditionalFormatRule: { index, rule: { ranges: [range(1, nRows, 0, nCols)], booleanRule: { condition: { type: 'CUSTOM_FORMULA', values: [{ userEnteredValue: `=$${statusCol}2="${st}"` }] }, format: fill(hex) } } },
    })),
    { repeatCell: { range: range(0, 1, 0, nCols), cell: { userEnteredFormat: { textFormat: { bold: true }, ...fill('D9D9D9'), wrapStrategy: 'WRAP', verticalAlignment: 'TOP' } }, fields: 'userEnteredFormat(textFormat,backgroundColor,wrapStrategy,verticalAlignment)' } },
    { repeatCell: { range: range(1, nRows, 0, nCols), cell: { userEnteredFormat: { wrapStrategy: 'WRAP', verticalAlignment: 'TOP' } }, fields: 'userEnteredFormat(wrapStrategy,verticalAlignment)' } },
    { repeatCell: { range: range(1, nRows, WILD, WILD + 1), cell: { userEnteredFormat: { horizontalAlignment: 'CENTER' } }, fields: 'userEnteredFormat.horizontalAlignment' } },
    // the filter must cover every row: the sheet's own came from the first xlsx (66 rows), so later rows fell outside its sort / filter
    { setBasicFilter: { filter: { ...(sheet.basicFilter ?? {}), range: range(0, nRows, 0, nCols) } } }, // keeps the owner's sort / filter criteria
  );
  if (DRY) console.log('DRY RUN — nothing written');
  else {
    await api(':batchUpdate', { method: 'POST', body: JSON.stringify({ requests }) });
    fs.writeFileSync(STATUS_FILE, `${JSON.stringify(status, null, 2)}\n`);
  }
  console.log(`pushed ${order.length} tasks to https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`);
  console.log(`  removed: ${gone.map((o) => o.id || '(empty row)').join(', ') || '—'}`);
  console.log(`  new: ${added.join(', ') || '—'}`);
  console.log(`  changed: ${changed.join(', ') || '—'}`);
  console.log(`  approval cleared (changed rows only): ${unapproved.join(', ') || '—'}`);
}

const cmd = process.argv[2];
if (cmd === 'pull') await pull();
else if (cmd === 'push') await push();
else throw new Error('usage: node scripts/task-pool-gsheet.mjs pull|push');
