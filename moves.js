// Moving figures that show each exercise, the equipment it uses and how to do it.
// A pose says where the hips, hands and feet are. Elbows and knees are worked out from that, so arms and legs keep their length all the way through.
(function (root) {
  const UP = 24, TH = 34, TORSO = 46, FLOOR = 148;
  const rad = (d) => d * Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, r1 = (n) => Math.round(n * 10) / 10;
  function joint(a, b, len, side) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    if (d > len * 2) { b = [a[0] + dx / d * len * 2, a[1] + dy / d * len * 2]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = len * 2; }
    const h = Math.sqrt(Math.max(0, len * len - d * d / 4)) * side;
    return [a, [a[0] + dx / 2 - dy / d * h, a[1] + dy / 2 + dx / d * h], b];
  }

  /* Poses. hip, foot: places on the picture. hand: measured from the shoulder. t: which way the back points. hd: which way the head points.
     tr: where the toes point, measured from the ankle. pt: 1 when the foot is pointed. c: curve of the back. */
  const P = (hip, t, hand, foot, more) => ({ hip, t, hand, foot, ...more });
  const S = [100, 76.6], SF = [100, 144], UPTOE = { tr: [3, -12] }, BACKTOE = { pt: 1, pt2: 1 };
  const stand = (hand, more) => P(S, -90, hand, SF, more);
  const walkLegs = (lift, lean, arm, x = 100) => [[22, -18], [0, 0], [-22, 22], [-8, 0]].map(([f, g], i) => P([x, 78 - (i % 2 ? 3 : 0)], lean, [i < 2 ? -arm : arm, 40 - arm / 3], [x + f, i === 3 ? 144 - lift : 144], { foot2: [x + g, i === 1 ? 144 - lift : 144], hand2: [i < 2 ? arm : -arm, 40 - arm / 3] }));
  const SUP = [110, 138], TABLE = [147, 105], kneel = [34, 142], allFours = (more) => P([66, 108], -8, [0, 45], kneel, { ...BACKTOE, ...more });

  /* Every exercise. b: 1 when the effort is on the way to the second pose, -1 when it is on the way back, 0 for holds and steady movement. */
  const M = {
    // Gym machines
    legpress: { type: 'machine', name: 'Leg press', kit: 'legpress', b: 1, gl: ['quad', 'glute'],
      f: [P([66, 120], -132, [20, 34], [102, 98], { tr: [-7, -9] }), P([66, 120], -132, [20, 34], [124, 86], { tr: [-7, -9] })],
      gear: 'Leg press machine', look: 'A sloped seat facing a big foot plate that slides away on rails.', works: 'Front of thighs and bottom',
      set: ['Choose a light weight with the pin, or one small disc on each side.', 'Sit with your lower back and bottom flat on the pad.', 'Put your feet in the middle of the plate, shoulder width apart.'],
      cue: ['Push until your legs are nearly straight, then release the safety handles.', 'Lower the plate slowly until your knees reach about 90 degrees.', 'Push through your whole foot to return.'],
      no: ['Locking your knees hard at the top.', 'Letting your bottom lift off the pad.'], ease: 'Lower only halfway until it feels comfortable.' },
    legext: { type: 'machine', name: 'Leg extension', kit: 'legext', b: 1, gl: ['quad'],
      f: [P([78, 102], -100, [18, 36], [106, 144]), P([78, 102], -100, [18, 36], [142, 106], UPTOE)],
      gear: 'Leg extension machine', look: 'An upright seat with a padded roller that sits in front of your ankles.', works: 'Front of thighs',
      set: ['Move the back pad so your knees line up with the round hinge of the machine.', 'Rest the roller just above your shoes.', 'Hold the side handles.'],
      cue: ['Straighten your legs smoothly.', 'Pause for one second at the top.', 'Lower for a slow count of three.'],
      no: ['Kicking the weight up.', 'Lifting your bottom off the seat.'], ease: 'Use one plate less and stop just short of straight.' },
    legcurl: { type: 'machine', name: 'Leg curl', kit: 'legcurl', b: 1, gl: ['ham'],
      f: [P([78, 102], -100, [18, 36], [143, 106], UPTOE), P([78, 102], -100, [18, 36], [106, 144])],
      gear: 'Seated leg curl machine', look: 'A seat with a pad over your thighs and a roller behind your ankles.', works: 'Back of thighs',
      set: ['Line your knees up with the round hinge of the machine.', 'Set the roller just above the back of your shoes.', 'Lower the thigh pad until it holds you snugly.'],
      cue: ['Pull your heels down and back.', 'Squeeze the back of your thighs for one second.', 'Let your legs straighten slowly.'],
      no: ['Letting the weights slam down.', 'Arching your lower back.'], ease: 'Use a lighter weight and a shorter movement.' },
    chestpress: { type: 'machine', name: 'Chest press machine', kit: 'chestpress', b: 1, gl: ['chest', 'triceps'],
      f: [P([78, 106], -90, [14, 10], [114, 144]), P([78, 106], -90, [46, 8], [114, 144])],
      gear: 'Chest press machine', look: 'An upright seat with two handles level with your chest.', works: 'Chest, shoulders and back of arms',
      set: ['Raise or lower the seat until the handles sit at the middle of your chest.', 'Put the pin in a light weight.', 'Sit with your back and head against the pad, feet flat.'],
      cue: ['Push the handles forward until your arms are nearly straight.', 'Pause, shoulders still down.', 'Come back slowly until you feel a gentle stretch.'],
      no: ['Shrugging your shoulders up.', 'Lifting your back off the pad.'], ease: 'Move the pin up one or two plates.' },
    shoulderpress: { type: 'machine', name: 'Shoulder press machine', kit: 'shoulderpress', b: 1, gl: ['shoulder', 'triceps'],
      f: [P([78, 106], -90, [15, 0], [114, 144]), P([78, 106], -90, [6, -46], [114, 144])],
      gear: 'Shoulder press machine', look: 'An upright seat with handles beside your shoulders that push upwards.', works: 'Shoulders and back of arms',
      set: ['Set the seat so the handles start level with your shoulders.', 'Choose a light weight with the pin.', 'Sit back with your feet flat.'],
      cue: ['Press straight up until your arms are nearly straight.', 'Keep your ribs down and stomach firm.', 'Lower slowly to shoulder height.'],
      no: ['Arching your back to push.', 'Dropping below shoulder height if it pinches.'], ease: 'Press only three quarters of the way up.' },
    row: { type: 'machine', name: 'Seated row', kit: 'row', b: 1, gl: ['back', 'biceps'],
      f: [P([68, 118], -82, [45, 13], [126, 122], UPTOE), P([68, 118], -92, [12, 24], [126, 122], UPTOE)],
      gear: 'Seated cable row', look: 'A long low seat with a foot plate and a handle on a cable.', works: 'Middle of back and front of arms',
      set: ['Clip on the V-shaped handle and choose a light weight.', 'Put your feet on the plate with your knees slightly bent.', 'Slide back until your arms are straight and sit tall.'],
      cue: ['Pull the handle to your belly button, elbows close to your sides.', 'Squeeze your shoulder blades together for one second.', 'Let your arms go long again, slowly.'],
      no: ['Rocking back and forth.', 'Rounding your back at the front.'], ease: 'Drop the weight and pause longer at the squeeze.' },
    pulldown: { type: 'machine', name: 'Lat pulldown', kit: 'pulldown', b: 1, gl: ['back', 'biceps'],
      f: [P([84, 112], -88, [12, -45], [118, 144]), P([84, 112], -98, [18, -2], [118, 144])],
      gear: 'Lat pulldown machine', look: 'A tall frame with a wide bar hanging above a seat and thigh pads.', works: 'Sides of back and front of arms',
      set: ['Set the thigh pads so they hold your legs down snugly.', 'Stand to hold the bar a little wider than your shoulders, then sit.', 'Choose a light weight with the pin.'],
      cue: ['Lean back very slightly and lift your chest.', 'Pull the bar to your upper chest, elbows pointing down.', 'Let it rise slowly until your arms are long.'],
      no: ['Pulling the bar behind your neck.', 'Swinging your body to start the pull.'], ease: 'Use a closer grip and a lighter weight.' },
    pushdown: { type: 'machine', name: 'Triceps pushdown', kit: 'cablehigh', b: 1, gl: ['triceps'],
      f: [stand([21, 13]), stand([8, 46])],
      gear: 'Cable machine, pulley at the top', look: 'A tall tower with a weight stack and a clip on a cable.', works: 'Back of arms',
      set: ['Slide the pulley to the top and clip on the rope or short bar.', 'Choose a light weight with the pin.', 'Stand one small step back, feet hip width.'],
      cue: ['Tuck your elbows by your ribs and keep them there.', 'Push down until your arms are straight.', 'Let the handle rise to chest height.'],
      no: ['Letting your elbows drift forward.', 'Leaning your body weight on it.'], ease: 'Use the rope and a lighter weight.' },
    facepull: { type: 'machine', name: 'Face pull', kit: 'cableface', b: 1, gl: ['shoulder', 'back'],
      f: [stand([46, -6]), stand([14, -10], { e: -1 })],
      gear: 'Cable machine, pulley at face height', look: 'The same tall cable tower, with the rope clipped on.', works: 'Back of shoulders and upper back',
      set: ['Set the pulley level with your eyes and clip on the rope.', 'Choose a light weight. This one is never heavy.', 'Step back until your arms are straight.'],
      cue: ['Pull the rope towards your eyes, elbows high and wide.', 'Squeeze the back of your shoulders.', 'Straighten your arms slowly.'],
      no: ['Leaning back to pull.', 'Letting your elbows drop.'], ease: 'Do it with a stretchy band tied to a post.' },
    treadmill: { type: 'cardio', name: 'Treadmill walk', kit: 'treadmill', loop: 1, s: .42, b: 0, gl: ['quad', 'calf'], f: walkLegs(12, -88, 18, 92),
      gear: 'Treadmill', look: 'A long moving belt with a screen and side rails.', works: 'Heart, legs and bottom',
      set: ['Stand on the side edges, not the belt.', 'Clip the red safety cord to your shirt.', 'Press start and begin at 3 to 4 km/h, then step on.'],
      cue: ['Build up to a brisk walk, about 5 to 6 km/h.', 'Look ahead and let your arms swing.', 'Raise the slope to 1 or 2 per cent when it feels easy.'],
      no: ['Hanging on to the rails.', 'Stepping off while the belt is moving.'], ease: 'Slow down until you can talk in full sentences.' },
    cycle: { type: 'cardio', name: 'Exercise bike', kit: 'bike', loop: 1, s: .3, b: 0, gl: ['quad', 'calf'],
      f: [[132, 122], [118, 136], [104, 122], [118, 108]].map(([x, y]) => P([84, 78], -56, [27, 24], [x, y], { foot2: [236 - x, 244 - y] })),
      gear: 'Upright exercise bike', look: 'A bike with a screen and no wheels on the floor.', works: 'Heart and thighs',
      set: ['Stand beside the seat and set it level with your hip bone.', 'Put your feet in the pedal straps.', 'Press start and choose an easy level.'],
      cue: ['Pedal smoothly, about 70 to 80 turns a minute.', 'Keep a soft bend in your knee at the bottom.', 'Turn the level up a little if your legs spin too freely.'],
      no: ['A seat so low that your knees come up high.', 'Hunching over the handlebar.'], ease: 'Lower the level and keep your legs turning.' },
    cross: { type: 'cardio', name: 'Cross trainer', kit: 'cross', loop: 1, s: .36, b: 0, gl: ['quad', 'glute'],
      f: [[[120, 133], [84, 133], [20, 14], [38, 8]], [[102, 139], [102, 126], [28, 10], [30, 10]], [[84, 133], [120, 133], [38, 8], [20, 14]], [[102, 126], [102, 139], [30, 10], [28, 10]]].map(([a, b, c, d]) => P([98, 71], -86, c, a, { foot2: b, hand2: d })),
      gear: 'Cross trainer, also called an elliptical', look: 'Two big foot plates and two tall moving handles.', works: 'Heart, legs and arms, gentle on knees',
      set: ['Hold the fixed bar and step on one foot at a time.', 'Put your whole foot on each plate.', 'Start pedalling forward to wake the screen up.'],
      cue: ['Push and pull the tall handles as your legs glide.', 'Stand tall, with your weight in your heels.', 'Keep a pace where you can still talk.'],
      no: ['Leaning on the handles.', 'Rising up on your toes.'], ease: 'Lower the level and hold the fixed bar.' },
    rower: { type: 'cardio', name: 'Rowing machine', kit: 'rower', s: .75, b: 1, gl: ['quad', 'back'],
      f: [P([90, 126], -62, [46, 8], [124, 126], { tr: [6, -10] }), P([62, 126], -76, [46, 6], [124, 126], { tr: [6, -10] }), P([60, 126], -106, [14, 18], [124, 126], { tr: [6, -10] })],
      gear: 'Rowing machine', look: 'A sliding seat on a long rail with a handle on a cord.', works: 'Heart, legs and back',
      set: ['Strap your feet in across the widest part of your shoes.', 'Set the fan lever to 3 or 4.', 'Hold the handle lightly and sit tall.'],
      cue: ['Push with your legs first.', 'Then lean back slightly and pull to your ribs.', 'Return arms first, then body, then bend your knees.'],
      no: ['Pulling with your arms before your legs push.', 'Rounding your back.'], ease: 'Row for 1 minute, rest for 1 minute.' },

    // Free weights
    goblet: { type: 'weights', name: 'Goblet squat', kit: 'bell', b: -1, gl: ['quad', 'glute'],
      f: [P(S, -90, [14, 13], [102, 144]), P([80, 112], -68, [16, 13], [102, 144])], up: 1,
      gear: 'One dumbbell', mv: ['hip'], look: 'The short hand weights on the rack by the mirror.', works: 'Thighs, bottom and stomach',
      set: ['Hold one end of the dumbbell against your chest with both hands.', 'Stand with your feet a little wider than your hips.', 'Turn your toes out slightly.'],
      cue: ['Sit down between your knees, chest tall.', 'Go as low as you can with your heels down.', 'Push the floor away to stand.'],
      no: ['Knees falling inwards.', 'Heels lifting off the floor.'], ease: 'Sit to a bench behind you, then stand.' },
    squat: { type: 'weights', name: 'Barbell squat', kit: 'bar', rack: 1, b: -1, gl: ['quad', 'glute'],
      f: [P(S, -88, [8, 3], [102, 144]), P([78, 110], -58, [8, 3], [102, 144])],
      mv: ['hip'], gear: 'Squat rack and barbell', look: 'A tall metal cage with a long bar resting on hooks.', works: 'Thighs, bottom and back',
      set: ['Set the hooks just below shoulder height.', 'Set the safety bars just below your lowest point.', 'Start with the empty bar resting on your upper back.'],
      cue: ['Breathe in, sit back and down.', 'Keep your chest up and knees over your toes.', 'Push the floor away to stand.'],
      no: ['Letting the bar roll onto your neck.', 'Rounding your lower back.'], ease: 'Do the goblet squat instead.' },
    rdl: { type: 'weights', name: 'Romanian deadlift', kit: 'bar', b: -1, gl: ['ham', 'glute', 'back'],
      f: [P(S, -90, [7, 46], SF), P([82, 82], -22, [3, 46], SF)],
      gear: 'Barbell or two dumbbells', look: 'The long bar, or a pair of hand weights.', works: 'Back of thighs, bottom and lower back',
      set: ['Hold the weight against the front of your thighs.', 'Stand with your feet hip width.', 'Soften your knees and keep them there.'],
      cue: ['Push your hips straight back.', 'Slide the weight down your legs until you feel a stretch.', 'Squeeze your bottom to stand tall.'],
      no: ['Rounding your back.', 'Bending your knees like a squat.'], ease: 'Stop at your knees and use light dumbbells.' },
    deadlift: { type: 'weights', name: 'Deadlift', kit: 'bar', b: 1, gl: ['ham', 'glute', 'back'],
      f: [P([78, 100], -28, [-5, 46], [108, 144]), P([104, 78], -90, [6, 46], [108, 144])],
      gear: 'Barbell', look: 'The long bar on the floor with a disc on each end.', works: 'Legs, bottom and whole back',
      set: ['Stand with the bar over the middle of your feet.', 'Bend and hold the bar just outside your legs.', 'Flatten your back and brace your stomach.'],
      cue: ['Push the floor away with your legs.', 'Keep the bar close as you stand tall.', 'Push your hips back to lower it.'],
      no: ['Jerking the bar off the floor.', 'Rounding your back.'], ease: 'Raise the bar on blocks, or use the Romanian deadlift.' },
    bench: { type: 'weights', name: 'Bench press', kit: 'benchbar', face: -1, b: -1, gl: ['chest', 'triceps'],
      f: [P([80, 105], 0, [-5, -46], [58, 144], { e: -1, k: 1, tr: [-12, 3] }), P([80, 105], 0, [-20, -15], [58, 144], { e: -1, k: 1, tr: [-12, 3] })],
      gear: 'Flat bench and barbell', look: 'A flat bench under a bar on two posts.', works: 'Chest, shoulders and back of arms',
      set: ['Lie with your eyes under the bar.', 'Hold the bar a little wider than your shoulders.', 'Ask someone to stand behind you when the weight is new.'],
      cue: ['Pull your shoulder blades together and plant your feet.', 'Lower the bar to the middle of your chest.', 'Press up until your arms are straight.'],
      no: ['Bouncing the bar on your chest.', 'Elbows flared straight out.'], ease: 'Use the chest press machine.' },
    incline: { type: 'weights', name: 'Incline dumbbell press', kit: 'incline', face: -1, b: 1, gl: ['chest', 'shoulder'],
      f: [P([78, 114], -35, [-19, -5], [52, 144], { e: -1, k: 1, tr: [-12, 3] }), P([78, 114], -35, [-5, -46], [52, 144], { e: -1, k: 1, tr: [-12, 3] })],
      gear: 'Sloped bench and two dumbbells', look: 'A bench whose back tilts up.', works: 'Upper chest and shoulders',
      set: ['Set the bench to its second or third notch.', 'Sit with the weights on your thighs, then lean back.', 'Plant your feet flat.'],
      cue: ['Start with the weights beside your upper chest.', 'Press up and slightly together.', 'Lower for a count of three.'],
      no: ['Setting the bench too steep.', 'Letting your wrists bend back.'], ease: 'Lower the slope and use lighter weights.' },
    seatpress: { type: 'weights', name: 'Dumbbell shoulder press', kit: 'seatbell', b: 1, gl: ['shoulder', 'triceps'],
      f: [P([88, 106], -90, [15, 0], [122, 144]), P([88, 106], -90, [4, -46], [122, 144])],
      gear: 'Upright bench and two dumbbells', look: 'A bench with the back set straight up.', works: 'Shoulders and back of arms',
      set: ['Set the back of the bench nearly upright.', 'Lift the weights to your shoulders one at a time.', 'Sit tall with your feet flat.'],
      cue: ['Press up until your arms are nearly straight.', 'Keep your ribs down.', 'Lower to ear height with control.'],
      no: ['Arching your lower back.', 'Banging the weights together.'], ease: 'Use the shoulder press machine.' },
    press: { type: 'weights', name: 'Overhead press', kit: 'bar', b: 1, gl: ['shoulder', 'triceps'],
      f: [stand([13, 5]), stand([4, -46])],
      gear: 'Barbell', look: 'The long bar, set on a rack at chest height.', works: 'Shoulders, arms and stomach',
      set: ['Start with the empty bar on a rack at chest height.', 'Hold it just outside your shoulders.', 'Step back, feet hip width.'],
      cue: ['Squeeze your bottom and stomach.', 'Press straight up past your face.', 'Lower slowly to your collarbones.'],
      no: ['Leaning back to push.', 'Bending your knees.'], ease: 'Press light dumbbells while seated.' },
    onerow: { type: 'weights', name: 'One-arm row', kit: 'onerow', b: 1, gl: ['back', 'biceps'],
      f: [P([78, 82], -12, [0, 46], [70, 144], { hand2: [14, 42] }), P([78, 82], -12, [-10, 14], [70, 144], { hand2: [14, 42] })],
      gear: 'Flat bench and one dumbbell', look: 'Any flat bench with a hand weight beside it.', works: 'Side of back and front of arm',
      set: ['Put one hand on the bench under your shoulder.', 'Step your feet back and flatten your back.', 'Let the weight hang straight down.'],
      cue: ['Pull your elbow towards your back pocket.', 'Pause when the weight is beside your hip.', 'Lower until your arm is long.'],
      no: ['Twisting your body to lift.', 'Shrugging your shoulder.'], ease: 'Kneel one knee on the bench for support.' },
    curl: { type: 'weights', name: 'Biceps curl', kit: 'bell', b: 1, gl: ['biceps'],
      f: [stand([3, 46]), stand([24, 23]), stand([13, 3])],
      gear: 'Two dumbbells', look: 'The short hand weights on the rack.', works: 'Front of arms',
      set: ['Stand tall with a weight in each hand.', 'Turn your palms forward.', 'Tuck your elbows by your sides.'],
      cue: ['Curl the weights up without moving your elbows.', 'Squeeze at the top.', 'Lower slowly all the way down.'],
      no: ['Swinging your body.', 'Elbows sliding forward.'], ease: 'Lift one arm at a time.' },
    lateral: { type: 'weights', name: 'Lateral raise', kit: 'bell', front: 1, b: 1, gl: ['shoulder'],
      f: [stand([6, 45]), stand([45, 4])],
      gear: 'Two light dumbbells', look: 'The smallest hand weights on the rack.', works: 'Sides of shoulders',
      set: ['Stand with a light weight by each side.', 'Bend your elbows a little.', 'Lean forward very slightly.'],
      cue: ['Raise your arms out to shoulder height.', 'Lead with your elbows, not your hands.', 'Lower for a count of two.'],
      no: ['Going above shoulder height.', 'Using a swing to start.'], ease: 'Raise one arm at a time.' },
    calf: { mv: ['hip'], type: 'weights', name: 'Calf raise', kit: 'bell', b: 1, gl: ['calf'],
      f: [stand([2, 46]), P([103, 68], -90, [2, 46], [104, 133], { tr: [9, 12] })],
      gear: 'Two dumbbells, or nothing', look: 'Use a step if there is one nearby.', works: 'Calves',
      set: ['Stand tall, feet hip width.', 'Stay near a wall for balance.', 'Hold weights only when it feels easy.'],
      cue: ['Rise onto the balls of your feet.', 'Pause at the top for one second.', 'Lower your heels slowly.'],
      no: ['Bouncing.', 'Rolling onto your little toes.'], ease: 'Hold the wall and skip the weights.' },
    lunge: { type: 'weights', name: 'Walking lunge', kit: 'bell', b: -1, gl: ['quad', 'glute'],
      f: [P([92, 79], -90, [0, 46], [116, 144], { foot2: [76, 144] }), P([92, 104], -90, [0, 46], [120, 144], { foot2: [52, 138] })],
      gear: 'Two light dumbbells, or nothing', mv: ['hip'], look: 'Find a clear strip of floor.', works: 'Thighs, bottom and balance',
      set: ['Stand tall with clear space in front.', 'Hold light weights by your sides, or none.', 'Look straight ahead.'],
      cue: ['Take a long step forward.', 'Drop your back knee towards the floor.', 'Push through your front heel into the next step.'],
      no: ['Front knee falling inwards.', 'Taking steps that are too short.'], ease: 'Stay on the spot and hold a wall.' },
    carry: { type: 'weights', name: 'Farmer carry', kit: 'bell', loop: 1, s: .45, b: 0, gl: ['forearm', 'core'], f: walkLegs(10, -90, 0).map((p) => ({ ...p, hand: [1, 46], hand2: [-1, 46] })),
      gear: 'Two heavier dumbbells', look: 'The heaviest pair you can hold for 30 seconds.', works: 'Grip, stomach and shoulders',
      set: ['Put the weights beside your feet.', 'Squat down to pick them up, back flat.', 'Clear a path about 30 metres long.'],
      cue: ['Stand tall, shoulders back.', 'Take short, steady steps.', 'Squat to put them down.'],
      no: ['Leaning to one side.', 'Letting the weights swing.'], ease: 'Use lighter weights, or carry one at a time.' },
    kneeraise: { type: 'weights', name: 'Hanging knee raise', kit: 'pullbar', b: 1, gl: ['core'],
      f: [P([100, 74], -90, [3, -46], [100, 141], { tr: [10, 7] }), P([97, 72], -94, [6, -46], [122, 100], { tr: [10, 7] })],
      gear: 'Pull-up bar', look: 'A high bar, often on top of the squat rack.', works: 'Stomach and grip',
      set: ['Use a step to reach the bar.', 'Hold it at shoulder width.', 'Hang still with your legs together.'],
      cue: ['Curl your knees up to hip height.', 'Pause for one second.', 'Lower slowly without swinging.'],
      no: ['Swinging your legs.', 'Dropping off the bar.'], ease: 'Lie down and do toe taps instead.' },

    // Mat Pilates
    bridge: { type: 'pilates', name: 'Pelvic curl', mat: 1, b: 1, gl: ['glute', 'ham'],
      f: [P([98, 137], 180, [46, 5], [134, 143], { e: -1 }), P([93, 111], 149, [46, 7], [134, 143], { e: -1, hd: 178 })],
      works: 'Bottom, back of thighs and spine', set: ['Lie on your back with your knees bent.', 'Put your feet flat, hip width apart.', 'Rest your arms long by your sides.'],
      cue: ['Breathe out and peel your back off the mat, one bone at a time.', 'Make a straight line from shoulders to knees.', 'Breathe in, then roll down slowly.'],
      no: ['Pushing your ribs up.', 'Turning your head while your hips are up.'], ease: 'Lift only halfway.' },
    hundred: { type: 'pilates', name: 'The hundred', mat: 1, s: .28, b: 0, gl: ['core'],
      f: [P(SUP, 194, [44, 7], [156, 93], { e: -1, hd: 212, pt: 1 }), P(SUP, 194, [45, -3], [156, 93], { e: -1, hd: 212, pt: 1 })],
      works: 'Deep stomach muscles and breathing', set: ['Lie on your back with your knees above your hips.', 'Stretch your arms long by your sides.', 'Curl your head and shoulders up.'],
      cue: ['Straighten your legs to a height where your back stays flat.', 'Pump your arms up and down, small and quick.', 'Breathe in for 5 pumps and out for 5, ten times.'],
      no: ['Lower back lifting off the mat.', 'Pulling your chin to your chest.'], ease: 'Keep your knees bent and your head down.' },
    toetaps: { mv: ['foot'], type: 'pilates', name: 'Toe taps', mat: 1, s: 1, b: 0, gl: ['core'],
      f: [P(SUP, 180, [45, 4], [140, 142], { e: -1, foot2: TABLE, pt2: 1, tr: [11, 4] }), P(SUP, 180, [45, 4], TABLE, { e: -1, foot2: TABLE, pt: 1, pt2: 1 }), P(SUP, 180, [45, 4], TABLE, { e: -1, foot2: [140, 142], pt: 1, tr2: [11, 4] })],
      works: 'Lower stomach', set: ['Lie on your back, arms by your sides.', 'Lift your knees above your hips, shins level.', 'Press your lower back gently into the mat.'],
      cue: ['Lower one foot to tap the mat.', 'Keep the knee bent at the same angle.', 'Bring it back, then change legs.'],
      no: ['Your back arching as the foot lowers.', 'Rushing.'], ease: 'Tap only halfway down.' },
    singleleg: { mv: ['foot'], type: 'pilates', name: 'Single leg stretch', mat: 1, s: .9, b: 0, gl: ['core'],
      f: [P(SUP, 194, [40, -21], [138, 112], { hd: 212, foot2: [173, 117], pt: 1, pt2: 1, e: -1 }), P(SUP, 194, [40, -21], [173, 117], { hd: 212, foot2: [138, 112], pt: 1, pt2: 1, e: -1 })],
      works: 'Stomach and hips', set: ['Lie on your back with both knees in.', 'Curl your head and shoulders up.', 'Hold one shin with both hands.'],
      cue: ['Stretch the other leg long and low.', 'Swap legs smoothly.', 'Breathe out with each change.'],
      no: ['Rocking side to side.', 'Dropping the long leg so low that your back arches.'], ease: 'Keep your head down and stretch the leg higher.' },
    doubleleg: { type: 'pilates', name: 'Double leg stretch', mat: 1, s: 1.5, b: -1, gl: ['core'],
      f: [P(SUP, 194, [40, -21], [140, 110], { hd: 212, pt: 1, e: -1 }), P(SUP, 192, [-32, -32], [158, 96], { hd: 210, pt: 1, e: -1 })],
      works: 'Whole stomach', set: ['Lie on your back and hug your knees in.', 'Curl your head and shoulders up.', 'Hold your shins.'],
      cue: ['Breathe in and stretch your arms back and legs away.', 'Keep your shoulders lifted.', 'Breathe out and circle your arms back to your shins.'],
      no: ['Letting your back arch.', 'Dropping your head back.'], ease: 'Move only your arms.' },
    scissors: { mv: ['foot'], type: 'pilates', name: 'Scissors', mat: 1, s: .9, b: 0, gl: ['core', 'ham'],
      f: [P(SUP, 194, [36, -30], [122, 73], { hd: 212, foot2: [174, 120], pt: 1, pt2: 1, e: -1 }), P(SUP, 194, [36, -30], [174, 120], { hd: 212, foot2: [122, 73], pt: 1, pt2: 1, e: -1 })],
      works: 'Stomach and back of thighs', set: ['Lie on your back with both legs up.', 'Curl your head and shoulders up.', 'Hold behind one thigh or calf.'],
      cue: ['Lower one leg as the other comes towards you.', 'Give the top leg two small pulses.', 'Swap with straight legs.'],
      no: ['Pulling hard on your leg.', 'Bending your neck.'], ease: 'Bend your knees a little.' },
    rollup: { type: 'pilates', name: 'Roll up', mat: 1, s: 1.1, b: 1, gl: ['core'],
      f: [P([106, 138], 180, [-45, -5], [172, 142], UPTOE), P([106, 138], 222, [14, -42], [172, 142], { ...UPTOE, c: -9, hd: 245 }), P([106, 138], 275, [45, -6], [172, 142], { ...UPTOE, c: -9, hd: 300 }), P([106, 138], 308, [38, 26], [172, 142], { ...UPTOE, c: -11, hd: 338 })],
      works: 'Stomach and a bendy spine', set: ['Lie flat with your legs long and together.', 'Stretch your arms back over your head.', 'Pull your toes towards you.'],
      cue: ['Lift your arms, then your head, then peel up slowly.', 'Reach over your legs with a round back.', 'Roll down one bone at a time.'],
      no: ['Throwing your arms to get up.', 'Feet lifting off the mat.'], ease: 'Bend your knees or hold the back of your thighs.' },
    legcircles: { type: 'pilates', name: 'Single leg circles', mat: 1, loop: 1, s: .55, b: 0, gl: ['core', 'quad'],
      f: [[126, 74], [113, 72], [100, 75], [113, 81]].map((f) => P(SUP, 180, [45, 4], f, { e: -1, foot2: [176, 142], pt: 1, tr2: [3, -12] })),
      works: 'Hips and stomach', set: ['Lie on your back, one leg long on the mat.', 'Point the other leg to the ceiling.', 'Press your arms into the mat.'],
      cue: ['Draw a small circle with your whole leg.', 'Keep your hips perfectly still.', 'Do 5 each way, then change legs.'],
      no: ['Hips rocking.', 'Making the circles too big.'], ease: 'Bend the knee that is circling.' },
    spinestretch: { type: 'pilates', name: 'Spine stretch forward', mat: 1, s: 1.8, b: 1, gl: ['back', 'ham'],
      f: [P([66, 137], 270, [45, 3], [132, 142], UPTOE), P([66, 137], 302, [42, 18], [132, 142], { ...UPTOE, c: -12, hd: 345 })],
      works: 'Back and back of thighs', set: ['Sit tall with your legs long and a little apart.', 'Reach your arms forward at shoulder height.', 'Sit on a folded towel if your back rounds.'],
      cue: ['Breathe out and round forward from the top of your head.', 'Pull your stomach in as you reach.', 'Breathe in and stack back up to tall.'],
      no: ['Collapsing your chest.', 'Forcing the stretch.'], ease: 'Bend your knees.' },
    swan: { mv: ['head'], type: 'pilates', name: 'Swan', mat: 1, s: 1.7, b: 1, gl: ['back', 'glute'],
      f: [P([92, 138], -2, [-6, 7], [26, 142], { k: 1, hd: 4, ...BACKTOE }), P([92, 138], -30, [2, 29], [26, 142], { k: 1, c: 7, hd: -52, ...BACKTOE })],
      works: 'Back and back of shoulders', set: ['Lie on your stomach with your legs long.', 'Put your hands under your shoulders.', 'Draw your belly button up off the mat.'],
      cue: ['Lengthen forward, then float your chest up.', 'Use your back more than your arms.', 'Lower slowly.'],
      no: ['Pushing up hard with your arms.', 'Tipping your head right back.'], ease: 'Keep your forearms on the mat.' },
    swimming: { type: 'pilates', name: 'Swimming', mat: 1, s: .42, b: 0, gl: ['back', 'glute'],
      f: [P([92, 137], -9, [45, -14], [27, 141], { k: 1, hand2: [47, 2], foot2: [28, 128], hd: -10, ...BACKTOE }), P([92, 137], -9, [47, 2], [28, 128], { k: 1, hand2: [45, -14], foot2: [27, 141], hd: -10, ...BACKTOE })],
      works: 'Whole back, bottom and shoulders', set: ['Lie on your stomach, arms and legs long.', 'Lift your chest slightly, eyes on the mat.', 'Pull your stomach in.'],
      cue: ['Lift one arm and the opposite leg.', 'Flutter them in small, quick changes.', 'Breathe in for 5 and out for 5.'],
      no: ['Lifting your head.', 'Bending your knees.'], ease: 'Lift one arm and leg at a time and hold.' },
    sidekick: { type: 'pilates', name: 'Side leg lifts', mat: 1, front: 1, lying: [0, -1, 1, 0, 28, 232], b: 1, gl: ['outer'], mv: ['foot'],
      f: [P([100, 78], -90, [3, 32], [100, 144], { hand2: [-5, -32], foot2: [100, 144] }), P([100, 78], -90, [3, 32], [138, 132], { hand2: [-5, -32], foot2: [100, 144] })],
      works: 'Side of hips and waist', set: ['Lie on your side in one straight line.', 'Rest your head on your lower arm.', 'Stack your hips and rest your top hand lightly.'],
      cue: ['Lift your top leg a little above hip height.', 'Keep your toes facing forward.', 'Lower slowly, then change sides after your reps.'],
      no: ['Rolling your hips back.', 'Swinging the leg.'], ease: 'Bend your bottom knee for balance.' },
    birddog: { type: 'pilates', name: 'Bird dog', mat: 1, s: 1.5, b: 1, gl: ['back', 'glute', 'core'],
      mv: ['foot', 'hand2'], f: [P([82, 108], -8, [0, 45], [50, 142], { ...BACKTOE, hand2: [0, 45], foot2: [50, 142] }), P([82, 108], -8, [0, 45], [18, 102], { ...BACKTOE, hand2: [46, -6], foot2: [50, 142] })],
      works: 'Back, bottom and balance', set: ['Kneel with your hands under your shoulders.', 'Put your knees under your hips.', 'Make your back flat like a table.'],
      cue: ['Reach one arm forward and the opposite leg back.', 'Hold for two breaths without tipping.', 'Return softly, then change sides.'],
      no: ['Letting your belly sag.', 'Lifting the leg above your hip.'], ease: 'Move only the leg, or only the arm.' },
    plank: { type: 'pilates', name: 'Plank', mat: 1, s: 1.8, b: 0, gl: ['core', 'shoulder'],
      f: [P([98, 117], -6, [24, 28], [34, 138], { k: 1 }), P([98, 115], -4, [24, 29], [34, 138], { k: 1 })],
      works: 'Stomach, shoulders and bottom', set: ['Put your elbows under your shoulders.', 'Step your feet back, hip width.', 'Look at the mat just ahead of your hands.'],
      cue: ['Make one straight line from head to heels.', 'Pull your stomach in and squeeze your bottom.', 'Keep breathing for the whole hold.'],
      no: ['Hips sagging or poking up.', 'Holding your breath.'], ease: 'Drop your knees to the mat.' },
    sideplank: { type: 'pilates', name: 'Side plank', mat: 1, front: 1, mv: ['hip'], lying: [.292, -.956, .956, .292, 9.1, 187], s: 1.8, b: 1, gl: ['outer', 'core'],
      f: [P([94, 79], -88, [44, -14], [100, 144], { hand2: [28, -14], foot2: [100, 144] }), P([101, 78], -90, [44, -14], [100, 144], { hand2: [28, -14], foot2: [100, 144] })],
      works: 'Waist, hips and shoulders', set: ['Lie on your side and prop up on your forearm.', 'Put your elbow right under your shoulder.', 'Stack your feet.'],
      cue: ['Lift your hips into a straight line.', 'Reach your top arm to the ceiling.', 'Hold and breathe, then change sides.'],
      no: ['Sinking into your shoulder.', 'Rolling forward.'], ease: 'Bend your knees and lift from there.' },
    childpose: { type: 'pilates', name: 'Child\u2019s pose', mat: 1, s: 2.2, b: 0, gl: ['back'],
      f: [allFours(), P([62, 117], 13, [47, 9], [40, 143], { c: -7, hd: 22, ...BACKTOE })],
      works: 'A gentle stretch for your back', set: ['Start on your hands and knees.', 'Bring your big toes together.', 'Take your knees a little apart.'],
      cue: ['Sit back towards your heels.', 'Stretch your arms long in front.', 'Rest your forehead down and breathe slowly.'],
      no: ['Forcing your hips down.', 'Tensing your shoulders.'], ease: 'Put a pillow between your bottom and heels.' },

    // Stretches
    deepsquat: { mv: [], type: 'stretch', name: 'Deep squat hold', s: 2.2, b: 0, gl: ['glute', 'quad'], f: [P([82, 118], -62, [26, 10], [102, 144]), P([80, 121], -66, [26, 10], [102, 144])],
      works: 'Hips and ankles', set: ['Stand near a door frame or post.', 'Put your feet a little wider than your hips.', 'Turn your toes out slightly.'],
      cue: ['Sink as low as you can with your heels down.', 'Use your elbows to ease your knees out.', 'Breathe slowly and stay tall.'], no: ['Heels lifting.', 'Bouncing.'], ease: 'Hold the door frame, or sit on a low stool.' },
    hipflexor: { type: 'stretch', name: 'Hip flexor stretch', mat: 1, s: 2.2, b: 0, gl: ['quad'], f: [P([92, 112], -90, [16, 38], [122, 143], { foot2: [48, 143], pt2: 1 }), P([102, 114], -94, [16, 38], [122, 143], { foot2: [48, 143], pt2: 1 })],
      works: 'Front of hips, tight from sitting', set: ['Kneel on one knee with a towel under it.', 'Put your other foot flat in front.', 'Rest your hands on your front thigh.'],
      cue: ['Tuck your tailbone under.', 'Shift forward until the front of your hip stretches.', 'Hold, breathe, then change sides.'], no: ['Arching your lower back.', 'Leaning your chest forward.'], ease: 'Hold a chair beside you.' },
    hamstring: { type: 'stretch', name: 'Hamstring stretch', mat: 1, s: 2.2, b: 0, gl: ['ham'], f: [P([66, 137], -88, [30, 30], [132, 142], UPTOE), P([66, 137], -50, [38, 24], [132, 142], UPTOE)],
      works: 'Back of thighs', set: ['Sit with your legs long.', 'Sit on a folded towel if that is hard.', 'Pull your toes gently towards you.'],
      cue: ['Fold forward from your hips, back flat.', 'Stop at a gentle pull.', 'Breathe out and relax into it.'], no: ['Bouncing.', 'Rounding your back to reach further.'], ease: 'Bend your knees a little.' },
    rotation: { mv: ['hand2'], type: 'stretch', name: 'Upper back rotation', mat: 1, s: 1.8, b: 0, gl: ['back'], f: [allFours({ hand2: [-10, 20] }), P([66, 108], -12, [0, 46], kneel, { hand2: [4, -46], ...BACKTOE })],
      works: 'Upper back and shoulders', set: ['Kneel with your hands under your shoulders.', 'Flatten your back.', 'Put one hand lightly on your chest.'],
      cue: ['Turn your chest and reach that arm to the ceiling.', 'Follow your hand with your eyes.', 'Return slowly, then change sides.'], no: ['Shifting your hips sideways.', 'Forcing the turn.'], ease: 'Keep your hand on your chest and turn the elbow up.' },
    catcow: { mv: ['mid'], type: 'stretch', name: 'Cat-cow', mat: 1, s: 2, b: 0, gl: ['back', 'core'], f: [P([66, 108], -4, [0, 44], kneel, { c: -15, hd: 42, ...BACKTOE }), P([66, 108], -4, [0, 44], kneel, { c: 13, hd: -36, ...BACKTOE })],
      works: 'Whole spine', set: ['Kneel with your hands under your shoulders.', 'Put your knees under your hips.', 'Spread your fingers wide.'],
      cue: ['Breathe out and round your back to the ceiling.', 'Breathe in, drop your belly and look up.', 'Move slowly with your breath.'], no: ['Rushing.', 'Bending your elbows.'], ease: 'Do it sitting on a chair with your hands on your knees.' },
    chest: { type: 'stretch', name: 'Doorway chest stretch', kit: 'door', s: 2.2, b: 0, gl: ['chest'], f: [P([94, 78], -90, [18, -24], [94, 144]), P([112, 79], -88, [-4, -26], [106, 144], { e: -1, foot2: [88, 144] })],
      works: 'Chest and front of shoulders', set: ['Stand in a doorway.', 'Put your forearm on the frame.', 'Keep your elbow at shoulder height.'],
      cue: ['Step through until your chest stretches.', 'Keep your ribs down.', 'Breathe slowly, then change sides.'], no: ['Arching your back.', 'Pushing into pain.'], ease: 'Lower your elbow a little.' },
    neck: { mv: ['head'], type: 'stretch', name: 'Neck side stretch', front: 1, s: 2.2, b: 0, gl: ['neck'], f: [stand([5, 45], { hd: -90 }), stand([5, 45], { hd: -62 })],
      works: 'Sides of neck, tight from a desk', set: ['Sit or stand tall.', 'Let your shoulders drop.', 'Look straight ahead.'],
      cue: ['Tip your ear towards your shoulder.', 'Reach the opposite hand to the floor.', 'Hold, breathe, then change sides.'], no: ['Lifting your shoulder to meet your ear.', 'Pulling your head hard.'], ease: 'Tip only a little way.' },

    // Rehab and more stretches
    chintuck: { type: 'rehab', name: 'Chin tuck', s: 1.6, b: 0, gl: ['neck'], mv: ['head'], f: [stand([3, 46], { hd: -66 }), stand([3, 46], { hd: -92 })],
      works: 'Deep neck muscles', set: ['Sit or stand tall.', 'Look straight ahead.', 'Relax your jaw and shoulders.'], cue: ['Slide your chin straight back, as if making a double chin.', 'Hold for 3 seconds.', 'Let it float forward again.'], no: ['Tipping your head down.', 'Pushing hard.'], ease: 'Do it lying down with a thin pillow.' },
    squeeze: { type: 'rehab', name: 'Shoulder blade squeeze', s: 1.5, b: 1, gl: ['back'], f: [stand([24, 16]), stand([6, 24])],
      works: 'Between your shoulder blades', set: ['Sit or stand tall.', 'Bend your elbows to 90 degrees.', 'Keep your shoulders low.'], cue: ['Draw your elbows back and squeeze your shoulder blades together.', 'Hold for 3 seconds.', 'Let go slowly.'], no: ['Shrugging up.', 'Arching your lower back.'], ease: 'Make the squeeze smaller.' },
    pendulum: { type: 'rehab', name: 'Arm pendulum', kit: 'support', s: 1.2, b: 0, gl: ['shoulder'], f: [P([78, 82], -14, [-16, 43], [70, 144], { hand2: [14, 42] }), P([78, 82], -14, [16, 43], [70, 144], { hand2: [14, 42] })],
      works: 'A stiff or sore shoulder', gear: 'Table or bench', look: 'Anything steady at about hip height.', set: ['Lean your good arm on a table.', 'Bend forward and let the sore arm hang.', 'Relax that shoulder completely.'], cue: ['Rock your body gently so the arm swings.', 'Swing forward and back, then side to side.', 'Keep it loose, like a rope.'], no: ['Using your shoulder to lift the arm.', 'Swinging into pain.'], ease: 'Make tiny swings.' },
    wallslide: { type: 'rehab', name: 'Wall slide', kit: 'wall', s: 1.6, b: 1, gl: ['shoulder'], f: [stand([22, -2]), stand([20, -42])],
      works: 'Shoulder movement and control', gear: 'A clear wall', look: 'Use a small towel under your hands if the wall is rough.', set: ['Stand facing a wall, one small step away.', 'Rest the sides of your hands on it.', 'Keep your ribs down.'], cue: ['Slide your hands up as high as is comfortable.', 'Pause and breathe.', 'Slide back down slowly.'], no: ['Shrugging to get higher.', 'Arching your back.'], ease: 'Stop at shoulder height.' },
    extrot: { type: 'rehab', name: 'Band turn-outs', kit: 'band', front: 1, s: 1.5, b: 1, gl: ['shoulder'], f: [stand([9, 27]), stand([30, 23])],
      works: 'Small muscles that steady your shoulder', gear: 'Light stretchy band', look: 'The thinnest band, or a towel held loosely.', set: ['Hold the band with both hands, palms up.', 'Bend your elbows to 90 degrees.', 'Tuck your elbows by your sides.'], cue: ['Turn your hands outwards, elbows still tucked.', 'Hold for 2 seconds.', 'Return slowly.'], no: ['Elbows leaving your sides.', 'Bending your wrists.'], ease: 'Do it without a band.' },
    pelvictilt: { type: 'rehab', name: 'Pelvic tilt', mat: 1, s: 1.6, b: 1, gl: ['core'], mv: ['mid'], f: [P([99, 138], 180, [46, 5], [134, 143], { e: -1, c: 5 }), P([98, 136], 180, [46, 5], [134, 143], { e: -1, c: -3 })],
      works: 'Lower back and deep stomach', set: ['Lie on your back with your knees bent.', 'Put your feet flat, hip width.', 'Feel the small gap under your lower back.'], cue: ['Breathe out and press your lower back gently into the mat.', 'Hold for 3 seconds.', 'Let the gap return.'], no: ['Lifting your hips.', 'Holding your breath.'], ease: 'Make the movement tiny.' },
    kneechest: { mv: ['foot'], type: 'rehab', name: 'Knee to chest', mat: 1, s: 2, b: 0, gl: ['glute'], f: [P(SUP, 180, [44, -2], [146, 143], { e: -1, foot2: [144, 143] }), P(SUP, 180, [34, -32], [122, 104], { e: -1, foot2: [144, 143], pt: 1 })],
      works: 'Lower back and bottom', set: ['Lie on your back with your knees bent.', 'Keep your head down.', 'Hold behind one knee.'], cue: ['Draw that knee slowly towards your chest.', 'Hold for 20 to 30 seconds and breathe.', 'Lower it, then change legs.'], no: ['Pulling hard on the knee.', 'Lifting your head.'], ease: 'Hold the back of your thigh with a towel.' },
    heelslide: { type: 'rehab', name: 'Heel slide', mat: 1, s: 1.7, b: 0, gl: ['ham'], mv: ['foot'], f: [P(SUP, 180, [45, 4], [175, 142], { e: -1, foot2: [175, 142], ...UPTOE, tr2: [3, -12] }), P(SUP, 180, [45, 4], [134, 143], { e: -1, foot2: [175, 142], tr: [11, -3], tr2: [3, -12] })],
      works: 'A stiff knee', set: ['Lie on your back with your legs long.', 'Put a sock or towel under your heel.', 'Relax your foot.'], cue: ['Slide your heel towards your bottom.', 'Stop when it feels tight, and hold for 3 seconds.', 'Slide it out straight again.'], no: ['Forcing past sharp pain.', 'Lifting your hip.'], ease: 'Slide only as far as is comfortable.' },
    legraise: { type: 'rehab', name: 'Straight leg raise', mat: 1, s: 1.5, b: 1, gl: ['quad'], mv: ['foot'], f: [P(SUP, 180, [45, 4], [175, 142], { e: -1, foot2: [146, 143], ...UPTOE }), P(SUP, 180, [45, 4], [163, 100], { e: -1, foot2: [146, 143], tr: [-8, -10] })],
      works: 'Front of thigh, without bending the knee', set: ['Lie on your back with one knee bent.', 'Keep the other leg straight.', 'Pull your toes towards you.'], cue: ['Tighten the thigh of the straight leg.', 'Lift it to the height of your other knee.', 'Lower slowly.'], no: ['Bending the lifting knee.', 'Arching your back.'], ease: 'Just tighten the thigh and hold for 5 seconds.' },
    wallsit: { type: 'rehab', name: 'Wall sit', kit: 'wallback', s: 2, b: 0, gl: ['quad', 'glute'], mv: ['hip'], f: [P([76, 84], -90, [8, 44], [104, 144]), P([76, 100], -90, [8, 44], [104, 144])],
      works: 'Thighs, to support your knees', gear: 'A clear wall', look: 'Wear shoes that grip.', set: ['Lean your back on a wall.', 'Walk your feet forward about two foot lengths.', 'Keep your feet hip width.'], cue: ['Slide down until you feel your thighs working.', 'Hold and keep breathing.', 'Push up through your heels.'], no: ['Going so low that your knees hurt.', 'Knees falling inwards.'], ease: 'Slide down only a little.' },
    balance: { type: 'rehab', name: 'One-leg balance', s: 2, b: 0, gl: ['calf'], mv: ['foot2'], f: [stand([8, 44], { foot2: [98, 144] }), stand([14, 42], { foot2: [84, 120], tr2: [8, 9] })],
      works: 'Ankle strength and balance', set: ['Stand beside a wall or bench.', 'Take off your shoes if the floor is not slippery.', 'Look at one spot ahead.'], cue: ['Lift one foot off the floor.', 'Hold as steady as you can.', 'Change legs.'], no: ['Locking your knee.', 'Holding your breath.'], ease: 'Keep one hand on the wall.' },
    anklepump: { type: 'rehab', name: 'Ankle pumps', mat: 1, s: .9, b: 0, gl: ['calf'], mv: ['toe'], f: [P([62, 137], -98, [-14, 42], [128, 142], { tr: [1, -12] }), P([62, 137], -98, [-14, 42], [128, 142], { tr: [12, -3] })],
      works: 'A stiff or swollen ankle', set: ['Sit with your legs long.', 'Lean back on your hands.', 'Let your heels rest on the mat.'], cue: ['Pull your toes towards you.', 'Then point them away.', 'Keep a steady rhythm.'], no: ['Forcing a sore ankle.', 'Curling your toes.'], ease: 'Move only as far as feels easy.' },
    calfstretch: { type: 'stretch', name: 'Calf stretch', kit: 'wall', s: 2.2, b: 0, gl: ['calf'], mv: ['hip'], f: [P([88, 84], -84, [26, -4], [104, 144], { foot2: [58, 142] }), P([95, 86], -78, [16, 0], [104, 144], { foot2: [56, 143] })],
      works: 'Calves and ankles', set: ['Stand facing a wall with your hands on it.', 'Step one foot well back.', 'Point both feet at the wall.'], cue: ['Press your back heel down.', 'Bend your front knee until your calf stretches.', 'Hold, then change legs.'], no: ['Back heel lifting.', 'Turning your back foot out.'], ease: 'Take a shorter step.' },
    quadstretch: { type: 'stretch', name: 'Standing thigh stretch', s: 2.2, b: 0, gl: ['quad'], mv: ['foot'], f: [stand([-4, 46], { foot2: SF }), P(S, -90, [-18, 40], [84, 92], { foot2: SF, pt: 1 })],
      works: 'Front of thigh', set: ['Stand near a wall for balance.', 'Shift your weight onto one leg.', 'Stand tall.'], cue: ['Bend your knee and hold that ankle behind you.', 'Keep your knees side by side.', 'Hold, then change legs.'], no: ['Arching your back.', 'Pulling your foot hard.'], ease: 'Loop a towel around your ankle.' },
    wrist: { type: 'stretch', name: 'Wrist and forearm stretch', s: 2, b: 0, gl: ['forearm'], mv: ['hand2'], f: [stand([46, 2], { hand2: [18, 18] }), stand([46, 2], { hand2: [40, 8] })],
      works: 'Forearms, tight from typing', set: ['Stretch one arm out in front.', 'Turn your palm to face away from you.', 'Keep your shoulder low.'], cue: ['Use your other hand to ease your fingers back.', 'Stop at a gentle pull.', 'Hold, then change arms.'], no: ['Pulling hard.', 'Locking your elbow.'], ease: 'Bend your elbow a little.' },

    // Cardio without a machine, and the pool
    walk: { type: 'cardio', name: 'Brisk walk', loop: 1, s: .42, b: 0, gl: ['quad', 'calf'], f: walkLegs(12, -88, 18),
      works: 'Heart and legs', set: ['Wear shoes with a cushioned sole.', 'Start easy for 5 minutes.', 'Pick a flat path first.'], cue: ['Stand tall and look ahead.', 'Let your arms swing.', 'Keep a pace where you can still talk.'], no: ['Looking down at your phone.', 'Steps that are too long.'], ease: 'Split it into two short walks.' },
    run: { type: 'cardio', name: 'Easy run', loop: 1, s: .2, b: 0, gl: ['quad', 'calf'], f: walkLegs(30, -82, 26),
      works: 'Heart and legs', set: ['Walk briskly for 5 minutes first.', 'Wear running shoes.', 'Choose a soft or flat path.'], cue: ['Lean forward very slightly.', 'Take quick, light steps under your hips.', 'Slow down if you cannot talk.'], no: ['Starting too fast.', 'Landing with your foot far in front.'], ease: 'Run for 1 minute, walk for 2.' },
    swim: { type: 'pool', name: 'Easy laps', kit: 'water', loop: 1, s: .45, b: 0, gl: ['back', 'shoulder'],
      f: [[46, -4], [14, 34], [-34, 26], [-6, -30]].map((h, i) => P([84, 88], -3, h, [20, i % 2 ? 84 : 98], { foot2: [20, i % 2 ? 98 : 84], hand2: [[-34, 26], [-6, -30], [46, -4], [14, 34]][i], hd: -6, ...BACKTOE })),
      works: 'Heart, back and shoulders, gentle on joints', set: ['Rinse off and choose the slow lane.', 'Wear goggles that seal well.', 'Warm up with 2 very easy laps.'],
      cue: ['Stay long and flat in the water.', 'Roll to the side to breathe in.', 'Breathe out under the water.'], no: ['Lifting your head to breathe.', 'Kicking from your knees.'], ease: 'Use a kickboard, or rest at each wall.' },
  };
  for (const id in M) if (M[id].type === 'pilates' && !M[id].gear) { M[id].gear = 'Exercise mat'; M[id].look = 'Any mat about 1 cm thick. Bare feet or grip socks are best.'; }

  // Names used in the weekly plan. A list means any of those machines will do.
  const CARDIO = ['treadmill', 'cycle', 'cross'];
  const NAMES = {
    Squat: 'squat', 'Goblet squat': 'goblet', 'Deep squat hold': 'deepsquat', 'Romanian deadlift': 'rdl', Deadlift: 'deadlift', 'Bench press': 'bench', 'Incline dumbbell press': 'incline', 'Chest press machine': 'chestpress',
    'Seated row': 'row', 'One-arm row': 'onerow', 'Overhead press': 'press', 'Dumbbell shoulder press': 'seatpress', 'Lat pulldown': 'pulldown', 'Biceps curl': 'curl', 'Triceps pushdown': 'pushdown', 'Lateral raise': 'lateral', 'Face pull': 'facepull',
    'Leg press': 'legpress', 'Leg curl': 'legcurl', 'Calf raise': 'calf', 'Walking lunge': 'lunge', 'Hanging knee raise': 'kneeraise', 'Farmer carry': 'carry', Plank: 'plank', 'Side plank': 'sideplank', 'Glute bridge': 'bridge',
    'Hip flexor stretch': 'hipflexor', 'Thoracic rotation': 'rotation', 'Hamstring stretch': 'hamstring', 'Chest stretch in a doorway': 'chest', 'Neck side stretch': 'neck', 'Cat-cow for your back': 'catcow',
    'Pelvic curl': 'bridge', 'The hundred': 'hundred', 'Toe taps': 'toetaps', 'Single leg stretch': 'singleleg', 'Side leg lifts': 'sidekick', 'Bird dog': 'birddog', Swan: 'swan', 'Child\u2019s pose': 'childpose', 'Roll up': 'rollup', 'Spine stretch forward': 'spinestretch', Swimming: 'swimming',
    'Walk, cycle or jog': ['walk', 'cycle', 'run'], 'Cool-down stretch': 'hamstring', Stretch: 'hamstring', 'Cool down and stretch': 'hamstring', 'Warm-up': 'walk', 'Cool-down': 'walk', 'Fast effort, then easy': 'run', 'Easy run': 'run',
    'Warm up on any machine': CARDIO, 'Bike, treadmill walk or cross trainer': ['cycle', 'treadmill', 'cross'], 'Easy laps to warm up': 'swim', 'Steady laps': 'swim', 'Slow laps to cool down': 'swim', 'Easy laps': 'swim',
  };
  const ids = (name) => [].concat(NAMES[name] || []);

  /* Movement. */
  const full = (p) => { const q = { c: 0, e: 1, k: -1, hd: p.t, tr: [12, 0], pt: 0, pt2: 0, foot2: p.foot, hand2: p.hand, ...p }; return { ...q, tr2: p.tr2 || (p.foot2 ? [11, 0] : q.tr), pt2: 'pt2' in p ? p.pt2 : p.foot2 ? 0 : q.pt }; };
  const blend = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? [mix(a[n][0], b[n][0], k), mix(a[n][1], b[n][1], k)] : mix(a[n], b[n], k)]));
  const each = (m) => m.s || (m.f.length > 2 ? .7 : 1.4);
  function pose(id, time) {
    const m = M[id], f = m.f.map(full), n = f.length; let x = time / each(m), i, k;
    if (m.loop) { i = Math.floor(x) % n; k = x % 1; return { ...blend(f[i], f[(i + 1) % n], k), at: k, turn: x }; }
    x %= 2 * (n - 1); const back = x > n - 1; if (back) x = 2 * (n - 1) - x;
    i = Math.min(n - 2, Math.floor(x)); k = (1 - Math.cos(Math.PI * (x - i))) / 2;
    return { ...blend(f[i], f[i + 1], k), at: (i + k) / (n - 1), back };
  }
  const breath = (id, time) => { const m = M[id]; return !m.b ? 'Breathe slowly and steadily' : (pose(id, time).back ? -1 : 1) === m.b ? 'Breathe out' : 'Breathe in'; };
  const endOf = (id) => (M[id].loop ? 0 : each(M[id]) * (M[id].f.length - 1));

  /* Drawing. Each shape is a tapered, shaded form with light from the upper left. */
  const fx = (p) => `${r1(p[0])} ${r1(p[1])}`;
  function limb(a, b, ra, rb, fill, bulge = 1.12) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], at = (p, r) => [p[0] + n[0] * r, p[1] + n[1] * r];
    const m = [mix(a[0], b[0], .38), mix(a[1], b[1], .38)], rm = mix(ra, rb, .3) * bulge;
    return `<path fill="${fill}" d="M${fx(at(a, ra))}Q${fx(at(m, rm))} ${fx(at(b, rb))}A${rb} ${rb} 0 0 0 ${fx(at(b, -rb))}Q${fx(at(m, -rm))} ${fx(at(a, -ra))}A${ra} ${ra} 0 0 0 ${fx(at(a, ra))}Z"/>`;
  }
  function smooth(p) {
    let d = `M${fx(p[0])}`;
    for (let i = 0; i < p.length; i++) { const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length], e = p[(i + 2) % p.length]; d += `C${fx([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${fx([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${fx(c)}`; }
    return d + 'Z';
  }
  const steel = (x1, y1, x2, y2, w = 5) => `<path d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}" stroke="#72777f" stroke-width="${w}"/><path d="M${r1(x1 - w * .18)} ${r1(y1 - w * .18)}L${r1(x2 - w * .18)} ${r1(y2 - w * .18)}" stroke="#d6d9dd" stroke-width="${r1(w * .34)}"/>`;
  const dark = (x1, y1, x2, y2, w = 6) => `<path d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}" stroke="#45494f" stroke-width="${w}"/><path d="M${r1(x1 - w * .2)} ${r1(y1 - w * .2)}L${r1(x2 - w * .2)} ${r1(y2 - w * .2)}" stroke="#8d9299" stroke-width="${r1(w * .25)}"/>`;
  const pad = (x1, y1, x2, y2, w = 9) => `<path d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}" stroke="#17181b" stroke-width="${w}"/><path d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}" stroke="#313438" stroke-width="${r1(w * .62)}"/><path d="M${r1(x1 - 1)} ${r1(y1 - w * .2)}L${r1(x2 - 1)} ${r1(y2 - w * .2)}" stroke="#666a71" stroke-width="1"/>`;
  const roller = (x, y, r = 6) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="#17181b"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r * .72}" fill="#3a3d42"/><circle cx="${r1(x - r * .25)}" cy="${r1(y - r * .25)}" r="${r * .22}" fill="#9da1a8"/>`;
  const pulley = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#45494f"/><circle cx="${x}" cy="${y}" r="${r * .62}" fill="#b4b8be"/><circle cx="${x}" cy="${y}" r="1.3" fill="#45494f"/>`;
  const wire = (...p) => `<path d="M${p.map(fx).join('L')}" stroke="#2b2d31" stroke-width="1.3" fill="none"/>`;
  const plate = (x, y, r = 14) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="#1b1c1f"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r - 2}" fill="#36393e"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r - 3.2}" fill="none" stroke="#d9532c" stroke-width="1.6"/><path d="M${r1(x - r * .55)} ${r1(y - r * .5)}a${r * .75} ${r * .75} 0 0 1 ${r1(r * .6)} ${r1(-r * .24)}" stroke="#8d9299" stroke-width="1.2" fill="none"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r * .34}" fill="#b4b8be"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r * .16}" fill="#53575d"/>`;
  const bell = (x, y) => `${steel(x - 7, y, x + 7, y, 2.6)}${[-1, 1].map((s) => `<rect x="${r1(x + s * 9 - 3.2)}" y="${r1(y - 6)}" width="6.4" height="12" rx="1.8" fill="#1b1c1f"/><rect x="${r1(x + s * 9 - 2)}" y="${r1(y - 5)}" width="2.2" height="10" rx="1" fill="#54585e"/>`).join('')}`;
  // A weight stack. The chosen plates rise as the person pulls or pushes, with the orange pin showing how many.
  function stack(x, lift, top = 18) {
    let s = dark(x - 14, top, x - 14, 147, 4) + dark(x + 14, top, x + 14, 147, 4) + dark(x - 15, top, x + 15, top, 5) + dark(x - 18, 147, x + 18, 147, 5) + steel(x - 5, top, x - 5, 144, 1.6) + steel(x + 5, top, x + 5, 144, 1.6);
    for (let i = 0; i < 12; i++) { const y = 84 + i * 5 - (i < 4 ? lift : 0); s += `<rect x="${x - 10}" y="${r1(y)}" width="20" height="4.4" rx=".8" fill="${i < 4 ? '#5d6269' : '#36393e'}"/><path d="M${x - 9} ${r1(y + .8)}h18" stroke="#a0a4ab" stroke-width=".6"/><path d="M${x - 2} ${r1(y + 2.5)}h4" stroke="#e6eaf2" stroke-width="1"/>`; }
    return s + `<circle cx="${x + 9}" cy="${r1(101.2 - lift)}" r="2.2" fill="#ef6a3a"/>` + wire([x, top + 2], [x, 84 - lift]);
  }
  const screen = (x, y, a = -12) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 9}" y="${y - 7}" width="18" height="14" rx="2.5" fill="#17181b"/><rect x="${x - 7}" y="${y - 5}" width="14" height="8" rx="1" fill="#3f7fe0"/><path d="M${x - 5} ${y + 1}l3-3 3 2 4-4" stroke="#d8f0ff" stroke-width="1" fill="none"/></g>`;
  const wheel = (x, y, r, turn) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#232529"/><circle cx="${x}" cy="${y}" r="${r - 3}" fill="#45494f"/><g transform="rotate(${r1(turn * 90 % 360)} ${x} ${y})">${[0, 60, 120].map((a) => `<path d="M${x - r + 4} ${y}h${2 * r - 8}" transform="rotate(${a} ${x} ${y})" stroke="#8d9299" stroke-width="1.6"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="3.4" fill="#d6d9dd"/>`;
  const flat = (x1, x2, y) => pad(x1, y, x2, y, 9) + dark(x1 + 8, y + 5, x1 + 4, 146, 5) + dark(x2 - 8, y + 5, x2 - 4, 146, 5) + dark(x1 - 2, 147, x1 + 12, 147, 4) + dark(x2 - 12, 147, x2 + 2, 147, 4);
  const chair = (x, y, tall = 52, lean = 0) => dark(x - 2, y + 4, x - 2, 146, 7) + dark(x - 18, 147, x + 26, 147, 5) + pad(x - 10, y, x + 26, y, 9) + pad(x - 15, y - 6, x - 15 - lean, y - tall, 8);
  // Each returns what is drawn behind the person and what is drawn in front.
  const KIT = {
    bell: (q) => [bell(...q.far), bell(...q.near)],
    bar: (q, m) => [(m.rack ? dark(128, -22, 128, 147, 6) + dark(112, 147, 146, 147, 5) + dark(128, 30, 120, 30, 4) + [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="128" cy="${i * 16}" r="1.2" fill="#d6d9dd"/>`).join('') : '') + plate(...q.near), ''],
    benchbar: (q) => [dark(134, 20, 134, 147, 5) + dark(134, 52, 126, 52, 4) + flat(68, 156, 118) + plate(...q.near), ''],
    incline: () => [pad(66, 126, 84, 126, 9) + pad(88, 120, 138, 85, 9) + dark(78, 130, 78, 146, 6) + dark(122, 100, 122, 146, 5) + dark(64, 147, 136, 147, 5) + steel(84, 138, 120, 112, 3), ''],
    seatbell: () => [chair(88, 118), ''],
    onerow: () => [flat(106, 186, 118), ''],
    pullbar: (q) => [dark(150, -22, 150, 147, 7) + dark(134, 147, 168, 147, 5) + dark(150, -20, 98, -14, 5) + `<circle cx="${r1(q.near[0])}" cy="${r1(q.near[1])}" r="3.4" fill="#b4b8be"/>`, ''],
    chestpress: (q, m, p) => [stack(28, p.at * 24) + dark(44, 24, 84, 20, 6) + chair(78, 118) + dark(62, 62, 46, 62, 5) + steel(84, 20, q.near[0] + 2, q.near[1] - 10, 5) + steel(q.near[0] + 2, q.near[1] - 10, q.near[0], q.near[1] + 9, 4) + pulley(84, 20, 5), ''],
    shoulderpress: (q, m, p) => [stack(28, p.at * 24) + dark(44, 70, 56, 70, 6) + chair(78, 118) + steel(56, 70, q.near[0] - 8, q.near[1] + 3, 5) + steel(q.near[0] - 9, q.near[1], q.near[0] + 9, q.near[1], 4) + pulley(56, 70, 5), ''],
    legext: (q, m, p) => [stack(28, p.at * 24) + chair(78, 114, 54, 8) + wire([42, 130], [q.knee[0] - 4, 130], q.knee) + steel(...q.knee, ...q.shin(.86), 5) + pulley(r1(q.knee[0]), r1(q.knee[1]), 7), roller(...q.side(.84, -1), 6)],
    legcurl: (q, m, p) => [stack(28, p.at * 24) + chair(78, 114, 54, 8) + steel(...q.knee, ...q.shin(.86), 5) + pulley(r1(q.knee[0]), r1(q.knee[1]), 7), roller(...q.side(.84, 1), 6) + roller(q.hip[0] + 24, q.hip[1] - 12, 5.5)],
    legpress: (q, m, p) => [dark(26, 147, 150, 147, 6) + dark(60, 134, 60, 146, 7) + steel(84, 138, 186, 82, 6) + dark(178, 88, 178, 146, 6) + pad(28, 72, 56, 112, 10) + pad(58, 130, 76, 134, 9) + `<g transform="translate(${r1(q.ankle[0])} ${r1(q.ankle[1])})">${dark(10, 2, 26, 16, 6)}${plate(28, 4, 13)}<path d="M-9 -22L17 9" stroke="#17181b" stroke-width="7"/><path d="M-9 -23L16 7" stroke="#a0a4ab" stroke-width="2"/></g>`, ''],
    row: (q, m, p) => [stack(180, p.at * 24, 44) + dark(44, 147, 170, 147, 5) + pad(40, 130, 98, 130, 9) + dark(60, 134, 60, 146, 6) + dark(134, 104, 134, 146, 5) + `<path d="M131 106l4 26" stroke="#17181b" stroke-width="5"/>` + pulley(160, 100) + dark(164, 100, 164, 146, 4) + wire(q.near, [160, 96], [180, 46]), steel(q.near[0], q.near[1] - 6, q.near[0], q.near[1] + 6, 3.4)],
    pulldown: (q, m, p) => [stack(172, p.at * 26, 4) + dark(172, 4, 172, -24, 6) + dark(172, -25, 96, -25, 6) + pulley(100, -21) + wire([172, 4], [172, -19], [100, -25], [100, q.near[1]]) + dark(86, 124, 86, 146, 7) + dark(70, 147, 156, 147, 5) + pad(72, 124, 104, 124, 9) + dark(130, 147, 130, 96, 5) + dark(130, 96, 112, 96, 4), roller(108, 97, 6.5) + `<circle cx="${r1(q.near[0])}" cy="${r1(q.near[1])}" r="3.6" fill="#b4b8be"/>` + steel(100, q.near[1] - 5, q.near[0], q.near[1], 2.6)],
    cablehigh: (q, m, p) => [stack(176, p.at * 24, -4) + dark(176, -4, 176, -24, 5) + dark(176, -24, 132, -24, 5) + pulley(134, -19) + wire([176, -4], [134, -24], q.near), steel(q.near[0] - 1, q.near[1] - 6, q.near[0] + 1, q.near[1] + 6, 3.4)],
    cableface: (q, m, p) => [stack(178, p.at * 24, -20) + dark(162, 24, 150, 24, 5) + pulley(150, 26) + wire([178, -18], [152, 22], [150, 28], q.near), `<path d="M${r1(q.near[0] + 3)} ${r1(q.near[1] + 1)}q-3 6-2 11" stroke="#d9b98a" stroke-width="3" fill="none"/>`],
    treadmill: (q, m, p) => [`<rect x="22" y="148" width="150" height="6" rx="3" fill="#232529"/><path d="M26 148h142" stroke="#62666c" stroke-width="1.6" stroke-dasharray="6 5" stroke-dashoffset="${r1(p.turn * 22)}"/>` + dark(158, 148, 150, 62, 6) + steel(150, 64, 112, 72, 4) + screen(150, 52), ''],
    bike: (q, m, p) => [dark(70, 147, 152, 147, 6) + dark(96, 146, 118, 122, 6) + dark(140, 146, 136, 70, 6) + wheel(118, 122, 19, p.turn) + steel(104, 120, 86, 90, 5) + pad(74, 88, 96, 88, 8) + steel(136, 70, 128, 58, 4) + steel(128, 58, 122, 62, 4) + screen(142, 58, 10) + steel(118, 122, ...q.ankle2, 3.4), steel(118, 122, ...q.ankle, 3.4) + `<path d="M${r1(q.ankle[0] - 4)} ${r1(q.ankle[1] + 7)}h15" stroke="#17181b" stroke-width="3.4"/>`],
    cross: (q, m, p) => [dark(30, 147, 168, 147, 6) + wheel(44, 128, 17, p.turn) + dark(152, 146, 142, 44, 6) + screen(144, 38, 8) + steel(44, 128, q.ankle2[0], q.ankle2[1] + 6, 4) + steel(q.ankle2[0], q.ankle2[1] + 6, 148, 120, 4) + steel(148, 120, ...q.far, 4), steel(q.ankle[0] - 12, q.ankle[1] + 7, q.ankle[0] + 16, q.ankle[1] + 7, 5) + steel(q.ankle[0], q.ankle[1] + 7, 150, 122, 4) + steel(150, 122, ...q.near, 4)],
    rower: (q, m, p) => [steel(30, 141, 150, 138, 6) + dark(34, 142, 34, 147, 5) + dark(150, 136, 150, 147, 6) + wheel(166, 118, 19, p.at * 6) + screen(158, 82, 8) + steel(160, 102, 158, 90, 3) + dark(130, 138, 138, 116, 5) + pad(q.hip[0] - 11, 138, q.hip[0] + 11, 138, 6) + wire(q.near, [156, 108]), steel(q.near[0], q.near[1] - 6, q.near[0], q.near[1] + 6, 3.6)],
    support: () => [flat(106, 186, 118), ''],
    wall: () => ['<rect x="124" y="-32" width="76" height="181" fill="#c9d3e6"/><rect x="124" y="-32" width="4" height="181" fill="#9fb0cf"/><path d="M128 20h72M128 72h72M128 122h72" stroke="#b6c3db" stroke-width="1"/>', ''],
    wallback: () => ['<rect x="0" y="-32" width="65" height="181" fill="#c9d3e6"/><rect x="61" y="-32" width="4" height="181" fill="#9fb0cf"/><path d="M0 20h61M0 72h61M0 122h61" stroke="#b6c3db" stroke-width="1"/>', ''],
    band: (q) => ['', `<path d="M${fx(q.far)}Q${r1((q.far[0] + q.near[0]) / 2)} ${r1(q.near[1] + 3)} ${fx(q.near)}" stroke="#ff3d8b" stroke-width="3.4" fill="none"/>`],
    door: () => [`<rect x="112" y="-28" width="10" height="176" fill="#8a6a4d"/><rect x="113.5" y="-28" width="3" height="176" fill="#b08d6c"/><rect x="122" y="-28" width="3" height="176" fill="#6c5138"/>`, ''],
    water: (q, m, p) => ['', `<path d="M0 ${r1(82 + Math.sin(p.turn * 1.6))}q12-6 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V154H0Z" fill="#3b8fe0" opacity=".34"/><path d="M0 ${r1(82 + Math.sin(p.turn * 1.6))}q12-6 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0" stroke="#d5ecff" stroke-width="1.6" fill="none"/>`],
  };
  // Muscle names, in plain words and as a trainer would say them.
  const MUSCLES = { quad: ['Front of thighs', 'quadriceps'], ham: ['Back of thighs', 'hamstrings'], glute: ['Bottom', 'glutes'], outer: ['Outer hips', 'gluteus medius'], calf: ['Calves', 'gastrocnemius'], chest: ['Chest', 'pectorals'], back: ['Back', 'lats and trapezius'], core: ['Stomach', 'abdominals and obliques'], shoulder: ['Shoulders', 'deltoids'], biceps: ['Front of arms', 'biceps'], triceps: ['Back of arms', 'triceps'], forearm: ['Forearms', 'forearm flexors'], neck: ['Neck', 'sternocleidomastoid'] };
  // The body is red, like an anatomy chart. Working muscles light up yellow and orange. The far side of the body is a little darker.
  const tone = (id, a, b, c) => `<radialGradient id="${id}" cx=".4" cy=".36" r=".72"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  const DEFS = `<defs>${tone('mhot', '#fff3a0', '#ffc21a', '#ff7a00')}${tone('mhotf', '#f2cf55', '#e89a10', '#c25a00')}${tone('mrest', '#f0796a', '#cc3b33', '#861a1b')}${tone('mrestf', '#b9584d', '#952b28', '#5f1315')}${tone('mbone', '#fbf8f6', '#e9e2df', '#bdb2af')}${tone('mbonef', '#d9d1ce', '#c2b7b3', '#958985')}${tone('mcloth', '#85898f', '#666a70', '#464a50')}${tone('mclothf', '#64686e', '#4d5157', '#34383d')}</defs>`;
  function draw(m, p, fem, rear) {
    const [hx, hy] = p.hip, T = [Math.cos(rad(p.t)), Math.sin(rad(p.t))], sh = [hx + TORSO * T[0], hy + TORSO * T[1]], w = m.front ? 13 : 0, face = m.face || 1, hot = new Set(m.gl), K = fem ? .9 : 1;
    const arm = (h, side) => { const a = [sh[0] + w * side * (fem ? .92 : 1), sh[1] + (w ? 6 : 0)]; return joint(a, [a[0] + h[0] * (w ? side : 1), a[1] + h[1]], UP, w ? p.e * side : p.e); };
    const leg = (foot, side) => joint([hx + (w ? 6 * side : 0), hy], w ? [hx + side * (7 + foot[0] - 100), foot[1] + 1] : foot, TH, w ? -side * .25 : p.k);
    const A = arm(p.hand, 1), B = arm(p.hand2, -1), G = leg(p.foot, 1), H = leg(p.foot2, -1);
    const toe = (l, t, pt, side) => { if (w) return [l[2][0] + 5 * side, l[2][1] + 4]; const d = [(l[2][0] - l[1][0]) / TH * 13, (l[2][1] - l[1][1]) / TH * 13]; return [l[2][0] + mix(t[0], d[0], pt), l[2][1] + mix(t[1], d[1], pt)]; };
    const t1 = toe(G, p.tr, p.pt, 1), t2 = toe(H, p.tr2, p.pt2, -1), bare = m.type === 'pilates' || m.type === 'pool' || m.mat;
    const fill = (k, far) => `url(#m${k === 'bone' || k === 'cloth' ? k : 'rest'}${far ? 'f' : ''})`, line = (k) => (hot.has(k) ? '#ffe9b8' : '#f6b8ac'), edge = () => '#6a1416', lit = (k) => (!hot.has(k) ? 0 : p.glow ? p.glow[k] : 1), shine = (d, k, far) => (lit(k) ? `<path class="lit" d="${d}" fill="url(#mhot${far ? 'f' : ''})" opacity="${Math.round(lit(k) * 100) / 100}"/>` : '');
    /* One muscle: a belly that swells in the middle, its fibres, and pale tendon where it joins the bone. */
    function belly(a, b, wide, k, far, bow = 0, n) {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; n = n || [(b[1] - a[1]) / d, -(b[0] - a[0]) / d];
      const c = (t, r) => [mix(a[0], b[0], t) + n[0] * (bow + r), mix(a[1], b[1], t) + n[1] * (bow + r)], f = (r) => `M${fx(a)}C${fx(c(.24, r * 1.2))} ${fx(c(.7, r))} ${fx(b)}`;
      const ends = `M${fx(a)}L${fx([mix(a[0], c(.3, 0)[0], .34), mix(a[1], c(.3, 0)[1], .34)])}M${fx([mix(b[0], c(.7, 0)[0], .5), mix(b[1], c(.7, 0)[1], .5)])}L${fx(b)}`;
      const all = `${f(wide * 1.3)}C${fx(c(.7, -wide * 1.3))} ${fx(c(.24, -wide * 1.56))} ${fx(a)}Z`;
      return `<path d="${all}" fill="${fill(k, far)}" stroke="${edge(k)}" stroke-width=".45"/>${shine(all, k, far)}<path d="${[-.75, -.28, .2, .7].map((r) => f(wide * r)).join('')}" fill="none" stroke="${line(k)}" stroke-width=".32" opacity="${far ? .3 : .62}"/><path d="${ends}" fill="none" stroke="#f7efec" stroke-width="${r1(Math.min(1.5, wide * .36))}" opacity="${far ? .45 : .85}"/>`;
    }
    const patch = (pts, k, far) => `<path d="${smooth(pts)}" fill="${fill(k, far)}" stroke="${k === 'bone' ? '#a89b97' : k === 'cloth' ? '#383b40' : edge(k)}" stroke-width=".45"/>${shine(smooth(pts), k, far)}`;
    // Places on a limb: how far along, then how far to the front (+) or back (-).
    const on = (a, b, mir = 1) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / d * face * mir, -(b[0] - a[0]) / d * face * mir], at = (t, r) => [mix(a[0], b[0], t) + n[0] * r * K, mix(a[1], b[1], t) + n[1] * r * K]; at.n = n; return at; };
    const bone = (a, b, ra, rb, far, bulge) => limb(a, b, ra * K, rb * K, `url(#mbone${far ? 'f' : ''})`, bulge);
    const foot = (l, t, far) => { const d = Math.hypot(t[0] - l[2][0], t[1] - l[2][1]) || 1, u = [(t[0] - l[2][0]) / d, (t[1] - l[2][1]) / d]; let n = [-u[1], u[0]]; if (n[0] * (l[2][0] - l[1][0]) + n[1] * (l[2][1] - l[1][1]) < 0) n = [-n[0], -n[1]]; const q = (x, y) => fx([l[2][0] + u[0] * x + n[0] * y, l[2][1] + u[1] * x + n[1] * y]);
      if (bare || w) return `<path d="M${q(-4, -2)}Q${q(-5, 2.4)} ${q(-2, 2.6)}L${q(d, 2.6)}Q${q(d + 2, 1.6)} ${q(d, .4)}Q${q(5, -1.4)} ${q(3, -3.6)}Z" fill="url(#mbone${far ? 'f' : ''})" stroke="#a89b97" stroke-width=".4"/><path d="M${q(2, -1.4)}L${q(d - 1, 1)}M${q(1, -.2)}L${q(d - 2, 1.7)}" stroke="#c98b82" stroke-width=".6" fill="none"/>`;
      return `<path fill="${far ? '#5b5f65' : '#83878d'}" stroke="#43474c" stroke-width=".5" d="M${q(-5, -3)}Q${q(-6, 2)} ${q(-5, 3.6)}L${q(d + 1, 3.6)}Q${q(d + 2.8, 1.2)} ${q(d - 1, 0)}Q${q(6, -1)} ${q(4, -4.6)}Z"/><path d="M${q(-5, 3.6)}L${q(d + 1, 3.6)}" stroke="#eceef0" stroke-width="1.8"/><path d="M${q(3, -2.4)}L${q(5, -.4)}M${q(4.6, -1.8)}L${q(6.6, 0)}M${q(-3, -1)}L${q(-1, 2)}" stroke="#eceef0" stroke-width=".7"/>`; };
    function drawLeg(l, t, far, mir = 1) {
      const u = on(l[0], l[1], mir), v = on(l[1], l[2], mir); let o = foot(l, t, far) + bone(l[1], l[2], 5.2, 2.9, far, 1.16) + bone(l[0], l[1], 9.2, 5.3, far, 1.04);
      if (w && rear) o += belly(v(.02, 1.9), v(.62, .6), 2.1, 'calf', far, .6, v.n) + belly(v(.02, -1.9), v(.56, -.6), 2.1, 'calf', far, -.6, v.n) + belly(u(.12, 2.6), u(1, 3), 2.7, 'ham', far, .8, u.n) + belly(u(.1, -2.8), u(1, -2.8), 2.6, 'ham', far, -.6, u.n);
      else if (w) o += belly(v(.06, -3), v(.6, -2), 1.3, 'calf', far, -.6, v.n) + belly(v(.06, 3), v(.66, 1.8), 1.3, 'calf', far, .8, v.n) + belly(v(.1, .6), v(.9, .2), 1.5, 'shin', far, 0, v.n) + belly(u(.06, 4.6), u(.96, 3), 2.5, 'quad', far, 1.3, u.n) + belly(u(.1, -4.4), u(.98, -2.6), 2.3, 'quad', far, -.3, u.n) + belly(u(.02, .4), u(.92, 0), 2.6, 'quad', far, 0, u.n);
      else o += belly(v(.16, .4), v(.9, .2), 1.5, 'shin', far, 0, v.n) + belly(v(.1, 2.5), v(.88, 1.3), 1.5, 'shin', far, .8, v.n) + belly(v(.3, -1.9), v(.88, -1.5), 1.6, 'calf', far, -.5, v.n) + belly(v(-.03, -2.4), v(.62, -2), 2.6, 'calf', far, -1.7, v.n) + `<path d="M${fx(v(.6, -2.2))}L${fx(v(.98, -2.1))}" stroke="#f7efec" stroke-width="1.3"/>`
        + belly(u(.1, -2.6), u(1, -2.9), 2.4, 'ham', far, .2, u.n) + belly(u(.08, -5.4), u(1.02, -4.2), 2.4, 'ham', far, -1.2, u.n) + belly(u(.02, 1), u(.95, 1.6), 3.1, 'quad', far, .4, u.n) + belly(u(.02, 5.2), u(.94, 3.4), 2.5, 'quad', far, 1.8, u.n);
      o += w && rear ? '' : `<ellipse cx="${fx(u(1, w ? 0 : 2.8)).replace(' ', '" cy="')}" rx="2.3" ry="2.6" fill="url(#mbone${far ? 'f' : ''})" stroke="#a89b97" stroke-width=".35"/>`;
      // Short grey shorts. A working hip or bottom shows through them.
      const cut = .24; o += `${limb(l[0], [mix(l[0][0], l[1][0], cut), mix(l[0][1], l[1][1], cut)], 9.8 * K, 8.9 * K, `url(#mcloth${far ? 'f' : ''})`, 1.02)}<path d="M${fx(u(.3, -7.6))}Q${fx(u(.36, 0))} ${fx(u(.3, 7.6))}" stroke="#33363b" stroke-width=".7" fill="none"/>`;
      if (hot.has('glute') && !w) o += belly(u(-.24, -5), u(.34, -3.4), 3.8, 'glute', far, -2.4, u.n);
      if (hot.has('outer') && (w || !far)) o += w ? belly(u(-.2, 6.6), u(.42, 5.6), 2.5, 'outer', far, 1.2, u.n) : belly(u(-.24, 0), u(.3, .6), 3.3, 'outer', far, 0, u.n);
      return o;
    }
    function drawArm(l, far, mir = 1) {
      const u = on(l[0], l[1], mir), v = on(l[1], l[2], mir), d = [(l[2][0] - l[1][0]) / UP, (l[2][1] - l[1][1]) / UP], h = (x, y) => [l[2][0] + d[0] * x + v.n[0] * y, l[2][1] + d[1] * x + v.n[1] * y];
      let o = bone(l[0], l[1], 4.9, 3.7, far, 1.1) + bone(l[1], l[2], 3.7, 2.1, far, 1.16);
      o += `<path d="M${fx(h(-1.5, 1.9))}Q${fx(h(2, 3))} ${fx(h(5.4, 1.6))}Q${fx(h(6.4, -.2))} ${fx(h(5, -1.6))}Q${fx(h(2, -2.9))} ${fx(h(-1.5, -1.9))}Z" fill="url(#mbone${far ? 'f' : ''})" stroke="#a89b97" stroke-width=".4"/><path d="M${fx(h(2, .9))}L${fx(h(5.2, .7))}M${fx(h(2, -.6))}L${fx(h(5, -.5))}" stroke="#a89b97" stroke-width=".4"/>`;
      o += belly(v(.05, 0), v(.86, 0), 1.3, 'forearm', far, 0, v.n) + belly(v(.02, -1.7), v(.84, -1), 1.5, 'forearm', far, -.6, v.n) + belly(v(-.1, 1.6), v(.82, .9), 1.7, 'forearm', far, .7, v.n);
      o += rear ? belly(u(.1, 1.6), u(.92, .6), 2.1, 'triceps', far, .8, u.n) + belly(u(.1, -1.6), u(.92, -.4), 2.1, 'triceps', far, -.7, u.n) : belly(u(.3, -.2), u(1, -.6), 1.3, 'triceps', far, 0, u.n) + belly(u(.1, -2.2), u(.98, -1.9), 2.3, 'triceps', far, -1, u.n) + belly(u(.16, 1.8), u(1.04, 1.2), 2.4, 'biceps', far, 1, u.n);
      return o + (w ? belly(u(-.16, .6), u(.5, 1), 3.4, 'shoulder', far, 1.2, u.n) : belly(u(-.16, -2), u(.46, -.6), 2.3, 'shoulder', far, -1.4, u.n) + belly(u(-.16, 2), u(.46, .6), 2.3, 'shoulder', far, 1.4, u.n) + belly(u(-.2, 0), u(.54, 0), 2.5, 'shoulder', far, 0, u.n));
    }
    // Torso: widths measured to the front and back of a curved spine.
    const ctrl = [(hx + sh[0]) / 2 - T[1] * p.c * 1.6, (hy + sh[1]) / 2 + T[0] * p.c * 1.6];
    const spine = (s) => { const a = (1 - s) ** 2, b = 2 * s * (1 - s), c = s * s; return [a * hx + b * ctrl[0] + c * sh[0], a * hy + b * ctrl[1] + c * sh[1]]; };
    const out = (s, r) => { const q = spine(s), e = spine(s + .05), z = spine(s - .05), d = Math.hypot(e[0] - z[0], e[1] - z[1]) || 1; return [q[0] - (e[1] - z[1]) / d * r * face, q[1] + (e[0] - z[0]) / d * r * face]; };
    const W = w ? [[-.1, 11, 11], [.12, fem ? 11.5 : 10.6, fem ? 11.5 : 10.6], [.42, fem ? 8.6 : 10, fem ? 8.6 : 10], [.78, fem ? 11.6 : 13.6, fem ? 11.6 : 13.6], [.97, fem ? 12 : 14, fem ? 12 : 14], [1.06, 5, 5]]
      : [[-.14, 6, 7], [.02, 8.6, fem ? 10.6 : 10], [.28, 7.8, 7.8], [.5, fem ? 7.4 : 8.4, fem ? 7.2 : 8], [.76, fem ? 10 : 10.8, 9.4], [.96, 7.4, 8], [1.06, 3, 4]];
    const wide = (s, i) => { const k = Math.max(1, W.findIndex((x) => x[0] >= s)), a = W[k - 1], b = W[k]; return mix(a[i], b[i], (s - a[0]) / (b[0] - a[0])); };
    const shape = (f = 1) => [...W.map(([s, a]) => out(s, a * f)), ...[...W].reverse().map(([s, , b]) => out(s, -b * f))];
    const H1 = [Math.cos(rad(p.hd)), Math.sin(rad(p.hd))], top = w ? [sh[0], sh[1] + 1] : sh, hc = [top[0] + H1[0] * 21, top[1] + H1[1] * 21], F = [-H1[1] * face, H1[0] * face], nk = (a, b) => [top[0] + H1[0] * a + F[0] * b, top[1] + H1[1] * a + F[1] * b];
    const abs = (s0, s1, r0, r1_) => patch([out(s0, r0), out((s0 + s1) / 2, r0 - .2), out(s1, r0), out(s1, r1_(s1)), out((s0 + s1) / 2, r1_((s0 + s1) / 2) + .4), out(s0, r1_(s0))], 'core');
    let torso = patch(shape(), 'bone');
    const pec = (sd) => patch([out(.93, 1.2 * sd), out(.95, 8 * sd), out(.84, 12 * K * sd), out(.68, 9.6 * K * sd), out(.61, 4 * sd), out(.66, .8 * sd)], 'chest') + `<path d="${[.88, .8, .73].map((s) => `M${fx(out(s, 1.6 * sd))}Q${fx(out(s + .02, 6 * sd))} ${fx(out(.87, 10.6 * K * sd))}`).join('')}" stroke="${line('chest')}" stroke-width=".35" opacity=".65" fill="none"/>`;
    const sidePec = () => patch([out(.95, 2.5), out(.9, 7.2), out(.76, wide(.76, 1) + .4), out(.62, wide(.62, 1) - .4), out(.63, 4), out(.78, 1)], 'chest') + `<path d="${[.68, .76, .84].map((s) => `M${fx(out(s, wide(s, 1) - 1))}Q${fx(out(s + .04, 5))} ${fx(out(.9, 2))}`).join('')}" stroke="${line('chest')}" stroke-width=".35" opacity=".65" fill="none"/>`;
    const top1 = (sd) => patch([out(.9, 7.4 * sd), out(.86, 11.2 * K * sd), out(.56, 8.8 * sd), out(.55, 0), out(.78, 0)], 'cloth');
    if (w && rear) {
      torso += [1, -1].map((sd) => belly(out(.5, 2.2 * sd), out(-.02, 2.4 * sd), 2, 'back', 0, .4) + patch([out(.84, 12 * K * sd), out(.66, 12 * K * sd), out(.4, 8 * sd), out(.14, 1.6 * sd), out(.5, 2.6 * sd), out(.68, 4.4 * sd)], 'back') + `<path d="${[.3, .44, .58].map((s) => `M${fx(out(s, 2.4 * sd))}L${fx(out(s + .2, 10.6 * K * sd))}`).join('')}" stroke="${line('back')}" stroke-width=".4" opacity=".6"/>` + patch([out(1.12, 1.6 * sd), out(1, 11.6 * K * sd), out(.88, 10 * K * sd), out(.74, 4.4 * sd), out(.42, .3 * sd), out(.9, .2 * sd)], 'back') + `<path d="${[.62, .76, .88].map((s) => `M${fx(out(s, .6 * sd))}L${fx(out(s + .12, 7 * sd))}`).join('')}" stroke="${line('back')}" stroke-width=".4" opacity=".6"/>`).join('');
    } else if (w) {
      const ab = [[.06, .24], [.25, .38], [.39, .51], [.52, .63]];
      torso += [1, -1].map((sd) => belly(out(1.1, 2.4 * sd), out(.97, 11 * K * sd), 1.8, 'back') + belly(out(.64, 9.4 * K * sd), out(.04, 7 * sd), 2.3, 'core') + [.5, .58, .66].map((s) => belly(out(s, 6.4 * sd), out(s + .07, 10.8 * K * sd), .9, 'core')).join('') + ab.map(([x, y]) => abs(x, y, .4 * sd, () => 4.8 * sd)).join('') + (fem ? '' : pec(sd))).join('');
      if (fem) torso += top1(1) + top1(-1) + (hot.has('chest') ? pec(1) + pec(-1) : '');
    } else {
      torso += belly(out(.62, -5.4), out(-.04, -6.6), 1.9, 'back', 0, 0) + patch([out(.9, -2), out(.84, -8), out(.62, -8.2), out(.34, -6.6), out(.14, -5), out(.36, -2), out(.62, 1.2)], 'back') + `<path d="${[-5.8, -3.8, -1.8].map((r) => `M${fx(out(.22, -4.8))}Q${fx(out(.5, r - 1))} ${fx(out(.84, r + .4))}`).join('')}" stroke="${line('back')}" stroke-width=".4" opacity=".65" fill="none"/>`
        + patch([out(1.05, -2.6), out(.99, -6.6), out(.86, -8.6), out(.72, -8.4), out(.82, -5), out(.95, -1)], 'back')
        + patch([out(.56, 3), out(.44, wide(.44, 1) - 4), out(.1, 4.2), out(.04, -1.6), out(.22, -3.2), out(.42, -1.2)], 'core') + `<path d="${[-1.4, .6, 2.6].map((r) => `M${fx(out(.1, r + .6))}L${fx(out(.44, r))}`).join('')}" stroke="${line('core')}" stroke-width=".4" opacity=".65"/>`
        + [.5, .58, .66].map((s) => belly(out(s - .04, 4.6), out(s + .04, -.4), 1, 'core')).join('') + [[.04, .18], [.19, .32], [.33, .45], [.46, .58]].map(([x, y]) => abs(x, y, 3.6, (q) => wide(q, 1) - .5)).join('');
      torso += fem ? patch([out(.93, 2), out(.88, 7), out(.74, wide(.74, 1) + .5), out(.56, wide(.56, 1) + .2), out(.55, 0), out(.57, -7.6), out(.68, -8.6), out(.8, -2)], 'cloth') + (hot.has('chest') ? sidePec() : '') + (hot.has('back') ? belly(out(.84, -6.4), out(.3, -5.6), 2.4, 'back') : '') : sidePec();
    }
    // Waistband of the shorts.
    torso += patch(w ? [out(.1, 10.8), out(-.1, 10.6), out(-.2, 0), out(-.1, -10.6), out(.1, -10.8), out(.08, 0)] : [out(.07, 8), out(-.1, 6.6), out(-.16, 0), out(-.1, -7.4), out(.07, -9.6), out(.05, 0)], 'cloth');
    if (w && rear && hot.has('glute')) torso += [1, -1].map((sd) => patch([out(.05, 2 * sd), out(.04, 8 * sd), out(-.1, 11 * sd), out(-.27, 8.4 * sd), out(-.3, 3 * sd), out(-.12, 1 * sd)], 'glute')).join('');
    // Head: a pale scalp, with the muscles of the face and neck.
    const face1 = `<g transform="matrix(${[F[0], F[1], -H1[0], -H1[1], hc[0], hc[1]].map((n) => Math.round(n * 1000) / 1000).join(' ')})">${skull(fem, w, rear)}</g>`;
    const neck = limb(top, [top[0] + H1[0] * 13, top[1] + H1[1] * 13], (w ? 5 : 4.9) * K, 4.4 * K, 'url(#mbone)', 1) + (w ? [1, -1].map((x) => belly(nk(15, 4 * x), nk(1, (rear ? 3.4 : 1.2) * x), 1.5, 'neck')).join('') : belly(nk(15, -2.4), nk(0, -4.4), 1.9, 'neck') + belly(nk(14, -1), nk(0, 3), 1.7, 'neck') + belly(nk(11, 3.4), nk(1, 4), .9, 'neck'));
    const q = { near: A[2], far: B[2], knee: G[1], ankle: G[2], ankle2: H[2], hip: p.hip, shin: (k) => [mix(G[1][0], G[2][0], k), mix(G[1][1], G[2][1], k)], side: (k, s) => { const a = [mix(G[1][0], G[2][0], k), mix(G[1][1], G[2][1], k)], d = [(G[2][0] - G[1][0]) / TH, (G[2][1] - G[1][1]) / TH]; return [a[0] - d[1] * 8.5 * s, a[1] + d[0] * 8.5 * s]; } };
    const [behind, before] = m.kit ? KIT[m.kit](q, m, p) : ['', ''], bells = ['incline', 'seatbell', 'onerow'].includes(m.kit);
    const person = w ? `${drawLeg(H, t2, false, -1)}${drawLeg(G, t1, false)}${neck}${face1}${torso}${drawArm(B, false, -1)}` : `${drawArm(B, true)}${drawLeg(H, t2, true)}${neck}${face1}${torso}${drawLeg(G, t1)}`;
    const all = `${m.kit === 'bell' ? behind : ''}${person}${m.kit === 'bell' ? before : ''}${bells ? bell(...A[2]) : ''}${drawArm(A)}${m.kit === 'bell' ? '' : before}`;
    return `${m.kit && m.kit !== 'bell' ? behind : ''}${m.lying ? `<g transform="matrix(${m.lying.join(' ')})">${all}</g>` : all}`;
  }
  function skull(fem, front, rear) {
    const red = 'fill="url(#mrest)" stroke="#6a1416" stroke-width=".35"', bun = (x, y) => (fem ? `<circle cx="${x}" cy="${y}" r="4.4" fill="url(#mcloth)"/>` : '');
    if (rear) return `${bun(0, -9)}<ellipse cx="0" cy="-1.4" rx="8.4" ry="10.8" fill="url(#mbone)" stroke="#a89b97" stroke-width=".4"/><path d="M-4.6 8Q0 4 4.6 8L3.6 11H-3.6Z" ${red}/>${fem ? '<path d="M-7.6 -3Q0 -12 7.6 -3Q6 5 0 5.6Q-6 5-7.6 -3Z" fill="url(#mcloth)"/><circle cx="0" cy="-5" r="4.4" fill="url(#mcloth)" stroke="#383b40" stroke-width=".4"/>' : ''}`;
    if (front) return `${bun(0, -12.6)}<path d="M-8 -3C-8 7-4 10.8 0 10.8S8 7 8 -3C8 -9 4 -11.6 0 -11.6S-8 -9 -8 -3Z" fill="url(#mbone)" stroke="#a89b97" stroke-width=".4"/>${fem ? '<path d="M-8.3 -1C-9 -9-5 -12.6 0 -12.6S9 -9 8.3 -1C7 -5 4 -7 0 -7.4C-4 -7-7 -5-8.3 -1Z" fill="url(#mcloth)"/>' : `<path d="M-5 -4.4Q-3 -8 -.5 -8V-3.6ZM5 -4.4Q3 -8 .5 -8V-3.6Z" ${red}/>`}<path d="M-7 1.6L-3.4 2.6L-4.6 8ZM7 1.6L3.4 2.6L4.6 8Z" ${red}/><ellipse cx="0" cy="6" rx="3.4" ry="1.7" ${red}/><path d="M-2.2 6h4.4" stroke="#7c4741" stroke-width=".5"/>${[-3.3, 3.3].map((x) => `<ellipse cx="${x}" cy="-.8" rx="2.3" ry="1.7" ${red}/><ellipse cx="${x}" cy="-.8" rx="1.3" ry=".9" fill="#fff"/><circle cx="${x}" cy="-.8" r=".7" fill="#2c3036"/>`).join('')}<path d="M-.9 2.8L0 -1L.9 2.8Z" fill="#f4eeeb" stroke="#a89b97" stroke-width=".35"/>`;
    return `${bun(-10.4, -5)}<path d="M-8.6 1C-10.4 -7.4-5 -12 1 -11.6C6.6 -11.2 8.6 -7 8.3 -3.2L10.4 .9C10.8 1.8 9.5 2.1 9 2.2L9.1 4.3C9 5 8.5 5.2 8.4 5.7C8.6 8.5 6.6 9.7 4 9.3L-2 8C-6 8-8 5-8.6 1Z" fill="url(#mbone)" stroke="#a89b97" stroke-width=".4"/>${fem ? '<path d="M-9 3C-11 -8-5 -12.8 1.6 -12.4C6 -12 8.4 -9.4 8 -7C4 -8 0 -6.4-1.6 -3.4L-4.6 -1L-5.4 4.6C-7.4 6-8.6 5-9 3Z" fill="url(#mcloth)"/>' : `<path d="M-5.4 -1.4Q-5 -7.4 0 -8Q3 -6 2.4 -2.4L-1.4 -.6Z" ${red}/><path d="M3.6 -3.8Q4.4 -8 6.8 -7.6Q8 -6 7.6 -4Z" ${red}/>`}<path d="M-3.4 2.4L1.6 1.6Q3 5 .6 8.2L-2.2 7.2Z" ${red}/><path d="M2 1.4L5.6 .8L7 4L4.6 4.8Z" ${red}/><path d="M5 4.4Q8.6 3.6 9 4.6Q8.8 6.8 5.4 6.4Z" ${red}/><path d="M6 5.3h3" stroke="#7c4741" stroke-width=".4"/><ellipse cx="6" cy="-1.5" rx="1.9" ry="1.6" ${red}/><ellipse cx="6.5" cy="-1.5" rx="1" ry=".8" fill="#fff"/><circle cx="6.9" cy="-1.5" r=".6" fill="#2c3036"/><path d="M-4.6 -.6Q-2 -2-1.6 .6Q-1.6 2.6-3.6 3.4Q-5 2-4.6 -.6Z" fill="#efe7e4" stroke="#a89b97" stroke-width=".45"/>`;
  }
// Where in the movement a muscle peaks: 0 is the start position, 1 is the far end. Only listed where a different muscle clearly takes over.
  const PEAK = { bench: { chest: 1, triceps: 0 }, chestpress: { chest: 0, triceps: 1 }, incline: { chest: 0, shoulder: .6 }, shoulderpress: { shoulder: .2, triceps: 1 }, seatpress: { shoulder: .2, triceps: 1 }, press: { shoulder: .2, triceps: 1 }, deadlift: { back: 0, ham: .4, glute: 1 }, rower: { quad: 0, back: 1 }, row: { back: 1, biceps: .5 }, pulldown: { back: .7, biceps: .5 }, onerow: { back: 1, biceps: .5 }, catcow: { core: 0, back: 1 } };
  // The half of the movement that takes the effort: 1 is the way there, -1 the way back, 0 is a hold or a steady rhythm.
  const effort = (id) => (M[id].loop ? 0 : M[id].b);
  function glowing(id, p) {
    const e = effort(id), push = !e ? 1 : (p.back ? -1 : 1) === e ? 1 : .55, out = {};
    for (const k of M[id].gl) { const x = (PEAK[id] || {})[k]; out[k] = Math.max(.2, Math.min(1, push * (x === undefined ? 1 : 1.1 - Math.abs(p.at - x) * .9))); }
    return out;
  }
  const body = (id, time, fem) => { const p = pose(id, time); return draw(M[id], { ...p, glow: glowing(id, p) }, fem); };
  // Front and back view of the whole body, with the working muscles in red.
  function muscleMap(id, fem) {
    const p = { ...pose('neck', 0), hand: [12, 41], hand2: [12, 41], hd: -90 }, one = (rear) => draw({ front: 1, gl: M[id].gl, type: 'pilates' }, p, fem, rear);
    return `<svg class="map" viewBox="0 -8 200 172" role="img" aria-label="Front and back view. Working: ${muscles(id).map((x) => x[0]).join(', ')}">${DEFS}<g transform="translate(-48 0)">${one(false)}</g><g transform="translate(48 0)">${one(true)}</g><text x="52" y="161">Front</text><text x="148" y="161">Back</text></svg>`;
  }
  /* Where to hold the bar or handles. h is the hand, measured from the shoulder. gl is what that grip works. */
  const GRIPS = {
    pulldown: { bar: 'long', note: 'Grip changes the feel more than the result. Use the one your shoulders and wrists like.', list: [
      { name: 'Wide', h: [15, -36], where: 'A little wider than your shoulders.', palms: 'Palms face away from you.', more: 'Mostly the sides of your back.', gl: ['back'] },
      { name: 'Underhand', h: [1, -41], where: 'Shoulder width apart.', palms: 'Palms face you.', more: 'Back, with more work for the front of your arms.', gl: ['back', 'biceps'] },
      { name: 'Close', h: [-9, -40], bar: 'v', where: 'Use the V handle, hands almost touching.', palms: 'Palms face each other.', more: 'Back and front of arms. Often the easiest on your wrists.', gl: ['back', 'biceps'] }] },
    row: { bar: 'v', note: 'Start with the V handle. It is the easiest to learn.', list: [
      { name: 'V handle', h: [-9, 21], where: 'Hands almost touching.', palms: 'Palms face each other.', more: 'Middle of your back and front of arms.', gl: ['back', 'biceps'] },
      { name: 'Wide bar', h: [14, 15], bar: 'long', where: 'Wider than your shoulders, elbows out.', palms: 'Palms face down.', more: 'Upper back and the back of your shoulders.', gl: ['back', 'shoulder'] }] },
    bench: { bar: 'weights', note: 'Wrap your thumbs around the bar and keep your wrists straight.', list: [
      { name: 'Normal', h: [14, 10], where: 'A little wider than your shoulders. Use the rings on the bar to get both sides even.', palms: 'Palms face your feet.', more: 'Mostly chest.', gl: ['chest', 'triceps'] },
      { name: 'Close', h: [0, 14], where: 'Shoulder width. Going closer can hurt your wrists.', palms: 'Palms face your feet.', more: 'More work for the back of your arms.', gl: ['triceps', 'chest'] }] },
    chestpress: { bar: 'handles', note: 'Many machines have both pairs of handles.', list: [
      { name: 'Flat handles', h: [12, 10], where: 'Hold the sideways handles.', palms: 'Palms face down.', more: 'Mostly chest.', gl: ['chest', 'triceps'] },
      { name: 'Upright handles', h: [3, 12], bar: 'upright', where: 'Hold the up-and-down handles.', palms: 'Palms face each other.', more: 'Chest and back of arms. Often kinder to sore shoulders.', gl: ['chest', 'triceps'] }] },
    shoulderpress: { bar: 'handles', note: 'Keep your wrists stacked over your elbows.', list: [
      { name: 'Side handles', h: [13, -8], where: 'Just outside your shoulders.', palms: 'Palms face forward.', more: 'Shoulders and back of arms.', gl: ['shoulder', 'triceps'] },
      { name: 'Front handles', h: [3, -4], bar: 'upright', where: 'In front of your shoulders.', palms: 'Palms face each other.', more: 'Front of shoulders and back of arms. Often kinder to sore shoulders.', gl: ['shoulder', 'triceps'] }] },
    pushdown: { bar: 'short', note: 'Keep your elbows by your ribs whichever you use.', list: [
      { name: 'Bar', h: [-4, 30], where: 'Hands just inside shoulder width.', palms: 'Palms face down.', more: 'Back of arms.', gl: ['triceps'] },
      { name: 'Rope', h: [-7, 30], bar: 'rope', where: 'Hold just above the knots.', palms: 'Palms face each other.', more: 'Back of arms, with room to spread your hands at the bottom.', gl: ['triceps'] }] },
    curl: { bar: 'bells', note: 'Hold the middle of the handle.', list: [
      { name: 'Palms up', h: [5, 27], where: 'Weights beside your body.', palms: 'Palms face forward, then up.', more: 'Front of arms.', gl: ['biceps'] },
      { name: 'Hammer', h: [5, 27], bar: 'hammer', where: 'Weights beside your body, like holding a hammer.', palms: 'Palms face each other.', more: 'Front of arms, with more work for your forearms.', gl: ['biceps', 'forearm'] }] },
    press: { bar: 'weights', note: 'Keep your wrists straight.', list: [{ name: 'Normal', h: [6, -3], where: 'Just outside your shoulders.', palms: 'Palms face forward.', more: 'Shoulders and back of arms.', gl: ['shoulder', 'triceps'] }] },
    squat: { bar: 'weights', note: 'The bar rests on your body. Your hands only steady it.', list: [{ name: 'Normal', h: [10, 0], where: 'Just outside your shoulders, the same distance each side.', palms: 'Palms face forward.', more: 'Front of thighs and bottom.', gl: ['quad', 'glute'] }] },
    rdl: { bar: 'weights', note: 'Keep the bar close to your legs the whole way.', list: [{ name: 'Normal', h: [4, 43], where: 'Just outside your legs.', palms: 'Palms face you.', more: 'Back of thighs, bottom and back.', gl: ['ham', 'glute', 'back'] }] },
    deadlift: { bar: 'weights', note: 'Keep the bar close to your legs the whole way.', list: [{ name: 'Normal', h: [4, 43], where: 'Just outside your knees.', palms: 'Palms face you.', more: 'Legs, bottom and back.', gl: ['ham', 'glute', 'back'] }] },
  };
  function gripView(id, n, fem) {
    const set = GRIPS[id], g = set.list[n] || set.list[0], kind = g.bar || set.bar, p = { ...pose('neck', 0), hand: g.h, hand2: g.h, hd: -90, e: g.h[1] < 6 ? 1 : -1 }, m = { front: 1, gl: g.gl, type: 'pilates' };
    const s = [p.hip[0], p.hip[1] - TORSO + 6], w = 13 * (fem ? .92 : 1), y = s[1] + g.h[1], x = w + g.h[0], at = (sd) => s[0] + sd * x, bar = (half, t = 3.4) => steel(s[0] - half, y, s[0] + half, y, t);
    const end = (sd, half) => `<rect x="${r1(s[0] + sd * half - 3)}" y="${r1(y - 15)}" width="6" height="30" rx="2" fill="#2b2d31" stroke="#8d9299" stroke-width=".6"/>`;
    const gear = { long: () => bar(48) + wire([s[0], y], [s[0], y > s[1] ? y + 14 : -28]), short: () => bar(15) + wire([s[0], y], [s[0], -28]), weights: () => bar(62) + end(1, 54) + end(-1, 54), v: () => dark(at(-1), y, s[0], y - 9, 3) + dark(at(1), y, s[0], y - 9, 3) + wire([s[0], y - 9], [s[0], y < s[1] ? -28 : y - 16]), rope: () => `<path d="M${fx([at(-1), y + 7])}L${fx([at(-1), y])}Q${fx([s[0], y - 24])} ${fx([at(1), y])}L${fx([at(1), y + 7])}" fill="none" stroke="#c9a877" stroke-width="3.2"/>` + wire([s[0], y - 12], [s[0], -28]),
      handles: () => [-1, 1].map((sd) => steel(at(sd) - 8, y, at(sd) + 8, y, 4)).join(''), upright: () => [-1, 1].map((sd) => steel(at(sd), y - 9, at(sd), y + 9, 4)).join(''), bells: () => bell(at(-1), y) + bell(at(1), y), hammer: () => [-1, 1].map((sd) => `<g transform="rotate(90 ${r1(at(sd))} ${r1(y)})">${bell(at(sd), y)}</g>`).join('') }[kind]();
    const spot = (sd) => `<circle cx="${r1(at(sd))}" cy="${r1(y)}" r="7.6" fill="#ffb300" opacity=".35"/><circle cx="${r1(at(sd))}" cy="${r1(y)}" r="7.6" fill="none" stroke="#ff7a00" stroke-width="2"/>`;
    return `<svg class="grip" viewBox="36 -30 128 ${g.h[1] > 25 ? 130 : 112}" role="img" aria-label="${g.name}. ${g.where} ${g.palms}">${DEFS}${draw(m, p, fem)}${gear}${spot(1)}${spot(-1)}</svg>`;
  }
  const muscles = (id) => M[id].gl.map((k) => MUSCLES[k]);
  /* Arrows. They follow the real path of whatever moves most, sit just beside it, and swap direction for the way back. */
  function points(id, time) {
    const m = M[id], p = pose(id, time), w = m.front ? 13 : 0, s = [p.hip[0] + TORSO * Math.cos(rad(p.t)), p.hip[1] + TORSO * Math.sin(rad(p.t))], A = m.lying, c = [Math.cos(rad(p.hd)), Math.sin(rad(p.hd))];
    const o = { hand: [s[0] + w + p.hand[0], s[1] + (w ? 6 : 0) + p.hand[1]], hand2: [s[0] - w + (w ? -1 : 1) * p.hand2[0], s[1] + (w ? 6 : 0) + p.hand2[1]], foot: w ? [p.hip[0] + p.foot[0] - 93, p.foot[1]] : p.foot, foot2: w ? [p.hip[0] - p.foot2[0] + 93, p.foot2[1]] : p.foot2, hip: p.hip, head: [s[0] + c[0] * 24, s[1] + c[1] * 24],
      mid: [(p.hip[0] + s[0]) / 2 - Math.sin(rad(p.t)) * p.c * .9, (p.hip[1] + s[1]) / 2 + Math.cos(rad(p.t)) * p.c * .9], toe: [p.foot[0] + p.tr[0] * 1.5, p.foot[1] + p.tr[1] * 1.5], body: [(p.hip[0] + s[0]) / 2, (p.hip[1] + s[1]) / 2] };
    if (A) for (const k in o) { const [x, y] = o[k]; o[k] = [A[0] * x + A[2] * y + A[4], A[1] * x + A[3] * y + A[5]]; }
    return o;
  }
  function arrow(pts, cls) {
    const n = pts.length, z = pts[n - 1], y = [...pts].reverse().find((q) => Math.hypot(q[0] - z[0], q[1] - z[1]) > 5) || pts[0], a = Math.atan2(z[1] - y[1], z[0] - y[0]), at = (r, d) => [z[0] + Math.cos(a + d) * r, z[1] + Math.sin(a + d) * r], line = `M${pts.map(fx).join('L')}`, tip = `M${fx(at(9, 0))}L${fx(at(7.5, 2.1))}L${fx(at(7.5, -2.1))}Z`;
    return `<g class="arrow ${cls}"><path class="edge" d="${line}"/><path class="edge" d="${tip}"/><path class="line" d="${line}"/><path class="tip" d="${tip}"/></g>`;
  }
  const keep = (p) => [Math.max(9, Math.min(191, p[0])), Math.max(-23, Math.min(144, p[1]))];
  const ring = (x, y, r, from = 200, sweep = 290, ry = r) => arrow(Array.from({ length: 24 }, (_, i) => { const a = rad(from + sweep * i / 23); return [x + Math.cos(a) * r, y + Math.sin(a) * ry]; }), 'on');
  const ahead = (x, y, l = 34) => arrow([0, 1, 2, 3, 4, 5].map((i) => [x + l * i / 5, y]), 'on');
  const LOOPS = { cycle: () => ring(118, 122, 27), cross: () => ring(100, 130, 30, 190, 160, 20), legcircles: () => ring(113, 62, 20, 200, 300, 8), swim: () => ahead(140, 62), walk: () => ahead(132, 46), run: () => ahead(134, 46), carry: () => ahead(132, 46), treadmill: () => ahead(20, 60) };
  function arrows(id) {
    const m = M[id]; if (m.loop) return LOOPS[id] ? LOOPS[id]() : '';
    const end = endOf(id), all = Array.from({ length: 21 }, (_, i) => points(id, end * i / 20)), size = (k) => Math.max(...all.map((o) => Math.hypot(o[k][0] - all[0][k][0], o[k][1] - all[0][k][1])));
    let use = m.mv; if (!use) { const r = ['hand', 'foot', 'hip', 'hand2', 'foot2'].map((k) => [k, size(k)]).sort((a, b) => b[1] - a[1]), top = r[0]; use = [top[0]]; const two = r.find(([k, d]) => d > 12 && d > top[1] * .5 && Math.hypot(all[0][k][0] - all[0][top[0]][0], all[0][k][1] - all[0][top[0]][1]) > 30); if (two) use.push(two[0]); if (top[1] < 5) return ''; }
    if (m.front && !m.lying && use[0] === 'hand') use = ['hand', 'hand2'];
    return use.map((k) => {
      let p = all.map((o) => o[k]); const a = p[0], z = p[20], d = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, u = [(z[0] - a[0]) / d, (z[1] - a[1]) / d], c = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2], b = all[10].body;
      let n = [-u[1], u[0]]; const turn = k === 'hip' ? [-1, -.2] : [c[0] - b[0], c[1] - b[1]]; if (n[0] * turn[0] + n[1] * turn[1] < 0) n = [-n[0], -n[1]];
      const off = k === 'hip' ? 20 : k === 'mid' ? 22 : 15, grow = Math.max(0, 20 - d) / 2;
      p = p.filter((q, i) => !i || i === 20 || Math.hypot(q[0] - a[0], q[1] - a[1]) > 1).map((q, i, l) => { const g = i === 0 ? -grow : i === l.length - 1 ? grow : 0; return keep([q[0] + n[0] * off + u[0] * g, q[1] + n[1] * off + u[1] * g]); });
      for (let r = 0; r < 14; r++) p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q));
      if (Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 16) p = [p[0], p[0].map((v, i) => v + u[i] * 17)];
      return arrow(p, 'go') + arrow([...p].reverse(), 'back');
    }).join('');
  }
  const svg = (id, fem, still) => { const m = M[id]; return `<svg class="move" viewBox="0 -32 200 188" role="img" aria-label="${m.name}, shown by a moving figure">${DEFS}<ellipse cx="100" cy="151" rx="92" ry="4" fill="#000" opacity=".10"/>${m.mat ? '<rect x="4" y="147.5" width="192" height="5" rx="2.5" fill="#7a5bb5"/><path d="M6 148.6h188" stroke="#b49be0" stroke-width="1.2"/>' : ''}<g class="body" stroke-linecap="round" stroke-linejoin="round">${body(id, still ? endOf(id) * (m.b === -1 || m.b === 1 ? .82 : 1) : 0, fem)}</g>${still ? '' : arrows(id)}</svg>`; };
  // What to show in the library, in order. The pool is only for people with a pool pass.
  const TYPES = { gym: ['Gym', { machine: 'Machines', weights: 'Free weights' }], pilates: ['Mat Pilates', { pilates: '' }], cardio: ['Cardio', { cardio: 'Cardio', pool: 'Pool' }], stretch: ['Stretches', { stretch: '' }] };
  // Ready-made sessions. Each line is an exercise and how much of it to do.
  const WORKOUTS = [
    { name: 'Morning wake-up', note: 'Loosen up before breakfast', ex: [['catcow', '8 slow reps'], ['hipflexor', '30 sec each side'], ['hamstring', '30 sec'], ['deepsquat', '30 sec'], ['squeeze', '10 slow reps']] },
    { name: 'Desk reset', note: 'Undo a day of sitting', ex: [['chintuck', '8 slow reps'], ['neck', '20 sec each side'], ['squeeze', '10 slow reps'], ['chest', '20 sec each side'], ['wrist', '20 sec each side'], ['hipflexor', '30 sec each side']] },
    { name: 'Mat Pilates', note: 'Gentle core and posture', ex: [['bridge', '8 slow reps'], ['hundred', '60 sec'], ['toetaps', '8 each side'], ['singleleg', '8 each side'], ['sidekick', '12 each side'], ['birddog', '6 each side'], ['swan', '6 slow reps'], ['spinestretch', '6 slow reps'], ['childpose', '40 sec']] },
    { name: 'First gym session', note: 'Machines only, easy to follow', ex: [['treadmill', '5 min'], ['legpress', '2 × 12'], ['chestpress', '2 × 12'], ['row', '2 × 12'], ['legcurl', '2 × 12'], ['pulldown', '2 × 12'], ['hamstring', '40 sec']] },
    { name: 'No equipment', note: 'At home or in a hotel', ex: [['walk', '2 min'], ['lunge', '2 × 8 each side'], ['bridge', '2 × 12'], ['plank', '2 × 20 sec'], ['calf', '2 × 12'], ['birddog', '6 each side'], ['childpose', '40 sec']] },
    { name: 'Wind-down stretch', note: 'Before bed', ex: [['childpose', '40 sec'], ['catcow', '8 slow reps'], ['kneechest', '30 sec each side'], ['hamstring', '40 sec'], ['quadstretch', '30 sec each side'], ['rotation', '6 each side'], ['neck', '20 sec each side']] },
  ];
  // Gentle, general sessions for one part of the body.
  const REHAB = [
    { name: 'Neck', note: 'Stiff from screens or sleep', ex: [['chintuck', '8 slow reps'], ['neck', '20 sec each side'], ['squeeze', '10 slow reps'], ['rotation', '6 each side']] },
    { name: 'Shoulder', note: 'Stiff or achy', ex: [['pendulum', '30 sec each side'], ['squeeze', '10 slow reps'], ['wallslide', '8 slow reps'], ['extrot', '2 × 10']] },
    { name: 'Upper back', note: 'Tight between the shoulder blades', ex: [['catcow', '8 slow reps'], ['rotation', '6 each side'], ['chest', '30 sec each side'], ['squeeze', '10 slow reps']] },
    { name: 'Lower back', note: 'Stiff or achy', ex: [['pelvictilt', '10 slow reps'], ['kneechest', '20 sec each side'], ['catcow', '8 slow reps'], ['bridge', '8 slow reps'], ['birddog', '5 each side'], ['childpose', '30 sec']] },
    { name: 'Hip', note: 'Tight from sitting', ex: [['hipflexor', '30 sec each side'], ['bridge', '2 × 10'], ['sidekick', '10 each side'], ['kneechest', '20 sec each side']] },
    { name: 'Knee', note: 'Stiff, or sore on stairs', ex: [['heelslide', '10 each side'], ['legraise', '8 each side'], ['bridge', '10 slow reps'], ['wallsit', '3 × 15 sec'], ['calf', '10 slow reps']] },
    { name: 'Ankle', note: 'Stiff, or weak after an old sprain', ex: [['anklepump', '20 reps'], ['calfstretch', '30 sec each side'], ['calf', '2 × 10'], ['balance', '20 sec each side']] },
  ];
  // Turns '2 × 12' or '45 sec each side' into timed steps with rests. About three and a half seconds is allowed for each rep.
  function amount(text) {
    const t = text.toLowerCase(), fast = t.match(/(\d+) min fast, (\d+) min easy/), sets = +(t.match(/^(\d+) ×/) || [0, 1])[1], body = t.replace(/^\d+ × /, ''), n = +(body.match(/\d+/) || [0])[0];
    if (fast) return { sets, sides: 1, secs: fast[1] * 60, rest: fast[2] * 60 };
    const secs = /^\d+ min/.test(body) ? n * 60 : /^\d+ sec/.test(body) ? n : /pumps/.test(body) ? 60 : /breaths$/.test(body) ? n * 6 : /^\d+ m\b/.test(body) ? 40 : Math.max(15, Math.round(n * (/slow/.test(body) ? 5 : 3.5)));
    return { sets, sides: /each side/.test(body) ? 2 : 1, secs, reps: /^\d+( slow)?( reps| each side|$)/.test(body) ? n : 0 };
  }
  /* Pace for counted reps: a firm effort, then a slow release on a count of three. */
  const PUSH = 2, RELEASE = 3.6, REP = PUSH + RELEASE, paced = (id, reps) => !!(reps && M[id] && !M[id].loop && M[id].b);
  // Where the figure should be, a given number of seconds into a step, so it moves with the count.
  function at(step, t) {
    if (step.kind !== 'work' || !paced(step.id, step.reps)) return t;
    const E = endOf(step.id), u = Math.max(0, t) % REP, first = M[step.id].b === 1 ? PUSH : RELEASE;
    return u < first ? E * u / first : E + E * (u - first) / (REP - first);
  }
  /* What the trainer says, and when. Gives [seconds, clip] for the whole session, so it can be one sound track. */
  const SAY = { push: 'legpress chestpress shoulderpress pushdown press seatpress incline bench', pull: 'row pulldown facepull onerow rower', stand: 'goblet squat rdl deadlift lunge', squeeze: 'squeeze', curl: 'curl legcurl' };
  const verb = (id) => Object.keys(SAY).find((k) => SAY[k].split(' ').includes(id)) || 'lift';
  function script(steps) {
    const out = []; let t = 0;
    steps.forEach((s, i) => {
      const say = (x, k) => out.push([Math.round((t + x) * 100) / 100, k]), count = (end) => ['three', 'two', 'one'].forEach((k, j) => say(end - 3 + j, k));
      if (s.kind === 'ready') { say(.3, 'ready'); say(2, 'n:' + s.id); count(s.secs); }
      else if (s.kind === 'rest') { if (s.text === 'Change sides') say(.2, 'sides'); else { say(.2, 'rest'); if (s.text === 'Next') { say(1.6, 'next'); say(3.1, 'n:' + s.id); } else if (s.secs > 20) say(s.secs - 6, 'ready'); if (s.secs > 10) count(s.secs); } }
      else if (paced(s.id, s.reps)) {
        const first = M[s.id].b === 1, back = ['push', 'pull', 'squeeze'].includes(verb(s.id)) && !['bench', 'press', 'seatpress', 'shoulderpress', 'incline'].includes(s.id) ? 'release' : 'down';
        for (let r = 0; r < s.reps; r++) { const a = r * REP, p = a + (first ? 0 : RELEASE), b = a + (first ? PUSH : 0); say(p + .05, verb(s.id)); say(b + .05, back); say(b + 1.45, 'three'); say(b + 2.2, 'two'); say(b + 2.95, 'one'); if (r === s.reps - 1 && r) say(p + .9, 'last'); }
      } else { say(.1, M[s.id].loop || s.reps ? 'go' : 'hold'); if (s.secs >= 14) say(s.secs * .22, 'breathe'); if (s.secs >= 20) say(s.secs / 2, 'half'); if (s.secs >= 45) say(s.secs - 11, 'ten'); count(s.secs); }
      t += s.secs; if (i === steps.length - 1) say(.3, 'done');
    });
    return out.sort((a, b) => a[0] - b[0]);
  }
  function session(ex) {
    const out = [{ kind: 'ready', id: ex[0].id, name: ex[0].name, secs: 10 }];
    ex.forEach(({ id, name, sets }, i) => {
      const a = amount(sets), lift = /machine|weights/.test(M[id] ? M[id].type : ''), rest = a.rest || (lift ? 45 : 12);
      for (let s = 1; s <= a.sets; s++) {
        for (let side = 1; side <= a.sides; side++) { if (side > 1) out.push({ kind: 'rest', id, name, secs: 5, text: 'Change sides' }); out.push({ kind: 'work', id, name, n: i + 1, secs: paced(id, a.reps) ? Math.ceil(a.reps * REP) : a.secs, reps: a.reps, set: s, sets: a.sets, side: a.sides > 1 ? side : 0 }); }
        const last = s === a.sets; if (!last) out.push({ kind: 'rest', id, name, secs: rest, text: 'Rest' }); else if (ex[i + 1]) out.push({ kind: 'rest', id: ex[i + 1].id, name: ex[i + 1].name, secs: lift ? 45 : 12, text: 'Next' });
      }
    });
    return out;
  }
  const length = (ex) => Math.round(session(ex).reduce((n, x) => n + x.secs, 0) / 60);
  const of = (type) => Object.keys(M).filter((id) => M[id].type === type);
  const api = { M, GRIPS, gripView, script, at, paced, effort, PEAK, MUSCLES, muscles, muscleMap, NAMES, TYPES, WORKOUTS, REHAB, amount, session, length, arrows, points, endOf, ids, of, has: (name) => name in NAMES, svg, frame: body, breath, pose, joint };
  if (typeof module !== 'undefined') module.exports = api; else root.Moves = api;
})(this);
