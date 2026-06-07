import { preprocessMarkdown } from './preprocess'

export interface DocEntry {
  id: string
  title: string
  content: string
}

const DOC_ORDER: { pattern: RegExp; id: string; title: string }[] = [
  { pattern: /Part1\.md$/, id: 'part1', title: 'Part 1 · 基础概念, DP, TP' },
  { pattern: /Part2\.md$/, id: 'part2', title: 'Part 2 · SP, CP, PP, EP' },
  { pattern: /Part3\.md$/, id: 'part3', title: 'Part 3 · 训练配置调优' },
  { pattern: /Part4\.md$/, id: 'part4', title: 'Part 4 · GPU 内核与混合精度' },
  { pattern: /Part5\.md$/, id: 'part5', title: 'Part 5 · 集合操作与 NCCL' },
  { pattern: /The UltraScale Playbook\.md$/, id: 'full', title: '完整版' },
]

const mdModules = import.meta.glob('../../../docs/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>

const docLoaders = new Map<string, () => Promise<string>>()

for (const spec of DOC_ORDER) {
  const match = Object.entries(mdModules).find(([path]) => spec.pattern.test(path))
  if (match) {
    docLoaders.set(spec.id, match[1])
  }
}

export const DOC_LIST = DOC_ORDER.filter((spec) => docLoaders.has(spec.id)).map((spec) => ({
  id: spec.id,
  title: spec.title,
}))

const contentCache = new Map<string, string>()

export async function loadDocContent(id: string): Promise<string> {
  const cached = contentCache.get(id)
  if (cached) return cached

  const loader = docLoaders.get(id)
  if (!loader) throw new Error(`文档不存在: ${id}`)

  const raw = await loader()
  const content = preprocessMarkdown(raw)
  contentCache.set(id, content)
  return content
}

export function getDocMeta(id: string) {
  return DOC_LIST.find((doc) => doc.id === id)
}

export interface TocItem {
  id: string
  text: string
  level: number
}

export function extractToc(markdown: string): TocItem[] {
  const items: TocItem[] = []
  const slugCounts = new Map<string, number>()
  let inCodeBlock = false

  for (const line of markdown.split('\n')) {
    const trimmed = line.trim()

    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock
      continue
    }
    if (inCodeBlock) continue

    // 只匹配行首的 # / ##，避免代码块注释被 trim 后误判为标题
    const match = /^(#{1,2})\s+(.+)$/.exec(line)
    if (!match) continue

    const level = match[1].length
    const text = match[2].replace(/\*\*/g, '').trim()
    const baseSlug = text
      .toLowerCase()
      .replace(/[^\w\u4e00-\u9fff\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')

    const count = slugCounts.get(baseSlug) ?? 0
    slugCounts.set(baseSlug, count + 1)
    const itemId = count === 0 ? baseSlug : `${baseSlug}-${count}`

    items.push({ id: itemId, text, level })
  }

  return items
}
