import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { unpack, type Dataset } from './data'
type Feed = ReturnType<typeof unpack>
type State = {
  data: Feed
  busy: boolean
  status: 'ready' | 'updated' | 'offline' | 'warning'
  refresh: () => void
}
const Agent = createContext<State | null>(null)
export function useAgent() {
  const agent = useContext(Agent)
  if (!agent) throw Error('Agent not initialized')
  return agent
}

export const archiveOnly = import.meta.env.MODE === 'demo'
const storageKey = archiveOnly ? 'thirdline.archive.v1' : 'thirdline.matches.v1'
function saved() {
  try {
    const text = localStorage.getItem(storageKey)
    if (text) return unpack(JSON.parse(text) as Dataset)
  } catch {}
}

async function request(refresh: boolean) {
  if (archiveOnly && refresh) throw Error('Read-only archive')
  const response = await fetch(
    archiveOnly ? './matches.json' : refresh ? '/api/refresh' : '/api/dashboard',
    {
      method: refresh ? 'POST' : 'GET',
      headers: { 'X-Thirdline': 'dashboard' },
      cache: 'no-store',
      signal: AbortSignal.timeout(refresh ? 180000 : 15000),
    },
  )
  if (!response.ok) throw Error(String(response.status))
  const raw = (await response.json()) as Dataset
  const next = unpack(raw)
  // A hosted cache may expire between visits. Keep more recent verified fixtures.
  if (raw.mode === 'cloud') {
    const previous = saved()
    if (
      previous?.mode === 'cloud' &&
      previous.asOf === raw.asOf &&
      previous.rows.length > raw.rows.length
    )
      return { ...previous, warnings: 1 }
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(raw))
  } catch {}
  return next
}
export function AgentProvider({ children, fa }: { children: ReactNode; fa: boolean }) {
  const [data, setData] = useState<Feed>()
  const [busy, setBusy] = useState(true)
  const [status, setStatus] = useState<State['status']>('ready')
  async function load(refresh = false) {
    setBusy(true)
    try {
      const next = await request(refresh)
      setData(next)
      setStatus(next.warnings ? 'warning' : refresh ? 'updated' : 'ready')
    } catch {
      setStatus('offline')
      if (!data) {
        const previous = saved()
        if (previous) setData(previous)
        else document.getElementById('boot')?.remove()
      }
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void load()
  }, [])
  if (!data)
    return (
      <main className="shell workspace" dir={fa ? 'rtl' : 'ltr'}>
        <div className="panel empty" role="status">
          {busy ? (
            fa ? (
              'در حال بارگذاری…'
            ) : (
              'Loading matches…'
            )
          ) : (
            <>
              <h3>{fa ? 'دسترسی به ایجنت برقرار نشد' : 'Agent unavailable'}</h3>
              <button className="btn primary" onClick={() => load()}>
                {fa ? 'تلاش دوباره' : 'Retry'}
              </button>
            </>
          )}
        </div>
      </main>
    )
  return (
    <Agent.Provider value={{ data, busy, status, refresh: () => load(true) }}>
      {children}
    </Agent.Provider>
  )
}
