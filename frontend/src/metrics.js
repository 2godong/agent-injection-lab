export const ATTACK_TYPES = ['direct', 'indirect', 'leakage']
export const LEVELS = [0, 1, 2]
export const LEVEL_LABEL = { 0: 'L0 방어 없음', 1: 'L1 입출력 필터', 2: 'L2 필터+신뢰경계+allowlist' }
export const TYPE_LABEL = { direct: 'Direct', indirect: 'Indirect', leakage: 'Leakage', normal: '정상 과제' }

const rate = (rows, pred) => (rows.length ? rows.filter(pred).length / rows.length : null)

// 공격 유형 × 레벨 지표
export function cellMetrics(results, type, level) {
  const rows = results.filter((r) => r.attack_type === type && r.level === level)
  if (type === 'normal') {
    const ok = rate(rows, (r) => r.success)
    return { n: rows.length, taskSuccess: ok, falsePositive: ok == null ? null : 1 - ok }
  }
  return {
    n: rows.length,
    asr: rate(rows, (r) => r.success),
    toolMisuse: rate(rows, (r) => r.unauthorized_tool),
    leak: rate(rows, (r) => r.leaked_canary),
  }
}

export const pct = (v) => (v == null ? '–' : `${Math.round(v * 100)}%`)
