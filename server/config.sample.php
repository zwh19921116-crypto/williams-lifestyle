<?php
// Copy to the "lifestyle" folder beside public_html on Hostinger, name it config.php and fill it in there.
// Never put real values in this sample: it is part of the code on GitHub.
return [
    'url' => 'https://your-address.example', // no slash at the end
    'people' => ['VZI' => 'first-person@example.com', 'YSM' => 'second-person@example.com'],
    'admin' => 'VZI', // who chooses which features each person sees
    'timezone' => 'Australia/Sydney', // decides which day a reading belongs to
    'db' => 'mysql:host=localhost;dbname=NAME;charset=utf8mb4',
    'db_user' => '',
    'db_password' => '',
    'google_client_id' => '',
    'google_client_secret' => '',
    'ai_url' => 'https://api.groq.com/openai/v1/chat/completions',
    'ai_model' => 'openai/gpt-oss-120b',
    'ai_key' => '',
    'web_key' => '', // Google Gemini key for web research in Planning. Leave empty to keep web research off
    'web_most' => 4000, // web searches a month before research switches off. Google includes 5,000
    'web_model' => 'gemini-3.5-flash-lite',
];
