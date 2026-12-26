<?php
// The "Our works" page. It is written out here on the server, so search engines and AI assistants see every photo and caption.
// Its frame is works/page.html in the repository, which the build turns into page.html beside this file.
declare(strict_types=1);
require __DIR__ . '/store.php';

const FULL_ROW = 2.1; // width over height of a comfortable row

/** Splits photos and videos of any shape into rows of one to three, in order, so that each row is close to FULL_ROW. */
function rows(array $media): array
{
    $best = [[0.0, []]];
    for ($end = 1; $end <= count($media); $end++) {
        $best[$end] = [INF, []];
        for ($size = 1; $size <= min(3, $end); $size++) {
            $row = array_slice($media, $end - $size, $size, true);
            $cost = $best[$end - $size][0] + (shape($row) - FULL_ROW) ** 2;
            if ($cost < $best[$end][0]) $best[$end] = [$cost, [...$best[$end - $size][1], $row]];
        }
    }
    return end($best)[1];
}

/** Width over height of a row whose pictures share one height. */
function shape(array $row): float
{
    return array_sum(array_map(fn ($m) => $m['width'] / $m['height'], $row));
}

$works = works();
$url = site() . '/works/';

$body = '';
foreach ($works as $w) {
    $count = count($w['media']);
    $media = '';
    foreach (rows($w['media']) as $row) {
        $media .= '<div class="mx-auto flex w-full flex-col gap-3 sm:flex-row sm:gap-5 lg:gap-7" style="max-width:' . round(shape($row) * 760) . 'px">';
        foreach ($row as $i => $m) {
            $alt = $w['title'] . ($count > 1 ? ', ' . $m['type'] . ' ' . ($i + 1) . ' of ' . $count : '');
            $size = "width=\"{$m['width']}\" height=\"{$m['height']}\"";
            [$file, $small] = [html(mediaUrl($m['file'])), html(mediaUrl($m['small']))];
            $piece = $m['type'] === 'video'
                ? "<video controls playsinline preload=\"none\" poster=\"$small\" $size aria-label=\"" . html($alt) . "\" class=\"h-auto w-full\"><source src=\"$file\" type=\"video/mp4\"></video>"
                : "<img src=\"$file\" srcset=\"$small " . (int) round($m['width'] * min(1, 900 / max($m['width'], $m['height']))) . "w, $file {$m['width']}w\" sizes=\"(min-width: 640px) 50vw, 100vw\" $size alt=\"" . html($alt) . '" loading="lazy" class="h-auto w-full">';
            // Each takes width in proportion to its shape, so the row ends level without cropping anything.
            $media .= '<div class="relative min-w-0 sm:basis-0" style="flex-grow:' . round(100 * $m['width'] / $m['height']) . "\">$piece</div>";
        }
        $media .= '</div>';
    }
    $details = $w['details'] === '' ? '' : '<p class="mx-auto mt-4 max-w-[52ch] text-muted">' . html($w['details']) . '</p>';
    $body .= '<article id="' . html($w['id']) . '" class="scroll-mt-10 border-t border-line pb-[clamp(60px,11vh,120px)] pt-12 md:pt-16">'
        . '<div class="mb-10 text-center md:mb-14"><h2 class="text-[clamp(2rem,1.4rem+2vw,3.4rem)]">' . html($w['title']) . "</h2>$details</div><div class=\"grid gap-3 bg-stone p-3 sm:gap-5 sm:p-8 lg:gap-7 lg:p-14\">$media</div></article>";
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
