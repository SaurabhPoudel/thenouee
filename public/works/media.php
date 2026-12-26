<?php
// Sends one photo or video of "Our works": /works/media.php/<file>. Videos are sent in parts when asked, which Safari needs.
declare(strict_types=1);
require __DIR__ . '/store.php';

$file = ltrim($_SERVER['PATH_INFO'] ?? '', '/');
$path = store("media/$file");
if (!preg_match('/^[a-z0-9-]+\.(jpg|mp4)$/', $file, $m) || !is_file($path)) {
    http_response_code(404);
    exit;
}
$size = filesize($path);
[$from, $to] = [0, $size - 1];
header('Content-Type: ' . MEDIA_TYPES[$m[1]]);
header('X-Content-Type-Options: nosniff');
header('Accept-Ranges: bytes');
// A file never changes under the same name.
header('Cache-Control: public, max-age=31536000, immutable');
if (preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'] ?? '', $r) && ($r[1] !== '' || $r[2] !== '')) {
    if ($r[1] === '') $from = max(0, $size - (int) $r[2]);
    else [$from, $to] = [(int) $r[1], $r[2] === '' ? $to : min($to, (int) $r[2])];
    if ($from > $to) {
        http_response_code(416);
        header("Content-Range: bytes */$size");
        exit;
    }
    http_response_code(206);
    header("Content-Range: bytes $from-$to/$size");
}
header('Content-Length: ' . ($to - $from + 1));
if ($_SERVER['REQUEST_METHOD'] === 'HEAD') exit;
while (ob_get_level()) ob_end_clean();
set_time_limit(0);
$in = fopen($path, 'rb');
fseek($in, $from);
for ($left = $to - $from + 1; $left > 0 && !connection_aborted(); $left -= strlen($part)) {
    $part = (string) fread($in, min($left, 262144));
    if ($part === '') break;
    echo $part;
    flush();
}
