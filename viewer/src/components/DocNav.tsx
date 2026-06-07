import type { TocItem } from '../lib/docs'

interface DocNavProps {
  docs: { id: string; title: string }[]
  activeDocId: string
  toc: TocItem[]
  onDocChange: (docId: string) => void
  onTocClick: (headingId: string) => void
}

export function DocNav({ docs, activeDocId, toc, onDocChange, onTocClick }: DocNavProps) {
  return (
    <aside className="doc-nav">
      <div className="doc-nav-header">
        <h1>UltraScale Playbook</h1>
        <p>交互式阅读批注器</p>
      </div>

      <section className="doc-nav-section">
        <h2>文档</h2>
        <ul className="doc-list">
          {docs.map((doc) => (
            <li key={doc.id}>
              <button
                type="button"
                className={doc.id === activeDocId ? 'active' : ''}
                onClick={() => onDocChange(doc.id)}
              >
                {doc.title}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="doc-nav-section doc-nav-toc">
        <h2>目录</h2>
        {toc.length === 0 ? (
          <p className="doc-nav-empty">暂无目录</p>
        ) : (
          <ul className="toc-list">
            {toc.map((item) => (
              <li key={`${item.id}-${item.text}`} data-level={item.level}>
                <button type="button" onClick={() => onTocClick(item.id)}>
                  {item.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  )
}
