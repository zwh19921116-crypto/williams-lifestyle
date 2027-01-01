const P = window.Plan, KEY = 'williams-lifestyle', $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Set by the server after Google sign-in. Empty on a plain web host, where people pick their name instead.
const CLOUD = document.documentElement.dataset.who || '';
let plansBox = () => '', onSave = () => {}, askBox = () => '', giveTask = () => {}, healthBox = () => '', placeBox = () => '', lockBox = () => '', adminBox = () => '', sharedBox = () => '';
const PEOPLE = ['YSM', 'VZI'];
// YSM has a gym membership only. VZI has gym and pool.
const START = { YSM: { goal: 'gym', workStart: '10:00', workEnd: '18:00' }, VZI: {} };
const fresh = (name) => ({ version: 6, settings: { ...P.DEFAULTS, ...START[name] }, done: {}, tasks: [], weights: {}, hustle: {}, kpis: [], lifts: {}, body: { height: null, log: {} } });
const GENDER = { YSM: 'Female', VZI: 'Male' };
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
let who = CLOUD || store.get(KEY + ':who'), state = fresh();
if (!PEOPLE.includes(who)) who = null; else state = load(who);
let tab = 'today', weekDay = new Date().getDay();
const save = () => { if (!store.set(`${KEY}:${who}`, JSON.stringify(state))) toast('This browser is blocking storage, so ticks will not be kept.'); onSave(); };
const dkey = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const isDone = (id, k = dkey()) => !!(state.done[k] || {})[id];
const time = (m) => P.clock(m);
const span = (m) => [m >= 60 && Math.floor(m / 60) + ' hr', m % 60 && m % 60 + ' min'].filter(Boolean).join(' ');
let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 3500); }

// Features the admin has switched off for this person. They leave the screens and the weekly plan, but nothing saved is deleted.
let hidden = CLOUD ? (() => { try { return JSON.parse(store.get(`${KEY}:${who}:off`)) || null; } catch { return null; } })() || (who === 'YSM' ? ['hustle'] : []) : [];
const shown = (f) => !hidden.includes(f), planned = () => ({ ...state.settings, off: hidden });
const COUNTED = ['fitness', 'hustle', 'life', 'home'];
// Everything to tick on a given weekday: planned blocks plus the daily habits.
const dayItems = (d) => [
  ...P.buildDay(planned(), d).blocks.filter((b) => COUNTED.includes(b.cat) || b.id === 'stretch'),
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
/* Analytics: looks back over whole weeks, from the first day anything was ticked. */
let pview = 'week', range = 4, picked = null;
const seg = (act, opts, on) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-act="${act}" data-id="${v}" aria-pressed="${v === on}">${l}</button>`).join('')}</div>`;
const dmy = (d) => d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
function history(weeks) {
  const first = Object.keys(state.done).filter((k) => Object.values(state.done[k]).some(Boolean)).sort()[0], today = dkey(), mon = thisWeek()[0], out = [];
  if (!first) return out;
  for (let w = weeks - 1; w >= 0; w--) {
    const days = [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - w * 7 + i), k = dkey(d); return { d, k, on: k >= first && k <= today, ...score(d) }; });
    const live = days.filter((x) => x.on), count = (f) => live.reduce((n, x) => n + x.list.filter((b) => f(b) && isDone(b.id, x.k)).length, 0);
    out.push({ start: days[0].d, days, live: live.length, pct: live.length ? Math.round(live.reduce((n, x) => n + x.done, 0) / live.reduce((n, x) => n + x.total, 0) * 100) : null,
      workouts: count((b) => b.cat === 'fitness'), planned: days.reduce((n, x) => n + x.list.filter((b) => b.cat === 'fitness').length, 0), hustle: count((b) => b.cat === 'hustle') });
  }
  return out;
}
function bars(id, weeks, value, max, say) {
  const live = weeks.filter((w) => w.live), sel = live.find((w) => picked === `${id}:${dkey(w.start)}`) || live[live.length - 1];
  return `<p class="say" role="status"><b>${say(sel)}</b> <span class="mut">week of ${dmy(sel.start)}</span></p>
  <div class="bars">${weeks.map((w) => { const t = `Week of ${dmy(w.start)}: ${w.live ? say(w) : 'no data'}`; return `<button data-act="bar" data-id="${id}:${dkey(w.start)}" aria-label="${t}" title="${t}" ${w.live ? '' : 'disabled'} ${w === sel ? 'aria-pressed="true"' : ''}><i style="height:${w.live ? Math.max(2, value(w) / max * 100) : 0}%"></i></button>`; }).join('')}</div>
  <div class="ends mut"><span>${dmy(weeks[0].start)}</span><span>This week</span></div>`;
}
function line(points, target) {
  const v = points.map((p) => p.v), lo = Math.min(...v, target ?? v[0]), hi = Math.max(...v, target ?? v[0]), t0 = fromKey(points[0].d), t1 = fromKey(points[points.length - 1].d);
  const x = (p) => 6 + (t1 > t0 ? (fromKey(p.d) - t0) / (t1 - t0) : 1) * 288, y = (n) => 62 - (hi > lo ? (n - lo) / (hi - lo) : .5) * 54, last = points[points.length - 1];
  return `<svg class="line" viewBox="0 0 300 70" role="img" aria-label="From ${v[0]} on ${dmy(t0)} to ${last.v} on ${dmy(t1)}">${target == null ? '' : `<line x1="6" x2="294" y1="${y(target)}" y2="${y(target)}" class="goal"/>`}<polyline points="${points.map((p) => `${x(p).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')}"/>${points.map((p) => `<circle cx="${x(p).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="${p === last ? 4 : 2.5}"><title>${dmy(fromKey(p.d))}: ${p.v}</title></circle>`).join('')}</svg>`;
}
// Body readings live only in this person's own saved data. They are never put in Shared and never sent to an AI service.
const STATS = { kg: ['Weight', 'kg', 25, 300], fat: ['Body fat', '%', 2, 75], muscle: ['Muscle', 'kg', 5, 150], water: ['Water', '%', 20, 80], bone: ['Bone mass', 'kg', .5, 10], visceral: ['Visceral fat', '', 1, 60], bmi: ['BMI', '', 8, 80], burn: ['Metabolic rate', 'kcal', 500, 5000], pulse: ['Heart rate', 'bpm', 30, 220], lean: ['Lean mass', 'kg', 10, 200], steps: ['Steps', '', 1, 150000] };
const readings = (k) => Object.entries(state.body.log).filter(([, x]) => x && x[k] > 0).sort().map(([d, x]) => ({ d, v: x[k] }));
const unit = (k, v) => `${v}${STATS[k][1] === '%' ? '%' : STATS[k][1] ? ' ' + STATS[k][1] : ''}`;
function profile() {
  const tall = state.body.height, kg = readings('kg'), days = Object.keys(state.body.log).filter((d) => state.body.log[d] && Object.values(state.body.log[d]).some((v) => v > 0)).sort().reverse();
  const field = (k) => `<label>${STATS[k][0]}${STATS[k][1] ? ` (${STATS[k][1]})` : ''}<input name="${k}" type="number" inputmode="decimal" min="${STATS[k][2]}" max="${STATS[k][3]}" step="any" autocomplete="off"></label>`;
  return `<section class="card me"><dl><div><dt>Gender</dt><dd>${GENDER[who]}</dd></div><div><dt>Height</dt><dd>${tall ? tall + ' cm' : 'Not set'}</dd></div><div><dt>Weight</dt><dd>${kg.length ? kg[kg.length - 1].v + ' kg' : 'Not set'}</dd></div></dl>
    <form data-form="body"><div class="two"><label>Height (cm)<input name="height" type="number" inputmode="decimal" min="100" max="230" step="any" value="${tall || ''}"></label>${field('kg')}</div><details><summary>More from your scale</summary><div class="two">${Object.keys(STATS).slice(1).map(field).join('')}</div></details><button class="btn wide">Save today's readings</button></form>
    <p class="mut">Only you can see this. It is never sent to Groq or Google.</p></section>
    ${days.length ? `<h2>Your body over time</h2><ul class="list">${Object.keys(STATS).map((k) => [k, readings(k)]).filter(([, l]) => l.length).map(([k, l]) => { const last = l[l.length - 1], move = Math.round((last.v - l[0].v) * 10) / 10; return `<li class="kpi"><div class="row"><span>${STATS[k][0]}</span><span class="nowrap"><b>${unit(k, last.v)}</b>${l.length > 1 ? ` <span class="mut">${move ? `${move < 0 ? 'down' : 'up'} ${unit(k, Math.abs(move))}` : 'no change'} since ${dmy(fromKey(l[0].d))}</span>` : ''}</span></div>${l.length > 1 ? line(l) : ''}</li>`; }).join('')}</ul>
    <details><summary>All readings</summary><ul class="list">${days.map((d) => `<li class="row weigh"><span><b>${dmy(fromKey(d))}</b><br><span class="mut">${Object.keys(STATS).filter((k) => state.body.log[d][k] > 0).map((k) => `${STATS[k][0]} ${unit(k, state.body.log[d][k])}`).join(', ')}</span></span><button class="link" data-act="dropReading" data-id="${d}" aria-label="Remove readings from ${dmy(fromKey(d))}">Remove</button></li>`).join('')}</ul></details>` : ''}`;
}
function analytics() {
  const weeks = history(range), live = weeks.filter((w) => w.live), all = weeks.flatMap((w) => w.days.filter((x) => x.on));
  const top = seg('range', [[4, '4 weeks'], [12, '12 weeks']], range);
  if (!live.length) return `${top}<p class="mut" style="margin-top:18px">Nothing to show yet. Tick something off on Today and your trends start here.</p>`;
  let run = 0, best = 0; all.forEach((x) => { run = x.done / x.total >= .5 ? run + 1 : 0; best = Math.max(best, run); });
  const avg = Math.round(all.reduce((n, x) => n + x.done, 0) / all.reduce((n, x) => n + x.total, 0) * 100), most = Math.max(...weeks.map((w) => Math.max(w.planned, w.workouts)), 1);
  const lifts = Object.entries(state.lifts || {}).map(([name, log]) => [name, Object.entries(log).sort().map(([d, v]) => ({ d, v }))]).filter(([, l]) => l.length > 1);
  const kpis = state.kpis.filter((k) => (k.log || []).length > 1);
  return `${top}<div class="tiles">${[[avg + '%', 'of checklist done'], [live.reduce((n, w) => n + w.workouts, 0), 'workouts'], [best, best === 1 ? 'day best streak' : 'days best streak']].map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
  <h2>Checklist</h2><section class="card">${bars('pct', weeks, (w) => w.pct, 100, (w) => w.pct + '% done')}</section>
  <h2>Workouts</h2><section class="card">${bars('fit', weeks, (w) => w.workouts, most, (w) => `${w.workouts} of ${w.planned} done`)}</section>
  <h2>Every day</h2><section class="card"><div class="heat" style="--n:${weeks.length}"><div>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}</div>${weeks.map((w) => `<div>${w.days.map((x) => { const p = Math.round(x.done / x.total * 100), t = `${dmy(x.d)}: ${x.on ? p + '%' : 'no data'}`; return `<i class="h${x.on ? (p ? Math.ceil(p / 25) : 0) : 'x'}" role="img" aria-label="${t}" title="${t}"></i>`; }).join('')}</div>`).join('')}</div>
  <div class="ends mut"><span>None done</span><span class="scale"><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i></span><span>All done</span></div></section>
  <h2>Habits</h2><ul class="list">${P.HABITS.map((h, i) => { const n = all.filter((x) => isDone('habit' + i, x.k)).length; return `<li class="kpi"><div class="row"><span>${h}</span><span class="nowrap"><b>${Math.round(n / all.length * 100)}%</b> <span class="mut">of days</span></span></div>${meter(n / all.length, `${n} of ${all.length} days`)}</li>`; }).join('')}</ul>
  ${kpis.length ? `<h2>Your KPIs</h2><ul class="list">${kpis.map((k) => `<li class="kpi"><div class="row"><span class="t">${esc(k.name)}</span><span class="nowrap"><b>${esc(k.now)}</b> <span class="mut">target ${esc(k.target)}</span></span></div>${line(k.log, k.target)}</li>`).join('')}</ul><p class="mut" style="margin-top:8px">The dashed line is your target.</p>` : ''}
  ${lifts.length ? `<h2>Weights lifted</h2><ul class="list">${lifts.map(([name, l]) => `<li class="kpi"><div class="row"><span class="t">${esc(name)}</span><span class="nowrap"><b>${l[l.length - 1].v} kg</b> <span class="mut">from ${l[0].v} kg</span></span></div>${line(l)}</li>`).join('')}</ul>` : ''}
  <details><summary>See the numbers</summary><table><thead><tr><th>Week of</th><th>Checklist</th><th>Workouts</th>${shown('hustle') ? '<th>Hustle</th>' : ''}</tr></thead><tbody>${live.map((w) => `<tr><td>${dmy(w.start)}</td><td>${w.pct}%</td><td>${w.workouts} of ${w.planned}</td>${shown('hustle') ? `<td>${w.hustle}</td>` : ''}</tr>`).join('')}</tbody></table></details>`;
}
// One point per day for a number that changes over time.
const logged = (log, v) => [...(log || []).filter((p) => p.d !== dkey()), { d: dkey(), v }];
const pos = (b, axis) => { const a = P.mins(state.settings.wake), z = P.mins(state.settings.bed) - a; return `${axis ? 'top' : 'left'}:${(b.start - a) / z * 100}%;${axis ? 'height' : 'width'}:${b.min / z * 100}%`; };
const check = (act, id, on, title, sub, pre = '') => `<button class="item" data-act="${act}" data-id="${esc(id)}" aria-pressed="${!!on}">${pre}<span class="t">${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="tick"></span></button>`;

/* Meals and groceries belong to the household, so both people see the same ones. Changes wait in a queue until they are saved, so the list works in a shop with no signal. */
const HOME = KEY + ':home'; let home = { vals: {}, queue: {} }, onHome = () => { Object.assign(home.vals, home.queue); home.queue = {}; };
try { home = { ...home, ...JSON.parse(store.get(HOME)) }; } catch {}
const hv = (k) => (k in home.queue ? home.queue[k] : home.vals[k]);
const keepHome = () => store.set(HOME, JSON.stringify(home));
const setHome = (k, v) => { home.queue[k] = v; onHome(); keepHome(); };
let fitView = 'exercise', mealDay = (new Date().getDay() + 6) % 7, nextWeek = new Date().getDay() === 0, openMeal = null, openMove = null;
const mealWeek = () => { const m = thisWeek()[0]; return dkey(new Date(m.getFullYear(), m.getMonth(), m.getDate() + (nextWeek ? 7 : 0))); };
const leftOut = () => String(hv('out') || '').split(',').filter((x) => x in Meals.LEAVE_OUT);
const mealAt = (d, slot) => Meals.pick(slot, d, hv(`m:${mealWeek()}:${d}:${slot}`), leftOut());
const weekPick = () => seg('nextWeek', [['0', 'This week'], ['1', 'Next week']], nextWeek ? '1' : '0');
function mealsView() {
  const out = leftOut();
  return `${weekPick()}<div class="daypick" role="group" aria-label="Day">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n, i) => `<button data-act="mealDay" data-id="${i}" aria-pressed="${i === mealDay}">${n}</button>`).join('')}</div>
  <ul class="list">${Object.entries(Meals.SLOTS).map(([s, label]) => { const id = mealAt(mealDay, s), m = Meals.MEALS[id], open = openMeal === s;
    return `<li class="c-${{ b: 'home', l: 'fitness', d: 'life' }[s]}"><button class="item" data-act="openMeal" data-id="${s}" aria-expanded="${open}"><span class="bar"></span><span class="t"><small>${label}, ${m.min} min</small>${m.name}</span><span class="chev"></span></button>
    ${open ? `<div class="how"><h3>For two people</h3><p>${Object.entries(m.ing).map(([i, n]) => `${Meals.amount(i, n)} ${n === 1 && !Meals.ING[i][1] ? Meals.ING[i][0].toLowerCase().replace(/oes$/, 'o').replace(/s$/, '') : Meals.ING[i][0].toLowerCase()}`).join(', ')}.</p><h3>How to make it</h3><ol>${m.steps.map((x) => `<li>${x}</li>`).join('')}</ol>${Meals.allowed(s, out).length > 1 ? `<button class="btn alt wide" data-act="swapMeal" data-id="${s}">Swap for another ${label.toLowerCase()}</button>` : ''}</div>` : ''}</li>`; }).join('')}</ul>
  <p class="mut" style="margin-top:12px">Simple, high in protein and veg. Eat a little more on gym days if you are hungry.</p>
  <h2>Foods to leave out</h2><div class="chips">${Object.entries(Meals.LEAVE_OUT).map(([k, l]) => `<label><input type="checkbox" data-out="${k}" ${out.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
  <p class="mut" style="margin-top:10px">Meals with these are replaced. If either of you has an allergy, still check every label.</p>`;
}
function groceryView() {
  const wk = mealWeek(), list = Meals.groceries((d, s) => hv(`m:${wk}:${d}:${s}`), leftOut()), extra = Object.keys({ ...home.vals, ...home.queue }).filter((k) => k.startsWith('x:') && typeof hv(k) === 'string').sort().map((k) => ({ k, text: hv(k) }));
  const all = [...list.flatMap((g) => g.items.map((i) => !!hv(`g:${wk}:${i.id}`))), ...extra.map((x) => !!hv('d' + x.k))], n = all.filter(Boolean).length;
  return `${weekPick()}<h2 class="row">Groceries<span class="mut">${n} of ${all.length} in the trolley</span></h2>${meter(n / all.length, `${n} of ${all.length}`)}
  <form class="add" data-form="grocery" style="margin-top:14px"><input name="g" aria-label="Add to the list" placeholder="Add something else" maxlength="80" autocomplete="off"><button class="btn">Add</button></form>
  ${extra.length ? `<h3>Added by you</h3><ul class="list">${extra.map((x) => `<li class="ex">${check('grocery', 'd' + x.k, hv('d' + x.k), x.text)}<button class="link" data-act="dropGrocery" data-id="${esc(x.k)}" aria-label="Remove ${esc(x.text)}">Remove</button></li>`).join('')}</ul>` : ''}
  ${list.map((g) => `<h3>${g.name}</h3><ul class="list">${g.items.map((i) => `<li>${check('grocery', `g:${wk}:${i.id}`, hv(`g:${wk}:${i.id}`), i.name, i.amount)}</li>`).join('')}</ul>`).join('')}
  <p class="mut" style="margin-top:12px">Enough for two people for the week. Check you have oil, vinegar, curry powder, chilli powder and dried herbs.</p>`;
}
// The exercise library and the full page for one exercise.
let exType = 'plan', openIds = [], backTo = 0;
const isHer = () => who === 'YSM';
const hasPool = () => Object.values(P.GOALS[state.settings.goal].days).some((w) => /pool/i.test(w.name));
const show = (name) => (Moves.has(name) ? `<button class="link show" data-act="openMove" data-id="${esc(Moves.ids(name).join(','))}" aria-label="Show me how to do ${esc(name)}">Show me how</button>` : '');
const working = (id, list = Moves.muscles(id)) => (list.length ? `<ul class="working" aria-label="Muscles working">${list.map(([a]) => `<li>${a}</li>`).join('')}</ul>` : '');
let grip = 0;
function gripBox(id) {
  const g = Moves.GRIPS[id]; if (!g) return ''; const x = g.list[grip] || g.list[0];
  return `<h2>Where to hold it</h2>${g.list.length > 1 ? seg('grip', g.list.map((y, i) => [i, y.name]), g.list.indexOf(x)) : ''}<div class="mapbox">${Moves.gripView(id, grip, isHer())}</div>
  <div class="gear"><strong>${x.where}</strong><p>${x.palms}</p><small style="margin-top:10px">Works</small>${working(id, x.gl.map((k) => Moves.MUSCLES[k]))}<p>${x.more}</p></div><p class="mut" style="margin-top:8px">${g.note}</p>`;
}
function moveView() {
  const m = Moves.M[openMove], list = (title, items, tag = 'ul') => `<h2>${title}</h2><${tag} class="steps">${items.map((x) => `<li>${x}</li>`).join('')}</${tag}>`;
  return `<button class="link back" data-act="closeMove">Back</button><h1 tabindex="-1">${m.name}</h1><p class="mut">Works: ${m.works.toLowerCase()}</p>
  ${openIds.length > 1 ? `<p style="margin-top:10px">Any of these will do. Pick the one that is free.</p>${seg('pickMove', openIds.map((id) => [id, Moves.M[id].name]), openMove)}` : ''}
  <div class="stage"><button data-act="pauseMove" aria-label="Pause or play">${figure(openMove)}</button><div class="row"><span id="breath">${Moves.breath(openMove, 0)}</span><span class="stagebtns"><button class="link" data-act="slowMove" aria-pressed="${slow}">${slow ? 'Normal speed' : 'Slow motion'}</button><button class="link" data-act="pauseMove">${playing ? 'Pause' : 'Play'}</button></span></div></div>
  ${m.gl.length ? `<p class="mut">Yellow shows the muscle working. It is brightest when you push, pull or lift.</p><h2>Muscles working</h2>${working(openMove)}<div class="mapbox">${Moves.muscleMap(openMove, isHer())}</div>` : ''}
  ${m.gear ? `<div class="gear"><small>What to use</small><strong>${m.gear}</strong><p>${m.look}</p></div>` : ''}
  ${gripBox(openMove)}
  <button class="btn wide" style="margin-top:18px" data-act="startMove">Start this exercise</button>
  ${list('Set up', m.set, 'ol')}${list('How to do it', m.cue, 'ol')}${list('Avoid', m.no)}<h2>Make it easier</h2><p>${m.ease}</p>
  ${P.LOADS[openMove] ? heavy(openMove) : ''}
  <p class="mut" style="margin-top:22px">Stop if anything hurts. Muscles can feel tired, but joints should not.</p>`;
}
const daysAgo = (k) => Math.round((fromKey(dkey()) - fromKey(k)) / 864e5);
function advice(id) {
  const log = Object.entries(state.lifts || {}).filter(([name]) => Moves.has(name) && Moves.ids(name).includes(id)).flatMap(([, l]) => Object.entries(l)).sort().map(([k, v]) => ({ d: daysAgo(k), v })), kg = readings('kg');
  return P.load(id, { her: isHer(), kg: kg.length ? kg[kg.length - 1].v : 0, height: state.body.height, log });
}
const tryKg = (a) => `Try ${a.kg} kg${a.kind === 'each' ? ' in each hand' : a.kind === 'bar' ? ' in total' : ''}`;
function heavy(id) {
  const a = advice(id);
  return `<h2>How heavy?</h2>${a ? `<section class="card me"><strong class="kg">${tryKg(a)}</strong><p>${a.why}${a.kind === 'bar' ? (a.kg < 20 ? ' A full-size bar is 20 kg by itself, so use dumbbells or a lighter bar.' : ' That includes the 20 kg bar.') : ''}</p></section>` : CLOUD && P.LOADS[id] ? '<p>Add your weight in Setup and Opal will suggest a starting weight.</p>' : ''}<p class="mut" style="margin-top:10px">Finish with good form and 2 or 3 still left in you. If you cannot, go lighter. Machines differ, so ask gym staff to check your setup the first time.</p>`;
}
function libraryView() {
  return Object.entries(Moves.TYPES[exType][1]).filter(([t]) => t !== 'pool' || hasPool()).map(([t, label]) => `${label ? `<h2>${label}</h2>` : '<div style="height:18px"></div>'}<ul class="lib">${Moves.of(t).map((id) => { const m = Moves.M[id]; return `<li><button data-act="openMove" data-id="${id}"><span class="thumb">${Moves.svg(id, isHer(), true)}</span><span><strong>${m.name}</strong><small>${m.works}</small></span></button></li>`; }).join('')}</ul>`).join('');
}
/* Guided sessions: shows each move, counts down every set and rest, and beeps for the last three seconds. */
let run = null, audio = null, lock = null;
const soundOn = () => store.get(KEY + ':sound') !== 'off';
function beep(high, long) {
  if (!soundOn()) return;
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime, len = long ? .5 : .16; o.type = 'sine'; o.frequency.value = high ? 880 : 587; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); } catch {}
}
const chinese = () => (store.get(KEY + ':chinese') === 'yue' ? 'yue' : 'zh');
const chime = () => { beep(false); setTimeout(() => beep(true), 110); };
const awake = async (on) => { try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else if (!on && lock) await lock.release(); } catch {} };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
/* Spoken trainer. The whole session is one sound track, like a podcast, so the phone can keep playing it while locked. */
const RATE = 16000, trainerOn = () => store.get(KEY + ':trainer') === 'on';
let words = null, player = null;
async function loadWords() {
  if (words) return; const b = await (await fetch('trainer.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), raw = new Uint8Array(b, 4 + n), got = {};
  const back = Int16Array.from({ length: 256 }, (_, i) => { const y = i / 127.5 - 1; return Math.sign(y) * (256 ** Math.abs(y) - 1) / 255 * 32767; });
  for (const k in list) got[k] = Int16Array.from(raw.subarray(list[k][0], list[k][0] + list[k][1]), (x) => back[x]);
  words = got;
}
function track(steps) {
  const total = Math.round(steps.reduce((n, s) => n + s.secs, 0) * RATE) + 3 * RATE, hush = new Int16Array(RATE), parts = []; let at = 0;
  const quiet = (n) => { for (; n > 0; n -= RATE) parts.push(n >= RATE ? hush : hush.subarray(0, n)); }, say = Moves.script(steps).filter(([, k]) => words[k]);
  say.forEach(([t, k], i) => { const from = Math.max(at, Math.round(t * RATE)), next = say[i + 1] ? Math.round(say[i + 1][0] * RATE) : Infinity, clip = words[k].subarray(0, Math.max(0, next - from)); quiet(from - at); parts.push(clip); at = from + clip.length; });
  quiet(total - at); const size = Math.max(total, at) * 2, h = new DataView(new ArrayBuffer(44)), text = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  text(0, 'RIFF'); h.setUint32(4, 36 + size, true); text(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, RATE, true); h.setUint32(28, RATE * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); text(36, 'data'); h.setUint32(40, size, true);
  return new Blob([h, ...parts], { type: 'audio/wav' });
}
const startOf = (i) => run.steps.slice(0, i).reduce((n, s) => n + s.secs, 0);
const speaking = () => !!(run && run.voice);
async function trainerStart() {
  const mine = run; player ??= new Audio(); const p = player;
  try {
    // Phones only allow sound that starts with a tap, so a silent moment is played first.
    if (!words) { p.src = URL.createObjectURL(new Blob([new Uint8Array([82,73,70,70,36,0,0,0,87,65,86,69,102,109,116,32,16,0,0,0,1,0,1,0,128,62,0,0,0,125,0,0,2,0,16,0,100,97,116,97,0,0,0,0])], { type: 'audio/wav' })); p.play().catch(() => {}); await loadWords(); }
    if (run !== mine || run.over) return;
    if (p.dataset.url) URL.revokeObjectURL(p.dataset.url); p.dataset.url = p.src = URL.createObjectURL(track(run.steps));
    const spot = startOf(run.i) + run.steps[run.i].secs - left();
    p.onended = () => { if (speaking()) goTo(run.steps.length); };
    p.onpause = () => { if (speaking() && !run.over && !run.paused && !p.ended) { run.left = left(); run.paused = true; render(); } };
    p.onplay = () => { if (speaking() && run.paused) { run.paused = false; render(); } };
    await new Promise((ok, no) => { p.onloadedmetadata = ok; p.onerror = no; }); p.currentTime = spot; run.voice = true; if (!run.paused) await p.play();
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: run.title, artist: 'Opal trainer', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
      for (const [k, f] of [['play', () => p.play()], ['pause', () => p.pause()], ['nexttrack', () => acts.nextStep()], ['previoustrack', () => run.i && acts.prevStep()]]) try { navigator.mediaSession.setActionHandler(k, f); } catch {}
    }
  } catch { if (run === mine) { const t = left(); run.voice = false; run.end = Date.now() + t * 1000; toast('The trainer voice could not start. The timer still works.'); render(); } }
}
function trainerStop() { if (!player) return; if (run) run.voice = false; player.pause(); }
const left = () => (run.paused ? run.left : run.voice ? Math.max(0, startOf(run.i) + run.steps[run.i].secs - player.currentTime) : Math.max(0, (run.end - Date.now()) / 1000));
function startRun(title, ex, done) { run = { title, steps: Moves.session(ex), i: 0, paused: false, left: 0, done, from: Date.now(), count: ex.length }; clock = 0; playing = true; run.end = Date.now() + run.steps[0].secs * 1000; if (trainerOn()) trainerStart(); else beep(false); awake(true); render(true); }
function goTo(i) {
  const jump = run.voice; run.i = i; clock = 0;
  if (i >= run.steps.length) { run.over = true; if (jump && !player.ended) trainerStop(); run.mins = Math.max(1, Math.round((Date.now() - run.from) / 60000)); beep(true, true); awake(false); if (run.done) { run.done.forEach((id) => { if (!isDone(id)) acts.block(id); }); } render(true); return; }
  const s = run.steps[i]; run.left = s.secs; run.end = Date.now() + s.secs * 1000;
  if (jump) { const t = startOf(i); if (player.currentTime < t || (player.currentTime > t + s.secs && i < run.steps.length - 1)) player.currentTime = t; } else beep(s.kind === 'work', s.kind === 'work');
  render(true);
}
setInterval(() => {
  if (!run || run.over || run.paused) return;
  // While the phone is locked the page sleeps and the track plays on, so catch up with it.
  if (run.voice) { let i = run.i; while (i < run.steps.length - 1 && player.currentTime >= startOf(i + 1)) i++; if (i !== run.i) { goTo(i); return; } }
  const t = left(), s = Math.ceil(t); if (t <= 0) { if (run.voice && run.i === run.steps.length - 1) return; goTo(run.i + 1); return; }
  if (s !== run.last) { run.last = s; if (s <= 3 && !run.voice) beep(false); const el = $('#count'); if (el) { el.textContent = mmss(s); $('.ringfill').style.strokeDashoffset = 283 * (1 - t / run.steps[run.i].secs); } }
}, 200);
function runView() {
  if (run.over) return `<div class="finish"><h1 tabindex="-1">Well done</h1><p>${run.title} finished. ${run.count} exercises in ${span(run.mins)}.</p>${run.done ? '<p class="mut">It is ticked off on your checklist.</p>' : ''}<button class="btn wide" data-act="endRun">Done</button></div>`;
  const s = run.steps[run.i], work = s.kind === 'work', has = Moves.M[s.id], word = work ? (s.reps ? `${s.reps} reps` : 'Keep going') : s.kind === 'ready' ? 'Get ready' : s.text === 'Next' ? 'Rest, then next' : s.text;
  const info = [s.sets > 1 ? `Set ${s.set} of ${s.sets}` : '', s.side ? (s.side === 1 ? 'First side' : 'Second side') : ''].filter(Boolean).join(', ');
  return `<div class="row"><button class="link back" data-act="endRun">End</button><button class="link" data-act="trainer" aria-pressed="${trainerOn()}">Trainer voice: ${trainerOn() ? 'on' : 'off'}</button></div>
  <div class="steps-bar"><i style="width:${run.i / run.steps.length * 100}%"></i></div><h1 tabindex="-1">${esc(s.name)}</h1><p class="mut">${info || run.title}</p>${has && P.LOADS[s.id] && advice(s.id) ? `<p class="trykg"><b>${tryKg(advice(s.id))}</b></p>` : ''}${has ? working(s.id) : ''}
  ${has ? `<div class="stage"><div>${figure(s.id)}</div><div class="row"><span id="breath">${Moves.breath(s.id, 0)}</span></div></div>` : ''}
  <div class="timer ${work ? 'work' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle class="ringfill" cx="50" cy="50" r="45" style="stroke-dashoffset:${283 * (1 - left() / s.secs)}"/></svg><div><b id="count">${mmss(left())}</b><span>${word}</span></div></div>
  <div class="three"><button class="btn alt" data-act="prevStep" ${run.i ? '' : 'disabled'}>Back</button><button class="btn" data-act="pauseRun">${run.paused ? 'Resume' : 'Pause'}</button><button class="btn alt" data-act="nextStep">${work && s.reps ? 'Done' : 'Skip'}</button></div>
  ${has ? `<h2>How to do it</h2><ol class="steps">${has.cue.map((c) => `<li>${c}</li>`).join('')}</ol>` : ''}`;
}
const sessionCards = (list, act) => `<ul class="lib">${list.map((w, i) => `<li><button data-act="${act}" data-id="${i}"><span class="thumb">${Moves.svg(w.ex[Math.min(1, w.ex.length - 1)][0], isHer(), true)}</span><span><strong>${w.name}</strong><small>${w.note}. About ${Moves.length(w.ex.map(([id, sets]) => ({ id, sets })))} min</small></span></button></li>`).join('')}</ul>`;
let openSession = null;
function sessionView() {
  const w = openSession;
  return `<button class="link back" data-act="closeSession">Back</button><h1 tabindex="-1">${w.name}</h1><p class="mut">${w.note}. About ${Moves.length(w.ex.map(([id, sets]) => ({ id, sets })))} min.</p>
  ${w.rehab ? '<div class="care"><strong>Before you start</strong><p>These are gentle, general moves, not treatment. A mild stretch or tired muscle is fine. Stop if you feel sharp pain.</p><p>See a doctor or physio first for a new injury, swelling, numbness, weakness, or pain that wakes you or lasts over two weeks. Go to hospital if back pain comes with trouble using the toilet or numbness between your legs.</p></div>' : ''}
  <button class="btn wide" data-act="startSession">Start</button><button class="btn alt wide" style="margin-top:10px" data-act="trainer" aria-pressed="${trainerOn()}">Trainer voice: ${trainerOn() ? 'on' : 'off'}</button><ul class="list" style="margin-top:18px">${w.ex.map(([id, sets]) => `<li><button class="item" data-act="openMove" data-id="${id}"><span class="t">${Moves.M[id].name}<small>${sets}</small></span><span class="chev side"></span></button></li>`).join('')}</ul>`;
}
// Detailed animations made on the computer. Exercises without one yet use the drawn figure.
const CLIPS = CLOUD ? ['legpress'] : [], clipUrl = {};
const figure = (id) => (CLIPS.includes(id) ? `<video class="clip" data-clip="${id}" poster="/clips/${id}.jpg" muted loop playsinline disablepictureinpicture aria-label="${esc(Moves.M[id].name)}, moving"></video>` : Moves.svg(id, isHer()));
async function startClips() {
  const v = $('video.clip:not([data-set])'); if (!v) return; const id = v.dataset.clip; v.dataset.set = '1'; v.muted = true;
  try { clipUrl[id] ??= fetch(`/clips/${id}.mp4`).then(async (r) => { if (!r.ok) throw 0; return URL.createObjectURL(await r.blob()); }); v.src = await clipUrl[id]; }
  // Offline or missing: the drawn figure takes its place.
  catch { delete clipUrl[id]; CLIPS.splice(CLIPS.indexOf(id), 1); if (v.isConnected) v.outerHTML = Moves.svg(id, isHer()); }
}
// Keeps the animation in step with the pause button, slow motion and the trainer's count. The effort comes first, then the slow return.
function driveClip(v, id, moving) {
  if (!v.src || v.readyState < 2) return;
  if (moving && v.paused) v.play().catch(() => {}); if (!moving && !v.paused) v.pause();
  const s = run && !run.over ? run.steps[run.i] : null, rate = !s && slow ? .4 : 1; if (v.playbackRate !== rate) v.playbackRate = rate;
  if (s && moving && s.kind === 'work' && Moves.paced(id, s.reps)) { const t = (s.secs - left()) % v.duration, gap = Math.abs(t - v.currentTime); if (Math.min(gap, v.duration - gap) > .3) v.currentTime = t; }
  const b = $('#breath'), say = v.currentTime < 2 ? 'Breathe out' : 'Breathe in'; if (b && b.textContent !== say) b.textContent = say;
}
// Only the open figure moves. It starts still for people who have reduced motion switched on.
let clock = 0, lastTime = 0, slow = false, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
requestAnimationFrame(function step(now) {
  const now1 = run && !run.over ? run.steps[run.i].id : openMove, el = now1 && tab === 'fitness' && document.querySelector('.stage .body');
  if (el && playing && !(run && run.paused) && !document.hidden && now - lastTime > 22) {
    clock += Math.min(.1, (now - lastTime) / 1000) * (slow ? .4 : 1); const pt = run && !run.over ? Moves.at(run.steps[run.i], run.steps[run.i].secs - left()) : clock; el.innerHTML = Moves.frame(now1, pt, isHer());
    el.ownerSVGElement.classList.toggle('return', !!Moves.pose(now1, pt).back);
    const b = $('#breath'), say = Moves.breath(now1, pt); if (b.textContent !== say) b.textContent = say;
  }
  const clip = now1 && tab === 'fitness' && $('video.clip'); if (clip) { startClips(); driveClip(clip, now1, playing && !(run && run.paused) && !document.hidden); }
  if (now - lastTime > 22) lastTime = now; requestAnimationFrame(step);
});

/* To-do. A task is private unless it was clearly saved as shared, so older tasks stay private. */
let todoView = 'mine', draftPrivate = false, draftFor = '';
const other = () => PEOPLE.find((p) => p !== who), from = (t) => (t.from && t.from !== who ? `From ${t.from}` : '');
const isPrivate = (t) => t.private !== false;
const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || String(a.id).localeCompare(String(b.id));
const dueText = (d) => { const n = Math.round((fromKey(d) - fromKey(dkey())) / 864e5); return n < 0 ? `Overdue, was due ${dmy(fromKey(d))}` : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : 'Due ' + fromKey(d).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); };
const isDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && dkey(fromKey(d)) === d;
const newTask = (text, due, priv) => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text, done: false, private: !!priv, at: Date.now(), ...(isDate(due) ? { due } : {}) });
const taskForm = () => `<form class="add task" data-form="task"><input name="t" aria-label="New task" placeholder="Add a task" maxlength="140" autocomplete="off"><button class="btn">Add</button>
  <div class="opts"><label>Due <input type="date" name="due" aria-label="Due date, optional"></label>${CLOUD ? `<label>For <select name="for"><option value="">Me</option><option value="${other()}" ${draftFor ? 'selected' : ''}>${other()}</option></select></label><label class="tickbox" ${draftFor ? 'hidden' : ''}><input type="checkbox" name="private" ${draftPrivate ? 'checked' : ''}> Private</label>` : ''}</div></form>`;
const views = {
  todo() {
    const open = state.tasks.filter((t) => !t.gone && !t.done).sort(byDue), did = state.tasks.filter((t) => !t.gone && t.done).sort((a, b) => b.doneOn.localeCompare(a.doneOn)), today = dkey();
    const row = (t) => `<li class="${t.due && t.due < today && !t.done ? 'c-fitness' : 'c-work'}">${check('task', t.id, t.done, t.text, [from(t), t.done ? 'Finished ' + dmy(fromKey(t.doneOn)) : t.due ? dueText(t.due) : ''].filter(Boolean).join('. '), '<span class="bar"></span>')}<div class="under">${CLOUD && !from(t) ? `<label class="tickbox"><input type="checkbox" data-private="${esc(t.id)}" ${isPrivate(t) ? 'checked' : ''}> Private</label>` : '<span></span>'}<button class="link" data-act="dropTask" data-id="${esc(t.id)}" aria-label="Delete ${esc(t.text)}">Delete</button></div></li>`;
    const group = (name, list) => (list.length ? `<h2>${name}</h2><ul class="list">${list.map(row).join('')}</ul>` : '');
    const head = `<h1>To-do</h1>${CLOUD ? seg('todoView', [['mine', 'My list'], ['shared', 'Shared'], ...(shown('planning') ? [['plans', 'Planning']] : [])], todoView) : ''}`;
    if (CLOUD && todoView === 'shared') return head + sharedBox();
    if (CLOUD && todoView === 'plans' && shown('planning')) return head + plansBox();
    return `${head}<div style="margin-top:14px">${taskForm()}</div>${CLOUD ? '<p class="mut">Tick Private to keep a task to yourself. The rest show in Shared, which only you two can see.</p>' : ''}
    ${open.length ? group('Overdue', open.filter((t) => t.due && t.due < today)) + group('Today', open.filter((t) => t.due === today)) + group('Coming up', open.filter((t) => t.due > today)) + group('Any time', open.filter((t) => !t.due)) : '<p class="mut" style="margin-top:22px">Nothing to do. Add your first task above.</p>'}
    ${did.length ? `<details><summary>Finished in the last 30 days (${did.length})</summary><ul class="list">${did.map(row).join('')}</ul></details>` : ''}`;
  },
  today() {
    const d = new Date(), s = planned(), { blocks } = P.buildDay(s, d.getDay()), m = nowMin(), a = P.mins(s.wake), z = P.mins(s.bed);
    const cur = blocks.find((b) => m >= b.start && m < b.start + b.min), next = blocks.find((b) => b.start > m);
    const { list, done, total } = score(d), run = streak();
    const head = cur ? ['Now, until ' + time(cur.start + cur.min), cur.title, cur.note]
      : m < a || m >= z ? ['Now', 'Sleep', 'Up at ' + s.wake + '.'] : ['Now', 'Free time', ''];
    return `<div class="row hero"><h1>${d.toLocaleDateString('en-AU', { weekday: 'long' })}</h1><span class="mut">${d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}</span></div>
    <div class="ribbon" aria-hidden="true">${blocks.map((b) => `<i class="c-${b.cat}" style="${pos(b)}"></i>`).join('')}${m >= a && m <= z ? `<b style="left:${(m - a) / (z - a) * 100}%"></b>` : ''}</div>
    <section class="now c-${cur ? cur.cat : 'rest'}"><span class="mut">${head[0]}</span><strong>${esc(head[1])}</strong>${head[2] ? `<p>${esc(head[2])}</p>` : ''}${next && m >= a ? `<p class="mut">Next: ${esc(next.title)} at ${time(next.start)}</p>` : ''}</section>
    ${(() => {
      const rows = [...list.map((b) => ({ act: 'block', id: b.id, on: isDone(b.id), title: b.title, sub: b.habit ? '' : span(b.min), at: b.habit ? 'Daily' : time(b.start), cat: b.cat })),
        ...state.tasks.filter((t) => !t.gone && (t.done ? t.doneOn === dkey() : !t.due || t.due <= dkey())).sort(byDue).map((t) => ({ act: 'task', id: t.id, on: t.done, title: t.text, sub: [from(t), t.due && !t.done ? dueText(t.due) : ''].filter(Boolean).join('. '), at: 'Task', cat: 'work' }))];
      const left = rows.filter((r) => !r.on), did = rows.filter((r) => r.on);
      const ul = (x) => `<ul class="list">${x.map((r) => `<li class="c-${r.cat}">${check(r.act, r.id, r.on, r.title, r.sub, `<time>${r.at}</time><span class="bar"></span>`)}</li>`).join('')}</ul>`;
      return `${shown('opal') ? askBox() : ''}<h2 class="row">Today's checklist<span class="mut">${did.length} of ${rows.length} done</span></h2>
      ${meter(did.length / rows.length, `${did.length} of ${rows.length} done`)}
      <p class="mut" style="margin:8px 0 14px">${run ? run + (run === 1 ? ' day' : ' days') + ' in a row' : 'Finish half your list to start a streak.'}</p>
      ${taskForm()}
      <h3>Left to do (${left.length})</h3>${left.length ? ul(left) : '<p class="mut">All done for today. Enjoy your evening.</p>'}
      <h3>Completed (${did.length})</h3>${did.length ? ul(did) : '<p class="mut">Tick something off and it moves here.</p>'}`;
    })()}`;
  },
  week() {
    const week = P.buildWeek(planned()), order = [1, 2, 3, 4, 5, 6, 0], { blocks } = week[weekDay], total = {};
    week.forEach((x) => x.blocks.forEach((b) => { total[b.cat] = (total[b.cat] || 0) + b.min; }));
    const names = { work: 'Work', fitness: 'Fitness', hustle: 'Hustle', life: 'People', home: 'Home', rest: 'Rest' };
    const missed = week.flatMap((x, d) => x.missed.map((t) => `${t} (${P.DAYS[d]})`));
    return `<h1>Your week</h1><div class="grid">${order.map((d) => `<button data-act="day" data-id="${d}" aria-pressed="${d === weekDay}">${P.DAYS[d]}<span class="col">${week[d].blocks.map((b) => `<i class="c-${b.cat}" style="${pos(b, 1)}"></i>`).join('')}</span></button>`).join('')}</div>
    <div class="key">${Object.keys(names).filter((k) => total[k]).map((k) => `<span class="c-${k}">${names[k]} ${span(total[k])}</span>`).join('')}</div>
    ${missed.length ? `<p class="warn">No room for: ${esc(missed.join(', '))}. Change your times in Settings, the cogwheel at the top right, to fit them.</p>` : ''}
    <h2>${new Date(2023, 0, 1 + weekDay).toLocaleDateString('en-AU', { weekday: 'long' })}</h2>
    <ul class="list">${blocks.map((b) => `<li class="item c-${b.cat}"><time>${time(b.start)}</time><span class="bar"></span><span class="t">${esc(b.title)}<small>${span(b.min)}${b.note ? '. ' + esc(b.note) : ''}</small></span></li>`).join('')}</ul>
    <h2>Put it in your calendar</h2><p>Adds every block as a repeating event with a 10 minute reminder.</p>
    <button class="btn wide" data-act="ics">Get calendar file</button>
    <p class="mut" style="margin-top:10px">iPhone: open the file and tap Add All. Google Calendar: on a computer, go to Settings, then Import. Import into a new calendar called Opal, so you can delete it and import again if your plan changes.</p>`;
  },
  fitness() {
    const g = P.GOALS[state.settings.goal], today = new Date().getDay();
    let ahead = 0; while (!g.days[(today + ahead) % 7]) ahead++;
    const list = Object.entries(g.days).map(([d, w]) => [+d, w]).sort((a, b) => (a[0] - today + 7) % 7 - (b[0] - today + 7) % 7);
    if (run) return runView();
    if (openMove) return moveView();
    if (openSession) return sessionView();
    const head = `<h1>Fitness</h1>${seg('fitView', [['exercise', 'Exercise'], ['meals', 'Meals'], ['groceries', 'Groceries']], fitView)}`;
    if (fitView !== 'exercise') return head + (fitView === 'meals' ? mealsView() : groceryView());
    const types = `<div class="types" role="group" aria-label="Type of exercise">${[['plan', 'My plan'], ['workouts', 'Workouts'], ...Object.entries(Moves.TYPES).map(([k, v]) => [k, v[0]]), ['rehab', 'Rehab']].map(([k, l]) => `<button data-act="exType" data-id="${k}" aria-pressed="${k === exType}">${l}</button>`).join('')}</div>`;
    if (exType === 'workouts') return `${head}${types}<p class="mut" style="margin:14px 0">Pick one and press Start. It counts down every set and rest for you.</p>${sessionCards(Moves.WORKOUTS, 'openWorkout')}`;
    if (exType === 'rehab') return `${head}${types}<p class="mut" style="margin:14px 0">Which part of your body needs some care?</p>${sessionCards(Moves.REHAB, 'openRehab')}`;
    if (exType !== 'plan') return head + types + libraryView();
    return `${head}${types}<p class="mut" style="margin-top:14px">${g.label}. ${ahead ? 'Rest day today.' : 'Training today.'}</p>
    ${list.map(([d, w]) => `<h2>${d === today ? 'Today' : P.DAYS[d]}: ${w.name}</h2><button class="btn wide" style="margin:0 0 12px" data-act="startPlan" data-id="${d}">Start with timers</button><ul class="list">${w.ex.map((e, i) => {
      const id = `ex${d}-${i}`, on = d === today;
      return `<li class="ex">${on ? check('block', id, isDone(id), e.name, e.sets) : `<span class="item"><span class="t">${e.name}<small>${e.sets}</small></span></span>`}${e.weight ? `<label><input type="number" inputmode="decimal" min="0" step="0.5" data-weight="${esc(e.name)}" value="${esc(state.weights[e.name] ?? '')}" aria-label="${esc(e.name)} weight">kg</label>` : ''}${e.weight && Moves.has(e.name) && advice(Moves.ids(e.name)[0]) ? `<span class="mut trykg">${tryKg(advice(Moves.ids(e.name)[0]))}</span>` : ''}${show(e.name)}</li>`;
    }).join('')}</ul>`).join('')}
    ${state.settings.life.includes('desk') ? `<h2>Desk stretch, every work day</h2><ul class="list">${P.DESK.map((e, i) => `<li class="ex">${check('block', 'desk' + i, isDone('desk' + i), e.name, e.sets)}${show(e.name)}</li>`).join('')}</ul>` : ''}
    <p class="mut" style="margin-top:16px">Finish each set feeling you could do 2 or 3 more. When that gets easy, add a little weight. Stop if something hurts, and check with a doctor first if you have an injury or health condition.</p>`;
  },
  hustle() {
    const id = state.settings.hustle, h = P.HUSTLES[id], done = state.hustle[id] || {};
    const all = h.weeks.flatMap((w, i) => w[1].map((t, j) => [`${i}-${j}`, t])), next = all.find(([k]) => !done[k]), n = all.filter(([k]) => done[k]).length;
    return `<h1>Side hustle</h1><p class="mut">${h.label}. ${n} of ${all.length} sessions done.</p>
    <section class="now"><span class="mut">Next session</span><strong>${next ? esc(next[1]) : 'All four weeks done'}</strong>${next ? '' : '<p>Pick your next plan in Settings.</p>'}</section>
    ${h.weeks.map(([name, ts], i) => `<h2>Week ${i + 1}: ${name}</h2><ul class="list">${ts.map((t, j) => `<li>${check('hustle', `${i}-${j}`, done[`${i}-${j}`], t, ['Tuesday', 'Thursday', 'Saturday'][j])}</li>`).join('')}</ul>`).join('')}`;
  },
  progress() {
    const days = thisWeek(), today = dkey(), h = days.map((d) => ({ d, ...score(d), past: dkey(d) <= today }));
    const sum = (rows, f) => rows.reduce((n, x) => n + f(x), 0), past = h.filter((x) => x.past);
    const cat = (c) => [sum(h, (x) => x.list.filter((b) => b.cat === c && isDone(b.id, dkey(x.d))).length), sum(h, (x) => x.list.filter((b) => b.cat === c).length)];
    const fit = cat('fitness'), hus = cat('hustle'), pct = Math.round(sum(past, (x) => x.done) / sum(past, (x) => x.total) * 100);
    const habits = sum(h, (x) => x.list.filter((b) => b.habit && isDone(b.id, dkey(x.d))).length), run = streak();
    const rows = [['Workouts done', fit[0], fit[1], ''], ['Side hustle sessions', hus[0], hus[1], ''], ['Checklist completed', pct, 80, '%'], ['Healthy habits ticked', habits, 20, ''], ['Days in a row', run, 7, '']].filter((r) => r[2]);
    const pick = seg('pview', [['week', 'This week'], ['trends', 'Analytics']], pview);
    if (pview === 'trends') return `<h1>Progress</h1>${pick}${analytics()}`;
    return `<h1>Progress</h1>${pick}
    <h2>Checklist completed each day</h2><ul class="days">${h.map((x) => { const p = Math.round(x.done / x.total * 100); return `<li ${dkey(x.d) === today ? 'aria-current="date"' : ''}><span class="n">${x.past ? p + '%' : ''}</span><span class="tube"><i style="height:${p}%"></i></span><span>${P.DAYS[x.d.getDay()]}</span></li>`; }).join('')}</ul>
    <h2>KPIs this week</h2><ul class="list">${rows.map(([n, v, t, u]) => `<li class="kpi"><div class="row"><span>${n}</span><span><b>${v}${u}</b> <span class="mut">of ${t}${u}${v >= t ? ', target met' : ''}</span></span></div>${meter(v / t, `${v}${u} of ${t}${u}`)}</li>`).join('')}</ul>
    <h2>Your own KPIs</h2>${state.kpis.length ? `<ul class="list">${state.kpis.map((k) => { const share = (k.now - k.start) / (k.target - k.start); return `<li class="kpi"><div class="row"><span class="t">${esc(k.name)}</span><label class="mut">Now <input type="number" step="any" inputmode="decimal" data-kpi="${esc(k.id)}" value="${esc(k.now)}"></label></div>${meter(share, k.name)}<div class="row mut"><span>Started at ${esc(k.start)}. Target ${esc(k.target)}${share >= 1 ? ', met' : ''}.</span><button class="link" data-act="dropKpi" data-id="${esc(k.id)}" aria-label="Remove ${esc(k.name)}">Remove</button></div></li>`; }).join('')}</ul>` : '<p class="mut">Add any number you want to move, like monthly income or books read. It can go up or down.</p>'}
    <form class="newkpi" data-form="kpi"><input name="name" aria-label="KPI name" placeholder="KPI name" maxlength="60" required autocomplete="off"><div class="two"><label>Where it is now<input name="now" type="number" step="any" inputmode="decimal" required></label><label>Target<input name="target" type="number" step="any" inputmode="decimal" required></label></div><button class="btn wide">Add KPI</button></form>`;
  },
  setup() {
    const s = state.settings;
    const chips = (type, name, opts, on) => `<div class="chips">${opts.map(([v, l]) => `<label><input type="${type}" name="${name}" value="${v}" ${on(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
    const pairs = (o) => Object.entries(o).map(([k, v]) => [k, v.label || v]);
    return `<h1>${esc(who)} settings</h1>${CLOUD ? profile() + healthBox() + placeBox() + lockBox() + adminBox() : ''}<p class="mut" style="margin-top:18px">Your plan is already set. Only change it if your routine changes.</p>${CLOUD ? '<form method="post" action="/logout" data-form="logout"><button class="btn alt wide">Sign out</button></form>' : '<button class="btn alt wide" data-act="leave">Switch person</button>'}<form data-form="setup">
    <fieldset><legend>Work days</legend>${chips('checkbox', 'workDays', [1, 2, 3, 4, 5, 6, 0].map((d) => [d, P.DAYS[d]]), (v) => s.workDays.includes(v))}</fieldset>
    <fieldset><legend>Times</legend><div class="two">
    ${[['workStart', 'Work starts'], ['workEnd', 'Work ends'], ['wake', 'Wake up'], ['bed', 'Bedtime']].map(([k, l]) => `<label>${l}<input type="time" name="${k}" value="${s[k]}" required></label>`).join('')}
    <label>Travel each way (min)<input type="number" name="commute" min="0" max="180" step="5" value="${s.commute}" required></label></div></fieldset>
    ${shown('fitness') ? `<fieldset><legend>Fitness goal</legend>${chips('radio', 'goal', pairs(P.GOALS), (v) => s.goal === v)}</fieldset>` : ''}
    ${shown('hustle') ? `<fieldset><legend>Side hustle</legend>${chips('radio', 'hustle', pairs(P.HUSTLES), (v) => s.hustle === v)}</fieldset>` : ''}
    <fieldset><legend>Make time for</legend>${chips('checkbox', 'life', pairs(P.LIFE), (v) => s.life.includes(v))}</fieldset>
    <p id="err" role="alert"></p><button class="btn wide">Plan my week</button></form>
    <h2>Sounds</h2><button class="btn alt wide" data-act="sound" aria-pressed="${soundOn()}">${CLOUD ? "Sounds and Opal's voice" : 'Sounds'}: ${soundOn() ? 'on' : 'off'}</button>${CLOUD ? `<h2>When Opal speaks Chinese</h2>${seg('chinese', [['zh', 'Mandarin'], ['yue', 'Cantonese']], chinese())}` : ''}
    <h2>Backup</h2><p class="mut">${CLOUD ? 'Everything is saved to your Opal account and syncs between your devices. You can also keep a copy.' : 'Your ticks, tasks, weights and KPIs stay on this phone. Save a copy before you change phones or clear your browser.'}</p>
    <div class="two"><button class="btn alt wide" data-act="backup">Save a copy</button><button class="btn alt wide" data-act="restore">Load a copy</button></div>
    <input type="file" id="file" accept="application/json,.json" hidden>`;
  },
};
const TABS = {
  today: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>', week: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  todo: '<path d="M4 6.5l1.5 1.5L8 5M4 13l1.5 1.5L8 11.5M4 19.5L5.5 21 8 18M12 6.5h8M12 13h8M12 19.5h8"/>',
  fitness: '<path d="M7 7v10M17 7v10M3.5 9.5v5M20.5 9.5v5M7 12h10"/>', hustle: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>', progress: '<path d="M5 20v-6M12 20V9M19 20V4"/>',
};
// The sky behind Today follows the clock.
const sky = (h = new Date().getHours()) => (h < 5 || h >= 20 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : 'dusk');
function render(top) {
  if (!shown(tab === 'us' ? 'chat' : tab)) tab = 'today';
  document.body.dataset.view = who ? tab : 'door';
  document.body.classList.toggle('running', !!run && tab === 'fitness');
  document.body.dataset.sky = sky();
  if (!who) {
    $('#view').innerHTML = `<div class="pick"><img class="mark" src="icon-192.png" alt=""><h1>Who is this?</h1><p class="mut">Each person has their own plan, checklist and KPIs.</p>${PEOPLE.map((p) => `<button class="person" data-act="enter" data-id="${p}">${p}</button>`).join('')}</div>`;
    $('#tabs').hidden = true; return;
  }
  // Finished and deleted tasks are kept for 30 days, so a deleted task cannot come back from another device.
  const old = dkey(new Date(Date.now() - 30 * 864e5));
  state.tasks = state.tasks.filter((t) => (!t.done && !t.gone) || (t.doneOn || '') >= old);
  $('#view').innerHTML = `<div class="top">${CLOUD && shown('opal') ? '<button class="call" data-act="opal" aria-label="Talk to Opal"><i class="gem"></i>Opal</button>' : '<span>Opal</span>'}<div>${CLOUD && shown('chat') ? '<button data-act="tab" data-id="us" id="pal">' + other() + '</button> ' : ''}<button data-act="tab" data-id="setup" class="cog" aria-label="Settings" title="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.2h3.4l.5 2.5 1.7 1 2.4-.9 1.7 3-1.9 1.6v2l1.9 1.6-1.7 3-2.4-.9-1.7 1-.5 2.5h-3.4l-.5-2.5-1.7-1-2.4.9-1.7-3 1.9-1.6v-2L4 8.8l1.7-3 2.4.9 1.7-1z"/><circle cx="12" cy="11.4" r="3"/></svg></button></div></div>` + views[tab]();
  $('#tabs').hidden = false;
  $('#tabs').innerHTML = Object.keys(TABS).filter(shown).map((t) => `<button data-act="tab" data-id="${t}" ${t === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TABS[t]}</svg>${t === 'todo' ? 'To-do' : t[0].toUpperCase() + t.slice(1)}</button>`).join('');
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
  tab: (id) => { if (run && !run.over && !run.paused) { if (run.voice) player.pause(); run.left = left(); run.paused = true; } tab = id; openMove = null; openSession = null; render(true); },
  fitView: (id) => { fitView = id; render(); },
  nextWeek: (id) => { nextWeek = id === '1'; render(); },
  mealDay: (id) => { mealDay = +id; openMeal = null; render(); },
  openMeal: (id) => { openMeal = openMeal === id ? null : id; render(); },
  swapMeal: (s) => { setHome(`m:${mealWeek()}:${mealDay}:${s}`, Meals.swap(s, mealAt(mealDay, s), leftOut())); render(); },
  grocery: (k) => { setHome(k, !hv(k)); render(); },
  dropGrocery: (k) => { setHome(k, null); setHome('d' + k, null); render(); },
  openWorkout: (i) => { openSession = Moves.WORKOUTS[i]; backTo = scrollY; render(true); },
  openRehab: (i) => { openSession = { ...Moves.REHAB[i], rehab: true }; backTo = scrollY; render(true); },
  closeSession: () => { openSession = null; render(); scrollTo(0, backTo); },
  startSession: () => startRun(openSession.name, openSession.ex.map(([id, sets]) => ({ id, name: Moves.M[id].name, sets }))),
  startPlan: (d) => { const w = P.GOALS[state.settings.goal].days[d]; startRun(w.name, w.ex.map((e) => ({ id: Moves.ids(e.name)[0], name: e.name, sets: e.sets })), +d === new Date().getDay() ? w.ex.map((_, i) => `ex${d}-${i}`) : null); },
  startMove: () => { const m = Moves.M[openMove], t = { machine: '2 × 12', weights: '2 × 10', cardio: '10 min', pool: '10 min', stretch: '30 sec each side' }[m.type] || '8 slow reps'; startRun(m.name, [{ id: openMove, name: m.name, sets: t }]); },
  endRun: () => { if (!run.over && !confirm('End this session?')) return; trainerStop(); run = null; awake(false); render(true); },
  trainer: () => { store.set(KEY + ':trainer', trainerOn() ? 'off' : 'on'); if (run && !run.over) { if (trainerOn()) trainerStart(); else if (run.voice) { const t = left(); run.end = Date.now() + t * 1000; trainerStop(); } } else if (trainerOn()) loadWords().catch(() => {}); render(); },
  chinese: (v) => { store.set(KEY + ':chinese', v); render(); },
  grip: (i) => { grip = +i; render(); },
  pauseRun: () => { if (run.voice) { if (run.paused) player.play(); else player.pause(); return; } if (run.paused) { run.paused = false; run.end = Date.now() + run.left * 1000; awake(true); } else { run.left = left(); run.paused = true; } render(); },
  nextStep: () => goTo(run.i + 1), prevStep: () => goTo(run.i - 1),
  sound: () => { store.set(KEY + ':sound', soundOn() ? 'off' : 'on'); beep(true); render(); },
  exType: (id) => { exType = id; render(); },
  openMove: (id) => { openIds = id.split(','); openMove = openIds[0]; grip = 0; clock = 0; backTo = scrollY; render(true); $('h1').focus({ preventScroll: true }); },
  pickMove: (id) => { openMove = id; grip = 0; clock = 0; render(); },
  closeMove: () => { openMove = null; render(); scrollTo(0, backTo); },
  pauseMove: () => { playing = !playing; const b = $('.stagebtns [data-act=pauseMove]'); b.textContent = playing ? 'Pause' : 'Play'; },
  slowMove: () => { slow = !slow; const b = $('[data-act=slowMove]'); b.textContent = slow ? 'Normal speed' : 'Slow motion'; b.setAttribute('aria-pressed', slow); },
  pview: (id) => { pview = id; render(); },
  range: (id) => { range = +id; picked = null; render(); },
  bar: (id) => { picked = id; render(); },
  day: (id) => { weekDay = +id; render(); },
  enter: (id) => { who = id; store.set(KEY + ':who', id); state = load(id); save(); tab = 'today'; render(true); },
  leave: () => { who = null; store.set(KEY + ':who', ''); state = fresh(); render(true); },
  block: (id) => {
    const k = dkey(), day = state.done[k] = { ...state.done[k], [id]: !isDone(id) }, d = new Date().getDay(), w = P.GOALS[state.settings.goal].days[d];
    // Ticking every exercise also ticks the session on the checklist.
    if (/^ex/.test(id) && w && w.ex.every((_, i) => day[`ex${d}-${i}`])) Object.assign(day, { workout: true }, w.gym && { swim: true });
    if (/^desk/.test(id) && P.DESK.every((_, i) => day['desk' + i])) day.stretch = true;
    save(); if (isDone(id)) chime(); render();
  },
  task: (id) => { const t = state.tasks.find((x) => x.id === id); t.done = !t.done; t.doneOn = dkey(); t.at = Date.now(); save(); if (t.done) chime(); render(); },
  todoView: (id) => { todoView = id; render(); },
  dropTask: (id) => {
    const i = state.tasks.findIndex((x) => x.id === id); if (!confirm(`Delete "${state.tasks[i].text}"?`)) return;
    state.tasks[i] = { id, text: '', done: true, gone: true, doneOn: dkey(), private: true, at: Date.now() }; save(); render();
  },
  dropKpi: (id) => { const k = state.kpis.find((x) => x.id === id); if (!confirm(`Remove ${k.name}?`)) return; state.kpis = state.kpis.filter((x) => x !== k); save(); render(); },
  hustle: (id) => {
    const h = state.settings.hustle, d = state.hustle[h] || {}, on = !d[id]; state.hustle[h] = { ...d, [id]: on };
    if (on) state.done[dkey()] = { ...state.done[dkey()], hustle: true };
    save(); render();
  },
  dropReading: (d) => { if (!confirm('Remove the readings from this day?')) return; state.body.log[d] = null; save(); render(); },
  ics: () => give(`opal-${who}.ics`, 'text/calendar', P.toICS(planned(), new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone, who)),
  backup: () => give(`opal-${who}-backup.json`, 'application/json', JSON.stringify(state)),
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
    if (f.get('for')) { giveTask(text, f.get('due'), e.target); return; }
    draftPrivate = f.has('private');
    state.tasks.push(newTask(text, f.get('due'), draftPrivate)); save(); render(); $('[name=t]').focus(); return;
  }
  if (e.target.dataset.form === 'grocery') { const text = f.get('g').trim(); if (text) { setHome('x:' + Date.now().toString(36), text); render(); $('[name=g]').focus(); } return; }
  if (e.target.dataset.form === 'kpi') {
    const now = +f.get('now'), target = +f.get('target'), name = f.get('name').trim();
    if (!name) return; if (now === target) { toast('Pick a target that is different from where you are now.'); return; }
    state.kpis.push({ id: Date.now().toString(36), name, start: now, now, target, log: logged([], now) }); save(); render(); return;
  }
  if (e.target.dataset.form === 'body') {
    const now = Object.fromEntries(Object.keys(STATS).filter((k) => +f.get(k) > 0).map((k) => [k, Math.round(+f.get(k) * 10) / 10]));
    state.body = { height: +f.get('height') || state.body.height, log: Object.keys(now).length ? { ...state.body.log, [dkey()]: { ...state.body.log[dkey()], ...now } } : state.body.log };
    save(); render(); toast('Saved. Only you can see it.'); return;
  }
  if (e.target.dataset.form !== 'setup') return;
  const s = { workDays: f.getAll('workDays').map(Number), life: f.getAll('life'), commute: +f.get('commute') };
  for (const k of ['workStart', 'workEnd', 'wake', 'bed', 'goal', 'hustle']) s[k] = f.get(k) ?? state.settings[k];
  const err = P.validate(s); if (err) { $('#err').textContent = err; $('#err').className = 'warn'; return; }
  state.settings = s; save(); tab = 'week'; render(true); toast('Week planned. Get a new calendar file to update your calendar.');
});
document.addEventListener('change', async (e) => {
  if (e.target.name === 'for') { draftFor = e.target.value; e.target.closest('form').querySelector('.tickbox').hidden = !!draftFor; }
  if (e.target.dataset.weight) { const w = e.target.dataset.weight, v = +e.target.value; state.weights[w] = e.target.value; if (v > 0) state.lifts = { ...state.lifts, [w]: { ...(state.lifts || {})[w], [dkey()]: v } }; save(); }
  if (e.target.dataset.out) { const k = e.target.dataset.out, on = leftOut().filter((x) => x !== k); if (e.target.checked) on.push(k); setHome('out', on.join(',')); openMeal = null; render(); }
  if (e.target.dataset.private) { const id = e.target.dataset.private, t = state.tasks.find((x) => x.id === id); t.private = e.target.checked; t.at = Date.now(); save(); toast(t.private ? 'Only you can see this task.' : 'This task now shows in Shared.'); }
  if (e.target.dataset.kpi) { const k = state.kpis.find((x) => x.id === e.target.dataset.kpi); if (e.target.value !== '') { k.log = logged(k.log || [{ d: dkey(new Date(parseInt(k.id, 36) || Date.now())), v: k.start }], +e.target.value); k.now = +e.target.value; } save(); render(); }
  if (e.target.id === 'file' && e.target.files[0]) {
    try {
      const x = upgrade(JSON.parse(await e.target.files[0].text()), who), s = x.settings;
      if (!Array.isArray(x.tasks) || !Array.isArray(x.kpis) || !P.GOALS[s.goal] || !P.HUSTLES[s.hustle] || P.validate(s)) throw 0;
      state = x; save(); render(); toast('Copy loaded.');
    } catch { toast('That file is not a Opal backup.'); }
    e.target.value = '';
  }
});
const tickOver = () => { if (who && tab === 'today' && document.activeElement.tagName !== 'INPUT') render(); };
setInterval(tickOver, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tickOver(); if (run && !run.over && !run.paused) awake(true); } });
render();
// The loading gem stays for a brief moment, then the app shows.
setTimeout(() => { const s = $('#splash'); s.classList.add('gone'); setTimeout(() => s.remove(), 350); }, Math.max(0, 1100 - performance.now()));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
