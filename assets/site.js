// Katz English website: shared settings and the form sender.
// ENDPOINT is the Google Apps Script web-app URL (see apps-script/SETUP.md).
window.KATZ = {
  ENDPOINT: 'https://script.google.com/macros/s/AKfycby7jXTsGw_ewZFTrPr27uk_K7W_y-Vt4onxQNK76NQSioOIsePBcfdRUmKcVj70iGftCQ/exec', // paste the /exec URL here after deploying the Apps Script
  LINE_URL: 'https://line.me/ti/p/0PMoLnliS-',
  LINE_ID: 'boombalmkub',
  PHONE: '065 329 9193',
  CONSENT_VERSION: '2026-12-14',
  // Turn on when the maths placement test is in maths-test/index.html.
  MATHS_READY: true,
  // One registration covers both tests; each test keeps its own saved progress.
  TESTS: {
    english: {label: 'อังกฤษ', en: 'English', tutor: 'ครูบูม', path: 'test/index.html', save: 'katz-level-check-v1', done: 'katz-done-english', color: '#5B2DB0'},
    maths: {label: 'คณิต', en: 'Maths', tutor: 'ครูบิ๊ก', path: 'maths-test/index.html', save: 'katz-maths-v1', done: 'katz-done-maths', color: '#0E7C74'},
  },
};
// 'done', 'saved' (started, progress kept on this device), 'new' or 'soon'.
KATZ.testState = function (s) {
  const t = KATZ.TESTS[s];
  if (s === 'maths' && !KATZ.MATHS_READY) return 'soon';
  try {
    if (localStorage.getItem(t.done)) return 'done';
    if (localStorage.getItem(t.save)) return 'saved';
  } catch (e) {}
  return 'new';
};

// Send one record to the teacher's private Google Sheet.
// text/plain avoids a CORS preflight, which Apps Script does not answer.
KATZ.send = async function (type, data) {
  const body = JSON.stringify(Object.assign({type, sentAt: new Date().toISOString(), page: location.pathname}, data));
  // Keep a local copy so nothing is lost if the network fails.
  try {
    const q = JSON.parse(localStorage.getItem('katz-outbox') || '[]');
    q.push(body); localStorage.setItem('katz-outbox', JSON.stringify(q.slice(-20)));
  } catch (e) {}
  if (!KATZ.ENDPOINT) throw new Error('not-configured');
  await fetch(KATZ.ENDPOINT, {method: 'POST', mode: 'no-cors', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body});
  try {
    const q = JSON.parse(localStorage.getItem('katz-outbox') || '[]').filter(x => x !== body);
    localStorage.setItem('katz-outbox', JSON.stringify(q));
  } catch (e) {}
  return true;
};

KATZ.id = function () {
  const a = new Uint8Array(6); crypto.getRandomValues(a);
  return 'K' + Date.now().toString(36).toUpperCase().slice(-5) + Array.from(a, b => (b % 36).toString(36)).join('').toUpperCase();
};

// Age in whole years from a date of birth (yyyy-mm-dd; a Buddhist-era year is converted).
KATZ.age = function (dob) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob || ''); if (!m) return null;
  let y = +m[1]; if (y > 2400) y -= 543;
  const now = new Date(); let a = now.getFullYear() - y;
  if (now.getMonth() + 1 < +m[2] || (now.getMonth() + 1 === +m[2] && now.getDate() < +m[3])) a--;
  return a;
};

// Show the parent-consent block when the student is under 20 (Thai PDPA, section 20).
KATZ.bindParent = function (form) {
  const by = form.querySelector('[name=dob]'), box = form.querySelector('.parent');
  const upd = () => {
    const a = KATZ.age(by.value), minor = a !== null && a < 20;
    box.hidden = !minor;
    box.querySelectorAll('input').forEach(i => { i.required = minor && i.dataset.req !== undefined; });
  };
  by.addEventListener('input', upd); by.addEventListener('change', upd); upd();
};

KATZ.collect = function (form) {
  const d = {};
  new FormData(form).forEach((v, k) => { d[k] = typeof v === 'string' ? v.trim() : v; });
  form.querySelectorAll('input[type=checkbox]').forEach(c => { d[c.name] = c.checked; });
  d.age = KATZ.age(d.dob);
  d.minor = d.age !== null && d.age < 20;
  d.consentVersion = KATZ.CONSENT_VERSION;
  return d;
};

// Read-back calls (student sign-in). Apps Script answers simple CORS requests.
KATZ.api = async function (body) {
  if (!KATZ.ENDPOINT) throw new Error('not-configured');
  const r = await fetch(KATZ.ENDPOINT, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body)});
  return r.json();
};
// The registration on this device, if any.
KATZ.me = function () { try { const r = JSON.parse(localStorage.getItem('katz-reg') || 'null'); return r && r.id ? r : null; } catch (e) { return null; } };
// Sign out on this device: forget the student and their unfinished answers here (results stay with the teacher).
KATZ.signOut = function () {
  try { ['katz-reg', 'katz-tok', 'katz-done-english', 'katz-done-maths'].concat(Object.values(KATZ.TESTS).map(t => t.save)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
};

// Signed-in session (30 days) from the account login.
KATZ.token = function () { try { return localStorage.getItem('katz-tok') || ''; } catch (e) { return ''; } };
KATZ.saveSession = function (j) {
  try {
    if (j.token) localStorage.setItem('katz-tok', j.token);
    if (j.reg) { const old = KATZ.me() || {}; localStorage.setItem('katz-reg', JSON.stringify(Object.assign(old.id === j.reg.id ? old : {}, j.reg))); }
  } catch (e) {}
};
// Show/hide buttons for password boxes: <button type="button" data-show="id">.
KATZ.pwToggles = function (root) {
  (root || document).querySelectorAll('[data-show]').forEach(b => b.onclick = () => {
    const i = document.getElementById(b.dataset.show), on = i.type === 'password';
    i.type = on ? 'text' : 'password'; b.textContent = on ? 'ซ่อน' : 'แสดง'; b.setAttribute('aria-pressed', on);
  });
};
