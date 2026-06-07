import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Annotation, AnnotationType } from '../types/annotation'
import { HIGHLIGHT_COLORS } from '../types/annotation'
import {
  exportAnnotations,
  loadAnnotations,
  mergeAnnotations,
  parseImportFile,
  saveAnnotations,
} from '../lib/storage'

function createId(): string {
  return `ann-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function useAnnotations(docId: string) {
  const [allAnnotations, setAllAnnotations] = useState<Annotation[]>(() => loadAnnotations())
  const [activeId, setActiveId] = useState<string | null>(null)
  const [importMessage, setImportMessage] = useState<string | null>(null)
  const saveTimerRef = useRef<number | null>(null)

  const docAnnotations = useMemo(
    () => allAnnotations.filter((item) => item.docId === docId),
    [allAnnotations, docId],
  )

  useEffect(() => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current)
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveAnnotations(allAnnotations)
    }, 400)

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current)
      }
    }
  }, [allAnnotations])

  const addAnnotation = useCallback(
    (
      anchor: { quote: string; prefix: string; suffix: string },
      type: AnnotationType,
      content = '',
      color: string = HIGHLIGHT_COLORS[0].value,
    ) => {
      const now = Date.now()
      const annotation: Annotation = {
        id: createId(),
        docId,
        type,
        quote: anchor.quote,
        prefix: anchor.prefix,
        suffix: anchor.suffix,
        color: type === 'highlight' ? color : undefined,
        content,
        createdAt: now,
        updatedAt: now,
      }

      setAllAnnotations((prev) => [...prev, annotation])
      setActiveId(annotation.id)
      return annotation
    },
    [docId],
  )

  const updateAnnotation = useCallback(
    (id: string, patch: Partial<Pick<Annotation, 'content' | 'color' | 'type'>>) => {
      setAllAnnotations((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item,
        ),
      )
    },
    [],
  )

  const removeAnnotation = useCallback((id: string) => {
    setAllAnnotations((prev) => prev.filter((item) => item.id !== id))
    setActiveId((current) => (current === id ? null : current))
  }, [])

  const handleExport = useCallback(() => {
    exportAnnotations(allAnnotations)
  }, [allAnnotations])

  const handleImport = useCallback(async (file: File, mode: 'merge' | 'replace') => {
    const text = await file.text()
    const incoming = parseImportFile(text)
    setAllAnnotations((prev) => mergeAnnotations(prev, incoming, mode))
    setImportMessage(`已${mode === 'merge' ? '合并' : '覆盖'}导入 ${incoming.length} 条批注`)
    window.setTimeout(() => setImportMessage(null), 3000)
  }, [])

  return {
    allAnnotations,
    docAnnotations,
    activeId,
    setActiveId,
    addAnnotation,
    updateAnnotation,
    removeAnnotation,
    handleExport,
    handleImport,
    importMessage,
  }
}
