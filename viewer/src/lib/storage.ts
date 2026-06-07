import type { Annotation, AnnotationExport } from '../types/annotation'

const STORAGE_KEY = 'ultrascale-annotations'

export function loadAnnotations(): Annotation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Annotation[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveAnnotations(annotations: Annotation[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(annotations))
}

export function exportAnnotations(annotations: Annotation[]): void {
  const payload: AnnotationExport = {
    version: 1,
    annotations,
    exportedAt: new Date().toISOString(),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `ultrascale-annotations-${date}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

export function parseImportFile(text: string): Annotation[] {
  const parsed = JSON.parse(text) as AnnotationExport | Annotation[]
  if (Array.isArray(parsed)) return parsed
  if (parsed && Array.isArray(parsed.annotations)) return parsed.annotations
  throw new Error('无效的批注文件格式')
}

export function mergeAnnotations(
  existing: Annotation[],
  incoming: Annotation[],
  mode: 'merge' | 'replace',
): Annotation[] {
  if (mode === 'replace') return incoming

  const byId = new Map(existing.map((item) => [item.id, item]))
  for (const item of incoming) {
    byId.set(item.id, item)
  }
  return Array.from(byId.values())
}
