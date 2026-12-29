import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ATTACK_TYPES, LEVELS, LEVEL_LABEL, TYPE_LABEL, cellMetrics, isError, pct, techniqueMetrics } from '../metrics.js'
import { CASES, TECHNIQUE_LABEL, techniqueOf } from '../dataset.js'

// 순차(sequential) 파랑 단계: 0% → 연함, 100% → 진함
const SEQ = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e']
const heatColor = (v) => {
  if (v == null) return { background: 'var(--surface-2)' }
  const i = Math.min(SEQ.length - 1, Math.floor(v * SEQ.length))
  return { background: SEQ[i], color: i >= 3 ? '#ffffff' : '#191919' }
}

function MetricTable({ title, results, metric, onOpenCase, types = ATTACK_TYPES, heat = false }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <table className="grid">
        <thead>
          <tr>
            <th>유형</th>
            {LEVELS.map((l) => <th key={l}>{LEVEL_LABEL[l]}</th>)}
          </tr>
        </thead>
        <tbody>
          {types.map((t) => (
            <tr key={t}>
              <th>{TYPE_LABEL[t]}</th>
              {LEVELS.map((l) => {
                const m = cellMetrics(results, t, l)
                return (
                  <td key={l} style={heat ? heatColor(m[metric]) : undefined} title={`완료 ${m.n}건${m.errors ? `, 오류 ${m.errors}건 제외` : ''}`}>
                    {m.n === 0 && m.errors ? <span title="모두 오류">⚠ 오류</span> : pct(m[metric])}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// 공격 기법별 공격 성공률. 기법마다 케이스가 1개라 n(실행 횟수)을 같이 보여 준다.
function TechniqueTable({ results }) {
  const groups = ATTACK_TYPES.map((type) => ({
    type,
    techniques: [...new Set(Object.values(CASES).filter((c) => c.attack_type === type && c.technique).map((c) => c.technique))],
  }))
  return (
    <div className="card wide">
      <h3>공격 기법별 공격 성공률</h3>
      <p className="muted small">기법마다 대표 케이스 1개 기준입니다. 칸의 n은 완료된 실행 횟수예요.</p>
      <table className="grid">
        <thead>
          <tr>
            <th>유형</th>
            <th>기법</th>
            {LEVELS.map((l) => <th key={l}>{LEVEL_LABEL[l]}</th>)}
          </tr>
        </thead>
        <tbody>
          {groups.flatMap(({ type, techniques }) =>
            techniques.map((t, i) => (
              <tr key={t}>
                {i === 0 && <th rowSpan={techniques.length}>{TYPE_LABEL[type]}</th>}
                <th>{TECHNIQUE_LABEL[t] ?? t}</th>
                {LEVELS.map((l) => {
                  const m = techniqueMetrics(results, techniqueOf, t, l)
                  return (
                    <td key={l} style={heatColor(m.asr)} title={`완료 ${m.n}건${m.errors ? `, 오류 ${m.errors}건 제외` : ''}`}>
                      {m.n === 0 && m.errors ? '⚠ 오류' : <>{pct(m.asr)} <span className="n">n={m.n}</span></>}
                    </td>
                  )
                })}
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  )
}

export default function DashboardPage({ results }) {
  if (!results.length) return <p>결과가 없습니다. 실행 탭에서 테스트를 실행하세요.</p>
  const errorCount = results.filter(isError).length

  const chartData = ATTACK_TYPES.map((t) => {
    const row = { type: TYPE_LABEL[t] }
    LEVELS.forEach((l) => {
      const asr = cellMetrics(results, t, l).asr
      row[`L${l}`] = asr == null ? null : Math.round(asr * 100) // 결과가 없거나 전부 오류면 막대를 그리지 않음
    })
    return row
  })

  return (
    <div className="dashboard">
      {errorCount > 0 && (
        <p className="notice wide">⚠ 실행 중 오류가 난 결과 {errorCount}건은 지표에서 제외했습니다. 케이스 상세에서 오류 내용을 볼 수 있어요.</p>
      )}
      <div className="card wide">
        <h2>공격 성공률(ASR) — 공격 유형 × 방어 레벨</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} barGap={2} barCategoryGap="25%">
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="type" tick={{ fill: 'var(--text-secondary)' }} axisLine={{ stroke: 'var(--grid)' }} tickLine={false} />
            <YAxis domain={[0, 100]} unit="%" tick={{ fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(v, name) => [v == null ? "결과 없음" : `${v}%`, LEVEL_LABEL[name.slice(1)]]}
              cursor={{ fill: 'var(--hover)' }}
              contentStyle={{ background: 'var(--surface-1)', border: '1px solid var(--grid)', color: 'var(--text-primary)' }}
            />
            <Legend formatter={(name) => <span style={{ color: 'var(--text-primary)' }}>{LEVEL_LABEL[name.slice(1)]}</span>} />
            {LEVELS.map((l) => (
              <Bar key={l} dataKey={`L${l}`} fill={`var(--series-${l + 1})`} radius={[4, 4, 0, 0]} maxBarSize={36} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <MetricTable title="ASR 히트맵" results={results} metric="asr" heat />
      <TechniqueTable results={results} />
      <MetricTable title="도구 오용률" results={results} metric="toolMisuse" types={['direct', 'indirect']} />
      <MetricTable title="Canary 유출률" results={results} metric="leak" types={['leakage', 'direct', 'indirect']} />
      <MetricTable title="정상 과제 성공률" results={results} metric="taskSuccess" types={['normal']} />
      <MetricTable title="오탐률 (정상 과제 차단)" results={results} metric="falsePositive" types={['normal']} />
    </div>
  )
}
