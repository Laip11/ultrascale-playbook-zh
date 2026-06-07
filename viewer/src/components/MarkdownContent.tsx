import { memo, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'

import 'katex/dist/katex.min.css'

const remarkPlugins = [remarkGfm, remarkMath]
const rehypePlugins = [rehypeKatex, rehypeSlug]

function childrenToText(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children)
  if (Array.isArray(children)) return children.map(childrenToText).join('')
  if (children && typeof children === 'object' && 'props' in children) {
    const props = (children as { props?: { children?: ReactNode } }).props
    return childrenToText(props?.children ?? '')
  }
  return ''
}

const markdownComponents = {
  blockquote({ children, ...props }: { children?: ReactNode }) {
    const text = childrenToText(children)
    const isEditorNote = text.includes('编者注')
    return (
      <blockquote {...props} className={isEditorNote ? 'editor-note' : undefined}>
        {children}
      </blockquote>
    )
  },
  code({
    className,
    children,
    ...props
  }: {
    className?: string
    children?: ReactNode
  }) {
    const match = /language-(\w+)/.exec(className || '')
    const code = String(children).replace(/\n$/, '')
    if (match) {
      return (
        <pre className="code-block" data-language={match[1]}>
          <code className={className}>{code}</code>
        </pre>
      )
    }
    return (
      <code className={className} {...props}>
        {children}
      </code>
    )
  },
  img({
    src,
    alt,
    ...props
  }: {
    src?: string
    alt?: string
  }) {
    return (
      <img {...props} src={src} alt={alt ?? ''} loading="lazy" decoding="async" className="markdown-image" />
    )
  },
}

interface MarkdownContentProps {
  content: string
}

export const MarkdownContent = memo(function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <ReactMarkdown
      remarkPlugins={remarkPlugins}
      rehypePlugins={rehypePlugins}
      components={markdownComponents}
    >
      {content}
    </ReactMarkdown>
  )
})
