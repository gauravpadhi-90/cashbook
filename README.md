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

Firebase project (Firestore + email/password sign-in with one shared account), protected by `firestore.rules` (the live copy has the shared login's email in place of `replace-with-cashbook-email`; it is kept out of this public repo).
Until `src/config.js` has the Firebase settings, the app runs in trial mode and keeps data only in the browser.
On Apple devices (Safari, and every iPhone browser, which runs on Safari's engine) Firestore uses long polling: Safari 26.4 and later can hold Firebase's replies for up to 30 seconds otherwise (firebase-js-sdk issue 9789). Changes show at once and save in the background; the salary Sheet shows how many boxes are still uploading.
In trial mode, `localStorage` keys `cashbook-test-delay` (milliseconds) and `cashbook-test-fail` make saving slow or refused, for the browser tests.

```
books/{jacquard|viscose}                settings: { openingBalance, startDate }
books/{unit}/entries/{id}               { date, type: in|out, amount, category, note, by, addedAt, photo?, transferId?, twinUnit?, twinId?, deleted? }
books/{unit}/days/{YYYY-MM-DD}          the day's locked count (counts, coins, counted, expected, difference, noExpense, by, countedAt; later: reason, fixEntryId)
books/{unit}/log/{id}                   change history, newest first (action, before, after, by, at)
books/{unit}/photos/{entryId}           bill photo, shrunk on the phone (data URL under ~600 KB)
```

## Setting it up

1. Create the Firebase project, add a Web app, and paste its settings into `src/config.js`.
2. Turn on **Authentication › Email/Password** and add ONE user (the shared login).
3. Create the Firestore database, then paste `firestore.rules` into its Rules tab, after replacing `REPLACE-WITH-CASHBOOK-EMAIL` with that user's email.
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
- **More** (owner): workers (with job card PINs) and the office master PIN, designs and rates, machines and the design on each from a date, machine groups (for the office views), supervisor logins, history.
- **Supervisors** sign in with their own login and can enter meters, incentive and attendance, and change a machine's design from a date (they see design names, not rates).
- **Job card**: one link for all workers; each types his 4-digit PIN to see his 15 days as a grid (dates down, his machines across, totals) and his total pay once it is paid. Production only: no incentive meters, and a box typed 18+6 shows as 24. **Office** on the PIN pad takes the 6-digit master PIN and opens four views of every card put together, for 15 days or a whole month: Workers (anyone's card, with each half's pay), Machines (one machine: dates down, its workers across), Machine groups (a group: its machines across, group total) and Daily total (a bar chart of meters per day and the list). Production only.

Data: `salary/jacquard` (supervisor emails, design names) with `workers`, `machines`, `days` (shared with supervisors), `workerPay`, `designs`, `advances`, `pays`, `log` (owner only), and `cards` / `cardPay` (read by a SHA-256 of the PIN). A job card day is `{ m: [{ n: machine, v: meters }], att }`; the office list is `cards/{SHA-256 of the master PIN}` `{ office: true, workers: [{ name, kind, active, cardId, payId }], groups: [{ name, machines: [names] }] }` (groups are kept in `salary/jacquard.machineGroups` and copied there by the owner's app), and the master PIN itself is in `workerPay/_master` (owner only). Firestore stores no list inside a list, so the store tests build every save as a real Firestore write batch (never sent) to catch data it would refuse.
