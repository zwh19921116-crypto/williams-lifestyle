// Only active on the private server: the passcode, syncing, chat and the AI helper.
if (CLOUD) {
  const SYNC = `${KEY}:${who}:sync`;
  let meta = { rev: 0, dirty: false }, running = null, timer, edits = 0, shared = null, answer = null, asking = false;
  try { meta = { ...meta, ...JSON.parse(store.get(SYNC)) }; } catch {}
  // If the other person used this browser, their saved copy goes, unless it holds changes that never reached the server.
  PEOPLE.filter((p) => p !== who).forEach((p) => { let left = false; try { left = JSON.parse(store.get(`${KEY}:${p}:sync`)).dirty; } catch {} if (!left) [`${KEY}:${p}`, `${KEY}:${p}:sync`].forEach((k) => localStorage.removeItem(k)); });
  const note = () => store.set(SYNC, JSON.stringify(meta));
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'radio'
    || [...document.querySelectorAll('.add input:not([type=date])')].some((x) => x.value) || [...document.querySelectorAll('.ask textarea')].some((x) => x.value);
  const redraw = () => { if (!typing()) render(); };
  async function call(method, path, body, signal) {
    const isFile = body instanceof FormData; if (shut && !path.startsWith('/api/pin')) throw new Error('Opal is locked.');
    const r = await fetch(path, { method, signal, cache: 'no-store', headers: { 'X-LifeStyle': '1', ...(body && !isFile ? { 'Content-Type': 'application/json' } : {}) }, body: body && !isFile ? JSON.stringify(body) : body });
    if (r.status === 401) { location.href = '/login'; throw new Error('Please sign in again.'); }
    if (r.status === 423) { lockUp(); throw new Error('Opal is locked.'); }
    const data = await r.json().catch(() => ({}));
    if (!r.ok && r.status !== 409) throw new Error(data.error || 'Something went wrong. Try again.');
    return { status: r.status, data };
  }

  /* Passcode. After 20 minutes without use this screen covers Opal, and the server gives nothing until the passcode is typed.
     A workout that is running counts as use. */
  const USED = `${KEY}:${who}:used`, IDLE = 20 * 60000, door = document.body.appendChild(document.createElement('section')); door.id = 'lock'; door.hidden = true; door.setAttribute('role', 'dialog'); door.setAttribute('aria-modal', 'true'); door.setAttribute('aria-label', 'Opal is locked');
  let shut = false, kept = 0, usedAt = +store.get(USED) || 0, pinFresh = false;
  const stale = () => Date.now() - Math.max(usedAt, +store.get(USED) || 0) > IDLE, used = () => { if (shut) return; usedAt = Date.now(); if (usedAt - (+store.get(USED) || 0) > 5000) store.set(USED, usedAt); };
  const cover = (on) => { shut = on; door.hidden = !on; ['#view', '#tabs'].forEach((x) => { $(x).inert = on; }); if (on) document.querySelectorAll('dialog[open]').forEach((d) => d.close()); };
  const pinField = (name, label) => `<label>${label}<input name="${name}" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="off"></label>`;
  const doorHtml = (kind, say = '') => `<div class="pick"><img class="mark" src="icon-192.png" alt=""><h1>${kind === 'new' ? 'Choose a passcode' : 'Opal'}</h1><p class="mut">${kind === 'wait' ? 'One moment' : kind === 'offline' ? 'Opal is locked. Connect to the internet to open it.' : kind === 'new' ? 'Opal asks for it after 20 minutes without use. Keep it to yourself.' : `Type your passcode, ${esc(who)}.`}</p>
    ${kind === 'new' ? `<form data-form="pinset">${pinField('pin', '6 numbers')}${pinField('again', 'Type it again')}<p role="alert" class="bad">${esc(say)}</p><button class="btn wide">Save passcode</button></form>` : kind === 'ask' ? `<form data-form="pin">${pinField('pin', 'Passcode')}<p role="alert" class="bad">${esc(say)}</p><button class="btn wide">Open</button></form><a class="link" href="/auth/start">Forgot it? Sign in with Google</a>` : kind === 'offline' ? '<button class="btn wide" data-act="tryDoor">Try again</button>' : ''}</div>`;
  const showDoor = (kind, say) => { door.innerHTML = doorHtml(kind, say); const i = door.querySelector('input'); if (i) i.focus(); };
  function lockUp() { if (shut) return; if (rec) { rec.drop = true; if (rec.end) rec.end(); } cover(true); askDoor(); }
  const openUp = () => { cover(false); door.innerHTML = ''; used(); kept = Date.now(); document.dispatchEvent(new Event('visibilitychange')); loadFeatures(); };
  async function askDoor() {
    showDoor('wait');
    try { const d = (await call('GET', '/api/pin')).data; pinFresh = d.fresh; if (!d.set) showDoor('new'); else if (d.open) openUp(); else showDoor('ask'); } catch { showDoor(navigator.onLine ? 'ask' : 'offline'); }
  }
  acts.tryDoor = askDoor;
  acts.lockNow = async () => { try { await call('POST', '/api/pin/lock'); lockUp(); } catch (e) { toast(e.message); } };
  ['pointerdown', 'keydown', 'scroll'].forEach((x) => document.addEventListener(x, used, { passive: true, capture: true }));
  const watch = () => {
    if (shut) return; if (stale()) { lockUp(); return; }
    if (run && !run.over && !run.paused) used(); if (usedAt > kept && Date.now() - kept > 60000) { kept = Date.now(); call('POST', '/api/pin/keep').catch(() => {}); }
  };
  setInterval(watch, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(); });
  document.addEventListener('input', (e) => { const f = e.target.form; if (f && f.dataset.form === 'pin' && e.target.value.length === 6) f.requestSubmit(); });
  document.addEventListener('submit', async (e) => {
    const f = e.target, form = f.dataset.form; if (!['pin', 'pinset', 'pinchange'].includes(form)) return; e.preventDefault(); if (f.dataset.busy) return; f.dataset.busy = '1';
    const say = (t) => { f.querySelectorAll('input').forEach((i) => { i.value = ''; }); f.querySelector('[role=alert]').textContent = t; f.querySelector('input').focus(); };
    try {
      if (form !== 'pin' && f.pin.value !== f.again.value) { say('Those two did not match. Try again.'); return; }
      await call(form === 'pin' ? 'POST' : 'PUT', '/api/pin', { pin: f.pin.value, ...(f.old ? { old: f.old.value } : {}) });
      if (form === 'pinchange') { pinFresh = false; render(); toast('Passcode changed. Your other devices will ask for the new one.'); } else openUp();
    } catch (x) { say(navigator.onLine ? x.message : 'You are offline. Opal needs the internet to open.'); } finally { delete f.dataset.busy; }
  });
  lockBox = () => `<h2>Passcode</h2><section class="card me"><p class="mut">Opal locks after 20 minutes without use.</p><button class="btn alt wide" data-act="lockNow">Lock now</button><details><summary>Change passcode</summary><form data-form="pinchange">${pinFresh ? '' : pinField('old', 'Current passcode')}<div class="two">${pinField('pin', 'New, 6 numbers')}${pinField('again', 'Type it again')}</div><p role="alert" class="bad"></p><button class="btn wide">Change it</button></form></details></section>`;

  /* Which features each person sees. VZI is the admin. */
  const FEATURES = { opal: 'Talking to Opal', fitness: 'Fitness, meals and groceries', hustle: 'Side hustle', progress: 'Progress', planning: 'Planning', chat: 'Chat and voice messages' };
  let rights = null;
  const takeRights = (d) => { rights = d; const next = d.off[who] || [], was = JSON.stringify(hidden); store.set(`${KEY}:${who}:off`, JSON.stringify(next)); hidden = next; if (JSON.stringify(next) !== was) redraw(); const b = $('#adminbox'); if (b && !b.contains(document.activeElement)) b.innerHTML = adminHtml(); };
  async function loadFeatures() { try { const d = (await call('GET', '/api/features')).data; if (JSON.stringify(d) !== JSON.stringify(rights)) takeRights(d); } catch {} }
  const adminHtml = () => (!rights || !rights.admin ? '' : `<h2>Who sees what</h2>${PEOPLE.map((p) => `<section class="card me"><h3>${p}</h3>${Object.entries(FEATURES).map(([f, l]) => `<label class="switch"><span>${l}</span><input type="checkbox" role="switch" data-feature="${f}" data-person="${p}" aria-label="${l} for ${p}" ${rights.off[p].includes(f) ? '' : 'checked'}></label>`).join('')}</section>`).join('')}<p class="mut">Switching something off hides it and deletes nothing. You still cannot see ${other()}'s weight, private tasks or location.</p>`);
  adminBox = () => `<div id="adminbox">${adminHtml()}</div>`;
  document.addEventListener('change', async (e) => { const { feature, person } = e.target.dataset; if (!feature) return; const on = e.target.checked; try { takeRights((await call('POST', '/api/features', { who: person, feature, on })).data); toast(`${FEATURES[feature]} is ${on ? 'on' : 'off'} for ${person}.`); } catch (x) { e.target.checked = !on; toast(x.message); } });
  setInterval(() => { if (!document.hidden && !shut) loadFeatures(); }, 60000);

  /* Syncing. Each save carries the version it started from. If another device saved first, both sets of changes are kept. */
  const byId = (theirs, mine) => [...new Map([...theirs, ...mine].map((x) => [x.id, x])).values()];
  // The latest change to a task wins, so an old copy can never turn a private task back to shared.
  const newest = (theirs, mine) => { const m = new Map(theirs.map((x) => [x.id, x])); for (const x of mine) if (!m.has(x.id) || (x.at || 0) >= (m.get(x.id).at || 0)) m.set(x.id, x); return [...m.values()]; };
  // Readings typed here and readings sent by the phone on the same day are both kept. A removed day stays removed.
  const bothLogs = (a = {}, b = {}) => { const out = { ...a }; for (const d in b) out[d] = b[d] && a[d] ? { ...a[d], ...b[d] } : b[d]; return out; };
  function merge(theirs, mine) {
    const done = { ...theirs.done }, hustle = { ...theirs.hustle }, lifts = { ...theirs.lifts };
    for (const k in mine.lifts) lifts[k] = { ...lifts[k], ...mine.lifts[k] };
    for (const k in mine.done) done[k] = { ...done[k], ...mine.done[k] };
    for (const k in mine.hustle) hustle[k] = { ...hustle[k], ...mine.hustle[k] };
    return { ...theirs, ...mine, body: { height: (mine.body || {}).height || (theirs.body || {}).height || null, log: bothLogs((theirs.body || {}).log, (mine.body || {}).log) }, done, hustle, lifts, weights: { ...theirs.weights, ...mine.weights }, tasks: newest(theirs.tasks, mine.tasks), kpis: byId(theirs.kpis, mine.kpis) };
  }
  const adopt = (next) => { state = next; store.set(`${KEY}:${who}`, JSON.stringify(state)); redraw(); };
  // Anyone who asks while a sync is running waits for that one.
  const sync = () => running ??= exchange().finally(() => { running = null; if (meta.dirty) later(15000); });
  async function exchange() {
    try {
      const { data } = await call('GET', '/api/state');
      if (!data.state) { meta.rev = 0; meta.dirty = true; }
      else if (data.rev !== meta.rev) { const theirs = upgrade(data.state, who); meta.rev = data.rev; adopt(meta.dirty ? merge(theirs, state) : theirs); }
      for (let i = 0; meta.dirty && i < 5; i++) {
        const at = edits, { status, data: d } = await call('PUT', '/api/state', { rev: meta.rev, state });
        meta.rev = d.rev;
        if (status === 409) { if (d.state) adopt(merge(upgrade(d.state, who), state)); } else if (at === edits) meta.dirty = false;
      }
      return true;
    } catch { return false; } finally { note(); }
  }
  const later = (ms) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
  onSave = () => { edits++; meta.dirty = true; note(); later(700); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden || meta.dirty) sync(); });
  addEventListener('online', sync);
  setInterval(() => { if (!document.hidden) sync(); }, 60000);

  /* Meals and groceries: each change is sent on its own, so two people can tick the same list at once. */
  let homeRun = null;
  const syncHome = () => homeRun ??= (async () => {
    try {
      const sent = { ...home.queue }, before = JSON.stringify(home.vals);
      const { data } = Object.keys(sent).length ? await call('POST', '/api/home', { set: sent }) : await call('GET', '/api/home');
      home.vals = data.vals; for (const k in sent) if (home.queue[k] === sent[k]) delete home.queue[k];
      keepHome(); if (tab === 'fitness' && JSON.stringify(home.vals) !== before) redraw();
      return !Object.keys(home.queue).length;
    } catch { return false; }
  })().finally(() => { homeRun = null; });
  let homeTimer; onHome = () => { clearTimeout(homeTimer); homeTimer = setTimeout(syncHome, 400); };
  addEventListener('online', syncHome); syncHome();
  setInterval(() => { if (!document.hidden && (tab === 'fitness' || Object.keys(home.queue).length)) syncHome(); }, 15000);
  document.addEventListener('visibilitychange', syncHome);

  /* Shared to-do list. The server only ever sends the other person's shared tasks, and they are never stored on this device. */
  async function loadShared() {
    const before = JSON.stringify(shared);
    try { shared = (await call('GET', '/api/shared')).data; } catch (e) { shared = { error: navigator.onLine ? e.message : 'You are offline. The shared list needs the internet.' }; }
    if (tab === 'todo' && todoView === 'shared' && JSON.stringify(shared) !== before) redraw();
  }
  const peek = () => { if (!document.hidden && tab === 'todo') loadShared(); };
  setInterval(peek, 30000); document.addEventListener('visibilitychange', peek);
  sharedBox = () => {
    const mine = state.tasks.filter((t) => !t.gone && !isPrivate(t)).map((t) => ({ ...t, who })), theirs = (shared && shared.tasks) || [], all = [...mine, ...theirs].sort(byDue);
    const ul = (list) => `<ul class="list">${list.map((t) => { const sub = [t.who, t.from && t.from !== t.who ? 'from ' + t.from : '', t.done ? 'finished' : t.due ? dueText(t.due) : ''].filter(Boolean).join(', '), c = t.who === 'VZI' ? 'c-hustle' : 'c-life';
      return `<li class="${c}">${t.who === who ? check('task', t.id, t.done, t.text, sub, '<span class="bar"></span>') : `<span class="item"><span class="bar"></span><span class="t">${esc(t.text)}<small>${esc(sub)}</small></span></span>`}</li>`; }).join('')}</ul>`;
    const open = all.filter((t) => !t.done), did = all.filter((t) => t.done);
    return `<p class="mut" style="margin:14px 0">Tasks from both of you that are not private. Each person ticks off their own.</p>${shared && shared.error ? `<p class="warn">${esc(shared.error)}</p>` : ''}
    ${open.length ? ul(open) : `<p class="mut">${shared ? 'No shared tasks right now.' : 'Loading…'}</p>`}${did.length ? `<details><summary>Finished (${did.length})</summary>${ul(did)}</details>` : ''}`;
  };
  const assign = async (text, due) => { const { status, data } = await call('POST', '/api/assign', { to: other(), text, due: isDate(due) ? due : null }); if (status === 409) throw new Error(data.error); loadShared(); };
  giveTask = async (text, due, form) => {
    const b = form.querySelector('button'); b.disabled = true;
    try { await assign(text, due); form.reset(); draftFor = ''; render(); chime(); toast(`${other()} now has this task.`); } catch (e) { b.disabled = false; toast(navigator.onLine ? e.message : 'You are offline. Try again when you have internet.'); }
  };
  const showTodo = acts.todoView;
  acts.todoView = (id) => { showTodo(id); if (id === 'shared') loadShared(); if (id === 'plans') loadPlans(); };

  const day = (s) => new Date(s).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  const openTab = acts.tab;
  acts.tab = (id) => { openTab(id); if (id === 'todo') loadShared(); if (id === 'fitness') syncHome(); if (id === 'us' || id === 'setup') loadUs(); };
  /* AI helper. It only proposes changes. Each one is checked here, and nothing happens until the person taps Apply. */
  const words = (v) => typeof v === 'string' && v.trim().slice(0, 140), num = (v) => typeof v === 'number' && Number.isFinite(v);
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const LABEL = { workStart: 'Work starts', workEnd: 'Work ends', wake: 'Wake up', bed: 'Bedtime', commute: 'Travel each way', workDays: 'Work days', goal: 'Fitness goal', hustle: 'Side hustle', life: 'Make time for' };
  function plan(a) {
    const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (a.type === 'add_task' && words(a.text) && a.for === other()) return { label: `Give ${other()} this task: ${words(a.text)}${isDate(a.due) ? '. ' + dueText(a.due) : ''}`, run: () => assign(words(a.text), a.due).catch((e) => toast('The task was not given. ' + e.message)) };
    if (a.type === 'add_task' && words(a.text)) { const priv = a.private === true; return { label: `Add ${priv ? 'private' : 'shared'} task: ${words(a.text)}${isDate(a.due) ? '. ' + dueText(a.due) : ''}`, run: () => state.tasks.push(newTask(words(a.text), a.due, priv)) }; }
    if (!shown({ add_grocery: 'fitness', open_rehab: 'fitness', research: 'planning' }[a.type])) return null;
    if (a.type === 'add_grocery' && words(a.text)) return { label: `Add to groceries: ${words(a.text).slice(0, 60)}`, run: () => setHome('x:' + id(), words(a.text).slice(0, 60)) };
    if (a.type === 'finish_task') { const t = state.tasks.find((x) => x.id === a.id && !x.done); return t && { label: `Finish task: ${t.text}`, run: () => { const x = state.tasks.find((y) => y.id === a.id); if (x) { x.done = true; x.doneOn = dkey(); x.at = Date.now(); } } }; }
    if (a.type === 'tick') { const b = dayItems(new Date().getDay()).find((x) => x.id === a.id); return b && { label: `Tick off: ${b.title}`, run: () => { state.done[dkey()] = { ...state.done[dkey()], [b.id]: true }; } }; }
    if (a.type === 'add_kpi' && words(a.name) && num(a.now) && num(a.target) && a.now !== a.target) return { label: `Add KPI: ${words(a.name)}, from ${a.now} to ${a.target}`, run: () => state.kpis.push({ id: id(), name: words(a.name).slice(0, 60), start: a.now, now: a.now, target: a.target, log: logged([], a.now) }) };
    if (a.type === 'update_kpi' && num(a.now)) { const k = state.kpis.find((x) => x.id === a.id); return k && { label: `${k.name}: ${k.now} to ${a.now}`, run: () => { const x = state.kpis.find((y) => y.id === a.id); if (x) { x.log = logged(x.log || [{ d: dkey(new Date(parseInt(x.id, 36) || Date.now())), v: x.start }], a.now); x.now = a.now; } } }; }
    if (a.type === 'open_rehab') { const i = Moves.REHAB.findIndex((x) => x.name === a.part); return i < 0 ? null : { opens: true, care: true, label: `Open the ${a.part} routine`, run: () => { tab = 'fitness'; exType = 'rehab'; openMove = null; acts.openRehab(i); } }; }
    if (a.type === 'research' && words(a.text) && !writing) return { opens: true, label: `Research with Google Gemini: ${a.text.trim().slice(0, 300)}`, run: () => { wish = { text: a.text.trim().slice(0, 300), mode: 'web' }; tab = 'todo'; todoView = 'plans'; report = null; research(); } };
    if (a.type === 'settings' && a.changes && typeof a.changes === 'object') {
      const c = {}, hhmm = /^([01]\d|2[0-3]):[0-5]\d$/;
      for (const k of ['workStart', 'workEnd', 'wake', 'bed']) if (hhmm.test(a.changes[k])) c[k] = a.changes[k];
      if (Number.isInteger(a.changes.commute) && a.changes.commute >= 0 && a.changes.commute <= 180) c.commute = a.changes.commute;
      if (Array.isArray(a.changes.workDays)) c.workDays = [...new Set(a.changes.workDays)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
      if (own(P.GOALS, a.changes.goal)) c.goal = a.changes.goal;
      if (shown('hustle') && own(P.HUSTLES, a.changes.hustle)) c.hustle = a.changes.hustle;
      if (Array.isArray(a.changes.life)) c.life = [...new Set(a.changes.life)].filter((k) => own(P.LIFE, k));
      if (!Object.keys(c).length) return null;
      const problem = P.validate({ ...state.settings, ...c }); if (problem) return { problem };
      const show = (k, v) => k === 'goal' ? P.GOALS[v].label : k === 'hustle' ? P.HUSTLES[v].label : k === 'life' ? v.map((x) => P.LIFE[x]).join(', ') || 'nothing extra' : k === 'workDays' ? v.map((d) => P.DAYS[d]).join(', ') || 'none' : k === 'commute' ? v + ' min' : v;
      return { label: Object.entries(c).map(([k, v]) => `${LABEL[k]}: ${show(k, v)}`).join('. '), run: () => { const s = { ...state.settings, ...c }; if (!P.validate(s)) state.settings = s; } };
    }
    return null;
  }
  const context = () => ({
    person: who, now: new Date().toString().slice(0, 21), settings: { ...state.settings, ...(shown('hustle') ? {} : { hustle: undefined }) },
    options: { goal: Object.fromEntries(Object.entries(P.GOALS).map(([k, v]) => [k, v.label])), ...(shown('hustle') ? { hustle: Object.fromEntries(Object.entries(P.HUSTLES).map(([k, v]) => [k, v.label])) } : {}), life: P.LIFE },
    today: dayItems(new Date().getDay()).map((b) => ({ id: b.id, title: b.title, at: b.habit ? 'any time' : P.clock(b.start), done: isDone(b.id) })),
    tasks: state.tasks.filter((t) => !t.done && !isPrivate(t)).slice(0, 30).map(({ id, text, due }) => ({ id, text, due })), kpis: state.kpis.filter((k) => !/weight|\bkgs?\b|bmi|body|fat|muscle|heart|体重|體重|体脂|體脂/i.test(k.name)).slice(0, 20).map(({ id, name, now, target }) => ({ id, name, now, target })),
  });
  async function consult(text, signal) {
    const { data, status } = await call('POST', '/api/ai', { text, chinese: chinese(), context: context() }, signal);
    if (status === 409) throw new Error(data.error);
    const steps = data.actions.map(plan).filter(Boolean), bad = steps.find((x) => x.problem);
    // Fixed wording, so the safety advice never depends on the AI.
    const care = steps.some((x) => x.care) && (!/[\u4e00-\u9fff]/.test(data.reply) ? 'These are gentle general exercises, not a diagnosis. Stop if it hurts more. See a doctor or physio first if it is swollen, very painful, numb, locking or giving way, or followed an injury.' : chinese() === 'yue' ? '呢啲係溫和嘅一般運動，唔係診斷。如果更痛就停。如果有腫脹、劇痛、麻痺、卡住、無力，或者係受傷之後出現，請先睇醫生或者物理治療師。' : '这些是温和的一般性练习，不是诊断。如果更痛请停下。如果有肿胀、剧痛、麻木、卡住、发软，或是受伤后出现的，请先看医生或理疗师。');
    return { reply: [data.reply, care, bad && bad.problem].filter(Boolean).join(' ') || 'I could not work that out. Try saying it another way.', todo: steps.filter((x) => x.run) };
  }
  // Gives up after a set time, so nothing can hang.
  const within = async (secs, fn) => { const c = new AbortController(), t = setTimeout(() => c.abort(), secs * 1000); try { return await fn(c.signal); } catch (e) { throw c.signal.aborted ? new Error('That took too long.') : navigator.onLine ? e : new Error('You are offline.'); } finally { clearTimeout(t); } };

  /* Talking to Opal. The gem only moves while something is really happening: your voice, the wait, or the reply. */
  const box = document.body.appendChild(document.createElement('dialog')); box.className = 'opal'; box.setAttribute('aria-label', 'Opal');
  let turn = 0, mode = '', heard = '', said = null, again = null, stopMic = null, hello = false;
  const hi = `Hi ${who}, how can I help?`;
  const WORD = { start: 'One moment', listen: 'Listening', think: 'Thinking', speak: 'Speaking', rest: '', late: '' };
  function face(m) {
    mode = m;
    box.innerHTML = `<button class="link" data-opal="close">Close</button><button class="orb ${m}" data-opal="orb" aria-label="${m === 'listen' ? 'Finish talking' : m === 'rest' ? 'Talk again' : 'Opal'}"><i></i></button><p class="word" role="status">${WORD[m]}</p>
    ${heard ? `<p class="mut heard">${esc(heard)}</p>` : m === 'listen' ? `${hello ? `<p class="said">${hi}</p>` : ''}<p class="mut">Speak English or Chinese. Tap the gem when you finish.</p>` : ''}
    ${said ? `<p class="said">${esc(said.reply)}</p>${said.todo.length ? `<ul>${said.todo.map((x) => `<li>${esc(x.label)}</li>`).join('')}</ul><div class="two"><button class="btn" data-opal="apply">${doIt(said.todo)}</button><button class="btn alt" data-opal="no">Cancel</button></div>` : ''}` : ''}
    ${m === 'late' ? '<button class="btn wide" data-opal="again">Try again</button>' : m === 'rest' && !(said && said.todo.length) ? '<button class="btn wide" data-opal="talk">Talk again</button>' : ''}`;
  }
  const doIt = (todo) => todo.every((x) => x.opens) ? 'Open' : 'Apply';
  const quiet = () => { turn++; if (stopMic) stopMic(true); if (window.speechSynthesis) speechSynthesis.cancel(); };
  const fail = (text, retry) => { said = { reply: text, todo: [] }; again = retry; face('late'); };
  async function listen() {
    quiet(); const me = turn; heard = ''; said = null; face('start');
    let mic;
    try { if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error(); mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { if (me === turn) fail(e.name === 'NotAllowedError' ? 'Opal cannot use the microphone. Allow it for this app in your browser settings, or type on the Today page.' : 'No microphone was found.', listen); return; }
    if (me !== turn) { mic.getTracks().forEach((t) => t.stop()); return; }
    const kind = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((x) => MediaRecorder.isTypeSupported(x)), rec = new MediaRecorder(mic, kind ? { mimeType: kind, audioBitsPerSecond: 32000 } : {}), parts = [];
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), ear = ctx.createAnalyser(), buf = new Float32Array(1024); ear.fftSize = 1024; ctx.createMediaStreamSource(mic).connect(ear); ctx.resume();
    let floor = .01, spoke = 0, last = 0, drop = false; const from = Date.now();
    const look = setInterval(() => {
      ear.getFloatTimeDomainData(buf); const level = Math.sqrt(buf.reduce((n, x) => n + x * x, 0) / buf.length), now = Date.now(), orb = box.querySelector('.orb');
      if (level > Math.max(.015, floor * 2.5)) { spoke ||= now; last = now; } else floor = floor * .95 + level * .05;
      if (orb) orb.style.setProperty('--level', Math.min(1, level * 9).toFixed(2));
      if (now - from > 30000 || (spoke && now - last > 1600) || (!spoke && now - from > 8000)) stopMic();
    }, 70);
    stopMic = (cancel) => { drop = drop || !!cancel; stopMic = null; clearInterval(look); if (rec.state !== 'inactive') rec.stop(); mic.getTracks().forEach((t) => t.stop()); ctx.close(); };
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => { if (drop || me !== turn) return; if (!spoke) fail('I did not hear anything.', listen); else understand(new Blob(parts, { type: rec.mimeType })); };
    rec.start(); face('listen');
  }
  async function understand(sound) {
    hello = false; quiet(); const me = turn; said = null; face('think');
    try {
      const body = new FormData(); body.append('file', sound, 'voice');
      const { data, status } = await within(25, (s) => call('POST', '/api/hear', body, s)); if (me !== turn) return;
      if (status === 409) throw new Error(data.error);
      if (!data.text) { fail('I did not catch that.', listen); return; }
      heard = data.text; think();
    } catch (e) { if (me === turn) fail(e.message, () => understand(sound)); }
  }
  async function think() {
    quiet(); const me = turn; said = null; face('think');
    try { const r = await within(30, (s) => consult(heard, s)); if (me !== turn) return; said = r; speak(r.reply, me); }
    catch (e) { if (me === turn) fail(e.message, think); }
  }
  function speak(text, me) {
    face('rest'); if (!soundOn() || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text), zh = /[\u4e00-\u9fff]/.test(text), all = speechSynthesis.getVoices(), fit = (l) => all.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(l));
    const yue = zh && chinese() === 'yue'; u.lang = yue ? 'zh-HK' : zh ? 'zh-CN' : 'en-AU'; const v = yue ? fit('zh-hk') || fit('yue') : zh ? fit('zh-cn') || fit('zh') : fit('en-au') || fit('en'); if (v) u.voice = v;
    const end = () => { if (me === turn && mode === 'speak') face('rest'); };
    u.onstart = () => { if (me === turn) { face('speak'); setTimeout(end, 4000 + text.length * (zh ? 400 : 130)); } }; u.onend = u.onerror = end;
    speechSynthesis.speak(u);
  }
  acts.opal = () => {
    if (run && !run.over && !run.paused) acts.pauseRun();
    // Phones only allow speech that starts from a tap, so this unlocks it.
    if (window.speechSynthesis && soundOn()) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
    if (!box.open) box.showModal(); greet();
  };
  // Opal says hello first and only then listens, so it never hears itself. Tapping the gem skips ahead.
  function greet() {
    quiet(); const me = turn; heard = ''; hello = true; said = { reply: hi, todo: [] };
    if (!soundOn() || !window.speechSynthesis) { listen(); return; }
    face('speak'); const go = () => { if (me === turn) listen(); }, u = new SpeechSynthesisUtterance(hi.replace(who, [...who].join(' '))), all = speechSynthesis.getVoices(), v = all.find((x) => /^en.AU/i.test(x.lang)) || all.find((x) => /^en/i.test(x.lang));
    u.lang = 'en-AU'; if (v) u.voice = v; u.onend = u.onerror = go; setTimeout(go, 4000); speechSynthesis.speak(u);
  }
  box.addEventListener('close', () => { quiet(); render(); });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-opal]'); if (!b) return; const k = b.dataset.opal;
    if (k === 'close' || k === 'no') box.close();
    if (k === 'again') again(); if (k === 'talk') listen();
    if (k === 'orb') { if (mode === 'listen' && stopMic) stopMic(); else if (mode === 'rest' || mode === 'late') listen(); }
    if (k === 'apply') { const opened = doIt(said.todo) === 'Open'; said.todo.forEach((x) => x.run()); said = null; save(); box.close(); chime(); if (!opened) toast('Done.'); }
  });
  addEventListener('pagehide', quiet);

  /* Apple Health. An iPhone Shortcut sends the readings with a code that can only add to this person's profile. */
  let link = null;
  healthBox = () => `<h2>Apple Health</h2><section class="card me">${link ? `<p>Put these in the Shortcut on your iPhone. The code is shown only this once, so keep it to yourself.</p>
    <label>Address<input readonly value="${esc(link.url)}"></label><label>Code, sent as a header named X-Opal-Code<input readonly value="${esc(link.code)}"></label><div class="two"><button class="btn alt" data-act="copyLink" data-id="url">Copy address</button><button class="btn alt" data-act="copyLink" data-id="code">Copy code</button></div>
    <p class="mut">Send JSON with any of these names: kg, height, fat, lean, bmi, pulse, steps.</p>` : '<p>Your iPhone can send your weight, body fat, heart rate and steps here by itself, using a Shortcut.</p>' + (/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? '<a class="btn link-btn wide" href="shortcuts://run-shortcut?name=Opal%20Health">Fetch from Apple Health</a><p class="mut">This runs your Shortcut named Opal Health. Come back to Opal when it finishes.</p>' : '') + '<button class="btn alt wide" data-act="healthCode">Get my code</button>'}
    <button class="link" data-act="healthOff">Turn off and cancel my code</button></section>`;
  acts.healthCode = async () => { if (!confirm('Make a new code? Any older code stops working.')) return; try { link = (await call('POST', '/api/health-code')).data; render(); } catch (e) { toast(e.message); } };
  acts.healthOff = async () => { if (!confirm('Turn off readings from your iPhone? Your saved readings stay.')) return; try { await call('DELETE', '/api/health-code'); link = null; render(); toast('Turned off.'); } catch (e) { toast(e.message); } };
  acts.copyLink = async (k) => { try { await navigator.clipboard.writeText(link[k]); toast('Copied.'); } catch { toast('Press and hold the box to copy it.'); } };

  /* The partner page: chat and voice messages. Everything is scrambled on this phone before it is sent, with a key made from a passphrase
     that only the two people know. The server only ever holds scrambled text and sound. */
  const pal = other(), when = (t) => new Date(t * 1000).toLocaleString('en-AU', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  let duo = null, duoNote = '', rec = null, playing = null, sentAt = 0, older = null, sending = false, lock = null, offer = '';
  const plain = new Map(), utf = new TextEncoder(), b64 = (u) => { let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); }, unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  // The key is kept in this browser in a form that cannot be copied out. Signing out removes it.
  const vault = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('opal-chat', 1); o.onupgradeneeded = () => o.result.createObjectStore('k'); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('k', mode), r = fn(t.objectStore('k')); t.oncomplete = () => { o.result.close(); ok(r.result); }; t.onerror = () => { o.result.close(); no(t.error); }; }; });
  const makeKey = async (phrase, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, await crypto.subtle.importKey('raw', utf.encode(phrase.normalize('NFKC').trim().replace(/\s+/g, ' ')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  // Who sent it and what it is are sealed in too, so a message cannot be passed off as someone else's.
  const seal = async (k, from, kind, bytes) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf.encode(`${k.kid}|${from}|${kind}`) }, k.key, bytes)), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out; };
  const unseal = async (k, from, kind, u) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: utf.encode(`${k.kid}|${from}|${kind}`) }, k.key, u.subarray(12)));
  const ready = () => !!(lock && duo && duo.key && lock.kid === duo.key.kid);
  const readAll = (list) => Promise.all(list.filter((c) => !plain.has(c.id)).map(async (c) => { try { plain.set(c.id, new TextDecoder().decode(await unseal(lock, c.who, 'chat', unb64(c.box)))); } catch { plain.set(c.id, null); } }));
  const mapLink = (p) => `<a class="btn link-btn wide" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${+p.lat},${+p.lng}">Open in Maps</a>`;
  const unheard = () => (duo ? duo.talks.filter((t) => t.who !== who && !t.heard) : []), unread = () => (duo ? duo.chat.filter((c) => c.who !== who && c.id > duo.read) : []);
  function dot() { const b = $('#pal'); if (!b) return; const n = unheard().length + unread().length; b.classList.toggle('new', n > 0); b.setAttribute('aria-label', n ? `${pal}, ${n} new ${n === 1 ? 'message' : 'messages'}` : pal); }
  async function loadUs() {
    const before = JSON.stringify(duo), first = !duo;
    try { duo = (await call('GET', '/api/us')).data; duoNote = ''; } catch (e) { duoNote = navigator.onLine ? e.message : 'You are offline. This page needs the internet.'; }
    if (duo && duo.key && !(lock && lock.kid === duo.key.kid)) { lock = null; older = null; plain.clear(); try { const k = await vault('readonly', (s) => s.get(who)); if (k && k.kid === duo.key.kid) lock = k; } catch {} }
    if (ready()) await readAll(duo.chat);
    dot(); if (JSON.stringify(duo) !== before || duoNote || first) { if (tab === 'us') drawUs(); if (tab === 'setup') drawPlace(); }
    if (!ready() || document.hidden || tab !== 'us') return;
    const last = unread().pop(); if (last) call('POST', '/api/us/read', { id: last.id }).then(() => { duo.read = last.id; dot(); }).catch(() => {});
    // While this page is open, a new message plays by itself, like a walkie talkie.
    const next = unheard()[0]; if (!first && next && !rec && !playing) acts.hear(next.id);
  }
  const where = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, near: p.coords.accuracy }), (e) => no(new Error(e.code === 1 ? 'Your phone is not letting Opal use your location. Allow it in your browser settings.' : 'Your location could not be found.')), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }) : no(new Error('This device cannot share a location.')));
  const sendPlace = async () => { sentAt = Date.now(); await call('POST', '/api/us/place', await where()); };
  // Only while Opal is open and only while your own switch is on.
  const tick = async () => { if (document.hidden) return; await loadUs(); if (duo && duo.on && Date.now() - sentAt > 300000) sendPlace().catch(() => {}); };
  setInterval(() => { if (tab === 'us') tick(); }, 5000); setInterval(() => { if (tab !== 'us') tick(); }, 30000); document.addEventListener('visibilitychange', tick); tick();
  const paint = render; render = (...a) => { const had = $('#thread') && $('#thread').scrollTop; paint(...a); dot(); if (tab === 'us') { if (had) $('#thread').scrollTop = had; else toEnd(); } };

  /* Location lives in Settings. Each person has their own switch, off to begin with. */
  const placeHtml = () => `<h2>Location</h2><section class="card me">${!duo ? `<p class="mut">${esc(duoNote) || 'Loading…'}</p>` : `<label class="switch"><span>Share my location with ${pal}</span><input type="checkbox" id="placeon" role="switch" ${duo.on ? 'checked' : ''}></label><p class="mut">${duo.on ? `${pal} can see where you were when you last had Opal open. Turning this off deletes it.` : `Off. ${pal} cannot see or ask for your location.`}</p>
    ${duo.place ? `<p>${pal} was last seen ${when(duo.place.at)}, to within ${duo.place.near} m.</p>${mapLink(duo.place)}` : `<p>${duo.otherOn ? `${pal} is sharing, but has not opened Opal in the last day.` : `${pal}'s location is off.`}</p>`}`}</section>`;
  placeBox = () => `<div id="placebox">${placeHtml()}</div>`;
  function drawPlace() { const p = $('#placebox'); if (p) p.innerHTML = placeHtml(); }
  document.addEventListener('change', async (e) => {
    if (e.target.id !== 'placeon') return; const on = e.target.checked;
    try { await call('POST', '/api/us/place', { on }); if (on) await sendPlace(); } catch (x) { toast(x.message); }
    await loadUs(); drawPlace(); if (!on && duo && !duo.on) toast('Off. Your last location is deleted.');
  });

  function threadHtml() {
    const texts = [...((older && older.chat) || []), ...duo.chat], from = texts.length && (older ? older.more : duo.more) ? texts[0].at : 0, all = [...texts, ...duo.talks.filter((t) => t.at >= from).map((t) => ({ ...t, voice: true }))].sort((x, y) => x.at - y.at), lastMine = [...texts].reverse().find((c) => c.who === who);
    return `${(older ? older.more : duo.more) ? '<button class="btn alt wide" data-act="olderChat">Earlier messages</button>' : ''}${all.length ? `<ol class="chat">${all.map((c) => { const me = c.who === who, del = `<button class="link" data-act="${c.voice ? 'dropTalk' : 'dropChat'}" data-id="${esc(c.id)}" aria-label="Delete message from ${when(c.at)}">Delete</button>`;
      return `<li class="${me ? 'me-msg' : ''}"><span class="sr">${me ? 'You' : pal}</span>${c.voice ? `<button class="bub" data-act="hear" data-id="${esc(c.id)}">${playing === c.id ? 'Playing' : 'Play voice message'}</button>` : `<p class="bub">${esc(plain.get(c.id) ?? 'This message could not be read.')}</p>`}<small>${when(c.at)}${c.voice ? (me ? (c.heard ? ', heard' : '') : c.heard ? '' : ', new') : me && c === lastMine && duo.otherRead >= c.id ? ', read' : ''}${me || c.voice ? ' ' + del : ''}</small></li>`; }).join('')}</ol>` : `<p class="mut">No messages yet. Say hello to ${pal}.</p>`}`;
  }
  const startAgain = '<button class="link" data-act="newLock">Forgot the passphrase? Start again</button>';
  const usHtml = () => !duo ? (duoNote ? '' : '<p class="mut">Loading…</p>') : !duo.key ? `<section class="card me"><h2 style="margin-top:0">Lock your chat</h2><p>Pick a passphrase that only you and ${pal} know. Your phones use it to scramble every message, so nobody else can read them.</p>
      <form data-form="lock"><label>Passphrase, at least 16 characters<input name="p" minlength="16" maxlength="200" required autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(offer)}"></label><div class="two"><button class="btn alt" type="button" data-act="offerLock">Make one for me</button><button class="btn">Use this</button></div></form>
      <p class="mut">Write it down and tell ${pal} in person. If you both lose it, old messages cannot be recovered.</p></section>`
    : !ready() ? `<section class="card me"><h2 style="margin-top:0">Open your chat</h2><p>Type the passphrase you and ${pal} share. You only do this once on each device.</p><form data-form="unlock"><label>Passphrase<input name="p" maxlength="200" required autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></label><button class="btn wide">Open chat</button></form>${startAgain}</section>`
    : `<div id="thread" tabindex="0" role="log" aria-label="Messages">${threadHtml()}</div><form class="add" data-form="chat"><input name="m" maxlength="2000" autocomplete="off" aria-label="Message to ${pal}" placeholder="Message ${pal}"><button class="btn">Send</button></form>
      <section class="talkbox"><button id="talk" aria-label="Hold to talk to ${pal}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button><p class="word" id="talkword" role="status">Hold to talk</p></section>
      <p class="mut">Scrambled on your phones, so only you two can read it. Typed messages stay until you delete them. Voice messages go after a week.</p>`;
  const stage = () => (!duo ? 'wait' : !duo.key ? 'new' : ready() ? 'open' : 'shut');
  views.us = () => `<h1>${pal}</h1><p class="warn" id="usnote" ${duoNote ? '' : 'hidden'}>${esc(duoNote)}</p><div id="us" data-stage="${stage()}">${usHtml()}</div>`;
  const toEnd = () => { const t = $('#thread'); if (t) t.scrollTop = t.scrollHeight; };
  // Updates the page in place, so a half-typed message or a finger on the button is never disturbed.
  function drawUs() {
    const u = $('#us'); if (!u) return; const n = $('#usnote'); n.textContent = duoNote; n.hidden = !duoNote;
    if (u.dataset.stage !== stage()) { u.dataset.stage = stage(); u.innerHTML = usHtml(); toEnd(); return; }
    const t = $('#thread'); if (!t) return; const low = t.scrollHeight - t.scrollTop - t.clientHeight < 60; t.innerHTML = threadHtml(); if (low) toEnd();
  }
  acts.offerLock = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789', r = []; while (r.length < 20) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 248) r.push(a[x % 31]); } offer = r.join('').replace(/(.{4})(?=.)/g, '$1-'); $('[data-form=lock]').p.value = offer; };
  acts.newLock = async () => { if (!confirm(`Start again? This deletes every message for both of you, and ${pal} will need the new passphrase.`)) return; try { await call('DELETE', '/api/us/key'); lock = null; await loadUs(); drawUs(); } catch (e) { toast(e.message); } };
  document.addEventListener('submit', async (e) => {
    const form = e.target.dataset.form; if (!['chat', 'lock', 'unlock'].includes(form) || sending) return; sending = true;
    try {
      if (form === 'chat') {
        const box = e.target.m, text = box.value.trim(); if (!text) return;
        await call('POST', '/api/us/chat', { kid: lock.kid, box: b64(await seal(lock, who, 'chat', utf.encode(text))) }); if (box.value.trim() === text) box.value = ''; await loadUs(); toEnd(); return;
      }
      const phrase = e.target.p.value, b = e.target.querySelector('.btn:not(.alt)'), fresh = form === 'lock'; if (fresh && phrase.trim().length < 16) { toast('Use at least 16 characters.'); return; }
      b.disabled = true; b.textContent = 'One moment';
      try {
        const salt = fresh ? crypto.getRandomValues(new Uint8Array(16)) : unb64(duo.key.salt), kid = fresh ? [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, '0')).join('') : duo.key.kid, k = { kid, key: await makeKey(phrase, salt) };
        if (fresh) await call('POST', '/api/us/key', { kid, salt: b64(salt), check: b64(await seal(k, '', 'check', utf.encode('opal'))) });
        else try { await unseal(k, '', 'check', unb64(duo.key.check)); } catch { throw new Error('That passphrase is not right. Check it and try again.'); }
        lock = k; offer = ''; await vault('readwrite', (s) => s.put(k, who)).catch(() => toast('This browser cannot remember the passphrase, so you will need to type it next time.'));
      } finally { b.disabled = false; b.textContent = fresh ? 'Use this' : 'Open chat'; }
      await loadUs(); drawUs();
    } catch (x) { toast((form === 'chat' ? 'Not sent. ' : '') + (navigator.onLine ? x.message : 'You are offline.')); if (form === 'lock') loadUs(); } finally { sending = false; }
  });
  acts.olderChat = async () => { const first = older ? older.chat[0] : duo.chat[0]; try { const d = (await call('GET', '/api/us/chat?before=' + first.id)).data; await readAll(d.chat); older = { more: d.more, chat: [...d.chat, ...(older ? older.chat : [])] }; drawUs(); } catch (e) { toast(e.message); } };
  acts.dropChat = async (id) => { if (!confirm('Delete this message for both of you?')) return; try { await call('DELETE', '/api/us/chat/' + id); if (older) older.chat = older.chat.filter((c) => c.id !== id); } catch (e) { toast(e.message); } await loadUs(); drawUs(); };
  const SOUNDS = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
  acts.hear = async (id) => {
    if (playing) return; playing = id; if (tab === 'us') drawUs(); const from = (duo.talks.find((t) => t.id === id) || {}).who;
    let url; const done = () => { if (url) URL.revokeObjectURL(url); playing = null; loadUs().then(() => { if (tab === 'us') drawUs(); }); };
    try {
      const r = await fetch('/api/us/talk/' + id, { headers: { 'X-LifeStyle': '1' }, cache: 'no-store' }); if (!r.ok) throw new Error('That message is no longer here.');
      let u; try { u = await unseal(lock, from, 'voice', new Uint8Array(await r.arrayBuffer())); } catch { throw new Error('This message could not be read.'); }
      url = URL.createObjectURL(new Blob([u.subarray(1)], { type: SOUNDS[u[0]] || SOUNDS[0] })); const a = new Audio(url); a.onended = a.onerror = done; await a.play();
    } catch (e) { toast(e.name === 'NotAllowedError' ? 'Tap Play to hear the new message.' : e.name === 'NotSupportedError' ? 'This phone cannot play that recording.' : e.message); done(); }
  };
  acts.dropTalk = async (id) => { if (!confirm('Delete this message for both of you?')) return; try { await call('DELETE', '/api/us/talk/' + id); } catch (e) { toast(e.message); } await loadUs(); drawUs(); };
  const talkWord = (t) => { const w = $('#talkword'), b = $('#talk'); if (w) w.textContent = t; if (b) b.classList.toggle('on', !!rec && rec.live); };
  async function talkStart() {
    if (rec || playing || !ready()) return; const me = rec = { live: false, stop: false }; talkWord('One moment');
    let mic; try { if (!window.MediaRecorder) throw new Error(); mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { rec = null; talkWord('Hold to talk'); toast(e.name === 'NotAllowedError' ? 'Allow the microphone for Opal in your browser settings.' : 'No microphone was found.'); return; }
    const off = () => mic.getTracks().forEach((t) => t.stop());
    if (me.stop) { off(); rec = null; talkWord('Hold to talk'); toast('Keep holding while you talk.'); return; }
    // iPhones play MP4 sound best, so that is used wherever the phone can record it.
    const kind = Math.max(0, SOUNDS.findIndex((x) => MediaRecorder.isTypeSupported(x))), r = new MediaRecorder(mic, { mimeType: SOUNDS[kind], audioBitsPerSecond: 32000 }), parts = [], from = Date.now();
    me.live = true; me.end = () => { clearTimeout(me.timer); if (r.state !== 'inactive') r.stop(); }; me.timer = setTimeout(me.end, 30000);
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = async () => {
      off(); if (Date.now() - from < 600 || me.drop) { rec = null; talkWord('Hold to talk'); if (!me.drop) toast('Keep holding while you talk.'); return; }
      me.live = false; talkWord('Sending');
      try { const raw = await new Blob([new Uint8Array([kind]), ...parts]).arrayBuffer(), body = new FormData(); body.append('file', new Blob([await seal(lock, who, 'voice', raw)]), 'voice'); await within(30, (s) => call('POST', '/api/us/talk?kid=' + lock.kid, body, s)); chime(); toast(`Sent to ${pal}.`); } catch (e) { toast('Not sent. ' + e.message); }
      rec = null; talkWord('Hold to talk'); await loadUs(); if (tab === 'us') { drawUs(); toEnd(); }
    };
    r.start(); talkWord('Talking. Let go to send');
  }
  const talkStop = () => { if (!rec) return; rec.stop = true; if (rec.end) rec.end(); };
  document.addEventListener('pointerdown', (e) => { if (e.target.closest('#talk') && e.button === 0) { e.preventDefault(); talkStart(); } });
  ['pointerup', 'pointercancel'].forEach((x) => document.addEventListener(x, talkStop));
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('#talk')) e.preventDefault(); });
  // Keyboards and screen readers press once to start and once to send.
  document.addEventListener('click', (e) => { if (e.target.closest('#talk') && e.detail === 0) { if (rec) talkStop(); else talkStart(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && rec) { rec.drop = true; talkStop(); } });

  /* Planning: ask, wait for the report, read it, turn it into to-dos. */
  let reports = null, report = null, writing = null, wish = { text: '', mode: 'private' }, trouble = '';
  const here = () => tab === 'todo' && todoView === 'plans';
  async function loadPlans() { try { reports = (await call('GET', '/api/plans')).data; } catch (e) { reports = { plans: [], error: navigator.onLine ? e.message : 'You are offline. Saved reports need the internet.' }; } if (here() && !report) redraw(); }
  const todos = (t) => { const m = t.split(/^##\s+/m).find((x) => /^(to-?dos?|待办)/i.test(x)); return m ? [...m.matchAll(/^\s*(?:[-*]|\d+\.)\s+(?:\[.\]\s*)?(.+)$/gm)].map((x) => x[1].replace(/\*\*/g, '').trim().slice(0, 140)).slice(0, 10) : []; };
  const rich = (t) => { let out = '', list = ''; const shut = () => { if (list) out += `</${list}>`; list = ''; }, bold = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    for (const l of t.split('\n')) { const h = l.match(/^(#{1,4})\s+(.+)/), b = l.match(/^\s*[-*]\s+(.+)/), n = l.match(/^\s*\d+\.\s+(.+)/), want = b ? 'ul' : n ? 'ol' : ''; if (want !== list) { shut(); if (want) { out += `<${want}>`; list = want; } } if (h) out += h[1].length === 1 ? '' : `<h2>${bold(h[2])}</h2>`; else if (b || n) out += `<li>${bold((b || n)[1])}</li>`; else if (l.trim()) out += `<p>${bold(l)}</p>`; } shut(); return out; };
  const MODES = () => [...(reports && reports.search ? [['web', 'Search the web', 'Google Gemini looks it up. Keep private details out.']] : []), ['private', 'Private', 'Written by Groq without web search. Only you see it.'], ['shared', 'Share with both', 'Written by Groq without web search.']];
  plansBox = () => {
    if (report) { const jobs = todos(report.report);
      return `<button class="link back" data-act="closePlan" style="margin-top:14px">All reports</button><h1 tabindex="-1">${esc(report.title)}</h1><p class="mut">${report.who}, ${day(report.at)}. ${report.web ? 'Researched on the web with Google. Only you can see it.' : report.private ? 'Private.' : 'You can both see this.'}</p>
      ${report.web ? '' : '<p class="warn">Written without a web search. Check prices, dates and rules before you rely on them.</p>'}<article class="report">${rich(report.report)}</article>
      ${report.suggest ? `<iframe class="suggest" title="Google Search suggestions" sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="${esc('<meta name="color-scheme" content="light dark"><base target="_blank">' + report.suggest)}"></iframe>` : ''}${report.sources && report.sources.length ? `<h2>Sources</h2><ul class="sources">${report.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join('')}</ul><p class="mut">Open any links you need now. Google does not let Opal save them with the report.</p>` : report.web ? report.sources ? '<p class="warn">No sources came back, so check the facts yourself.</p>' : '<p class="mut">Prices and hours may have changed since. The web links are not saved.</p>' : ''}
      ${jobs.length ? `<button class="btn wide" data-act="planTodos">Add ${jobs.length} to-dos to my list</button>` : ''}${report.who === who ? '<button class="btn alt wide" style="margin-top:10px" data-act="dropPlan">Delete report</button>' : ''}`; }
    if (writing) return `<div class="wait"><span class="orb think"><i></i></span><p class="word" role="status">${wish.mode === 'web' ? 'Researching' : 'Writing'}</p><p class="mut">${esc(wish.text)}</p><p class="mut">This can take up to 2 min. You can leave this page. The report will be saved here.</p></div>`;
    return `<form class="ask" data-form="plan"><label for="wish">What would you like to plan?</label><textarea id="wish" name="text" rows="3" maxlength="1000" placeholder="A weekend away in June for under $800">${esc(wish.text)}</textarea><fieldset class="modes"><legend class="sr">How should Opal write it?</legend>${MODES().map(([v, l, t]) => `<label><input type="radio" name="mode" value="${v}" ${wish.mode === v ? 'checked' : ''}><span>${l}<small>${t}</small></span></label>`).join('')}</fieldset><button class="btn wide">Write report</button></form>
    ${trouble ? `<p class="warn" role="alert">${esc(trouble)}</p>` : ''}
    ${reports && reports.full ? '<p class="warn">Web research has reached its limit for this month. It switches back on next month.</p>' : ''}
    ${!reports ? '<p class="mut">Loading…</p>' : reports.error ? `<p class="warn">${esc(reports.error)}</p>` : reports.plans.length ? `<h2>Saved reports</h2><ul class="list">${reports.plans.map((p) => `<li><button class="item" data-act="openPlan" data-id="${esc(p.id)}"><span class="t">${esc(p.title)}<small>${p.who}, ${day(p.at)}${p.private ? ', private' : ''}</small></span><span class="chev side"></span></button></li>`).join('')}</ul>` : ''}`;
  };
  acts.openPlan = async (id) => { try { report = (await call('GET', '/api/plans/' + id)).data; render(true); } catch (e) { toast(e.message); loadPlans(); } };
  acts.closePlan = () => { report = null; render(true); loadPlans(); };
  acts.planTodos = () => { const jobs = todos(report.report); jobs.forEach((t) => state.tasks.push(newTask(t, null, report.private))); save(); chime(); toast(`${jobs.length} to-dos added.`); todoView = 'mine'; report = null; render(true); };
  acts.dropPlan = async () => { if (!confirm('Delete this report? It cannot be undone.')) return; try { await call('DELETE', '/api/plans/' + report.id); acts.closePlan(); } catch (e) { toast(e.message); } };
  async function research() {
    writing = true; trouble = ''; render(true);
    try { const { data, status } = await within(120, (s) => call('POST', '/api/plans', wish, s)); if (status === 409) throw new Error(data.error); wish = { text: '', mode: 'private' }; writing = null; if (here()) report = data; chime(); toast('Your report is ready.'); }
    catch (e) { writing = null; trouble = e.message + ' Your question is still here, so you can try again.'; }
    if (here()) render(true); loadPlans();
  }
  askBox = () => `<h2>Ask Opal</h2><form class="add" data-form="ask"><input name="q" aria-label="What would you like to change?" placeholder="I start work at 9 now" maxlength="500" autocomplete="off"><button class="btn" ${asking ? 'disabled' : ''}>${asking ? 'Thinking' : 'Ask'}</button></form>
    ${answer ? `<div class="answer"><p>${esc(answer.reply)}</p>${answer.todo.length ? `<ul>${answer.todo.map((x) => `<li>${esc(x.label)}</li>`).join('')}</ul><div class="two"><button class="btn" data-act="applyAsk">${doIt(answer.todo)}</button><button class="btn alt" data-act="closeAsk">Cancel</button></div>` : '<button class="btn alt wide" data-act="closeAsk">Close</button>'}</div>` : '<p class="mut">Your question and plan are sent to Groq, the AI service. Private tasks are left out. You approve every change.</p>'}`;
  acts.applyAsk = () => { const opened = doIt(answer.todo) === 'Open'; answer.todo.forEach((x) => x.run()); answer = null; save(); render(opened); if (!opened) toast('Done.'); };
  acts.closeAsk = () => { answer = null; render(); };
  document.addEventListener('submit', async (e) => {
    const form = e.target.dataset.form;
    if (form === 'ask') {
      const text = new FormData(e.target).get('q').trim(); if (!text || asking) return;
      asking = true; answer = null; render();
      try {
        answer = await consult(text);
      } catch (err) { answer = { reply: navigator.onLine ? err.message : 'You are offline. Try again when you are connected.', todo: [] }; }
      asking = false; render();
    }
    if (form === 'plan') { const f = new FormData(e.target); wish = { text: f.get('text').trim(), mode: f.get('mode') || 'private' }; if (wish.text && !writing) research(); return; }
    if (form === 'logout') {
      // Save first, then clear this device so the next person cannot see anything.
      clearTimeout(timer); let saved = await sync(); if (meta.dirty) saved = await sync();
      clearTimeout(timer);
      if (!await syncHome()) await syncHome();
      if (!saved || meta.dirty || Object.keys(home.queue).length) { toast('Not signed out, because your latest changes are not saved yet. Check your internet.'); return; }
      Object.keys(localStorage).filter((k) => k.startsWith(KEY)).forEach((k) => localStorage.removeItem(k));
      indexedDB.deleteDatabase('opal-chat');
      if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
      // Syncing can redraw the page, and a form that is no longer on it cannot be sent.
      if (!e.target.isConnected) document.body.append(e.target);
      e.target.submit();
    }
  });

  render();
  // Open at once after recent use. Otherwise the server decides whether the passcode is needed.
  if (stale()) lockUp(); else { call('GET', '/api/pin').then(({ data: d }) => { pinFresh = d.fresh; if (!d.set || !d.open) lockUp(); }).catch(() => {}); loadFeatures(); }
  sync();
}
