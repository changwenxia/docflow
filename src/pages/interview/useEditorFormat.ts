import { useCallback, useEffect, useRef, useState } from 'react'
import { readBlockContent } from './blockHtml'
import { emptyFormat, type FormatState } from './types'

type UpdateBlock = (groupId: string, blockId: string, html: string) => void
type FocusBlock = (groupId: string, blockId: string) => void

export function useEditorFormat(updateBlock: UpdateBlock, onFocusBlock: FocusBlock) {
  const [format, setFormat] = useState<FormatState>(emptyFormat)
  const activeElRef = useRef<HTMLDivElement | null>(null)
  const activePosRef = useRef<{ groupId: string; blockId: string } | null>(null)
  const savedRangeRef = useRef<Range | null>(null)

  const syncFormat = useCallback(() => {
    setFormat({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
    })
  }, [])

  useEffect(() => {
    const onSelectionChange = () => {
      const selection = window.getSelection()
      const el = activeElRef.current
      if (!selection || selection.rangeCount === 0 || !el) return
      const range = selection.getRangeAt(0)
      if (!el.contains(range.commonAncestorContainer)) return
      savedRangeRef.current = range.cloneRange()
      syncFormat()
    }
    document.addEventListener('selectionchange', onSelectionChange)
    return () => document.removeEventListener('selectionchange', onSelectionChange)
  }, [syncFormat])

  const handleFocusEditor = useCallback(
    (groupId: string, blockId: string, el: HTMLDivElement) => {
      activeElRef.current = el
      activePosRef.current = { groupId, blockId }
      onFocusBlock(groupId, blockId)
      syncFormat()
    },
    [onFocusBlock, syncFormat]
  )

  const handleBlurEditor = useCallback(() => setFormat(emptyFormat), [])

  const exec = useCallback(
    (command: string, value?: string) => {
      const el = activeElRef.current
      const pos = activePosRef.current
      if (!el || !pos) return
      el.focus()
      const selection = window.getSelection()
      if (savedRangeRef.current && selection) {
        selection.removeAllRanges()
        selection.addRange(savedRangeRef.current)
      }
      document.execCommand(command, false, value)
      updateBlock(pos.groupId, pos.blockId, readBlockContent(el).html)
      savedRangeRef.current = window.getSelection()?.rangeCount
        ? (window.getSelection()?.getRangeAt(0).cloneRange() ?? null)
        : null
      syncFormat()
    },
    [syncFormat, updateBlock]
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return
      const key = event.key.toLowerCase()
      if (key === 'b' || key === 'i' || key === 'u') {
        window.setTimeout(() => {
          const el = activeElRef.current
          const pos = activePosRef.current
          if (el && pos) {
            updateBlock(pos.groupId, pos.blockId, readBlockContent(el).html)
            syncFormat()
          }
        }, 0)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [syncFormat, updateBlock])

  return { format, handleFocusEditor, handleBlurEditor, exec }
}
