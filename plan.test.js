// Run: node plan.test.js
const assert = require('assert'), P = require('./plan.js');
let weeks = 0;
for (const goal of Object.keys(P.GOALS)) for (const [workStart, workEnd] of [['09:00','17:00'],['07:00','15:30'],['13:00','21:00'],['08:30','18:00']])
for (const commute of [0, 30, 45]) for (const life of [[], Object.keys(P.LIFE)]) {
  const s = { ...P.DEFAULTS, goal, workStart, workEnd, commute, life, wake: workStart < '08' ? '05:15' : '06:00', bed: '22:30' };
  if (P.validate(s)) continue;
  weeks++;
  P.buildWeek(s).forEach(({ blocks, missed }, d) => {
    blocks.forEach((b, i) => {
      assert(b.start >= P.mins(s.wake) && b.start + b.min <= P.mins(s.bed), 'outside day');
      if (i) assert(blocks[i-1].start + blocks[i-1].min <= b.start, 'overlap ' + JSON.stringify([s, d, blocks[i-1], b]));
    });
    assert.equal(new Set(blocks.map(b => b.id)).size, blocks.length);
    if (missed.length) console.log(goal, workStart, commute, P.DAYS[d], 'no room:', missed.join(', '));
  });
  const ics = P.toICS(s, new Date(2027, 0, 1), 'Australia/Melbourne');
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, ics.match(/END:VEVENT/g).length);
  const u = ics.match(/UID:.*/g); assert.equal(new Set(u).size, u.length, 'duplicate UID');
}
assert(P.validate({ ...P.DEFAULTS, workStart: '22:00', workEnd: '06:00' }));
assert.equal(P.validate(P.DEFAULTS), '');
console.log('ok,', weeks, 'weeks checked');
P.buildWeek(P.DEFAULTS).forEach((x, d) => process.argv[2] && console.log(P.DAYS[d], x.blocks.map(b => P.clock(b.start) + ' ' + b.title).join(' | ')));

// Meals: every slot can be filled for any one food left out, and nothing left out ever reaches the plan or the grocery list.
const F = require('./meals.js'), tags = Object.keys(F.LEAVE_OUT); let menus = 0;
for (let bits = 0; bits < 2 ** tags.length; bits++) {
  const out = tags.filter((_, i) => bits >> i & 1);
  for (const s in F.SLOTS) { assert(F.allowed(s, out).length, 'no ' + s + ' without ' + out); for (let d = 0; d < 7; d++) for (const i in F.MEALS[F.pick(s, d, null, out)].ing) assert(!(F.ING[i][3] || []).some((t) => out.includes(t))); }
  F.groceries(() => null, out).forEach((g) => g.items.forEach((i) => assert(!(F.ING[i.id][3] || []).some((t) => out.includes(t))))); menus++;
}
for (const m of Object.values(F.MEALS)) for (const i in m.ing) assert(F.ING[i], i);
console.log('ok,', menus, 'food choices checked');
// Figures: every exercise in the plan has one, with full instructions, and no arm or leg is ever stretched or under the floor.
const V = require('./moves.js'), names = new Set([...Object.values(P.GOALS).flatMap((g) => Object.values(g.days).flatMap((w) => w.ex)), ...P.DESK].map((e) => e.name));
names.delete('Shower and change'); for (const n of names) { assert(V.ids(n).length, 'no figure for ' + n); V.ids(n).forEach((id) => assert(V.M[id], id)); }
for (const [id, m] of Object.entries(V.M)) {
  for (const k of ['set', 'cue']) assert(m[k].length === 3, id + ' ' + k); assert(m.no.length === 2 && m.ease && m.works && m.name, id); if (/machine|weights|pilates/.test(m.type)) assert(m.gear && m.look, id + ' gear');
  for (let t = 0; t < 8; t += .1) for (const f of [0, 1]) {
    assert(!/NaN|undefined|Infinity/.test(V.frame(id, t, f)), id); const p = V.pose(id, t);
    if (!m.front) for (const q of [p.foot, p.foot2]) { assert(q[1] <= 145, id + ' foot'); const d = Math.hypot(q[0] - p.hip[0], q[1] - p.hip[1]); assert(d < 70.5, `${id} leg ${d}`); }
    for (const h of [p.hand, p.hand2]) assert(Math.hypot(...h) < 50, id + ' arm ' + Math.hypot(...h));
  }
}
// YSM has no pool pass, so nothing in the gym or Pilates plans may need one.
for (const g of ['gym', 'pilates']) for (const w of Object.values(P.GOALS[g].days)) assert(!w.ex.some((e) => V.ids(e.name).some((id) => V.M[id].type === 'pool')), g);
console.log('ok,', names.size, 'plan exercises,', Object.keys(V.M).length, 'figures checked');
// Guided sessions: every one uses real exercises, and amounts turn into sensible times.
for (const w of [...V.WORKOUTS, ...V.REHAB]) { for (const [id] of w.ex) assert(V.M[id], w.name + ' ' + id); const n = V.length(w.ex.map(([id, sets]) => ({ id, sets }))); assert(n >= 2 && n <= 45, `${w.name} ${n} min`); }
assert.deepEqual([V.amount('2 × 12').sets, V.amount('2 × 12').reps, V.amount('3 × 30 sec each side').sides, V.amount('3 × 30 sec each side').secs, V.amount('35 min, able to talk').secs, V.amount('6 × 1 min fast, 2 min easy').rest], [2, 12, 2, 30, 2100, 120]);
for (const g of Object.values(P.GOALS)) for (const w of Object.values(g.days)) for (const s of V.session(w.ex.map((e) => ({ id: V.ids(e.name)[0], name: e.name, sets: e.sets })))) assert(s.secs >= 5 && s.secs <= 4200, `${w.name} ${s.name} ${s.secs}`);
for (const id in V.M) { assert(!/NaN|undefined/.test(V.arrows(id)), id + ' arrow'); if (!['plank', 'deepsquat'].includes(id)) assert(V.arrows(id).includes('arrow'), id + ' has no arrow'); }
console.log('ok,', V.WORKOUTS.length + V.REHAB.length, 'guided sessions checked');
// Trainer: every word it needs is recorded, in order, and inside the session. Every working muscle has a name and a drawing.
const bin = require('fs').readFileSync(__dirname + '/trainer.bin'), clips = JSON.parse(bin.subarray(4, 4 + bin.readUInt32LE(0)));
for (const w of [...V.WORKOUTS, ...V.REHAB]) { const s = V.session(w.ex.map(([id, sets]) => ({ id, name: id, sets }))), total = s.reduce((n, x) => n + x.secs, 0); V.script(s).forEach(([t, k], i, all) => { assert(clips[k], 'not recorded: ' + k); assert(t >= 0 && t < total + 1); if (all[i + 1] && !['ready', 'done'].includes(all[i + 1][1])) assert(all[i + 1][0] - t > clips[k][1] / 16000 - .35, `${w.name}: ${k} is cut off by ${all[i + 1][1]} at ${t}`); }); }
for (const id in V.M) { assert(clips['n:' + id], id + ' name'); assert(V.muscles(id).every(Boolean), id + ' muscle'); assert(!/NaN|undefined/.test(V.muscleMap(id) + V.frame(id, .5, 1)), id + ' drawing'); }
for (const id in V.GRIPS) V.GRIPS[id].list.forEach((g, i) => assert(V.M[id] && !/NaN|undefined/.test(V.gripView(id, i)), id + ' grip'));
console.log('ok, trainer and grips checked');
{ // Suggested weights: every weighted exercise has one, they stay careful, and they follow what was lifted.
  const assert = require('assert'), P = require('./plan.js'), M = require('./moves.js'), at = (id, o) => P.load(id, o);
  for (const g of Object.values(P.GOALS)) for (const d of Object.values(g.days)) if (d) for (const e of d.ex) if (e.weight && e.name !== 'Hanging knee raise') assert(P.LOADS[M.ids(e.name)[0]], e.name);
  for (const id in P.LOADS) { assert(M.M[id], id); for (const her of [true, false]) for (const kg of [40, 60, 80, 120]) { const a = at(id, { her, kg, height: 170 }); assert(a.kg > 0 && a.kg <= kg && a.kg % P.LOADS[id][2] === 0, id + kg); } assert(at(id, { her: true, kg: 70 }).kg <= at(id, { her: false, kg: 70 }).kg, id); }
  assert.strictEqual(at('row', { kg: 0 }), null); assert.strictEqual(at('plank', { kg: 70 }), null);
  assert.strictEqual(at('row', { kg: 150, height: 170 }).kg, at('row', { kg: 72.25, height: 170 }).kg);
  assert.strictEqual(at('row', { kg: 70, log: [{ d: 5, v: 30 }] }).kg, 30); assert.strictEqual(at('row', { kg: 70, log: [9, 6, 3].map((d) => ({ d, v: 30 })) }).kg, 32.5); assert.strictEqual(at('row', { kg: 70, log: [{ d: 40, v: 30 }] }).kg, 25);
  console.log('ok, suggested weights checked');
}
{ // Features switched off leave the plan, and nothing else changes places into the past.
  const assert = require('assert'), P = require('./plan.js'), cats = (off) => new Set(P.buildWeek({ ...P.DEFAULTS, off }).flatMap((d) => d.blocks.map((b) => b.cat)));
  assert(cats([]).has('hustle') && cats([]).has('fitness')); assert(!cats(['hustle']).has('hustle') && cats(['hustle']).has('fitness')); assert(!cats(['fitness']).has('fitness') && cats(['fitness']).has('hustle'));
  console.log('ok, hidden features checked');
}
