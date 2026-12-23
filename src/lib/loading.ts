/** Lifts the loading screen once the opening picture and the typefaces are here, or after eight seconds on a very slow line. */
export async function finishLoading() {
  const screen = document.getElementById('loading')
  if (!screen) return
  // React draws the page on the next frames.
  while (!document.querySelector('#top img')) await new Promise(requestAnimationFrame)
  const picture = document.querySelector<HTMLImageElement>('#top img')!
  const ready = Promise.allSettled([
    picture.decode(),
    ...['500 1em "Cormorant Garamond"', '400 1em Inter', '500 1em Inter'].map((f) => document.fonts.load(f)),
  ])
  await Promise.race([ready, new Promise((r) => setTimeout(r, 8000))])
  screen.classList.add('done')
  setTimeout(() => screen.remove(), 700)
}
