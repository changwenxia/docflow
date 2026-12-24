import { useCallback, useEffect, useRef, useState } from 'react'
import type { DocumentState, SyncState } from '../store/documentStore'
import { Icon } from './interview/Icon'
import { FormatToolbar } from './interview/FormatToolbar'
import { SidebarOutline } from './interview/SidebarOutline'
import { DocGroupSection } from './interview/DocGroupSection'
import { useDragSort } from './interview/useDragSort'
import { useEditorFormat } from './interview/useEditorFormat'
import { useScrollSpy } from './interview/useScrollSpy'
import './InterviewPage.css'

interface DocumentEditorProps
  extends Pick<
    DocumentState,
    | 'title'
    | 'groups'
    | 'renameDoc'
    | 'addGroup'
    | 'addBlock'
    | 'addBlockAt'
    | 'renameGroup'
    | 'removeGroup'
    | 'moveGroup'
    | 'moveBlock'
    | 'renameBlock'
    | 'updateBlock'
    | 'removeBlock'
  > {
  syncState?: SyncState
  syncError?: string
  onSyncNow?: () => void
}

export default function DocumentEditor({
  title,
  groups,
  renameDoc,
  addGroup,
  addBlock,
  addBlockAt,
  renameGroup,
  removeGroup,
  moveGroup,
  moveBlock,
  renameBlock,
  updateBlock,
  removeBlock,
  syncState,
  syncError,
  onSyncNow,
}: DocumentEditorProps) {
  const [collapsedSidebar, setCollapsedSidebar] = useState<Record<string, boolean>>({})
  const [collapsedMain, setCollapsedMain] = useState<Record<string, boolean>>({})
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null)
  const [focusBlockId, setFocusBlockId] = useState<string | null>(null)

  const scrollRef = useRef<HTMLDivElement>(null)

  const selectBlock = useCallback((groupId: string, blockId: string) => {
    setActiveGroupId(groupId)
    setActiveBlockId(blockId)
    setSelectedBlockId(blockId)
  }, [])

  const handleScrollActive = useCallback((blockId: string, groupId: string | null) => {
    setActiveBlockId(blockId)
    setActiveGroupId(groupId)
  }, [])

  const { format, handleFocusEditor, handleBlurEditor, exec } = useEditorFormat(updateBlock, selectBlock)
  const drag = useDragSort({ moveGroup, moveBlock })

  useScrollSpy(scrollRef, groups, handleScrollActive)

  useEffect(() => {
    if (!focusBlockId) return
    const target = document.getElementById(`block-title-${focusBlockId}`) as HTMLElement | null
    if (!target) return
    target.focus()
    const titleEl = target.querySelector<HTMLElement>('[data-block-title]') || target
    const range = document.createRange()
    range.selectNodeContents(titleEl)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    setFocusBlockId(null)
  }, [groups, focusBlockId])

  const goToBlock = (groupId: string, blockId: string) => {
    selectBlock(groupId, blockId)
    document.getElementById(`block-${blockId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const createBlockNear = (groupId: string, index: number, position: 'before' | 'after') => {
    const id = addBlockAt(groupId, index, position)
    setSelectedBlockId(id)
    setFocusBlockId(id)
    window.setTimeout(() => {
      document.getElementById(`block-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 0)
  }

  const handleRemoveGroup = (id: string, groupTitle: string) => {
    if (window.confirm(`删除分类「${groupTitle || '未命名'}」及其全部内容？`)) {
      removeGroup(id)
    }
  }

  return (
    <div className="interview-app">
      <div className="interview-body">
        <SidebarOutline
          groups={groups}
          collapsed={collapsedSidebar}
          activeBlockId={activeBlockId}
          activeGroupId={activeGroupId}
          onToggleGroup={(id) => {
            const groupIndex = groups.findIndex((group) => group.id === id)
            const defaultCollapsed = groupIndex > 0
            setCollapsedSidebar((state) => ({
              ...state,
              [id]: !(state[id] ?? defaultCollapsed),
            }))
          }}
          onRenameGroup={renameGroup}
          onRemoveGroup={handleRemoveGroup}
          onGoToBlock={goToBlock}
          onAddGroup={addGroup}
          syncState={syncState}
          syncError={syncError}
          onSyncNow={onSyncNow}
          drag={drag}
        />

        <main className="interview-main" ref={scrollRef}>
          <div className="editor-wrap">
            <input
              className="doc-title"
              value={title}
              onChange={(event) => renameDoc(event.target.value)}
              placeholder="文档标题"
              aria-label="文档标题"
            />
            <FormatToolbar format={format} onExec={exec} />

            {groups.map((group) => (
              <DocGroupSection
                key={group.id}
                group={group}
                collapsed={!!collapsedMain[group.id]}
                selectedBlockId={selectedBlockId}
                onToggle={() =>
                  setCollapsedMain((state) => ({ ...state, [group.id]: !state[group.id] }))
                }
                onSelectBlock={selectBlock}
                onRemoveGroup={handleRemoveGroup}
                onRenameGroup={renameGroup}
                onAddBlock={addBlock}
                onRenameBlock={renameBlock}
                onUpdateBlock={updateBlock}
                onRemoveBlock={removeBlock}
                onCreateBlockNear={createBlockNear}
                onFocusEditor={handleFocusEditor}
                onBlurEditor={handleBlurEditor}
                drag={drag}
              />
            ))}

            <button className="add-group-main" onClick={addGroup}>
              <Icon name="plus" size={16} />
              新增分类
            </button>
            <div className="editor-bottom-space" />
          </div>
        </main>
      </div>
    </div>
  )
}
