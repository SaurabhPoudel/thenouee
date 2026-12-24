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

// With the mailbox password, the message is sent signed in, which keeps it out of spam. The password is the only line of a
// text file with this name, in a folder above the website's own, where no visitor can open it. Never put it in the repository.
const PASSWORD_FILE = 'nouee-mail.txt';
const SMTP = 'ssl://smtp.hostinger.com:465';

ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');

/** `via` tells whether the message went out signed in (mailbox) or not (server). */
function answer(int $status, bool $ok = false, ?string $via = null): never
{
    http_response_code($status);
    exit(json_encode(array_filter(['ok' => $ok, 'via' => $via], fn ($v) => $v !== null)));
}

/** Looks for the password file in the three folders above the website. */
function mailboxPassword(): string
{
    $folder = rtrim($_SERVER['DOCUMENT_ROOT'], '/');
    for ($i = 0; $i < 3; $i++) {
        $folder = dirname($folder);
        $found = @file_get_contents("$folder/" . PASSWORD_FILE);
        if ($found !== false) return trim($found, "\xEF\xBB\xBF \r\n\t");
    }
    return '';
}

/** Hands the message to the mail server as the mailbox itself. */
function sendSignedIn(string $password, array $headers, string $body): void
{
    $server = @stream_socket_client(SMTP, $code, $reason, 10);
    if (!$server) throw new RuntimeException("no connection to the mail server: $reason");
    stream_set_timeout($server, 20);
    $say = function (?string $line, string $expected, string $step) use ($server): void {
        if ($line !== null) fwrite($server, "$line\r\n");
        do { $reply = (string) fgets($server); } while (($reply[3] ?? '') === '-');
        if (!str_starts_with($reply, $expected)) throw new RuntimeException("mail server refused $step: " . trim($reply));
    };
    $say(null, '220', 'the connection');
    $say('EHLO ' . substr(strrchr(INBOX, '@'), 1), '250', 'the greeting');
    $say('AUTH LOGIN', '334', 'signing in');
    $say(base64_encode(INBOX), '334', 'the mailbox name');
    $say(base64_encode($password), '235', 'the password');
    $say('MAIL FROM:<' . INBOX . '>', '250', 'the sender');
    $say('RCPT TO:<' . INBOX . '>', '250', 'the recipient');
    $say('DATA', '354', 'the message');
    $head = implode("\r\n", array_map(fn ($k, $v) => "$k: $v", array_keys($headers), $headers));
    $say(preg_replace('/^\./m', '..', "$head\r\n\r\n$body") . '.', '250', 'the message');
    fwrite($server, "QUIT\r\n");
    fclose($server);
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
$body = "--$boundary\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n" . quoted_printable_encode(implode("\r\n\r\n", $lines)) . "\r\n";
foreach ($files as [$name, $type, $content]) {
    // The plain name is for mail apps that cannot read the encoded one.
    $plain = preg_replace('/[^\x20-\x7e]+/', '_', $name);
    $body .= "--$boundary\r\nContent-Type: $type; name=\"$plain\"\r\nContent-Transfer-Encoding: base64\r\n"
        . "Content-Disposition: attachment; filename=\"$plain\"; filename*=UTF-8''" . rawurlencode($name) . "\r\n\r\n" . chunk_split(base64_encode($content));
}
$body .= "--$boundary--\r\n";
$subject = mb_encode_mimeheader("$subject from $email", 'UTF-8', 'Q');
$headers = [
    'From' => mb_encode_mimeheader('Nouée website', 'UTF-8', 'Q') . ' <' . INBOX . '>',
    'Reply-To' => $email,
    'Date' => date(DATE_RFC2822),
    'Message-ID' => '<' . bin2hex(random_bytes(12)) . strrchr(INBOX, '@') . '>',
    'MIME-Version' => '1.0',
    'Content-Type' => "multipart/mixed; boundary=\"$boundary\"",
];

$password = mailboxPassword();
if ($password !== '') {
    try {
        sendSignedIn($password, ['To' => INBOX, 'Subject' => $subject] + $headers, $body);
        answer(200, true, 'mailbox');
    } catch (RuntimeException $e) {
        error_log('contact.php: ' . $e->getMessage());
    }
}
$sent = mail(INBOX, $subject, $body, $headers, '-f' . INBOX);
answer($sent ? 200 : 502, $sent, 'server');
