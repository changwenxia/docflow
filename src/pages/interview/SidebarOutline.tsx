import { Icon } from './Icon'
import type { DragController } from './useDragSort'
import type { DocGroup, SyncState } from '../../store/documentStore'

interface SidebarOutlineProps {
  groups: DocGroup[]
  collapsed: Record<string, boolean>
  activeBlockId: string | null
  activeGroupId: string | null
  onToggleGroup: (id: string) => void
  onRenameGroup: (id: string, title: string) => void
  onRemoveGroup: (id: string, title: string) => void
  onGoToBlock: (groupId: string, blockId: string) => void
  onAddGroup: () => void
  syncState?: SyncState
  syncError?: string
  onSyncNow?: () => void
  drag: DragController
}

export function SidebarOutline({
  groups,
  collapsed,
  activeBlockId,
  activeGroupId,
  onToggleGroup,
  onRenameGroup,
  onRemoveGroup,
  onGoToBlock,
  onAddGroup,
  syncState,
  syncError,
  onSyncNow,
  drag,
}: SidebarOutlineProps) {
  return (
    <aside className="interview-sidebar">
      <div className="sidebar-heading">
        <span>目录</span>
        <button className="icon-btn small" title="新增分类" onClick={onAddGroup}>
          <Icon name="plus" size={15} />
        </button>
      </div>

      <div className="sidebar-scroll">
        {groups.map((group, groupIndex) => {
          const groupCollapsed = collapsed[group.id] ?? groupIndex > 0
          return (
            <div key={group.id}>
              <div
                className={`outline-group${activeGroupId === group.id ? ' active' : ''}${drag.hintClass(`group-${group.id}`)}`}
                draggable
                onDragStart={(event) => drag.onDragStart(event, { type: 'group', index: groupIndex })}
                onDragOver={(event) => drag.onGroupDragOver(event, group.id)}
                onDrop={(event) => drag.onDropGroup(event, groupIndex)}
                onDragEnd={drag.endDrag}
              >
                <button
                  className="outline-caret"
                  style={{ transform: groupCollapsed ? 'rotate(0deg)' : 'rotate(90deg)' }}
                  onClick={() => onToggleGroup(group.id)}
                >
                  <Icon name="chevron" size={12} />
                </button>
                <input
                  className="outline-input group-input"
                  value={group.title}
                  onChange={(event) => onRenameGroup(group.id, event.target.value)}
                  aria-label="分类名称"
                />
                <button
                  className="outline-action"
                  title="删除分类"
                  onClick={() => onRemoveGroup(group.id, group.title)}
                >
                  <Icon name="trash" size={13} />
                </button>
              </div>

              {!groupCollapsed &&
                group.blocks.map((item, blockIndex) => (
                  <div
                    key={item.id}
                    className={`outline-block${activeBlockId === item.id ? ' active' : ''}${drag.hintClass(`block-${item.id}`)}`}
                    draggable
                    onDragStart={(event) =>
                      drag.onDragStart(event, {
                        type: 'block',
                        groupId: group.id,
                        index: blockIndex,
                      })
                    }
                    onDragOver={(event) => drag.onBlockDragOver(event, item.id)}
                    onDrop={(event) => drag.onDropBlock(event, group.id, blockIndex)}
                    onDragEnd={drag.endDrag}
                  >
                    <span className="outline-dot" />
                    <button className="outline-block-text" onClick={() => onGoToBlock(group.id, item.id)}>
                      {item.title || '未命名问题'}
                    </button>
                  </div>
                ))}
            </div>
          )
        })}

        <button className="add-group-btn" onClick={onAddGroup}>
          <Icon name="plus" size={14} />
          新增分类
        </button>
      </div>

      {syncState && (
        <div className="sidebar-footer">
          <div className={`repo-sync-status ${syncState}`} title={syncError}>
            <span className="sync-dot" />
            {syncState === 'saving' && '正在保存到服务端…'}
            {syncState === 'saved' && '已保存到服务端'}
            {syncState === 'error' && `保存失败：${syncError}`}
            {syncState === 'idle' && '等待保存'}
          </div>
          <button className="sync-now-btn" onClick={onSyncNow} disabled={syncState === 'saving'}>
            立即保存到服务端
          </button>
        </div>
      )}
    </aside>
  )
}
