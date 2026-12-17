import { useEffect } from 'react'
import DocumentEditor from './DocumentEditor'
import { useLearnStore } from '../store/learnStore'
import { loadFromServer, startInterviewSync, syncNow } from '../store/interviewSync'

export default function LearnPage() {
  const title = useLearnStore((state) => state.title)
  const groups = useLearnStore((state) => state.groups)
  const renameDoc = useLearnStore((state) => state.renameDoc)
  const addGroup = useLearnStore((state) => state.addGroup)
  const addBlock = useLearnStore((state) => state.addBlock)
  const addBlockAt = useLearnStore((state) => state.addBlockAt)
  const renameGroup = useLearnStore((state) => state.renameGroup)
  const removeGroup = useLearnStore((state) => state.removeGroup)
  const moveGroup = useLearnStore((state) => state.moveGroup)
  const moveBlock = useLearnStore((state) => state.moveBlock)
  const renameBlock = useLearnStore((state) => state.renameBlock)
  const updateBlock = useLearnStore((state) => state.updateBlock)
  const removeBlock = useLearnStore((state) => state.removeBlock)
  const syncState = useLearnStore((state) => state.syncState)
  const syncError = useLearnStore((state) => state.syncError)

  useEffect(() => {
    void loadFromServer()
    return startInterviewSync()
  }, [])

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
      syncState={syncState}
      syncError={syncError}
      onSyncNow={syncNow}
    />
  )
}
