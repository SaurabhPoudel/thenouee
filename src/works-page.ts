import './styles'

// Until it is played, a video shows its still and a quiet button instead of the browser's own bar.
for (const video of document.querySelectorAll('video')) {
  const play = document.createElement('button')
  play.type = 'button'
  play.className = 'absolute inset-0 grid w-full place-items-center'
  play.setAttribute('aria-label', `Play ${video.getAttribute('aria-label')}`)
  play.innerHTML = '<span class="bg-ground px-6 py-3 transition-colors duration-300 [button:hover>&]:bg-ink [button:hover>&]:text-ground">Play video</span>'
  play.onclick = () => { video.controls = true; play.remove(); video.focus(); void video.play() }
  video.controls = false
  video.after(play)
}
