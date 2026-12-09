import { useEffect, useRef } from 'react'
import { buildBlockHtml, readBlockContent } from './blockHtml'

interface BlockEditorProps {
  blockId: string
  title: string
  html: string
  onChange: (title: string, html: string) => void
  onFocusEditor: (el: HTMLDivElement) => void
  onBlurEditor: () => void
}

export function BlockEditor({
  blockId,
  title,
  html,
  onChange,
  onFocusEditor,
  onBlurEditor,
}: BlockEditorProps) {
  const ref = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const focusedRef = useRef(false)
  const changeRef = useRef(onChange)
  changeRef.current = onChange

  useEffect(() => {
    const el = ref.current
    if (!el || focusedRef.current) return
    const next = buildBlockHtml(title, html)
    if (el.innerHTML !== next) el.innerHTML = next
  }, [title, html])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const flush = () => {
    window.clearTimeout(timer.current)
    if (ref.current) {
      const content = readBlockContent(ref.current)
      changeRef.current(content.title, content.html)
    }
  }

  return (
    <div
      ref={ref}
      id={`block-title-${blockId}`}
      className="rich-editor block-editor"
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onInput={() => {
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => {
          if (!ref.current) return
          const content = readBlockContent(ref.current)
          changeRef.current(content.title, content.html)
        }, 300)
      }}
      onFocus={() => {
        focusedRef.current = true
        if (ref.current) onFocusEditor(ref.current)
      }}
      onBlur={() => {
        focusedRef.current = false
        flush()
        onBlurEditor()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        const titleEl = ref.current?.querySelector<HTMLElement>('[data-block-title]')
        const selection = window.getSelection()
        if (!titleEl || !selection?.anchorNode || !titleEl.contains(selection.anchorNode)) return
        event.preventDefault()
        const bodyEl = ref.current?.querySelector<HTMLElement>('[data-block-body]')
        if (!bodyEl) return
        const range = document.createRange()
        range.setStart(bodyEl, 0)
        range.collapse(true)
        selection.removeAllRanges()
        selection.addRange(range)
      }}
      onPaste={(event) => {
        event.preventDefault()
        const text = event.clipboardData.getData('text/plain')
        document.execCommand('insertText', false, text)
      }}
    />
  )
}
