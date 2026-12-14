/**
 * Katz × Korat English: receives website forms and test results,
 * stores them in this Google Sheet, and emails the teacher a copy.
 * Deploy: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 */
// Run once from the editor to create the tabs and grant permissions.
function setup() {
  Object.keys(SHEETS).forEach(sheet);
  const ss = book(), first = ss.getSheets()[0];
  if (ss.getSheets().length > 3 && first.getLastRow() === 0) ss.deleteSheet(first);
  MailApp.getRemainingDailyQuota();
  Logger.log('Your records sheet: ' + ss.getUrl());
}

const SHEETS = {
  registration: ['Received', 'ID', 'Name', 'Nickname', 'Grade', 'Birth year', 'Age', 'Phone', 'LINE', 'Email', 'Goal',
    'Consent', 'Marketing', 'Minor', 'Parent name', 'Parent contact', 'Parent consent', 'Consent version'],
  result: ['Received', 'Registration ID', 'Name', 'Nickname', 'Grade', 'Email', 'Goal', 'Form', 'Score', 'Level',
    'Level without 50/50', 'Skills', 'Checkpoints', 'Helpers', 'Writing', 'Answers', 'Minutes per stage', 'Uneven profile', 'Left the page', 'Pasted text', 'Started', 'Finished', 'Summary'],
  enrolment: ['Received', 'ID', 'Name', 'Nickname', 'Grade', 'Birth year', 'Age', 'Phone', 'LINE', 'Email', 'Goal',
    'Course', 'Mode', 'Times', 'Note', 'Consent', 'Marketing', 'Minor', 'Parent name', 'Parent contact', 'Parent consent', 'Consent version'],
};
const TAB = {registration: 'Registrations', result: 'Results', enrolment: 'Enrolments'};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (!SHEETS[d.type] || d.website) return out({ok: false});
    const sh = sheet(d.type);
    sh.appendRow(row(d).map(clean));
    notify(d);
    return out({ok: true});
  } catch (err) {
    return out({ok: false, error: String(err)});
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return out({ok: true, service: 'Katz English'}); }

function row(d) {
  const r = d.reg || {};
  const j = x => (x === undefined || x === null) ? '' : (typeof x === 'object' ? JSON.stringify(x) : x);
  const yn = x => x ? 'yes' : 'no';
  const now = new Date();
  if (d.type === 'registration') return [now, d.id, d.name, d.nick, d.grade, d.birthYear, d.age, d.phone, d.lineId, d.email, d.goal,
    yn(d.consentData), yn(d.consentMarketing), yn(d.minor), d.parentName, d.parentContact, yn(d.consentParent), d.consentVersion];
  if (d.type === 'enrolment') return [now, d.id, d.name, d.nick, d.grade, d.birthYear, d.age, d.phone, d.lineId, d.email, d.goal,
    d.course, d.mode, d.times, d.note, yn(d.consentData), yn(d.consentMarketing), yn(d.minor), d.parentName, d.parentContact, yn(d.consentParent), d.consentVersion];
  return [now, d.rid || r.id, d.name || r.name, d.nick || r.nick, d.grade || r.grade, d.email || r.email, d.goal || r.goal, d.form, d.total,
    d.level, d.levelNoHelp, j(d.skills), j(d.cps), j(d.helpers), writing(d.writing), j(d.answers), j(d.minutes), j(d.uneven), j(d.away), j(d.pasted), d.startedAt, d.finishedAt, d.summary];
}

function writing(w) {
  if (!w) return '';
  if (typeof w === 'string') return w;
  return ['part1', 'part2'].filter(k => w[k]).map(k => k.toUpperCase() + ':\n' + (typeof w[k] === 'object' ? (w[k].text || JSON.stringify(w[k])) : w[k])).join('\n\n');
}

// Stop spreadsheet formula injection from form text.
function clean(v) {
  if (typeof v === 'string') { v = v.slice(0, 20000); if (/^[=+\-@]/.test(v)) v = "'" + v; }
  return v === undefined ? '' : v;
}

// Works whether the script was opened from the sheet (Extensions > Apps Script)
// or created on its own at script.google.com: then it makes its own sheet.
function book() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.create('Katz English Records');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function sheet(type) {
  const ss = book();
  let sh = ss.getSheetByName(TAB[type]);
  if (!sh) {
    sh = ss.insertSheet(TAB[type]);
    sh.appendRow(SHEETS[type]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, SHEETS[type].length).setFontWeight('bold').setBackground('#3B1260').setFontColor('#ffffff');
  }
  return sh;
}

function notify(d) {
  const to = Session.getEffectiveUser().getEmail();
  const r = d.reg || {};
  const name = d.name || r.name || '(no name)';
  let subject, body;
  if (d.type === 'result') {
    subject = `Katz Level Check: ${name} · ${d.level || ''} · ${d.total || ''}/40`;
    body = (d.summary || JSON.stringify(d, null, 2)) + (r.phone || r.lineId ? `\n\nContact: ${r.phone || ''} ${r.lineId ? 'LINE ' + r.lineId : ''}` : '');
  } else if (d.type === 'enrolment') {
    subject = `New enrolment: ${name} · ${d.course || ''}`;
    body = `Name: ${name} (${d.nick || ''})\nGrade: ${d.grade}\nPhone: ${d.phone || ''}\nLINE: ${d.lineId || ''}\nEmail: ${d.email || ''}\nGoal: ${d.goal}\nCourse: ${d.course}\nMode: ${d.mode}\nTimes: ${d.times || ''}\nNote: ${d.note || ''}\nUnder 20: ${d.minor ? 'yes, parent ' + d.parentName + ' ' + d.parentContact : 'no'}`;
  } else {
    subject = `New test sign-up: ${name} · ${d.grade || ''}`;
    body = `Name: ${name} (${d.nick || ''})\nGrade: ${d.grade}\nPhone: ${d.phone || ''}\nLINE: ${d.lineId || ''}\nEmail: ${d.email || ''}\nGoal: ${d.goal}`;
  }
  body += '\n\nAll records: ' + book().getUrl();
  MailApp.sendEmail(to, subject, body);
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
