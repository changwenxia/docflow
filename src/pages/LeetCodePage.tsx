import { useEffect, useMemo, useState } from 'react'
import content from '../data/leetcode-content.json'
import './LeetCodePage.css'

const DONE_KEY = 'leetcode:done:v1'

type Level = '简单' | '中等' | '困难'

interface Solution {
  name: string
  idea: string
  speak: string
  code: string
  tc: string
  sc: string
}

interface Block {
  id: string
  no: number
  title: string
  url: string
  level: string
  done: boolean
  idea: string
  speak: string
  solution: string
  code: string
  tc: string
  sc: string
  follow: string[]
  solutions?: Solution[]
}

interface Group {
  id: string
  name: string
  blocks: Block[]
}

const groups = content.groups as Group[]
const total = groups.reduce((n, g) => n + g.blocks.length, 0)

function loadDone(): Record<string, boolean> {
  const base: Record<string, boolean> = {}
  groups.forEach((g) => g.blocks.forEach((b) => { base[b.id] = b.done }))
  try {
    const saved = JSON.parse(localStorage.getItem(DONE_KEY) || '{}') as Record<string, boolean>
    return { ...base, ...saved }
  } catch {
    return base
  }
}

function levelClass(level: string) {
  const l = level as Level
  if (l === '简单') return 'lv lv-easy'
  if (l === '困难') return 'lv lv-hard'
  return 'lv lv-mid'
}

export default function LeetCodePage() {
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>(loadDone)
  const [query, setQuery] = useState('')
  const [onlyUndone, setOnlyUndone] = useState(false)
  const [levelFilter, setLevelFilter] = useState<Level | '全部'>('全部')
  const [active, setActive] = useState(groups[0].id)
  const [copied, setCopied] = useState('')
  const [sync, setSync] = useState<{ state: 'idle' | 'loading' | 'done' | 'error'; msg: string }>({
    state: 'idle',
    msg: '',
  })

  const doneCount = useMemo(
    () => groups.reduce((n, g) => n + g.blocks.filter((b) => doneMap[b.id]).length, 0),
    [doneMap],
  )

  useEffect(() => {
    localStorage.setItem(DONE_KEY, JSON.stringify(doneMap))
  }, [doneMap])

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id.replace('group-', ''))
        })
      },
      { rootMargin: '-8% 0px -78% 0px' },
    )
    groups.forEach((g) => {
      const el = document.getElementById(`group-${g.id}`)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  const toggle = (id: string) => {
    setDoneMap((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const copy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(id)
      setTimeout(() => setCopied(''), 1500)
    } catch {
      setCopied('')
    }
  }

  const jump = (id: string) => {
    document.getElementById(`group-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // 从本地 BFF 拉力扣的通过记录，只做「点亮」，不会把手动勾的取消掉
  const syncLeetCode = async () => {
    if (sync.state === 'loading') return
    setSync({ state: 'loading', msg: '正在拉力扣进度…' })
    try {
      const res = await fetch(`http://localhost:3000/api/leetcode/solved?refresh=${Date.now()}`)
      const json = (await res.json().catch(() => null)) as
        | { code?: number; message?: string; data?: { solved?: number[]; warning?: string } }
        | null
      if (!res.ok || !json || json.code !== 0) {
        setSync({ state: 'error', msg: (json && json.message) || `请求失败 ${res.status}` })
        return
      }
      const solved = json.data?.solved ?? []
      const noToId = new Map<number, string>(
        groups.flatMap((g) => g.blocks.map((b) => [b.no, b.id] as [number, string])),
      )
      const hit = solved.filter((no) => noToId.has(no))
      setDoneMap((prev) => {
        const next = { ...prev }
        hit.forEach((no) => {
          const id = noToId.get(no)
          if (id) next[id] = true
        })
        return next
      })
      setSync({
        state: 'done',
        msg:
          json.data?.warning ||
          `力扣已通过 ${solved.length} 道，题库里点亮 ${hit.length} 道（只加不减，手动勾的不会丢）`,
      })
    } catch {
      setSync({ state: 'error', msg: '连不上本地服务，确认 server 在 3000 端口跑着' })
    }
  }

  const visible = (b: Block) => {
    if (onlyUndone && doneMap[b.id]) return false
    if (levelFilter !== '全部' && b.level !== levelFilter) return false
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      b.title.toLowerCase().includes(q) ||
      String(b.no).includes(q) ||
      b.idea.toLowerCase().includes(q)
    )
  }

  const percent = total ? Math.round((doneCount / total) * 100) : 0

  return (
    <div className="lc-page">
      <div className="lc-topbar">
        <header className="lc-header">
        <div className="lc-head-left">
          <h1>{content.title}</h1>
          <span className="lc-sub">{content.subtitle}</span>
        </div>
        <div className="lc-head-right">
          <div className="lc-progress">
            <span>{doneCount} / {total}</span>
            <i><b style={{ width: `${percent}%` }} /></i>
          </div>
          <input
            className="lc-search"
            placeholder="搜题号 / 题名 / 思路"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label className="lc-toggle">
            <input type="checkbox" checked={onlyUndone} onChange={(e) => setOnlyUndone(e.target.checked)} />
            只看未做
          </label>
          <button className="lc-sync" onClick={syncLeetCode} disabled={sync.state === 'loading'}>
            {sync.state === 'loading' ? '同步中…' : '同步力扣'}
          </button>
        </div>
        </header>

      <nav className="lc-nav" aria-label="按分类和难度浏览题目">
        <div className="lc-nav-inner">
          {groups.filter((g) => g.blocks.some(visible)).map((g) => {
            const n = g.blocks.length
            const d = g.blocks.filter((b) => doneMap[b.id]).length
            return (
              <button
                key={g.id}
                className={active === g.id ? 'lc-nav-item on' : 'lc-nav-item'}
                onClick={() => jump(g.id)}
              >
                {g.name}
                <em>{d}/{n}</em>
              </button>
            )
          })}
        </div>
      </nav>
      <nav className="lc-level-nav" aria-label="按难度筛选题目">
        <div className="lc-level-inner">
          <span className="lc-nav-label">难度</span>
          {(['全部', '简单', '中等', '困难'] as const).map((level) => (
            <button
              key={level}
              type="button"
              className={`lc-nav-item lc-level-item${levelFilter === level ? ' on' : ''}`}
              aria-pressed={levelFilter === level}
              onClick={() => setLevelFilter(level)}
            >
              {level}
            </button>
          ))}
        </div>
      </nav>
      </div>

      <main className="lc-main">
        {sync.msg && (
          <div className={sync.state === 'error' ? 'lc-sync-tip err' : 'lc-sync-tip'}>
            <span>{sync.msg}</span>
            <button onClick={() => setSync({ state: 'idle', msg: '' })}>×</button>
          </div>
        )}
        {groups.map((g) => {
          const list = g.blocks.filter(visible)
          if (!list.length) return null
          return (
            <section key={g.id} id={`group-${g.id}`} className="lc-section">
              <h2>
                {g.name}
                <span>{list.length} 题</span>
              </h2>

              {list.map((b) => (
                <article key={b.id} id={`q-${b.no}`} className={doneMap[b.id] ? 'lc-card done' : 'lc-card'}>
                  <div className="lc-card-head">
                    <button
                      className={doneMap[b.id] ? 'lc-check on' : 'lc-check'}
                      onClick={() => toggle(b.id)}
                      title="标记完成 / 取消"
                    >
                      {doneMap[b.id] ? '✓' : ''}
                    </button>
                    <h3>
                      <a className="lc-problem-link" href={b.url} target="_blank" rel="noopener noreferrer">
                        <span className="lc-no">{b.no}.</span> {b.title}
                        <span className="lc-link-mark" aria-hidden="true">↗</span>
                      </a>
                    </h3>
                    <span className={levelClass(b.level)}>{b.level}</span>
                  </div>

                  {(b.solutions ?? [{
                    name: b.solution,
                    idea: b.idea,
                    speak: b.speak,
                    code: b.code,
                    tc: b.tc,
                    sc: b.sc,
                  }]).map((solution, index) => {
                    const copyId = `${b.id}-solution-${index}`
                    return (
                      <section className="lc-solution" key={copyId}>
                        <div className="lc-sec">
                          <h4>核心思路</h4>
                          <p>{solution.idea}</p>
                        </div>
                        <div className="lc-sec">
                          <h4>口述思路</h4>
                          <p>{solution.speak}</p>
                        </div>
                        <div className="lc-sec">
                          <h4>
                            参考代码:
                            <span className="lc-solution-title">{solution.name}</span>
                            <button className="lc-copy" onClick={() => copy(copyId, solution.code)}>
                              {copied === copyId ? '已复制' : '复制'}
                            </button>
                          </h4>
                          <pre><code>{solution.code}</code></pre>
                        </div>
                        <div className="lc-sec lc-meta">
                          <span>时间 {solution.tc}</span>
                          <span>空间 {solution.sc}</span>
                        </div>
                      </section>
                    )
                  })}

                  <div className="lc-sec">
                    <h4>可能追问</h4>
                    <div>
                      {b.follow.map((f, i) => <p key={i}>{f}</p>)}
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )
        })}
      </main>
    </div>
  )
}
