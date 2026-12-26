<?php
// Keeps the photos, videos and captions of "Our works" in a folder above the website's own, so a new version of the site
// never touches them. Shared by the other scripts here; opened directly, it answers with nothing.
declare(strict_types=1);

const STORE = 'nouee-works';
const MEDIA_TYPES = ['jpg' => 'image/jpeg', 'mp4' => 'video/mp4'];

ini_set('display_errors', '0');

/** The folder that holds works.json, the media, and unfinished uploads. */
function store(string $path = ''): string
{
    return dirname(rtrim($_SERVER['DOCUMENT_ROOT'], '/')) . '/' . STORE . ($path === '' ? '' : "/$path");
}

/** All works, newest first. Throws when the list is there but cannot be read, so it is never mistaken for an empty one. */
function works(): array
{
    if (!is_file(store('works.json'))) return [];
    return json_decode((string) file_get_contents(store('works.json')), true, 32, JSON_THROW_ON_ERROR);
}

/** Changes the list, one change at a time. The new file replaces the old one in a single step. */
function change(callable $edit): array
{
    $lock = fopen(store('lock'), 'c');
    if (!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException('the list is locked');
    $works = array_values($edit(works()));
    $json = json_encode($works, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
    if (file_put_contents(store('works.new'), $json) !== strlen($json) || !rename(store('works.new'), store('works.json'))) throw new RuntimeException('the list was not saved');
    fclose($lock);
    return $works;
}

function mediaUrl(string $file): string
{
    return "/works/media.php/$file";
}

function site(): string
{
    return 'https://thenouee.com';
}

function html(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
