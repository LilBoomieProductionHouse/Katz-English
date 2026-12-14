// Top bar on each placement test: shows which subject the student is in and
// lets them switch to the other test at any time. Each test saves its own
// progress on this device, so switching never loses answers.
(function () {
  if (!window.KATZ || !KATZ.TESTS) return;
  const here = location.pathname.indexOf('/maths-test/') >= 0 ? 'maths' : 'english';
  const word = {done: 'เสร็จแล้ว ✓', saved: 'บันทึกไว้ ทำต่อได้', new: 'ยังไม่เริ่ม', soon: 'เร็ว ๆ นี้'};
  function build() {
    if (document.getElementById('katz-sw')) return;
    const bar = document.createElement('div');
    bar.id = 'katz-sw';
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', 'สลับวิชา · Switch subject');
    const css = document.createElement('style');
    css.textContent = '#katz-sw{all:initial;position:relative;z-index:50;display:flex;align-items:center;gap:6px;justify-content:center;padding:6px 8px 4px;background:#FDF7EC;border-bottom:2px solid #E3D8EE;font:600 14px/1.25 Prompt,"Noto Sans Thai",Tahoma,sans-serif;flex-wrap:wrap}' +
      '#katz-sw .ksw-t{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;flex:1 1 0;max-width:220px;min-height:44px;padding:2px 8px;border-radius:12px;border:2px solid currentColor;text-decoration:none;box-sizing:border-box;font:inherit;text-align:center}' +
      '#katz-sw .ksw-t small{font-weight:400;font-size:12px;opacity:.9}' +
      '#katz-sw .ksw-home{color:#5E4E73;text-decoration:none;padding:0 4px;font:inherit}' +
      '#katz-sw .ksw-t[aria-current]{color:#fff!important}' +
      '#katz-sw .ksw-soon{opacity:.55}' +
      '#katz-sw .ksw-note{flex-basis:100%;text-align:center;font:400 12px/1.3 Prompt,"Noto Sans Thai",Tahoma,sans-serif;color:#5E4E73;margin:0}';
    document.head.appendChild(css);
    let h = '<a class="ksw-home" href="../index.html" aria-label="กลับหน้าเว็บไซต์">← Katz</a>';
    ['english', 'maths'].forEach(s => {
      const t = KATZ.TESTS[s], st = KATZ.testState(s), cur = s === here;
      const style = cur ? `background:${t.color};border-color:${t.color}` : `color:${t.color}`;
      const inner = `${cur ? '✓ ' : ''}${t.label} · ${t.en}<small>${cur ? 'กำลังทำ · ' + t.tutor : word[st]}</small>`;
      if (cur) h += `<span class="ksw-t" aria-current="page" style="${style}">${inner}</span>`;
      else if (st === 'soon') h += `<span class="ksw-t ksw-soon" style="${style}" title="Coming soon">${inner}</span>`;
      else h += `<a class="ksw-t" href="../${t.path}" style="${style}">${inner}</a>`;
    });
    const me = KATZ.me && KATZ.me();
    h += '<p class="ksw-note">คำตอบบันทึกอัตโนมัติ สลับวิชาได้ตลอด ไม่หาย' + (me ? ' · รหัสนักเรียน <b>' + String(me.id).replace(/[^A-Z0-9]/gi, '') + '</b> · <a href="../my.html" style="color:inherit">หน้าของฉัน</a>' : '') + '</p>';
    bar.innerHTML = h;
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
