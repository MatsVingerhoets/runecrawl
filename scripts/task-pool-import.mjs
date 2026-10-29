// task-pool-01: reads the owner's Status + Notes back from the review spreadsheet into art/task-pool-status.json
// (keyed by task ID), so the next `node scripts/task-pool-sim.mjs` export keeps them.
// node scripts/task-pool-import.mjs [edited TASK-POOL.xlsx | Google Sheets link] — no argument = the owner's review sheet.
import fs from 'node:fs';
import ExcelJS from 'exceljs';

const STATUS_FILE = 'art/task-pool-status.json';
const STATUSES = ['Approved', 'Not approved', 'Discussing'];
/** The owner's review copy (Google Sheet, shared "anyone with the link can view", 2026-10-29). */
const OWNER_SHEET = 'https://docs.google.com/spreadsheets/d/1Nleq3cDOlPhMFvCD7BBrlJwcGtkZWjQLROajjBS-uoE/edit';
const src = process.argv[2] ?? OWNER_SHEET;

/** Rows of the Tasks sheet as arrays of cell texts. */
async function sheetRows() {
  const wb = new ExcelJS.Workbook();
  const sheet = /docs\.google\.com\/spreadsheets\/d\/([\w-]+)/.exec(src);
  if (sheet) {
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${sheet[1]}/export?format=xlsx`);
    if (!res.ok || !res.headers.get('content-type')?.includes('spreadsheetml')) throw new Error(`Google Sheet not readable (${res.status}) — is it shared "anyone with the link can view"?`);
    await wb.xlsx.load(Buffer.from(await res.arrayBuffer()));
  } else await wb.xlsx.readFile(src);
  const ws = wb.getWorksheet('Tasks') ?? wb.worksheets[0];
  const rows = [];
  ws.eachRow((row) => rows.push(Array.from({ length: ws.columnCount }, (_, i) => row.getCell(i + 1).text.trim())));
  return rows;
}

const [head, ...rows] = await sheetRows();
const col = (name) => head.findIndex((h) => h.toLowerCase() === name.toLowerCase());
const [ID, STATUS, NOTES] = ['ID', 'Status', 'Notes'].map(col);
if (ID < 0 || STATUS < 0) throw new Error(`no ID / Status column in ${head.join(', ')}`);
const old = fs.existsSync(STATUS_FILE) ? JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8')) : {};
const out = {};
const changes = [];
for (const r of rows) {
  const id = r[ID];
  if (!id) continue;
  const status = STATUSES.find((s) => s.toLowerCase() === r[STATUS].toLowerCase()) ?? '';
  const notes = NOTES >= 0 ? r[NOTES] : '';
  if (r[STATUS] && !status) console.warn(`${id}: unknown status "${r[STATUS]}" ignored`);
  if (status || notes) out[id] = { status, notes };
  if ((old[id]?.status ?? '') !== status || (old[id]?.notes ?? '') !== notes) changes.push(`${id}: ${status || '—'}${notes ? ` · "${notes}"` : ''}`);
}
fs.writeFileSync(STATUS_FILE, `${JSON.stringify(out, null, 2)}\n`);
const count = (s) => Object.values(out).filter((x) => x.status === s).length;
console.log(`${rows.length} rows · ${STATUSES.map((s) => `${s} ${count(s)}`).join(' · ')} · open ${rows.length - Object.values(out).filter((x) => x.status).length}`);
console.log(changes.length ? `changed:\n${changes.join('\n')}` : 'no changes');
