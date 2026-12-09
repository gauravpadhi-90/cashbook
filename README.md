# Cashbook

Daily cashbook for two units: **Jacquard Saree** (maroon and gold) and **Viscose RFD** (teal). One shared login. Opens on the unit used last. Works on an iPhone as a home-screen app.

## What it does

- **Book**: cash in, cash out and transfers between the two units, per day (amount, category, note, bill photo). Each entry shows the time it was added (server time) and who added it (each phone picks its name once; one shared login). Add, edit or delete any entry, also for earlier days; closing balances recalculate. Deleted entries go to a bin and can be restored. Search finds any entry by category, note, name or amount.
- **Typo guards**: the amount shows in words (lakh, crore) while typing, and a warning appears when the book would go below zero.
- **Count**: every day, enter how many notes of each kind (500, 200, 100, 50, 20, 10) and the coins. The app shows the cash counted, the book balance and the difference.
  - Only **today** can be counted, live. Past days cannot be counted later. The safety rules check the server's India date, so changing the phone clock does not help.
  - A saved count is locked. A difference can be explained: write the reason and add one "Cash short" / "Cash extra" entry, so the next day starts clean.
  - If a day has no cash expense, "No expense today" must be confirmed before saving.
- **Habit**: current streak, best streak, matched days, and a month calendar (matched, counted with difference, missed).
- **Report**: month totals, cash in and out by category, day by day; **Download Excel** (Summary, Entries and Daily sheets) through the iPhone share sheet.
- **More**: this phone's name, change history (every add, edit, delete, count and fix; it can't be changed), the bin, opening cash and start date for each unit.

## Data

Firebase project (Firestore + email/password sign-in), protected by `firestore.rules` (the live copy has the master login's email in place of `replace-with-your-email` and the shared login's in place of `replace-with-cashbook-email`; they are kept out of this public repo, and the apps fill them in when the rules are copied). See **Logins** below for who may do what.
Until `src/config.js` has the Firebase settings, the app runs in trial mode and keeps data only in the browser.
On Apple devices (Safari, and every iPhone browser, which runs on Safari's engine) Firestore uses long polling: Safari 26.4 and later can hold Firebase's replies for up to 30 seconds otherwise (firebase-js-sdk issue 9789). Changes show at once and save in the background; the salary Sheet shows how many boxes are still uploading.
In trial mode, `localStorage` keys `cashbook-test-delay` (milliseconds) and `cashbook-test-fail` make saving slow or refused, for the browser tests.

```
books/{jacquard|viscose}                settings: { openingBalance, startDate } (set once, never changed), categories, logins: { shared, me } (jacquard)
access/{email}                          a login's ticks: { email, name, areas: { area: [see, add, edit, delete] }, removed?, by, at }
books/{unit}/entries/{id}               { date, type: in|out, amount, category, note, by, addedAt, photo?, transferId?, twinUnit?, twinId?, deleted? }
books/{unit}/days/{YYYY-MM-DD}          the day's locked count (counts, coins, counted, expected, difference, noExpense, by, countedAt; later: reason, fixEntryId)
books/{unit}/log/{id}                   change history, newest first (action, before, after, by, at)
books/{unit}/photos/{entryId}           bill photo, shrunk on the phone (data URL under ~600 KB)
```

## Setting it up

1. Create the Firebase project, add a Web app, and paste its settings into `src/config.js`.
2. Turn on **Authentication › Email/Password** and add ONE user (the shared login).
3. Create the Firestore database, then paste `firestore.rules` into its Rules tab, after replacing `replace-with-cashbook-email` with that user's email. Later, P&L › Setup › Logins makes your own (master) login and copies the rules with both emails filled in.
4. Push to `main`. GitHub Actions builds the site; in the repo's **Settings › Pages** pick the `gh-pages` branch.
5. On the iPhone open the site in Safari › Share › Add to Home Screen.

## Building

`npm install`, `npm test`, `npm run dev`, `npm run build` (site in `dist/`). `VITE_LOCAL=1 npx vite build --outDir dist-local` makes a trial copy that keeps data in the browser.
The repo must be named `cashbook` (the site address and `vite.config.js` base depend on it).

## Salary app (`/salary/`) and job cards (`/salary/card/`)

A second app for the jacquard unit's pay, on the same Firebase project and login as the cashbook.

- **Sheet**: laid out like the folding register. One page per machine (flip with ‹ ›): dates down the side (1–15, total, 16 to the month's end, total), the machine's workers across the top (carried over from last month), **＋ Add** for a badli or an incentive column (paid at this machine's design rate, not counted in production). A Design column shows the design from the date it changes; the owner or the supervisor can change it. Tap a box and type on the app's own number pad: 18+6 (a taka cut in the shift) shows as 18+6 and counts 24. Next ↓ / Next → move on; after the last worker, the next machine. Each box saves on its own (only that box is written) and updates the worker's job card. Also a Staff attendance page (P / H / A) and an All machines production page. Excel of the whole month.
- **Pay** (owner): every 15 days; meters × the design rate on that machine that day, daily wage × days, or half the monthly salary with an option to cut absent days; upad cut; pay in cash (adds a Wages or Salary entry to the jacquard cashbook) or by bank. Excel.
- **Upad** (owner): advances, cash ones also go into the cashbook; the balance is cut from later pays.
- **More**: workers (with job card PINs and the office master PIN for Salary · pay), designs and rates (pay), machines and the design on each from a date, machine groups (for the office views), history. Each by the login's ticks; logins themselves are made in the P&L (Setup › Logins).
- **Supervisors** sign in with their own login and can enter meters, incentive and attendance, and change a machine's design from a date (they see design names, not rates). On the sheet, filling an empty box needs Add, changing one Edit, emptying one Delete.
- **Job card**: one link for all workers; each types his 4-digit PIN to see his 15 days as a grid (dates down, his machines across, totals) and his total pay once it is paid. Production only: no incentive meters, and a box typed 18+6 shows as 24. **Office** on the PIN pad takes the 6-digit master PIN and opens four views of every card put together, for 15 days or a whole month: Workers (anyone's card, with each half's pay), Machines (one machine: dates down, its workers across), Machine groups (a group: its machines across, group total) and Daily total (a bar chart of meters per day and the list). Production only.

- **Meter** (its own tab): the supervisor types the DGVCL meter reading every morning under that day's date (no +, up to 7 digits; a reading lower than the one before is flagged). Used = the next morning's reading minus this one. Saved on the day as `days/{date}.reading`; it feeds the P&L app's electricity. Its Excel is the month's readings.
- **Beams** (its own tab, the Beams tick): each machine's beams and where they stand (running: date passed and meters woven since, from the Sheet; finished: waiting for passing), **＋ New passing** (machine, date, passing worker; all the machine's beams come ticked since they are mostly passed the same day, untick one to pass it another day; for each beam its beam no., meters, colour and a photo of the beam card), each month's passings with Excel, Beam finished reports to check, and 🔔 notifications on this phone. A beam card photo is shrunk on the phone to about 1600 px (usually 150–350 KB) and kept in Google Drive (below); with no internet it waits on the phone (`src/lib/waiting.js`) and goes up later.
- **Beam qualities** (More, workers & machines): each has a pattern (yarn and ends, e.g. 40 kota 1,800 · Zari 3,200 · 40 kota 2,600 = 7,600 ends) and its colours. Each machine has its own beams (More › Machines › Beams on this machine), each fixed to a beam quality; that list decides how many beams it has. A passing copies the beam quality's ends and pattern, so later changes don't alter old passings.
- **Beam finished**: any worker taps it on his job card (his PIN is remembered on his phone) for any loom. The report pops up in the Production app (and comes as a phone notification); someone with Beams › Edit checks the loom and taps Yes (marks the beam finished on the report's date) or Not yet.
- **Passing pay** (pay side): a worker of kind *Per beam (passing)* is paid once a month, with the 16th to the month's end: every beam he passed that month at **More › Passing charges** (a charge per beam for each ends count, from a date). The P&L counts each passing as a cost on its date and on its loom.
- **Supervisors see nothing about money**: their tabs are Sheet, Meter, Beams and More (this phone's name only); no rates, pay, upad, passing charges, job card link, history, or links to the P&L or the cashbook, and the app calls itself Production.
- **Production link** (`/production/`, home-screen name Production): the supervisor's own link to the same app, always in that money-free view, whoever signs in.

Data: `salary/jacquard` (supervisor emails, design names) with `workers`, `machines`, `days` (shared with supervisors), `workerPay`, `designs`, `advances`, `pays`, `log` (owner only), and `cards` / `cardPay` (read by a SHA-256 of the PIN). A job card day is `{ m: [{ n: machine, v: meters }], att }`; the office list is `cards/{SHA-256 of the master PIN}` `{ office: true, workers: [{ name, kind, active, cardId, payId }], groups: [{ name, machines: [names] }] }` (groups are kept in `salary/jacquard.machineGroups` and copied there by the owner's app), and the master PIN itself is in `workerPay/_master` (owner only). Beams: `beamQualities/{id}` `{ name, pattern: [{ yarn, ends }], colours, active }`, `machines/{id}.beams` (beam quality ids, Beam 1 first), `beams/{id}` (one per beam passed: `{ machineId, machineName, slot, qualityId, qualityName, ends, pattern, colour, beamNo, meters, date, passerId, passerName, email, by, at, photo: { state, id, size }, finished: { date, by, reportId, sentBy } }`), `beamReports/{id}` (from the job cards: `{ machineId, machineName, slots, card, worker, state: new | yes | no }`), the passing charges in `workerPay/_beamRates` `{ rates: [{ ends, from, amount }] }`, and the machine list the job cards read in `cards/{SHA-256 of "cashbook-machines"}` `{ machines: [{ id, name, beams }], drive }`. Firestore stores no list inside a list, so the store tests build every save as a real Firestore write batch (never sent) to catch data it would refuse.

## Logins (P&L › Setup › Logins)

- **The master login** (your own) sees and changes everything, and is the only one that opens Logins and the personal and trading accounts. Its email is in the rules (`replace-with-your-email`) and in `books/jacquard.logins.me`.
- **Every other login** gets, per area, the ticks the master sets: **See, Add, Edit, Delete** (Add, Edit or Delete bring See). Areas: Cashbook · Jacquard, Cashbook · Viscose, Bank · Jacquard, Bank · Viscose, Salary · daily sheet (and the Production link), Salary · workers & machines, Salary · beams (passing, card photos, checking Beam finished; no money), Salary · pay, P&L & loans (seeing the P&L also reads the jacquard cashbook, passbook and salaries it is worked out from). Kept in `access/{email}`; logic in `src/lib/access.js`, store in `src/store/accessActions.js`, the page in `src/pnl/Logins.jsx`, `useAccess` in `src/app/useAccess.js`.
- **Firebase checks the same ticks** on every read and write (`firestore.rules`): areas always; Add, Edit and Delete separately where data is stored one by one (cashbook entries, counts and the bin; uploads; workers and machines; P&L documents; pay and upad). In maps inside one document (the day sheet's boxes, a passbook month's rows, the P&L's lists) the apps keep Add, Edit and Delete apart and the rules check the area.
- **Before the logins page**: until the master saves a login's ticks, the shared login keeps everything (but not Logins or personal) and supervisors listed on `salary/jacquard` keep the daily sheet. When the new rules are live, opening Logins brings them in with exactly that. A removed login keeps its document with no ticks, so nothing comes back; its Firebase account stays but opens nothing. A password can't be changed from the app: remove the login and make a new one.
- **Tests**: `tests/access.test.js`; the rules themselves run in the Firestore emulator on GitHub (`tests/rules/`, workflow *Check the safety rules*). In trial mode, `?as=<email>` tries an app as a login made in the trial's Logins page.

## Google Drive (P&L › Setup › Google Drive, the master only)

Beam card photos and bank statement files are kept in another Gmail's Google Drive, in a folder called **Tashi files**, through a small Google Apps Script in that Gmail (`drive-script/Code.gs` and `drive-script/appsscript.json`; the app's **Copy script** fills in the Firebase project and the app's address). It runs as that Gmail, as a web app anyone may call: every request carries the person's Firebase login, and the script asks Firebase (REST, with that login) for the record the file belongs to, so the safety rules decide. Keeping a file needs the record marked *sending* by that same login first (only a login allowed to change the record can), opening needs See, binning only works once the record is gone or points to another file, and the script only touches files it made for that record. It also sends the Beam finished phone notifications through Firebase Cloud Messaging: each phone that turns them on (Beams › ⋯ › Notifications) registers with the script, which needs that Gmail to be an Owner of the Firebase project; a report from a job card makes it send one notification, once. iPhones get them only from the Home Screen app. The link is kept in `settings/drive` (every login reads it, the master sets it). Tests: `tests/drivescript.test.js` runs the script in Node with stand-ins for Google's services.

## Bank tab (Cashbook › Bank)

The passbook of every bank account and credit card, filled only from uploaded statements and card bills; nothing is typed by hand.

- **Accounts** in three groups: Jacquard, Viscose, and Personal & trading. Personal and trading open only with the master login; Jacquard and Viscose follow each login's Bank ticks (Upload needs Add, names and categories Edit, undoing an upload Delete), by the Firebase rules.
- **Upload** (＋): old Excel (.xls), Excel (.xlsx), Excel 2003 XML, HTML saved as .xls, CSV and PDF, all read on the phone (`src/lib/sheetread.js`, `src/lib/pdfread.js` with pdf.js loaded only for PDFs). A PDF with a password asks once and can be remembered on that phone (never sent anywhere). Screenshots aren't read yet.
- The reader (`src/lib/statement.js`) finds the transactions table by its headers, the bank, the account or card number (last four digits), and a card bill's total, minimum and due date; joins wrapped remarks; puts rows oldest first (fixing a day's order from the running balance); checks every balance and whether the statement carries on from the last saved row; and gives each row an id from its date, money and balance (or remark text for card bills), so the same statement as Excel or PDF is never saved twice.
- **Names**: a remark's steady words (reference numbers left out) → a party, named once and remembered, also across mid-word wraps; names from the old software's `name_mapping.json` can be brought in. **Categories**: money out, money in, and moves (cash, own accounts, Jacquard ↔ Viscose, card payments, trading); per party or per row; plain guesses (cash, interest, charges, EMIs) show with a "?".
- **Statement files**: the file itself (up to 10 MB) is kept in Google Drive (above) under Statements › group › account; ⋯ › **Statements and uploads** gets it back (📄, to open, share or save), and so does a passbook row (**Get the statement**, from its upload). **＋ Keep a file** keeps any other paper with an account (contract notes, ledgers, loan letters) without reading rows. Undoing an upload (or removing a kept file) bins its file. A statement uploaded before files were kept: upload it again; no rows are doubled.
- **Passbook** per account and month: opening, in, out, closing, filters, search, Excel download; uploads can be undone. Cash withdrawals and deposits are matched with the cash book's Bank withdrawal / Bank deposit entries.
- **Links into the P&L**: jacquard bank payments count as a cost by category (P&L › Setup › Bank categories; salary, wages, electricity, rent, loans, purchases, tax and personal start off); a party can be linked to a loan, so the Loans tab marks each EMI as seen in the bank or warns; an OD account linked to a CC/OD loan gives its amount used and each month's interest (an interest debit in the first five days of a month is for the month before).

Data: `bank/{jacquard|viscose|personal}` (accounts, names, parties, cats), `…/months/{acct}_{YYYY-MM}` (rows), `…/uploads/{id}` (with `drive: { state: waiting | sending | kept, id, size }` for its file; `kind: 'file'` for a kept file with no rows), `…/log/{id}`. Logic in `src/lib/statement.js`, `src/lib/passbook.js`, `src/lib/bankmatch.js`, store in `src/store/bankActions.js`; tests in `tests/statement.test.js` and `tests/bank.test.js` (made-up statements in `tests/fixtures/`, made by `make_fixtures.py`).

## P&L app (`/pnl/`)

The jacquard unit's daily profit and loss, for the owner login only. Nothing is typed in it day to day: it is worked out from the Salary app, the Cashbook and its own settings.

- **Earning** = meters woven on each machine × the price per meter of the design on it that day (Setup › Prices, from a date). Incentive meters are not production.
- **Costs**, each under a heading:
  - **Meter wages**: meters × the design's wage rate, incentive included (as the Pay tab works them out).
  - **Fixed salary / Daily salary**: the Salary app's monthly staff (salary ÷ days in the month; nothing on a day marked A, half for H; someone whose marks start later counts from his first day; staff switched off count up to their last marked day) and daily staff (wage × P = 1, H = ½), plus the items of the expense list under those headings.
  - **Expense list** (Setup): items under headings (Fixed salary, Daily salary, Fixed expenses, EMI, or new ones), each Monthly (÷ days in the month), Daily (on days the looms run), Per meter (× meters woven) or Yearly (÷ days in the year), with amounts from a date (0 stops it). EMIs count in full.
  - **Electricity**: (next morning's reading − this morning's) × ₹200 (Setup, from a date). Days between two readings share the units evenly; days after the last reading get the average of up to 7 days before it, marked as an estimate.
  - **Cash expenses**: the jacquard cashbook's cash-outs of that day by category; categories counted elsewhere (salary, wages, upad, electricity, rent, EMI, loans, bank deposits, party payments, transfers) start switched off (Setup › Cashbook categories).
  - **Paid by bank**: costs paid by bank or UPI, typed in the Day tab.
- **Loans** (counted only from the Loans tab; EMIs left in the expense list are flagged because they would count twice):
  - **EMI loans** are typed once from the balance now (balance, its date, rate, EMI, next EMI date, EMIs left). Each EMI is taken as paid on its date (auto-debit); its interest is balance × rate ÷ 1200 and the rest is principal. Entries: **Update outstanding** (the bank's balance on a date; the difference goes into this month's or last month's interest and the schedule carries on from the bank's figure), part payment, rate change (optionally a new EMI), an EMI not paid, and paid late.
  - **Credit card loans** work like EMI loans, billed on the card: the rate is typed a month or a year, as the statement shows it, and the card adds GST (18% unless typed otherwise) on each EMI's interest. The GST is kept aside with the EMI, counts with the interest in the P&L (its own line under Loan interest), and the loan shows its cost a year with GST (1.25% a month + 18% GST = 17.7% a year).
  - **CC / OD**: the amount used and each month's interest, both typed from the bank statement.
  - **Gold loans** (amount, rate, date, due date, grams) and **hand loans** (₹ per ₹100 a month or % a year): interest by the day on what is owed; payments (principal + interest) and more taken.
  - The tab shows what you owe, what to keep aside for the next 30 days, and a card per loan; tap one for its EMIs or entries. Close a loan from a date to stop it counting after that day. Today's Day page reminds you 3 days before an EMI, of an EMI not paid, and of a gold loan due within 15 days.
- **Three ways**: a switch on Day and Month shows the P&L **without loans**, **with loan interest**, or **with interest + principal**. An EMI's interest and principal are spread over the days of its month; gold and hand loan interest counts by the day and their principal on the day it is repaid; CC/OD count their month's interest only. The month card and the Month Excel give all three.
- **Day**: the result, what may make it wrong (no meters, a loom without meters, no price or wage rate, no reading, an estimate), the earning by machine and the costs by heading. **Month**: each day's profit or loss as bars (profit blue, loss red), the costs by heading, the days with a running total, Excel; a **Days | Machines** switch shows each loom's earning minus its meter wages for 1–15, 16 to the end, or the month. **Links**: the jacquard apps (Open; Share for Production and Job card), the Build and Precaution lists, Firebase, and your own links.
- Days before the start date (Setup; first day in the Salary app unless set) are not counted.

Data: `salary/jacquard/pnl` (owner only): `settings` `{ startDate, power: [{ from, amount }], categories: { name: on }, listStart, listChecked }`, `prices` `{ designs: { designId: [{ from, amount }] } }`, `expenses` `{ items: { id: { name, heading, how, history: [{ from, amount }], order } } }`, `b-<id>` `{ kind: 'bank', date, name, amount, note }`, and `l-<id>` `{ kind: 'loan', type: 'emi'|'card'|'cc'|'gold'|'hand', name, lender, …its figures (a card loan also rateUnit and gst), events: { id: { type, date|month, … } }, closed }`; your own links are in `settings.links`. Every change writes a line to `salary/jacquard/log`. The logic is in `src/lib/pnl.js` and `src/lib/loans.js` (tests in `tests/pnl.test.js` and `tests/loans.test.js`).
