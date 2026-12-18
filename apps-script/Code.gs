/**
 * Katz × Korat English: receives website sign-ups, test results and
 * enrolments, stores them in a Google Sheet, and emails the teacher a copy.
 * New form fields get their own column automatically, so the website can
 * change without redeploying this script.
 * Deploy: Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 */
// Run once from the editor to create the tabs and grant permissions.
function setup() {
  Object.keys(TAB).forEach(sheet);
  const ss = book(), first = ss.getSheets()[0];
  if (ss.getSheets().length > 3 && first.getLastRow() === 0) ss.deleteSheet(first);
  MailApp.getRemainingDailyQuota();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TEACHER_PASSWORD')) props.setProperty('TEACHER_PASSWORD', newPassword());   // ครูบูม
  if (!props.getProperty('PW_BIG')) props.setProperty('PW_BIG', newPassword());                         // ครูบิ๊ก
  Logger.log('Your records sheet: ' + ss.getUrl());
  Logger.log('Teacher portal (teacher.html) passwords:');
  Logger.log('  ครูบูม · Boom: ' + props.getProperty('TEACHER_PASSWORD'));
  Logger.log('  ครูบิ๊ก · Big: ' + props.getProperty('PW_BIG'));
  Logger.log('Run newPasswordBoom or newPasswordBig to change one.');
}

// Run one of these from the editor to replace a teacher's password.
function newPasswordBoom() { const pw = newPassword(); PropertiesService.getScriptProperties().setProperty('TEACHER_PASSWORD', pw); Logger.log('New password for ครูบูม: ' + pw); }
function newPasswordBig() { const pw = newPassword(); PropertiesService.getScriptProperties().setProperty('PW_BIG', pw); Logger.log('New password for ครูบิ๊ก: ' + pw); }
function newTeacherPassword() { newPasswordBoom(); }
const TEACHERS = {boom: {prop: 'TEACHER_PASSWORD', name: 'ครูบูม', subject: 'english'}, big: {prop: 'PW_BIG', name: 'ครูบิ๊ก', subject: 'maths'}};

function newPassword() {
  const c = 'abcdefghjkmnpqrstuvwxyz23456789', b = Utilities.getUuid().replace(/-/g, '');
  let pw = '';
  for (let i = 0; i < 12; i++) pw += c[parseInt(b.substr(i * 2, 2), 16) % c.length];
  return pw.slice(0, 4) + '-' + pw.slice(4, 8) + '-' + pw.slice(8);
}

const TAB = {registration: 'Registrations', result: 'Results', mathsResult: 'Maths Results', enrolment: 'Enrolments', progress: 'In progress'};

// Column order and labels. Any other field is added as a new column at the end.
const COLS = {
  registration: ['receivedAt', 'id', 'name', 'nick', 'phone', 'email', 'dob', 'age', 'grade', 'gender', 'school',
    'lineId', 'instagram', 'tiktok', 'goal', 'consentData', 'consentMarketing', 'minor', 'parentName', 'parentContact', 'consentParent', 'consentVersion', 'subject'],
  result: ['receivedAt', 'rid', 'name', 'nick', 'phone', 'email', 'grade', 'goal', 'form', 'total', 'level', 'levelNoHelp', 'skills',
    'cps', 'helpers', 'writing', 'answers', 'minutes', 'uneven', 'away', 'pasted', 'startedAt', 'finishedAt', 'summary'],
  mathsResult: ['receivedAt', 'rid', 'name', 'nick', 'phone', 'email', 'grade', 'goal', 'total', 'level', 'levelName', 'levelWithHelp', 'startLevel', 'path',
    'strands', 'nextTopics', 'challenge', 'helpers', 'stageScores', 'byLevel', 'minutes', 'breaks', 'away', 'attempt', 'note', 'startedAt', 'finishedAt', 'summary', 'items'],
  progress: ['receivedAt', 'rid', 'subject', 'name', 'nick', 'phone', 'grade', 'answered', 'position', 'finished', 'startedAt', 'state'],
  enrolment: ['receivedAt', 'id', 'name', 'nick', 'phone', 'email', 'dob', 'age', 'grade', 'gender', 'school', 'lineId', 'instagram', 'tiktok',
    'goal', 'course', 'mode', 'times', 'note', 'consentData', 'consentMarketing', 'minor', 'parentName', 'parentContact', 'consentParent', 'consentVersion'],
};
const LABEL = {receivedAt: 'Received', id: 'ID', rid: 'Registration ID', name: 'Name', nick: 'Nickname', phone: 'Phone', email: 'Email',
  dob: 'Date of birth', birthYear: 'Birth year', age: 'Age', grade: 'Grade', gender: 'Gender', school: 'School', lineId: 'LINE',
  instagram: 'Instagram', tiktok: 'TikTok', goal: 'Goal', consentData: 'Consent', consentMarketing: 'Marketing', minor: 'Under 20',
  parentName: 'Parent name', parentContact: 'Parent contact', consentParent: 'Parent consent', consentVersion: 'Consent version',
  course: 'Course', mode: 'Mode', times: 'Times', note: 'Note', form: 'Form', total: 'Score', level: 'Level',
  levelNoHelp: 'Level without 50/50', skills: 'Skills', cps: 'Checkpoints', helpers: 'Helpers', writing: 'Writing', answers: 'Answers',
  minutes: 'Minutes per stage', uneven: 'Uneven profile', away: 'Left the page', pasted: 'Pasted text', startedAt: 'Started',
  finishedAt: 'Finished', summary: 'Summary', items: 'Item detail', subject: 'Subject', answered: 'Answered so far', position: 'Where they are', finished: 'Finished', state: 'Saved answers', levelName: 'Level name', levelWithHelp: 'Level with helpers', startLevel: 'Start level', path: 'Path',
  strands: 'Strands', nextTopics: 'Next topics', challenge: 'Challenge', stageScores: 'Stage scores', byLevel: 'By level', breaks: 'Breaks', attempt: 'Attempt'};
// Kept as text so Sheets does not drop a leading 0 or turn them into dates or numbers.
const TEXT = {phone: 1, parentContact: 1, lineId: 1, dob: 1, id: 1, rid: 1};
const SKIP = {type: 1, website: 1, reg: 1, page: 1, sentAt: 1, password: 1, password2: 1, token: 1};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action && ACCOUNT_ACTIONS[d.action]) return out(ACCOUNT_ACTIONS[d.action](d));
    if (d.action === 'student') {
      const code = String(d.code || '').trim().toUpperCase();
      if (getAcct(code)) return out({ok: false, error: 'has-password'});
      return out(student(d));
    }
    if (d.action) return out(teacher(d));
    if (!TAB[d.type] || d.website) return out({ok: false});
    if ((d.type === 'result' || d.type === 'mathsResult') && d.reg) ['name', 'nick', 'phone', 'email', 'grade', 'goal'].forEach(k => { if (!d[k] && d.reg[k]) d[k] = d.reg[k]; });
    d.receivedAt = new Date();
    if (d.type === 'registration' && d.password && d.id) {
      if (String(d.password).length < 8) return out({ok: false, error: 'weak'});
      if (!getAcct(d.id)) setAcct(d.id, String(d.password));
    }
    delete d.password; delete d.password2;
    if (d.type === 'progress') { progress(d); return out({ok: true}); }
    write(d);
    notify(d);
    if (d.type === 'result' || d.type === 'mathsResult') progress({type: 'progress', receivedAt: d.receivedAt, rid: d.rid, subject: d.type === 'mathsResult' ? 'maths' : 'english', name: d.name, finished: true});
    return out({ok: true});
  } catch (err) {
    return out({ok: false, error: String(err)});
  } finally {
    lock.releaseLock();
  }
}

/* ---------- teacher review (password checked here, on Google's server) ---------- */
function teacher(d) {
  const cache = CacheService.getScriptCache();
  const fails = +(cache.get('fails') || 0);
  if (fails >= 10) return {ok: false, error: 'locked', message: 'Too many wrong passwords. Try again in 15 minutes.'};
  let who = TEACHERS[d.user] ? d.user : 'boom';
  if (d.token) {
    const t = readToken(d.token);
    if (!t || t.kind !== 't' || !TEACHERS[t.id] || t.ver !== teacherVer(t.id)) return {ok: false, error: 'auth'};
    who = t.id;
  } else if (!teacherCheck(who, d.password)) {
    cache.put('fails', String(fails + 1), 900);
    Utilities.sleep(800);
    return {ok: false, error: 'auth'};
  }
  const T0 = TEACHERS[who];
  if (d.action === 'tlogin') { cache.remove('fails'); return {ok: true, token: makeToken('t', who, teacherVer(who), 12), me: {user: who, name: T0.name, subject: T0.subject}}; }
  if (d.action === 'tpass') {
    if (!teacherCheck(who, d.current)) return {ok: false, error: 'wrong-current'};
    if (String(d.newPassword || '').length < 8) return {ok: false, error: 'weak'};
    const salt = Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperty('TH_' + who, salt + ':' + hashPw(salt, d.newPassword));
    return {ok: true, token: makeToken('t', who, teacherVer(who), 12)};
  }
  if (d.action === 'resetStudent') {
    const id = String(d.rid || '').replace(/^'/, '').toUpperCase();
    if (!rows('registration').some(x => String(x.ID).replace(/^'/, '').toUpperCase() === id)) return {ok: false, error: 'not-found'};
    const temp = newPassword();
    setAcct(id, temp);
    return {ok: true, temp};
  }
  const T = d.tab === 'maths' ? 'mathsResult' : 'result';
  cache.remove('fails');
  if (d.action === 'people') return {ok: true, registrations: rows('registration').map(personRow), enrolments: rows('enrolment').map(personRow)};
  if (d.action === 'getProgress') {
    const r = rows('progress').find(x => String(x.row) === String(d.row));
    if (!r) return {ok: false, error: 'not-found'};
    const reg = rows('registration').filter(x => String(x.ID).replace(/^'/, '') === String(r['Registration ID']).replace(/^'/, '')).pop() || null;
    return {ok: true, progress: r, registration: reg};
  }
  if (d.action === 'list') return {ok: true, me: {user: who, name: T0.name, subject: T0.subject}, results: rows('result').map(summary), maths: rows('mathsResult').map(summary), registrations: rows('registration').length,
    progress: rows('progress').filter(r => r.Finished !== 'yes').map(r => ({row: r.row, Updated: r.Received, rid: r['Registration ID'], Subject: r.Subject, Name: r.Name, Nickname: r.Nickname, Phone: r.Phone, Grade: r.Grade, Answered: r['Answered so far'], Where: r['Where they are']}))};
  if (d.action === 'get') {
    const r = rows(T).find(x => String(x.row) === String(d.row));
    if (!r) return {ok: false, error: 'not-found'};
    const reg = rows('registration').filter(x => x['Registration ID'] === r['Registration ID'] || x.ID === r['Registration ID']).pop() || null;
    return {ok: true, result: r, registration: reg};
  }
  if (d.action === 'mark') {
    const sh = sheet(T);
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const row = +d.row;
    if (!(row >= 2 && row <= sh.getLastRow())) return {ok: false, error: 'not-found'};
    const set = {'Writing mark': d.writingMark, 'Speaking mark': d.speakingMark, 'Final level': d.finalLevel, 'Teacher notes': d.notes, 'Reviewed': new Date(), 'Reviewed by': T0.name};
    Object.keys(set).forEach(h => {
      if (set[h] === undefined) return;
      let c = head.indexOf(h) + 1;
      if (!c) { head.push(h); c = head.length; sh.getRange(1, c).setValue(h).setFontWeight('bold').setBackground('#3B1260').setFontColor('#ffffff'); }
      sh.getRange(row, c).setValue(clean(String(set[h]).slice(0, 5000)));
    });
    return {ok: true};
  }
  return {ok: false, error: 'unknown-action'};
}

const ROWS_ = {};
function rows(type) {
  if (ROWS_[type]) return ROWS_[type];
  return (ROWS_[type] = rows_(type));
}
function rows_(type) {
  const sh = sheet(type), n = sh.getLastRow();
  if (n < 2) return [];
  const v = sh.getRange(1, 1, n, sh.getLastColumn()).getValues(), head = v[0];
  return v.slice(1).map((r, i) => {
    const o = {row: i + 2};
    head.forEach((h, j) => { o[h] = r[j] instanceof Date ? r[j].toISOString() : r[j]; });
    return o;
  });
}

// A student signs back in on any device with their phone number and student code.
function student(d) {
  const cache = CacheService.getScriptCache(), key = 'sf' + String(d.phone || '').replace(/\D/g, '');
  if (+(cache.get(key) || 0) >= 8) return {ok: false, error: 'locked'};
  const digits = v => String(v || '').replace(/\D/g, '');
  const code = String(d.code || '').trim().toUpperCase();
  const reg = rows('registration').filter(x => String(x.ID).replace(/^'/, '').toUpperCase() === code && digits(x.Phone).slice(-9) === digits(d.phone).slice(-9) && digits(d.phone).length >= 9).pop();
  if (!reg) { cache.put(key, String(+(cache.get(key) || 0) + 1), 900); Utilities.sleep(600); return {ok: false, error: 'not-found'}; }
  const id = code;
  const mine = t => rows(t).filter(x => String(x['Registration ID']).replace(/^'/, '').toUpperCase() === id)
    .map(x => ({at: x.Received, level: x['Final level'] || x.Level, score: x.Score, name: x['Level name'] || '', reviewed: !!x.Reviewed, notes: x['Teacher notes'] ? 'มีข้อความจากครู' : ''}));
  const clean2 = v => typeof v === 'string' ? v.replace(/^'/, '') : v;
  const r = {id, name: clean2(reg.Name), nick: clean2(reg.Nickname), phone: clean2(reg.Phone), email: clean2(reg.Email), dob: clean2(reg['Date of birth']), grade: clean2(reg.Grade),
    goal: clean2(reg.Goal), school: clean2(reg.School), age: reg.Age, minor: reg['Under 20'] === 'yes', consentVersion: clean2(reg['Consent version'])};
  return {ok: true, hasPassword: !!getAcct(id), reg: r, english: mine('result'), maths: mine('mathsResult'),
    progress: rows('progress').filter(x => String(x['Registration ID']).replace(/^'/, '').toUpperCase() === id).map(x => ({subject: x.Subject, answered: x['Answered so far'], finished: x.Finished === 'yes', at: x.Received}))};
}

// ---------- accounts: salted password hashes in Script Properties, signed session tokens ----------
let SECRET_ = null;
function secret() {
  if (SECRET_) return SECRET_;
  const P = PropertiesService.getScriptProperties();
  let s = P.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); P.setProperty('SECRET', s); }
  return (SECRET_ = s);
}
function b64(bytes) { return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, ''); }
function hashPw(salt, pw) {
  let h = salt + '|' + String(pw);
  const key = secret() + salt;
  for (let i = 0; i < 300; i++) h = b64(Utilities.computeHmacSha256Signature(h, key));
  return h;
}
function getAcct(id) { const v = PropertiesService.getScriptProperties().getProperty('acct_' + String(id).toUpperCase()); return v ? JSON.parse(v) : null; }
function setAcct(id, pw) {
  const salt = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('acct_' + String(id).toUpperCase(), JSON.stringify({salt, hash: hashPw(salt, pw), at: new Date().toISOString()}));
}
function acctOk(id, pw) { const a = getAcct(id); return !!a && hashPw(a.salt, pw) === a.hash; }
function makeToken(kind, id, ver, hours) {
  const exp = Date.now() + hours * 3600e3, body = [kind, id, ver, exp].join('.');
  return body + '.' + b64(Utilities.computeHmacSha256Signature(body, secret())).slice(0, 32);
}
function readToken(tok) {
  const p = String(tok || '').split('.');
  if (p.length !== 5) return null;
  const body = p.slice(0, 4).join('.');
  if (b64(Utilities.computeHmacSha256Signature(body, secret())).slice(0, 32) !== p[4] || +p[3] < Date.now()) return null;
  return {kind: p[0], id: p[1], ver: p[2]};
}
function studentVer(id) { const a = getAcct(id); return a ? a.hash.slice(0, 8) : 'none'; }
function teacherVer(who) { const h = PropertiesService.getScriptProperties().getProperty('TH_' + who); return h ? h.split(':')[1].slice(0, 8) : 'plain'; }
function teacherCheck(who, pw) {
  const P = PropertiesService.getScriptProperties(), h = P.getProperty('TH_' + who);
  if (h) { const [salt, hash] = h.split(':'); return hashPw(salt, pw) === hash; }
  const plain = P.getProperty(TEACHERS[who].prop);
  return !!plain && String(pw || '') === plain;
}
const regById = id => rows('registration').filter(x => String(x.ID).replace(/^'/, '').toUpperCase() === String(id).toUpperCase()).pop();
const digitsOf = v => String(v || '').replace(/\D/g, '');
function limited(key) {
  const c = CacheService.getScriptCache(), n = +(c.get(key) || 0);
  return {over: n >= 8, fail() { c.put(key, String(n + 1), 900); Utilities.sleep(600); }, clear() { c.remove(key); }};
}
const ACCOUNT_ACTIONS = {
  // Sign-up from the website: stores the registration and creates the account in one call.
  register(d) {
    if (d.website) return {ok: false};
    const pw = String(d.password || '');
    if (pw.length < 8) return {ok: false, error: 'weak'};
    if (!d.id || !d.name || !d.phone || !d.email) return {ok: false, error: 'missing'};
    const email = String(d.email).trim().toLowerCase();
    if (rows('registration').some(x => String(x.Email || '').toLowerCase() === email && getAcct(String(x.ID).replace(/^'/, '')))) return {ok: false, error: 'email-taken'};
    const rec = Object.assign({}, d, {type: 'registration', receivedAt: new Date()});
    delete rec.action; delete rec.password; delete rec.password2;
    write(rec); notify(rec);
    setAcct(d.id, pw);
    return Object.assign(student({phone: d.phone, code: String(d.id).toUpperCase()}), {token: makeToken('s', String(d.id).toUpperCase(), studentVer(d.id), 24 * 30)});
  },
  // Sign in with email or phone + password. Siblings may share a parent's phone, so try each match.
  login(d) {
    const who = String(d.login || '').trim().toLowerCase(), L = limited('lf' + who);
    if (!who || !d.password) return {ok: false, error: 'missing'};
    if (L.over) return {ok: false, error: 'locked'};
    const ph = digitsOf(who);
    const regs = rows('registration').filter(x => (who.includes('@') ? String(x.Email || '').toLowerCase() === who : ph.length >= 9 && digitsOf(x.Phone).slice(-9) === ph.slice(-9)));
    const ids = [...new Set(regs.map(x => String(x.ID).replace(/^'/, '').toUpperCase()))];
    const id = ids.reverse().find(i => acctOk(i, d.password));
    if (!id) { L.fail(); return {ok: false, error: ids.some(i => getAcct(i)) || !ids.length ? 'wrong' : 'no-password'}; }
    L.clear();
    return Object.assign(student({phone: regById(id).Phone, code: id}), {token: makeToken('s', id, studentVer(id), 24 * 30)});
  },
  me(d) {
    const t = readToken(d.token);
    if (!t || t.kind !== 's' || t.ver !== studentVer(t.id)) return {ok: false, error: 'auth'};
    const r = regById(t.id);
    return r ? student({phone: r.Phone, code: t.id}) : {ok: false, error: 'auth'};
  },
  // First password for students who registered before accounts existed (phone + student code), or change with the current password.
  setPassword(d) {
    if (String(d.newPassword || '').length < 8) return {ok: false, error: 'weak'};
    let id = null;
    if (d.token) {
      const t = readToken(d.token);
      if (!t || t.kind !== 's' || t.ver !== studentVer(t.id)) return {ok: false, error: 'auth'};
      if (!acctOk(t.id, d.current)) return {ok: false, error: 'wrong-current'};
      id = t.id;
    } else {
      const L = limited('sp' + digitsOf(d.phone));
      if (L.over) return {ok: false, error: 'locked'};
      const code = String(d.code || '').trim().toUpperCase(), r = regById(code);
      if (!r || digitsOf(r.Phone).slice(-9) !== digitsOf(d.phone).slice(-9)) { L.fail(); return {ok: false, error: 'not-found'}; }
      if (getAcct(code)) return {ok: false, error: 'has-password'};
      id = code;
    }
    setAcct(id, d.newPassword);
    return Object.assign(student({phone: regById(id).Phone, code: id}), {token: makeToken('s', id, studentVer(id), 24 * 30)});
  },
};

function personRow(r) {
  const o = {};
  Object.keys(r).forEach(k => { if (!/consent version|^Consent$|Marketing|Parent consent/i.test(k)) o[k] = typeof r[k] === 'string' ? r[k].replace(/^'/, '') : r[k]; });
  return o;
}

function summary(r) {
  const keep = ['row', 'Received', 'Registration ID', 'Name', 'Nickname', 'Grade', 'Goal', 'Form', 'Score', 'Level', 'Level without 50/50', 'Skills', 'Reviewed', 'Reviewed by', 'Final level', 'Writing mark', 'Level name'];
  const o = {};
  keep.forEach(k => { if (r[k] !== undefined) o[k] = r[k]; });
  return o;
}

// One row per student and subject in "In progress", updated as they answer,
// so the teacher can see unfinished attempts too.
function progress(d) {
  if (d.reg) ['name', 'nick', 'phone', 'grade'].forEach(k => { if (!d[k] && d.reg[k]) d[k] = d.reg[k]; });
  const sh = sheet('progress'), n = sh.getLastRow();
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const keyOf = {}; Object.keys(LABEL).forEach(k => { keyOf[LABEL[k]] = k; });
  const keys = head.map(h => keyOf[h] || h);
  const ri = keys.indexOf('rid'), si = keys.indexOf('subject');
  let row = 0;
  if (n > 1) {
    const v = sh.getRange(2, 1, n - 1, keys.length).getValues();
    for (let i = v.length - 1; i >= 0; i--) if (String(v[i][ri]).replace(/^'/, '') === String(d.rid) && String(v[i][si]) === String(d.subject)) { row = i + 2; break; }
  }
  delete ROWS_.progress;
  if (!row) { sh.appendRow(keys.map(k => { const x = clean(value(k, d[k])); return TEXT[k] && x !== '' ? "'" + x : x; })); return; }
  keys.forEach((k, j) => { if (d[k] !== undefined && k !== 'rid') sh.getRange(row, j + 1).setValue(clean(value(k, d[k]))); });
}

function doGet() { return out({ok: true, service: 'Katz English'}); }

function write(d) {
  const sh = sheet(d.type);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const keyOf = {};
  Object.keys(LABEL).forEach(k => { keyOf[LABEL[k]] = k; });
  keyOf.Minor = 'minor';
  const keys = head.map(h => keyOf[h] || h);
  Object.keys(d).forEach(k => {
    if (SKIP[k] || keys.indexOf(k) >= 0) return;
    keys.push(k);
    sh.getRange(1, keys.length).setValue(LABEL[k] || k).setFontWeight('bold').setBackground('#3B1260').setFontColor('#ffffff');
  });
  sh.appendRow(keys.map(k => { const v = clean(value(k, d[k])); return TEXT[k] && v !== '' && String(v)[0] !== "'" ? "'" + v : v; }));
  delete ROWS_[d.type];
}

function value(k, v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (k === 'writing' && typeof v === 'object') {
    return ['part1', 'part2'].filter(p => v[p]).map(p => p.toUpperCase() + ':\n' + (typeof v[p] === 'object' ? (v[p].text || JSON.stringify(v[p])) : v[p])).join('\n\n');
  }
  return typeof v === 'object' && !(v instanceof Date) ? JSON.stringify(v) : v;
}

// Stop spreadsheet formula injection from form text.
function clean(v) {
  if (typeof v === 'string') { v = v.slice(0, 20000); if (/^[=+\-@]/.test(v)) v = "'" + v; }
  return v;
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
    const head = COLS[type].map(k => LABEL[k] || k);
    sh.appendRow(head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#3B1260').setFontColor('#ffffff');
  }
  return sh;
}

function notify(d) {
  const to = Session.getEffectiveUser().getEmail();
  const name = d.name || '(no name)';
  const contact = `Phone: ${d.phone || '-'}\nEmail: ${d.email || '-'}\nLINE: ${d.lineId || '-'} · IG: ${d.instagram || '-'} · TikTok: ${d.tiktok || '-'}`;
  let subject, body;
  if (d.type === 'result') {
    subject = `Katz Level Check: ${name} · ${d.level || ''} · ${d.total || ''}/40`;
    body = (d.summary || JSON.stringify(d, null, 2)) + `\n\n${contact}`;
  } else if (d.type === 'mathsResult') {
    subject = `Katz Maths Check: ${name} · ${d.level || ''} · ${d.total || ''}`;
    body = (d.summary || JSON.stringify(d, null, 2)) + `\n\n${contact}`;
  } else if (d.type === 'enrolment') {
    subject = `New enrolment: ${name} · ${d.course || ''}`;
    body = `Name: ${name} (${d.nick || ''})\nGrade: ${d.grade || ''}\n${contact}\nGoal: ${d.goal || ''}\nCourse: ${d.course || ''}\nMode: ${d.mode || ''}\nTimes: ${d.times || ''}\nNote: ${d.note || ''}\nUnder 20: ${d.minor ? 'yes, parent ' + d.parentName + ' ' + d.parentContact : 'no'}`;
  } else {
    subject = `New test sign-up: ${name} · ${d.grade || ''}`;
    body = `Name: ${name} (${d.nick || ''})\nGrade: ${d.grade || ''} · School: ${d.school || '-'}\nDate of birth: ${d.dob || '-'} · Gender: ${d.gender || '-'}\n${contact}\nGoal: ${d.goal || ''}\nUnder 20: ${d.minor ? 'yes, parent ' + d.parentName + ' ' + d.parentContact : 'no'}`;
  }
  body += '\n\nAll records: ' + book().getUrl();
  MailApp.sendEmail(to, subject, body);
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
