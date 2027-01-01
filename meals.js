// Meal plan for two, and the grocery list it adds up to. Foods to leave out are tagged on each ingredient, never on the meal.
(function (root) {
  const V = 'Fruit and veg', M = 'Meat and fish', F = 'Fridge', C = 'Cupboard';
  const ING = {
    berries: ['Berries', 'g', V], banana: ['Bananas', '', V], spinach: ['Spinach', 'g', V], capsicum: ['Capsicum', '', V], avocado: ['Avocado', '', V], tomato: ['Tomatoes', '', V],
    broccoli: ['Broccoli', 'head', V], cucumber: ['Cucumber', '', V], leaves: ['Salad leaves', 'g', V], carrot: ['Carrots', '', V], onion: ['Onions', '', V], pumpkin: ['Pumpkin', 'g', V],
    potato: ['Potatoes', 'g', V], sweetpotato: ['Sweet potatoes', 'g', V], beans: ['Green beans', 'g', V], lemon: ['Lemon', '', V], zucchini: ['Zucchini', '', V],
    chicken: ['Chicken breast', 'g', M, ['meat']], thighs: ['Chicken thighs', 'g', M, ['meat']], mince: ['Lean beef mince', 'g', M, ['meat', 'beef']], steak: ['Rump steak', 'g', M, ['meat', 'beef']], salmon: ['Salmon fillets', '', M, ['fish']],
    yoghurt: ['Plain Greek yoghurt', 'g', F, ['dairy']], milk: ['Milk', 'ml', F, ['dairy']], feta: ['Feta', 'g', F, ['dairy']], eggs: ['Eggs', '', F, ['egg']], tofu: ['Firm tofu', 'g', F, ['soy']],
    oats: ['Rolled oats', 'g', C, ['gluten']], bread: ['Wholegrain bread', 'slices', C, ['gluten']], pasta: ['Wholemeal pasta', 'g', C, ['gluten']], rice: ['Brown rice', 'g', C], tortillas: ['Corn tortillas', '', C], peanut: ['Peanut butter', 'g', C, ['nuts']],
    tuna: ['Tuna', 'tins', C, ['fish']], lentils: ['Lentils', 'tins', C], chickpeas: ['Chickpeas', 'tins', C], kidney: ['Kidney beans', 'tins', C], white: ['White beans', 'tins', C], black: ['Black beans', 'tins', C],
    chopped: ['Chopped tomatoes', 'tins', C], coconut: ['Light coconut milk', 'tins', C, ['nuts']], soysauce: ['Soy sauce', 'ml', C, ['soy', 'gluten']],
  };
  const LEAVE_OUT = { meat: 'All meat', beef: 'Beef', fish: 'Fish', dairy: 'Dairy', egg: 'Eggs', gluten: 'Gluten', nuts: 'Nuts', soy: 'Soy' };
  const meal = (slot, name, min, ing, steps) => ({ slot, name, min, ing, steps });
  // Amounts feed two people.
  const MEALS = {
    b1: meal('b', 'Greek yoghurt, berries and oats', 5, { yoghurt: 400, berries: 200, oats: 80 }, ['Split the yoghurt between two bowls.', 'Top with berries and oats.']),
    b2: meal('b', 'Eggs and spinach on toast', 10, { eggs: 4, bread: 4, spinach: 60 }, ['Toast the bread.', 'Soften the spinach in a pan, then cook the eggs how you like them.', 'Pile onto the toast.']),
    b3: meal('b', 'Banana and peanut butter porridge', 10, { oats: 100, milk: 500, banana: 2, peanut: 40 }, ['Simmer the oats in the milk for 5 minutes, stirring.', 'Top with sliced banana and a spoon of peanut butter.']),
    b4: meal('b', 'Tofu scramble tacos', 15, { tofu: 300, capsicum: 1, spinach: 60, tortillas: 4 }, ['Fry the sliced capsicum for 4 minutes.', 'Crumble in the tofu and cook for 5 minutes, then stir through the spinach.', 'Spoon into warm tortillas.']),
    b5: meal('b', 'Black bean and avocado tacos', 10, { black: 1, avocado: 1, tomato: 1, tortillas: 4 }, ['Warm the drained beans in a pan.', 'Spoon into warm tortillas with avocado and tomato.']),
    l1: meal('l', 'Chicken, rice and broccoli box', 30, { chicken: 300, rice: 150, broccoli: 1 }, ['Cook the rice.', 'Fry or bake the chicken until there is no pink in the middle. Steam the broccoli for 4 minutes.', 'Split into two boxes. Keep in the fridge for up to 3 days.']),
    l2: meal('l', 'Tuna and white bean salad', 10, { tuna: 2, white: 1, cucumber: 1, tomato: 2, leaves: 120 }, ['Drain the tuna and beans.', 'Toss with chopped cucumber, tomato and the leaves. Dress with oil and vinegar.']),
    l3: meal('l', 'Lentil and tomato soup with toast', 30, { lentils: 2, carrot: 2, onion: 1, chopped: 1, bread: 2 }, ['Soften the chopped onion and carrot for 8 minutes.', 'Add the lentils, tomatoes and a tin of water. Simmer for 15 minutes.', 'Serve with toast.']),
    l4: meal('l', 'Chickpea, pumpkin and rice bowl', 40, { chickpeas: 1, pumpkin: 500, rice: 150, spinach: 60 }, ['Roast the cubed pumpkin and chickpeas at 200°C for 30 minutes.', 'Cook the rice.', 'Serve together over the spinach.']),
    d1: meal('d', 'Chicken and vegetable stir-fry', 25, { chicken: 300, capsicum: 1, broccoli: 1, carrot: 1, rice: 150, soysauce: 30 }, ['Cook the rice. Slice everything thinly.', 'Fry the chicken until cooked through, then set aside.', 'Fry the vegetables for 4 minutes, then toss with the chicken and soy sauce.']),
    d2: meal('d', 'Baked salmon, potatoes and beans', 40, { salmon: 2, potato: 500, beans: 200, lemon: 1 }, ['Roast the chopped potatoes at 200°C for 20 minutes.', 'Add the salmon and bake for 12 to 15 minutes, until it flakes.', 'Steam the beans and serve with lemon.']),
    d3: meal('d', 'Beef and bean chilli', 35, { mince: 300, kidney: 1, chopped: 1, onion: 1, capsicum: 1, rice: 150 }, ['Brown the mince with the chopped onion and capsicum.', 'Add the beans, tomatoes and chilli powder. Simmer for 20 minutes.', 'Serve with rice.']),
    d4: meal('d', 'Roast chicken and tray vegetables', 50, { thighs: 500, pumpkin: 400, onion: 1, zucchini: 2 }, ['Put everything on one tray with oil, salt and dried herbs.', 'Roast at 200°C for 40 minutes, until the juices run clear.']),
    d5: meal('d', 'Tofu and green bean curry', 30, { tofu: 400, coconut: 1, beans: 200, capsicum: 1, rice: 150 }, ['Cook the rice. Brown the cubed tofu.', 'Add curry powder, coconut milk and the vegetables. Simmer for 10 minutes.']),
    d6: meal('d', 'Steak, sweet potato and salad', 35, { steak: 300, sweetpotato: 500, leaves: 120, tomato: 2 }, ['Roast sweet potato wedges at 200°C for 30 minutes.', 'Fry the steak 3 to 4 minutes a side, then rest it for 5.', 'Serve with the salad.']),
    d7: meal('d', 'Chickpea and spinach curry', 25, { chickpeas: 2, chopped: 1, spinach: 120, onion: 1, rice: 150 }, ['Cook the rice. Soften the chopped onion.', 'Add curry powder, chickpeas and tomatoes. Simmer for 12 minutes.', 'Stir through the spinach.']),
    d8: meal('d', 'Feta omelette and salad', 15, { eggs: 6, feta: 80, tomato: 2, leaves: 120, bread: 2 }, ['Beat the eggs and cook gently in a wide pan.', 'Crumble over the feta and fold.', 'Serve with salad and toast.']),
    d9: meal('d', 'Tuna and tomato pasta', 20, { pasta: 200, tuna: 2, chopped: 1, spinach: 60 }, ['Cook the pasta.', 'Simmer the tomatoes for 8 minutes, then stir in the tuna and spinach.', 'Toss with the pasta.']),
  };
  const SLOTS = { b: 'Breakfast', l: 'Lunch', d: 'Dinner' };
  // Monday first.
  const PLAN = { b: ['b1', 'b3', 'b1', 'b3', 'b1', 'b2', 'b2'], l: ['l1', 'l1', 'l3', 'l3', 'l2', 'l4', 'l2'], d: ['d3', 'd1', 'd2', 'd7', 'd9', 'd6', 'd4'] };
  const allowed = (slot, out) => Object.keys(MEALS).filter((k) => MEALS[k].slot === slot && !Object.keys(MEALS[k].ing).some((i) => (ING[i][3] || []).some((t) => out.includes(t))));
  function pick(slot, day, chosen, out) {
    const ok = allowed(slot, out);
    return ok.includes(chosen) ? chosen : ok.includes(PLAN[slot][day]) ? PLAN[slot][day] : ok[day % ok.length];
  }
  function swap(slot, now, out) { const ok = allowed(slot, out); return ok[(ok.indexOf(now) + 1) % ok.length]; }
  // chosen(day, slot) gives a swapped meal, or nothing.
  function groceries(chosen, out) {
    const sum = {};
    for (let d = 0; d < 7; d++) for (const s in SLOTS) for (const [i, n] of Object.entries(MEALS[pick(s, d, chosen(d, s), out)].ing)) sum[i] = (sum[i] || 0) + n;
    return [V, M, F, C].map((name) => ({ name, items: Object.keys(ING).filter((i) => sum[i] && ING[i][2] === name).map((i) => ({ id: i, name: ING[i][0], amount: amount(i, sum[i]) })) })).filter((s) => s.items.length);
  }
  function amount(i, n) {
    const u = ING[i][1];
    if (u === 'g' || u === 'ml') return n >= 1000 ? +(n / 1000).toFixed(1) + (u === 'g' ? ' kg' : ' L') : `${n} ${u}`;
    return u ? `${n} ${n === 1 ? u.replace(/s$/, '') : u === 'head' ? 'heads' : u}` : String(n);
  }
  const api = { ING, MEALS, SLOTS, PLAN, LEAVE_OUT, allowed, pick, swap, groceries, amount };
  if (typeof module !== 'undefined') module.exports = api; else root.Meals = api;
})(this);
