<?php
// The "Our works" page. It is written out here on the server, so search engines and AI assistants see every photo and caption.
// Its frame is works/page.html in the repository, which the build turns into page.html beside this file.
declare(strict_types=1);
require __DIR__ . '/store.php';

$works = works();
$url = site() . '/works/';

$body = '';
foreach ($works as $w) {
    $count = count($w['media']);
    $media = '';
    foreach ($w['media'] as $i => $m) {
        $alt = $w['title'] . ($count > 1 ? ', ' . $m['type'] . ' ' . ($i + 1) . ' of ' . $count : '');
        $size = "width=\"{$m['width']}\" height=\"{$m['height']}\"";
        [$file, $small] = [html(mediaUrl($m['file'])), html(mediaUrl($m['small']))];
        $piece = $m['type'] === 'video'
            ? "<video controls playsinline preload=\"none\" poster=\"$small\" $size aria-label=\"" . html($alt) . "\" class=\"h-auto w-full bg-stone\"><source src=\"$file\" type=\"video/mp4\"></video>"
            : "<img src=\"$file\" srcset=\"$small " . (int) round($m['width'] * min(1, 900 / max($m['width'], $m['height']))) . "w, $file {$m['width']}w\" sizes=\"(min-width: 640px) 50vw, 100vw\" $size alt=\"" . html($alt) . '" loading="lazy" class="h-auto w-full bg-stone">';
        $media .= "<div class=\"mb-4 break-inside-avoid sm:mb-6\">$piece</div>";
    }
    $layout = $count > 1 ? 'sm:columns-2 sm:gap-6' : 'mx-auto max-w-[760px]';
    $details = $w['details'] === '' ? '' : '<p class="mx-auto mt-4 max-w-[52ch] text-muted">' . html($w['details']) . '</p>';
    $body .= '<article id="' . html($w['id']) . '" class="scroll-mt-10 border-t border-line pb-[clamp(60px,11vh,120px)] pt-12 md:pt-16">'
        . '<div class="mb-10 text-center md:mb-14"><h2 class="text-[clamp(2rem,1.4rem+2vw,3.4rem)]">' . html($w['title']) . "</h2>$details</div><div class=\"$layout\">$media</div></article>";
}
if (!$works) $body = '<p class="lead border-t border-line py-24 text-center">The first photographs are on their way.</p>';

$head = '<meta name="robots" content="noindex">';
if ($works) {
    $things = [];
    foreach ($works as $w) {
        foreach ($w['media'] as $m) {
            $about = ['name' => $w['title'], 'description' => $w['details'] ?: $w['title'], 'contentUrl' => site() . mediaUrl($m['file']), 'uploadDate' => $m['added']];
            $things[] = $m['type'] === 'video'
                ? ['@type' => 'VideoObject', 'thumbnailUrl' => site() . mediaUrl($m['small'])] + $about
                : ['@type' => 'ImageObject', 'width' => $m['width'], 'height' => $m['height'], 'creditText' => 'Nouée', 'creator' => ['@id' => site() . '/#organization']] + $about;
        }
    }
    $data = [
        '@context' => 'https://schema.org', '@type' => 'CollectionPage', '@id' => $url, 'url' => $url, 'name' => 'Our works', 'inLanguage' => 'en',
        'publisher' => ['@type' => 'Organization', '@id' => site() . '/#organization', 'name' => 'Nouée', 'url' => site() . '/'], 'hasPart' => $things,
    ];
    $cover = $works[0]['media'][0];
    $head = '<meta property="og:image" content="' . html(site() . mediaUrl($cover['type'] === 'video' ? $cover['small'] : $cover['file'])) . '">'
        . '<script type="application/ld+json">' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . '</script>';
}
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo strtr((string) file_get_contents(__DIR__ . '/page.html'), ['<!--works-head-->' => $head, '<!--works-->' => $body]);
