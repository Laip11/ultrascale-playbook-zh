import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

const remarkPlugins = [remarkGfm, remarkMath]
const rehypePlugins = [rehypeKatex]

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  active: boolean
  placeholder?: string
  rows?: number
}

export function MarkdownEditor({
  value,
  onChange,
  active,
  placeholder = '支持 Markdown 格式…',
  rows = 4,
}: MarkdownEditorProps) {
  const [draft, setDraft] = useState(value)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setDraft(value)
  }, [value])

  useEffect(() => {
    if (!active) return
    textareaRef.current?.focus()
    const len = textareaRef.current?.value.length ?? 0
    textareaRef.current?.setSelectionRange(len, len)
  }, [active])

  useEffect(() => {
    if (!active) return
    const timer = window.setTimeout(() => {
      if (draft !== value) onChange(draft)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [active, draft, value, onChange])

  const commit = () => {
    if (draft !== value) onChange(draft)
  }

  return (
    <div className={`md-field ${active ? 'is-editing' : 'is-viewing'}`}>
      {active ? (
        <textarea
          ref={textareaRef}
          className="md-field-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          placeholder={placeholder}
          rows={rows}
        />
      ) : (
        <div className="md-field-view" aria-label="批注内容">
          {value.trim() ? (
            <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins}>
              {value}
            </ReactMarkdown>
          ) : (
            <p className="md-field-placeholder">{placeholder}</p>
          )}
        </div>
      )}
    </div>
  )
}
