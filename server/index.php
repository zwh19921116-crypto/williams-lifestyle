<?php
// Front door on Hostinger: .htaccess sends every request here, so nothing is served without this file deciding.
declare(strict_types=1);
ini_set('display_errors', '0');
ignore_user_abort(true); set_time_limit(150); // A report still gets saved if the phone is locked while it is being written.
require __DIR__ . '/lib.php';

// Keys and passwords live beside public_html, never inside it.
$home = dirname(__DIR__, 2) . '/lifestyle';
$config = is_file("$home/config.php") ? require "$home/config.php" : null;
if (!is_array($config)) { http_response_code(503); header('Content-Type: text/plain'); exit('Opal is not set up yet.'); }
$config += ['app' => dirname(__DIR__)];

$file = $_FILES['file'] ?? null;
$res = handle([
    'method' => $_SERVER['REQUEST_METHOD'],
    'path' => (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH),
    'query' => $_GET,
    'cookies' => $_COOKIE,
    'origin' => $_SERVER['HTTP_ORIGIN'] ?? '',
    'app' => $_SERVER['HTTP_X_LIFESTYLE'] ?? '',
    'code' => $_SERVER['HTTP_X_OPAL_CODE'] ?? '',
    'body' => $file ? '' : (string) file_get_contents('php://input', false, null, 0, 1100000),
    'file' => $file && $file['error'] === UPLOAD_ERR_OK && is_uploaded_file($file['tmp_name'])
        ? ['name' => $file['name'], 'size' => $file['size'], 'path' => $file['tmp_name']] : null,
], $config, 'http_call');
http_response_code($res[0]);
foreach ($res[1] as $h) header($h, false);
echo $res[2];
