import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createDocumentState, mergeBffGroups, type DocGroup, type DocumentState } from './documentStore'

export type { DocBlock, DocGroup } from './documentStore'

export const useInterviewStore = create<DocumentState>()(
  persist(createDocumentState(), {
    name: 'interview-doc-v4',
    version: 5,
    partialize: ({ title, groups }) => ({ title, groups }),
    migrate: (persistedState, version) => {
      if (version < 5) {
        const state = persistedState as { title: string; groups: DocGroup[] }
        return { ...state, groups: mergeBffGroups(state.groups) }
      }
      return persistedState as Pick<DocumentState, 'title' | 'groups'>
    },
  })
)
