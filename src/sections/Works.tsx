import { mediaUrl, useWorks } from '../lib/works'

const shown = 6

/** The newest real photos and videos. Left out while there are none. The prerendered page only points to them, because they change without a new build. */
export function Works() {
  const works = useWorks()
  if (!import.meta.env.SSR && !works?.length) return null
  const latest = (works ?? []).slice(0, shown)
  const columns = ['max-w-[560px]', 'max-w-[1120px] sm:grid-cols-2', 'grid-cols-2 lg:grid-cols-3'][Math.min(latest.length, 3) - 1]
  return (
    <section id="works" className="gutter scroll-mt-[72px] pt-[clamp(110px,20vh,220px)] text-center">
      <h2>Our works</h2>
      <p className="mx-auto mt-6 max-w-[44ch] text-[16px] leading-relaxed">Real rugs, photographed and filmed as they are. No renderings here.</p>
      <ul className={`mx-auto mt-16 grid gap-x-4 gap-y-12 sm:gap-x-6 md:mt-24 ${columns}`}>
        {latest.map((w) => (
          <li key={w.id}>
            <a href={`/works/#${w.id}`} className="group block">
              <span className="block overflow-hidden bg-stone">
                <img src={mediaUrl(w.media[0].small)} alt={w.title} loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.018]" />
              </span>
              <span className="lead mt-5 block">{w.title}</span>
              <span className="mt-1.5 block text-muted">{contents(w.media)}</span>
            </a>
          </li>
        ))}
      </ul>
      <a href="/works/" className="link mt-12">See all our works</a>
    </section>
  )
}

function contents(media: { type: string }[]) {
  const videos = media.filter((m) => m.type === 'video').length, photos = media.length - videos
  const count = (n: number, word: string) => n > 0 && `${n} ${word}${n > 1 ? 's' : ''}`
  return [count(photos, 'photo'), count(videos, 'video')].filter(Boolean).join(', ')
}
