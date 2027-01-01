# Opal
Private planner for two people. It runs in the browser on phones and computers, behind Google sign-in.

- `plan.js`: weekly schedule, workouts, suggested weights, side hustle plans and calendar export
- `meals.js`, `moves.js`: meals and groceries, exercises and guided sessions
- `app.js`: screens. `cloud.js`: everything that needs the server, such as syncing, Opal, the passcode, Planning and the partner page
- `server/`: PHP for Hostinger. Copy `server/config.sample.php` to a `lifestyle` folder beside `public_html`, name it `config.php` and fill it in there. Never commit real keys or emails

Everyday and private requests go to Groq. Only questions marked "Search the web" go to Google Gemini. Body readings, location and voice messages go to neither.

Tests: `node plan.test.js` and `php server/lib.test.php`
