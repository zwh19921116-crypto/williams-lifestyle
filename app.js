const P = window.Plan, KEY = 'williams-lifestyle', $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fresh = () => ({ version: 3, settings: { ...P.DEFAULTS }, done: {}, tasks: [], weights: {}, hustle: {} });
// Phones still on the first starter plan move to the new one. Changed settings are kept.
const onOldPlan = ({ version, settings: s }) => !version && !!s && s.workStart === '09:00' && s.workEnd === '17:00' && s.goal === 'health' && s.hustle === 'test';
let state = fresh();
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) state = { ...state, ...saved, version: 3, settings: { ...P.DEFAULTS, ...(onOldPlan(saved) ? {} : saved.settings) } };
  // Desk breaks arrived in version 3, so switch them on once.
  if (saved && !(saved.version >= 3) && !state.settings.life.includes('desk')) state.settings.life = [...state.settings.life, 'desk'];
} catch {}
let tab = 'today', weekDay = new Date().getDay();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('This browser is blocking storage, so ticks will not be kept.'); } };
const dkey = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const isDone = (id, k = dkey()) => !!(state.done[k] || {})[id];
const time = (m) => P.clock(m);
const span = (m) => [m >= 60 && Math.floor(m / 60) + ' hr', m % 60 && m % 60 + ' min'].filter(Boolean).join(' ');
let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 3500); }

const COUNTED = ['fitness', 'hustle', 'life', 'home'];
const countable = (d) => P.buildDay(state.settings, d).blocks.filter((b) => COUNTED.includes(b.cat));
// A day counts when at least half its planned blocks were ticked. Today never breaks a streak.
function streak() {
  let n = 0; const d = new Date();
  for (let i = 0; i < 366; i++, d.setDate(d.getDate() - 1)) {
    const list = countable(d.getDay()); if (!list.length) continue;
    const ok = list.filter((b) => isDone(b.id, dkey(d))).length / list.length >= .5;
    if (ok) n++; else if (i) break;
  }
  return n;
}
const pos = (b, axis) => { const a = P.mins(state.settings.wake), z = P.mins(state.settings.bed) - a; return `${axis ? 'top' : 'left'}:${(b.start - a) / z * 100}%;${axis ? 'height' : 'width'}:${b.min / z * 100}%`; };
const check = (act, id, on, title, sub, pre = '') => `<button class="item" data-act="${act}" data-id="${esc(id)}" aria-pressed="${!!on}">${pre}<span class="t">${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="tick"></span></button>`;

const views = {
  today() {
    const d = new Date(), s = state.settings, { blocks } = P.buildDay(s, d.getDay()), m = nowMin(), a = P.mins(s.wake), z = P.mins(s.bed);
    const cur = blocks.find((b) => m >= b.start && m < b.start + b.min), next = blocks.find((b) => b.start > m);
    const cnt = countable(d.getDay()), got = cnt.filter((b) => isDone(b.id)).length, run = streak();
    const head = cur ? ['Now, until ' + time(cur.start + cur.min), cur.title, cur.note]
      : m < a || m >= z ? ['Now', 'Sleep', 'Up at ' + s.wake + '.'] : ['Now', 'Free time', ''];
    return `<div class="row"><h1>${d.toLocaleDateString('en-AU', { weekday: 'long' })}</h1><span class="mut">${d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}</span></div>
    <div class="ribbon" aria-hidden="true">${blocks.map((b) => `<i class="c-${b.cat}" style="${pos(b)}"></i>`).join('')}${m >= a && m <= z ? `<b style="left:${(m - a) / (z - a) * 100}%"></b>` : ''}</div>
    <div class="row mut"><span>${got} of ${cnt.length} done today</span><span>${run ? run + (run === 1 ? ' day' : ' days') + ' in a row' : 'Finish half to start a streak'}</span></div>
    <section class="now"><span class="mut">${head[0]}</span><strong>${esc(head[1])}</strong>${head[2] ? `<p>${esc(head[2])}</p>` : ''}${next && m >= a ? `<p class="mut">Next: ${esc(next.title)} at ${time(next.start)}</p>` : ''}</section>
    <h2>To do</h2><form class="add" data-form="task"><input name="t" aria-label="New task" placeholder="Add a task" maxlength="140" autocomplete="off"><button class="btn">Add</button></form>
    ${state.tasks.length ? `<ul class="list">${state.tasks.map((t) => `<li>${check('task', t.id, t.done, t.text)}</li>`).join('')}</ul>${state.tasks.some((t) => t.done) ? '<button class="btn alt wide" data-act="clear">Clear finished tasks</button>' : ''}` : '<p class="mut">Nothing extra to do. Your plan is below.</p>'}
    <h2>Plan</h2><ul class="list">${blocks.map((b) => `<li class="c-${b.cat}">${check('block', b.id, isDone(b.id), b.title, span(b.min), `<time>${time(b.start)}</time><span class="bar"></span>`)}</li>`).join('')}</ul>
    <h2>Daily habits</h2><ul class="list">${P.HABITS.map((h, i) => `<li>${check('block', 'habit' + i, isDone('habit' + i), h)}</li>`).join('')}</ul>`;
  },
  week() {
    const week = P.buildWeek(state.settings), order = [1, 2, 3, 4, 5, 6, 0], { blocks } = week[weekDay], total = {};
    week.forEach((x) => x.blocks.forEach((b) => { total[b.cat] = (total[b.cat] || 0) + b.min; }));
    const names = { work: 'Work', fitness: 'Fitness', hustle: 'Hustle', life: 'People', home: 'Home', rest: 'Rest' };
    const missed = week.flatMap((x, d) => x.missed.map((t) => `${t} (${P.DAYS[d]})`));
    return `<h1>Your week</h1><div class="grid">${order.map((d) => `<button data-act="day" data-id="${d}" aria-pressed="${d === weekDay}">${P.DAYS[d]}<span class="col">${week[d].blocks.map((b) => `<i class="c-${b.cat}" style="${pos(b, 1)}"></i>`).join('')}</span></button>`).join('')}</div>
    <div class="key">${Object.keys(names).filter((k) => total[k]).map((k) => `<span class="c-${k}">${names[k]} ${span(total[k])}</span>`).join('')}</div>
    ${missed.length ? `<p class="warn">No room for: ${esc(missed.join(', '))}. Change your times in Setup to fit them.</p>` : ''}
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
  setup() {
    const s = state.settings;
    const chips = (type, name, opts, on) => `<div class="chips">${opts.map(([v, l]) => `<label><input type="${type}" name="${name}" value="${v}" ${on(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
    const pairs = (o) => Object.entries(o).map(([k, v]) => [k, v.label || v]);
    return `<h1>Setup</h1><p class="mut">Your plan is already set. Only use this page if your routine changes.</p><form data-form="setup">
    <fieldset><legend>Work days</legend>${chips('checkbox', 'workDays', [1, 2, 3, 4, 5, 6, 0].map((d) => [d, P.DAYS[d]]), (v) => s.workDays.includes(v))}</fieldset>
    <fieldset><legend>Times</legend><div class="two">
    ${[['workStart', 'Work starts'], ['workEnd', 'Work ends'], ['wake', 'Wake up'], ['bed', 'Bedtime']].map(([k, l]) => `<label>${l}<input type="time" name="${k}" value="${s[k]}" required></label>`).join('')}
    <label>Travel each way (min)<input type="number" name="commute" min="0" max="180" step="5" value="${s.commute}" required></label></div></fieldset>
    <fieldset><legend>Fitness goal</legend>${chips('radio', 'goal', pairs(P.GOALS), (v) => s.goal === v)}</fieldset>
    <fieldset><legend>Side hustle</legend>${chips('radio', 'hustle', pairs(P.HUSTLES), (v) => s.hustle === v)}</fieldset>
    <fieldset><legend>Make time for</legend>${chips('checkbox', 'life', pairs(P.LIFE), (v) => s.life.includes(v))}</fieldset>
    <p id="err" role="alert"></p><button class="btn wide">Plan my week</button></form>
    <h2>Backup</h2><p class="mut">Your ticks, tasks and weights stay on this phone. Save a copy before you change phones or clear your browser.</p>
    <div class="two"><button class="btn alt wide" data-act="backup">Save a copy</button><button class="btn alt wide" data-act="restore">Load a copy</button></div>
    <input type="file" id="file" accept="application/json,.json" hidden>`;
  },
};
function render(top) {
  $('#view').innerHTML = views[tab]();
  $('#tabs').innerHTML = Object.keys(views).map((t) => `<button data-act="tab" data-id="${t}" ${t === tab ? 'aria-current="page"' : ''}>${t[0].toUpperCase() + t.slice(1)}</button>`).join('');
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
  block: (id) => { const k = dkey(); state.done[k] = { ...state.done[k], [id]: !isDone(id) }; save(); render(); },
  task: (id) => { const t = state.tasks.find((x) => x.id === id); t.done = !t.done; save(); render(); },
  clear: () => { state.tasks = state.tasks.filter((t) => !t.done); save(); render(); },
  hustle: (id) => { const h = state.settings.hustle, d = state.hustle[h] || {}; state.hustle[h] = { ...d, [id]: !d[id] }; save(); render(); },
  ics: () => give('williams-lifestyle.ics', 'text/calendar', P.toICS(state.settings, new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)),
  backup: () => give('williams-lifestyle-backup.json', 'application/json', JSON.stringify(state)),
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
  const s = { workDays: f.getAll('workDays').map(Number), life: f.getAll('life'), commute: +f.get('commute') };
  for (const k of ['workStart', 'workEnd', 'wake', 'bed', 'goal', 'hustle']) s[k] = f.get(k);
  const err = P.validate(s); if (err) { $('#err').textContent = err; $('#err').className = 'warn'; return; }
  state.settings = s; save(); tab = 'week'; render(true); toast('Week planned. Get a new calendar file to update your calendar.');
});
document.addEventListener('change', async (e) => {
  if (e.target.dataset.weight) { state.weights[e.target.dataset.weight] = e.target.value; save(); }
  if (e.target.id === 'file' && e.target.files[0]) {
    try {
      const x = JSON.parse(await e.target.files[0].text()), s = { ...P.DEFAULTS, ...x.settings };
      if (!x.settings || !Array.isArray(x.tasks) || !P.GOALS[s.goal] || !P.HUSTLES[s.hustle] || P.validate(s)) throw 0;
      state = { ...fresh(), ...x, settings: s }; save(); render(); toast('Copy loaded.');
    } catch { toast('That file is not a LifeStyle backup.'); }
    e.target.value = '';
  }
});
const tickOver = () => { if (tab === 'today' && document.activeElement.tagName !== 'INPUT') render(); };
setInterval(tickOver, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tickOver(); });
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
