export function preprocessMarkdown(raw: string): string {
  return raw
    .split('\n')
    .filter((line) => line.trim() !== '[toc]')
    .join('\n')
    .trim()
}
