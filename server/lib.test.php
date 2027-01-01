<?php
// Run with: php server/lib.test.php. Uses a throwaway in-memory database and a pretend Google and AI.
declare(strict_types=1);
if (PHP_SAPI !== 'cli' && !defined('LIFESTYLE_TEST')) exit;
require_once __DIR__ . '/lib.php';
$cfg = ['url' => 'https://x.test', 'people' => ['VZI' => 'One@gmail.com', 'YSM' => 'two@gmail.com'], 'db' => 'sqlite::memory:',
    'google_client_id' => 'cid', 'google_client_secret' => 'sec', 'ai_url' => 'https://ai.test', 'ai_model' => 'm', 'ai_key' => 'k', 'app' => dirname(__DIR__)];
$n = 0; $claims = []; $calls = []; $nonce = '';
function ok(bool $x, string $what): void { global $n; $n++; if (!$x) { echo "FAILED: $what\n"; exit(1); } }
$http = function (string $m, string $u, array $h = [], ?string $b = null) use (&$claims, &$calls, &$nonce) {
    $calls[] = [$m, $u, $h, $b];
    if (str_contains($u, '/token')) return [200, json_encode(['access_token' => 'at', 'refresh_token' => 'rt', 'expires_in' => 3600, 'scope' => 'openid https://www.googleapis.com/auth/drive.file',
        'id_token' => 'h.' . b64(json_encode($claims + ['iss' => 'https://accounts.google.com', 'aud' => 'cid', 'exp' => time() + 99, 'nonce' => $nonce, 'email_verified' => true])) . '.s'])];
    if (str_contains($u, '/audio/')) return [200, '{"text":" add milk "}'];
    if (str_contains($u, 'generativelanguage')) return [200, json_encode(['candidates' => [['content' => ['parts' => [['text' => 'hmm', 'thought' => true], ['text' => "# Beach trip\n## To-dos\n- Book"]]], 'groundingMetadata' => ['webSearchQueries' => ['a', 'b', 'c'], 'searchEntryPoint' => ['renderedContent' => '<div>chips</div>'], 'groundingChunks' => [['web' => ['uri' => 'https://a.test/x', 'title' => 'A']], ['web' => ['uri' => 'javascript:bad', 'title' => 'B']]]]]]])];
    if ($u === 'https://ai.test' && str_contains((string) $b, 'planning reports')) return [200, json_encode(['choices' => [['message' => ['content' => "# Beach trip\n## In short\nGo in June.\n## To-dos\n- Book"]]]])];
    if ($u === 'https://ai.test') return [200, json_encode(['choices' => [['message' => ['content' => '{"reply":"Hi","actions":[{"type":"add_task","text":"Milk"},"bad"]}']]]])];
    if ($m === 'POST') return [200, '{"id":"fold"}'];
    return [200, json_encode(['files' => [['id' => 'file123456789', 'name' => 'p.png', 'mimeType' => 'image/png', 'size' => '5', 'createdTime' => 't', 'appProperties' => ['who' => 'YSM']]]])];
};
$ask = function (string $m, string $p, array $o = []) use (&$cfg, $http) { return handle($o + ['method' => $m, 'path' => $p, 'query' => [], 'cookies' => [], 'origin' => '', 'app' => '1', 'body' => '', 'file' => null], $cfg, $http); };
$head = fn(array $r, string $name) => implode("\n", array_filter($r[1], fn($h) => stripos($h, $name) === 0));
$pick = function (array $r, string $c) use ($head) { preg_match("/__Host-$c=([^;]+)/", $head($r, 'Set-Cookie'), $x) || preg_match("/__Host-$c=([^;]+)/", implode("\n", $r[1]), $x); return $x[1] ?? ''; };
$login = function (array $who, string $start = '/auth/start', array $ck = []) use ($ask, $head, $pick, &$claims, &$nonce) {
    $a = $ask('GET', $start, ['cookies' => $ck]); parse_str((string) parse_url(substr($head($a, 'Location'), 10), PHP_URL_QUERY), $q); $nonce = $q['nonce'] ?? ''; $claims = $who;
    return $ask('GET', '/auth/callback', ['cookies' => $ck + ['__Host-flow' => $pick($a, 'flow')], 'query' => ['state' => $q['state'] ?? '', 'code' => 'c']]);
};

// Strangers see nothing but the sign-in page.
foreach (['/', '/index.html', '/app.js', '/plan.js', '/cloud.js', '/sw.js', '/server/lib.php', '/server/index.php', '/config.php', '/.git/config', '/README.md', '/auth/drive', '/../lifestyle/config.php'] as $p) { $r = $ask('GET', $p); ok($r[0] === 302 && $r[2] === '', "stranger blocked from $p"); }
foreach ([['GET', '/api/state'], ['PUT', '/api/state'], ['POST', '/api/ai']] as [$m, $p]) ok($ask($m, $p)[0] === 401, "stranger blocked from $m $p");
ok(!str_contains($ask('GET', '/login')[2], 'gmail'), 'login page names nobody');
// Only the two emails get in, and every check on Google's answer matters.
ok($login(['email' => 'three@gmail.com'])[0] === 403, 'third email refused');
ok($login(['email' => 'one@gmail.com.evil.com'])[0] === 403, 'lookalike refused');
ok($login(['email' => ''])[0] === 403, 'empty email refused');
foreach ([['email_verified' => false], ['aud' => 'other'], ['iss' => 'evil'], ['exp' => 1], ['nonce' => 'x']] as $bad) { $r = $login($bad + ['email' => 'one@gmail.com']); ok($r[0] === 400 && $pick($r, 'session') === '', 'refused: ' . key($bad)); }
ok($ask('GET', '/auth/callback', ['query' => ['state' => 'x', 'code' => 'c']])[0] === 400, 'no flow cookie refused');
$r = $login(['email' => 'ONE@gmail.com']); $one = ['__Host-session' => $pick($r, 'session')]; ok($r[0] === 302 && $one['__Host-session'] !== '', 'first email gets in');
ok(str_contains($head($r, 'Set-Cookie') . implode("\n", $r[1]), 'HttpOnly; SameSite=Lax'), 'cookie is locked down');
$two = ['__Host-session' => $pick($login(['email' => 'two@gmail.com']), 'session')];
ok(str_contains($ask('GET', '/', ['cookies' => $one])[2], 'data-who="VZI"') && str_contains($ask('GET', '/', ['cookies' => $two])[2], 'data-who="YSM"'), 'each email opens its own profile');
// Forged, altered or swapped cookies fail.
[$p, $sig] = explode('.', $one['__Host-session']);
ok($ask('GET', '/', ['cookies' => ['__Host-session' => b64('{"email":"one@gmail.com","exp":9999999999}') . ".$sig"]])[0] === 302, 'forged cookie');
ok($ask('GET', '/', ['cookies' => ['__Host-session' => seal($cfg, 'flow', ['email' => 'one@gmail.com'], 99)]])[0] === 302, 'cookie of another kind');
ok($ask('GET', '/', ['cookies' => ['__Host-session' => seal($cfg, 'session', ['email' => 'one@gmail.com'], -1)]])[0] === 302, 'expired cookie');
$keep = $cfg['people']; $cfg['people'] = ['VZI' => 'new@gmail.com']; ok($ask('GET', '/', ['cookies' => $one])[0] === 302, 'removed email loses access at once'); $cfg['people'] = $keep;
// Saving.
$st = fn($rev, $t) => json_encode(['rev' => $rev, 'state' => ['settings' => ['a' => 1], 'tasks' => [], 'weights' => (object) [], 't' => $t]]);
ok(json_decode($ask('GET', '/api/state', ['cookies' => $one])[2], true)['rev'] === 0, 'starts empty');
ok($ask('PUT', '/api/state', ['cookies' => $one, 'body' => $st(0, 'é')])[0] === 200, 'saves');
$r = $ask('PUT', '/api/state', ['cookies' => $one, 'body' => $st(0, 'old')]); ok($r[0] === 409 && str_contains($r[2], 'é'), 'older copy cannot overwrite newer');
ok(str_contains($ask('GET', '/api/state', ['cookies' => $one])[2], '"weights":{}'), 'empty lists keep their shape');
ok(json_decode($ask('GET', '/api/state', ['cookies' => $two])[2], true)['state'] === null, 'people do not see each other\'s plan');
ok($ask('PUT', '/api/state', ['cookies' => $one, 'body' => $st(1, 'x'), 'app' => ''])[0] === 403 && $ask('PUT', '/api/state', ['cookies' => $one, 'body' => $st(1, 'x'), 'origin' => 'https://evil.test'])[0] === 403, 'other websites cannot save');
ok($ask('PUT', '/api/state', ['cookies' => $one, 'body' => '{"rev":1,"state":[]}'])[0] === 400, 'bad data refused');
// Shared to-do list: private tasks never leave their owner.
$tasks = [['id' => 'a', 'text' => 'Shared one', 'private' => false, 'due' => '2027-02-01', 'done' => false], ['id' => 'b', 'text' => 'SECRET ticked', 'private' => true], ['id' => 'c', 'text' => 'SECRET old task'], ['id' => 'd', 'text' => 'SECRET odd', 'private' => 0],
    ['id' => 'e', 'text' => 'SECRET odd too', 'private' => 'false'], ['id' => 'f', 'text' => 'SECRET deleted', 'private' => false, 'gone' => true]];
ok($ask('PUT', '/api/state', ['cookies' => $one, 'body' => json_encode(['rev' => 1, 'state' => ['settings' => ['a' => 1], 'tasks' => $tasks, 'kpis' => ['SECRET kpi']]])])[0] === 200, 'tasks saved');
$r = $ask('GET', '/api/shared', ['cookies' => $two]); $l = json_decode($r[2], true)['tasks'];
ok(count($l) === 1 && $l[0] === ['who' => 'VZI', 'id' => 'a', 'text' => 'Shared one', 'done' => false, 'due' => '2027-02-01'], 'shared task shows to the other person');
ok(!str_contains($r[2], 'SECRET'), 'private, unclear and deleted tasks are never sent');
ok(json_decode($ask('GET', '/api/shared', ['cookies' => $one])[2], true)['tasks'] === [], 'your own tasks are not sent back as theirs');
ok($ask('GET', '/api/shared')[0] === 401, 'stranger blocked from the shared list');
// Meals and groceries are shared, and two people can change them at once.
$hm = fn($ck, $set) => $ask('POST', '/api/home', ['cookies' => $ck, 'body' => json_encode(['set' => $set])]);
ok($ask('GET', '/api/home')[0] === 401 && $ask('GET', '/api/home', ['cookies' => $one])[2] === '{"vals":{}}', 'groceries start empty and need sign-in');
$wk = date('Y-m-d'); $hm($one, ["g:$wk:milk" => true, 'x:1' => 'Dog food', 'g:2020-01-06:old' => true]); $r = json_decode($hm($two, ["g:$wk:eggs" => true, 'x:1' => null])[2], true)['vals'];
ok($r === ["g:$wk:milk" => true, "g:$wk:eggs" => true], 'both ticks kept, removed item gone, old weeks cleared');
ok($hm($one, ['<b>' => true])[0] === 400 && $hm($one, ['x:2' => ['a']])[0] === 400 && $hm($one, ['x:2' => str_repeat('a', 201)])[0] === 400, 'bad grocery data refused');
// Files and Google Drive are gone, so nothing can be uploaded to a cloud folder.
foreach ([['GET', '/api/files'], ['POST', '/api/files'], ['GET', '/auth/drive']] as [$m, $p]) ok($ask($m, $p, ['cookies' => $one])[0] === 404, "gone: $m $p");
$a = $ask('GET', '/auth/start'); ok(!str_contains(implode($a[1]), 'drive'), 'sign-in asks Google for the email only');
// AI.
$r = json_decode($ask('POST', '/api/ai', ['cookies' => $one, 'body' => '{"text":"add milk"}'])[2], true); ok($r['reply'] === 'Hi' && count($r['actions']) === 1, 'AI answer is tidied');
for ($i = 0; $i < 5; $i++) $ask('POST', '/api/ai', ['cookies' => $one, 'body' => '{"text":"x"}']);
ok($ask('POST', '/api/ai', ['cookies' => $one, 'body' => '{"text":"x"}'])[0] === 429, 'AI use is limited');
// Voice and Planning.
$t = tempnam(sys_get_temp_dir(), 'ls'); file_put_contents($t, 'hello');
$wav = tempnam(sys_get_temp_dir(), 'ls'); file_put_contents($wav, 'RIFF' . pack('V', 40) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, 1, 8000, 8000, 1, 8) . 'data' . pack('V', 4) . 'abcd');
$r = $ask('POST', '/api/hear', ['cookies' => $one, 'file' => ['name' => 'v', 'size' => 48, 'path' => $wav]]); ok($r[0] === 200 && json_decode($r[2], true)['text'] === 'add milk', 'voice becomes text');
ok($ask('POST', '/api/hear', ['cookies' => $one, 'file' => ['name' => 'v', 'size' => 5, 'path' => $t]])[0] === 415, 'only recordings are sent on');
foreach ([['POST', '/api/hear'], ['GET', '/api/plans'], ['POST', '/api/plans'], ['DELETE', '/api/plans/0123456789abcdef']] as [$m, $p]) ok($ask($m, $p)[0] === 401, "stranger blocked from $m $p");
ok($ask('POST', '/api/plans', ['cookies' => $one, 'app' => '', 'body' => '{"text":"x"}'])[0] === 403, 'other sites cannot ask for reports');
$plan = fn(string $mode, array $ck) => $ask('POST', '/api/plans', ['cookies' => $ck, 'body' => json_encode(['text' => 'beach', 'mode' => $mode])]);
ok($plan('web', $one)[0] === 409, 'no web research without a key');
$cfg['web_key'] = 'gk';
$a = json_decode($plan('private', $one)[2], true); ok($a['title'] === 'Beach trip' && $a['private'] === true && end($calls)[1] === 'https://ai.test', 'private question never goes to Google');
ok(json_decode($ask('GET', '/api/plans', ['cookies' => $two])[2], true)['plans'] === [] && $ask('GET', "/api/plans/$a[id]", ['cookies' => $two])[0] === 404, 'private report hidden from the other person');
$w = json_decode($plan('web', $two)[2], true); ok(str_contains(end($calls)[1], 'gemini') && str_contains(end($calls)[3], '"google_search":{}') && !str_contains(end($calls)[1], 'gk') && !str_contains($w['report'], 'hmm'), 'web research uses Gemini and keeps the key out of the address');
ok(web_count($cfg) === 3, 'every search Google ran is counted');
$was = get($cfg, 'websearch'); put($cfg, 'websearch', ['n' => 4000] + $was); db($cfg)->exec("DELETE FROM lifestyle WHERE name LIKE 'ai-%'"); $n0 = count($calls);
$lst = json_decode($ask('GET', '/api/plans', ['cookies' => $two])[2], true); ok($plan('web', $two)[0] === 429 && count($calls) === $n0 && $lst['search'] === false && $lst['full'] === true, 'web research stops at 4,000 without asking Google');
put($cfg, 'websearch', ['month' => '2020-01', 'n' => 4900]); ok(web_count($cfg) === 0, 'a new month starts from zero');
ok(count($w['sources']) === 1 && $w['suggest'] === '<div>chips</div>', 'only web links count as sources');
ok($ask('GET', "/api/plans/$w[id]", ['cookies' => $one])[0] === 404 && !str_contains($ask('GET', "/api/plans/$w[id]", ['cookies' => $two])[2], 'a.test'), 'web report only for the person who asked, links not saved');
$late = get($cfg, 'plans'); foreach ($late as &$x) if ($x['id'] === $w['id']) $x['at'] = '2020-01-01'; unset($x); put($cfg, 'plans', $late); $ask('GET', '/api/plans', ['cookies' => $one]);
ok(get($cfg, "plan:$w[id]") === null && count(get($cfg, 'plans')) === 1, 'old web reports are deleted');
$s = json_decode($plan('shared', $one)[2], true); ok(end($calls)[1] === 'https://ai.test', 'shared report stays with Groq');
ok($ask('GET', "/api/plans/$s[id]", ['cookies' => $two])[0] === 200 && $ask('DELETE', "/api/plans/$s[id]", ['cookies' => $two])[0] === 403, 'shared report can be read, not deleted, by the other person');
ok($ask('DELETE', "/api/plans/$s[id]", ['cookies' => $one])[0] === 200 && $ask('GET', "/api/plans/$s[id]", ['cookies' => $one])[0] === 404, 'owner deletes a report');
ok($ask('POST', '/api/plans', ['cookies' => $one, 'body' => '{"text":"x"}'])[0] === 429, 'reports are limited');
$r = $ask('POST', '/logout', ['cookies' => $one]); ok(str_contains(implode("\n", $r[1]), '__Host-session=; Path=/; Max-Age=0'), 'sign out');
// Giving the other person a task.
$give = fn(array $b, array $ck) => $ask('POST', '/api/assign', ['cookies' => $ck, 'body' => json_encode($b)]);
ok($give(['to' => 'YSM', 'text' => 'x'], [])[0] === 401 && $give(['to' => 'VZI', 'text' => 'x'], $one)[0] === 400 && $give(['to' => 'Bob', 'text' => 'x'], $one)[0] === 400 && $give(['to' => 'YSM', 'text' => ' '], $one)[0] === 400, 'bad tasks refused');
put($cfg, 'state:YSM', ['rev' => 1, 'state' => ['settings' => ['a' => 1], 'tasks' => [], 'done' => (object) []]]);
ok($give(['to' => 'YSM', 'text' => 'Call the plumber', 'due' => '2027-02-03'], $one)[0] === 200, 'task given');
$g = get($cfg, 'state:YSM'); ok($g['rev'] === 2 && $g['state']['tasks'][0]['from'] === 'VZI' && $g['state']['tasks'][0]['private'] === false && $g['state']['tasks'][0]['due'] === '2027-02-03', 'task lands in their own list');
ok((array_column(json_decode($ask('GET', '/api/shared', ['cookies' => $one])[2], true)['tasks'], 'from')) === ['VZI'], 'the giver can follow it in Shared');
// The partner page: location only while its owner has it on, and voice messages.
foreach ([['GET', '/api/us'], ['POST', '/api/us/place'], ['POST', '/api/us/key'], ['DELETE', '/api/us/key'], ['GET', '/clips/legpress.mp4'], ['POST', '/api/us/talk'], ['GET', '/api/us/talk/0123456789abcdef']] as [$m, $p]) ok(in_array($ask($m, $p)[0], [401, 302], true), "stranger blocked from $m $p");
$uj = fn(array $ck) => json_decode($ask('GET', '/api/us', ['cookies' => $ck])[2], true); $pl = fn(array $b, array $ck) => $ask('POST', '/api/us/place', ['cookies' => $ck, 'body' => json_encode($b)])[0]; $spot = ['lat' => -33.868812, 'lng' => 151.209345, 'near' => 12.4];
ok($uj($one)['on'] === false && $pl($spot, $one) === 403 && $uj($two)['place'] === null, 'location is off until switched on');
ok($pl(['on' => true], $one) === 200 && $pl($spot, $one) === 200 && $uj($two)['place']['lat'] === -33.86881 && $pl(['lat' => 'x', 'lng' => 1], $one) === 400 && $pl(['lat' => 95, 'lng' => 1], $one) === 400, 'partner sees it while it is on');
ok($pl(['on' => false], $one) === 200 && $uj($two)['place'] === null && $uj($two)['otherOn'] === false && !str_contains((string) get_raw($cfg, 'place:VZI'), '33.8'), 'switching off deletes it');
ok($pl(['on' => true], $one) === 200 && $uj($two)['place'] === null, 'switching on again shows nothing old'); $pl(['on' => false], $one);
$box = base64_encode(random_bytes(60)); $nk = ['kid' => 'abcdef0123456789', 'salt' => base64_encode(random_bytes(16)), 'check' => base64_encode(random_bytes(32))];
$key = fn(array $b, array $ck) => $ask('POST', '/api/us/key', ['cookies' => $ck, 'body' => json_encode($b)])[0];
ok($uj($one)['key'] === null && $ask('POST', '/api/us/chat', ['cookies' => $one, 'body' => json_encode(['box' => $box, 'kid' => $nk['kid']])])[0] === 403, 'no chat before a passphrase is set');
ok($key(['kid' => 'x'] + $nk, $one) === 400 && $key($nk, $one) === 200 && $key($nk, $two) === 403 && $uj($two)['key'] === $nk, 'one shared key, set once');
$sound = fn(int $size, string $kid, array $ck) => $ask('POST', '/api/us/talk', ['cookies' => $ck, 'query' => ['kid' => $kid], 'file' => ['name' => 'v', 'size' => $size, 'path' => $wav]])[0];
ok($sound(2000000, $nk['kid'], $one) === 413 && $sound(48, '0000000000000000', $one) === 403, 'only short recordings with the right key');
ok($sound(48, $nk['kid'], $one) === 200, 'voice message sent'); $v = $uj($two)['talks'][0];
ok($ask('GET', "/api/us/talk/$v[id]", ['cookies' => $one])[2] === file_get_contents($wav) && $uj($one)['talks'][0]['heard'] === false, 'playing your own does not mark it heard');
$r = $ask('GET', "/api/us/talk/$v[id]", ['cookies' => $two]); ok($r[0] === 200 && str_contains($head($r, 'Content-Type'), 'octet-stream') && $uj($one)['talks'][0]['heard'] === true, 'partner hears it');
ok($ask('DELETE', "/api/us/talk/$v[id]", ['cookies' => $one])[0] === 200 && $uj($two)['talks'] === [] && get_raw($cfg, "talk:$v[id]") === null, 'message deleted for both');
// Typed messages.
$say = fn(string $t, array $ck, string $kid = 'abcdef0123456789') => $ask('POST', '/api/us/chat', ['cookies' => $ck, 'body' => json_encode(['box' => $t, 'kid' => $kid])]);
ok($say($box, [])[0] === 401 && $ask('GET', '/api/us/chat')[0] === 401 && $say($box, $one, 'ffffffffffffffff')[0] === 403 && $ask('POST', '/api/us/chat', ['cookies' => $one, 'origin' => 'https://evil.test', 'body' => '{}'])[0] === 403, 'only the two people can send');
ok($say('Dinner at 7? This one was never scrambled by the phone.', $one)[0] === 400 && $ask('POST', '/api/us/chat', ['cookies' => $one, 'body' => '{"text":"hi"}'])[0] === 400, 'readable text is refused');
ok($say($box, $one)[0] === 200, 'message sent'); $c = $uj($two)['chat']; ok(count($c) === 1 && $c[0]['who'] === 'VZI' && $c[0]['box'] === $box, 'partner gets the same scrambled text');
$ask('POST', '/api/us/read', ['cookies' => $two, 'body' => json_encode(['id' => $c[0]['id']])]); ok($uj($one)['otherRead'] === $c[0]['id'] && $uj($one)['read'] === '', 'sender sees it was read');
ok($ask('DELETE', "/api/us/chat/{$c[0]['id']}", ['cookies' => $two])[0] === 403 && $ask('DELETE', "/api/us/chat/{$c[0]['id']}", ['cookies' => $one])[0] === 200 && $uj($two)['chat'] === [], 'only the sender deletes it');
$m65 = fn($i) => str_repeat('A', 40) . sprintf('%04d', $i); for ($i = 0; $i < 65; $i++) { $say($m65($i), $i % 2 ? $one : $two); usleep(1100); } $c = $uj($one); $old = json_decode($ask('GET', '/api/us/chat', ['cookies' => $one, 'query' => ['before' => $c['chat'][0]['id']]])[2], true);
ok(count($c['chat']) === 60 && $c['more'] && end($c['chat'])['box'] === $m65(64) && array_column($old['chat'], 'box') === array_map($m65, range(0, 4)) && !$old['more'], 'long chats load in pages, in order');
$vz = get_raw($cfg, 'state:VZI'); ok($ask('DELETE', '/api/us/key', ['cookies' => $two])[0] === 200 && $uj($one)['key'] === null && $uj($one)['chat'] === [] && $uj($one)['talks'] === [] && get_raw($cfg, 'state:VZI') === $vz, 'starting again removes the chat and nothing else');
// Passcode lock.
$pinq = fn(string $m, array $ck, array $b = [], string $p = '/api/pin') => $ask($m, $p, ['cookies' => $ck, 'body' => json_encode($b)]); $pj = fn($r) => json_decode($r[2], true);
ok($pinq('GET', [])[0] === 401 && $pj($pinq('GET', $one)) === ['set' => false, 'open' => true, 'fresh' => false], 'no passcode yet');
foreach (['12345', '123456', '098765', '111111', 'abcdef', "482913\n"] as $bad) ok($pinq('PUT', $one, ['pin' => $bad])[0] === 400, 'weak passcode refused');
$r = $pinq('PUT', $one, ['pin' => '482913']); $op = $one + ['__Host-open' => $pick($r, 'open')]; ok($r[0] === 200 && !str_contains((string) get_raw($cfg, 'pin:VZI'), '482913'), 'passcode set, never stored as typed');
foreach ([['GET', '/api/state'], ['GET', '/api/us'], ['GET', '/api/features'], ['GET', '/api/shared'], ['POST', '/api/ai'], ['POST', '/api/pin/keep']] as [$m, $p]) ok($ask($m, $p, ['cookies' => $one])[0] === 423, "locked without the passcode: $p");
ok($ask('GET', '/api/state', ['cookies' => $op])[0] === 200 && $ask('GET', '/api/state', ['cookies' => $two])[0] === 200, 'open with it, and the other person is not affected');
ok($ask('GET', '/api/state', ['cookies' => $one + ['__Host-open' => seal($cfg, 'open', ['who' => 'YSM', 'for' => ''], 99)]])[0] === 423 && $ask('GET', '/api/state', ['cookies' => $one + ['__Host-open' => seal($cfg, 'open', ['who' => 'VZI', 'for' => unseal($cfg, 'open', $op['__Host-open'])['for']], -1)]])[0] === 423, 'someone else\'s pass and an expired pass fail');
ok($pick($pinq('POST', $op, [], '/api/pin/keep'), 'open') !== '' && $pinq('PUT', $one, ['pin' => '777123'])[0] === 423 && $pinq('PUT', $op, ['pin' => '777123', 'old' => '000000'])[0] === 403, 'use keeps it open, and a change needs the old one');
ok($pinq('POST', $one, ['pin' => '482913'])[0] === 200, 'right passcode opens'); for ($i = 0; $i < 5; $i++) ok($pinq('POST', $one, ['pin' => '000001'])[0] === 403, 'wrong passcode');
ok($pinq('POST', $one, ['pin' => '482913'])[0] === 429, 'five wrong tries make it wait');
$r = $login(['email' => 'one@gmail.com']); $gk = ['__Host-session' => $pick($r, 'session'), '__Host-open' => $pick($r, 'open'), '__Host-fresh' => $pick($r, 'fresh')];
ok($ask('GET', '/api/state', ['cookies' => $gk])[0] === 200 && $pinq('PUT', $two + ['__Host-fresh' => $gk['__Host-fresh']], ['pin' => '593021'])[0] === 200 && $pinq('PUT', $gk, ['pin' => '905172'])[0] === 200, 'Google sign-in replaces a forgotten one');
ok($ask('GET', '/api/state', ['cookies' => $op])[0] === 423, 'a new passcode locks other devices');
db($cfg)->exec("DELETE FROM lifestyle WHERE name LIKE 'pin:%'");
// Admin switches.
$ft = fn(array $ck, ?array $b = null) => $ask($b ? 'POST' : 'GET', '/api/features', ['cookies' => $ck, 'body' => json_encode($b)]);
ok($pj($ft($one)) === ['admin' => true, 'off' => ['VZI' => [], 'YSM' => ['hustle']]] && $pj($ft($two)) === ['admin' => false, 'off' => ['YSM' => ['hustle']]], 'side hustle starts off for YSM only');
ok($ft($two, ['who' => 'YSM', 'feature' => 'hustle', 'on' => true])[0] === 403 && $ft($one, ['who' => 'X', 'feature' => 'hustle', 'on' => true])[0] === 400 && $ft($one, ['who' => 'YSM', 'feature' => 'setup', 'on' => false])[0] === 400, 'only the admin, only real features');
ok($ft($one, ['who' => 'YSM', 'feature' => 'progress', 'on' => false])[0] === 200 && $pj($ft($two))['off']['YSM'] === ['hustle', 'progress'] && $ft($one, ['who' => 'YSM', 'feature' => 'progress', 'on' => true])[0] === 200 && $pj($ft($two))['off']['YSM'] === ['hustle'], 'switches save both ways');

// Apple Health: a code adds readings to its owner's profile and can do nothing else.
ok($ask('POST', '/api/health-code')[0] === 401 && $ask('POST', '/in/health', ['code' => '', 'body' => '{"kg":70}'])[0] === 401, 'no code, no readings');
$hc = json_decode($ask('POST', '/api/health-code', ['cookies' => $two])[2], true)['code'];
put($cfg, 'state:YSM', ['rev' => 4, 'state' => ['settings' => ['a' => 1], 'tasks' => [], 'done' => (object) [], 'body' => ['height' => null, 'log' => (object) []]]]); $vzi = get_raw($cfg, 'state:VZI');
ok($ask('POST', '/in/health', ['code' => $hc, 'body' => '{"kg":"61.24 kg","fat":"0.25","steps":"8,412","height":"1.65","pulse":9999,"name":"x"}'])[0] === 200, 'readings accepted');
$st2 = get_raw($cfg, 'state:YSM'); $b2 = json_decode($st2, true); $log = array_values($b2['state']['body']['log'])[0];
ok($b2['rev'] === 5 && $log == ['kg' => 61.2, 'fat' => 25, 'steps' => 8412] && $b2['state']['body']['height'] == 165 && str_contains($st2, '"done":{}'), 'readings cleaned and saved, the rest untouched');
ok(get_raw($cfg, 'state:VZI') === $vzi && !str_contains((string) get_raw($cfg, 'health:YSM'), $hc), 'other profile untouched, code not stored');
ok($ask('GET', '/in/health', ['code' => $hc])[0] === 405 && $ask('GET', '/api/state', ['code' => $hc])[0] === 401 && $ask('POST', '/in/health', ['code' => $hc, 'body' => '{"x":1}'])[0] === 400, 'code cannot read anything');
$ask('DELETE', '/api/health-code', ['cookies' => $two]); ok($ask('POST', '/in/health', ['code' => $hc, 'body' => '{"kg":70}'])[0] === 401, 'switched off code stops working');
ok(str_contains($head($ask('GET', '/login'), 'X-Robots-Tag'), 'noindex'), 'hidden from search');
echo "ok, $n server checks\n";
