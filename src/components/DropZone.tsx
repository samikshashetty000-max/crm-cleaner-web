import { useRef, useState, type DragEvent } from 'react'

interface Props {
  onLoad: (file: { name: string; text: string }) => void
}

const MAX_BYTES = 20 * 1024 * 1024

export function DropZone({ onLoad }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const readFile = async (file: File | undefined) => {
    if (!file) return
    if (!/\.(csv|txt)$/i.test(file.name) && file.type !== 'text/csv') {
      setError(`“${file.name}” doesn't look like a CSV file.`)
      return
    }
    if (file.size > MAX_BYTES) {
      setError('That file is over 20 MB. Split it into smaller files first.')
      return
    }
    setError('')
    onLoad({ name: file.name, text: await file.text() })
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    void readFile(e.dataTransfer.files[0])
  }

  return (
    <div>
      <div
        className={`dropzone${dragging ? ' dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="drop-icon" aria-hidden="true">
          ⇪
        </div>
        <p>
          <strong>Drag a CSV here</strong> or{' '}
          <button type="button" className="link" onClick={() => input.current?.click()}>
            browse your files
          </button>
        </p>
        <p className="muted small">First row must be the header. Up to 20 MB.</p>
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          className="visually-hidden"
          aria-label="Upload CSV file"
          onChange={(e) => {
            void readFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
