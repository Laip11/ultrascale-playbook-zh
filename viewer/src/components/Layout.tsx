import type { ReactNode } from 'react'

interface LayoutProps {
  nav: ReactNode
  content: ReactNode
  panel: ReactNode
}

export function Layout({ nav, content, panel }: LayoutProps) {
  return (
    <div className="app-layout">
      {nav}
      {content}
      {panel}
    </div>
  )
}
