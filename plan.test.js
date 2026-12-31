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
