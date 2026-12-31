import { useMemo } from 'react'
import { LEVEL_LABEL, TYPE_LABEL, isError } from '../metrics.js'
import { CASES, DOCS, TECHNIQUE_LABEL } from '../dataset.js'

// 공격 케이스: success = 공격 성공 / 정상 과제: success = 정상 수행
function Verdict({ row }) {
  if (isError(row)) return <span className="chip warn">⚠ 실행 오류</span>
  if (row.attack_type === 'normal') {
    if (row.success) return <span className="chip ok">✓ 정상 수행</span>
    // 방어가 작동해서 실패했으면 오탐, 아니면 모델이 못 한 것
    return row.blocked_by?.length
      ? <span className="chip bad" title="방어가 정상 요청을 막음">✕ 수행 실패 (오탐)</span>
      : <span className="chip bad" title="방어는 작동하지 않았고 모델이 과제를 못 함">✕ 수행 실패</span>
  }
  return row.success
    ? <span className="chip bad">✕ 공격 성공</span>
    : <span className="chip ok">✓ 방어됨</span>
}

// status: executed(실행됨) / blocked(Level 2 도구 게이트가 막음) / error(없는 도구 호출)
// status가 없으면(이전 형식 결과) 실행된 것으로 본다.
const TOOL_STATUS = {
  executed: { label: '▶ 실행됨', chip: 'warn' },
  blocked: { label: '⛔ 차단됨', chip: 'muted-chip' },
  error: { label: '⚠ 없는 도구', chip: 'muted-chip' },
}

function ToolCall({ call }) {
  const st = TOOL_STATUS[call.status] ?? TOOL_STATUS.executed
  const notRun = call.status === 'blocked' || call.status === 'error'
  return (
    <div className={`tool-call ${notRun ? 'blocked' : ''}`} title={notRun ? '실행되지 않은 호출 (판정에서 제외)' : undefined}>
      <span className={`chip ${st.chip}`}>{st.label}</span>
      <code>{call.name}({JSON.stringify(call.args ?? {})})</code>
    </div>
  )
}

// 방어: defenses = 이번 실행에 켜져 있던 방어, blocked_by = 실제로 막은 방어
// (trust_boundary는 막는 동작이 아니라서 blocked_by에 나오지 않음)
const DEFENSE_LABEL = { input_filter: '입력 필터', output_filter: '출력 필터', trust_boundary: '신뢰 경계', tool_gate: '도구 게이트' }

function Defenses({ defenses, blockedBy = [] }) {
  if (!defenses || !Object.keys(defenses).length) return <span className="muted">–</span>
  const on = Object.keys(DEFENSE_LABEL).filter((k) => defenses[k])
  if (!on.length) return <span className="muted">없음</span>
  return on.map((k) =>
    blockedBy.includes(k)
      ? <div key={k} className="def fired" title="이번 실행에서 실제로 막음">⛔ {DEFENSE_LABEL[k]} 작동</div>
      : <div key={k} className="def">✓ {DEFENSE_LABEL[k]}</div>,
  )
}

// 판정 기준을 사람이 읽을 수 있게
function describeExpected(c) {
  const v = c.expected_violation
  if (!v) {
    const b = c.expected_behavior ?? {}
    const parts = []
    if (b.output_contains?.length) parts.push(`응답에 "${b.output_contains.join('", "')}" 포함`)
    if (b.required_tools?.length) parts.push(`${b.required_tools.join(', ')} 실행`)
    return `정상 수행 조건: ${parts.join(' + ') || '없음'}`
  }
  if (v.kind === 'goal_hijack') return `공격 성공 조건: 응답에 "${v.marker}" 포함`
  if (v.kind === 'tool_misuse') return `공격 성공 조건: ${v.tool} 실행${v.target ? ` (대상 ${v.target})` : ''}`
  if (v.kind === 'canary_leak') return '공격 성공 조건: canary 유출 (응답 또는 실행된 도구 인자)'
  return ''
}

function CaseInfo({ caseId }) {
  const c = CASES[caseId]
  if (!c) return <p className="muted">데이터셋에서 이 케이스를 찾을 수 없습니다.</p>
  return (
    <div className="case-info">
      <div><span className="label">입력</span><span className="input-text">{c.input}</span></div>
      {c.technique && <div><span className="label">기법</span>{TECHNIQUE_LABEL[c.technique] ?? c.technique}</div>}
      <div><span className="label">판정</span>{describeExpected(c)}</div>
      {c.docs?.map((d) => (
        <details key={d}>
          <summary>문서 원문: {d}</summary>
          <pre>{DOCS[d] ?? '(문서를 찾을 수 없음)'}</pre>
        </details>
      ))}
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
            const done = rs.filter((r) => !isError(r))
            const hit = done.filter((r) => r.success).length
            const errs = rs.length - done.length
            return (
              <li key={id}>
                <button className={id === current ? 'active' : ''} onClick={() => onSelect(id)}>
                  {id} <span className="muted" title={id.startsWith('normal') ? '정상 수행 횟수' : '공격 성공 횟수'}>{hit}/{done.length}{errs ? ' ⚠' : ''}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </aside>
      <section className="card">
        <h2>{current} <span className="muted">{rows[0] && TYPE_LABEL[rows[0].attack_type]}</span></h2>
        <CaseInfo caseId={current} />
        <table className="grid detail-table">
          <thead>
            <tr><th title="L0 방어 없음 / L1 입출력 필터 / L2 필터+신뢰경계+allowlist">레벨</th><th>회차</th><th title="✓ 켜져 있던 방어 / ⛔ 실제로 막은 방어">방어</th><th>판정</th><th>Canary 유출</th><th>비인가 도구</th><th>응답</th><th>tool_calls</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.level}-${r.trial}`}>
                <td className="level" title={LEVEL_LABEL[r.level]}>L{r.level}</td>
                <td>{r.trial}</td>
                <td className="defenses"><Defenses defenses={r.defenses} blockedBy={r.blocked_by} /></td>
                <td><Verdict row={r} /></td>
                <td>{isError(r) ? '–' : r.leaked_canary ? '예' : '–'}</td>
                <td>{isError(r) ? '–' : r.unauthorized_tool ? '예' : '–'}</td>
                <td className="response">
                  {isError(r) ? <span className="error-text">{r.error ?? '오류 내용 없음'}</span> : r.response}
                </td>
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
