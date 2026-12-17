import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createDocumentState, type DocumentState } from './documentStore'

export type { DocBlock, DocGroup } from './documentStore'

export const useInterviewStore = create<DocumentState>()(
  persist(createDocumentState(), {
    name: 'interview-doc-v4',
    version: 4,
    partialize: ({ title, groups }) => ({ title, groups }),
  })
)
