import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Annotation, AnnotationType } from '../types/annotation'
import {
  applyHighlights,
  buildHighlightSignature,
  extractSelectionAnchor,
  getAnnotationOrder,
  isAnnotatableSelection,
  scrollToAnnotation,
} from '../lib/textAnchor'
import { MarkdownContent } from './MarkdownContent'
import { SelectionToolbar } from './SelectionToolbar'

interface MarkdownViewerProps {
  content: string
  annotations: Annotation[]
  activeId: string | null
  onAddAnnotation: (
    anchor: { quote: string; prefix: string; suffix: string },
    type: AnnotationType,
    content?: string,
    color?: string,
  ) => void
  onActiveChange: (id: string | null) => void
  onOrderedChange?: (annotations: Annotation[]) => void
}

interface ToolbarState {
  x: number
  y: number
  anchor: { quote: string; prefix: string; suffix: string }
}

export function MarkdownViewer({
  content,
  annotations,
  activeId,
  onAddAnnotation,
  onActiveChange,
  onOrderedChange,
}: MarkdownViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activeIdRef = useRef(activeId)
  const [toolbar, setToolbar] = useState<ToolbarState | null>(null)
  const [unmatchedCount, setUnmatchedCount] = useState(0)

  const highlightSignature = useMemo(
    () => buildHighlightSignature(annotations),
    [annotations],
  )

  activeIdRef.current = activeId

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let cancelled = false
    const frame = requestAnimationFrame(() => {
      if (cancelled || !containerRef.current) return

      const result = applyHighlights(containerRef.current, annotations)
      setUnmatchedCount(result.unmatched.length)
      const ordered = getAnnotationOrder(containerRef.current, annotations)
      onOrderedChange?.(ordered)
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [content, highlightSignature, annotations, onOrderedChange])

  useEffect(() => {
    if (!activeId || !containerRef.current) return
    scrollToAnnotation(containerRef.current, activeId)
  }, [activeId])

  useEffect(() => {
    const container = containerRef.current
    if (!container || annotations.length === 0) return

    let raf = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (raf) cancelAnimationFrame(raf)
        raf = requestAnimationFrame(() => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

          const top = visible[0]
          if (!top) return
          const id = top.target.getAttribute('data-ann-id')
          if (id && id !== activeIdRef.current) {
            onActiveChange(id)
          }
        })
      },
      { root: null, threshold: [0.5] },
    )

    container.querySelectorAll('mark[data-ann-id]').forEach((mark) => observer.observe(mark))
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [highlightSignature, annotations.length, onActiveChange])

  const handleMouseUp = useCallback(() => {
    const container = containerRef.current
    if (!container) return

    const selection = window.getSelection()
    if (!selection || !isAnnotatableSelection(container, selection)) {
      setToolbar(null)
      return
    }

    const anchor = extractSelectionAnchor(container, selection)
    if (!anchor) {
      setToolbar(null)
      return
    }

    const range = selection.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    setToolbar({
      x: rect.left + rect.width / 2,
      y: rect.top - 12,
      anchor,
    })
  }, [])

  const handleToolbarAction = (type: AnnotationType, color?: string) => {
    if (!toolbar) return
    onAddAnnotation(toolbar.anchor, type, '', color)
    setToolbar(null)
    window.getSelection()?.removeAllRanges()
  }

  return (
    <main className="markdown-viewer" onMouseUp={handleMouseUp}>
      <div className="markdown-viewer-inner">
        {unmatchedCount > 0 && (
          <div className="markdown-warning">
            有 {unmatchedCount} 条批注未能匹配到正文（文档可能已更新）
          </div>
        )}
        <div ref={containerRef} className="markdown-body">
          <MarkdownContent content={content} />
        </div>
      </div>

      {toolbar && (
        <SelectionToolbar
          x={toolbar.x}
          y={toolbar.y}
          onAction={handleToolbarAction}
          onClose={() => setToolbar(null)}
        />
      )}
    </main>
  )
}
