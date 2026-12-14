# Katz English website: setup (about 5 minutes)

## 1. GitHub (where the website lives)
1. Go to https://github.com/new
2. Repository name: `katz-english`. Choose **Public** (the site is public; student data never goes in it). Leave everything else empty. Click **Create repository**.
3. Give Claude access to it: https://github.com/apps/claude/installations/select_target → your account → add `katz-english`.
4. Tell Claude "repo is ready". Claude uploads the site and turns on GitHub Pages.
   The site will be at **https://lilboomieproductionhouse.github.io/katz-english/** (your own domain can replace this later).

## 2. Google Sheet (your private teacher dashboard)
1. Go to https://sheets.new and name the sheet **Katz English Records**.
2. Menu **Extensions → Apps Script**. Delete what is there and paste everything from `apps-script/Code.gs`. Click Save.
3. In the function list at the top choose **setup**, click **Run**, then **Review permissions** → your account → Advanced → Go to project → Allow.
   (It asks to edit this sheet and send email as you: that is how results reach your inbox.)
4. Click **Deploy → New deployment** → gear icon → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   Click **Deploy** and copy the **Web app URL** (ends in `/exec`).
5. Paste that URL to Claude. Claude puts it in `assets/site.js` and republishes.

After that, every sign-up, test result (with the student's writing) and enrolment:
- appears as a new row in the sheet (tabs Registrations, Results, Enrolments), and
- arrives in your Gmail as an email.

Only you can open the sheet. Do not share it publicly.
