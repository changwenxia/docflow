import type { ReactNode } from 'react'

export type IconName =
  | 'file'
  | 'sidebar'
  | 'chevron'
  | 'plus'
  | 'insertAbove'
  | 'insertBelow'
  | 'trash'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'heading'
  | 'list'
  | 'ordered'
  | 'grip'
  | 'check'
  | 'back'

const paths: Record<IconName, ReactNode> = {
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v5h4M9 12h6M9 16h6" />
    </>
  ),
  sidebar: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  insertAbove: (
    <>
      <path d="M12 21V10M8 14l4-4 4 4M5 4h14" />
    </>
  ),
  insertBelow: (
    <>
      <path d="M12 3v11M8 10l4 4 4-4M5 20h14" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13M9 7V4h6v3" />
    </>
  ),
  bold: (
    <>
      <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z" />
      <path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z" />
    </>
  ),
  italic: (
    <>
      <path d="M15 5H9M15 19H9M14 5l-4 14" />
    </>
  ),
  underline: (
    <>
      <path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" />
    </>
  ),
  heading: (
    <>
      <path d="M6 5v14M18 5v14M6 12h12" />
    </>
  ),
  list: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  ordered: (
    <>
      <path d="M10 6h10M10 12h10M10 18h10M4 5h2v4M4 15h2.5a1 1 0 0 1 0 2H4l2.5 2H4" />
    </>
  ),
  grip: (
    <>
      <circle cx="9" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="18" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  back: (
    <>
      <path d="M10 7 5 12l5 5M5 12h14" />
    </>
  ),
}

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}
