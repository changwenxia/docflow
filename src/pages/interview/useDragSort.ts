import { useRef, useState, type DragEvent } from 'react'
import type { DragPayload, DropHint } from './types'

export interface DragController {
  dropHint: DropHint | null
  onDragStart: (event: DragEvent, payload: DragPayload) => void
  onGroupDragOver: (event: DragEvent, groupId: string) => void
  onBlockDragOver: (event: DragEvent, blockId: string) => void
  onDropGroup: (event: DragEvent, targetIndex: number) => void
  onDropBlock: (event: DragEvent, groupId: string, targetIndex: number) => void
  endDrag: () => void
  hintClass: (key: string) => string
}

interface DragActions {
  moveGroup: (fromIndex: number, toIndex: number) => void
  moveBlock: (groupId: string, fromIndex: number, toIndex: number) => void
}

export function useDragSort({ moveGroup, moveBlock }: DragActions): DragController {
  const dragRef = useRef<DragPayload | null>(null)
  const [dropHint, setDropHint] = useState<DropHint | null>(null)

  const onDragStart = (event: DragEvent, payload: DragPayload) => {
    dragRef.current = payload
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', '')
  }

  const handleDragOver = (event: DragEvent, key: string) => {
    if (!dragRef.current) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const rect = event.currentTarget.getBoundingClientRect()
    setDropHint({ key, before: event.clientY < rect.top + rect.height / 2 })
  }

  const onGroupDragOver = (event: DragEvent, groupId: string) =>
    handleDragOver(event, `group-${groupId}`)

  const onBlockDragOver = (event: DragEvent, blockId: string) => {
    if (dragRef.current?.type === 'block') handleDragOver(event, `block-${blockId}`)
  }

  const onDropGroup = (event: DragEvent, targetIndex: number) => {
    event.preventDefault()
    const dragging = dragRef.current
    const hint = dropHint
    dragRef.current = null
    setDropHint(null)
    if (!dragging || dragging.type !== 'group' || !hint) return
    let to = hint.before ? targetIndex : targetIndex + 1
    if (dragging.index < to) to -= 1
    moveGroup(dragging.index, to)
  }

  const onDropBlock = (event: DragEvent, groupId: string, targetIndex: number) => {
    event.preventDefault()
    const dragging = dragRef.current
    const hint = dropHint
    dragRef.current = null
    setDropHint(null)
    if (!dragging || dragging.type !== 'block' || dragging.groupId !== groupId || !hint) return
    let to = hint.before ? targetIndex : targetIndex + 1
    if (dragging.index < to) to -= 1
    moveBlock(groupId, dragging.index, to)
  }

  const endDrag = () => {
    dragRef.current = null
    setDropHint(null)
  }

  const hintClass = (key: string) =>
    dropHint?.key === key ? (dropHint.before ? ' drop-before' : ' drop-after') : ''

  return {
    dropHint,
    onDragStart,
    onGroupDragOver,
    onBlockDragOver,
    onDropGroup,
    onDropBlock,
    endDrag,
    hintClass,
  }
}
