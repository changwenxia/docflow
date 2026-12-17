import DocumentEditor from './DocumentEditor'
import { useInterviewStore } from '../store/interviewStore'

export default function InterviewPage() {
  const title = useInterviewStore((state) => state.title)
  const groups = useInterviewStore((state) => state.groups)
  const renameDoc = useInterviewStore((state) => state.renameDoc)
  const addGroup = useInterviewStore((state) => state.addGroup)
  const addBlock = useInterviewStore((state) => state.addBlock)
  const addBlockAt = useInterviewStore((state) => state.addBlockAt)
  const renameGroup = useInterviewStore((state) => state.renameGroup)
  const removeGroup = useInterviewStore((state) => state.removeGroup)
  const moveGroup = useInterviewStore((state) => state.moveGroup)
  const moveBlock = useInterviewStore((state) => state.moveBlock)
  const renameBlock = useInterviewStore((state) => state.renameBlock)
  const updateBlock = useInterviewStore((state) => state.updateBlock)
  const removeBlock = useInterviewStore((state) => state.removeBlock)

  return (
    <DocumentEditor
      title={title}
      groups={groups}
      renameDoc={renameDoc}
      addGroup={addGroup}
      addBlock={addBlock}
      addBlockAt={addBlockAt}
      renameGroup={renameGroup}
      removeGroup={removeGroup}
      moveGroup={moveGroup}
      moveBlock={moveBlock}
      renameBlock={renameBlock}
      updateBlock={updateBlock}
      removeBlock={removeBlock}
    />
  )
}
