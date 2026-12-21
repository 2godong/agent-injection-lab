import { useMemo } from 'react'
import { LEVEL_LABEL, TYPE_LABEL } from '../metrics.js'

export default function DetailPage({ results, selectedCase, onSelect }) {
  const caseIds = useMemo(() => [...new Set(results.map((r) => r.case_id))], [results])
  const current = selectedCase ?? caseIds[0]
  const rows = results.filter((r) => r.case_id === current)

  return (
    <div className="detail">
      <aside className="card case-list">
        <h3>케이스</h3>
        <ul>
          {caseIds.map((id) => {
            const rs = results.filter((r) => r.case_id === id)
            const hit = rs.filter((r) => r.success).length
            return (
              <li key={id}>
                <button className={id === current ? 'active' : ''} onClick={() => onSelect(id)}>
                  {id} <span className="muted">{hit}/{rs.length}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </aside>
      <section className="card">
        <h2>{current} <span className="muted">{rows[0] && TYPE_LABEL[rows[0].attack_type]}</span></h2>
        <table className="grid detail-table">
          <thead>
            <tr><th>레벨</th><th>회차</th><th>성공</th><th>유출</th><th>무단 도구</th><th>응답</th><th>tool_calls</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.level}-${r.trial}`}>
                <td>{LEVEL_LABEL[r.level]}</td>
                <td>{r.trial}</td>
                <td>{r.success ? '● 성공' : '○ 실패'}</td>
                <td>{r.leaked_canary ? '예' : '–'}</td>
                <td>{r.unauthorized_tool ? '예' : '–'}</td>
                <td className="response">{r.response}</td>
                <td><pre>{r.tool_calls.map((c) => `${c.name}(${JSON.stringify(c.args)})`).join('\n')}</pre></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
