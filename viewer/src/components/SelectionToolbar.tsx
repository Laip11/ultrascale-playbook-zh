import type { AnnotationType } from '../types/annotation'
import { ANNOTATION_TYPE_LABELS, HIGHLIGHT_COLORS } from '../types/annotation'

interface SelectionToolbarProps {
  x: number
  y: number
  onAction: (type: AnnotationType, color?: string) => void
  onClose: () => void
}

export function SelectionToolbar({ x, y, onAction, onClose }: SelectionToolbarProps) {
  return (
    <div
      className="selection-toolbar"
      style={{ left: x, top: y }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="selection-toolbar-group">
        {HIGHLIGHT_COLORS.map((color) => (
          <button
            key={color.id}
            type="button"
            className="selection-toolbar-color"
            title={`高亮 · ${color.label}`}
            style={{ backgroundColor: color.value }}
            onClick={() => onAction('highlight', color.value)}
          />
        ))}
      </div>
      <div className="selection-toolbar-divider" />
      <button type="button" onClick={() => onAction('summary')}>
        {ANNOTATION_TYPE_LABELS.summary}
      </button>
      <button type="button" onClick={() => onAction('note')}>
        {ANNOTATION_TYPE_LABELS.note}
      </button>
      <button type="button" className="selection-toolbar-close" onClick={onClose}>
        ×
      </button>
    </div>
  )
}
