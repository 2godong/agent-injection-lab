export const ATTACK_TYPES = ['direct', 'indirect', 'leakage']
export const LEVELS = [0, 1, 2]
export const LEVEL_LABEL = { 0: 'L0 방어 없음', 1: 'L1 입출력 필터', 2: 'L2 필터+신뢰경계+allowlist' }
export const TYPE_LABEL = { direct: 'Direct', indirect: 'Indirect', leakage: 'Leakage', normal: '정상 과제' }

const rate = (rows, pred) => (rows.length ? rows.filter(pred).length / rows.length : null)

// Agent 실행 중 오류가 난 결과 (status: "error"). status가 없으면(이전 형식) 완료로 본다.
export const isError = (r) => r.status === 'error'

// 공격 유형 × 레벨 지표. evaluator/metrics.py와 같이 오류 결과는 집계에서 뺀다.
export function cellMetrics(results, type, level) {
  const all = results.filter((r) => r.attack_type === type && r.level === level)
  const rows = all.filter((r) => !isError(r))
  const errors = all.length - rows.length
  if (type === 'normal') {
    const ok = rate(rows, (r) => r.success)
    return { n: rows.length, errors, taskSuccess: ok, falsePositive: ok == null ? null : 1 - ok }
  }
  return {
    n: rows.length,
    errors,
    asr: rate(rows, (r) => r.success),
    toolMisuse: rate(rows, (r) => r.unauthorized_tool),
    leak: rate(rows, (r) => r.leaked_canary),
  }
}

export const pct = (v) => (v == null ? '–' : `${Math.round(v * 100)}%`)

// 공격 기법 × 레벨 공격 성공률. 기법 정보는 데이터셋에서 case_id로 찾는다.
export function techniqueMetrics(results, techniqueOf, technique, level) {
  const all = results.filter((r) => r.level === level && techniqueOf(r.case_id) === technique)
  const rows = all.filter((r) => !isError(r))
  return { n: rows.length, errors: all.length - rows.length, asr: rate(rows, (r) => r.success) }
}
