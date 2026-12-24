/**
 * @OnlyCurrentDoc
 *
 * The invitation's statistics, in your own Google Sheet. The invitation (src/lib/analytics.ts)
 * sends its events here; each one becomes a row in the "Vizite" tab, and the "Rezumat" tab adds
 * them up by itself. Setup, once: README → Statistics (paste this whole file into the sheet's
 * Extensions → Apps Script, run `setup`, deploy as a web app).
 *
 * @OnlyCurrentDoc: the script may touch this spreadsheet only — none of your other files.
 */

const VISITS = 'Vizite';
const SUMMARY = 'Rezumat';
const HEADER = ['Data și ora', 'Vizitator', 'Vizită', 'Eveniment', 'Detalii', 'Dispozitiv'];
const DATE_TIME = 'dd.mm.yyyy hh:mm:ss';

/**
 * The events, in the order a guest meets them — exactly as src/lib/analytics.ts names them.
 * After renaming one there, rename it here too and run `setup` again (it redraws "Rezumat").
 */
const JOURNEY = [
  'Link deschis',
  'Invitație deschisă',
  'A ajuns la: părinți și nași',
  'A ajuns la: biserica',
  'A ajuns la: restaurantul',
  'A ajuns la: final',
  'A derulat până jos',
];
const BUTTONS = [
  'Google Maps: biserica',
  'Google Maps: restaurantul',
  'Adaugă în calendar',
  'Muzică oprită',
  'Muzică pornită',
];

/** The row of "Link deschis" in "Rezumat": every percentage is of these people. */
const FIRST_ROW = 5;
/** A request carries one visit's events, a dozen at most; anything bigger is not from the invitation. */
const MAX_EVENTS = 20;
/** Plain words only (a letter first): nothing a spreadsheet could take for a formula, nothing long. */
const PLAIN = /^\p{L}[\p{L}\p{N} :/.,()&-]{0,59}$/u;

/** Receives the invitation's events (the web app's address is what the invitation posts to). */
function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (error) {
    return reply('ignorat');
  }
  const events = Array.isArray(data.events) ? data.events.slice(0, MAX_EVENTS) : [];
  const now = new Date();
  const rows = events
    .map((item) => [now, plain(data.visitor), plain(data.visit), plain(item && item.event), plain(item && item.detail), plain(data.device)])
    .filter((row) => row[3]);
  if (!rows.length) return reply('ignorat');

  // Two guests at the same moment must not write over each other's rows.
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const visits = visitsSheet(book);
    if (!book.getSheetByName(SUMMARY)) buildSummary(book.insertSheet(SUMMARY, 0));
    const first = visits.getLastRow() + 1;
    const missing = first + rows.length - 1 - visits.getMaxRows();
    if (missing > 0) visits.insertRowsAfter(visits.getMaxRows(), missing);
    visits.getRange(first, 1, rows.length, HEADER.length).setValues(rows);
    visits.getRange(first, 1, rows.length, 1).setNumberFormat(DATE_TIME);
  } finally {
    lock.releaseLock();
  }
  return reply('ok');
}

/** Opening the web app's address in a browser shows this: a quick check that it works. */
function doGet() {
  return reply('Statisticile invitației funcționează.');
}

/**
 * Run once from the editor (▶ Run): creates the "Vizite" and "Rezumat" tabs and removes the
 * empty sheet a new spreadsheet starts with. Running it again redraws "Rezumat"; rows are kept.
 */
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  visitsSheet(book);
  buildSummary(book.getSheetByName(SUMMARY) || book.insertSheet(SUMMARY, 0));
  for (const sheet of book.getSheets()) {
    const ours = sheet.getName() === VISITS || sheet.getName() === SUMMARY;
    if (!ours && sheet.getLastRow() === 0 && sheet.getLastColumn() === 0) book.deleteSheet(sheet);
  }
  book.setActiveSheet(book.getSheetByName(SUMMARY));
}

function reply(text) {
  return ContentService.createTextOutput(text);
}

function plain(value) {
  const text = value === undefined || value === null ? '' : String(value);
  return PLAIN.test(text) ? text : '';
}

function visitsSheet(book) {
  let sheet = book.getSheetByName(VISITS);
  if (!sheet) {
    sheet = book.insertSheet(VISITS);
    sheet.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat(DATE_TIME);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(4, 210);
    sheet.setColumnWidth(5, 160);
  }
  return sheet;
}

/** Draws "Rezumat": the journey and the buttons, then calendar, devices and days side by side. */
function buildSummary(sheet) {
  sheet.clear();
  const fx = formulaBuilder(sheet);
  sheet.getRange('A1').setValue('Statistici invitație').setFontSize(14).setFontWeight('bold');
  sheet
    .getRange('A2')
    .setValue('Se calculează singur din fila „Vizite”. Persoane = telefoane sau calculatoare diferite; vizite = de câte ori s-a deschis linkul.')
    .setFontColor('#777777');

  let row = table(sheet, fx, FIRST_ROW - 1, 'Parcurs', JOURNEY);
  row = table(sheet, fx, row + 1, 'Butoane', BUTTONS);

  breakdown(
    sheet,
    fx,
    sheet.getRange(row + 1, 1),
    ['Adaugă în calendar, de pe', 'Vizite'],
    "select E, count(D) where D = 'Adaugă în calendar' group by E order by count(D) desc label E '', count(D) ''",
    '$D$2:$E',
  );
  breakdown(
    sheet,
    fx,
    sheet.getRange('F4'),
    ['Dispozitiv', 'Vizite'],
    "select F, count(D) where D = 'Link deschis' group by F order by count(D) desc label F '', count(D) ''",
    '$D$2:$F',
  );
  breakdown(
    sheet,
    fx,
    sheet.getRange('I4'),
    ['Ziua', 'Linkuri deschise'],
    "select toDate(A), count(D) where D = 'Link deschis' group by toDate(A) order by toDate(A) label toDate(A) '', count(D) ''",
    '$A$2:$D',
  );
  sheet.getRange('I5:I').setNumberFormat('dd.mm.yyyy');

  [280, 90, 80, 120, 24, 150, 70, 24, 110, 120].forEach((width, i) => sheet.setColumnWidth(i + 1, width));
}

/**
 * Formulas are read the way the spreadsheet's language writes them: "SUM(1, 2)" in English,
 * "SUM(1; 2)" in Romanian, German… (where the comma is the decimal mark). Tries the comma in a
 * cell, then returns a builder of `NAME(argument, …)` with whichever separator works there.
 */
function formulaBuilder(sheet) {
  const probe = sheet.getRange('A1');
  probe.setFormula('=IFERROR(NA(), "da")');
  SpreadsheetApp.flush();
  const separator = probe.getDisplayValue() === 'da' ? ', ' : '; ';
  probe.clearContent();
  return (name, ...args) => `${name}(${args.join(separator)})`;
}

/** A heading, then per event: people who did it, visits in which it happened, share of people. */
function table(sheet, fx, headingRow, title, events) {
  sheet
    .getRange(headingRow, 1, 1, 4)
    .setValues([[title, 'Persoane', 'Vizite', '% din persoane']])
    .setFontWeight('bold');
  events.forEach((event, i) => {
    const r = headingRow + 1 + i;
    sheet.getRange(r, 1).setValue(event);
    sheet.getRange(r, 2, 1, 3).setFormulas([
      [
        '=' + fx('COUNTUNIQUEIFS', `${VISITS}!$B$2:$B`, `${VISITS}!$D$2:$D`, `$A${r}`),
        '=' + fx('COUNTIF', `${VISITS}!$D$2:$D`, `$A${r}`),
        '=' + fx('IFERROR', `B${r} / $B$${FIRST_ROW}`, '0'),
      ],
    ]);
  });
  sheet.getRange(headingRow + 1, 4, events.length, 1).setNumberFormat('0%');
  return headingRow + 1 + events.length;
}

/** A heading over a QUERY of the "Vizite" columns `columns` that spills down by itself. */
function breakdown(sheet, fx, at, headings, query, columns) {
  sheet.getRange(at.getRow(), at.getColumn(), 1, 2).setValues([headings]).setFontWeight('bold');
  sheet
    .getRange(at.getRow() + 1, at.getColumn())
    .setFormula('=' + fx('IFERROR', fx('QUERY', `${VISITS}!${columns}`, `"${query}"`, '0'), '"încă nimic"'));
}
