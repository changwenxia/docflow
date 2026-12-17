import { create } from 'zustand'
import { createDocumentState, type DocumentState } from './documentStore'

export const useLearnStore = create<DocumentState>()(createDocumentState('学习笔记', []))
