# Rep-eters

A phone-first workout logger. Load your coach's programme once per 12-week block, then log each set against last week's numbers, with a per-set rest timer.

- One exercise per screen, with the coach's sets, rep range, tempo and notes
- Last week's weight × reps next to this week's boxes (empty boxes copy last week when you tick)
- Rest timer starts when you tick a set; adjust each set's rest with − / +, and the running timer with −15s / +15s
- "Workout" button shows the whole day and what's done
- History for the block on every exercise
- Separate email + password accounts; each person only sees their own data
- Export a JSON backup any time

Try it without any setup: open `index.html?demo` (data stays in that browser only).

---

## Setup (about 20 minutes, free)

### 1. Supabase (logins + database)

1. Create a free account at supabase.com and click **New project**. Pick a region near you (e.g. London) and save the database password somewhere safe.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**. You should see "Success".
3. Open **Project Settings → API** and copy:
   - **Project URL**
   - **anon public** key (NOT the `service_role` key)

### 2. Put your keys in `config.js`

```js
window.APP_CONFIG = {
  appName: 'Rep-eters',
  supabaseUrl: 'https://abcd1234.supabase.co',
  supabaseAnonKey: 'eyJ...'
};
```

The anon key is designed to be public. Your data is protected by the row-level security rules in `schema.sql`. Never put the `service_role` key anywhere in this repo.

### 3. GitHub (code + hosting)

1. Create a new **public** repository and upload every file in this folder, keeping the `.github` and `supabase` folders.
2. Go to **Settings → Pages**. Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute or two the site is live at `https://<your-username>.github.io/<repo-name>/`.

### 4. Tell Supabase where the app lives

In Supabase, **Authentication → URL Configuration**:

- **Site URL**: your GitHub Pages address from step 3
- **Redirect URLs**: add the same address

This makes the confirmation and password-reset emails link back to your app.

### 5. Keep the free project awake

Free Supabase projects pause after about a week without activity. The included GitHub Action pings it daily.

1. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Add:
   - `SUPABASE_URL` = your Project URL
   - `SUPABASE_ANON_KEY` = your anon public key
2. Go to **Actions → Keep Supabase awake → Run workflow** once to check it goes green.

On the 1st of each month it also commits a tiny `.keepalive` file, because GitHub switches off scheduled jobs in repos with no activity for 60 days.

### 6. On your phone

Open the site, create your account, confirm the email, then **Share → Add to Home Screen** (iPhone) or **⋮ → Add to Home screen** (Android). It then opens full screen like an app.

---

## Setting up a programme

Menu (top-left ☰ button) → **New programme…** gives three options:

- **Build it yourself:** add days and exercises in the app. The exercise box suggests popular exercises as you type, or type any name. Use **Superset with above** to pair exercises (B1, B2).
- **Paste from AI:** see below.
- **Upload a spreadsheet:** a CSV or Excel file with the columns `day, code, exercise, sets, reps, tempo, rest, note`. Download the template from that screen.

Menu → **Edit this programme** changes the current programme in place: rename, add, remove or reorder exercises and days. Your history is kept, except for exercises you remove (the app warns you first).

## Loading a new block from AI (every 12 weeks)

1. Home → **Load a new 12-week block** → **Copy AI prompt**.
2. Paste the prompt into Claude or ChatGPT, then paste (or screenshot) your programme from TrueCoach underneath.
3. Copy the AI's answer back into the app and tap **Read programme**.
4. Check every exercise (code, name, sets, reps, tempo, rest, note; remove any line with ×), then **Save block** and confirm.

Old blocks and their logs are kept. For an exercise with the same name, the new block shows your numbers from the last block as "last time".

### Programme format

```
BLOCK: Block 2
DAY: Day 1 - Lower
SECTION: Strength
A1 | Back squat | 4 | 4-6 | 3-1-1-0 | 3:00,3:00,3:00,4:00 | Top sets at RPE 8
SECTION: Superset
B1 | Romanian deadlift | 3 | 8-10 | 3-0-1-0 | 0:30 | Straight into B2
B2 | Walking lunge | 3 | 10/leg | | 2:00 |
```

Fields: `code | name | sets | reps | tempo | rest | note`. Exercises that share a letter (B1, B2) are a superset: done back to back in rounds, with the rest after the last one (give B1 a rest of `0:00`). Blank rest means 2:00. Rest is one value for every set or one per set, separated by commas (`3:00`, `90s`, `2 min` all work).

---

## Sharing workouts with friends

One-time setup: in Supabase, open **SQL Editor → New query**, paste all of `supabase/social.sql`, and click **Run**. Until then the app works as before, without the Shared tab.

- **Shared tab:** choose a username the first time. Friends send workouts to that username.
- **Send:** Shared tab (or Menu) → **Send a workout to a friend** → pick the whole programme or one day → type their username → **Send**.
- **Receive:** a sent workout appears under **Sent to you**. **Add to my programme** adds a single day to your current programme; a whole programme opens as a new programme to review and save.
- Friends only ever get a copy of the exercises, sets, reps and rest. They never see your weights, logs or history.

## Works with no signal

- Open the app once with signal (and add it to your home screen). After that it opens with no internet at all.
- Your programme, history and last numbers are kept on the phone, so everything shows offline.
- Anything you log offline (sets, weights, notes, RPE) is saved on the phone straight away and synced automatically when you're back online. A bar shows how many changes are waiting.
- Sign out is blocked while changes are waiting, so nothing gets lost.

## Exercise types, notes and dates

- Each exercise has a type, set in **Edit this programme**: weight x reps, reps only (bodyweight), time in seconds, or tick when done (good for warm-ups).
- Under the sets you can pick how hard it felt (RPE 6-10) and add a short note. Both show in that exercise's history.
- History and Progress show the date each week was done.

## Backups and deleting your account

- **Account → Export my data** downloads a backup file. **Restore from a backup file** adds a backup back in.
- **Account → Delete my account** permanently removes your account and everything in it.

One-time setup for these: run `supabase/update-2.sql` in the Supabase SQL Editor (safe to run more than once).

## How weeks work

Weeks follow your sessions, not the calendar. A week moves on only when every workout in it has been started, so if you miss a week you repeat it. To move on anyway, use Menu → Move on to the next week.

## Backups

Home → **Export my data** downloads everything as a JSON file. Doing this once a month is cheap insurance.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The app (no build step) |
| `config.js` | Your Supabase URL and anon key |
| `supabase/schema.sql` | Database tables and privacy rules |
| `supabase/social.sql` | Usernames and shared workouts (run once to turn on sharing) |
| `supabase/update-2.sql` | Exercise types, notes/RPE and account deletion (run once) |
| `.github/workflows/keepalive.yml` | Daily ping so the free database doesn't pause |
| `sw.js`, `manifest.webmanifest`, `icon*` | Home-screen app support |
