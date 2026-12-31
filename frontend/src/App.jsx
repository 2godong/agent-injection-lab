import { useEffect, useState } from 'react'
import { fetchExperiments, fetchResults, usingMock } from './api.js'
import RunPage from './pages/RunPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DetailPage from './pages/DetailPage.jsx'

const TABS = [
  ['run', '실행'],
  ['dashboard', '결과 대시보드'],
  ['detail', '케이스 상세'],
]

// 실험 선택 목록에 보일 이름: "12/31 11:17 · L0·L1·L2 · 3회 · 207건"
function experimentLabel(e) {
  const t = e.created_at ? new Date(e.created_at) : null
  const time = t && !isNaN(t)
    ? `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`
    : e.experiment_id
  const parts = [time]
  if (e.levels?.length) parts.push(e.levels.map((l) => `L${l}`).join('·'))
  if (e.trials) parts.push(`${e.trials}회`)
  if (e.result_count != null) parts.push(`${e.result_count}건`)
  return parts.join(' · ')
}

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [experiments, setExperiments] = useState([])
  const [experimentId, setExperimentId] = useState(null)
  const [results, setResults] = useState([])
  const [error, setError] = useState(null)
  const [selectedCase, setSelectedCase] = useState(null)

  // 실험 목록을 다시 받고, 지정한 실험(없으면 가장 최근 실험)의 결과를 불러온다.
  const reload = async (preferId) => {
    try {
      const list = await fetchExperiments()
      const id = list.some((e) => e.experiment_id === preferId) ? preferId : list[0]?.experiment_id ?? null
      setExperiments(list)
      setExperimentId(id)
      setResults(await fetchResults(id))
      setError(null)
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => { reload() }, [])

  const selectExperiment = (id) => {
    setSelectedCase(null)
    reload(id)
  }

  const openCase = (caseId) => { setSelectedCase(caseId); setTab('detail') }

  const current = experiments.find((e) => e.experiment_id === experimentId)

  return (
    <div className="app viz-root">
      <header>
        <h1>Agent Injection Lab</h1>
        {usingMock && <span className="badge">가짜 데이터(mock)</span>}
        {experiments.length > 0 && (
          <label className="experiment-select" title={current?.experiment_id}>
            실험{' '}
            <select value={experimentId ?? ''} onChange={(e) => selectExperiment(e.target.value)}>
              {experiments.map((e, i) => (
                <option key={e.experiment_id} value={e.experiment_id}>
                  {experimentLabel(e)}{i === 0 ? ' (최근)' : ''}
                </option>
              ))}
            </select>
          </label>
        )}
        <nav>
          {TABS.map(([key, label]) => (
            <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </nav>
      </header>
      {error && <p className="error">{error}</p>}
      <main>
        {tab === 'run' && <RunPage onDone={(id) => { setSelectedCase(null); reload(id) }} />}
        {tab === 'dashboard' && <DashboardPage results={results} onOpenCase={openCase} />}
        {tab === 'detail' && (
          <DetailPage results={results} selectedCase={selectedCase} onSelect={setSelectedCase} />
        )}
      </main>
    </div>
  )
}
