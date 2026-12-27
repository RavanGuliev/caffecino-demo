<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
ini_set('display_errors', '0');

function out($d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function fail(string $m, int $code = 400): never { out(['error' => $m], $code); }
set_exception_handler(function ($e) { error_log((string)$e); fail('Server xətası', 500); });

$dir = __DIR__ . '/data'; $up = __DIR__ . '/uploads';
foreach ([$dir, $up] as $d) if (!is_dir($d) && !mkdir($d, 0775, true)) fail('Qovluq yaradılmadı: yazma icazəsini yoxla', 500);
$db = new PDO("sqlite:$dir/board.sqlite", null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
$db->exec('PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS boards(id TEXT PRIMARY KEY,name TEXT,open INT,owner TEXT,at INT);
CREATE TABLE IF NOT EXISTS items(id TEXT,b TEXT,owner TEXT,data TEXT,PRIMARY KEY(b,id));
CREATE TABLE IF NOT EXISTS hits(who TEXT,kind TEXT,at INT);
CREATE TABLE IF NOT EXISTS recent(who TEXT,q TEXT,at INT,PRIMARY KEY(who,q));');

// Hər brauzerin gizli açarı cookie-dədir (JS oxuya bilmir), bazada yalnız hash-i saxlanır
const COOKIE = 'caffecino_board';
$a = $_GET['a'] ?? '';
$key = $_COOKIE[COOKIE] ?? '';
if (!is_string($key) || !preg_match('/^[a-f0-9]{64}$/', $key)) $key = '';
if ($a === 'ping') {
  // səhifə hər açılanda müddət yenidən 1 il uzanır
  $key = $key ?: bin2hex(random_bytes(32));
  $https = ($_SERVER['HTTPS'] ?? 'off') !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  setcookie(COOKIE, $key, ['expires' => time() + 31536000, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
}
header('Cache-Control: no-store');
$me = $key !== '' ? hash('sha256', $key) : '';
$in = $_SERVER['REQUEST_METHOD'] === 'POST' ? (json_decode((string)file_get_contents('php://input'), true) ?: []) : [];
$writes = ['board', 'rename', 'delboard', 'item', 'delitem', 'upload', 'import', 'addrecent', 'delrecent'];
// Lövhələr şəxsidir: hər kəs yalnız öz cookie-si ilə yaratdığı lövhələri görür, dəyişir və silir.
if (in_array($a, $writes, true) && $_SERVER['REQUEST_METHOD'] !== 'POST') fail('POST lazımdır', 405);
if ($me === '' && in_array($a, $writes, true)) fail('Lövhə üçün cookie lazımdır: brauzerdə cookie-yə icazə verib səhifəni yenilə', 401);

function q(string $sql, array $p = []): PDOStatement { global $db; $s = $db->prepare($sql); $s->execute($p); return $s; }
function ident($s): string { return is_string($s) && preg_match('/^\w{1,60}$/', $s) ? $s : fail('Yanlış id'); }
function name($s): string { $s = trim(is_string($s) ? $s : ''); return $s === '' ? 'Yeni lövhə' : mb_substr($s, 0, 40); }
function board($id): array { global $me; return q('SELECT * FROM boards WHERE id=? AND owner=?', [ident($id), $me])->fetch() ?: fail('Lövhə tapılmadı', 404); }
function limit(string $kind, int $max): void {
  $who = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? ''); $now = time();
  q('DELETE FROM hits WHERE at<?', [$now - 3600]);
  if (q('SELECT COUNT(*) FROM hits WHERE who=? AND kind=?', [$who, $kind])->fetchColumn() >= $max) fail('Çox sorğu göndərdin, bir az sonra yenidən yoxla', 429);
  q('INSERT INTO hits VALUES(?,?,?)', [$who, $kind, $now]);
}
/** Şəkli yoxlayır, kiçildir və yenidən kodlaşdırıb saxlayır. */
function store(string $bin): string {
  global $up;
  $i = @getimagesizefromstring($bin);
  if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_GIF, IMAGETYPE_WEBP], true)) fail('Bu fayl şəkil deyil');
  if ($i[0] * $i[1] > 24_000_000) fail('Şəkil çox böyükdür');
  ini_set('memory_limit', '256M');
  $g = @imagecreatefromstring($bin) ?: fail('Şəkil oxunmadı');
  $k = min(1, 1400 / max($i[0], $i[1])); $w = max(1, (int)($i[0] * $k)); $h = max(1, (int)($i[1] * $k));
  $o = imagecreatetruecolor($w, $h); imagefill($o, 0, 0, imagecolorallocate($o, 255, 255, 255));
  imagecopyresampled($o, $g, 0, 0, 0, 0, $w, $h, $i[0], $i[1]);
  $id = bin2hex(random_bytes(12)) . '.jpg';
  if (!imagejpeg($o, "$up/$id", 86)) fail('Şəkil saxlanmadı', 500);
  return $id;
}
/** Yalnız ictimai ünvanlardan yükləyir: daxili şəbəkəyə sorğu bağlıdır. */
function download(string $url): ?string {
  for ($n = 0; $n < 4; $n++) {
    $p = parse_url($url); $s = strtolower($p['scheme'] ?? ''); $host = $p['host'] ?? '';
    if (!in_array($s, ['http', 'https'], true) || $host === '' || isset($p['user'])) return null;
    $port = $p['port'] ?? ($s === 'https' ? 443 : 80); if (!in_array($port, [80, 443], true)) return null;
    $ip = gethostbyname($host);
    if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) return null;
    $buf = ''; $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RESOLVE => ["$host:$port:$ip"], CURLOPT_TIMEOUT => 15, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
      CURLOPT_USERAGENT => 'Mozilla/5.0 (VisionBoard)', CURLOPT_HTTPHEADER => ['Accept: image/jpeg,image/png,image/webp,image/gif'],
      CURLOPT_WRITEFUNCTION => function ($c, $d) use (&$buf) { $buf .= $d; return strlen($buf) > 12_000_000 ? 0 : strlen($d); }]);
    $ok = curl_exec($c); $code = curl_getinfo($c, CURLINFO_RESPONSE_CODE); $to = curl_getinfo($c, CURLINFO_REDIRECT_URL);
    if ($code >= 300 && $code < 400 && $to) { $url = $to; continue; }
    return $ok && $code === 200 ? $buf : null;
  }
  return null;
}
function http(string $url, ?array $post = null, array $head = []): array {
  $c = curl_init($url); curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_HTTPHEADER => $head, CURLOPT_USERAGENT => 'VisionBoard/1.0']);
  if ($post) curl_setopt($c, CURLOPT_POSTFIELDS, json_encode($post));
  $r = curl_exec($c); $code = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
  if ($code === 401 || $code === 403) fail('Axtarış açarı qəbul olunmadı: config.php faylını yoxla', 502);
  if ($code !== 200) fail('Axtarış xidməti cavab vermədi', 502);
  return json_decode((string)$r, true) ?: [];
}

switch ($a) {
  case 'ping': out(['ok' => true]);
  case 'boards':
    out(array_map(fn($b) => ['id' => $b['id'], 'name' => $b['name'], 'open' => false, 'at' => (int)$b['at'], 'mine' => true], q('SELECT * FROM boards WHERE owner=? ORDER BY at', [$me])->fetchAll()));
  case 'items':
    $b = board($_GET['b'] ?? '');
    out(array_map(fn($r) => json_decode($r['data'], true) + ['id' => $r['id'], 'mine' => true], q('SELECT * FROM items WHERE b=?', [$b['id']])->fetchAll()));
  case 'board':
    limit('board', 100);
    q('INSERT INTO boards VALUES(?,?,?,?,?)', [ident($in['id'] ?? ''), name($in['name'] ?? ''), empty($in['open']) ? 0 : 1, $me, (int)(microtime(true) * 1000)]); out(['ok' => true]);
  case 'rename': case 'delboard':
    $b = board($in['id'] ?? '');
    if ($a === 'rename') q('UPDATE boards SET name=? WHERE id=?', [name($in['name'] ?? ''), $b['id']]);
    else { q('DELETE FROM items WHERE b=?', [$b['id']]); q('DELETE FROM boards WHERE id=?', [$b['id']]); }
    out(['ok' => true]);
  case 'item':
    $b = board($in['b'] ?? ''); $it = is_array($in['item'] ?? null) ? $in['item'] : []; $id = ident($it['id'] ?? '');
    $old = q('SELECT owner FROM items WHERE b=? AND id=?', [$b['id'], $id])->fetch();
    if (!$old && q('SELECT COUNT(*) FROM items WHERE b=?', [$b['id']])->fetchColumn() >= 200) fail('Lövhədə yer qalmayıb (200 kart)');
    $d = ['type' => ($it['type'] ?? '') === 'note' ? 'note' : 'photo', 'text' => mb_substr((string)($it['text'] ?? ''), 0, 400)];
    foreach (['x', 'y', 'w', 'ih', 'rot', 'pin', 'paper', 'fs', 'z'] as $k) $d[$k] = is_numeric($it[$k] ?? null) ? $it[$k] + 0 : 0;
    foreach (['img', 'art'] as $k) $d[$k] = is_string($it[$k] ?? null) && preg_match('/^[\w.-]{1,80}$/', $it[$k]) ? $it[$k] : '';
    q('INSERT INTO items VALUES(?,?,?,?) ON CONFLICT(b,id) DO UPDATE SET data=excluded.data', [$id, $b['id'], $me, json_encode($d, JSON_UNESCAPED_UNICODE)]); out(['ok' => true]);
  case 'delitem':
    $b = board($in['b'] ?? ''); $id = ident($in['id'] ?? '');
    q('DELETE FROM items WHERE b=? AND id=?', [$b['id'], $id]);
    out(['ok' => true]);
  case 'upload':
    limit('upload', 600); $f = $_FILES['file'] ?? null;
    $bin = $f ? ($f['error'] ? '' : (string)file_get_contents($f['tmp_name'])) : (string)file_get_contents('php://input');
    if ($bin === '' || strlen($bin) > 12_000_000) fail('Şəkil yüklənmədi (ən çoxu 12 MB)');
    out(['id' => store($bin)]);
  case 'import':
    limit('upload', 600);
    foreach ([$in['url'] ?? '', $in['alt'] ?? ''] as $u) if (is_string($u) && $u !== '' && ($bin = download($u)) && @getimagesizefromstring($bin)) out(['id' => store($bin)]);
    fail('Sayt bu şəkli verməyə icazə vermir, başqasını seç', 422);
  // son axtarılanlar: hər brauzerin öz açarı ilə bazada saxlanır
  case 'recent':
    out($me ? q('SELECT q FROM recent WHERE who=? ORDER BY at DESC LIMIT 8', [$me])->fetchAll(PDO::FETCH_COLUMN) : []);
  case 'addrecent':
    $t = mb_substr(trim((string)($in['q'] ?? '')), 0, 60);
    if ($me && mb_strlen($t) >= 2) {
      q('DELETE FROM recent WHERE who=? AND q=?', [$me, $t]); q('INSERT INTO recent VALUES(?,?,?)', [$me, $t, (int)(microtime(true) * 1000)]);
      q('DELETE FROM recent WHERE who=? AND q NOT IN (SELECT q FROM recent WHERE who=? ORDER BY at DESC LIMIT 8)', [$me, $me]);
    }
    out(['ok' => true]);
  case 'delrecent':
    if ($me) { if (!empty($in['all'])) q('DELETE FROM recent WHERE who=?', [$me]); else q('DELETE FROM recent WHERE who=? AND q=?', [$me, (string)($in['q'] ?? '')]); }
    out(['ok' => true]);
  case 'search':
    $q = mb_substr(trim((string)($_GET['q'] ?? '')), 0, 120); $p = max(1, min(10, (int)($_GET['p'] ?? 1)));
    if ($q === '') fail('Söz yaz'); limit('search', 300);
    if (SERPER_KEY !== '') {
      $r = http('https://google.serper.dev/images', ['q' => $q, 'page' => $p, 'num' => 30, 'safe' => 'active'], ['X-API-KEY: ' . SERPER_KEY, 'Content-Type: application/json']);
      out(['source' => 'google', 'items' => array_map(fn($x) => ['url' => $x['imageUrl'] ?? '', 'thumb' => $x['thumbnailUrl'] ?? $x['imageUrl'] ?? '', 'title' => $x['title'] ?? '', 'w' => $x['imageWidth'] ?? 0, 'h' => $x['imageHeight'] ?? 0], $r['images'] ?? [])]);
    }
    $r = http('https://api.openverse.org/v1/images/?page_size=20&page=' . $p . '&q=' . rawurlencode($q));
    out(['source' => 'openverse', 'items' => array_map(fn($x) => ['url' => $x['url'] ?? '', 'thumb' => $x['thumbnail'] ?? '', 'title' => $x['title'] ?? '', 'w' => $x['width'] ?? 0, 'h' => $x['height'] ?? 0], $r['results'] ?? [])]);
  default: fail('Belə əməliyyat yoxdur', 404);
}
