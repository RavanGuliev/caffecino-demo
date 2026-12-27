<?php
// Google Şəkillər nəticələri üçün açar: https://serper.dev -> API Key
// Açarı config.local.php faylına yaz:  <?php return 'AÇAR';  (bu fayl GitHub-a getmir)
// Boş qalsa, axtarış açar tələb etməyən Openverse ilə işləyir.
define('SERPER_KEY', getenv('SERPER_KEY') ?: (is_file(__DIR__ . '/config.local.php') ? (string)(require __DIR__ . '/config.local.php') : ''));
