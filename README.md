# Katz × Korat English website

Static site served by GitHub Pages: home and course page, enrolment form, free placement test with PDPA consent, privacy notice.

- Form and test results go to the teacher's private Google Sheet through `apps-script/Code.gs` (see `SETUP.md`).
- The placement test lives in its own source (`placement-test/katz-level-check-interactive.html` in the project files). After updating it, run `python3 sync-test.py <path-to-test.html>` and commit `test/index.html`.
- No student data is stored in this repository.
