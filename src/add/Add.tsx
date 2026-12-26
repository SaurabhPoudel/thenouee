import { useEffect, useRef, useState, type FormEvent } from 'react'
import { mediaUrl, type Work, type WorkMedia } from '../lib/works'
import { ask, Refused, start, upload, type Uploaded } from './api'
import { CannotUse, prepare } from './prepare'

const messages: Record<string, string> = {
  password: 'That password isn’t right.',
  wait: 'Too many wrong passwords. Try again in 15 minutes.',
  'no-password': 'The server has no password file yet. See “Our works” in the README.',
  'signed-out': 'You were signed out. Sign in again; what you filled in is still here.',
  space: 'The server is out of space.',
  missing: 'This may already be on the site. Reload the page to check before you try again.',
  gone: 'This one was deleted. Reload the page.',
}
const explain = (error: unknown) => {
  if (error instanceof CannotUse) return error.message
  console.error(error)
  return (error instanceof Refused && messages[error.reason]) || 'That didn’t go through. Check your connection and try again.'
}

/** The private page where new photos and videos are added to the site. */
export function Add() {
  const [works, setWorks] = useState<Work[]>([])
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'broken'>('loading')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<Work | null>(null)
  // A new form after each save, so nothing is left over from the last one.
  const [round, setRound] = useState(0)
  useEffect(() => { start().then((s) => { setWorks(s.works); setState(s.signedIn ? 'in' : 'out') }, () => setState('broken')) }, [])

  const failed = (error: unknown) => {
    if (error instanceof Refused && error.reason === 'signed-out') setState('out')
    return explain(error)
  }
  const edit = (w: Work | null) => { setEditing(w); setRound(round + 1); setNotice(''); scrollTo(0, 0) }
  const saved = (all: Work[], text: string) => { setWorks(all); edit(null); setNotice(text) }

  if (state === 'loading') return <p role="status" className="text-muted">Loading…</p>
  if (state === 'broken') return <p role="alert">The server didn’t answer. Reload the page to try again.</p>
  return (
    <>
      {state === 'out' && <SignIn onDone={(all) => { setWorks(all); setState('in') }} />}
      {/* Hidden, not removed, so a sign-out in the middle loses nothing. */}
      <div hidden={state === 'out'}>
        <Form key={round} work={editing} onStart={() => setNotice('')} onSaved={saved} onCancel={() => edit(null)} failed={failed} />
        <p role="status" className="mt-4 min-h-6">{notice}</p>
        <Existing works={works} onEdit={edit} onChange={setWorks} failed={failed} />
        <button type="button" className="link mt-14 text-muted" onClick={() => void ask('sign-out').finally(() => location.reload())}>Sign out</button>
      </div>
    </>
  )
}

function SignIn({ onDone }: { onDone: (works: Work[]) => void }) {
  const [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('')
    try { onDone(await ask('sign-in', { password })) } catch (x) { setError(explain(x)); setBusy(false) }
  }
  return (
    <form onSubmit={submit}>
      <h1 className="text-[2.7rem]">Add to Our works</h1>
      <label htmlFor="password" className="mt-8 block">Password</label>
      <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="field" />
      <p className="mt-2 text-muted">The one for info@thenouee.com, unless you set another.</p>
      <p role="alert" className="mt-2 min-h-6 text-[#a33a24]">{error}</p>
      <button type="submit" disabled={busy} className="btn mt-4 w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
}

interface FormProps { work: Work | null; onStart: () => void; onSaved: (works: Work[], notice: string) => void; onCancel: () => void; failed: (error: unknown) => string }
function Form({ work, onStart, onSaved, onCancel, failed }: FormProps) {
  const [title, setTitle] = useState(work?.title ?? ''), [details, setDetails] = useState(work?.details ?? '')
  const [kept, setKept] = useState<WorkMedia[]>(work?.media ?? []), [files, setFiles] = useState<File[]>([])
  const [sound, setSound] = useState(false), [progress, setProgress] = useState(''), [error, setError] = useState('')
  /** What is already on the server, so trying again doesn't send it twice. */
  const done = useRef(new Map<File, Uploaded>())
  const busy = progress !== ''
  const isVideo = (f: File) => /^video\//.test(f.type) || /\.(mov|mp4|m4v)$/i.test(f.name)

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError('')
    if (!title.trim()) return setError('Give it a name.')
    if (kept.length + files.length === 0) return setError('Choose at least one photo or video.')
    if (kept.length + files.length > 24) return setError('That’s more than 24 photos and videos. Split them over two entries.')
    onStart(); setProgress('Starting…')
    // Phones stop the page when the screen goes dark.
    const awake = await navigator.wakeLock?.request('screen').catch(() => null)
    let current = ''
    try {
      for (const [i, f] of files.entries()) {
        if (done.current.has(f)) continue
        current = f.name
        const say = (what: string) => (share: number) => setProgress(`${what} ${i + 1} of ${files.length}, ${Math.round(share * 100)}%`)
        say('Preparing')(0)
        const ready = await prepare(f, sound, say('Preparing'))
        say('Sending')(0)
        done.current.set(f, await upload(ready, say('Sending')))
      }
      current = ''
      setProgress('Publishing…')
      const all = await ask('save', { id: work?.id, title, details, keep: kept.map((m) => m.file), media: files.map((f) => done.current.get(f)) })
      onSaved(all, work ? 'Saved. It’s on the site now.' : 'Published. It’s on the site now.')
    } catch (x) {
      setError((x instanceof CannotUse ? `${current}: ` : '') + failed(x)); setProgress('')
    } finally { void awake?.release() }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="text-[2.7rem]">{work ? 'Change this work' : 'Add to Our works'}</h1>
      <p className="mt-3 text-muted">Real photos and videos only. The site tells visitors that nothing here is a rendering.</p>
      <fieldset disabled={busy} className="mt-8 disabled:opacity-60">
        <label className="relative grid min-h-32 place-content-center border border-dashed border-[#8f8a81] px-5 py-8 text-center focus-within:border-ink">
          <input type="file" multiple accept="image/*,video/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => { setFiles([...files, ...(e.target.files ?? [])]); e.target.value = '' }} />
          <span className="lead">{work ? 'Add more photos and videos' : 'Choose photos and videos'}</span>
          <span className="mt-1 text-muted">From your phone or computer. The first one is the cover.</span>
        </label>
        {kept.length + files.length > 0 && (
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {kept.map((m) => <Tile key={m.file} picture={mediaUrl(m.small)} video={m.type === 'video'} onRemove={() => setKept(kept.filter((x) => x !== m))} />)}
            {files.map((f, i) => <FileTile key={`${f.name}-${f.lastModified}-${i}`} file={f} video={isVideo(f)} onRemove={() => setFiles(files.filter((x) => x !== f))} />)}
          </ul>
        )}
        {files.some(isVideo) && (
          <label className="mt-4 flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={sound} onChange={(e) => { setSound(e.target.checked); done.current.clear() }} className="h-5 w-5 accent-ink" />Keep the sound
          </label>
        )}
        <label htmlFor="title" className="mt-7 block">Name</label>
        <input id="title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Tiger rug on the loom" className="field" />
        <label htmlFor="details" className="mt-7 block">Details <span className="text-muted">(optional)</span></label>
        <textarea id="details" rows={2} value={details} maxLength={400} onChange={(e) => setDetails(e.target.value)} placeholder="Size, wool and silk, where it was made" className="field" />
      </fieldset>
      <p role="alert" className="mt-4 min-h-6 text-[#a33a24]">{error}</p>
      <button type="submit" disabled={busy} className="btn mt-2 w-full tabular-nums">{busy ? progress : work ? 'Save' : 'Publish on the site'}</button>
      {busy ? <p className="mt-3 text-muted">Keep this page open until it’s done.</p> : work && <button type="button" onClick={onCancel} className="link mt-3">Cancel</button>}
    </form>
  )
}

function FileTile({ file, video, onRemove }: { file: File; video: boolean; onRemove: () => void }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (video) return
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file, video])
  return <Tile picture={url} video={video} name={file.name} onRemove={onRemove} />
}

function Tile({ picture, video, name, onRemove }: { picture: string; video: boolean; name?: string; onRemove: () => void }) {
  return (
    <li>
      <div className="relative aspect-square overflow-hidden bg-stone">
        {picture && <img src={picture} alt="" className="h-full w-full object-cover" />}
        {video && <span className={picture ? 'absolute bottom-0 left-0 bg-ground px-2 text-[13px]' : 'grid h-full place-content-center break-all p-2 text-center text-[13px]'}>{picture ? 'Video' : name}</span>}
      </div>
      <button type="button" onClick={onRemove} aria-label={`Remove ${name ?? (video ? 'this video' : 'this photo')}`} className="min-h-11 w-full text-left text-[14px] text-muted underline underline-offset-4">Remove</button>
    </li>
  )
}

function Existing({ works, onEdit, onChange, failed }: { works: Work[]; onEdit: (w: Work) => void; onChange: (works: Work[]) => void; failed: (error: unknown) => string }) {
  const [sure, setSure] = useState(''), [error, setError] = useState('')
  const act = async (what: 'first' | 'delete', id: string) => {
    setError('')
    try { onChange(await ask(what, { id })); setSure('') } catch (x) { setError(failed(x)) }
  }
  if (!works.length) return null
  return (
    <section className="mt-14">
      <h2 className="text-[2rem]">On the site now</h2>
      <p role="alert" className="mt-2 text-[#a33a24]">{error}</p>
      <ul className="mt-4 border-b border-line">
        {works.map((w, i) => (
          <li key={w.id} className="flex gap-4 border-t border-line py-4">
            <img src={mediaUrl(w.media[0].small)} alt="" loading="lazy" className="h-24 w-20 shrink-0 bg-stone object-cover" />
            <div className="min-w-0">
              <p className="[overflow-wrap:anywhere]">{w.title}</p>
              <div className="flex flex-wrap gap-x-5">
                {sure === w.id ? (
                  <>
                    <button type="button" onClick={() => void act('delete', w.id)} className="link text-[#a33a24]">Delete for good</button>
                    <button type="button" onClick={() => setSure('')} className="link">Keep it</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => onEdit(w)} className="link">Change</button>
                    {i > 0 && <button type="button" onClick={() => void act('first', w.id)} className="link">Move to top</button>}
                    <button type="button" onClick={() => setSure(w.id)} className="link">Delete</button>
                  </>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
