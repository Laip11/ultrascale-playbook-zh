import type { Annotation } from '../types/annotation'

const CONTEXT_LEN = 32
const SKIP_SELECTOR = 'pre, code, .katex, .katex-display, .katex-mathml'

export interface SelectionAnchor {
  quote: string
  prefix: string
  suffix: string
}

export function isAnnotatableSelection(container: HTMLElement, selection: Selection): boolean {
  if (!selection.rangeCount || selection.isCollapsed) return false

  const range = selection.getRangeAt(0)
  if (!container.contains(range.commonAncestorContainer)) return false

  const quote = selection.toString().trim()
  if (!quote) return false

  const startEl =
    range.startContainer.nodeType === Node.TEXT_NODE
      ? range.startContainer.parentElement
      : (range.startContainer as Element)
  const endEl =
    range.endContainer.nodeType === Node.TEXT_NODE
      ? range.endContainer.parentElement
      : (range.endContainer as Element)

  if (!startEl || !endEl) return false
  if (startEl.closest(SKIP_SELECTOR) || endEl.closest(SKIP_SELECTOR)) return false
  if (startEl.closest('mark[data-ann-id]') || endEl.closest('mark[data-ann-id]')) return false

  return true
}

export function extractSelectionAnchor(
  container: HTMLElement,
  selection: Selection,
): SelectionAnchor | null {
  if (!isAnnotatableSelection(container, selection)) return null

  const quote = selection.toString().trim()
  const fullText = container.textContent ?? ''
  const start = fullText.indexOf(quote)
  if (start === -1) return null

  const prefix = fullText.slice(Math.max(0, start - CONTEXT_LEN), start)
  const suffix = fullText.slice(start + quote.length, start + quote.length + CONTEXT_LEN)

  return { quote, prefix, suffix }
}

interface TextNodeIndex {
  node: Text
  start: number
  end: number
}

function buildTextNodeIndex(root: HTMLElement): { text: string; nodes: TextNodeIndex[] } {
  const nodes: TextNodeIndex[] = []
  let text = ''

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      if (parent.closest('mark[data-ann-id]')) return NodeFilter.FILTER_REJECT
      if (parent.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })

  let current = walker.nextNode()
  while (current) {
    const value = current.textContent ?? ''
    nodes.push({ node: current as Text, start: text.length, end: text.length + value.length })
    text += value
    current = walker.nextNode()
  }

  return { text, nodes }
}

function findMatchIndex(text: string, annotation: Annotation): number {
  const { quote, prefix, suffix } = annotation
  if (!quote) return -1

  let searchFrom = 0
  while (searchFrom < text.length) {
    const idx = text.indexOf(quote, searchFrom)
    if (idx === -1) return -1

    const actualPrefix = text.slice(Math.max(0, idx - CONTEXT_LEN), idx)
    const actualSuffix = text.slice(idx + quote.length, idx + quote.length + CONTEXT_LEN)

    const prefixMatch =
      !prefix || actualPrefix.endsWith(prefix) || prefix.endsWith(actualPrefix)
    const suffixMatch =
      !suffix || actualSuffix.startsWith(suffix) || suffix.startsWith(actualSuffix)

    if (prefixMatch && suffixMatch) return idx

    searchFrom = idx + 1
  }

  return -1
}

function rangeFromOffsets(
  nodes: TextNodeIndex[],
  start: number,
  end: number,
): Range | null {
  let startNode: Text | null = null
  let endNode: Text | null = null
  let startOffset = 0
  let endOffset = 0

  for (const entry of nodes) {
    if (!startNode && start >= entry.start && start <= entry.end) {
      startNode = entry.node
      startOffset = start - entry.start
    }
    if (end >= entry.start && end <= entry.end) {
      endNode = entry.node
      endOffset = end - entry.start
      break
    }
  }

  if (!startNode || !endNode) return null

  const range = document.createRange()
  range.setStart(startNode, startOffset)
  range.setEnd(endNode, endOffset)
  return range
}

function unwrapMarks(root: HTMLElement): void {
  const marks = root.querySelectorAll('mark[data-ann-id]')
  if (marks.length === 0) return

  marks.forEach((mark) => {
    const parent = mark.parentNode
    if (!parent) return
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark)
    }
    parent.removeChild(mark)
  })
  root.normalize()
}

function wrapRange(range: Range, annotation: Annotation): void {
  const mark = document.createElement('mark')
  mark.dataset.annId = annotation.id
  mark.className = 'ann-mark'
  if (annotation.color) {
    mark.style.backgroundColor = annotation.color
  }

  try {
    range.surroundContents(mark)
  } catch {
    const fragment = range.extractContents()
    mark.appendChild(fragment)
    range.insertNode(mark)
  }
}

export function buildHighlightSignature(annotations: Annotation[]): string {
  return annotations
    .map((item) => `${item.id}|${item.quote}|${item.prefix}|${item.suffix}|${item.color ?? ''}`)
    .join('\n')
}

export function applyHighlights(
  container: HTMLElement,
  annotations: Annotation[],
): { matched: string[]; unmatched: string[] } {
  if (annotations.length === 0) {
    unwrapMarks(container)
    return { matched: [], unmatched: [] }
  }

  unwrapMarks(container)

  const initial = buildTextNodeIndex(container)
  const positionMap = new Map<string, number>()

  for (const annotation of annotations) {
    positionMap.set(annotation.id, findMatchIndex(initial.text, annotation))
  }

  const sorted = [...annotations].sort((a, b) => {
    const ai = positionMap.get(a.id) ?? Number.MAX_SAFE_INTEGER
    const bi = positionMap.get(b.id) ?? Number.MAX_SAFE_INTEGER
    return ai - bi
  })

  const matched: string[] = []
  const unmatched: string[] = []

  for (const annotation of sorted) {
    const { text: freshText, nodes: freshNodes } = buildTextNodeIndex(container)
    const index = findMatchIndex(freshText, annotation)
    if (index === -1) {
      unmatched.push(annotation.id)
      continue
    }

    const range = rangeFromOffsets(freshNodes, index, index + annotation.quote.length)
    if (!range) {
      unmatched.push(annotation.id)
      continue
    }

    wrapRange(range, annotation)
    matched.push(annotation.id)
  }

  return { matched, unmatched }
}

export function scrollToAnnotation(container: HTMLElement, annotationId: string): boolean {
  const mark = container.querySelector(`mark[data-ann-id="${annotationId}"]`)
  if (!mark) return false
  mark.scrollIntoView({ behavior: 'smooth', block: 'center' })
  mark.classList.add('ann-mark-active')
  window.setTimeout(() => mark.classList.remove('ann-mark-active'), 1600)
  return true
}

export function getAnnotationOrder(
  container: HTMLElement,
  annotations: Annotation[],
): Annotation[] {
  const marks = container.querySelectorAll('mark[data-ann-id]')
  const order = new Map<string, number>()
  marks.forEach((mark, index) => {
    const id = mark.getAttribute('data-ann-id')
    if (id) order.set(id, index)
  })

  return [...annotations].sort((a, b) => {
    const ai = order.get(a.id) ?? Number.MAX_SAFE_INTEGER
    const bi = order.get(b.id) ?? Number.MAX_SAFE_INTEGER
    return ai - bi
  })
}
