// The planner: turns each person's setup answers into a repeating week. No dependencies.
(function (root) {
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DEFAULTS = {
    workDays: [1, 2, 3, 4, 5], workStart: '08:00', workEnd: '16:30', commute: 30,
    wake: '06:00', bed: '22:30', goal: 'all', hustle: 'both',
    life: ['family', 'social', 'home', 'learning', 'desk'],
  };
  // Careful starting loads as a share of body weight: [man, woman, smallest step in kg, 'each' for one dumbbell or 'bar' for a 20 kg barbell].
  const LOADS = { legpress: [.8, .6, 5], legext: [.3, .22, 2.5], legcurl: [.25, .18, 2.5], chestpress: [.35, .2, 2.5], shoulderpress: [.22, .13, 2.5], row: [.4, .27, 2.5], pulldown: [.4, .27, 2.5], pushdown: [.16, .1, 2.5], facepull: [.12, .08, 2.5],
    goblet: [.15, .12, 1], squat: [.45, .32, 2.5, 'bar'], rdl: [.4, .3, 2.5, 'bar'], deadlift: [.55, .4, 2.5, 'bar'], bench: [.4, .22, 2.5, 'bar'], press: [.25, .15, 2.5, 'bar'], incline: [.11, .06, 1, 'each'], seatpress: [.09, .05, 1, 'each'], onerow: [.15, .1, 1],
    curl: [.08, .045, 1, 'each'], lateral: [.045, .025, 1, 'each'], calf: [.1, .08, 1, 'each'], lunge: [.06, .04, 1, 'each'], carry: [.2, .15, 1, 'each'] };
  /* Suggested weight for one exercise. log holds past lifts as [{ d: days ago, v: kg }], oldest first. */
  function load(id, { her, kg, height, log = [] }) {
    const l = LOADS[id]; if (!l) return null; const step = l[2], kind = l[3] || '', down = (n) => Math.max(step, Math.floor(n / step + 1e-9) * step), last = log[log.length - 1];
    if (last) {
      let same = 0; for (let i = log.length - 1; i >= 0 && log[i].v === last.v; i--) same++;
      if (last.d > 21) return { kg: last.v > step ? Math.min(last.v, down(last.v * .9)) : last.v, kind, why: 'A little lighter, because it has been a while.' };
      return same >= 3 ? { kg: last.v + step, kind, why: `You have done ${last.v} kg ${same} times, so try a small step up.` } : { kg: last.v, kind, why: 'The same as last time.' };
    }
    if (!(kg > 0)) return null;
    // Extra body weight does not mean extra strength, so a healthy weight for the height is the most that counts.
    return { kg: down((height ? Math.min(kg, 25 * (height / 100) ** 2) : kg) * l[her ? 1 : 0]), kind, why: 'A careful start, worked out from your stats.', first: true };
  }
  const lift = (n, s) => ({ name: n, sets: s, weight: true });
  const move = (n, s) => ({ name: n, sets: s });
  const W = {
    fullA: { name: 'Full body A', min: 60, ex: [lift('Squat', '3 × 8'), lift('Bench press', '3 × 8'), lift('Seated row', '3 × 10'), move('Plank', '3 × 40 sec')] },
    fullB: { name: 'Full body B', min: 60, ex: [lift('Romanian deadlift', '3 × 8'), lift('Overhead press', '3 × 8'), lift('Lat pulldown', '3 × 10'), move('Side plank', '3 × 30 sec each side')] },
    fullC: { name: 'Full body C', min: 60, ex: [lift('Leg press', '3 × 12'), lift('Incline dumbbell press', '3 × 10'), lift('One-arm row', '3 × 10 each side'), lift('Farmer carry', '3 × 30 m')] },
    upA: { name: 'Upper body A', min: 60, ex: [lift('Bench press', '4 × 6'), lift('Seated row', '4 × 8'), lift('Overhead press', '3 × 8'), lift('Biceps curl', '3 × 12'), lift('Triceps pushdown', '3 × 12')] },
    loA: { name: 'Lower body A', min: 60, ex: [lift('Squat', '4 × 6'), lift('Romanian deadlift', '3 × 8'), lift('Leg curl', '3 × 12'), lift('Calf raise', '4 × 12')] },
    upB: { name: 'Upper body B', min: 60, ex: [lift('Incline dumbbell press', '4 × 8'), lift('Lat pulldown', '4 × 8'), lift('Lateral raise', '3 × 15'), lift('Face pull', '3 × 15')] },
    loB: { name: 'Lower body B', min: 60, ex: [lift('Deadlift', '3 × 5'), lift('Leg press', '3 × 10'), lift('Walking lunge', '3 × 10 each side'), move('Hanging knee raise', '3 × 12')] },
    easy: { name: 'Easy cardio', min: 40, ex: [move('Walk, cycle or jog', '35 min, able to talk'), move('Cool-down stretch', '5 min')] },
    hard: { name: 'Interval cardio', min: 40, ex: [move('Warm-up', '10 min easy'), move('Fast effort, then easy', '6 × 1 min fast, 2 min easy'), move('Cool-down', '10 min easy')] },
    modA: { name: 'Moderate full body A', min: 45, ex: [lift('Leg press', '2 × 12'), lift('Chest press machine', '2 × 12'), lift('Seated row', '2 × 12'), move('Plank', '2 × 30 sec')] },
    modB: { name: 'Moderate full body B', min: 45, ex: [lift('Goblet squat', '2 × 12'), lift('Lat pulldown', '2 × 12'), lift('Dumbbell shoulder press', '2 × 10'), move('Glute bridge', '2 × 12')] },
    gymCardio: { name: 'Easy gym cardio', min: 40, ex: [move('Warm up on any machine', '5 min'), move('Bike, treadmill walk or cross trainer', '25 min, able to talk'), move('Cool down and stretch', '10 min')] },
    swim: { name: 'Pool swim', min: 40, ex: [move('Easy laps to warm up', '5 min'), move('Steady laps', '25 min, rest when you need to'), move('Slow laps to cool down', '5 min')] },
    long: { name: 'Long run', min: 75, ex: [move('Easy run', '45 min, add 5 min a week up to 70'), move('Stretch', '5 min')] },
    mob: { name: 'Mobility', min: 30, ex: [move('Hip flexor stretch', '2 × 45 sec each side'), move('Thoracic rotation', '2 × 10 each side'), move('Deep squat hold', '3 × 30 sec'), move('Hamstring stretch', '2 × 45 sec each side')] },
  };
  // Gentle mat Pilates: no machines, about half an hour.
  W.pilates = { name: 'Mat Pilates', min: 30, ex: [move('Pelvic curl', '8 slow reps'), move('The hundred', '60 to 100 pumps'), move('Toe taps', '8 each side'), move('Single leg stretch', '8 each side'), move('Side leg lifts', '12 each side'), move('Bird dog', '6 each side, 2 breaths each'), move('Swan', '6 slow reps'), move('Child\u2019s pose', '5 slow breaths')] };
  W.pilates2 = { name: 'Mat Pilates, spine and core', min: 30, ex: [move('Cat-cow for your back', '8 slow reps'), move('Pelvic curl', '8 slow reps'), move('Roll up', '6 slow reps'), move('Spine stretch forward', '6 slow reps'), move('Swimming', '3 × 20 sec'), move('Side plank', '2 × 20 sec each side'), move('Hip flexor stretch', '45 sec each side'), move('Child\u2019s pose', '5 slow breaths')] };
  // Gym first, then time to shower off and change, then the pool.
  const thenPool = (w) => ({ name: w.name + ', then pool', gym: w, min: w.min + 20 + 30, ex: [...w.ex, move('Shower and change', '20 min'), move('Easy laps', '30 min, rest when you need to')] });
  const GOALS = {
    all: { label: 'Moderate: gym and pool', days: { 1: W.modA, 3: W.swim, 6: thenPool(W.modB), 0: W.pilates } },
    gym: { label: 'Moderate: gym only', days: { 1: W.modA, 3: W.gymCardio, 6: W.modB, 0: W.pilates } },
    pilates: { label: 'Moderate: mat Pilates and gym', days: { 1: W.pilates, 3: W.modA, 6: W.pilates2, 0: W.mob } },
    health: { label: 'General health', days: { 1: W.fullA, 3: W.easy, 5: W.fullB, 0: W.mob } },
    fat: { label: 'Lose fat', days: { 1: W.fullA, 2: W.easy, 3: W.fullB, 5: W.fullC, 6: W.hard } },
    muscle: { label: 'Build muscle', days: { 1: W.upA, 2: W.loA, 4: W.upB, 5: W.loB } },
    run: { label: 'Run further', days: { 1: W.fullA, 2: W.easy, 4: W.hard, 5: W.fullB, 0: W.long } },
  };
  // Four weeks, three sessions each: Tuesday, Thursday, Saturday.
  const HUSTLES = {
    both: { label: 'Current business and new ideas', titles: { 2: 'Current business', 4: 'Current business', 6: 'New side hustle' }, weeks: [
      ['See where you stand', ['Write down last month\u2019s enquiries, sales and income', 'Pick the one number to grow this month and list 5 ways to do it', 'New idea: list 20 problems people would pay to fix']],
      ['Bring in customers', ['Contact 10 past customers or warm leads', 'Ask 3 happy customers for a review or referral', 'New idea: choose the best 3 and write who would pay for each']],
      ['Save time', ['List every weekly job and mark what can be automated', 'Automate or template the most repetitive one', 'New idea: talk to 5 possible customers']],
      ['Review and decide', ['Check your number and keep what worked', 'Plan next month\u2019s 3 most useful jobs', 'New idea: show a priced offer to 10 people, then keep it or drop it']]] },
    test: { label: 'Find an idea', weeks: [
      ['Look for ideas', ['List 20 problems people already ask you for help with', 'Score each for demand, speed to first sale and enjoyment', 'Pick the best 3 and write who would pay for each']],
      ['Ask real people', ['Write 5 questions about the problem, without pitching', 'Talk to 5 possible customers', 'Drop the weakest idea and note the exact words people used']],
      ['Make an offer', ['Write a one-page offer with a price for each remaining idea', 'Show both offers to 10 people', 'Follow up and count who said yes']],
      ['Choose', ['Deliver a small version to one person', 'Work out hours spent against money earned', 'Choose one idea, then switch this plan to it in Setup']]] },
    content: { label: 'Online content', weeks: [
      ['Set the direction', ['Pick one topic, one audience and one platform', 'Study 10 posts that did well and note why', 'List 30 post ideas']],
      ['Start posting', ['Script 3 short pieces', 'Record all 3 in one session', 'Edit, publish the first and schedule the rest']],
      ['Find what works', ['Batch 3 more using the strongest opening so far', 'Reply to every comment and message 5 peers', 'Compare views and saves, then write 10 follow-up ideas']],
      ['Earn from it', ['Choose one thing to sell or recommend', 'Make a simple page for it', 'Publish 3 pieces that lead to that page']]] },
    services: { label: 'Services', weeks: [
      ['Shape the offer', ['Choose one service and one type of client', 'Write the result, price and timeframe in 5 lines', 'List 30 people or businesses who fit']],
      ['Get talking', ['Message 10 people you already know', 'Message 10 more from the list', 'Hold calls and note every objection']],
      ['Win the first client', ['Send 2 clear proposals', 'Follow up with everyone who went quiet', 'Start the first job and agree what done looks like']],
      ['Make it repeatable', ['Turn the work into a checklist', 'Ask for a testimonial and one referral', 'Review your price and book the next 10 messages']]] },
    products: { label: 'Selling products', weeks: [
      ['Pick a product', ['List 15 products with steady sales on marketplaces', 'Work out margin after fees and postage', 'Shortlist 3 and check local rules for selling them']],
      ['Test small', ['Get a small test batch or build a first version', 'Take photos and write the listing', 'Publish on one marketplace']],
      ['Get sales', ['Improve the title and photos of the listing', 'Share it with 3 relevant groups that allow it', 'Ask first buyers what nearly stopped them']],
      ['Decide', ['Work out true profit per sale', 'Restock, change or stop, based on that number', 'Plan the next 4 weeks around the best seller']]] },
  };
  const LIFE = { family: 'Partner and family', social: 'Friends', home: 'Home and admin', learning: 'Learning and rest', desk: 'Desk job stretches' };
  const DESK = [move('Hip flexor stretch', '45 sec each side'), move('Chest stretch in a doorway', '2 × 30 sec'), move('Neck side stretch', '30 sec each side'), move('Cat-cow for your back', '10 slow reps'), move('Glute bridge', '2 × 12')];
  const HABITS = ['Drink 2 litres of water', 'Walk 8,000 steps', 'Eat protein and veg each meal', 'Phone out of the bedroom'];

  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const clock = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  function validate(s) {
    if (mins(s.bed) - mins(s.wake) < 600) return 'Bedtime needs to be at least 10 hours after you wake, and before midnight.';
    if (!s.workDays.length) return '';
    if (mins(s.workEnd) <= mins(s.workStart)) return 'Work needs to finish after it starts on the same day.';
    if (mins(s.workStart) - s.commute < mins(s.wake) + 15) return 'Wake up earlier, or start work later, so there is time to get ready.';
    if (mins(s.workEnd) + s.commute > mins(s.bed) - 30) return 'Work and travel run past your wind-down. Move bedtime or work.';
    return '';
  }

  function buildDay(s, d) {
    const hide = s.off || [], out = [], missed = [], wake = mins(s.wake), bed = mins(s.bed);
    const has = (k) => s.life.includes(k);
    const add = (id, cat, title, start, min, note) => out.push({ id, cat, title, start, min, note: note || '' });
    const clear = (a, b) => a >= wake && b <= bed && out.every((x) => b <= x.start || a >= x.start + x.min);
    // Put a block in the free gap closest to the time we want it.
    const place = (id, cat, title, want, min, note, lo = wake, hi = bed, quiet) => {
      let best = null;
      for (let t = Math.ceil(lo / 5) * 5; t + min <= hi; t += 5)
        if (clear(t, t + min) && (best === null || Math.abs(t - want) < Math.abs(best - want))) best = t;
      if (best !== null) add(id, cat, title, best, min, note);
      else if (!quiet) missed.push(title);
    };
    const work = s.workDays.includes(d), ws = mins(s.workStart), we = mins(s.workEnd), c = s.commute;
    add('start', 'rest', 'Wake up, water, plan the day', wake, 15, 'Pick the one thing that matters most today.');
    add('wind', 'rest', 'Wind down', bed - 30, 30, 'Screens off. Set out what you need for tomorrow.');
    if (work) {
      add('work', 'work', 'Work', ws, we - ws, 'Hardest task first. Stand up for phone calls when you can.');
      if (c) { add('go', 'work', 'Travel to work', ws - c, c); add('back', 'work', 'Travel home', we, c); }
      const ready = Math.min(45, ws - c - wake - 15);
      if (ready >= 10) add('ready', 'rest', 'Breakfast and get ready', ws - c - ready, ready);
    } else add('ready', 'rest', 'Breakfast', wake + 60, 30);

    const g = GOALS[s.goal].days[d];
    if (g && !hide.includes('fitness')) {
      const room = work ? ws - c - 45 - wake - 15 : 999;
      place('workout', 'fitness', g.name, work ? (room >= g.min ? Math.max(wake + 15, ws - c - 60 - g.min) : we + c + 15) : wake + 105, g.min, 'Open Fitness for the exercises.');
      const gym = g.gym && out.find((b) => b.id === 'workout');
      if (gym) {
        Object.assign(gym, { title: 'Gym: ' + g.gym.name, min: g.gym.min });
        add('change', 'rest', 'Shower and change for the pool', gym.start + gym.min, 20);
        add('swim', 'fitness', 'Pool swim', gym.start + gym.min + 20, 30, 'Easy laps. Rest when you need to.');
      }
    }
    if (d === 5 && has('social')) place('social', 'life', 'See friends', 1110, 150, 'Book it by Wednesday.', 1020);
    else place('dinner', 'life', has('family') ? 'Dinner together' : 'Dinner', 1110, 45, '', 1020, bed - 30, true);
    const hustleName = (HUSTLES[s.hustle].titles || {})[d] || (d === 6 ? 'Side hustle, long session' : 'Side hustle');
    const hus = !hide.includes('hustle');
    if (hus && (d === 2 || d === 4)) place('hustle', 'hustle', hustleName, 1170, 90, 'Open Hustle for the next task.');
    if (hus && d === 6) place('hustle', 'hustle', hustleName, 600, 120, 'Open Hustle for the next task.');
    if (has('family')) {
      if (d === 3) place('family', 'life', 'Date night or family time', 1170, 105);
      if (d === 6) place('family', 'life', 'Family time', 840, 180);
    }
    if (has('home')) {
      if (d === 6) place('home', 'home', 'Clean and laundry', 735, 60);
      if (d === 0) place('home', 'home', 'Groceries and meal prep', 600, 90, 'Cook 4 lunches and 2 dinners.');
      if (d === 1) place('home', 'home', 'Bills and admin', 1200, 30, '', 1020);
    }
    if (has('learning')) {
      if (d === 1) place('learn', 'rest', 'Read or learn', 1230, 45, '', 1020);
      if (d === 0) place('learn', 'rest', 'Time off, nothing planned', 840, 150);
    }
    if (d === 0) place('review', 'home', 'Weekly review', 1170, 30, 'What worked, what slipped, what changes this week.');
    if (work && has('desk')) place('stretch', 'rest', 'Desk stretch', bed - 40, 10, 'Hips, chest, neck and back. The moves are in Fitness.', we + c, bed - 30, true);
    out.sort((a, b) => a.start - b.start);
    return { blocks: out, missed };
  }
  const buildWeek = (s) => DAYS.map((_, d) => buildDay(s, d));

  // One repeating calendar event per distinct block, with a 10 minute reminder.
  function toICS(s, now, tz, who = '') {
    const p = (n) => String(n).padStart(2, '0');
    const ymd = (d) => d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
    const text = (t) => t.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n');
    const groups = new Map();
    buildWeek(s).forEach(({ blocks }, d) => blocks.forEach((b) => {
      const k = [b.id, b.title, b.start, b.min].join('|');
      if (!groups.has(k)) groups.set(k, { ...b, days: [] });
      groups.get(k).days.push(d);
    }));
    const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Opal//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Opal ' + who, 'X-WR-TIMEZONE:' + tz];
    for (const b of groups.values()) {
      const first = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      while (!b.days.includes(first.getDay())) first.setDate(first.getDate() + 1);
      const at = (m) => ymd(first) + 'T' + clock(m).replace(':', '') + '00';
      L.push('BEGIN:VEVENT', `UID:${b.id}-${b.days.join('')}${who}@lifestyle`, 'DTSTAMP:' + stamp,
        `DTSTART;TZID=${tz}:${at(b.start)}`, `DTEND;TZID=${tz}:${at(b.start + b.min)}`,
        'RRULE:FREQ=WEEKLY;BYDAY=' + b.days.map((d) => DAYS[d].slice(0, 2).toUpperCase()).join(','),
        'SUMMARY:' + text(b.title));
      if (b.note) L.push('DESCRIPTION:' + text(b.note));
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + text(b.title), 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  }
  const api = { DAYS, DEFAULTS, GOALS, HUSTLES, LIFE, DESK, HABITS, mins, clock, validate, buildDay, buildWeek, toICS, LOADS, load };
  if (typeof module !== 'undefined') module.exports = api; else root.Plan = api;
})(this);
