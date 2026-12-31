const P = window.Plan, KEY = 'williams-lifestyle', $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PEOPLE = ['YSM', 'VZI'];
// YSM has a gym membership only. VZI has gym and pool.
const START = { YSM: { goal: 'gym', workStart: '10:00', workEnd: '18:00' }, VZI: {} };
const fresh = (name) => ({ version: 6, settings: { ...P.DEFAULTS, ...START[name] }, done: {}, tasks: [], weights: {}, hustle: {}, kpis: [] });
// Phones still on the first starter plan move to the new one. Changed settings are kept.
const onOldPlan = ({ version, settings: s }) => !version && !!s && s.workStart === '09:00' && s.workEnd === '17:00' && s.goal === 'health' && s.hustle === 'test';
function upgrade(saved, name) {
  const next = { ...fresh(name), ...saved, version: 6, settings: { ...P.DEFAULTS, ...START[name], ...(onOldPlan(saved) ? {} : saved.settings) } };
  // Desk stretches arrived in version 3, so switch them on once.
  if (!(saved.version >= 3) && !next.settings.life.includes('desk')) next.settings.life = [...next.settings.life, 'desk'];
  if (!(saved.version >= 5) && next.settings.goal === 'all') next.settings.goal = START[name].goal || 'all';
  // YSM first started on VZI's work hours.
  if (!(saved.version >= 6) && name === 'YSM' && next.settings.workStart === '08:00' && next.settings.workEnd === '16:30') Object.assign(next.settings, START.YSM, { goal: next.settings.goal });
  return next;
}
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
// Each person has their own saved plan. Data from before profiles goes to the first person who opens the app.
function load(name) {
  let raw = store.get(`${KEY}:${name}`);
  if (!raw && !store.get(KEY + ':claimed') && (raw = store.get(KEY))) store.set(KEY + ':claimed', name);
  try { return raw ? upgrade(JSON.parse(raw), name) : fresh(name); } catch { return fresh(name); }
}
let who = store.get(KEY + ':who'), state = fresh();
if (!PEOPLE.includes(who)) who = null; else state = load(who);
let tab = 'today', weekDay = new Date().getDay();
const save = () => { if (!store.set(`${KEY}:${who}`, JSON.stringify(state))) toast('This browser is blocking storage, so ticks will not be kept.'); };
const dkey = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const isDone = (id, k = dkey()) => !!(state.done[k] || {})[id];
const time = (m) => P.clock(m);
const span = (m) => [m >= 60 && Math.floor(m / 60) + ' hr', m % 60 && m % 60 + ' min'].filter(Boolean).join(' ');
let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 3500); }

const COUNTED = ['fitness', 'hustle', 'life', 'home'];
// Everything to tick on a given weekday: planned blocks plus the daily habits.
const dayItems = (d) => [
  ...P.buildDay(state.settings, d).blocks.filter((b) => COUNTED.includes(b.cat) || b.id === 'stretch'),
  ...P.HABITS.map((title, i) => ({ id: 'habit' + i, title, cat: 'rest', habit: true })),
];
const score = (date) => { const list = dayItems(date.getDay()); return { list, total: list.length, done: list.filter((b) => isDone(b.id, dkey(date))).length }; };
// A day counts when at least half its checklist was ticked. Today never breaks a streak.
function streak() {
  let n = 0; const d = new Date();
  for (let i = 0; i < 366; i++, d.setDate(d.getDate() - 1)) {
    const { done, total } = score(d);
    if (done / total >= .5) n++; else if (i) break;
  }
  return n;
}
const thisWeek = () => { const now = new Date(), back = (now.getDay() + 6) % 7; return [0, 1, 2, 3, 4, 5, 6].map((i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - back + i)); };
const meter = (share, label) => `<span class="meter" role="img" aria-label="${esc(label)}"><i style="width:${Math.max(0, Math.min(1, share || 0)) * 100}%"></i></span>`;
const pos = (b, axis) => { const a = P.mins(state.settings.wake), z = P.mins(state.settings.bed) - a; return `${axis ? 'top' : 'left'}:${(b.start - a) / z * 100}%;${axis ? 'height' : 'width'}:${b.min / z * 100}%`; };
const check = (act, id, on, title, sub, pre = '') => `<button class="item" data-act="${act}" data-id="${esc(id)}" aria-pressed="${!!on}">${pre}<span class="t">${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="tick"></span></button>`;

const views = {
  today() {
    const d = new Date(), s = state.settings, { blocks } = P.buildDay(s, d.getDay()), m = nowMin(), a = P.mins(s.wake), z = P.mins(s.bed);
    const cur = blocks.find((b) => m >= b.start && m < b.start + b.min), next = blocks.find((b) => b.start > m);
    const { list, done, total } = score(d), run = streak();
    const head = cur ? ['Now, until ' + time(cur.start + cur.min), cur.title, cur.note]
      : m < a || m >= z ? ['Now', 'Sleep', 'Up at ' + s.wake + '.'] : ['Now', 'Free time', ''];
    return `<div class="row"><h1>${d.toLocaleDateString('en-AU', { weekday: 'long' })}</h1><span class="mut">${d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}</span></div>
    <div class="ribbon" aria-hidden="true">${blocks.map((b) => `<i class="c-${b.cat}" style="${pos(b)}"></i>`).join('')}${m >= a && m <= z ? `<b style="left:${(m - a) / (z - a) * 100}%"></b>` : ''}</div>
    <section class="now"><span class="mut">${head[0]}</span><strong>${esc(head[1])}</strong>${head[2] ? `<p>${esc(head[2])}</p>` : ''}${next && m >= a ? `<p class="mut">Next: ${esc(next.title)} at ${time(next.start)}</p>` : ''}</section>
    ${(() => {
      const rows = [...list.map((b) => ({ act: 'block', id: b.id, on: isDone(b.id), title: b.title, sub: b.habit ? '' : span(b.min), at: b.habit ? 'Daily' : time(b.start), cat: b.cat })),
        ...state.tasks.filter((t) => !t.done || t.doneOn === dkey()).map((t) => ({ act: 'task', id: t.id, on: t.done, title: t.text, at: 'Task', cat: 'work' }))];
      const left = rows.filter((r) => !r.on), did = rows.filter((r) => r.on);
      const ul = (x) => `<ul class="list">${x.map((r) => `<li class="c-${r.cat}">${check(r.act, r.id, r.on, r.title, r.sub, `<time>${r.at}</time><span class="bar"></span>`)}</li>`).join('')}</ul>`;
      return `<h2 class="row">Today's checklist<span class="mut">${did.length} of ${rows.length} done</span></h2>
      ${meter(did.length / rows.length, `${did.length} of ${rows.length} done`)}
      <p class="mut" style="margin:8px 0 14px">${run ? run + (run === 1 ? ' day' : ' days') + ' in a row' : 'Finish half your list to start a streak.'}</p>
      <form class="add" data-form="task"><input name="t" aria-label="New task" placeholder="Add a task" maxlength="140" autocomplete="off"><button class="btn">Add</button></form>
      <h3>Left to do (${left.length})</h3>${left.length ? ul(left) : '<p class="mut">All done for today. Enjoy your evening.</p>'}
      <h3>Completed (${did.length})</h3>${did.length ? ul(did) : '<p class="mut">Tick something off and it moves here.</p>'}`;
    })()}`;
  },
  week() {
    const week = P.buildWeek(state.settings), order = [1, 2, 3, 4, 5, 6, 0], { blocks } = week[weekDay], total = {};
    week.forEach((x) => x.blocks.forEach((b) => { total[b.cat] = (total[b.cat] || 0) + b.min; }));
    const names = { work: 'Work', fitness: 'Fitness', hustle: 'Hustle', life: 'People', home: 'Home', rest: 'Rest' };
    const missed = week.flatMap((x, d) => x.missed.map((t) => `${t} (${P.DAYS[d]})`));
    return `<h1>Your week</h1><div class="grid">${order.map((d) => `<button data-act="day" data-id="${d}" aria-pressed="${d === weekDay}">${P.DAYS[d]}<span class="col">${week[d].blocks.map((b) => `<i class="c-${b.cat}" style="${pos(b, 1)}"></i>`).join('')}</span></button>`).join('')}</div>
    <div class="key">${Object.keys(names).filter((k) => total[k]).map((k) => `<span class="c-${k}">${names[k]} ${span(total[k])}</span>`).join('')}</div>
    ${missed.length ? `<p class="warn">No room for: ${esc(missed.join(', '))}. Change your times in Setup, at the top right, to fit them.</p>` : ''}
    <h2>${new Date(2023, 0, 1 + weekDay).toLocaleDateString('en-AU', { weekday: 'long' })}</h2>
    <ul class="list">${blocks.map((b) => `<li class="item c-${b.cat}"><time>${time(b.start)}</time><span class="bar"></span><span class="t">${esc(b.title)}<small>${span(b.min)}${b.note ? '. ' + esc(b.note) : ''}</small></span></li>`).join('')}</ul>
    <h2>Put it in your calendar</h2><p>Adds every block as a repeating event with a 10 minute reminder.</p>
    <button class="btn wide" data-act="ics">Get calendar file</button>
    <p class="mut" style="margin-top:10px">iPhone: open the file and tap Add All. Google Calendar: on a computer, go to Settings, then Import. Import into a new calendar called LifeStyle, so you can delete it and import again if your plan changes.</p>`;
  },
  fitness() {
    const g = P.GOALS[state.settings.goal], today = new Date().getDay();
    let ahead = 0; while (!g.days[(today + ahead) % 7]) ahead++;
    const list = Object.entries(g.days).map(([d, w]) => [+d, w]).sort((a, b) => (a[0] - today + 7) % 7 - (b[0] - today + 7) % 7);
    return `<h1>Fitness</h1><p class="mut">${g.label}. ${ahead ? 'Rest day today.' : 'Training today.'}</p>
    ${list.map(([d, w]) => `<h2>${d === today ? 'Today' : P.DAYS[d]}: ${w.name}</h2><ul class="list">${w.ex.map((e, i) => {
      const id = `ex${d}-${i}`, on = d === today;
      return `<li class="ex">${on ? check('block', id, isDone(id), e.name, e.sets) : `<span class="item"><span class="t">${e.name}<small>${e.sets}</small></span></span>`}${e.weight ? `<label><input type="number" inputmode="decimal" min="0" step="0.5" data-weight="${esc(e.name)}" value="${esc(state.weights[e.name] ?? '')}" aria-label="${esc(e.name)} weight">kg</label>` : ''}</li>`;
    }).join('')}</ul>`).join('')}
    ${state.settings.life.includes('desk') ? `<h2>Desk stretch, every work day</h2><ul class="list">${P.DESK.map((e, i) => `<li>${check('block', 'desk' + i, isDone('desk' + i), e.name, e.sets)}</li>`).join('')}</ul>` : ''}
    <p class="mut" style="margin-top:16px">Finish each set feeling you could do 2 or 3 more. When that gets easy, add a little weight. Stop if something hurts, and check with a doctor first if you have an injury or health condition.</p>`;
  },
  hustle() {
    const id = state.settings.hustle, h = P.HUSTLES[id], done = state.hustle[id] || {};
    const all = h.weeks.flatMap((w, i) => w[1].map((t, j) => [`${i}-${j}`, t])), next = all.find(([k]) => !done[k]), n = all.filter(([k]) => done[k]).length;
    return `<h1>Side hustle</h1><p class="mut">${h.label}. ${n} of ${all.length} sessions done.</p>
    <section class="now"><span class="mut">Next session</span><strong>${next ? esc(next[1]) : 'All four weeks done'}</strong>${next ? '' : '<p>Pick your next plan in Setup.</p>'}</section>
    ${h.weeks.map(([name, ts], i) => `<h2>Week ${i + 1}: ${name}</h2><ul class="list">${ts.map((t, j) => `<li>${check('hustle', `${i}-${j}`, done[`${i}-${j}`], t, ['Tuesday', 'Thursday', 'Saturday'][j])}</li>`).join('')}</ul>`).join('')}`;
  },
  progress() {
    const days = thisWeek(), today = dkey(), h = days.map((d) => ({ d, ...score(d), past: dkey(d) <= today }));
    const sum = (rows, f) => rows.reduce((n, x) => n + f(x), 0), past = h.filter((x) => x.past);
    const cat = (c) => [sum(h, (x) => x.list.filter((b) => b.cat === c && isDone(b.id, dkey(x.d))).length), sum(h, (x) => x.list.filter((b) => b.cat === c).length)];
    const fit = cat('fitness'), hus = cat('hustle'), pct = Math.round(sum(past, (x) => x.done) / sum(past, (x) => x.total) * 100);
    const habits = sum(h, (x) => x.list.filter((b) => b.habit && isDone(b.id, dkey(x.d))).length), run = streak();
    const rows = [['Workouts done', fit[0], fit[1], ''], ['Side hustle sessions', hus[0], hus[1], ''], ['Checklist completed', pct, 80, '%'], ['Healthy habits ticked', habits, 20, ''], ['Days in a row', run, 7, '']].filter((r) => r[2]);
    return `<h1>Progress</h1><p class="mut">${esc(who)}, this week from Monday</p>
    <h2>Checklist completed each day</h2><ul class="days">${h.map((x) => { const p = Math.round(x.done / x.total * 100); return `<li ${dkey(x.d) === today ? 'aria-current="date"' : ''}><span class="n">${x.past ? p + '%' : ''}</span><span class="tube"><i style="height:${p}%"></i></span><span>${P.DAYS[x.d.getDay()]}</span></li>`; }).join('')}</ul>
    <h2>KPIs this week</h2><ul class="list">${rows.map(([n, v, t, u]) => `<li class="kpi"><div class="row"><span>${n}</span><span><b>${v}${u}</b> <span class="mut">of ${t}${u}${v >= t ? ', target met' : ''}</span></span></div>${meter(v / t, `${v}${u} of ${t}${u}`)}</li>`).join('')}</ul>
    <h2>Your own KPIs</h2>${state.kpis.length ? `<ul class="list">${state.kpis.map((k) => { const share = (k.now - k.start) / (k.target - k.start); return `<li class="kpi"><div class="row"><span class="t">${esc(k.name)}</span><label class="mut">Now <input type="number" step="any" inputmode="decimal" data-kpi="${esc(k.id)}" value="${esc(k.now)}"></label></div>${meter(share, k.name)}<div class="row mut"><span>Started at ${esc(k.start)}. Target ${esc(k.target)}${share >= 1 ? ', met' : ''}.</span><button class="link" data-act="dropKpi" data-id="${esc(k.id)}" aria-label="Remove ${esc(k.name)}">Remove</button></div></li>`; }).join('')}</ul>` : '<p class="mut">Add any number you want to move, like monthly income or body weight. It can go up or down.</p>'}
    <form class="newkpi" data-form="kpi"><input name="name" aria-label="KPI name" placeholder="KPI name" maxlength="60" required autocomplete="off"><div class="two"><label>Where it is now<input name="now" type="number" step="any" inputmode="decimal" required></label><label>Target<input name="target" type="number" step="any" inputmode="decimal" required></label></div><button class="btn wide">Add KPI</button></form>`;
  },
  setup() {
    const s = state.settings;
    const chips = (type, name, opts, on) => `<div class="chips">${opts.map(([v, l]) => `<label><input type="${type}" name="${name}" value="${v}" ${on(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
    const pairs = (o) => Object.entries(o).map(([k, v]) => [k, v.label || v]);
    return `<h1>${esc(who)} setup</h1><p class="mut">Your plan is already set. Only change it if your routine changes.</p><button class="btn alt wide" data-act="leave">Switch person</button><form data-form="setup">
    <fieldset><legend>Work days</legend>${chips('checkbox', 'workDays', [1, 2, 3, 4, 5, 6, 0].map((d) => [d, P.DAYS[d]]), (v) => s.workDays.includes(v))}</fieldset>
    <fieldset><legend>Times</legend><div class="two">
    ${[['workStart', 'Work starts'], ['workEnd', 'Work ends'], ['wake', 'Wake up'], ['bed', 'Bedtime']].map(([k, l]) => `<label>${l}<input type="time" name="${k}" value="${s[k]}" required></label>`).join('')}
    <label>Travel each way (min)<input type="number" name="commute" min="0" max="180" step="5" value="${s.commute}" required></label></div></fieldset>
    <fieldset><legend>Fitness goal</legend>${chips('radio', 'goal', pairs(P.GOALS), (v) => s.goal === v)}</fieldset>
    <fieldset><legend>Side hustle</legend>${chips('radio', 'hustle', pairs(P.HUSTLES), (v) => s.hustle === v)}</fieldset>
    <fieldset><legend>Make time for</legend>${chips('checkbox', 'life', pairs(P.LIFE), (v) => s.life.includes(v))}</fieldset>
    <p id="err" role="alert"></p><button class="btn wide">Plan my week</button></form>
    <h2>Backup</h2><p class="mut">Your ticks, tasks, weights and KPIs stay on this phone. Save a copy before you change phones or clear your browser.</p>
    <div class="two"><button class="btn alt wide" data-act="backup">Save a copy</button><button class="btn alt wide" data-act="restore">Load a copy</button></div>
    <input type="file" id="file" accept="application/json,.json" hidden>`;
  },
};
const TABS = ['today', 'week', 'fitness', 'hustle', 'progress'];
function render(top) {
  if (!who) {
    $('#view').innerHTML = `<div class="pick"><h1>Who is this?</h1><p class="mut">Each person has their own plan, checklist and KPIs.</p>${PEOPLE.map((p) => `<button class="person" data-act="enter" data-id="${p}">${p}</button>`).join('')}</div>`;
    $('#tabs').hidden = true; return;
  }
  state.tasks = state.tasks.filter((t) => !t.done || t.doneOn === dkey());
  $('#view').innerHTML = `<div class="top"><span>LifeStyle</span><button data-act="tab" data-id="setup">${who} setup</button></div>` + views[tab]();
  $('#tabs').hidden = false;
  $('#tabs').innerHTML = TABS.map((t) => `<button data-act="tab" data-id="${t}" ${t === tab ? 'aria-current="page"' : ''}>${t[0].toUpperCase() + t.slice(1)}</button>`).join('');
  if (top) scrollTo(0, 0);
}
async function give(name, type, body) {
  const file = new File([body], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000); toast('Saved ' + name);
}
const acts = {
  tab: (id) => { tab = id; render(true); },
  day: (id) => { weekDay = +id; render(); },
  enter: (id) => { who = id; store.set(KEY + ':who', id); state = load(id); save(); tab = 'today'; render(true); },
  leave: () => { who = null; store.set(KEY + ':who', ''); state = fresh(); render(true); },
  block: (id) => {
    const k = dkey(), day = state.done[k] = { ...state.done[k], [id]: !isDone(id) }, d = new Date().getDay(), w = P.GOALS[state.settings.goal].days[d];
    // Ticking every exercise also ticks the session on the checklist.
    if (/^ex/.test(id) && w && w.ex.every((_, i) => day[`ex${d}-${i}`])) Object.assign(day, { workout: true }, w.gym && { swim: true });
    if (/^desk/.test(id) && P.DESK.every((_, i) => day['desk' + i])) day.stretch = true;
    save(); render();
  },
  task: (id) => { const t = state.tasks.find((x) => x.id === id); t.done = !t.done; t.doneOn = dkey(); save(); render(); },
  dropKpi: (id) => { const k = state.kpis.find((x) => x.id === id); if (!confirm(`Remove ${k.name}?`)) return; state.kpis = state.kpis.filter((x) => x !== k); save(); render(); },
  hustle: (id) => {
    const h = state.settings.hustle, d = state.hustle[h] || {}, on = !d[id]; state.hustle[h] = { ...d, [id]: on };
    if (on) state.done[dkey()] = { ...state.done[dkey()], hustle: true };
    save(); render();
  },
  ics: () => give(`lifestyle-${who}.ics`, 'text/calendar', P.toICS(state.settings, new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone, who)),
  backup: () => give(`lifestyle-${who}-backup.json`, 'application/json', JSON.stringify(state)),
  restore: () => $('#file').click(),
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const { act, id } = b.dataset; acts[act](id);
  const again = [...document.querySelectorAll(`[data-act="${act}"]`)].find((x) => x.dataset.id === id); if (again) again.focus({ preventScroll: true });
});
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(e.target);
  if (e.target.dataset.form === 'task') {
    const text = f.get('t').trim(); if (!text) return;
    state.tasks.push({ id: Date.now().toString(36), text, done: false }); save(); render(); $('[name=t]').focus(); return;
  }
  if (e.target.dataset.form === 'kpi') {
    const now = +f.get('now'), target = +f.get('target'), name = f.get('name').trim();
    if (!name) return; if (now === target) { toast('Pick a target that is different from where you are now.'); return; }
    state.kpis.push({ id: Date.now().toString(36), name, start: now, now, target }); save(); render(); return;
  }
  const s = { workDays: f.getAll('workDays').map(Number), life: f.getAll('life'), commute: +f.get('commute') };
  for (const k of ['workStart', 'workEnd', 'wake', 'bed', 'goal', 'hustle']) s[k] = f.get(k);
  const err = P.validate(s); if (err) { $('#err').textContent = err; $('#err').className = 'warn'; return; }
  state.settings = s; save(); tab = 'week'; render(true); toast('Week planned. Get a new calendar file to update your calendar.');
});
document.addEventListener('change', async (e) => {
  if (e.target.dataset.weight) { state.weights[e.target.dataset.weight] = e.target.value; save(); }
  if (e.target.dataset.kpi) { const k = state.kpis.find((x) => x.id === e.target.dataset.kpi); if (e.target.value !== '') k.now = +e.target.value; save(); render(); }
  if (e.target.id === 'file' && e.target.files[0]) {
    try {
      const x = upgrade(JSON.parse(await e.target.files[0].text()), who), s = x.settings;
      if (!Array.isArray(x.tasks) || !Array.isArray(x.kpis) || !P.GOALS[s.goal] || !P.HUSTLES[s.hustle] || P.validate(s)) throw 0;
      state = x; save(); render(); toast('Copy loaded.');
    } catch { toast('That file is not a LifeStyle backup.'); }
    e.target.value = '';
  }
});
const tickOver = () => { if (who && tab === 'today' && document.activeElement.tagName !== 'INPUT') render(); };
setInterval(tickOver, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tickOver(); });
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
