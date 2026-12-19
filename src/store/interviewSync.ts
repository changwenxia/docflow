import { useLearnStore } from './learnStore'
import { mergeBffGroups, type DocGroup, type DocumentState } from './documentStore'

const BASE_URL = 'http://localhost:3000'
let serverVersion = 0;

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

function snapshot(state: DocumentState) {
  return JSON.stringify({ title: state.title, groups: state.groups })
}

export function startInterviewSync() {
  return useLearnStore.subscribe((state, previous) => {
    if (!inFlight && (state.title !== previous.title || state.groups !== previous.groups)) {
      useLearnStore.setState({ syncState: 'idle', syncError: '' })
    }
  })
}

async function saveNow() {
  const payload = snapshot(useLearnStore.getState())
  if (inFlight) return

  inFlight = true
  useLearnStore.setState({ syncState: 'saving', syncError: '' })
  try {
    const state = useLearnStore.getState();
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
    const changedDuringSave = snapshot(useLearnStore.getState()) !== payload;
    useLearnStore.setState({
      syncState: changedDuringSave ? 'idle' : 'saved',
      syncError: '',
    })
  } catch (error) {
    useLearnStore.setState({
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
        useLearnStore.setState({
          title: data.title,
          groups: mergeBffGroups(data.groups),
        })
        return true;
    } catch (error) {
       return false; 
    }
}

/** 供 Learn 页面手动保存到服务端 */
export function syncNow() {
  void saveNow()
}
