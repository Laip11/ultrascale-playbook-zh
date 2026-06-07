import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnnotationPanel } from './components/AnnotationPanel'
import { DocNav } from './components/DocNav'
import { Layout } from './components/Layout'
import { MarkdownViewer } from './components/MarkdownViewer'
import { DOC_LIST, extractToc, loadDocContent } from './lib/docs'
import { scrollToAnnotation } from './lib/textAnchor'
import { useAnnotations } from './hooks/useAnnotations'
import type { Annotation } from './types/annotation'

function App() {
  const [activeDocId, setActiveDocId] = useState(DOC_LIST[0]?.id ?? 'part1')
  const [docContent, setDocContent] = useState('')
  const [loadingDoc, setLoadingDoc] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [orderedAnnotations, setOrderedAnnotations] = useState<Annotation[]>([])

  useEffect(() => {
    let cancelled = false
    setLoadingDoc(true)
    setLoadError(null)

    loadDocContent(activeDocId)
      .then((content) => {
        if (!cancelled) {
          setDocContent(content)
          setLoadingDoc(false)
        }
      })
      .catch((error: Error) => {
        if (!cancelled) {
          setLoadError(error.message)
          setLoadingDoc(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeDocId])

  const toc = useMemo(() => extractToc(docContent), [docContent])

  const {
    docAnnotations,
    activeId,
    setActiveId,
    addAnnotation,
    updateAnnotation,
    removeAnnotation,
    handleExport,
    handleImport,
    importMessage,
  } = useAnnotations(activeDocId)

  const panelAnnotations =
    orderedAnnotations.length > 0 ? orderedAnnotations : docAnnotations

  const handleOrderedChange = useCallback((ordered: Annotation[]) => {
    setOrderedAnnotations(ordered)
  }, [])

  const handleTocClick = (headingId: string) => {
    const el = document.getElementById(headingId)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handlePanelSelect = (id: string) => {
    setActiveId(id)
    const container = document.querySelector('.markdown-body')
    if (container instanceof HTMLElement) {
      scrollToAnnotation(container, id)
    }
  }

  if (DOC_LIST.length === 0) {
    return <div className="app-error">未找到文档，请检查 docs/ 目录。</div>
  }

  return (
    <Layout
      nav={
        <DocNav
          docs={DOC_LIST}
          activeDocId={activeDocId}
          toc={toc}
          onDocChange={(docId) => {
            setActiveDocId(docId)
            setActiveId(null)
            setOrderedAnnotations([])
          }}
          onTocClick={handleTocClick}
        />
      }
      content={
        loadingDoc ? (
          <main className="markdown-viewer">
            <div className="doc-loading">正在加载文档…</div>
          </main>
        ) : loadError ? (
          <main className="markdown-viewer">
            <div className="app-error">{loadError}</div>
          </main>
        ) : (
          <MarkdownViewer
            key={activeDocId}
            content={docContent}
            annotations={docAnnotations}
            activeId={activeId}
            onAddAnnotation={addAnnotation}
            onActiveChange={setActiveId}
            onOrderedChange={handleOrderedChange}
          />
        )
      }
      panel={
        <AnnotationPanel
          annotations={panelAnnotations}
          activeId={activeId}
          importMessage={importMessage}
          onSelect={handlePanelSelect}
          onUpdate={(id, content) => updateAnnotation(id, { content })}
          onRemove={removeAnnotation}
          onExport={handleExport}
          onImport={handleImport}
        />
      }
    />
  )
}

export default App
