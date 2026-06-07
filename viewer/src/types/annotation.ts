export type AnnotationType = 'highlight' | 'summary' | 'note'

export interface Annotation {
  id: string
  docId: string
  type: AnnotationType
  quote: string
  prefix: string
  suffix: string
  color?: string
  content: string
  createdAt: number
  updatedAt: number
}

export interface AnnotationExport {
  version: 1
  annotations: Annotation[]
  exportedAt: string
}

export const HIGHLIGHT_COLORS = [
  { id: 'yellow', label: '黄', value: '#fef08a' },
  { id: 'green', label: '绿', value: '#bbf7d0' },
  { id: 'blue', label: '蓝', value: '#bfdbfe' },
] as const

export const ANNOTATION_TYPE_LABELS: Record<AnnotationType, string> = {
  highlight: '高亮',
  summary: '总结',
  note: '批注',
}
