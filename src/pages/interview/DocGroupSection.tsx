import { BlockEditor } from './BlockEditor'
import { Icon } from './Icon'
import type { DocGroup, DocumentState } from '../../store/documentStore'
import type { DragController } from './useDragSort'

interface DocGroupSectionProps {
  group: DocGroup
  collapsed: boolean
  selectedBlockId: string | null
  onToggle: () => void
  onSelectBlock: (groupId: string, blockId: string) => void
  onRemoveGroup: (id: string, title: string) => void
  onRenameGroup: DocumentState['renameGroup']
  onAddBlock: DocumentState['addBlock']
  onRenameBlock: DocumentState['renameBlock']
  onUpdateBlock: DocumentState['updateBlock']
  onRemoveBlock: DocumentState['removeBlock']
  onCreateBlockNear: (groupId: string, index: number, position: 'before' | 'after') => void
  onFocusEditor: (groupId: string, blockId: string, el: HTMLDivElement) => void
  onBlurEditor: () => void
  drag: DragController
}

export function DocGroupSection({
  group,
  collapsed,
  selectedBlockId,
  onToggle,
  onSelectBlock,
  onRemoveGroup,
  onRenameGroup,
  onAddBlock,
  onRenameBlock,
  onUpdateBlock,
  onRemoveBlock,
  onCreateBlockNear,
  onFocusEditor,
  onBlurEditor,
  drag,
}: DocGroupSectionProps) {
  return (
    <section className="doc-group">
      <div className="doc-group-head">
        <button
          className="doc-caret"
          title="折叠/展开分类"
          style={{ transform: collapsed ? 'rotate(0deg)' : 'rotate(90deg)' }}
          onClick={onToggle}
        >
          <Icon name="chevron" size={13} />
        </button>
        <input
          className="doc-group-title"
          value={group.title}
          onChange={(event) => onRenameGroup(group.id, event.target.value)}
          aria-label="分类标题"
        />
        <span className="doc-group-count">{group.blocks.length} 个问题</span>
        <button className="icon-btn small" title="在此分类新增问题" onClick={() => onAddBlock(group.id)}>
          <Icon name="plus" size={15} />
        </button>
        <button
          className="icon-btn small group-delete"
          title="删除分类"
          onClick={() => onRemoveGroup(group.id, group.title)}
        >
          <Icon name="trash" size={15} />
        </button>
      </div>

      {!collapsed &&
        group.blocks.map((item, blockIndex) => (
          <article
            className={`doc-block${selectedBlockId === item.id ? ' active' : ''}${drag.hintClass(`block-${item.id}`)}`}
            key={item.id}
            id={`block-${item.id}`}
            data-block-anchor
            data-block-id={item.id}
            data-group-id={group.id}
            onMouseDown={() => onSelectBlock(group.id, item.id)}
            onDragOver={(event) => drag.onBlockDragOver(event, item.id)}
            onDrop={(event) => drag.onDropBlock(event, group.id, blockIndex)}
            onDragEnd={drag.endDrag}
          >
            <div className="doc-block-head">
              <button
                className="icon-btn small ghost"
                title="在上方新增问题"
                onClick={() => onCreateBlockNear(group.id, blockIndex, 'before')}
              >
                <Icon name="insertAbove" size={14} />
              </button>
              <button
                className="icon-btn small ghost"
                title="在下方新增问题"
                onClick={() => onCreateBlockNear(group.id, blockIndex, 'after')}
              >
                <Icon name="insertBelow" size={14} />
              </button>
              <span
                className="block-grip"
                title="拖动调整项目顺序"
                draggable
                onDragStart={(event) =>
                  drag.onDragStart(event, {
                    type: 'block',
                    groupId: group.id,
                    index: blockIndex,
                  })
                }
                onDragEnd={drag.endDrag}
              >
                <Icon name="grip" size={15} />
              </span>
              <button
                className="icon-btn small ghost"
                title="删除问题"
                onClick={() => onRemoveBlock(group.id, item.id)}
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
            <BlockEditor
              blockId={item.id}
              title={item.title}
              html={item.html}
              onChange={(nextTitle, nextHtml) => {
                onRenameBlock(group.id, item.id, nextTitle)
                onUpdateBlock(group.id, item.id, nextHtml)
              }}
              onFocusEditor={(el) => onFocusEditor(group.id, item.id, el)}
              onBlurEditor={onBlurEditor}
            />
          </article>
        ))}
    </section>
  )
}
