import { useRef, useState } from 'react'
import { site } from '../config/site'
import { Icon } from './Icon'

const { maxFiles, maxMb, accept } = site.upload
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`)

export function FileDrop({ files, onChange }: { files: File[]; onChange: (f: File[]) => void }) {
  const [over, setOver] = useState(false)
  const [problem, setProblem] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const add = (list: FileList | null) => {
    const next = [...files]
    let issue = ''
    for (const f of list ?? []) {
      if (!f.type.startsWith('image/') && f.type !== 'application/pdf') issue = `${f.name} is not an image or a PDF.`
      else if (next.reduce((sum, x) => sum + x.size, f.size) > maxMb * 1e6) issue = `${f.name} would take your files over ${maxMb} MB in total.`
      else if (next.length >= maxFiles) issue = `You can attach up to ${maxFiles} files.`
      else if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f)
    }
    setProblem(issue)
    onChange(next)
    if (input.current) input.current.value = ''
  }

  return (
    <div>
      <label
        htmlFor="brief-files"
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}
        className={`relative block border border-dashed px-5 py-7 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-ink ${over ? 'border-ink bg-white' : 'border-[#a9a297] hover:border-ink'}`}
      >
        <span className="block text-[15px] font-medium">Add a room photo or moodboard</span>
        <span className="mt-1 block text-sm text-muted">Drop files here or browse. Images or PDF, up to {maxMb} MB in total.</span>
        <input ref={input} id="brief-files" type="file" multiple accept={accept} onChange={(e) => add(e.target.files)} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
      {problem && <p role="alert" className="mt-2 text-sm text-[#a33a24]">{problem}</p>}
      <ul>
        {files.map((f, i) => (
          <li key={f.name + f.size} className="flex items-center gap-3 border-b border-line py-1 text-[15px]">
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <span className="text-sm text-muted">{size(f.size)}</span>
            <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, k) => k !== i))} className="grid h-11 w-11 place-items-center text-muted hover:text-ink"><Icon d="M4 4l8 8M12 4l-8 8" /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}
