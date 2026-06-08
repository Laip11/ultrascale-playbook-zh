import type { Annotation } from '../types/annotation'
import { ANNOTATION_TYPE_LABELS } from '../types/annotation'
import { MarkdownEditor } from './MarkdownEditor'

interface AnnotationPanelProps {
  annotations: Annotation[]
  activeId: string | null
  importMessage: string | null
  onSelect: (id: string) => void
  onUpdate: (id: string, content: string) => void
  onRemove: (id: string) => void
  onExport: () => void
  onImport: (file: File, mode: 'merge' | 'replace') => void
}

function contentPlaceholder(type: Annotation['type']): string {
  if (type === 'summary') return '写下这段内容的总结…'
  if (type === 'highlight') return '可选：为高亮添加说明…'
  return '写下你的批注…'
}

export function AnnotationPanel({
  annotations,
  activeId,
  importMessage,
  onSelect,
  onUpdate,
  onRemove,
  onExport,
  onImport,
}: AnnotationPanelProps) {
  const handleImportClick = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json,.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      const mode = window.confirm('确定覆盖现有批注？\n\n确定 = 覆盖\n取消 = 合并') ? 'replace' : 'merge'
      onImport(file, mode)
    }
    input.click()
  }

  return (
    <aside className="annotation-panel">
      <div className="annotation-panel-header">
        <div>
          <h2>批注</h2>
          <p>{annotations.length} 条</p>
        </div>
        <div className="annotation-panel-actions">
          <button type="button" onClick={onExport}>
            导出
          </button>
          <button type="button" onClick={handleImportClick}>
            导入
          </button>
        </div>
      </div>

      {importMessage && <div className="annotation-import-msg">{importMessage}</div>}

      {annotations.length === 0 ? (
        <div className="annotation-empty">
          <p>选中正文文字后，可添加高亮、总结或批注。</p>
          <p>批注内容支持 Markdown，会显示在这里。</p>
        </div>
      ) : (
        <ul className="annotation-list">
          {annotations.map((item) => {
            const isActive = activeId === item.id
            return (
              <li
                key={item.id}
                className={`annotation-card ${isActive ? 'active' : ''}`}
                onClick={() => onSelect(item.id)}
              >
                <div className="annotation-card-meta">
                  <span className={`annotation-type type-${item.type}`}>
                    {ANNOTATION_TYPE_LABELS[item.type]}
                  </span>
                  <button
                    type="button"
                    className="annotation-delete"
                    onClick={(e) => {
                      e.stopPropagation()
                      onRemove(item.id)
                    }}
                  >
                    删除
                  </button>
                </div>

                <blockquote className="annotation-quote">{item.quote}</blockquote>

                <div
                  className="annotation-content"
                  onClick={(e) => isActive && e.stopPropagation()}
                >
                  <MarkdownEditor
                    value={item.content}
                    onChange={(value) => onUpdate(item.id, value)}
                    active={isActive}
                    rows={item.type === 'summary' ? 6 : 4}
                    placeholder={contentPlaceholder(item.type)}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
