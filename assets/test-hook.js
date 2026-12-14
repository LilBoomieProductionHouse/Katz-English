// Loaded before the placement test on the website. The test calls
// window.KATZ_SUBMIT(result) when a student finishes; we add the
// registration and send it to the teacher's private Google Sheet.
(function () {
  const qs = new URLSearchParams(location.search);
  let reg = {};
  try { reg = JSON.parse(localStorage.getItem('katz-reg') || '{}'); } catch (e) {}
  if (qs.get('rid') && reg.id !== qs.get('rid')) reg = {id: qs.get('rid'), name: qs.get('name'), nick: qs.get('nick'), grade: qs.get('grade'), goal: qs.get('goal'), email: qs.get('email')};
  // No registration: send the student to sign up first (consent is required).
  if (!reg.id) { location.replace('../test.html'); return; }
  window.KATZ_SUBMIT = async function (result) {
    const data = Object.assign({}, result, {rid: reg.id, reg});
    for (let i = 0; i < 3; i++) {
      try { await KATZ.send('result', data); return true; }
      catch (e) { if (e.message === 'not-configured') return false; await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
    }
    return false;
  };
})();
