export interface FormatState {
  bold: boolean
  italic: boolean
  underline: boolean
}

export const emptyFormat: FormatState = { bold: false, italic: false, underline: false }

export interface DropHint {
  key: string
  before: boolean
}

export type DragPayload =
  | { type: 'group'; index: number }
  | { type: 'block'; groupId: string; index: number }
