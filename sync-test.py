"""Copy the placement test (owned by the test thread) into the website and
wire it to the Google Sheet. Run after every test update:
    python3 sync-test.py"""
import pathlib, re, sys
here = pathlib.Path(__file__).resolve().parent
# python3 sync-test.py         -> English test into test/
# python3 sync-test.py maths   -> Maths test (newest .html in placement-test-maths/) into maths-test/
maths = len(sys.argv) > 1 and sys.argv[1] == 'maths'
if maths:
    src = max((here.parent / 'placement-test-maths').glob('*.html'), key=lambda p: p.stat().st_mtime)
else:
    src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here.parent / 'placement-test' / 'katz-level-check-interactive.html'
html = src.read_text(encoding='utf-8')
hook = '<script src="../assets/site.js"></script>\n<script src="../assets/test-hook.js"></script>\n<script src="../assets/subject-switch.js"></script>\n'
i = html.find('<script')
if i < 0: sys.exit('no <script> in test')
html = html[:i] + hook + html[i:]
html = html.replace('<head>', '<head>\n<link rel="icon" href="../assets/logo.png">', 1)
out = here / ('maths-test' if maths else 'test') / 'index.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding='utf-8')
print('synced', src, '->', out, len(html), 'bytes; hook used by test:', 'KATZ_SUBMIT' in html)
