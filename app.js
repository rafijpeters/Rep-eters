/* Workout Tracker: single-file app, no build step. */
(function () {
  'use strict';

  const CFG = window.APP_CONFIG || {};
  const APP_NAME = CFG.appName || 'Workout Tracker';
  const params = new URLSearchParams(location.search);
  const CONFIGURED = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && !/YOUR-/.test(CFG.supabaseUrl + CFG.supabaseAnonKey));
  const DEMO = CFG.demo === true || params.has('demo') || !CONFIGURED;

  // ---------- helpers ----------
  const $app = document.getElementById('app');
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now());
  const num = (v) => { if (v === '' || v === null || v === undefined) return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const logKey = (exId, week, n) => exId + '|' + week + '|' + n;

  // Appearance: 'auto' follows the phone; 'light' or 'dark' overrides it. Remembered per device.
  const THEME_KEY = 'rep-theme';
  function readTheme() { try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme(t) {
    const root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
  }
  function setTheme(t) { try { if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch (e) { /* not saved; still applies now */ } applyTheme(t); }
  applyTheme(readTheme());

  const ICON = {
    list: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    down: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    fwd: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
    tick: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
    clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/></svg>',
    more: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    chart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    up: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>',
    trash: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
    pencil: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></svg>',
    arrow: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
    menu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    send: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    cloud: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z"/></svg>',
    close: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    logo: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/></svg>'
  };

  // ---------- programme text parser ----------
  // Format (one item per line):
  //   BLOCK: Block 2            (optional)
  //   DAY: Day 1 - Lower        (or a line starting with "# ")
  //   SECTION: Strength         (optional, or a line starting with "## ")
  //   A1 | Back squat | 4 | 4-6 | 3-1-1-0 | 3:00,3:00,3:00,4:00 | Coach note
  //   code | name | sets | reps | tempo | rest (one value, or one per set) | note
  function parseRestOne(t) {
    t = String(t || '').trim().toLowerCase();
    if (!t) return null;
    let m;
    if ((m = t.match(/^(\d+):(\d{1,2})$/))) return +m[1] * 60 + +m[2];
    if ((m = t.match(/^(\d+(?:\.\d+)?)\s*(m|min|mins|minute|minutes)$/))) return Math.round(+m[1] * 60);
    if ((m = t.match(/^(\d+)\s*(s|sec|secs|second|seconds)$/))) return +m[1];
    if ((m = t.match(/^(\d+(?:\.\d+)?)$/))) { const n = +m[1]; return n <= 10 ? Math.round(n * 60) : Math.round(n); }
    return null;
  }
  function parseRestList(t, sets) {
    const parts = String(t || '').split(/[,;/]/).map(parseRestOne).filter((v) => v !== null);
    const out = [];
    for (let i = 0; i < sets; i++) out.push(parts.length ? (parts[i] ?? parts[parts.length - 1]) : 120);
    return out;
  }
  // Guess an exercise's type from its name and reps; it can be changed in the editor.
  function inferKind(name, reps) {
    if (/warm[\s-]?up|mobility|cool[\s-]?down/i.test(String(name))) return 'check';
    if (/\d\s*(s|sec|secs|seconds|'|"|min|mins)\b/i.test(String(reps)) || /plank|hold|carry/i.test(String(name)) && /s\b|sec/i.test(String(reps))) return 'time';
    return 'weight';
  }
  const KIND_NAMES = { weight: 'Weight × reps', reps: 'Reps only (bodyweight)', time: 'Time (seconds)', check: 'Tick when done' };
  function kindFromText(t) {
    t = String(t || '').trim().toLowerCase();
    if (/^(reps?|bodyweight|bw)/.test(t)) return 'reps';
    if (/^(time|sec|seconds|duration)/.test(t)) return 'time';
    if (/^(check|tick|done|warm)/.test(t)) return 'check';
    if (/^(weight|kg|load)/.test(t)) return 'weight';
    return null;
  }
  function parseProgramme(text) {
    const res = { name: '', days: [], warnings: [] };
    let day = null, section = '';
    const lines = String(text || '').split(/\r?\n/);
    lines.forEach((raw, i) => {
      const line = raw.trim();
      if (!line) return;
      let m;
      if ((m = line.match(/^block\s*:\s*(.+)$/i))) { res.name = m[1].trim(); return; }
      if ((m = line.match(/^(?:day\s*:\s*|#\s+)(.+)$/i)) && !line.startsWith('##')) { day = { name: m[1].trim(), exercises: [] }; res.days.push(day); section = ''; return; }
      if ((m = line.match(/^(?:section\s*:\s*|##\s+)(.+)$/i))) { section = m[1].trim(); return; }
      if (line.includes('|')) {
        const f = line.split('|').map((s) => s.trim());
        if (f.length < 4) { res.warnings.push('Line ' + (i + 1) + ': needs at least code | name | sets | reps'); return; }
        if (!day) { day = { name: 'Day 1', exercises: [] }; res.days.push(day); }
        const sets = Math.min(20, Math.max(1, parseInt(f[2], 10) || 3));
        day.exercises.push({
          code: f[0], name: f[1] || 'Exercise', sets, reps: f[3] || '', tempo: f[4] || '',
          rest_seconds: parseRestList(f[5], sets), note: f.slice(6).join(' | '), section, kind: inferKind(f[1], f[3])
        });
        return;
      }
      res.warnings.push('Line ' + (i + 1) + ' skipped: "' + line.slice(0, 40) + '"');
    });
    if (!res.name) res.name = 'Block starting ' + todayISO();
    return res;
  }

  const AI_PROMPT = `Convert my training programme below into this exact plain-text format. Output only the converted text, nothing else.

BLOCK: <a short name for this 12-week block>
DAY: <day name, e.g. Day 1 - Lower>
SECTION: <section name, e.g. Strength, Superset, Finisher>
<code> | <exercise name> | <number of sets> | <rep range> | <tempo or blank> | <rest after each set> | <coach note or blank>

Rules:
- One exercise per line, fields separated by " | ".
- Rest: write one value (e.g. 2:00) if every set has the same rest, or one value per set separated by commas (e.g. 3:00,3:00,3:00,4:00). Use m:ss. If no rest is given, leave it blank (the app uses 2:00).
- Supersets: exercises done back to back share a letter (B1, B2, B3). Give every exercise in the superset except the last a rest of 0:00, and put the rest between rounds on the last one.
- Keep the coach's codes (A1, B1, B2...). If there are none, number them A1, B1, C1... and only share a letter for supersets.
- Do not invent anything. Leave a field blank if it is not in the programme.

My programme:
`;

  // ---------- data layer ----------
  function supabaseApi() {
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const chk = ({ data, error }) => { if (error) throw error; return data; };
    // Writes that include the exercise "kind" column fall back gracefully if update-2.sql hasn't been run yet.
    const stripKind = (r) => { const { kind, ...rest } = r; return rest; };
    const exWrite = async (op) => { try { return chk(await op(true)); } catch (e) { if (/\bkind\b/i.test(String(e.message))) return chk(await op(false)); throw e; } };
    return {
      demo: false,
      async session() { return chk(await sb.auth.getSession()).session; },
      onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s)); },
      async signIn(email, password) { chk(await sb.auth.signInWithPassword({ email, password })); },
      async signUp(email, password, firstName, username) {
        const d = chk(await sb.auth.signUp({ email, password, options: { data: { first_name: firstName, username }, emailRedirectTo: location.origin + location.pathname } }));
        return d.session;
      },
      async signOut() { await sb.auth.signOut(); },
      async resetPassword(email) { chk(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },
      async updatePassword(password) { chk(await sb.auth.updateUser({ password })); },
      async loadAll() {
        // Supabase returns at most 1,000 rows per request, so page through logs.
        const allRows = async (build) => { let out = []; for (let from = 0; ; from += 1000) { const d = chk(await build().range(from, from + 999)); out = out.concat(d); if (d.length < 1000) return out; } };
        const blockData = async (b) => {
          const days = chk(await sb.from('days').select('*').eq('block_id', b.id).order('position'));
          const exercises = days.length ? chk(await sb.from('exercises').select('*').in('day_id', days.map((d) => d.id)).order('position')) : [];
          const logs = exercises.length ? await allRows(() => sb.from('set_logs').select('*').in('exercise_id', exercises.map((e) => e.id)).order('id')) : [];
          return { days, exercises, logs };
        };
        const blocks = chk(await sb.from('blocks').select('*').order('created_at', { ascending: false }).limit(10));
        const block = blocks.find((b) => b.active) || null;
        const prevBlock = block ? blocks.find((b) => b.id !== block.id && b.created_at < block.created_at) : null;
        const prev = prevBlock ? await blockData(prevBlock) : { exercises: [], logs: [] };
        if (!block) return { block: null, days: [], exercises: [], logs: [], prev: { exercises: [], logs: [] } };
        const cur = await blockData(block);
        let notes = [];
        try { notes = cur.exercises.length ? await allRows(() => sb.from('exercise_notes').select('*').in('exercise_id', cur.exercises.map((e) => e.id)).order('week')) : []; }
        catch (e) { if (isNetworkError(e)) throw e; notes = null; }
        return { block, ...cur, notes, prev: { exercises: prev.exercises, logs: prev.logs } };
      },
      async saveBlock(p) {
        chk(await sb.from('blocks').update({ active: false }).eq('active', true));
        const block = chk(await sb.from('blocks').insert({ name: p.name, start_date: p.start_date, weeks: p.weeks, active: true }).select().single());
        const days = chk(await sb.from('days').insert(p.days.map((d, i) => ({ block_id: block.id, position: i, name: d.name }))).select());
        const byPos = {}; days.forEach((d) => { byPos[d.position] = d.id; });
        const rows = [];
        p.days.forEach((d, i) => d.exercises.forEach((e, j) => rows.push({
          day_id: byPos[i], position: j, code: e.code, section: e.section, name: e.name, sets: e.sets,
          reps: e.reps, tempo: e.tempo, note: e.note, rest_seconds: e.rest_seconds, kind: e.kind || 'weight'
        })));
        if (rows.length) await exWrite((k) => sb.from('exercises').insert(k ? rows : rows.map(stripKind)));
      },
      async saveEdits(blockId, p, removedDayIds, removedExIds) {
        chk(await sb.from('blocks').update({ name: p.name, weeks: p.weeks }).eq('id', blockId));
        if (removedExIds.length) chk(await sb.from('exercises').delete().in('id', removedExIds));
        if (removedDayIds.length) chk(await sb.from('days').delete().in('id', removedDayIds));
        for (let i = 0; i < p.days.length; i++) {
          const d = p.days[i];
          let dayId = d.id;
          if (dayId) chk(await sb.from('days').update({ name: d.name, position: i }).eq('id', dayId));
          else dayId = chk(await sb.from('days').insert({ block_id: blockId, position: i, name: d.name }).select().single()).id;
          for (let j = 0; j < d.exercises.length; j++) {
            const e = d.exercises[j];
            const row = { day_id: dayId, position: j, code: e.code, section: e.section || '', name: e.name, sets: e.sets, reps: e.reps, tempo: e.tempo, note: e.note, rest_seconds: e.rest_seconds, kind: e.kind || 'weight' };
            if (e.id) await exWrite((k) => sb.from('exercises').update(k ? row : stripKind(row)).eq('id', e.id));
            else await exWrite((k) => sb.from('exercises').insert(k ? row : stripKind(row)));
          }
        }
      },
      // ---- sharing ----
      async userId() { const s = chk(await sb.auth.getSession()).session; return s && s.user ? s.user.id : null; },
      async userMeta() { const s = chk(await sb.auth.getSession()).session; return (s && s.user && s.user.user_metadata) || {}; },
      async myProfile() {
        const uid = await this.userId();
        const { data, error } = await sb.from('profiles').select('*').eq('user_id', uid).maybeSingle();
        if (error) { if (/does not exist|schema cache|PGRST20|42P01/i.test(String(error.message) + String(error.code))) return { missing: true }; throw error; }
        return { profile: data };
      },
      async createProfile(username, display_name) { return chk(await sb.from('profiles').insert({ username, display_name }).select().single()); },
      async userEmail() { const s = chk(await sb.auth.getSession()).session; return (s && s.user && s.user.email) || ''; },
      async updateProfile(username, display_name) { const uid = await this.userId(); return chk(await sb.from('profiles').update({ username, display_name }).eq('user_id', uid).select().single()); },
      async findProfile(username) { return chk(await sb.from('profiles').select('*').eq('username', username).maybeSingle()); },
      async profilesByIds(ids) { return ids.length ? chk(await sb.from('profiles').select('*').in('user_id', ids)) : []; },
      async sendShare(to_user, name, programme) { chk(await sb.from('shares').insert({ to_user, name, programme })); },
      async listShares() { const me = await this.userId(); return chk(await sb.from('shares').select('*').eq('to_user', me).order('created_at', { ascending: false })); },
      async deleteShare(id) { chk(await sb.from('shares').delete().eq('id', id)); },
      async upsertNote(n) { return chk(await sb.from('exercise_notes').upsert(n, { onConflict: 'exercise_id,week' }).select().single()); },
      async deleteAccount() { chk(await sb.rpc('delete_my_account')); await sb.auth.signOut(); },
      async restoreBackup(bk, keepActive) {
        const blocks = (bk.blocks || []).slice().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
        const exMap = {};
        for (const b of blocks) {
          const nb = chk(await sb.from('blocks').insert({ name: b.name, start_date: b.start_date || todayISO(), weeks: b.weeks || 12, active: keepActive ? !!b.active : false }).select().single());
          for (const d of (bk.days || []).filter((x) => x.block_id === b.id)) {
            const nd = chk(await sb.from('days').insert({ block_id: nb.id, position: d.position || 0, name: d.name }).select().single());
            for (const e of (bk.exercises || []).filter((x) => x.day_id === d.id)) {
              const row = { day_id: nd.id, position: e.position || 0, code: e.code || '', section: e.section || '', name: e.name, sets: e.sets || 3, reps: e.reps || '', tempo: e.tempo || '', note: e.note || '', rest_seconds: e.rest_seconds || [], kind: e.kind || 'weight' };
              const ne = await exWrite((k) => sb.from('exercises').insert(k ? row : stripKind(row)).select().single());
              exMap[e.id] = ne.id;
            }
          }
        }
        const logs = (bk.set_logs || []).filter((l) => exMap[l.exercise_id]).map((l) => ({ exercise_id: exMap[l.exercise_id], week: l.week, set_number: l.set_number, weight: l.weight, reps: l.reps, rest_seconds: l.rest_seconds, done: !!l.done, logged_at: l.logged_at || new Date().toISOString() }));
        for (let i = 0; i < logs.length; i += 500) chk(await sb.from('set_logs').insert(logs.slice(i, i + 500)));
        const notes = (bk.exercise_notes || bk.notes || []).filter((n) => exMap[n.exercise_id]).map((n) => ({ exercise_id: exMap[n.exercise_id], week: n.week, rpe: n.rpe, note: n.note || '' }));
        if (notes.length) { try { chk(await sb.from('exercise_notes').insert(notes)); } catch (e) { /* notes not set up */ } }
        return { blocks: blocks.length, sets: logs.length };
      },
      async upsertLog(l) {
        return chk(await sb.from('set_logs').upsert(l, { onConflict: 'exercise_id,week,set_number' }).select().single());
      },
      async exportAll() {
        const out = {};
        for (const t of ['blocks', 'days', 'exercises', 'set_logs', 'exercise_notes']) {
          if (t === 'exercise_notes') { try { out[t] = chk(await sb.from(t).select('*')); } catch (e) { /* notes not set up */ } continue; }
          out[t] = [];
          for (let from = 0; ; from += 1000) { const d = chk(await sb.from(t).select('*').order('id').range(from, from + 999)); out[t] = out[t].concat(d); if (d.length < 1000) break; }
        }
        return out;
      }
    };
  }

  // Demo mode: everything lives in this browser only. For trying the app out.
  // localStorage 'rep-sim-offline' = '1' makes demo saves fail like a lost connection (for testing offline logging).
  function simOffline() { try { return localStorage.getItem('rep-sim-offline') === '1'; } catch (e) { return false; } }
  function demoApi() {
    const KEY = 'wt-demo-v1';
    const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
    const save = (db) => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } };
    let db = load();
    if (!db) { db = seedDemo(); save(db); }
    return {
      demo: true,
      async session() { return { user: { email: 'demo@example.com' } }; },
      onAuth() {},
      async signIn() {}, async signUp() { return {}; }, async signOut() { localStorage.removeItem(KEY); db = seedDemo(); save(db); },
      async resetPassword() {}, async updatePassword() {},
      async loadAll() {
        if (simOffline()) throw new TypeError('Failed to fetch');
        const blockData = (b) => {
          const days = db.days.filter((d) => d.block_id === b.id).sort((x, y) => x.position - y.position);
          const ids = new Set(days.map((d) => d.id));
          const exercises = db.exercises.filter((e) => ids.has(e.day_id)).sort((x, y) => x.position - y.position);
          const exIds = new Set(exercises.map((e) => e.id));
          return { days, exercises, logs: db.set_logs.filter((l) => exIds.has(l.exercise_id)) };
        };
        const sorted = db.blocks.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
        const block = sorted.find((b) => b.active) || null;
        const prevBlock = block ? sorted.find((b) => b.id !== block.id && b.created_at < block.created_at) : null;
        const prev = prevBlock ? blockData(prevBlock) : { exercises: [], logs: [] };
        if (!block) return { block: null, days: [], exercises: [], logs: [], prev: { exercises: [], logs: [] } };
        const cur = blockData(block);
        const ids = new Set(cur.exercises.map((e) => e.id));
        return JSON.parse(JSON.stringify({ block, ...cur, notes: (db.notes || []).filter((n) => ids.has(n.exercise_id)), prev: { exercises: prev.exercises, logs: prev.logs } }));
      },
      async saveBlock(p) { db.blocks.forEach((b) => { b.active = false; }); insertBlock(db, p); save(db); },
      async saveEdits(blockId, p, removedDayIds, removedExIds) {
        const b = db.blocks.find((x) => x.id === blockId); if (b) { b.name = p.name; b.weeks = p.weeks; }
        const goneDays = new Set(removedDayIds);
        const goneEx = new Set(removedExIds.concat(db.exercises.filter((e) => goneDays.has(e.day_id)).map((e) => e.id)));
        db.set_logs = db.set_logs.filter((l) => !goneEx.has(l.exercise_id));
        db.exercises = db.exercises.filter((e) => !goneEx.has(e.id));
        db.days = db.days.filter((d) => !goneDays.has(d.id));
        p.days.forEach((d, i) => {
          let day = d.id && db.days.find((x) => x.id === d.id);
          if (day) { day.name = d.name; day.position = i; } else { day = { id: uid(), block_id: blockId, position: i, name: d.name }; db.days.push(day); }
          d.exercises.forEach((e, j) => {
            const row = { day_id: day.id, position: j, code: e.code, section: e.section || '', name: e.name, sets: e.sets, reps: e.reps, tempo: e.tempo, note: e.note, rest_seconds: e.rest_seconds.slice(), kind: e.kind || 'weight' };
            const ex = e.id && db.exercises.find((x) => x.id === e.id);
            if (ex) Object.assign(ex, row); else db.exercises.push({ id: uid(), ...row });
          });
        });
        save(db);
      },
      // ---- sharing (demo: pretend friends, stored in this browser) ----
      social() {
        if (!db.social) {
          const day = { name: "Sam's Push Day", exercises: [
            { code: 'A', name: 'Barbell Bench Press', sets: 4, reps: '6-8', tempo: '', note: 'Pause on chest', section: '', rest_seconds: [150, 150, 150, 150] },
            { code: 'B1', name: 'Incline DB Bench Press', sets: 3, reps: '8-10', tempo: '', note: '', section: '', rest_seconds: [0, 0, 0] },
            { code: 'B2', name: 'Cable Fly', sets: 3, reps: '12-15', tempo: '', note: '', section: '', rest_seconds: [90, 90, 90] },
            { code: 'C', name: 'Tricep Pushdown', sets: 3, reps: '12-15', tempo: '', note: '', section: '', rest_seconds: [60, 60, 60] }
          ] };
          db.social = {
            profiles: [{ user_id: 'u-sam', username: 'sam', display_name: 'Sam' }, { user_id: 'u-alex', username: 'alex', display_name: 'Alex' }],
            shares: [{ id: uid(), from_user: 'u-sam', to_user: 'u-me', name: "Sam's Push Day", programme: { kind: 'day', name: "Sam's Push Day", days: [day] }, created_at: new Date(Date.now() - 3600e3).toISOString() }]
          };
          save(db);
        }
        return db.social;
      },
      async userId() { return 'u-me'; },
      async userMeta() { return { first_name: 'You' }; },
      async myProfile() { return { profile: this.social().profiles.find((p) => p.user_id === 'u-me') || null }; },
      async createProfile(username, display_name) {
        const so = this.social();
        if (so.profiles.some((p) => p.username === username)) throw new Error('duplicate key value violates unique constraint');
        const p = { user_id: 'u-me', username, display_name }; so.profiles.push(p); save(db); return p;
      },
      async findProfile(username) { return this.social().profiles.find((p) => p.username === username) || null; },
      async userEmail() { return 'demo@example.com'; },
      async updateProfile(username, display_name) {
        const so = this.social();
        if (so.profiles.some((p) => p.username === username && p.user_id !== 'u-me')) throw new Error('duplicate key value violates unique constraint');
        const me = so.profiles.find((p) => p.user_id === 'u-me'); Object.assign(me, { username, display_name }); save(db); return { ...me };
      },
      async profilesByIds(ids) { return this.social().profiles.filter((p) => ids.includes(p.user_id)); },
      async sendShare(to_user, name, programme) {
        const so = this.social();
        so.shares.push({ id: uid(), from_user: 'u-me', to_user, name, programme, created_at: new Date().toISOString() }); save(db);
      },
      async listShares() { return JSON.parse(JSON.stringify(this.social().shares.filter((s) => s.to_user === 'u-me'))); },
      async deleteShare(id) { const so = this.social(); so.shares = so.shares.filter((s) => s.id !== id); save(db); },
      async upsertNote(n) {
        if (simOffline()) throw new TypeError('Failed to fetch');
        db.notes = db.notes || [];
        let row = db.notes.find((x) => x.exercise_id === n.exercise_id && x.week === n.week);
        if (row) Object.assign(row, n, { updated_at: new Date().toISOString() }); else { row = { ...n, updated_at: new Date().toISOString() }; db.notes.push(row); }
        save(db); return { ...row };
      },
      async deleteAccount() { localStorage.removeItem(KEY); db = seedDemo(); save(db); },
      async restoreBackup(bk, keepActive) {
        const exMap = {}; let nb = 0;
        (bk.blocks || []).forEach((b) => {
          nb++;
          const block = { id: uid(), name: b.name, start_date: b.start_date || todayISO(), weeks: b.weeks || 12, active: keepActive ? !!b.active : false, created_at: b.created_at || new Date().toISOString() };
          if (block.active) db.blocks.forEach((x) => { x.active = false; });
          db.blocks.push(block);
          (bk.days || []).filter((d) => d.block_id === b.id).forEach((d) => {
            const day = { id: uid(), block_id: block.id, position: d.position || 0, name: d.name }; db.days.push(day);
            (bk.exercises || []).filter((e) => e.day_id === d.id).forEach((e) => { const ne = { ...e, id: uid(), day_id: day.id, kind: e.kind || 'weight' }; exMap[e.id] = ne.id; db.exercises.push(ne); });
          });
        });
        const logs = (bk.set_logs || []).filter((l) => exMap[l.exercise_id]).map((l) => ({ ...l, id: uid(), exercise_id: exMap[l.exercise_id] }));
        db.set_logs.push(...logs);
        save(db); return { blocks: nb, sets: logs.length };
      },
      async upsertLog(l) {
        if (simOffline()) throw new TypeError('Failed to fetch');
        let row = db.set_logs.find((x) => x.exercise_id === l.exercise_id && x.week === l.week && x.set_number === l.set_number);
        if (row) Object.assign(row, l, { logged_at: new Date().toISOString() });
        else { row = { id: uid(), logged_at: new Date().toISOString(), ...l }; db.set_logs.push(row); }
        save(db); return { ...row };
      },
      async exportAll() { return JSON.parse(JSON.stringify(db)); }
    };
  }
  function insertBlock(db, p) {
    const block = { id: uid(), name: p.name, start_date: p.start_date, weeks: p.weeks, active: true, created_at: new Date().toISOString() };
    db.blocks.push(block);
    p.days.forEach((d, i) => {
      const day = { id: uid(), block_id: block.id, position: i, name: d.name };
      db.days.push(day);
      d.exercises.forEach((e, j) => db.exercises.push({ id: uid(), day_id: day.id, position: j, code: e.code, section: e.section, name: e.name, sets: e.sets, reps: e.reps, tempo: e.tempo, note: e.note, rest_seconds: e.rest_seconds.slice(), kind: e.kind || 'weight' }));
    });
    return block;
  }
  function seedDemo() {
    const db = { blocks: [], days: [], exercises: [], set_logs: [] };
    const start = new Date(); start.setDate(start.getDate() - 28);
    const p = parseProgramme(`BLOCK: Demo block
DAY: Day 1 - Lower
SECTION: Strength
A1 | Back squat | 4 | 4-6 | 3-1-1-0 | 3:00,3:00,3:00,4:00 | Top sets at RPE 8. Add 2.5 kg once you hit 6 reps on every set.
SECTION: Superset
B1 | Romanian deadlift | 3 | 8-10 | 3-0-1-0 | 0:00 | Soft knees, push the hips back.
B2 | Walking lunge | 3 | 10/leg | | 2:00 | Rest 2 minutes after this, then back to B1.
SECTION: Finisher
C1 | Seated leg curl | 3 | 12-15 | 2-0-1-1 | 1:00 | Pause for 1 second at full contraction.
DAY: Day 2 - Upper
SECTION: Strength
A1 | Bench press | 4 | 5-7 | 3-1-1-0 | 2:30 |
B1 | Chest-supported row | 4 | 8-10 | | |`);
    p.start_date = start.toISOString().slice(0, 10); p.weeks = 12;
    const block = insertBlock(db, p);
    const hist = { 'Back squat': [80, 82.5, 85, 87.5], 'Romanian deadlift': [60, 65, 67.5, 70], 'Walking lunge': [14, 14, 16, 16], 'Seated leg curl': [40, 40, 45, 45], 'Bench press': [60, 62.5, 62.5, 65], 'Chest-supported row': [24, 24, 26, 26] };
    const repsHist = [[6, 6, 5, 5], [6, 6, 6, 5], [6, 5, 5, 5], [6, 6, 5, 5]];
    db.exercises.forEach((e) => {
      (hist[e.name] || []).forEach((kg, w) => {
        for (let n = 1; n <= e.sets; n++) {
          const top = parseInt(e.reps, 10) || 8;
          const r = e.sets === 4 ? repsHist[w][n - 1] : Math.max(1, top + 2 - n + 1 - (w % 2));
          const when = new Date(start.getTime() + (w * 7 + 1) * 86400000).toISOString();
          db.set_logs.push({ id: uid(), exercise_id: e.id, week: w + 1, set_number: n, weight: kg, reps: r, rest_seconds: e.rest_seconds[n - 1], done: true, logged_at: when });
        }
      });
    });
    void block;
    return db;
  }

  // ---------- state ----------
  const S = {
    view: 'loading', api: null, session: null,
    auth: { mode: 'signin', msg: null, busy: false },
    data: { block: null, days: [], exercises: [], logs: [], prev: { exercises: [], logs: [] } },
    logs: {},          // key -> log row (current block)
    prevLogs: {},      // key -> log row (previous block)
    week: 1, autoWeek: 1, manualWeek: 0,
    dayId: null, st: 0,
    drafts: {},        // key -> {weight, reps}
    restOverride: {},  // key -> seconds (today only)
    overview: false, menu: false, restOpen: false, openDay: undefined, timerEdit: false, progOpen: null,
    timer: { end: 0, state: 'idle' },
    imp: { text: '', parsed: null, day: 0, weeks: 12, busy: false, msg: null, confirm: false },
    toast: ''
  };

  const DEFAULT_REST = 120;
  const dayExercises = (dayId) => S.data.exercises.filter((e) => e.day_id === dayId).sort((a, b) => a.position - b.position);
  const exById = (id) => S.data.exercises.find((e) => e.id === id);
  const coachRest = (ex, n) => (ex.rest_seconds && ex.rest_seconds.length ? (ex.rest_seconds[n - 1] ?? ex.rest_seconds[ex.rest_seconds.length - 1]) : DEFAULT_REST);
  const restFor = (ex, n) => { const k = logKey(ex.id, S.week, n); return S.restOverride[k] ?? S.logs[k]?.rest_seconds ?? coachRest(ex, n); };
  const doneSets = (ex, week) => { let c = 0; for (let n = 1; n <= ex.sets; n++) if (S.logs[logKey(ex.id, week, n)]?.done) c++; return c; };
  const topWeight = (ls) => { const ws = ls.map((l) => Number(l.weight)).filter((v) => Number.isFinite(v) && v > 0); return ws.length ? Math.max(...ws) : null; };

  // ---------- weeks: follow the sessions you actually do, not the calendar ----------
  // The current week is the latest week you've logged in. It moves on only once every
  // workout in that week has been started, so a missed week is repeated, not skipped.
  function dayStarted(dayId, w) { return dayExercises(dayId).some((e) => doneSets(e, w) > 0); }
  function weekComplete(w) { return S.data.days.length > 0 && S.data.days.every((d) => dayStarted(d.id, w)); }
  function computeAutoWeek() {
    let m = 0;
    Object.values(S.logs).forEach((l) => { if (l.done && l.week > m) m = l.week; });
    const w = !m ? 1 : (weekComplete(m) ? m + 1 : m);
    return Math.min(52, Math.max(w, S.manualWeek || 0));
  }
  function refreshWeek() { S.autoWeek = computeAutoWeek(); S.week = S.autoWeek; S.openDay = undefined; }

  // ---------- stations: one screen per exercise, or per superset (B1 + B2) ----------
  function letterOf(code) { const m = String(code || '').trim().match(/^([A-Za-z]+)\s*\d+/); return m ? m[1].toUpperCase() : null; }
  function stationsFor(dayId) {
    const out = [];
    dayExercises(dayId).forEach((e) => {
      const L = letterOf(e.code); const last = out[out.length - 1];
      if (L && last && last.letter === L) last.members.push(e); else out.push({ letter: L, members: [e] });
    });
    out.forEach((s) => { s.superset = s.members.length > 1; });
    return out;
  }
  function stationRows(st) {
    const rounds = Math.max(...st.members.map((m) => m.sets));
    const rows = [];
    for (let r = 1; r <= rounds; r++) {
      const inRound = st.members.filter((m) => m.sets >= r);
      inRound.forEach((m, i) => rows.push({ ex: m, n: r, lastInRound: i === inRound.length - 1 }));
    }
    return rows;
  }
  // In a superset you go straight from B1 into B2; the rest comes after the last exercise of the round.
  const restAfter = (st, row) => (st.superset && !row.lastInRound ? 0 : restFor(row.ex, row.n));
  const rowDone = (row) => !!S.logs[logKey(row.ex.id, S.week, row.n)]?.done;
  const currentRowIdx = (rows) => rows.findIndex((r) => !rowDone(r));
  const stationDone = (st) => st.members.every((m) => doneSets(m, S.week) === m.sets);
  function currentStation() { return stationsFor(S.dayId)[S.st] || null; }
  function stationIndexOf(dayId, exId) { return Math.max(0, stationsFor(dayId).findIndex((s) => s.members.some((m) => m.id === exId))); }
  function restPoint() {
    const st = currentStation(); if (!st) return null;
    const rows = stationRows(st);
    let i = currentRowIdx(rows); if (i < 0) i = rows.length - 1;
    for (let j = i; j < rows.length; j++) { const s = restAfter(st, rows[j]); if (s > 0) return { row: rows[j], secs: s }; }
    for (let j = rows.length - 1; j >= 0; j--) { const s = restAfter(st, rows[j]); if (s > 0) return { row: rows[j], secs: s }; }
    return null;
  }

  // ---------- "last time" numbers ----------
  function hasNumbers(src, id, w, sets) {
    for (let n = 1; n <= Math.max(sets, 1); n++) { const l = src[logKey(id, w, n)]; if (l && (l.weight !== null || l.reps !== null)) return true; }
    return false;
  }
  // The most recent week with numbers for this exercise; falls back to the same exercise in the previous block.
  function lastInfo(ex) {
    for (let w = S.week - 1; w >= 1; w--) if (hasNumbers(S.logs, ex.id, w, ex.sets)) return { label: 'Wk ' + w, src: S.logs, id: ex.id, week: w, sets: ex.sets };
    const name = ex.name.trim().toLowerCase();
    let best = null;
    S.data.prev.exercises.filter((p) => p.name.trim().toLowerCase() === name).forEach((p) => {
      for (let w = 52; w >= 1; w--) if (hasNumbers(S.prevLogs, p.id, w, p.sets)) { if (!best || w > best.week) best = { label: 'Last block', src: S.prevLogs, id: p.id, week: w, sets: p.sets }; break; }
    });
    return best;
  }
  function lastSet(info, n) {
    if (!info) return null;
    return info.src[logKey(info.id, info.week, n)] || (n > info.sets ? info.src[logKey(info.id, info.week, info.sets)] : null) || null;
  }
  // Suggested weight: what you used on your previous set today, otherwise last time's.
  function proposedWeight(ex, n, info) {
    for (let k = n - 1; k >= 1; k--) {
      const key = logKey(ex.id, S.week, k);
      const d = num(S.drafts[key]?.weight); if (d !== null) return d;
      const l = S.logs[key]; if (l && l.weight !== null && l.weight !== undefined) return l.weight;
    }
    return lastSet(info, n)?.weight ?? null;
  }

  // ---------- offline: everything keeps working with no signal ----------
  function isNetworkError(e) {
    const m = String((e && (e.message || e.name)) || e || '');
    return (typeof navigator !== 'undefined' && navigator.onLine === false) || /failed to fetch|load failed|networkerror|network request failed|type error|timed? ?out|offline/i.test(m);
  }
  const qKey = () => 'rep-queue-' + (S.uid || 'anon');
  const cKey = (uid) => 'rep-cache-' + (uid || S.uid || 'anon');
  function loadQueue() { try { S.queue = JSON.parse(localStorage.getItem(qKey())) || []; } catch (e) { S.queue = []; } }
  function saveQueue() { try { localStorage.setItem(qKey(), JSON.stringify(S.queue)); } catch (e) { /* storage full or blocked */ } }
  function enqueue(type, row) {
    const key = type + ':' + row.exercise_id + '|' + row.week + (type === 'log' ? '|' + row.set_number : '');
    S.queue = S.queue.filter((q) => q.key !== key); S.queue.push({ type, key, row }); saveQueue(); scheduleFlush();
  }
  let flushing = false, flushTimer = null;
  function scheduleFlush() { clearTimeout(flushTimer); if (S.queue && S.queue.length) flushTimer = setTimeout(flushQueue, 15000); }
  async function flushQueue() {
    if (flushing || !S.queue || !S.queue.length || !S.api) return;
    flushing = true; let changed = false, offlineStill = false;
    try {
      while (S.queue.length) {
        const q = S.queue[0];
        try {
          if (q.type === 'log') { const saved = await S.api.upsertLog(q.row); const k = logKey(saved.exercise_id, saved.week, saved.set_number); S.logs[k] = { ...(S.logs[k] || {}), ...saved }; }
          else { const saved = await S.api.upsertNote(q.row); S.notes[q.row.exercise_id + '|' + q.row.week] = saved; }
          S.queue.shift(); saveQueue(); changed = true;
        } catch (e) {
          if (isNetworkError(e)) { offlineStill = true; break; }
          S.queue.shift(); saveQueue(); changed = true; toast('One change could not be saved: ' + friendlyError(e));
        }
      }
    } finally { flushing = false; }
    if (!offlineStill) S.offline = false;
    if (changed) { saveCache(); render(); if (!S.queue.length) toast('All changes synced'); }
    if (!offlineStill) retrySocial();
    scheduleFlush();
  }
  window.addEventListener('online', () => { flushQueue(); retrySocial(); });
  let cacheTimer = null;
  function saveCache() {
    if (!S.api || !S.data || !S.data.block || !S.uid) return;
    clearTimeout(cacheTimer);
    cacheTimer = setTimeout(() => {
      try {
        localStorage.setItem(cKey(), JSON.stringify({ ...S.data, logs: Object.values(S.logs), notes: S.notesOn ? Object.values(S.notes) : null, savedAt: new Date().toISOString() }));
        localStorage.setItem('rep-last-user', S.uid);
      } catch (e) { /* storage full or blocked */ }
    }, 300);
  }
  function readCache(uid) { try { return JSON.parse(localStorage.getItem(cKey(uid))); } catch (e) { return null; } }
  function clearLocal(uid) { try { localStorage.removeItem(cKey(uid)); localStorage.removeItem('rep-queue-' + uid); localStorage.removeItem('rep-last-user'); } catch (e) { /* ignore */ } }
  function syncBar() {
    const n = (S.queue || []).length;
    if (n) return `<div class="sync-bar" role="status">${ICON.cloud}<span>${n} change${n === 1 ? '' : 's'} saved on this phone. ${S.offline ? 'They sync when you\'re back online.' : 'Syncing…'}</span></div>`;
    if (S.offline) return `<div class="sync-bar" role="status">${ICON.cloud}<span>Offline. Showing your saved copy; anything you log is kept on this phone.</span></div>`;
    return '';
  }

  // ---------- exercise types, bests and dates ----------
  const kindOf = (ex) => (ex && ex.kind) || 'weight';
  const hasData = (l) => !!l && (l.weight !== null && l.weight !== undefined || l.reps !== null && l.reps !== undefined || !!l.done);
  function bestOf(ex, ls) {
    const kind = kindOf(ex);
    if (kind === 'check') return null;
    if (kind === 'weight') { const t = topWeight(ls); return t === null ? null : { v: t, unit: 'kg' }; }
    const r = ls.map((l) => Number(l.reps)).filter((x) => Number.isFinite(x) && x > 0);
    return r.length ? { v: Math.max(...r), unit: kind === 'time' ? 's' : 'reps' } : null;
  }
  const fmtBest = (b) => (b ? b.v + ' ' + b.unit : '-');
  function weekDate(ls) {
    const t = ls.map((l) => l.logged_at).filter(Boolean).sort().pop();
    return t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
  }
  function lastText(kind, last) {
    if (!last) return '-';
    if (kind === 'check') return last.done ? 'Done' : '-';
    if (kind === 'reps') return last.reps !== null && last.reps !== undefined ? last.reps + ' reps' : '-';
    if (kind === 'time') return last.reps !== null && last.reps !== undefined ? last.reps + ' s' : '-';
    return last.weight !== null || last.reps !== null ? `${last.weight ?? '-'} × ${last.reps ?? '-'}` : '-';
  }

  function indexLogs() {
    S.logs = {}; S.data.logs.forEach((l) => { S.logs[logKey(l.exercise_id, l.week, l.set_number)] = l; });
    S.prevLogs = {}; (S.data.prev?.logs || []).forEach((l) => { S.prevLogs[logKey(l.exercise_id, l.week, l.set_number)] = l; });
    S.notes = {}; (S.data.notes || []).forEach((n) => { S.notes[n.exercise_id + '|' + n.week] = n; });
  }
  async function loadData() {
    if (!S.uid) { try { S.uid = await S.api.userId(); } catch (e) { try { S.uid = localStorage.getItem('rep-last-user') || null; } catch (e2) { /* ignore */ } } }
    loadQueue();
    try { S.data = await S.api.loadAll(); S.offline = false; }
    catch (e) {
      const cached = isNetworkError(e) && S.uid ? readCache(S.uid) : null;
      if (!cached) throw e;
      S.data = cached; S.offline = true;
    }
    if (!S.data.prev) S.data.prev = { exercises: [], logs: [] };
    S.notesOn = Array.isArray(S.data.notes);
    indexLogs();
    // Changes made offline but not yet synced still show.
    S.queue.forEach((q) => {
      if (q.type === 'log') S.logs[logKey(q.row.exercise_id, q.row.week, q.row.set_number)] = { ...q.row };
      else S.notes[q.row.exercise_id + '|' + q.row.week] = { ...q.row };
    });
    S.manualWeek = 0;
    refreshWeek();
    saveCache();
    if (S.queue.length) setTimeout(flushQueue, 800);
  }

  // Turn low-level errors into something a person can act on.
  function friendlyError(e) {
    const m = String((e && (e.message || e.error_description)) || e || '');
    if (/type error|load failed|failed to fetch|networkerror|network request failed/i.test(m)) return "Couldn't reach the server. Check your internet connection and try again. If it keeps happening, the key in config.js may be wrong.";
    if (/invalid login credentials/i.test(m)) return 'That email and password don\'t match. Check for typos, or use Forgot password.';
    if (/email not confirmed/i.test(m)) return 'Confirm your email first: open the email we sent and tap the link.';
    if (/rate limit|too many/i.test(m)) return 'Too many attempts or emails in a short time. Wait a few minutes and try again.';
    if (/already registered|already exists/i.test(m)) return 'An account with that email already exists. Sign in instead, or use Forgot password.';
    if (/password should be|weak password/i.test(m)) return 'That password is too weak. Use at least 10 characters.';
    return m || 'Something went wrong. Please try again.';
  }

  function toast(msg) { S.toast = msg; render(); clearTimeout(toast.t); toast.t = setTimeout(() => { S.toast = ''; const el = document.querySelector('.toast'); if (el) el.remove(); }, 2400); }

  // ---------- timer, sound, wake lock ----------
  let audioCtx = null, tickHandle = null, wakeLock = null;
  function unlockAudio() { try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { /* no audio */ } }
  function beep() {
    try {
      if (!audioCtx) return;
      [0, 0.25, 0.5].forEach((t) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
        const at = audioCtx.currentTime + t;
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.3, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
        o.start(at); o.stop(at + 0.2);
      });
    } catch (e) { /* ignore */ }
  }
  function startTimer(secs) { S.timer = { end: Date.now() + secs * 1000, state: 'running', total: secs }; ensureTick(); }
  function ensureTick() { clearInterval(tickHandle); tickHandle = setInterval(updateTimerDom, 250); updateTimerDom(); }
  function stopTimer(state) { clearInterval(tickHandle); S.timer = { end: 0, state: state || 'idle' }; }
  function timerRemaining() { return Math.max(0, Math.ceil((S.timer.end - Date.now()) / 1000)); }
  function idleTimerSeconds() { const p = restPoint(); return p ? p.secs : DEFAULT_REST; }
  function timerView() {
    if (S.timer.state === 'running') return { label: 'RESTING', time: fmt(timerRemaining()), go: false, secs: timerRemaining() };
    if (S.timer.state === 'go') return { label: 'REST OVER', time: 'Go', go: true, secs: idleTimerSeconds() };
    return { label: 'REST TIMER', time: fmt(idleTimerSeconds()), go: false, secs: idleTimerSeconds() };
  }
  function updateTimerDom() {
    if (S.timer.state === 'running' && timerRemaining() <= 0) {
      stopTimer('go');
      beep();
      try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) { /* ignore */ }
    }
    const el = document.getElementById('timer');
    if (!el) return;
    const v = timerView();
    const running = S.timer.state === 'running';
    const rem = running ? timerRemaining() : 0;
    el.classList.toggle('go', v.go);
    el.classList.toggle('warn', running && rem <= 10);
    el.querySelector('[data-t=label]').textContent = S.timerEdit ? 'TYPE A TIME' : v.label;
    const t = el.querySelector('[data-t=time]'); if (t) t.textContent = v.time;
    const mb = el.querySelector('[data-t=main]'); if (mb) mb.textContent = running ? 'Skip' : (S.timer.state === 'go' ? 'Again' : 'Start');
    const bar = el.querySelector('[data-t=bar]');
    if (bar) bar.style.width = running ? Math.max(0, Math.min(100, (rem / Math.max(rem, S.timer.total || rem || 1)) * 100)) + '%' : '0%';
    const pb = document.querySelector('.bottom-nav .btn-primary'); if (pb) pb.classList.toggle('pulse', S.timer.state === 'go');
  }
  // Typed times: "2" = 2 min, "90" = 90 s, "130" = 1:30, "2:15" = 2:15.
  function parseTimerInput(v) {
    v = String(v || '').trim();
    if (!v) return null;
    if (/^\d+$/.test(v) && v.length >= 3) { const s = +v.slice(-2); if (s > 59) return null; return Math.min(3600, +v.slice(0, -2) * 60 + s); }
    const r = parseRestOne(v);
    return r === null ? null : Math.min(3600, r);
  }
  function applyTimerInput(value) {
    S.timerEdit = false;
    const secs = parseTimerInput(value);
    if (secs === null) { render(); toast('Type minutes and seconds, e.g. 2:30, 150 or 90'); return; }
    if (S.timer.state === 'running') { if (secs === 0) stopTimer(); else S.timer.end = Date.now() + secs * 1000; }
    else {
      const p = restPoint();
      if (p) { const k = logKey(p.row.ex.id, S.week, p.row.n); S.restOverride[k] = secs; if (S.logs[k]?.done) saveSet(p.row.ex, p.row.n, { rest_seconds: secs }); }
      if (S.timer.state === 'go') S.timer.state = 'idle';
    }
    render();
  }
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* not supported */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (S.view === 'workout') { keepAwake(true); updateTimerDom(); }
    retrySocial();
  });

  // ---------- render ----------
  function render() {
    let html = '';
    switch (S.view) {
      case 'loading': html = '<div class="center"><p class="sub">Loading…</p></div>'; break;
      case 'setup': html = viewSetup(); break;
      case 'auth': html = viewAuth(); break;
      case 'home': html = viewHome(); break;
      case 'progress': html = viewProgress(); break;
      case 'workout': html = viewWorkout(); break;
      case 'summary': html = viewSummary(); break;
      case 'shared': html = viewShared(); break;
      case 'share': html = viewShareSend(); break;
      case 'account': html = viewAccount(); break;
      case 'import': html = viewImport(); break;
    }
    if (S.toast) html += '<div class="toast" role="status">' + esc(S.toast) + '</div>';
    const active = document.activeElement;
    const focusId = active && active.id;
    $app.innerHTML = html;
    if (S.view === 'workout' && S.timerEdit) { const t = document.getElementById('timer-input'); if (t) { t.focus(); t.select(); } }
    else if (focusId) { const el = document.getElementById(focusId); if (el) el.focus(); }
    if (S.view === 'workout') { pinTimer(); updateTimerDom(); }
  }
  // Keep the rest timer pinned directly under the header, whatever height the header wraps to.
  function pinTimer() {
    const bar = document.querySelector('.topbar'), t = document.getElementById('timer');
    if (bar && t) t.style.top = bar.offsetHeight + 'px';
  }
  window.addEventListener('resize', pinTimer);

  function viewSetup() {
    return `<div class="content" style="padding-top:48px">
      <div class="logo">${ICON.logo}</div>
      <h1 class="display" style="font-size:28px">${esc(APP_NAME)}</h1>
      <div class="msg info">This copy isn't connected to Supabase yet. Fill in <b>config.js</b> (see README), then reload.</div>
      <a class="btn btn-primary btn-block" href="?demo">Try the demo (saved in this browser only)</a>
    </div>`;
  }

  function viewAuth() {
    const a = S.auth, mode = a.mode;
    const msg = a.msg ? `<div class="msg ${a.msg.type}" role="alert">${esc(a.msg.text)}</div>` : '';
    let form = '';
    if (mode === 'signin' || mode === 'create') {
      form = `<div class="tabs" role="group" aria-label="Account">
          <button class="btn ${mode === 'signin' ? 'on' : ''}" data-action="auth-mode" data-mode="signin" aria-pressed="${mode === 'signin'}">Sign in</button>
          <button class="btn ${mode === 'create' ? 'on' : ''}" data-action="auth-mode" data-mode="create" aria-pressed="${mode === 'create'}">Create account</button>
        </div>
        <form class="form" data-form="${mode}">
          ${mode === 'create' ? '<label>First name<input class="field" id="f-name" name="name" autocomplete="given-name" value="' + esc(S.auth.vals?.name || '') + '" required></label>' : ''}
          ${mode === 'create' ? '<label>Username<input class="field" id="f-username" name="username" autocapitalize="none" autocomplete="username" spellcheck="false" placeholder="e.g. rafi" value="' + esc(S.auth.vals?.username || '') + '" required><span class="sub" style="font-weight:400">Friends use this to send you workouts. 3 to 20 lowercase letters, numbers or _.</span></label>' : ''}
          <label>Email<input class="field" id="f-email" type="email" name="email" autocomplete="email" value="${esc(S.auth.vals?.email || '')}" required></label>
          <label>Password<span class="pw-box"><input class="field" id="f-pw" type="${S.auth.showPw ? 'text' : 'password'}" name="password" minlength="${mode === 'create' ? 10 : 1}" autocomplete="${mode === 'create' ? 'new-password' : 'current-password'}" ${mode === 'create' ? 'placeholder="At least 10 characters"' : ''} value="${esc(S.auth.vals?.pw || '')}" required><button type="button" class="btn btn-ghost" data-action="pw-toggle" aria-pressed="${!!S.auth.showPw}">${S.auth.showPw ? 'Hide' : 'Show'}</button></span></label>
          ${mode === 'create' ? '<label>Confirm password<input class="field" id="f-pw2" type="password" name="password2" autocomplete="new-password" value="' + esc(S.auth.vals?.pw2 || '') + '" required></label>' : ''}
          ${msg}
          <button class="btn btn-primary btn-block" type="submit" ${a.busy ? 'disabled' : ''}>${a.busy ? 'Please wait…' : (mode === 'create' ? 'Create account' : 'Sign in')}</button>
          ${mode === 'signin' ? '<button type="button" class="btn btn-ghost" data-action="auth-mode" data-mode="forgot">Forgot password?</button>' : '<p class="sub" style="text-align:center;margin:0">We\'ll email you a link to confirm your address.</p>'}
        </form>`;
    } else if (mode === 'forgot') {
      form = `<form class="form" data-form="forgot">
          <h2 style="font-size:20px">Reset your password</h2>
          <label>Email<input class="field" id="f-email" type="email" name="email" autocomplete="email" value="${esc(S.auth.vals?.email || '')}" required></label>
          ${msg}
          <button class="btn btn-primary btn-block" type="submit" ${a.busy ? 'disabled' : ''}>Send reset link</button>
          <button type="button" class="btn btn-ghost" data-action="auth-mode" data-mode="signin">Back to sign in</button>
        </form>`;
    } else if (mode === 'newpw') {
      form = `<form class="form" data-form="newpw">
          <h2 style="font-size:20px">Choose a new password</h2>
          <label>New password<input class="field" id="f-pw" type="password" name="password" minlength="10" autocomplete="new-password" required></label>
          ${msg}
          <button class="btn btn-primary btn-block" type="submit" ${a.busy ? 'disabled' : ''}>Save password</button>
        </form>`;
    }
    return `<div class="content" style="padding-top:calc(env(safe-area-inset-top) + 56px);gap:24px">
      <div style="display:flex;flex-direction:column;gap:8px">
        <div class="logo">${ICON.logo}</div>
        <h1 class="display" style="font-size:30px">${esc(APP_NAME)}</h1>
        <p class="sub" style="font-size:15px;color:var(--text-2);margin:0">Your programme, last week's numbers and this week's log in one place.</p>
      </div>
      ${form}
      <p class="sub" style="margin:auto 0 0;text-align:center">Each account sees only its own programme and logs.</p>
    </div>`;
  }

  function menuInitial() {
    const p = S.social && S.social.profile;
    return ((p && (p.display_name || p.username)) || 'R').trim().slice(0, 1).toUpperCase();
  }
  function menuPill() {
    const unread = S.social && S.social.enabled ? (S.social.shares || []).length : 0;
    return `<button class="menu-pill" data-action="menu" aria-label="Open menu${unread ? ', ' + unread + ' new shared' : ''}" aria-expanded="${!!S.menu}">${ICON.menu}<span class="avatar sm">${esc(menuInitial())}</span>${unread ? '<span class="pill-dot" aria-hidden="true"></span>' : ''}</button>`;
  }
  function menuSheet() {
    if (!S.menu) { S.menuShown = false; return ''; }
    const anim = !S.menuShown; S.menuShown = true;
    const b = S.data.block;
    const so = S.social;
    const sharing = so && so.enabled;
    const unread = sharing ? (so.shares || []).length : 0;
    const canSkip = b && S.week === S.autoWeek && S.data.days.some((d) => dayStarted(d.id, S.week)) && !weekComplete(S.week);
    const item = (action, icon, label, on, extra) => `<button class="nav-item ${on ? 'on' : ''}" data-action="${action}" ${on ? 'aria-current="page"' : ''}>${icon}<span>${label}</span>${extra || ''}</button>`;
    const who = so && so.profile ? `@${esc(so.profile.username)}` : (sharing ? 'Choose a username' : 'Your account');
    return `<div class="drawer-backdrop ${anim ? 'anim' : ''}" data-action="close-menu">
      <nav class="drawer ${anim ? 'anim' : ''}" role="dialog" aria-modal="true" aria-label="Menu" data-stop="1">
        <div class="drawer-top">
          <span class="drawer-brand"><span class="logo sm">${ICON.logo}</span><b class="display">${esc(APP_NAME)}</b></span>
          <button class="icon-btn" data-action="close-menu" aria-label="Close menu">${ICON.close}</button>
        </div>
        <div class="nav-group">
          ${item('tab-home', ICON.list, 'Workouts', S.view === 'home')}
          ${item('tab-progress', ICON.chart, 'Progress', S.view === 'progress')}
          ${sharing ? item('tab-shared', ICON.users, 'Shared', S.view === 'shared', unread ? `<span class="nav-badge">${unread}</span>` : '') : ''}
        </div>
        <div class="nav-group">
          <span class="nav-label">Programme</span>
          ${b ? item('go-edit', ICON.pencil, 'Edit this programme', false) : ''}
          ${item('go-new', ICON.plus, 'New programme', false)}
          ${b ? item('go-share', ICON.send, 'Send a workout to a friend', false) : ''}
          ${canSkip ? item('skip-week', ICON.fwd, `Skip to week ${S.week + 1}`, false) : ''}
        </div>
        <div class="nav-group">
          <span class="nav-label" id="theme-label">Appearance</span>
          <div class="seg" role="radiogroup" aria-labelledby="theme-label">
            ${[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button class="seg-btn ${readTheme() === v ? 'on' : ''}" role="radio" aria-checked="${readTheme() === v}" data-action="theme" data-mode="${v}">${l}</button>`).join('')}
          </div>
        </div>
        <div class="drawer-foot">
          <button class="nav-user" data-action="go-account"><span class="avatar">${esc(menuInitial())}</span><span class="ov-text"><b>${who}</b><span>Account, password, sign out</span></span>${ICON.fwd}</button>
        </div>
      </nav></div>`;
  }
  function tabBar(active) {
    const sharing = S.social && S.social.enabled;
    const unread = sharing ? (S.social.shares || []).length : 0;
    return `<nav class="tabbar" aria-label="Sections" style="grid-template-columns:repeat(${sharing ? 3 : 2},1fr)">
      <button class="tab ${active === 'home' ? 'on' : ''}" data-action="tab-home" aria-current="${active === 'home' ? 'page' : 'false'}">${ICON.list}<span>Workouts</span></button>
      <button class="tab ${active === 'progress' ? 'on' : ''}" data-action="tab-progress" aria-current="${active === 'progress' ? 'page' : 'false'}">${ICON.chart}<span>Progress</span></button>
      ${sharing ? `<button class="tab ${active === 'shared' ? 'on' : ''}" data-action="tab-shared" aria-current="${active === 'shared' ? 'page' : 'false'}"><span class="tab-icon">${ICON.users}${unread ? `<span class="tab-badge">${unread}</span>` : ''}</span><span>Shared${unread ? `<span class="sr-only">, ${unread} new</span>` : ''}</span></button>` : ''}
    </nav>`;
  }

  function viewHome() {
    const b = S.data.block;
    const demoNote = S.api.demo ? '<div class="msg info">Demo mode: data is saved in this browser only.</div>' : '';
    const menuBtn = menuPill();
    if (!b) {
      return `<header class="topbar"><div class="topbar-row head-left">${menuBtn}<span class="eyebrow">${esc(APP_NAME)}</span></div></header>
        <div class="content">${demoNote}
          <h1 class="display" style="font-size:26px">No programme yet</h1>
          <p class="sub" style="font-size:15px;margin:0">Build it yourself, paste it from AI, or upload a spreadsheet.</p>
          <button class="btn btn-primary btn-block" data-action="go-new">Set up my programme</button>
        </div>${menuSheet()}`;
    }
    if (S.openDay === undefined) {
      const firstUnfinished = S.data.days.find((d) => !dayStarted(d.id, S.week)) || S.data.days.find((d) => dayExercises(d.id).some((e) => doneSets(e, S.week) < e.sets));
      S.openDay = (firstUnfinished || S.data.days[0] || {}).id || null;
    }
    const editing = S.week !== S.autoWeek;
    const finished = S.autoWeek > b.weeks;
    const maxWeek = Math.max(b.weeks, S.autoWeek);
    const days = S.data.days.map((d) => {
      const exs = dayExercises(d.id);
      const total = exs.reduce((t, e) => t + e.sets, 0);
      const done = exs.reduce((t, e) => t + doneSets(e, S.week), 0);
      const pct = total ? Math.round((done / total) * 100) : 0;
      const open = S.openDay === d.id;
      const sts = stationsFor(d.id);
      const list = open ? `<div class="day-list">
          ${sts.map((st) => {
            const items = st.members.map((x) => {
              const c = doneSets(x, S.week);
              const status = c === x.sets ? '<span class="status-done">Done</span>' : (c ? c + ' of ' + x.sets + ' sets' : x.sets + ' × ' + esc(x.reps));
              return `<button class="ov-item" data-action="open-ex" data-day="${esc(d.id)}" data-ex="${esc(x.id)}"><span class="badge">${esc(x.code || '•')}</span><span class="ov-text"><b>${esc(x.name)}</b><span>${status}</span></span>${ICON.fwd}</button>`;
            }).join('');
            return st.superset ? `<div class="ss-group"><span class="ss-label">Superset · ${st.members.length} exercises back to back</span>${items}</div>` : items;
          }).join('')}
          <button class="btn btn-primary btn-block" data-action="open-day" data-day="${esc(d.id)}">${done === total && total ? 'Review workout' : (done ? 'Continue workout' : 'Start workout')}</button>
        </div>` : '';
      return `<div class="day-card ${open ? 'open' : ''}">
        <button class="day-btn" data-action="toggle-day" data-day="${esc(d.id)}" aria-expanded="${open}">
          <span class="grow"><b>${esc(d.name)}</b><span class="sub">${exs.length} exercises · ${done ? done + ' of ' + total + ' sets' : 'not started'}</span>
          <span class="progress" aria-hidden="true"><span style="width:${pct}%"></span></span></span>
          <span class="chev" aria-hidden="true">${ICON.down}</span></button>
        ${list}</div>`;
    }).join('');
    const wkLabel = S.week > b.weeks ? `Week ${S.week} (extra)` : `Week ${S.week} of ${b.weeks}`;
    const missedNote = !editing && S.data.days.some((d) => dayStarted(d.id, S.week)) && !weekComplete(S.week)
      ? `<p class="sub" style="margin:0">Week ${S.week} stays open until every workout in it is done, so a missed session gets repeated, not skipped.</p>` : '';
    return `<header class="topbar">
        <div class="topbar-row head-left">${menuBtn}<span class="eyebrow">${esc(b.name)}</span></div>
        <div class="topbar-row">
          <div class="week-switch">
            <button class="icon-btn" data-action="week" data-d="-1" aria-label="Previous week" ${S.week <= 1 ? 'disabled' : ''}>${ICON.back}</button>
            <b>${wkLabel}</b>
            <button class="icon-btn" data-action="week" data-d="1" aria-label="Next week" ${S.week >= maxWeek ? 'disabled' : ''}>${ICON.fwd}</button>
          </div>

        </div>
      </header>
      <div class="content with-tabbar">${demoNote}${syncBar()}
        ${S.social && S.social.enabled && !S.social.profile ? `<div class="card"><b style="font-size:17px">Choose your username</b><span class="sub" style="font-size:14px">Friends use it to send you workouts. It takes a few seconds.</span><button class="btn btn-primary btn-block" data-action="tab-shared">Choose a username</button></div>` : ''}
        ${editing ? `<div class="banner" role="status"><span>Viewing week ${S.week}. Changes go into week ${S.week}.</span><button class="btn btn-outline" data-action="week-now">Back to week ${S.autoWeek}</button></div>` : ''}
        ${finished && !editing ? `<div class="card"><b style="font-size:16px">Your ${b.weeks}-week block is finished</b><span class="sub" style="font-size:14px">Load your coach's next block, or keep logging here as extra weeks. Nothing gets overwritten.</span><button class="btn btn-primary" data-action="go-import">Load next block</button></div>` : ''}
        <h1 class="display" style="font-size:26px">${editing ? 'Week ' + S.week + ' workouts' : 'Workouts this week'}</h1>
        ${days || '<p class="empty">This block has no days.</p>'}
        ${missedNote}
      </div>${tabBar('home')}${menuSheet()}`;
  }

  function viewProgress() {
    const b = S.data.block;
    if (!b) { S.view = 'home'; return viewHome(); }
    let maxW = 0; Object.values(S.logs).forEach((l) => { if (l.week > maxW && (l.weight !== null || l.reps !== null)) maxW = l.week; });
    const weeks = Math.max(1, maxW, Math.min(S.autoWeek, b.weeks));
    const sections = S.data.days.map((d) => {
      const items = dayExercises(d.id).map((ex) => {
        const per = [];
        for (let w = 1; w <= weeks; w++) {
          const ls = []; for (let n = 1; n <= ex.sets; n++) { const l = S.logs[logKey(ex.id, w, n)]; if (hasData(l)) ls.push(l); }
          const bst = bestOf(ex, ls);
          per.push({ w, top: bst ? bst.v : null, unit: bst ? bst.unit : '', reps: kindOf(ex) === 'check' ? 'Done' : ls.map((l) => l.reps ?? '-').join(' / '), has: ls.length > 0, date: weekDate(ls) });
        }
        const logged = per.filter((p) => p.top !== null);
        const first = logged[0], last = logged[logged.length - 1];
        const diff = first && last ? Math.round((last.top - first.top) * 100) / 100 : null;
        const vals = logged.map((p) => p.top);
        const hi = vals.length ? Math.max(...vals) : 1, lo = vals.length ? Math.min(...vals) * 0.8 : 0;
        const bars = per.map((p) => `<span class="bar ${p.w === S.autoWeek ? 'now' : ''}" style="height:${p.top !== null ? Math.round(12 + ((p.top - lo) / Math.max(1, hi - lo)) * 36) : 3}px" title="Week ${p.w}${p.top !== null ? ': ' + p.top + ' ' + p.unit : ''}"></span>`).join('');
        const open = S.progOpen === ex.id;
        const table = open ? `<div class="prog-table">${per.filter((p) => p.has).reverse().map((p) => `<div class="hist-row"><span class="wk">Wk ${p.w}${p.date ? `<small>${esc(p.date)}</small>` : ''}</span><span class="kg">${p.top !== null ? esc(p.top) + ' ' + p.unit : '-'}</span><span class="reps">${esc(p.reps)}</span></div>`).join('') || '<p class="empty" style="margin:0">Nothing logged yet.</p>'}</div>` : '';
        const done = per.filter((x) => x.has).length;
        const summary = kindOf(ex) === 'check' ? (done ? `Done in ${done} week${done === 1 ? '' : 's'}` : 'Nothing logged yet')
          : last ? `${esc(last.top)} ${last.unit} · wk ${last.w}${diff ? ` · <span class="${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '+' : ''}${esc(diff)} ${last.unit}</span>` : ''}` : 'Nothing logged yet';
        return `<div class="prog-card">
          <button class="prog-btn" data-action="prog-toggle" data-ex="${esc(ex.id)}" aria-expanded="${open}">
            <span class="grow"><b>${esc(ex.code ? ex.code + ' ' : '')}${esc(ex.name)}</b><span class="sub">${summary}</span></span>
            <span class="bars" aria-hidden="true">${bars}</span>
          </button>${table}</div>`;
      }).join('');
      return `<h2 class="section-label">${esc(d.name)}</h2>${items}`;
    }).join('');
    return `<header class="topbar"><div class="topbar-row head-left">${menuPill()}<div style="flex:1;min-width:0"><span class="eyebrow">${esc(b.name)}</span><h1 class="display" style="font-size:22px">Progress</h1></div></div></header>
      <div class="content with-tabbar">
        <p class="sub" style="margin:0">Bars show your heaviest set each week. Tap an exercise to see every week.</p>
        ${sections}
      </div>${tabBar('progress')}${menuSheet()}`;
  }

  function viewWorkout() {
    const day = S.data.days.find((d) => d.id === S.dayId);
    const sts = stationsFor(S.dayId);
    const st = sts[S.st];
    if (!day || !st) { S.view = 'home'; return viewHome(); }
    const w = S.week;
    const tv = timerView();
    const rows = stationRows(st);
    const curIdx = currentRowIdx(rows);
    const infos = {}; st.members.forEach((m) => { infos[m.id] = lastInfo(m); });
    const single = !st.superset;
    const lastLabel = 'LAST';
    const k0 = single ? kindOf(st.members[0]) : 'weight';
    const heads = k0 === 'check' ? ['', ''] : k0 === 'reps' ? ['', 'REPS'] : k0 === 'time' ? ['', 'SECS'] : ['KG', 'REPS'];
    const lastNote = single && infos[st.members[0].id] ? ' "Last" is ' + (infos[st.members[0].id].label === 'Last block' ? 'from your last block.' : infos[st.members[0].id].label.replace('Wk', 'week') + '.') : '';
    const rowHtml = rows.map((row, i) => {
      const ex = row.ex, n = row.n;
      const k = logKey(ex.id, w, n);
      const log = S.logs[k];
      const info = infos[ex.id];
      const last = lastSet(info, n);
      const dr = S.drafts[k] || {};
      const wVal = dr.weight ?? (log?.weight ?? '');
      const rVal = dr.reps ?? (log?.reps ?? '');
      const pw = proposedWeight(ex, n, info);
      const kind = kindOf(ex);
      const lastTxt = lastText(kind, last);
      const roundHead = !single && (i === 0 || rows[i - 1].n !== n) ? `<div class="round-head">Round ${n}</div>` : '';
      const link = !single && !row.lastInRound ? `<div class="straight">${ICON.arrow}<span>straight into ${esc(rows[i + 1]?.ex.code || 'next')}</span></div>` : '';
      const shortName = ex.name.length > 16 ? ex.name.slice(0, 15).trim() + '…' : ex.name;
      return `${roundHead}<div class="set ${log?.done ? 'done' : ''} ${i === curIdx ? 'current' : ''} ${k === S.justLogged ? 'just' : ''}">
        <div class="set-main">
          <span class="set-n">${single ? n : esc(ex.code)}</span>
          <span class="set-last">${single ? '' : `<small>${esc(shortName)}</small>`}${esc(lastTxt)}</span>
          ${kind === 'check' ? `<span class="kind-span">${log?.done ? 'Done' : 'Tick when done'}</span>` : `${kind === 'weight'
            ? `<label class="unit-box"><span class="sr-only">${esc(ex.name)} set ${n} weight in kg</span><input class="field numf" id="w-${esc(ex.id)}-${n}" data-input="weight" data-ex="${esc(ex.id)}" data-n="${n}" inputmode="decimal" value="${esc(wVal)}" placeholder="${esc(pw ?? '')}"><span class="unit" aria-hidden="true">kg</span></label>`
            : `<span class="bw">${kind === 'reps' ? 'Body&shy;weight' : ''}</span>`}
          <label class="unit-box"><span class="sr-only">${esc(ex.name)} set ${n} ${kind === 'time' ? 'seconds' : 'reps'}</span><input class="field numf" id="r-${esc(ex.id)}-${n}" data-input="reps" data-ex="${esc(ex.id)}" data-n="${n}" inputmode="numeric" value="${esc(rVal)}" placeholder="${esc(last?.reps ?? '')}"><span class="unit" aria-hidden="true">${kind === 'time' ? 'sec' : 'reps'}</span></label>`}
          <button class="icon-btn tick" data-action="log" data-ex="${esc(ex.id)}" data-n="${n}" aria-pressed="${!!log?.done}" aria-label="${log?.done ? 'Undo' : 'Log'} ${esc(ex.name)} set ${n}">${ICON.tick}</button>
        </div>
      </div>${link}`;
    }).join('');
    // Rest points: after each set (single) or after each round (superset).
    const restRows = rows.filter((r) => restAfter(st, r) > 0 || (!single && r.lastInRound) || single);
    let changed = false;
    const restVals = restRows.map((r) => { const v = restAfter(st, r); if (v !== coachRest(r.ex, r.n)) changed = true; return v; });
    const restEditor = S.restOpen ? `<div class="rest-editor">
        ${restRows.map((r, i) => { const c = coachRest(r.ex, r.n); const v = restVals[i]; return `<div class="rest-row"><span>After ${single ? 'set' : 'round'} ${r.n}</span><b>${fmt(v)}</b><span class="coach">${v === c ? 'coach' : 'coach ' + fmt(c)}</span>
          <button class="icon-btn step" data-action="rest" data-ex="${esc(r.ex.id)}" data-n="${r.n}" data-d="-15" aria-label="Shorten rest after ${single ? 'set' : 'round'} ${r.n} by 15 seconds">−</button>
          <button class="icon-btn step" data-action="rest" data-ex="${esc(r.ex.id)}" data-n="${r.n}" data-d="15" aria-label="Lengthen rest after ${single ? 'set' : 'round'} ${r.n} by 15 seconds">+</button></div>`; }).join('')}
        <span class="sub" style="font-size:12px">Changes apply to today only.</span>
      </div>` : '';
    const hist = st.members.map((ex) => {
      const lines = [];
      for (let wk = w - 1; wk >= 1; wk--) {
        const ls = []; for (let n = 1; n <= ex.sets; n++) { const l = S.logs[logKey(ex.id, wk, n)]; if (hasData(l)) ls.push(l); }
        const nt = S.notes[ex.id + '|' + wk];
        if (!ls.length && !(nt && (nt.rpe || nt.note))) continue;
        const kind = kindOf(ex), d = weekDate(ls);
        lines.push(`<div class="hist-row"><span class="wk">Wk ${wk}${d ? `<small>${esc(d)}</small>` : ''}</span><span class="kg">${kind === 'check' ? (ls.length ? 'Done' : '-') : esc(fmtBest(bestOf(ex, ls)))}</span><span class="reps">${kind === 'check' ? '' : esc(ls.map((l) => l.reps ?? '-').join(' / '))}</span></div>${nt && (nt.rpe || nt.note) ? `<div class="hist-note">${nt.rpe ? 'RPE ' + esc(nt.rpe) : ''}${nt.rpe && nt.note ? ' · ' : ''}${esc(nt.note || '')}</div>` : ''}`);
      }
      return `${single ? '' : `<span class="hist-name">${esc(ex.code)} ${esc(ex.name)}</span>`}${lines.join('') || '<p class="empty" style="margin:0">No history yet in this block.</p>'}`;
    }).join('');
    const sheet = S.overview ? `<div class="sheet-backdrop" data-action="close-ov">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Today's workout" data-stop="1">
          <div class="topbar-row"><h2 class="display" style="font-size:22px">${esc(day.name)}</h2><button class="icon-btn" data-action="close-ov" aria-label="Close">${ICON.close}</button></div>
          ${sts.map((s, i) => {
            const c = s.members.reduce((t, m) => t + doneSets(m, w), 0), tot = s.members.reduce((t, m) => t + m.sets, 0);
            const status = i === S.st ? 'Now' : (c === tot ? '<span class="status-done">Done</span>' : (c ? c + ' of ' + tot + ' sets' : 'Not started'));
            return `<button class="ov-item ${i === S.st ? 'now' : ''}" data-action="jump" data-i="${i}"><span class="badge">${esc(s.superset ? s.letter : (s.members[0].code || i + 1))}</span><span class="ov-text"><b>${s.members.map((m) => esc(m.name)).join(' + ')}</b><span>${s.superset ? 'Superset · ' : ''}${status}</span></span></button>`;
          }).join('')}
        </div></div>` : '';
    const isLast = S.st === sts.length - 1;
    const cur = curIdx >= 0 ? rows[curIdx] : null;
    const primary = cur
      ? `<button class="btn btn-primary" style="flex:1" data-action="done-set">${ICON.tick} ${single ? 'Done set ' + cur.n : 'Done ' + esc(cur.ex.code) + ' · round ' + cur.n}</button>`
      : `<button class="btn btn-primary" style="flex:1" data-action="next">${isLast ? 'Finish workout' : 'Next exercise'}</button>`;
    const titleBlock = single
      ? (() => { const ex = st.members[0]; const meta = [ex.sets + ' sets', (ex.reps || '-') + ' reps', ex.tempo ? 'tempo ' + ex.tempo : ''].filter(Boolean).join(' · ');
          return `<div style="display:flex;flex-direction:column;gap:4px"><span class="kicker">${esc(ex.code)}${ex.section ? ' · ' + esc(ex.section) : ''}</span><h1 class="display" style="font-size:28px">${esc(ex.name)}</h1><span class="ex-meta">${esc(meta)}</span></div>
          ${ex.note ? `<details class="coach-note"><summary><span class="cn-text">Coach: ${esc(ex.note)}</span><span class="cn-more">More</span></summary></details>` : ''}`; })()
      : `<div style="display:flex;flex-direction:column;gap:6px"><span class="kicker">Superset ${esc(st.letter)} · ${Math.max(...st.members.map((m) => m.sets))} rounds</span>
          ${st.members.map((ex) => `<div class="ss-title"><span class="badge">${esc(ex.code)}</span><span><b>${esc(ex.name)}</b><span class="ex-meta">${esc([ex.sets + ' sets', (ex.reps || '-') + ' reps', ex.tempo ? 'tempo ' + ex.tempo : ''].filter(Boolean).join(' · '))}</span></span></div>`).join('')}
        </div>
        ${st.members.some((m) => m.note) ? `<details class="coach-note"><summary><span class="cn-text">Coach: ${st.members.filter((m) => m.note).map((m) => esc(m.code) + ' ' + esc(m.note)).join(' · ')}</span><span class="cn-more">More</span></summary></details>` : ''}`;
    const timeEl = S.timerEdit
      ? `<input id="timer-input" class="timer-input" data-input="timer" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${esc(fmt(tv.secs))}" aria-label="Rest time. Type minutes and seconds, for example 2:30">`
      : `<button class="time" data-action="timer-edit" aria-label="Rest time ${esc(tv.time)}. Tap to type a time"><span data-t="time">${tv.time}</span>${ICON.pencil}</button>`;
    return `<header class="topbar">
        <div class="topbar-row">
          <button class="icon-btn" data-action="go-home" aria-label="Back to workouts">${ICON.back}</button>
          <div style="flex:1;display:flex;flex-direction:column;gap:2px;min-width:0">
            <span class="eyebrow">${esc(day.name)}</span>
            <span class="sub">${S.st + 1} of ${sts.length} · Week ${w}</span>
          </div>
          <button class="btn btn-outline" data-action="open-ov" aria-label="Show the whole workout">${ICON.list}List</button>
        </div>
        <div class="dots" aria-hidden="true">${sts.map((s, i) => `<span class="${stationDone(s) ? 'on' : (i === S.st ? 'here' : '')}"></span>`).join('')}</div>
      </header>
      <div class="content">
        ${syncBar()}
        ${w !== S.autoWeek ? `<div class="banner" role="status"><span>Editing week ${w}</span><button class="btn btn-outline" data-action="week-now-workout">Back to week ${S.autoWeek}</button></div>` : ''}
        ${titleBlock}
        <div class="timer ${tv.go ? 'go' : ''}" id="timer">
          <div class="timer-main"><small data-t="label">${S.timerEdit ? 'TYPE A TIME' : tv.label}</small>${timeEl}</div>
          <div class="timer-btns">
            <button class="btn" data-action="t-adj" data-d="-15" aria-label="Take 15 seconds off the rest">−15s</button>
            <button class="btn" data-action="t-adj" data-d="15" aria-label="Add 15 seconds to the rest">+15s</button>
            <button class="btn light" data-action="t-main" data-t="main">${S.timer.state === 'running' ? 'Skip' : (S.timer.state === 'go' ? 'Again' : 'Start')}</button>
          </div>
          <div class="timer-bar" data-t="bar"></div>
        </div>
        <div class="card">
          <div class="sets-head"><span>${single ? 'SET' : ''}</span><span>${lastLabel}</span><span>${heads[0]}</span><span>${heads[1]}</span><span></span></div>
          ${rowHtml}
          <button class="rest-sum" data-action="rest-toggle" aria-expanded="${!!S.restOpen}">${ICON.clock}<span>Rest ${restVals.map(fmt).join(' · ')}${changed ? ' (changed)' : ''}</span><span class="edit">${S.restOpen ? 'Done' : 'Edit'}</span></button>
          ${restEditor}
          ${S.notesOn ? st.members.map((ex) => { const nt = S.notes[ex.id + '|' + w] || {}; return `<div class="feel">
            <span class="feel-label">${single ? 'How hard was it? (RPE)' : esc(ex.code) + ' · how hard? (RPE)'}</span>
            <div class="rpe" role="radiogroup" aria-label="RPE for ${esc(ex.name)}">${[6, 7, 8, 9, 10].map((v) => `<button class="rpe-btn ${Number(nt.rpe) === v ? 'on' : ''}" role="radio" aria-checked="${Number(nt.rpe) === v}" data-action="rpe" data-ex="${esc(ex.id)}" data-v="${v}">${v}</button>`).join('')}</div>
            <label><span class="sr-only">Note for ${esc(ex.name)} today</span><input class="field note-field" id="note-${esc(ex.id)}" data-input="note" data-ex="${esc(ex.id)}" placeholder="Note for today (optional)" value="${esc(nt.note || '')}"></label>
          </div>`; }).join('') : ''}
          <span class="sub" style="font-size:12px">Dashed boxes show suggested numbers. Tick to log them as they are, or type over them.${lastNote}</span>
        </div>
        <div class="card" style="gap:4px">
          <h2 class="section-label" style="margin-bottom:4px">History this block</h2>
          ${hist}
        </div>
      </div>
      <nav class="bottom-nav">
        <button class="icon-btn nav-arrow" data-action="prev" aria-label="Previous exercise" ${S.st === 0 ? 'disabled' : ''}>${ICON.back}</button>
        ${primary}
        <button class="icon-btn nav-arrow" data-action="next" aria-label="${isLast ? 'Finish workout' : 'Next exercise'}">${ICON.fwd}</button>
      </nav>${sheet}`;
  }

  function viewSummary() {
    const day = S.data.days.find((d) => d.id === S.dayId);
    if (!day) { S.view = 'home'; return viewHome(); }
    const w = S.week;
    let skipped = 0, ups = 0, setsDone = 0, setsTotal = 0, volume = 0;
    const items = dayExercises(day.id).map((ex) => {
      const c = doneSets(ex, w); skipped += ex.sets - c; setsDone += c; setsTotal += ex.sets;
      const ls = []; for (let n = 1; n <= ex.sets; n++) { const l = S.logs[logKey(ex.id, w, n)]; if (l?.done) { ls.push(l); volume += (Number(l.weight) || 0) * (Number(l.reps) || 0); } }
      const bst = bestOf(ex, ls);
      const info = lastInfo(ex);
      const prevLs = []; if (info) for (let n = 1; n <= info.sets; n++) { const l = info.src[logKey(info.id, info.week, n)]; if (l) prevLs.push(l); }
      const prevB = bestOf(ex, prevLs);
      let cmp = '';
      if (bst && prevB) {
        const d = Math.round((bst.v - prevB.v) * 100) / 100;
        if (d > 0) { ups++; cmp = `<span class="chip-up">+${esc(d)} ${bst.unit}</span>`; } else if (d < 0) cmp = `<span class="down">−${esc(-d)} ${bst.unit}</span>`; else cmp = '<span class="sub">Same</span>';
      }
      const nt = S.notes[ex.id + '|' + w];
      return `<div class="sum-row"><span class="badge">${esc(ex.code || '•')}</span><span class="ov-text"><b>${esc(ex.name)}</b><span>${kindOf(ex) === 'check' ? (c ? 'Done' : 'Not done') : c + ' of ' + ex.sets + ' sets'}${bst ? ' · best ' + esc(fmtBest(bst)) : ''}${nt && nt.rpe ? ' · RPE ' + esc(nt.rpe) : ''}</span></span><span class="sum-cmp">${cmp}</span></div>`;
    }).join('');
    const vol = volume >= 1000 ? (Math.round(volume / 100) / 10) + 't' : Math.round(volume) + ' kg';
    return `<header class="topbar"><div class="topbar-row"><div><span class="eyebrow">Week ${w} · ${esc(day.name)} · ${esc(new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }))}</span><h1 class="display" style="font-size:24px">Workout done</h1></div></div></header>
      <div class="content">
        <div class="sum-hero">
          <div class="sum-stat"><b>${setsDone}/${setsTotal}</b><span>Sets</span></div>
          <div class="sum-stat"><b>${esc(vol)}</b><span>Volume lifted</span></div>
          <div class="sum-stat"><b>${ups}</b><span>Lifts up</span></div>
        </div>
        ${skipped ? `<div class="msg warn">${skipped} set${skipped === 1 ? '' : 's'} left unticked. Tap "Back to workout" if you did ${skipped === 1 ? 'it' : 'them'}.</div>` : ''}
        ${syncBar()}
        <div class="card" style="gap:2px">${items}</div>
        <p class="sign-off">Rep, repeat.</p>
      </div>
      <nav class="bottom-nav">
        <button class="btn btn-outline" style="flex:1" data-action="summary-back">Back to workout</button>
        <button class="btn btn-primary" style="flex:1" data-action="summary-done">Done</button>
      </nav>`;
  }


  function viewAccount() {
    const A = S.acct || (S.acct = {});
    const so = S.social;
    const m = (k) => (A[k] ? `<div class="msg ${A[k].type}" role="alert">${esc(A[k].text)}</div>` : '');
    const profileCard = so && so.enabled ? (so.profile ? `<div class="card">
          <h2 class="section-label">Profile</h2>
          <div class="form">
            <label>Username<input class="field" id="ac-username" autocapitalize="none" spellcheck="false" autocomplete="username" value="${esc(A.uname ?? so.profile.username)}"></label>
            <label>Name friends see<input class="field" id="ac-display" autocomplete="given-name" value="${esc(A.disp ?? so.profile.display_name ?? '')}"></label>
          </div>
          ${m('profileMsg')}
          <button class="btn btn-primary btn-block" data-action="acct-save-profile" ${A.busyP ? 'disabled' : ''}>${A.busyP ? 'Saving…' : 'Save profile'}</button>
        </div>` : `<div class="card"><h2 class="section-label">Profile</h2><span class="sub" style="font-size:14px">You haven't chosen a username yet.</span><button class="btn btn-outline btn-block" data-action="tab-shared">Choose a username</button></div>`) : '';
    return `<header class="topbar"><div class="topbar-row">
        ${menuPill()}
        <div style="flex:1;min-width:0"><span class="eyebrow">${so && so.profile ? '@' + esc(so.profile.username) : 'Account'}</span><h1 class="display" style="font-size:22px">Your account</h1></div>
      </div></header>
      <div class="content">
        <div class="card">
          <h2 class="section-label">Email</h2>
          <b style="font-size:17px;word-break:break-all">${esc(A.email || '…')}</b>
          <span class="sub" style="font-size:13px">This is the email you sign in with.</span>
        </div>
        ${profileCard}
        <div class="card">
          <h2 class="section-label">Change password</h2>
          <div class="form">
            <label>New password<span class="pw-box"><input class="field" id="ac-pw" type="${A.showPw ? 'text' : 'password'}" autocomplete="new-password" placeholder="At least 10 characters" value="${esc(A.pw || '')}"><button type="button" class="btn btn-ghost" data-action="acct-pw-toggle" aria-pressed="${!!A.showPw}">${A.showPw ? 'Hide' : 'Show'}</button></span></label>
            <label>Confirm new password<input class="field" id="ac-pw2" type="${A.showPw ? 'text' : 'password'}" autocomplete="new-password" value="${esc(A.pw2 || '')}"></label>
          </div>
          ${m('pwMsg')}
          <button class="btn btn-primary btn-block" data-action="acct-save-pw" ${A.busyW ? 'disabled' : ''}>${A.busyW ? 'Saving…' : 'Change password'}</button>
        </div>
        <div class="card">
          <h2 class="section-label">Your data</h2>
          <button class="btn btn-outline btn-block" data-action="export">Export my data (backup file)</button>
          <label class="btn btn-outline btn-block file-btn">Restore from a backup file<input type="file" id="restore-file" accept=".json,application/json" class="sr-only"></label>
          ${A.restore ? `<div class="msg info"><b>Restore ${A.restore.blocks} programme${A.restore.blocks === 1 ? '' : 's'} and ${A.restore.sets} logged sets?</b><br>They're added alongside what you already have. ${S.data.block ? 'Your current programme stays active.' : "The backup's active programme becomes active."}</div>
            <div style="display:flex;gap:8px"><button class="btn btn-outline" style="flex:1" data-action="acct-restore-cancel">Cancel</button><button class="btn btn-primary" style="flex:2" data-action="acct-restore-go" ${A.busyR ? 'disabled' : ''}>${A.busyR ? 'Restoring…' : 'Restore'}</button></div>` : ''}
          ${m('dataMsg')}
          <button class="btn btn-danger btn-block" data-action="signout">${S.api.demo ? 'Reset demo data' : 'Sign out'}</button>
        </div>
        <div class="card">
          <h2 class="section-label">Delete account</h2>
          ${A.confirmDelete ? `<span style="font-size:14px;line-height:1.45">This permanently deletes your account and everything in it: programmes, logs, notes, your username and shared items. It can't be undone. Export a backup first if you might want your data.</span>
            <div class="form"><label>Type DELETE to confirm<input class="field" id="ac-del" autocapitalize="characters" autocomplete="off"></label></div>
            ${m('delMsg')}
            <div style="display:flex;gap:8px"><button class="btn btn-outline" style="flex:1" data-action="acct-del-cancel">Cancel</button><button class="btn btn-danger-solid" style="flex:2" data-action="acct-del-go" ${A.busyD ? 'disabled' : ''}>${A.busyD ? 'Deleting…' : 'Delete for good'}</button></div>`
          : '<button class="btn btn-danger btn-block" data-action="acct-del-start">Delete my account</button>'}
        </div>
      </div>${menuSheet()}`;
  }

  // ---------- sharing: usernames, send a workout, Shared inbox ----------
  async function loadSocial() {
    try {
      S.uid = await S.api.userId();
      const r = await S.api.myProfile();
      if (r.missing) { S.social = { enabled: false }; return; }
      S.social = { enabled: true, profile: r.profile, shares: [], people: {}, msg: null, busy: false };
      if (!r.profile) {
        const meta = await S.api.userMeta();
        S.social.suggestName = String(meta.first_name || '').trim();
        const wanted = cleanUsername(meta.username);
        if (/^[a-z0-9_]{3,20}$/.test(wanted)) {
          try { S.social.profile = await S.api.createProfile(wanted, S.social.suggestName); }
          catch (e) {
            S.social.draftName = wanted;
            S.social.msg = { type: 'err', text: /duplicate|23505|unique/i.test(String(e.message || e.code)) ? `Someone took @${wanted} before you confirmed your email. Pick another username.` : friendlyError(e) };
          }
        }
      }
      await refreshShares();
    } catch (e) {
      console.warn('Sharing failed to load', e);
      S.social = isNetworkError(e) ? null : { enabled: false, error: friendlyError(e) };
    }
  }
  // Sharing loads after the workouts. If it was skipped (opened with no signal) or failed, try again.
  let socialTry = 0;
  async function retrySocial() {
    if (!S.api || S.api.demo || !S.uid || S.offline || (S.social && S.social.enabled)) return;
    if (Date.now() - socialTry < 20000) return;
    socialTry = Date.now();
    await loadSocial();
    if (S.social && S.social.enabled && ['home', 'progress', 'account'].includes(S.view)) render();
  }
  async function refreshShares() {
    const so = S.social; if (!so || !so.enabled) return;
    so.shares = await S.api.listShares();
    const ids = [...new Set(so.shares.map((s) => s.from_user))];
    const ps = await S.api.profilesByIds(ids); so.people = {}; ps.forEach((p) => { so.people[p.user_id] = p; });
  }
  const cleanUsername = (v) => String(v || '').trim().toLowerCase().replace(/^@/, '');
  function timeAgo(iso) {
    const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60); if (h < 24) return h + ' h ago';
    const d = Math.round(h / 24); return d === 1 ? 'yesterday' : d + ' days ago';
  }
  // A shareable copy without database ids.
  function shareableDay(d) { return { name: d.name, exercises: d.exercises.map((e) => ({ code: e.code, name: e.name, sets: e.sets, reps: e.reps, tempo: e.tempo, note: e.note, section: e.section || '', kind: e.kind || 'weight', rest_seconds: e.rest_seconds.slice() })) }; }

  function viewUsernameSetup() {
    const so = S.social;
    const msg = so.msg ? `<div class="msg ${so.msg.type}" role="alert">${esc(so.msg.text)}</div>` : '';
    return `<div class="card">
        <b style="font-size:18px">Choose a username</b>
        <span class="sub" style="font-size:14px">Friends use it to send you workouts. Lowercase letters, numbers and _ only, 3 to 20 characters.</span>
        <div class="form">
          <label>Username<input class="field" id="sh-username" autocapitalize="none" autocomplete="username" spellcheck="false" placeholder="e.g. rafi" value="${esc(so.draftName || '')}"></label>
          <label>Name friends see<input class="field" id="sh-display" autocomplete="given-name" value="${esc(so.draftDisplay ?? so.suggestName ?? '')}"></label>
        </div>
        ${msg}
        <button class="btn btn-primary btn-block" data-action="sh-save-username" ${so.busy ? 'disabled' : ''}>${so.busy ? 'Saving…' : 'Save username'}</button>
      </div>`;
  }

  function viewShared() {
    const so = S.social;
    if (!so || !so.enabled) { S.view = 'home'; return viewHome(); }
    const header = `<header class="topbar"><div class="topbar-row head-left">${menuPill()}<div style="flex:1;min-width:0">${so.profile ? `<button class="eyebrow linklike" data-action="go-account">@${esc(so.profile.username)} · Account</button>` : '<span class="eyebrow">Sharing</span>'}<h1 class="display" style="font-size:22px">Shared</h1></div></div></header>`;
    if (!so.profile) return header + `<div class="content with-tabbar">${viewUsernameSetup()}</div>${tabBar('shared')}${menuSheet()}`;
    const msg = so.msg ? `<div class="msg ${so.msg.type}" role="alert">${esc(so.msg.text)}</div>` : '';
    const inbox = so.shares.length ? so.shares.map((s) => {
      const from = so.people[s.from_user];
      const p = s.programme || {};
      const days = (p.days || []).length, exs = (p.days || []).reduce((t, d) => t + (d.exercises || []).length, 0);
      const what = p.kind === 'day' ? `Workout · ${exs} exercises` : `Programme · ${days} day${days === 1 ? '' : 's'}, ${exs} exercises`;
      return `<div class="card share-card">
          <div class="share-from"><span class="avatar">${esc(((from && (from.display_name || from.username)) || '?').slice(0, 1).toUpperCase())}</span>
            <span class="ov-text"><b>${esc(s.name)}</b><span>From ${from ? '@' + esc(from.username) : 'a friend'} · ${esc(timeAgo(s.created_at))}</span></span></div>
          <span class="sub" style="font-size:14px">${esc(what)}</span>
          <div style="display:flex;gap:8px">
            <button class="btn btn-outline" style="flex:1" data-action="sh-delete" data-id="${esc(s.id)}">Delete</button>
            <button class="btn btn-primary" style="flex:2" data-action="sh-add" data-id="${esc(s.id)}">${p.kind === 'day' && S.data.block ? 'Add to my programme' : 'Use this programme'}</button>
          </div>
        </div>`;
    }).join('') : `<div class="card"><b style="font-size:16px">Nothing shared with you yet</b><span class="sub" style="font-size:14px">When a friend sends you a workout, it appears here. Tell them your username: <b>@${esc(so.profile.username)}</b></span></div>`;
    return header + `<div class="content with-tabbar">
        ${msg}
        ${S.data.block ? '<button class="btn btn-primary btn-block" data-action="go-share">Send a workout to a friend</button>' : ''}
        <h2 class="section-label">Sent to you</h2>
        ${inbox}
      </div>${tabBar('shared')}${menuSheet()}`;
  }

  function viewShareSend() {
    const so = S.social, b = S.data.block;
    if (!so || !so.enabled || !b) { S.view = 'home'; return viewHome(); }
    const sh = S.share;
    const msg = sh.msg ? `<div class="msg ${sh.msg.type}" role="alert">${esc(sh.msg.text)}</div>` : '';
    const opts = [{ v: 'all', label: 'Whole programme', sub: `${b.name} · ${S.data.days.length} days` }].concat(S.data.days.map((d) => ({ v: d.id, label: d.name, sub: `${dayExercises(d.id).length} exercises` })));
    return `<header class="topbar"><div class="topbar-row">
        <button class="icon-btn" data-action="tab-shared" aria-label="Back">${ICON.back}</button>
        <div style="flex:1;min-width:0"><span class="eyebrow">Sharing</span><h1 class="display" style="font-size:22px">Send a workout</h1></div>
      </div></header>
      <div class="content">
        <h2 class="section-label">What to send</h2>
        <div class="pick-list" role="radiogroup" aria-label="What to send">
          ${opts.map((o) => `<button class="pick ${sh.what === o.v ? 'on' : ''}" role="radio" aria-checked="${sh.what === o.v}" data-action="sh-pick" data-v="${esc(o.v)}"><span class="ov-text"><b>${esc(o.label)}</b><span>${esc(o.sub)}</span></span><span class="radio" aria-hidden="true"></span></button>`).join('')}
        </div>
        <div class="form">
          <label>Friend's username<input class="field" id="sh-to" autocapitalize="none" spellcheck="false" placeholder="e.g. sam" value="${esc(sh.to || '')}"></label>
        </div>
        ${msg}
        <button class="btn btn-primary btn-block" data-action="sh-send" ${sh.busy ? 'disabled' : ''}>${sh.busy ? 'Sending…' : 'Send'}</button>
        <p class="sub" style="margin:0">They get a copy to add to their own programme. They don't see your weights or history.</p>
      </div>`;
  }

  // ---------- programme flows: menu, build/edit, AI text, CSV/Excel ----------
  function newImp(mode) { return { mode, text: '', parsed: null, day: 0, weeks: 12, busy: false, msg: null, confirm: null, removedDays: [], removedEx: [] }; }
  function nextCode(exs) {
    let max = 64;
    exs.forEach((e) => { const c = String(e.code || '').trim().toUpperCase(); const L = c.match(/^([A-Z])/); if (L) max = Math.max(max, L[1].charCodeAt(0)); });
    return String.fromCharCode(Math.min(90, max + 1));
  }
  function blankExercise(exs) { return { code: nextCode(exs || []), name: '', sets: 3, reps: '8-12', tempo: '', note: '', section: '', kind: 'weight', rest_seconds: [DEFAULT_REST, DEFAULT_REST, DEFAULT_REST] }; }
  function draftFromData() {
    const b = S.data.block;
    return {
      name: b.name, warnings: [],
      days: S.data.days.map((d) => ({
        id: d.id, name: d.name,
        exercises: dayExercises(d.id).map((e) => ({
          id: e.id, code: e.code || '', name: e.name, sets: e.sets, reps: e.reps || '', tempo: e.tempo || '', note: e.note || '', section: e.section || '', kind: e.kind || 'weight',
          rest_seconds: e.rest_seconds && e.rest_seconds.length ? e.rest_seconds.slice() : parseRestList('', e.sets)
        }))
      }))
    };
  }

  // Popular exercises offered as suggestions while typing. Any name can still be typed.
  const EXERCISE_LIBRARY = [
    'Warm Up', 'Rowing Machine', 'Ski Erg', 'Assault Bike',
    'Barbell Back Squat', 'Front Squat', 'Goblet Squat', 'Hack Squat', 'Leg Press', 'Bulgarian Split Squat', 'Barbell FFE Split Squat',
    'Walking Lunge', 'Reverse Lunge', 'Step Up', 'Romanian Deadlift', 'Conventional Deadlift', 'Trap Bar Deadlift', 'Sumo Deadlift',
    'Hip Thrust', 'Glute Bridge', 'Lying Hamstring Curl', 'Seated Hamstring Curl', 'Leg Extension', 'Nordic Hamstring Curl',
    'Standing Calf Raise', 'Seated Calf Raise', 'Back Extension',
    'Barbell Bench Press', 'Incline Barbell Bench Press', 'DB Bench Press', 'Incline DB Bench Press', 'Decline Bench Press', 'Push Up', 'Dips',
    'Overhead Press', 'Seated DB Shoulder Press', 'Arnold Press', 'Landmine Press', 'Cable Fly', 'DB Fly', 'Pec Deck',
    'Standing Dumbbell Lateral Raise', 'Cable Lateral Raise', 'Front Raise',
    'Pull Up', 'Chin Up', 'Neutral Grip Pull Up', 'Lat Pulldown', 'Wide Grip Lat Pulldown', 'Close Grip Lat Pulldown',
    'Barbell Row', 'Pendlay Row', 'Chest Supported DB Row', 'Single Arm DB Row', 'Seated Cable Row', 'T-Bar Row',
    'Face Pull', 'Rear Delt DB Fly', 'Reverse Pec Deck', 'Straight Arm Pulldown', 'Shrug',
    'Barbell Curl', 'EZ Bar Curl', 'DB Curl', 'Hammer Curl', 'Incline Bench DB Curl', 'Preacher Curl', 'Cable Curl',
    'Tricep Pushdown', 'Overhead Tricep Extension', 'Skullcrusher', 'Incline Bench Skullcrusher', 'Close Grip Bench Press',
    'Plank', 'Side Plank', 'Hanging Leg Raise', 'Cable Crunch', 'Ab Wheel Rollout', 'Pallof Press', 'Dead Bug', "Farmer's Carry", 'Russian Twist'
  ];

  const CSV_TEMPLATE = [
    'day,code,exercise,sets,reps,tempo,rest,note',
    'Full Body 1,A,Barbell Back Squat,4,6-8,3010,2:30,Brace before each rep',
    'Full Body 1,B1,Romanian Deadlift,3,8-10,,0:00,Straight into B2',
    'Full Body 1,B2,Walking Lunge,3,10 e/s,,1:30,Rest after B2',
    'Full Body 2,A,Barbell Bench Press,4,6-8,,2:30,',
    'Full Body 2,B,Pull Up,3,8-10,,2:00,'
  ].join('\n') + '\n';

  // CSV with quotes and commas inside quotes.
  function parseCsvRows(text) {
    const rows = []; let row = [], cell = '', q = false;
    text = String(text || '').replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',' || c === ';' || c === '\t') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
  }
  function parseCsvProgramme(text, fileName) {
    const rows = parseCsvRows(text);
    if (!rows.length) return { error: 'The file is empty.' };
    const head = rows[0].map((h) => String(h).trim().toLowerCase());
    const col = (...names) => head.findIndex((h) => names.includes(h));
    const ci = { day: col('day', 'session', 'workout'), code: col('code', 'order', 'id'), name: col('exercise', 'name', 'exercise name'), sets: col('sets'), reps: col('reps', 'rep range'), tempo: col('tempo'), rest: col('rest', 'rest (m:ss)'), note: col('note', 'notes', 'coach note'), section: col('section'), kind: col('type', 'kind') };
    if (ci.name < 0 || ci.sets < 0) return { error: 'The first row needs column headings, including "exercise" and "sets". Download the template to see the layout.' };
    const res = { name: (fileName || '').replace(/\.[^.]+$/, ''), days: [], warnings: [] };
    const byName = {};
    rows.slice(1).forEach((r, i) => {
      const get = (k) => (ci[k] >= 0 ? String(r[ci[k]] ?? '').trim() : '');
      const name = get('name');
      if (!name) { res.warnings.push('Row ' + (i + 2) + ' skipped: no exercise name'); return; }
      const dayName = get('day') || 'Day 1';
      if (!byName[dayName]) { byName[dayName] = { name: dayName, exercises: [] }; res.days.push(byName[dayName]); }
      const day = byName[dayName];
      const sets = Math.min(20, Math.max(1, parseInt(get('sets'), 10) || 3));
      day.exercises.push({ code: get('code') || nextCode(day.exercises), name, sets, reps: get('reps'), tempo: get('tempo'), note: get('note'), section: get('section'), rest_seconds: parseRestList(get('rest'), sets), kind: kindFromText(get('kind')) || inferKind(name, get('reps')) });
    });
    if (!res.days.length) return { error: 'No exercises found in the file.' };
    return { parsed: res };
  }
  function loadScript(src) {
    return new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load the Excel reader. Save the file as CSV and try again.')); document.head.appendChild(s); });
  }
  async function handleSheetFile(file) {
    const I = S.imp; I.msg = null;
    try {
      let text;
      if (/\.xlsx?$/i.test(file.name)) {
        if (!window.XLSX) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
        const wb = window.XLSX.read(await file.arrayBuffer(), { type: 'array' });
        text = window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
      } else text = await file.text();
      const r = parseCsvProgramme(text, file.name);
      if (r.error) { I.msg = { type: 'err', text: r.error }; render(); return; }
      I.parsed = r.parsed; I.day = 0; render(); window.scrollTo(0, 0);
    } catch (e) { I.msg = { type: 'err', text: friendlyError(e) }; render(); }
  }

  function impHeader(eyebrow, title) {
    return `<header class="topbar"><div class="topbar-row">
        <button class="icon-btn" data-action="go-home" aria-label="Back to workouts">${ICON.back}</button>
        <div style="flex:1;min-width:0"><span class="eyebrow">${esc(eyebrow)}</span><h1 class="display" style="font-size:22px">${esc(title)}</h1></div>
      </div></header>`;
  }

  function viewImport() {
    const I = S.imp;
    if (I.parsed) return viewEditor();
    const msg = I.msg ? `<div class="msg ${I.msg.type}" role="alert">${esc(I.msg.text)}</div>` : '';
    if (I.mode === 'choose') {
      return impHeader('Programme', 'New programme') + `<div class="content">
        <p class="sub" style="margin:0;font-size:15px">Choose how to set up your programme. You can change anything afterwards.</p>
        <button class="choice" data-action="imp-mode" data-mode="new">${ICON.fwd}<b>Build it yourself</b><span>Pick from popular exercises or type your own, then set sets, reps and rest.</span></button>
        <button class="choice" data-action="imp-mode" data-mode="import">${ICON.fwd}<b>Paste from AI</b><span>Convert your coach's programme with Claude or ChatGPT, then paste it in.</span></button>
        <button class="choice" data-action="imp-mode" data-mode="csv">${ICON.fwd}<b>Upload a spreadsheet</b><span>A CSV or Excel file with one row per exercise. There's a template to start from.</span></button>
      </div>`;
    }
    if (I.mode === 'csv') {
      return impHeader('New programme', 'Upload a spreadsheet') + `<div class="content">
        <div class="card">
          <h2 class="section-label">Step 1: use this layout</h2>
          <p class="sub" style="margin:0;font-size:14px;color:var(--text-2)">One row per exercise, with these column headings: <b>day, code, exercise, sets, reps, tempo, rest, note</b>. Exercises sharing a letter (B1, B2) become a superset.</p>
          <button class="btn btn-outline" data-action="csv-template">Download the template (CSV)</button>
        </div>
        <div class="card">
          <h2 class="section-label">Step 2: choose your file</h2>
          <label class="imp-full" style="font-size:14px">CSV or Excel file
            <input class="field" id="csv-file" type="file" accept=".csv,.xlsx,.xls,text/csv" style="padding:10px;height:auto">
          </label>
        </div>
        ${msg}
      </div>`;
    }
    return impHeader('New programme', 'Paste from AI') + `<div class="content">
        <div class="card">
          <h2 class="section-label">Step 1: convert with AI</h2>
          <p class="sub" style="margin:0;font-size:14px;color:var(--text-2)">Copy this prompt, paste it into Claude or ChatGPT with your programme (text or screenshots) and copy back the answer.</p>
          <button class="btn btn-outline" data-action="copy-prompt">Copy AI prompt</button>
        </div>
        <div class="form">
          <label>Step 2: paste the converted programme
            <textarea class="field" id="imp-text" data-input="imp-text" spellcheck="false" placeholder="BLOCK: Block 2&#10;DAY: Day 1 - Lower&#10;A1 | Back squat | 4 | 4-6 | 3-1-1-0 | 3:00 | Note&#10;B1 | RDL | 3 | 8-10 | | 0:00 |&#10;B2 | Lunge | 3 | 10/leg | | 2:00 |">${esc(I.text)}</textarea>
          </label>
          ${msg}
          <button class="btn btn-primary btn-block" data-action="parse">Read programme</button>
        </div>
      </div>`;
  }

  function viewEditor() {
    const I = S.imp, P = I.parsed;
    const d = P.days[I.day] || P.days[0];
    const msg = I.msg ? `<div class="msg ${I.msg.type}" role="alert">${esc(I.msg.text)}</div>` : '';
    const editing = I.mode === 'edit';
    const title = editing ? 'Edit programme' : (I.mode === 'new' ? 'Build your programme' : 'Check your programme');
    const header = impHeader(editing ? (S.data.block?.name || 'Programme') : 'New programme', title);
    const cur = S.data.block;
    if (I.confirm === 'replace' && cur) {
      return header + `<div class="content">
        <div class="card"><b style="font-size:17px">Replace ${esc(cur.name)}?</b>
          <span class="sub" style="font-size:14px">You're on week ${S.autoWeek} of ${cur.weeks}. ${esc(P.name || 'This programme')} becomes your active programme and starts at week 1. Everything you've logged is kept, and last time's numbers carry over for exercises with the same name.</span></div>
        ${msg}
        <div style="display:flex;gap:8px">
          <button class="btn btn-outline" style="flex:1;height:50px" data-action="imp-cancel">Cancel</button>
          <button class="btn btn-primary" style="flex:2;height:50px" data-action="imp-commit" ${I.busy ? 'disabled' : ''}>${I.busy ? 'Saving…' : 'Replace programme'}</button>
        </div></div>`;
    }
    if (I.confirm === 'delete') {
      return header + `<div class="content">
        <div class="card"><b style="font-size:17px">Delete logged sets?</b>
          <span class="sub" style="font-size:14px">You removed ${I.lostEx} exercise${I.lostEx === 1 ? '' : 's'} with ${I.lostLogs} logged set${I.lostLogs === 1 ? '' : 's'}. Saving deletes those sets for good. Export a backup first from the menu if you might want them.</span></div>
        ${msg}
        <div style="display:flex;gap:8px">
          <button class="btn btn-outline" style="flex:1;height:50px" data-action="imp-cancel">Go back</button>
          <button class="btn btn-primary" style="flex:2;height:50px" data-action="imp-commit" ${I.busy ? 'disabled' : ''}>${I.busy ? 'Saving…' : 'Save and delete them'}</button>
        </div></div>`;
    }
    const count = P.days.reduce((t, x) => t + x.exercises.length, 0);
    const intro = I.mode === 'import' || I.mode === 'csv'
      ? `<div class="msg ok">Found ${P.days.length} day${P.days.length === 1 ? '' : 's'} and ${count} exercises. Check everything and fix anything that was misread.</div>`
      : (editing ? '<div class="msg info">Changes apply from now on. Your logged history is kept, except for exercises you remove.</div>' : '');
    const exHtml = d ? d.exercises.map((e, j) => {
      const prev = d.exercises[j - 1];
      const sameAsPrev = prev && letterOf(prev.code) && letterOf(prev.code) === letterOf(e.code);
      return `<div class="imp-ex ${sameAsPrev ? 'ss-linked' : ''}">
          ${sameAsPrev ? '<span class="ss-label">Superset with the exercise above</span>' : ''}
          <div class="imp-head">
            <label class="imp-full" style="width:64px">Code<input class="field" id="ie-${I.day}-${j}-code" data-input="imp-ex" data-j="${j}" data-f="code" value="${esc(e.code)}" autocapitalize="characters"></label>
            <label class="imp-full" style="flex:1;min-width:0">Exercise<input class="field" id="ie-${I.day}-${j}-name" data-input="imp-ex" data-j="${j}" data-f="name" list="ex-library" value="${esc(e.name)}" placeholder="Start typing, e.g. Bench Press" autocomplete="off"></label>
          </div>
          <div class="imp-grid">
            <label>Sets<input class="field" id="ie-${I.day}-${j}-sets" data-input="imp-ex" data-j="${j}" data-f="sets" inputmode="numeric" value="${esc(e.sets)}"></label>
            <label>Reps<input class="field" id="ie-${I.day}-${j}-reps" data-input="imp-ex" data-j="${j}" data-f="reps" value="${esc(e.reps)}" placeholder="8-12"></label>
            <label>Tempo<input class="field" id="ie-${I.day}-${j}-tempo" data-input="imp-ex" data-j="${j}" data-f="tempo" value="${esc(e.tempo)}" placeholder="optional"></label>
          </div>
          <label class="imp-full">Rest after each set<input class="field" id="ie-${I.day}-${j}-rest" data-input="imp-ex" data-j="${j}" data-f="rest" value="${esc(e.rest_seconds.map(fmt).join(', '))}" placeholder="2:00"></label>
          <label class="imp-full">Type<select class="field" id="ie-${I.day}-${j}-kind" data-input="imp-ex" data-j="${j}" data-f="kind">${Object.entries(KIND_NAMES).map(([v, l]) => `<option value="${v}" ${(e.kind || 'weight') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="imp-full">Note<input class="field" id="ie-${I.day}-${j}-note" data-input="imp-ex" data-j="${j}" data-f="note" value="${esc(e.note)}" placeholder="optional"></label>
          <div class="imp-tools">
            ${j > 0 && !sameAsPrev ? `<button class="btn btn-ghost" data-action="imp-ss" data-j="${j}">Superset with above</button>` : '<span></span>'}
            <span style="display:flex;gap:4px">
              <button class="icon-btn" data-action="imp-up" data-j="${j}" aria-label="Move ${esc(e.name || 'exercise')} up" ${j === 0 ? 'disabled' : ''}>${ICON.up}</button>
              <button class="icon-btn" data-action="imp-down" data-j="${j}" aria-label="Move ${esc(e.name || 'exercise')} down" ${j === d.exercises.length - 1 ? 'disabled' : ''}>${ICON.down}</button>
              <button class="icon-btn danger" data-action="imp-del" data-j="${j}" aria-label="Remove ${esc(e.name || 'exercise')}">${ICON.trash}</button>
            </span>
          </div>
        </div>`;
    }).join('') : '';
    return header + `<div class="content">
      ${I.fromShare && I.msg && I.msg.type === 'ok' ? `<div class="msg ok">${esc(I.msg.text)}</div>` : intro}
      ${P.warnings && P.warnings.length ? `<div class="msg err">${P.warnings.map(esc).join('<br>')}</div>` : ''}
      <div class="form">
        <div style="display:grid;grid-template-columns:3fr 1fr;gap:8px">
          <label>Programme name<input class="field" id="imp-name" data-input="imp-name" value="${esc(P.name)}" placeholder="e.g. Winter block"></label>
          <label>Weeks<input class="field" id="imp-weeks" inputmode="numeric" data-input="imp-weeks" value="${esc(I.weeks)}"></label>
        </div>
      </div>
      <div class="day-tabs">${P.days.map((x, i) => `<button class="btn ${i === I.day ? 'on' : ''}" data-action="imp-day" data-i="${i}" aria-pressed="${i === I.day}">${esc(x.name || 'Day ' + (i + 1))}</button>`).join('')}
        <button class="btn" data-action="imp-add-day">+ Day</button></div>
      ${d ? `<div style="display:flex;gap:8px;align-items:flex-end">
        <label class="imp-full" style="flex:1;font-size:13px">Day name<input class="field" id="imp-dayname-${I.day}" data-input="imp-dayname" value="${esc(d.name)}"></label>
        ${P.days.length > 1 ? '<button class="btn btn-danger" data-action="imp-del-day" style="height:48px">Delete day</button>' : ''}
      </div>` : ''}
      ${exHtml}
      <button class="btn btn-outline btn-block" data-action="imp-add-ex">+ Add exercise</button>
      <p class="sub" style="margin:0">Tip: exercises sharing a letter (B1, B2) are a superset, done back to back with the rest after the last one.</p>
      ${msg}
      <div style="display:flex;gap:8px">
        <button class="btn btn-outline" style="flex:1;height:50px" data-action="imp-back">${editing ? 'Cancel' : 'Back'}</button>
        <button class="btn btn-primary" style="flex:2;height:50px" data-action="imp-save" ${I.busy ? 'disabled' : ''}>${I.busy ? 'Saving…' : (editing ? 'Save changes' : 'Save programme')}</button>
      </div>
      <datalist id="ex-library">${EXERCISE_LIBRARY.map((n) => `<option value="${esc(n)}"></option>`).join('')}</datalist>
    </div>`;
  }

  // ---------- actions ----------
  async function saveSet(ex, n, patch) {
    const k = logKey(ex.id, S.week, n);
    const prev = S.logs[k];
    const row = { exercise_id: ex.id, week: S.week, set_number: n, weight: prev?.weight ?? null, reps: prev?.reps ?? null, rest_seconds: prev?.rest_seconds ?? null, done: prev?.done ?? false, ...patch };
    S.logs[k] = { ...(prev || {}), ...row, logged_at: prev?.logged_at || new Date().toISOString() };
    if (S.queue && S.queue.length) { enqueue('log', row); saveCache(); flushQueue(); return; }
    try {
      const saved = await S.api.upsertLog(row);
      S.logs[k] = saved; saveCache();
    } catch (e) {
      if (isNetworkError(e)) { enqueue('log', row); S.offline = true; saveCache(); render(); }
      else { if (prev) S.logs[k] = prev; else delete S.logs[k]; toast('Not saved. ' + friendlyError(e)); }
    }
  }

  async function saveNote(ex, patch) {
    const k = ex.id + '|' + S.week; const prev = S.notes[k];
    const row = { exercise_id: ex.id, week: S.week, rpe: prev?.rpe ?? null, note: prev?.note ?? '', ...patch };
    S.notes[k] = { ...(prev || {}), ...row };
    if (S.queue && S.queue.length) { enqueue('note', row); saveCache(); flushQueue(); return; }
    try { S.notes[k] = await S.api.upsertNote(row); saveCache(); }
    catch (e) {
      if (isNetworkError(e)) { enqueue('note', row); S.offline = true; saveCache(); render(); }
      else { if (prev) S.notes[k] = prev; else delete S.notes[k]; toast('Note not saved. ' + friendlyError(e)); render(); }
    }
  }

  async function logRow(ex, n) {
    unlockAudio();
    const st = currentStation(); if (!st || !ex) return;
    const row = stationRows(st).find((r) => r.ex.id === ex.id && r.n === n); if (!row) return;
    const k = logKey(ex.id, S.week, n);
    const log = S.logs[k];
    if (log?.done) { await saveSet(ex, n, { done: false }); render(); return; }
    const info = lastInfo(ex);
    const dr = S.drafts[k] || {};
    const kind = kindOf(ex);
    const weight = kind === 'weight' ? (num(dr.weight) ?? log?.weight ?? proposedWeight(ex, n, info) ?? null) : null;
    const reps = kind === 'check' ? null : (num(dr.reps) ?? log?.reps ?? lastSet(info, n)?.reps ?? null);
    const rest = restAfter(st, row);
    delete S.drafts[k];
    const p = saveSet(ex, n, { weight, reps, rest_seconds: rest, done: true });
    S.justLogged = k; setTimeout(() => { if (S.justLogged === k) S.justLogged = null; }, 500);
    if (rest > 0) startTimer(rest); else if (S.timer.state !== 'idle') stopTimer();
    render();
    await p; render();
  }

  function finishToHome(msg) {
    stopTimer(); keepAwake(false);
    refreshWeek();
    S.view = 'home'; S.overview = false; S.restOpen = false; S.timerEdit = false;
    render(); window.scrollTo(0, 0);
    if (msg) toast(msg);
  }

  function openWorkout(dayId, stIdx) {
    S.dayId = dayId;
    const sts = stationsFor(dayId);
    if (stIdx === undefined) { const f = sts.findIndex((s) => !stationDone(s)); stIdx = f < 0 ? 0 : f; }
    S.st = stIdx; S.overview = false; S.drafts = {}; S.restOpen = false; S.timerEdit = false; S.view = 'workout';
    keepAwake(true); render(); window.scrollTo(0, 0);
  }

  async function onClick(ev) {
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    if (el.hasAttribute('disabled')) return;
    const a = el.dataset.action;
    if ((a === 'close-ov' || a === 'close-menu') && ev.target.closest('[data-stop]') && (el.classList.contains('sheet-backdrop') || el.classList.contains('drawer-backdrop'))) return;
    const st = S.view === 'workout' ? currentStation() : null;
    switch (a) {
      case 'pw-toggle': {
        const f = document.querySelector('form[data-form]');
        if (f) { const d = new FormData(f); S.auth.vals = { name: d.get('name') || '', email: d.get('email') || '', pw: d.get('password') || '', pw2: d.get('password2') || '' }; }
        S.auth.showPw = !S.auth.showPw; render(); break;
      }
      case 'auth-mode': S.auth.mode = el.dataset.mode; S.auth.msg = null; if (S.auth.vals) { S.auth.vals.pw = ''; S.auth.vals.pw2 = ''; } render(); break;
      case 'signout':
        if (S.queue && S.queue.length) { toast(`${S.queue.length} change${S.queue.length === 1 ? '' : 's'} not synced yet. Get online first, then sign out.`); break; }
        S.menu = false; stopTimer(); S.social = null; if (!S.api.demo) clearLocal(S.uid); S.uid = null; await S.api.signOut(); if (S.api.demo) { await loadData(); await loadSocial(); S.view = 'home'; } else { S.view = 'auth'; } render(); break;
      case 'menu': S.menu = true; render(); break;
      case 'close-menu': S.menu = false; render(); break;
      case 'tab-home': S.view = 'home'; S.menu = false; render(); window.scrollTo(0, 0); break;
      case 'tab-progress': S.view = 'progress'; S.menu = false; render(); window.scrollTo(0, 0); break;
      case 'prog-toggle': S.progOpen = S.progOpen === el.dataset.ex ? null : el.dataset.ex; render(); break;
      case 'skip-week': S.manualWeek = S.week + 1; S.menu = false; refreshWeek(); render(); toast('Moved on to week ' + S.week); break;
      case 'week': S.week = Math.min(Math.max(S.data.block.weeks, S.autoWeek), Math.max(1, S.week + Number(el.dataset.d))); S.openDay = undefined; render(); break;
      case 'week-now': S.week = S.autoWeek; S.openDay = undefined; render(); break;
      case 'week-now-workout': S.week = S.autoWeek; S.drafts = {}; S.restOverride = {}; render(); break;
      case 'toggle-day': S.openDay = S.openDay === el.dataset.day ? null : el.dataset.day; render(); break;
      case 'open-ex': openWorkout(el.dataset.day, stationIndexOf(el.dataset.day, el.dataset.ex)); break;
      case 'open-day': openWorkout(el.dataset.day); break;
      case 'go-home':
        if (S.view === 'workout') { finishToHome(); break; }
        S.menu = false; S.view = 'home'; S.imp.msg = null; render(); window.scrollTo(0, 0); break;
      case 'go-import': S.menu = false; S.imp = newImp('import'); S.view = 'import'; render(); window.scrollTo(0, 0); break;
      case 'go-new': S.menu = false; S.imp = newImp('choose'); S.view = 'import'; render(); window.scrollTo(0, 0); break;
      case 'go-build': S.menu = false; S.imp = newImp('new'); S.imp.parsed = { name: '', warnings: [], days: [{ name: 'Day 1', exercises: [blankExercise([])] }] }; S.view = 'import'; render(); window.scrollTo(0, 0); break;
      case 'go-edit': S.menu = false; S.imp = newImp('edit'); S.imp.parsed = draftFromData(); S.imp.weeks = S.data.block.weeks; S.view = 'import'; render(); window.scrollTo(0, 0); break;
      case 'export': {
        S.menu = false; render();
        try {
          const data = await S.api.exportAll();
          const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a'); link.href = url; link.download = 'workout-backup-' + todayISO() + '.json';
          document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) { toast('Export failed: ' + (e.message || 'error')); }
        break;
      }
      case 'log': await logRow(exById(el.dataset.ex), Number(el.dataset.n)); break;
      case 'done-set': {
        const rows = stationRows(st); const i = currentRowIdx(rows);
        if (i >= 0) { await logRow(rows[i].ex, rows[i].n); const c = document.querySelector('.set.current'); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        break;
      }
      case 'rest': {
        const ex = exById(el.dataset.ex); const n = Number(el.dataset.n);
        const k = logKey(ex.id, S.week, n);
        S.restOverride[k] = Math.max(0, Math.min(900, restFor(ex, n) + Number(el.dataset.d)));
        if (S.logs[k]?.done) saveSet(ex, n, { rest_seconds: S.restOverride[k] });
        render(); break;
      }
      case 'rest-toggle': S.restOpen = !S.restOpen; render(); break;
      case 'timer-edit': S.timerEdit = true; render(); break;
      case 't-adj': {
        const d = Number(el.dataset.d);
        if (S.timerEdit) { S.timerEdit = false; }
        if (S.timer.state === 'running') { S.timer.end = Math.max(Date.now() + 1000, S.timer.end + d * 1000); updateTimerDom(); break; }
        const p = restPoint();
        if (p) { const k = logKey(p.row.ex.id, S.week, p.row.n); S.restOverride[k] = Math.max(0, Math.min(900, p.secs + d)); }
        if (S.timer.state === 'go') S.timer.state = 'idle';
        render(); break;
      }
      case 't-main':
        unlockAudio(); S.timerEdit = false;
        if (S.timer.state === 'running') { stopTimer(); render(); }
        else { const secs = idleTimerSeconds(); if (secs > 0) startTimer(secs); render(); }
        break;
      case 'prev': if (S.st > 0) { S.st--; S.restOpen = false; S.timerEdit = false; render(); window.scrollTo(0, 0); } break;
      case 'next': {
        const sts = stationsFor(S.dayId);
        if (S.st < sts.length - 1) { S.st++; S.restOpen = false; S.timerEdit = false; render(); window.scrollTo(0, 0); }
        else { S.view = 'summary'; S.overview = false; render(); window.scrollTo(0, 0); }
        break;
      }
      case 'summary-back': S.view = 'workout'; { const sts = stationsFor(S.dayId); const f = sts.findIndex((s) => !stationDone(s)); if (f >= 0) S.st = f; } render(); window.scrollTo(0, 0); break;
      case 'summary-done': finishToHome('Workout saved'); break;
      case 'open-ov': S.overview = true; render(); break;
      case 'close-ov': S.overview = false; render(); break;
      case 'jump': S.st = Number(el.dataset.i); S.overview = false; S.restOpen = false; S.timerEdit = false; render(); window.scrollTo(0, 0); break;
      case 'copy-prompt':
        try { await navigator.clipboard.writeText(AI_PROMPT); toast('Prompt copied'); }
        catch (e) { S.imp.text = AI_PROMPT; render(); toast('Copy failed: the prompt is in the box below instead'); }
        break;
      case 'parse': {
        const p = parseProgramme(S.imp.text);
        if (!p.days.length || !p.days.some((d) => d.exercises.length)) { S.imp.msg = { type: 'err', text: 'No exercises found. Each exercise line needs: code | name | sets | reps.' }; render(); break; }
        S.imp.parsed = p; S.imp.day = 0; S.imp.msg = null; render(); window.scrollTo(0, 0); break;
      }
      case 'theme': setTheme(el.dataset.mode); render(); break;
      case 'rpe': {
        const ex = exById(el.dataset.ex); if (!ex) break;
        const v = Number(el.dataset.v), cur = Number(S.notes[ex.id + '|' + S.week]?.rpe);
        const p = saveNote(ex, { rpe: cur === v ? null : v }); render(); await p; break;
      }
      case 'acct-restore-cancel': S.acct.restore = null; render(); break;
      case 'acct-restore-go': {
        const A = S.acct; A.busyR = true; A.dataMsg = null; render();
        try { const r = await S.api.restoreBackup(A.restore.data, !S.data.block); await loadData(); A.restore = null; A.dataMsg = { type: 'ok', text: `Restored ${r.blocks} programme${r.blocks === 1 ? '' : 's'} and ${r.sets} logged sets.` }; }
        catch (e) { A.dataMsg = { type: 'err', text: 'Restore failed. ' + friendlyError(e) }; }
        A.busyR = false; render(); break;
      }
      case 'acct-del-start': S.acct.confirmDelete = true; S.acct.delMsg = null; render(); break;
      case 'acct-del-cancel': S.acct.confirmDelete = false; render(); break;
      case 'acct-del-go': {
        const A = S.acct;
        if (String(document.getElementById('ac-del')?.value || '').trim().toUpperCase() !== 'DELETE') { A.delMsg = { type: 'err', text: 'Type DELETE to confirm.' }; render(); break; }
        A.busyD = true; render();
        try {
          const uid = S.uid; await S.api.deleteAccount(); clearLocal(uid);
          S.social = null; S.queue = []; S.uid = null; S.acct = {};
          if (S.api.demo) { await loadData(); await loadSocial(); S.view = 'home'; render(); toast('Demo account deleted and reset'); }
          else { S.view = 'auth'; S.auth.mode = 'signin'; S.auth.msg = { type: 'ok', text: 'Your account and all its data have been deleted.' }; render(); }
        } catch (e) { A.delMsg = { type: 'err', text: /delete_my_account|function|schema cache|PGRST20/i.test(String(e.message)) ? 'Account deletion needs a one-time database update: run supabase/update-2.sql in Supabase.' : friendlyError(e) }; A.busyD = false; render(); }
        break;
      }
      case 'go-account':
        S.menu = false; S.acct = {}; S.view = 'account'; render(); window.scrollTo(0, 0);
        try { S.acct.email = await S.api.userEmail(); render(); } catch (e) { /* leave blank */ }
        break;
      case 'acct-pw-toggle': {
        const A = S.acct; A.pw = document.getElementById('ac-pw')?.value || ''; A.pw2 = document.getElementById('ac-pw2')?.value || '';
        A.showPw = !A.showPw; render(); break;
      }
      case 'acct-save-profile': {
        const A = S.acct, so = S.social;
        const name = cleanUsername(document.getElementById('ac-username')?.value);
        const disp = String(document.getElementById('ac-display')?.value || '').trim();
        A.uname = name; A.disp = disp; A.profileMsg = null;
        if (!/^[a-z0-9_]{3,20}$/.test(name)) { A.profileMsg = { type: 'err', text: 'Use 3 to 20 lowercase letters, numbers or _.' }; render(); break; }
        A.busyP = true; render();
        try {
          so.profile = await S.api.updateProfile(name, disp); A.uname = undefined; A.disp = undefined;
          A.profileMsg = { type: 'ok', text: 'Saved. Friends can now find you as @' + name + '.' };
        } catch (e) { A.profileMsg = { type: 'err', text: /duplicate|23505|unique/i.test(String(e.message || e.code)) ? 'That username is taken. Try another.' : friendlyError(e) }; }
        A.busyP = false; render(); break;
      }
      case 'acct-save-pw': {
        const A = S.acct;
        A.pw = document.getElementById('ac-pw')?.value || ''; A.pw2 = document.getElementById('ac-pw2')?.value || ''; A.pwMsg = null;
        if (A.pw.length < 10) { A.pwMsg = { type: 'err', text: 'Use at least 10 characters.' }; render(); break; }
        if (A.pw !== A.pw2) { A.pwMsg = { type: 'err', text: "The two passwords don't match." }; render(); break; }
        A.busyW = true; render();
        try { await S.api.updatePassword(A.pw); A.pw = ''; A.pw2 = ''; A.pwMsg = { type: 'ok', text: 'Password changed. Use the new one next time you sign in.' }; }
        catch (e) { A.pwMsg = { type: 'err', text: /reauth|nonce|recent/i.test(String(e.message)) ? 'For security, sign out and back in, then change your password straight away.' : friendlyError(e) }; }
        A.busyW = false; render(); break;
      }
      case 'tab-shared':
        S.view = 'shared'; S.menu = false; if (S.social) S.social.msg = null; render(); window.scrollTo(0, 0);
        try { await refreshShares(); render(); } catch (e) { /* keep what we have */ }
        break;
      case 'sh-save-username': {
        const so = S.social;
        const name = cleanUsername(document.getElementById('sh-username')?.value);
        const disp = String(document.getElementById('sh-display')?.value || '').trim();
        so.draftName = name; so.draftDisplay = disp;
        if (!/^[a-z0-9_]{3,20}$/.test(name)) { so.msg = { type: 'err', text: 'Use 3 to 20 lowercase letters, numbers or _.' }; render(); break; }
        so.busy = true; so.msg = null; render();
        try { so.profile = await S.api.createProfile(name, disp); so.msg = { type: 'ok', text: 'Username saved. Friends can now send you workouts at @' + name + '.' }; }
        catch (e) { so.msg = { type: 'err', text: /duplicate|23505|unique/i.test(String(e.message || e.code)) ? 'That username is taken. Try another.' : friendlyError(e) }; }
        so.busy = false; render(); break;
      }
      case 'go-share':
        S.menu = false;
        if (!S.social || !S.social.enabled) {
          if (S.offline || !navigator.onLine) { toast('Sharing needs signal. Try again when you are online.'); render(); break; }
          toast('Connecting to sharing...'); render(); socialTry = 0; await retrySocial();
          if (!S.social || !S.social.enabled) { toast(S.social && S.social.error ? 'Sharing could not load: ' + S.social.error : 'Sharing is not set up yet. Run supabase/social.sql (see README).'); render(); break; }
          if (!S.social.profile) { S.view = 'shared'; render(); toast('Choose a username first'); break; }
        }
        if (!S.social.profile) { S.view = 'shared'; render(); toast('Choose a username first'); break; }
        S.share = { what: S.dayId && S.view === 'workout' ? S.dayId : 'all', to: '', msg: null, busy: false };
        S.view = 'share'; render(); window.scrollTo(0, 0); break;
      case 'sh-pick': S.share.what = el.dataset.v; S.share.to = document.getElementById('sh-to')?.value || S.share.to; render(); break;
      case 'sh-send': {
        const sh = S.share;
        sh.to = cleanUsername(document.getElementById('sh-to')?.value);
        if (!sh.to) { sh.msg = { type: 'err', text: "Type your friend's username." }; render(); break; }
        if (S.social.profile && sh.to === S.social.profile.username) { sh.msg = { type: 'err', text: "That's your own username." }; render(); break; }
        sh.busy = true; sh.msg = null; render();
        try {
          const friend = await S.api.findProfile(sh.to);
          if (!friend) { sh.msg = { type: 'err', text: `No one has the username @${sh.to}. Check the spelling with your friend.` }; }
          else {
            const draft = draftFromData();
            let payload, name;
            if (sh.what === 'all') { name = draft.name; payload = { kind: 'programme', name, days: draft.days.map(shareableDay) }; }
            else { const d = draft.days.find((x) => x.id === sh.what); name = d.name; payload = { kind: 'day', name, days: [shareableDay(d)] }; }
            await S.api.sendShare(friend.user_id, name, payload);
            S.view = 'shared'; render(); toast(`Sent to @${friend.username}`);
          }
        } catch (e) { sh.msg = { type: 'err', text: 'Not sent. ' + friendlyError(e) }; }
        sh.busy = false; render(); break;
      }
      case 'sh-delete': {
        try { await S.api.deleteShare(el.dataset.id); await refreshShares(); render(); toast('Deleted'); }
        catch (e) { toast('Not deleted. ' + friendlyError(e)); }
        break;
      }
      case 'sh-add': {
        const s = S.social.shares.find((x) => x.id === el.dataset.id); if (!s) break;
        const p = s.programme || {};
        const days = (p.days || []).map((d) => ({ name: d.name, exercises: (d.exercises || []).map((e) => ({ code: e.code || '', name: e.name || '', sets: Number(e.sets) || 3, reps: e.reps || '', tempo: e.tempo || '', note: e.note || '', section: e.section || '', kind: e.kind || inferKind(e.name, e.reps), rest_seconds: Array.isArray(e.rest_seconds) && e.rest_seconds.length ? e.rest_seconds.slice() : parseRestList('', Number(e.sets) || 3) })) }));
        if (p.kind === 'day' && S.data.block) {
          // Add the shared day to the current programme, then review in the editor.
          S.imp = newImp('edit'); S.imp.parsed = draftFromData(); S.imp.weeks = S.data.block.weeks;
          days.forEach((d) => S.imp.parsed.days.push(d));
          S.imp.day = S.imp.parsed.days.length - 1;
          S.imp.msg = { type: 'ok', text: `Added "${s.name}" as a new day. Check it, then Save changes.` };
        } else {
          S.imp = newImp('import'); S.imp.parsed = { name: p.name || s.name, warnings: [], days }; S.imp.day = 0;
        }
        S.imp.fromShare = s.id;
        S.view = 'import'; render(); window.scrollTo(0, 0); break;
      }
      case 'imp-mode': {
        const m = el.dataset.mode; S.imp = newImp(m);
        if (m === 'new') S.imp.parsed = { name: '', warnings: [], days: [{ name: 'Day 1', exercises: [blankExercise([])] }] };
        render(); window.scrollTo(0, 0); break;
      }
      case 'csv-template': {
        try {
          const url = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv' }));
          const link = document.createElement('a'); link.href = url; link.download = 'rep-eters-template.csv';
          document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
        } catch (e) { toast('Download failed: ' + friendlyError(e)); }
        break;
      }
      case 'imp-day': S.imp.day = Number(el.dataset.i); render(); break;
      case 'imp-add-day': {
        const P = S.imp.parsed; P.days.push({ name: 'Day ' + (P.days.length + 1), exercises: [blankExercise([])] });
        S.imp.day = P.days.length - 1; render(); break;
      }
      case 'imp-del-day': {
        const P = S.imp.parsed; if (P.days.length < 2) break;
        const gone = P.days.splice(S.imp.day, 1)[0];
        if (gone.id) { S.imp.removedDays.push(gone.id); gone.exercises.forEach((e) => { if (e.id) S.imp.removedEx.push(e.id); }); }
        S.imp.day = Math.max(0, S.imp.day - 1); render(); break;
      }
      case 'imp-add-ex': {
        const day = S.imp.parsed.days[S.imp.day]; day.exercises.push(blankExercise(day.exercises)); render();
        const f = document.getElementById('ie-' + S.imp.day + '-' + (day.exercises.length - 1) + '-name'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
        break;
      }
      case 'imp-del': {
        const gone = S.imp.parsed.days[S.imp.day].exercises.splice(Number(el.dataset.j), 1)[0];
        if (gone && gone.id) S.imp.removedEx.push(gone.id);
        render(); break;
      }
      case 'imp-up': case 'imp-down': {
        const list = S.imp.parsed.days[S.imp.day].exercises; const j = Number(el.dataset.j); const k = a === 'imp-up' ? j - 1 : j + 1;
        if (k < 0 || k >= list.length) break;
        [list[j], list[k]] = [list[k], list[j]]; render(); break;
      }
      case 'imp-ss': {
        // Pair this exercise with the one above: same letter, numbered, and no rest between them.
        const list = S.imp.parsed.days[S.imp.day].exercises; const j = Number(el.dataset.j); const prev = list[j - 1], e = list[j];
        if (!prev) break;
        const L = (String(prev.code || '').trim().toUpperCase().match(/^([A-Z]+)/) || [null, nextCode(list.slice(0, j - 1))])[1];
        const pm = String(prev.code || '').trim().toUpperCase().match(/^[A-Z]+\s*(\d+)$/);
        const n = pm ? Number(pm[1]) : 1;
        prev.code = L + n; e.code = L + (n + 1);
        prev.rest_seconds = prev.rest_seconds.map(() => 0);
        render(); break;
      }
      case 'imp-back':
        if (S.imp.mode === 'edit') { S.view = 'home'; render(); window.scrollTo(0, 0); break; }
        if (S.imp.mode === 'new') { S.imp = newImp('choose'); render(); break; }
        S.imp.parsed = null; S.imp.msg = null; render(); break;
      case 'imp-cancel': S.imp.confirm = null; render(); break;
      case 'imp-save': {
        const I = S.imp, P = I.parsed;
        I.msg = null;
        for (let i = 0; i < P.days.length; i++) {
          const d = P.days[i];
          if (!String(d.name || '').trim()) { I.day = i; I.msg = { type: 'err', text: 'Give every day a name.' }; break; }
          if (!d.exercises.length) { I.day = i; I.msg = { type: 'err', text: `"${d.name}" has no exercises. Add one, or delete the day.` }; break; }
          const k = d.exercises.findIndex((e) => !String(e.name || '').trim());
          if (k >= 0) { I.day = i; I.msg = { type: 'err', text: `Exercise ${k + 1} in "${d.name}" has no name.` }; break; }
        }
        if (I.msg) { render(); break; }
        if (I.mode === 'edit') {
          const gone = new Set(I.removedEx);
          const lost = Object.values(S.logs).filter((l) => gone.has(l.exercise_id) && (l.done || l.weight !== null || l.reps !== null));
          if (lost.length) { I.lostLogs = lost.length; I.lostEx = new Set(lost.map((l) => l.exercise_id)).size; I.confirm = 'delete'; render(); window.scrollTo(0, 0); break; }
          await commitProgramme(); break;
        }
        if (S.data.block) { I.confirm = 'replace'; render(); window.scrollTo(0, 0); break; }
        await commitProgramme(); break;
      }
      case 'imp-commit': await commitProgramme(); break;
    }
  }

  async function commitProgramme() {
    const I = S.imp, P = I.parsed;
    const weeks = Math.min(52, Math.max(1, parseInt(I.weeks, 10) || 12));
    const days = P.days.map((d) => ({ ...d, name: String(d.name).trim(), exercises: d.exercises.map((e) => ({ ...e, name: String(e.name).trim(), code: String(e.code || '').trim().toUpperCase() })) }));
    I.busy = true; I.msg = null; render();
    try {
      if (I.mode === 'edit') {
        await S.api.saveEdits(S.data.block.id, { name: String(P.name || '').trim() || S.data.block.name, weeks, days }, I.removedDays, I.removedEx);
        if (I.fromShare) { try { await S.api.deleteShare(I.fromShare); await refreshShares(); } catch (e) { /* leave it in the inbox */ } }
        await loadData(); S.view = 'home'; render(); window.scrollTo(0, 0); toast('Programme updated');
      } else {
        await S.api.saveBlock({ name: String(P.name || '').trim() || 'Programme from ' + todayISO(), start_date: todayISO(), weeks, days });
        if (I.fromShare) { try { await S.api.deleteShare(I.fromShare); await refreshShares(); } catch (e) { /* leave it in the inbox */ } }
        await loadData(); S.view = 'home'; render(); window.scrollTo(0, 0); toast('Programme saved');
      }
    } catch (e) { I.msg = { type: 'err', text: 'Not saved. ' + friendlyError(e) }; I.confirm = null; render(); }
    I.busy = false;
  }

  function onInput(ev) {
    const el = ev.target; const kind = el.dataset && el.dataset.input; if (!kind) return;
    if (kind === 'weight' || kind === 'reps') {
      const k = logKey(el.dataset.ex, S.week, Number(el.dataset.n));
      S.drafts[k] = { ...(S.drafts[k] || {}), [kind]: el.value };
    } else if (kind === 'note') {
      const k = el.dataset.ex + '|' + S.week; S.notes[k] = { ...(S.notes[k] || { exercise_id: el.dataset.ex, week: S.week, rpe: null }), note: el.value };
    } else if (kind === 'imp-text') S.imp.text = el.value;
    else if (kind === 'imp-name') S.imp.parsed.name = el.value;
    else if (kind === 'imp-dayname') S.imp.parsed.days[S.imp.day].name = el.value;
    else if (kind === 'imp-weeks') S.imp.weeks = el.value;
    else if (kind === 'imp-ex') {
      const e = S.imp.parsed.days[S.imp.day].exercises[Number(el.dataset.j)];
      const f = el.dataset.f;
      if (f === 'sets') { if (el.value.trim() === '') return; const s = Math.min(20, Math.max(1, parseInt(el.value, 10) || 1)); e.sets = s; e.rest_seconds = parseRestList(e.rest_seconds.map(fmt).join(','), s); }
      else if (f === 'rest') e.rest_seconds = parseRestList(el.value, e.sets);
      else if (f === 'kind') { e.kind = el.value; if (el.value === 'check' && e.sets > 1) { e.sets = 1; e.rest_seconds = e.rest_seconds.slice(0, 1); } }
      else e[f] = el.value;
    }
  }

  // Saving an already-ticked set when its numbers are edited afterwards.
  function onChange(ev) {
    const el = ev.target; const kind = el.dataset && el.dataset.input;
    if (el.id === 'csv-file' && el.files && el.files[0]) { handleSheetFile(el.files[0]); return; }
    if (el.id === 'restore-file' && el.files && el.files[0]) {
      const A = S.acct; A.dataMsg = null;
      el.files[0].text().then((t) => {
        let d = null; try { d = JSON.parse(t); } catch (e) { /* not JSON */ }
        if (!d || !Array.isArray(d.blocks) || !Array.isArray(d.exercises)) { A.dataMsg = { type: 'err', text: "That file isn't a Rep-eters backup. Use a file from Export my data." }; render(); return; }
        const exIds = new Set(d.exercises.map((e) => e.id));
        A.restore = { data: d, blocks: d.blocks.length, sets: (d.set_logs || []).filter((l) => exIds.has(l.exercise_id)).length }; render();
      });
      return;
    }
    if (kind === 'note') { const ex = exById(el.dataset.ex); if (ex) saveNote(ex, { note: String(el.value || '').trim() }); return; }
    if (kind === 'imp-ex' && (el.dataset.f === 'sets' || el.dataset.f === 'rest' || el.dataset.f === 'code' || el.dataset.f === 'kind')) { render(); return; }
    if (kind !== 'weight' && kind !== 'reps') return;
    const ex = exById(el.dataset.ex); if (!ex) return;
    const n = Number(el.dataset.n); const k = logKey(ex.id, S.week, n);
    if (S.logs[k]?.done) { saveSet(ex, n, { [kind]: num(el.value) }).then(() => { delete S.drafts[k]; }); }
  }

  // Typed rest time: commit when the box loses focus or on Enter/Done.
  document.addEventListener('focusout', (ev) => { if (ev.target && ev.target.id === 'timer-input' && S.timerEdit) applyTimerInput(ev.target.value); });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && S.menu) { S.menu = false; render(); return; }
    if (ev.target && ev.target.id === 'timer-input') {
      if (ev.key === 'Enter') { ev.preventDefault(); ev.target.blur(); }
      else if (ev.key === 'Escape') { S.timerEdit = false; render(); }
    }
  });

  async function onSubmit(ev) {
    const form = ev.target.closest('form[data-form]'); if (!form) return;
    ev.preventDefault();
    const f = new FormData(form); const mode = form.dataset.form; const A = S.auth;
    A.vals = { name: f.get('name') || '', username: f.get('username') || '', email: f.get('email') || '', pw: f.get('password') || '', pw2: f.get('password2') || '' };
    A.busy = true; A.msg = null; render();
    try {
      if (mode === 'signin') { await S.api.signIn(String(f.get('email')).trim(), String(f.get('password'))); await afterLogin(); }
      else if (mode === 'create') {
        if (f.get('password') !== f.get('password2')) throw new Error('Passwords do not match.');
        if (String(f.get('password')).length < 10) throw new Error('Use at least 10 characters.');
        const uname = cleanUsername(f.get('username'));
        if (!/^[a-z0-9_]{3,20}$/.test(uname)) throw new Error('Pick a username: 3 to 20 lowercase letters, numbers or _.');
        const sess = await S.api.signUp(String(f.get('email')).trim(), String(f.get('password')), String(f.get('name') || '').trim(), uname);
        if (sess) await afterLogin();
        else { A.mode = 'signin'; A.msg = { type: 'ok', text: 'Check your email and click the confirmation link, then sign in.' }; }
      } else if (mode === 'forgot') {
        await S.api.resetPassword(String(f.get('email')).trim());
        A.msg = { type: 'ok', text: 'If that email has an account, a reset link is on its way.' };
      } else if (mode === 'newpw') {
        await S.api.updatePassword(String(f.get('password')));
        A.mode = 'signin'; await afterLogin(); toast('Password updated');
      }
    } catch (e) { A.msg = { type: 'err', text: friendlyError(e) }; }
    if (S.view !== 'auth') A.vals = null;
    A.busy = false; render();
  }

  async function afterLogin() {
    S.view = 'loading'; render();
    try { await loadData(); if (!S.offline) await loadSocial(); S.view = 'home'; }
    catch (e) { S.view = 'auth'; S.auth.msg = { type: 'err', text: 'Signed in, but loading failed: ' + (e.message || 'error') }; }
  }

  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('submit', onSubmit);

  // ---------- start ----------
  (async function boot() {
    render();
    if (!CONFIGURED && !params.has('demo') && CFG.demo !== true) { S.view = 'setup'; render(); return; }
    if (!DEMO && !window.supabase) { S.view = 'setup'; render(); toast('Could not load Supabase library. Check your connection.'); return; }
    S.api = DEMO ? demoApi() : supabaseApi();
    let recovering = /type=recovery/.test(location.hash);
    S.api.onAuth((ev) => {
      if (ev === 'PASSWORD_RECOVERY') { recovering = true; S.auth.mode = 'newpw'; S.view = 'auth'; render(); }
    });
    let sessionErr = null;
    try { S.session = await S.api.session(); } catch (e) { S.session = null; sessionErr = e; }
    let lastUser = null; try { lastUser = localStorage.getItem('rep-last-user'); } catch (e) { /* ignore */ }
    const offlineOk = !DEMO && lastUser && readCache(lastUser) && (navigator.onLine === false || (sessionErr && isNetworkError(sessionErr)));
    if (recovering) { S.auth.mode = 'newpw'; S.view = 'auth'; }
    else if (S.session) { await afterLogin(); }
    else if (offlineOk) { S.uid = lastUser; await afterLogin(); }
    else { S.view = 'auth'; if (sessionErr) S.auth.msg = { type: 'err', text: friendlyError(sessionErr) }; }
    render();
  })();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
