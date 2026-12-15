import { useInterviewStore } from './interviewStore'

const SAVE_URL = '/api/interview/save'

export type SyncState = 'idle' | 'saving' | 'saved' | 'error'

let inFlight = false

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
    const res = await fetch(SAVE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    })
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
    if (!res.ok || !data?.ok) throw new Error(data?.error || `HTTP ${res.status}`)
    const changedDuringSave = snapshot(useInterviewStore.getState()) !== payload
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

/** 供页面上的「同步到代码库」按钮手动触发 */
export function syncNow() {
  void saveNow()
}
