import { Icon } from './Icon'
import type { FormatState } from './types'

interface FormatToolbarProps {
  format: FormatState
  onExec: (command: string, value?: string) => void
}

export function FormatToolbar({ format, onExec }: FormatToolbarProps) {
  return (
    <div className="format-toolbar" onMouseDown={(event) => event.preventDefault()}>
      <button
        className={format.bold ? 'active' : ''}
        title="加粗 (Ctrl/⌘ + B)"
        onClick={() => onExec('bold')}
      >
        <Icon name="bold" size={16} />
      </button>
      <button
        className={format.italic ? 'active' : ''}
        title="斜体 (Ctrl/⌘ + I)"
        onClick={() => onExec('italic')}
      >
        <Icon name="italic" size={16} />
      </button>
      <button
        className={format.underline ? 'active' : ''}
        title="下划线 (Ctrl/⌘ + U)"
        onClick={() => onExec('underline')}
      >
        <Icon name="underline" size={16} />
      </button>
      <span className="toolbar-divider" />
      <button title="小标题" onClick={() => onExec('formatBlock', 'h3')}>
        <Icon name="heading" size={16} />
      </button>
      <button title="无序列表" onClick={() => onExec('insertUnorderedList')}>
        <Icon name="list" size={16} />
      </button>
      <button title="有序列表" onClick={() => onExec('insertOrderedList')}>
        <Icon name="ordered" size={16} />
      </button>
      <span className="toolbar-tip">选中文字后点击加粗</span>
    </div>
  )
}
