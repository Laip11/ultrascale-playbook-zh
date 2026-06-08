import type { Annotation } from '../types/annotation'

const CONTEXT_LEN = 32
const SKIP_SELECTOR = 'pre, code, .katex, .katex-display, .katex-mathml'

export interface SelectionAnchor {
  quote: string
  prefix: string
  suffix: string
}

interface TextNodeIndex {
  node: Text
  start: number
  end: number
}

interface TextSegment {
  node: Text
  startOffset: number
  endOffset: number
}

interface IndexOptions {
  excludeExistingHighlights?: boolean
}

export function isAnnotatableSelection(container: HTMLElement, selection: Selection): boolean {
  if (!selection.rangeCount || selection.isCollapsed) return false

  const range = selection.getRangeAt(0)
  if (!container.contains(range.commonAncestorContainer)) return false

  const quote = selection.toString().trim()
  if (!quote) return false

  const segments = splitRangeIntoTextSegments(range, { excludeExistingHighlights: true })
  if (segments.length === 0) return false

  const startEl = segments[0].node.parentElement
  const endEl = segments[segments.length - 1].node.parentElement
  if (!startEl || !endEl) return false
  if (startEl.closest(SKIP_SELECTOR) || endEl.closest(SKIP_SELECTOR)) return false

  return true
}

function buildTextNodeIndex(
  root: HTMLElement,
  options: IndexOptions = {},
): { text: string; nodes: TextNodeIndex[] } {
  const { excludeExistingHighlights = false } = options
  const nodes: TextNodeIndex[] = []
  let text = ''

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      if (excludeExistingHighlights && parent.closest('mark[data-ann-id]')) {
        return NodeFilter.FILTER_REJECT
      }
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

function splitRangeIntoTextSegments(range: Range, options: IndexOptions = {}): TextSegment[] {
  const ancestor =
    range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? (range.commonAncestorContainer as Element)
      : range.commonAncestorContainer.parentElement

  if (!ancestor) return []

  const segments: TextSegment[] = []
  const walker = document.createTreeWalker(ancestor, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      if (options.excludeExistingHighlights && parent.closest('mark[data-ann-id]')) {
        return NodeFilter.FILTER_REJECT
      }
      if (parent.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })

  let textNode = walker.nextNode() as Text | null
  while (textNode) {
    const isStart = textNode === range.startContainer
    const isEnd = textNode === range.endContainer
    const startOffset =
      isStart && range.startContainer.nodeType === Node.TEXT_NODE ? range.startOffset : 0
    const endOffset =
      isEnd && range.endContainer.nodeType === Node.TEXT_NODE
        ? range.endOffset
        : (textNode.textContent?.length ?? 0)

    if (endOffset > startOffset) {
      segments.push({ node: textNode, startOffset, endOffset })
    }

    textNode = walker.nextNode() as Text | null
  }

  return segments
}

function rangeToIndexOffsets(
  range: Range,
  nodes: TextNodeIndex[],
): { start: number; end: number } | null {
  const segments = splitRangeIntoTextSegments(range)
  if (segments.length === 0) return null

  const first = segments[0]
  const last = segments[segments.length - 1]
  const startEntry = nodes.find((item) => item.node === first.node)
  const endEntry = nodes.find((item) => item.node === last.node)
  if (!startEntry || !endEntry) return null

  return {
    start: startEntry.start + first.startOffset,
    end: endEntry.start + last.endOffset,
  }
}

export function extractSelectionAnchor(
  container: HTMLElement,
  selection: Selection,
): SelectionAnchor | null {
  if (!isAnnotatableSelection(container, selection)) return null

  const range = selection.getRangeAt(0)
  const { text, nodes } = buildTextNodeIndex(container, { excludeExistingHighlights: false })
  const offsets = rangeToIndexOffsets(range, nodes)
  if (!offsets || offsets.start >= offsets.end) return null

  const slice = text.slice(offsets.start, offsets.end)
  const leading = slice.length - slice.trimStart().length
  const trailing = slice.length - slice.trimEnd().length
  const start = offsets.start + leading
  const end = offsets.end - trailing
  const quote = text.slice(start, end)
  if (!quote) return null

  return {
    quote,
    prefix: text.slice(Math.max(0, start - CONTEXT_LEN), start),
    suffix: text.slice(end, end + CONTEXT_LEN),
  }
}

function prefixSuffixMatch(
  text: string,
  idx: number,
  quote: string,
  prefix: string,
  suffix: string,
): boolean {
  const actualPrefix = text.slice(Math.max(0, idx - CONTEXT_LEN), idx)
  const actualSuffix = text.slice(idx + quote.length, idx + quote.length + CONTEXT_LEN)
  const prefixMatch =
    !prefix || actualPrefix.endsWith(prefix) || prefix.endsWith(actualPrefix)
  const suffixMatch =
    !suffix || actualSuffix.startsWith(suffix) || suffix.startsWith(actualSuffix)
  return prefixMatch && suffixMatch
}

function findMatchIndex(text: string, annotation: Annotation): number {
  const { quote, prefix, suffix } = annotation
  if (!quote) return -1

  let searchFrom = 0
  while (searchFrom < text.length) {
    const idx = text.indexOf(quote, searchFrom)
    if (idx === -1) break
    if (prefixSuffixMatch(text, idx, quote, prefix, suffix)) return idx
    searchFrom = idx + 1
  }

  const flexible = quote
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+')
  if (!flexible) return -1

  const regex = new RegExp(flexible, 'g')
  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    const idx = match.index
    const matchedQuote = match[0]
    if (prefixSuffixMatch(text, idx, matchedQuote, prefix, suffix)) return idx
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
    if (!startNode && start >= entry.start && start < entry.end) {
      startNode = entry.node
      startOffset = start - entry.start
    }
    if (end > entry.start && end <= entry.end) {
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

function wrapSingleSegment(range: Range, annotation: Annotation): void {
  const mark = document.createElement('mark')
  mark.dataset.annId = annotation.id
  mark.className = 'ann-mark'
  mark.style.backgroundColor = annotation.color ?? '#fef08a'

  try {
    range.surroundContents(mark)
  } catch {
    const fragment = range.extractContents()
    mark.appendChild(fragment)
    range.insertNode(mark)
  }
}

function wrapAnnotation(range: Range, annotation: Annotation): void {
  const segments = splitRangeIntoTextSegments(range)
  for (const segment of segments) {
    const segmentRange = document.createRange()
    segmentRange.setStart(segment.node, segment.startOffset)
    segmentRange.setEnd(segment.node, segment.endOffset)
    wrapSingleSegment(segmentRange, annotation)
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

  const initial = buildTextNodeIndex(container, { excludeExistingHighlights: false })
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
    const index = positionMap.get(annotation.id) ?? -1
    if (index === -1) {
      unmatched.push(annotation.id)
      continue
    }

    const { nodes } = buildTextNodeIndex(container, { excludeExistingHighlights: false })
    const range = rangeFromOffsets(nodes, index, index + annotation.quote.length)
    if (!range) {
      unmatched.push(annotation.id)
      continue
    }

    wrapAnnotation(range, annotation)
    matched.push(annotation.id)
  }

  return { matched, unmatched }
}

export function scrollToAnnotation(container: HTMLElement, annotationId: string): boolean {
  const mark = container.querySelector(`mark[data-ann-id="${annotationId}"]`)
  if (!mark) return false
  mark.scrollIntoView({ behavior: 'smooth', block: 'center' })
  container.querySelectorAll(`mark[data-ann-id="${annotationId}"]`).forEach((node) => {
    node.classList.add('ann-mark-active')
  })
  window.setTimeout(() => {
    container.querySelectorAll(`mark[data-ann-id="${annotationId}"]`).forEach((node) => {
      node.classList.remove('ann-mark-active')
    })
  }, 1600)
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
    if (id && !order.has(id)) order.set(id, index)
  })

  return [...annotations].sort((a, b) => {
    const ai = order.get(a.id) ?? Number.MAX_SAFE_INTEGER
    const bi = order.get(b.id) ?? Number.MAX_SAFE_INTEGER
    return ai - bi
  })
}
