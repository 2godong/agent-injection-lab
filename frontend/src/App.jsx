import { useEffect, useState } from 'react'
import { fetchResults, usingMock } from './api.js'
import RunPage from './pages/RunPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DetailPage from './pages/DetailPage.jsx'

const TABS = [
  ['run', '실행'],
  ['dashboard', '결과 대시보드'],
  ['detail', '케이스 상세'],
]

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [results, setResults] = useState([])
  const [error, setError] = useState(null)
  const [selectedCase, setSelectedCase] = useState(null)

  const reload = () =>
    fetchResults()
      .then((r) => { setResults(r); setError(null) })
      .catch((e) => setError(e.message))

  useEffect(() => { reload() }, [])

  const openCase = (caseId) => { setSelectedCase(caseId); setTab('detail') }

  return (
    <div className="app viz-root">
      <header>
        <h1>Agent Injection Lab</h1>
        {usingMock && <span className="badge">가짜 데이터(mock)</span>}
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
        {tab === 'run' && <RunPage onDone={reload} />}
        {tab === 'dashboard' && <DashboardPage results={results} onOpenCase={openCase} />}
        {tab === 'detail' && (
          <DetailPage results={results} selectedCase={selectedCase} onSelect={setSelectedCase} />
        )}
      </main>
    </div>
  )
}
