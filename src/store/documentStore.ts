import type { StateCreator } from 'zustand'
import defaultContent from '../data/interview-content.json'

export interface DocBlock {
  id: string
  title: string
  html: string
}

export interface DocGroup {
  id: string
  title: string
  blocks: DocBlock[]
}

export type SyncState = 'idle' | 'saving' | 'saved' | 'error'

export interface DocumentState {
  title: string
  groups: DocGroup[]
  syncState: SyncState
  syncError: string
  renameDoc: (title: string) => void
  addGroup: () => void
  renameGroup: (id: string, title: string) => void
  removeGroup: (id: string) => void
  moveGroup: (fromIndex: number, toIndex: number) => void
  addBlock: (groupId: string) => void
  addBlockAt: (groupId: string, index: number, position: 'before' | 'after') => string
  renameBlock: (groupId: string, blockId: string, title: string) => void
  updateBlock: (groupId: string, blockId: string, html: string) => void
  removeBlock: (groupId: string, blockId: string) => void
  moveBlock: (groupId: string, fromIndex: number, toIndex: number) => void
}

export function mergeBffGroups(groups: DocGroup[]): DocGroup[] {
  const bffGroupIndex = groups.findIndex((group) => group.id === 'group-11')
  const storyGroupIndex = groups.findIndex((group) => group.id === 'group-bff')
  if (bffGroupIndex < 0 || storyGroupIndex < 0) return groups

  const bffGroup = groups[bffGroupIndex]
  const storyGroup = groups[storyGroupIndex]
  const mergedGroup: DocGroup = {
    ...bffGroup,
    title: '11.BFF与全栈及项目讲述与问答',
    blocks: [...bffGroup.blocks, ...storyGroup.blocks],
  }

  return groups.flatMap((group, index) =>
    index === bffGroupIndex ? [mergedGroup] : index === storyGroupIndex ? [] : [group]
  )
}

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`

const defaultTitle = defaultContent.title
const defaultGroups = defaultContent.groups as DocGroup[]

function structuredCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export const createDocumentState = (
  title = defaultTitle,
  groups: DocGroup[] = defaultGroups
): StateCreator<DocumentState> => (set) => ({
      title,
      groups: structuredCopy(groups),
      syncState: 'idle',
      syncError: '',

      renameDoc: (title) => set({ title }),

      addGroup: () =>
        set((state) => ({
          groups: [
            ...state.groups,
            { id: uid(), title: '新分类', blocks: [{ id: uid(), title: '新问题', html: '<p>在这里开始记录你的答案……</p>' }] },
          ],
        })),

      renameGroup: (id, title) =>
        set((state) => ({
          groups: state.groups.map((group) => (group.id === id ? { ...group, title } : group)),
        })),

      removeGroup: (id) =>
        set((state) => ({ groups: state.groups.filter((group) => group.id !== id) })),

      moveGroup: (fromIndex, toIndex) =>
        set((state) => {
          if (
            fromIndex === toIndex ||
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= state.groups.length ||
            toIndex >= state.groups.length
          ) {
            return state
          }
          const groups = [...state.groups]
          const [moved] = groups.splice(fromIndex, 1)
          groups.splice(toIndex, 0, moved)
          return { groups }
        }),

      addBlock: (groupId) =>
        set((state) => ({
          groups: state.groups.map((group) =>
            group.id === groupId
              ? {
                  ...group,
                  blocks: [
                    ...group.blocks,
                    { id: uid(), title: '新问题', html: '<p>在这里开始记录你的答案……</p>' },
                  ],
                }
              : group
          ),
        })),

      addBlockAt: (groupId, index, position) => {
        const id = uid()
        set((state) => ({
          groups: state.groups.map((group) => {
            if (group.id !== groupId) return group
            const insertIndex = Math.max(
              0,
              Math.min(group.blocks.length, position === 'before' ? index : index + 1)
            )
            return {
              ...group,
              blocks: [
                ...group.blocks.slice(0, insertIndex),
                { id, title: '新问题', html: '<p>在这里开始记录你的答案……</p>' },
                ...group.blocks.slice(insertIndex),
              ],
            }
          }),
        }))
        return id
      },

      renameBlock: (groupId, blockId, title) =>
        set((state) => ({
          groups: state.groups.map((group) =>
            group.id === groupId
              ? {
                  ...group,
                  blocks: group.blocks.map((item) =>
                    item.id === blockId ? { ...item, title } : item
                  ),
                }
              : group
          ),
        })),

      updateBlock: (groupId, blockId, html) =>
        set((state) => ({
          groups: state.groups.map((group) =>
            group.id === groupId
              ? {
                  ...group,
                  blocks: group.blocks.map((item) =>
                    item.id === blockId ? { ...item, html } : item
                  ),
                }
              : group
          ),
        })),

      removeBlock: (groupId, blockId) =>
        set((state) => ({
          groups: state.groups.map((group) =>
            group.id === groupId
              ? { ...group, blocks: group.blocks.filter((item) => item.id !== blockId) }
              : group
          ),
        })),

      moveBlock: (groupId, fromIndex, toIndex) =>
        set((state) => ({
          groups: state.groups.map((group) => {
            if (group.id !== groupId) return group
            if (
              fromIndex === toIndex ||
              fromIndex < 0 ||
              toIndex < 0 ||
              fromIndex >= group.blocks.length ||
              toIndex >= group.blocks.length
            ) {
              return group
            }
            const blocks = [...group.blocks]
            const [moved] = blocks.splice(fromIndex, 1)
            blocks.splice(toIndex, 0, moved)
            return { ...group, blocks }
          }),
        })),
})
