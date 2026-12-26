<?php
// The list of works for the page (GET), and everything the private upload page at /add/ does (POST).
declare(strict_types=1);
require __DIR__ . '/store.php';

// The password of the upload page is the only line of the first of these files that exists, in a folder above the website's
// own. Without a password of its own, the page takes the one of the info@thenouee.com mailbox. Never put either in the repository.
const PASSWORD_FILES = ['nouee-upload.txt', 'nouee-mail.txt'];
const COOKIE = 'nouee_add';
const SIGNED_IN_FOR = 90 * 86400;
const TRIES_PER_VISITOR = 8; // wrong passwords in fifteen minutes
const TRIES_IN_ALL = 60;
const MAX_FILE = 300_000_000;
const MAX_MEDIA = 24; // in one work

header('Content-Type: application/json');
header('Cache-Control: no-store');
set_exception_handler(function (Throwable $e): void {
    error_log('works: ' . $e->getMessage());
    answer(500, ['error' => 'server']);
});

function answer(int $status, array $body): never
{
    http_response_code($status);
    exit(json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
}

function password(): string
{
    foreach (PASSWORD_FILES as $name) {
        $folder = rtrim($_SERVER['DOCUMENT_ROOT'], '/');
        for ($i = 0; $i < 3; $i++) {
            $folder = dirname($folder);
            $found = trim((string) @file_get_contents("$folder/$name"), "\xEF\xBB\xBF \r\n\t");
            if ($found !== '') return $found;
        }
    }
    answer(503, ['error' => 'no-password']);
}

function prepareStore(): void
{
    foreach (['', 'media', 'unfinished'] as $folder) {
        if (!is_dir(store($folder)) && !mkdir(store($folder), 0700, true) && !is_dir(store($folder))) throw new RuntimeException('the folder for the works could not be made');
    }
    if (!is_file(store('key'))) {
        file_put_contents(store('key'), bin2hex(random_bytes(32)), LOCK_EX);
        chmod(store('key'), 0600);
    }
    foreach (glob(store('unfinished/*')) ?: [] as $old) if (filemtime($old) < time() - 86400) unlink($old);
}

/** Signs the time a sign-in ends. Changing the password signs everyone out. */
function seal(int $until): string
{
    $key = (string) @file_get_contents(store('key'));
    if (strlen($key) !== 64) return '';
    return hash_hmac('sha256', $until . '|' . password(), $key);
}

function signedIn(): bool
{
    [$until, $seal] = explode('.', (is_string($_COOKIE[COOKIE] ?? null) ? $_COOKIE[COOKIE] : '') . '.');
    $real = (int) $until > time() ? seal((int) $until) : '';
    return $real !== '' && hash_equals($real, $seal);
}

function cookie(string $value, int $until): void
{
    setcookie(COOKIE, $value, ['expires' => $until, 'path' => '/works/', 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
}

/** Checks the password, and holds off anyone guessing it. A visitor's address is kept only as a hash. */
function signIn(string $given): void
{
    prepareStore();
    $right = password();
    $file = fopen(store('tries'), 'c+');
    if (!$file || !flock($file, LOCK_EX)) throw new RuntimeException('sign-in is locked');
    $tries = array_filter(json_decode((string) stream_get_contents($file), true) ?: [], fn ($t) => $t[0] > time() - 900);
    $who = hash('sha256', file_get_contents(store('key')) . ($_SERVER['REMOTE_ADDR'] ?? ''));
    if (count($tries) >= TRIES_IN_ALL || count(array_filter($tries, fn ($t) => $t[1] === $who)) >= TRIES_PER_VISITOR) answer(429, ['error' => 'wait']);
    if (!hash_equals($right, trim($given))) {
        $tries[] = [time(), $who];
        ftruncate($file, 0);
        rewind($file);
        fwrite($file, json_encode(array_values($tries)));
        answer(403, ['error' => 'password']);
    }
    $until = time() + SIGNED_IN_FOR;
    cookie("$until." . seal($until), $until);
}

/** Adds one piece to an unfinished upload and says how much has arrived, so a lost connection can carry on from there. */
function receivePiece(): void
{
    $name = $_GET['file'] ?? '';
    if (!is_string($name) || !preg_match('/^[a-f0-9]{32}\.(jpg|mp4)$/', $name)) answer(400, ['error' => 'file']);
    $piece = (string) file_get_contents('php://input');
    $file = fopen(store("unfinished/$name"), 'c+');
    if (!$file || !flock($file, LOCK_EX)) throw new RuntimeException('the upload is locked');
    $have = fstat($file)['size'];
    if ($have + strlen($piece) > MAX_FILE) answer(413, ['error' => 'size']);
    if ($have === (int) ($_GET['at'] ?? -1)) {
        fseek($file, $have);
        if (fwrite($file, $piece) !== strlen($piece)) {
            ftruncate($file, $have);
            answer(507, ['error' => 'space']);
        }
        $have += strlen($piece);
    }
    answer(200, ['size' => $have]);
}

function text(mixed $value, int $max): string
{
    return is_string($value) ? mb_substr(trim((string) preg_replace('/\s+/u', ' ', $value)), 0, $max) : '';
}

function slug(string $title): string
{
    $plain = strtolower((string) preg_replace('/&([a-z])(acute|grave|circ|uml|tilde|ring|cedil|caron|slash);/i', '$1', htmlentities($title, ENT_NOQUOTES, 'UTF-8')));
    return trim(substr(trim((string) preg_replace('/[^a-z0-9]+/', '-', $plain), '-'), 0, 50), '-') ?: 'rug';
}

/** Checks a finished upload is what its name says, and gives it its public name. */
function publish(mixed $upload, string $extension, string $name): string
{
    if (!is_string($upload) || !preg_match("/^[a-f0-9]{32}\.$extension$/", $upload) || !is_file(store("unfinished/$upload"))) answer(400, ['error' => 'missing']);
    if ((new finfo(FILEINFO_MIME_TYPE))->file(store("unfinished/$upload")) !== MEDIA_TYPES[$extension]) answer(415, ['error' => 'type']);
    if (!rename(store("unfinished/$upload"), store("media/$name.$extension"))) throw new RuntimeException('a file was not moved');
    return "$name.$extension";
}

/** Saves a new work, or changes one: `keep` names the files that stay, `media` the uploads to add. */
function saveWork(array $in): void
{
    $title = text($in['title'] ?? '', 120);
    if ($title === '') answer(400, ['error' => 'title']);
    $added = [];
    foreach (is_array($in['media'] ?? null) ? array_slice($in['media'], 0, MAX_MEDIA) : [] as $m) {
        $name = slug($title) . '-' . bin2hex(random_bytes(5));
        $video = ($m['type'] ?? '') === 'video';
        $file = publish($m['file'] ?? '', $video ? 'mp4' : 'jpg', $name);
        $small = publish($m['small'] ?? '', 'jpg', "$name-small");
        [$width, $height] = getimagesize(store('media/' . ($video ? $small : $file))) ?: answer(415, ['error' => 'type']);
        $added[] = ['type' => $video ? 'video' : 'photo', 'file' => $file, 'small' => $small, 'width' => $width, 'height' => $height, 'added' => date(DATE_ATOM)];
    }
    $id = $in['id'] ?? null;
    $keep = is_array($in['keep'] ?? null) ? $in['keep'] : [];
    $gone = [];
    $all = change(function (array $works) use ($id, $title, $in, $added, $keep, &$gone): array {
        $at = $id === null ? null : array_search($id, array_column($works, 'id'), true);
        if ($at === false) answer(404, ['error' => 'gone']);
        $old = $at === null ? [] : $works[$at]['media'];
        $gone = array_filter($old, fn ($m) => !in_array($m['file'], $keep, true));
        $media = [...array_filter($old, fn ($m) => in_array($m['file'], $keep, true)), ...$added];
        if (!$media) answer(400, ['error' => 'media']);
        $work = [
            'id' => $at === null ? slug($title) . '-' . bin2hex(random_bytes(3)) : $id,
            'title' => $title,
            'details' => text($in['details'] ?? '', 400),
            'added' => $at === null ? date(DATE_ATOM) : $works[$at]['added'],
            'media' => array_values($media),
        ];
        if ($at === null) return [$work, ...$works];
        $works[$at] = $work;
        return $works;
    });
    removeMedia($gone);
    answer(200, ['works' => $all]);
}

function removeMedia(array $media): void
{
    foreach ($media as $m) foreach ([$m['file'], $m['small']] as $file) @unlink(store('media/' . basename($file)));
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') answer(200, ['works' => works()] + (isset($_GET['me']) ? ['signedIn' => signedIn()] : []));
if ($_SERVER['REQUEST_METHOD'] !== 'POST') answer(405, ['error' => 'method']);
// Only this site's own pages may ask for a change.
$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '');
if (($origin['host'] ?? '') !== explode(':', $_SERVER['HTTP_HOST'] ?? '-')[0]) answer(403, ['error' => 'origin']);

$do = $_GET['do'] ?? '';
if ($do !== 'sign-in' && !signedIn()) answer(401, ['error' => 'signed-out']);
if ($do === 'piece') receivePiece();
$in = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($in)) answer(400, ['error' => 'request']);
switch ($do) {
    case 'sign-in':
        signIn(is_string($in['password'] ?? null) ? $in['password'] : '');
        answer(200, ['works' => works()]);
    case 'sign-out':
        cookie('', 1);
        answer(200, []);
    case 'save':
        saveWork($in);
    case 'first':
        answer(200, ['works' => change(function (array $works) use ($in): array {
            $is = fn ($w) => $w['id'] === ($in['id'] ?? null);
            return [...array_filter($works, $is), ...array_filter($works, fn ($w) => !$is($w))];
        })]);
    case 'delete':
        $gone = [];
        $left = change(function (array $works) use ($in, &$gone): array {
            foreach ($works as $w) if ($w['id'] === ($in['id'] ?? null)) $gone = $w['media'];
            return array_filter($works, fn ($w) => $w['id'] !== ($in['id'] ?? null));
        });
        removeMedia($gone);
        answer(200, ['works' => $left]);
}
answer(400, ['error' => 'request']);
