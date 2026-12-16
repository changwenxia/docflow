import { useInterviewStore } from './interviewStore'
import type { DocGroup } from './interviewStore'

const BASE_URL = 'http://localhost:3000'
let serverVersion = 0;

export type SyncState = 'idle' | 'saving' | 'saved' | 'error'

let inFlight = false

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isDocGroupArray(value: unknown): value is DocGroup[] {
  return (
    Array.isArray(value) &&
    value.every(
      (group) =>
        isRecord(group) &&
        typeof group.id === 'string' &&
        typeof group.title === 'string' &&
        Array.isArray(group.blocks) &&
        group.blocks.every(
          (block) =>
            isRecord(block) &&
            typeof block.id === 'string' &&
            typeof block.title === 'string' &&
            typeof block.html === 'string'
        )
    )
  )
}

function snapshot(state: ReturnType<typeof useInterviewStore.getState>) {
  return JSON.stringify({ title: state.title, groups: state.groups })
}

export function startInterviewSync() {
  return useInterviewStore.subscribe((state, previous) => {
    if (!inFlight && (state.title !== previous.title || state.groups !== previous.groups)) {
      useInterviewStore.setState({ syncState: 'idle', syncError: '' })
    }
  })
}

async function saveNow() {
  const payload = snapshot(useInterviewStore.getState())
  if (inFlight) return

  inFlight = true
  useInterviewStore.setState({ syncState: 'saving', syncError: '' })
  try {
    const state = useInterviewStore.getState();
    const res = await fetch(BASE_URL + '/api/interview/save', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({title: state.title, groups: state.groups, baseVersion: serverVersion}),
    })
    const data = (await res.json().catch(() => null)) as { code?: number; data?: {version?: number };message?: string } | null
    if (res.status === 409) {
        await loadFromServer();
        throw new Error('版本冲突，已拉取服务端最新数据，请重试保存')
    }
    if(!res.ok || data?.code !== 0) throw new Error(data?.message || `HTTP ${res.status}`)
    serverVersion = data?.data?.version ?? serverVersion;
    const changedDuringSave = snapshot(useInterviewStore.getState()) !== payload;
    useInterviewStore.setState({
      syncState: changedDuringSave ? 'idle' : 'saved',
      syncError: '',
    })
  } catch (error) {
    useInterviewStore.setState({
      syncState: 'error',
      syncError: error instanceof Error ? error.message : String(error),
    })
  } finally {
    inFlight = false
  }
}

export async function loadFromServer(): Promise<boolean> {
    try {
        const res = await fetch(BASE_URL+'/api/interview');
        if (!res.ok) return false;
        const body = await res.json() as {
            data?: { title?: string;groups?: unknown[];version?: number}
        }
        const data = body?.data;
        if (!data || !isDocGroupArray(data.groups)) return false;
        serverVersion = data.version ?? 0;
        useInterviewStore.setState({title: data.title, groups: data.groups})
        return true;
    } catch (error) {
       return false; 
    }
}

/** 供页面上的「同步到代码库」按钮手动触发 */
export function syncNow() {
  void saveNow()
}
