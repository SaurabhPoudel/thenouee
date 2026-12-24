<?php
// Receives the three forms and emails them to INBOX. Answers {"ok":true} only once the server has accepted the message.
declare(strict_types=1);

// The message is also sent from this address, so it has to be a mailbox on this domain.
const INBOX = 'info@thenouee.com';
const SUBJECTS = [
    'contact' => 'Message from the website',
    'formal-quote' => 'Formal quote request',
    'trade-list' => 'New trade list member',
];
const MAX_FILES = 5;
const MAX_BYTES = 7_000_000;
const SENDS_PER_VISITOR = 10; // in ten minutes

ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');

function answer(int $status, bool $ok = false): never
{
    http_response_code($status);
    exit(json_encode(['ok' => $ok]));
}

/** Counts this visitor's recent sends in the server's temporary folder. The address itself is not kept. */
function tooMany(): bool
{
    $file = sys_get_temp_dir() . '/nouee-' . hash('sha256', __FILE__ . ($_SERVER['REMOTE_ADDR'] ?? ''));
    $recent = array_filter(explode("\n", (string) @file_get_contents($file)), fn ($t) => (int) $t > time() - 600);
    if (count($recent) >= SENDS_PER_VISITOR) return true;
    @file_put_contents($file, implode("\n", [...$recent, time()]), LOCK_EX);
    return false;
}

/** The uploaded pictures and PDFs, as [name, type, content]. */
function attachments(): array
{
    $found = [];
    $bytes = 0;
    foreach ($_FILES as $f) {
        if (!is_string($f['name']) || $f['error'] !== UPLOAD_ERR_OK) answer(400);
        $type = (string) (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
        if (!str_starts_with($type, 'image/') && $type !== 'application/pdf') answer(415);
        $bytes += $f['size'];
        $found[] = [trim(preg_replace('/[^\w. -]+/u', '_', $f['name']) ?? '') ?: 'file', $type, (string) file_get_contents($f['tmp_name'])];
    }
    if (count($found) > MAX_FILES || $bytes > MAX_BYTES) answer(413);
    return $found;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') answer(405);
$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '');
if (isset($origin['host']) && $origin['host'] !== explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]) answer(403);

$subject = SUBJECTS[is_string($_POST['form-name'] ?? null) ? $_POST['form-name'] : ''] ?? answer(400);
$email = filter_var($_POST['email'] ?? '', FILTER_VALIDATE_EMAIL) ?: answer(400);
unset($_POST['form-name'], $_POST['subject']);

$lines = [];
foreach (array_slice($_POST, 0, 25) as $key => $value) {
    if (!is_string($value) || !preg_match('/^[a-z-]{1,40}$/', (string) $key)) answer(400);
    $lines[] = ucfirst(str_replace('-', ' ', $key)) . ': ' . mb_substr(trim($value), 0, 5000);
}
$files = attachments();
if (tooMany()) answer(429);

$boundary = bin2hex(random_bytes(16));
$body = "--$boundary\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode(implode("\r\n\r\n", $lines)));
foreach ($files as [$name, $type, $content]) {
    $body .= "--$boundary\r\nContent-Type: $type\r\nContent-Transfer-Encoding: base64\r\n"
        . "Content-Disposition: attachment; filename*=UTF-8''" . rawurlencode($name) . "\r\n\r\n" . chunk_split(base64_encode($content));
}
$sent = mail(
    INBOX,
    mb_encode_mimeheader("$subject from $email", 'UTF-8', 'Q'),
    "$body--$boundary--\r\n",
    [
        'From' => mb_encode_mimeheader('Nouée website', 'UTF-8', 'Q') . ' <' . INBOX . '>',
        'Reply-To' => $email,
        'MIME-Version' => '1.0',
        'Content-Type' => "multipart/mixed; boundary=\"$boundary\"",
    ],
    '-f' . INBOX,
);
answer($sent ? 200 : 502, $sent);
