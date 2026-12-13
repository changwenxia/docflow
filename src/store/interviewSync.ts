import { useInterviewStore, type DocGroup } from './interviewStore'

const SAVE_URL = '/api/interview/save'
const DEBOUNCE_MS = 2000
const PERIODIC_MS = 30 * 60 * 1000
const SYNCED_KEY = 'interview-doc-v4-synced'

export type SyncState = 'idle' | 'saving' | 'saved' | 'error'

let timer: number | undefined
let interval: number | undefined
let inFlight = false
let pending = false
let started = false

function snapshot(state: { title: string; groups: DocGroup[] }) {
  return JSON.stringify({ title: state.title, groups: state.groups })
}

function readSynced() {
  try {
    return localStorage.getItem(SYNCED_KEY)
  } catch {
    return null
  }
}

function writeSynced(value: string) {
  try {
    localStorage.setItem(SYNCED_KEY, value)
  } catch {
    // localStorage 不可用时忽略，仅影响启动时是否需要补同步
  }
}

async function saveNow(force = false) {
  const payload = snapshot(useInterviewStore.getState())
  if (!force && payload === readSynced()) return
  if (inFlight) {
    pending = true
    return
  }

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
    writeSynced(payload)
    useInterviewStore.setState({ syncState: 'saved', syncError: '' })
  } catch (error) {
    useInterviewStore.setState({
      syncState: 'error',
      syncError: error instanceof Error ? error.message : String(error),
    })
  } finally {
    inFlight = false
    if (pending) {
      pending = false
      schedule()
    }
  }
}

function schedule() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => void saveNow(), DEBOUNCE_MS)
}

/** 页面加载时启动：补传未同步的本地修改，监听后续编辑，并每半小时兜底一次 */
export function startInterviewSync() {
  if (started) return () => {}
  started = true

  void saveNow()
  const unsubscribe = useInterviewStore.subscribe((state, prev) => {
    if (state.title !== prev.title || state.groups !== prev.groups) schedule()
  })
  interval = window.setInterval(() => void saveNow(), PERIODIC_MS)

  return () => {
    unsubscribe()
    window.clearInterval(interval)
    window.clearTimeout(timer)
    started = false
  }
}

/** 供页面上的「同步到代码库」按钮手动触发 */
export function syncNow() {
  void saveNow(true)
}
