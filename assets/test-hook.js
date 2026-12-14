// Loaded before each placement test on the website (English in test/,
// Maths in maths-test/). The test calls window.KATZ_SUBMIT(result) when a
// student finishes; we add the registration and send it to the teacher's
// private Google Sheet. One registration ('katz-reg') covers both tests.
(function () {
  const subject = location.pathname.indexOf('/maths-test/') >= 0 ? 'maths' : 'english';
  const qs = new URLSearchParams(location.search);
  let reg = {};
  try { reg = JSON.parse(localStorage.getItem('katz-reg') || '{}'); } catch (e) {}
  if (qs.get('rid') && reg.id !== qs.get('rid')) reg = {id: qs.get('rid'), name: qs.get('name'), nick: qs.get('nick'), grade: qs.get('grade'), goal: qs.get('goal'), email: qs.get('email')};
  // No registration: send the student to sign up first (consent is required).
  if (!reg.id) { location.replace('../test.html?s=' + subject); return; }
  // Live progress: every saved answer reaches the teacher's "In progress" tab
  // (throttled), so unfinished attempts are visible too.
  const saveKey = KATZ.TESTS[subject].save;
  let lastSent = '', lastAt = 0, lastCount = -1;
  function snapshot(force) {
    let raw = '';
    try { raw = localStorage.getItem(saveKey) || ''; } catch (e) { return; }
    if (!raw || raw === lastSent) return;
    let st = {}; try { st = JSON.parse(raw); } catch (e) {}
    const ans = st.ans || st.answers || {};
    const count = Array.isArray(ans) ? ans.filter(x => x !== null && x !== undefined).length : Object.keys(ans).length;
    const now = Date.now();
    if (!force && count === lastCount && now - lastAt < 60000) return;
    if (!force && now - lastAt < 15000 && count - lastCount < 3) return;
    lastSent = raw; lastAt = now; lastCount = count;
    const body = JSON.stringify({type: 'progress', sentAt: new Date().toISOString(), rid: reg.id, subject, reg,
      name: reg.name, nick: reg.nick, phone: reg.phone, grade: reg.grade, answered: count,
      position: [st.phase, st.pos, st.stage, st.mode].filter(x => x !== undefined && x !== '').join(' · '),
      startedAt: st.startedAt || '', state: raw.slice(0, 20000)});
    try { fetch(KATZ.ENDPOINT, {method: 'POST', mode: 'no-cors', keepalive: body.length < 60000, headers: {'Content-Type': 'text/plain;charset=utf-8'}, body}).catch(() => {}); } catch (e) {}
  }
  setInterval(() => snapshot(false), 10000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') snapshot(true); });
  addEventListener('pagehide', () => snapshot(true));

  window.KATZ_SUBMIT = async function (result) {
    const data = Object.assign({}, result, {rid: reg.id, reg, subject});
    for (let i = 0; i < 3; i++) {
      try {
        await KATZ.send(subject === 'maths' ? 'mathsResult' : 'result', data);
        try { localStorage.setItem(KATZ.TESTS[subject].done, '1'); } catch (e) {}
        return true;
      } catch (e) { if (e.message === 'not-configured') return false; await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
    }
    return false;
  };
})();
