<?php
// Tells search engines about the works page and its photos and videos. Named in robots.txt.
declare(strict_types=1);
require __DIR__ . '/store.php';

$works = works();
if (!$works) {
    http_response_code(404);
    exit;
}
header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>', "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">';
$changed = max(array_merge(...array_map(fn ($w) => array_column($w['media'], 'added'), $works)));
echo '<url><loc>', site(), '/works/</loc><lastmod>', html($changed), '</lastmod>';
foreach ($works as $w) {
    foreach ($w['media'] as $m) {
        if ($m['type'] === 'photo') {
            echo '<image:image><image:loc>', site(), html(mediaUrl($m['file'])), '</image:loc></image:image>';
        } else {
            echo '<video:video><video:thumbnail_loc>', site(), html(mediaUrl($m['small'])), '</video:thumbnail_loc><video:title>', html($w['title']), '</video:title>',
                '<video:description>', html($w['details'] ?: $w['title']), '</video:description><video:content_loc>', site(), html(mediaUrl($m['file'])), '</video:content_loc></video:video>';
        }
    }
}
echo '</url></urlset>';
