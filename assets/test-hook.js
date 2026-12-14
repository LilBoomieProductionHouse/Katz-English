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
