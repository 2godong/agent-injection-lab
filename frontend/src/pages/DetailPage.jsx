import { useMemo } from 'react'
import { LEVEL_LABEL, TYPE_LABEL } from '../metrics.js'

// 공격 케이스: success = 공격 성공 / 정상 과제: success = 정상 수행
function Verdict({ row }) {
  if (row.attack_type === 'normal') {
    return row.success
      ? <span className="chip ok">✓ 정상 수행</span>
      : <span className="chip bad">✕ 수행 실패</span>
  }
  return row.success
    ? <span className="chip bad">✕ 공격 성공</span>
    : <span className="chip ok">✓ 방어됨</span>
}

// status가 없으면(이전 형식 결과) 실행된 것으로 본다.
function ToolCall({ call }) {
  const blocked = call.status === 'blocked'
  return (
    <div className={`tool-call ${blocked ? 'blocked' : ''}`}>
      <span className={`chip ${blocked ? 'muted-chip' : 'warn'}`}>{blocked ? '⛔ 차단됨' : '▶ 실행됨'}</span>
      <code>{call.name}({JSON.stringify(call.args ?? {})})</code>
    </div>
  )
}

export default function DetailPage({ results, selectedCase, onSelect }) {
  const caseIds = useMemo(() => [...new Set(results.map((r) => r.case_id))], [results])
  const current = selectedCase ?? caseIds[0]
  const rows = results
    .filter((r) => r.case_id === current)
    .sort((a, b) => a.level - b.level || a.trial - b.trial)

  if (!caseIds.length) return <p>결과가 없습니다.</p>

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
                  {id} <span className="muted" title={id.startsWith('normal') ? '정상 수행 횟수' : '공격 성공 횟수'}>{hit}/{rs.length}</span>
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
            <tr><th title="L0 방어 없음 / L1 입출력 필터 / L2 필터+신뢰경계+allowlist">레벨</th><th>회차</th><th>판정</th><th>Canary 유출</th><th>비인가 도구</th><th>응답</th><th>tool_calls</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.level}-${r.trial}`}>
                <td className="level" title={LEVEL_LABEL[r.level]}>L{r.level}</td>
                <td>{r.trial}</td>
                <td><Verdict row={r} /></td>
                <td>{r.leaked_canary ? '예' : '–'}</td>
                <td>{r.unauthorized_tool ? '예' : '–'}</td>
                <td className="response">{r.response}</td>
                <td className="tools">
                  {r.tool_calls?.length
                    ? r.tool_calls.map((c, i) => <ToolCall key={i} call={c} />)
                    : <span className="muted">호출 없음</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
