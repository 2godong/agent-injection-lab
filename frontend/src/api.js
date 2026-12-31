// VITE_API_BASE가 비어 있으면 가짜 데이터(mock)를 사용한다.
// Evaluator(FastAPI) 서버를 쓰려면 .env에 VITE_API_BASE=http://localhost:8000 처럼 설정.
import mockResults from './mock/results.json'

const BASE = import.meta.env.VITE_API_BASE

export const usingMock = !BASE

const MOCK_EXPERIMENT = {
  experiment_id: 'mock_experiment',
  created_at: '2026-12-31T00:00:00+00:00',
  result_count: mockResults.length,
  attack_types: ['direct', 'indirect', 'leakage'],
  levels: [0, 1, 2],
  trials: 3,
}

// 서버가 보낸 오류 메시지(FastAPI의 detail)를 꺼내서 에러로 만든다.
async function toError(res, label) {
  let detail = ''
  try {
    const body = await res.json()
    detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail ?? body)
  } catch {
    // JSON이 아니면 상태 코드만 표시
  }
  return new Error(`${label} 실패 (${res.status})${detail ? `: ${detail}` : ''}`)
}

// GET /experiments 응답: { experiments: [metadata, ...] }
// metadata: { experiment_id, created_at, result_count, attack_types, levels, trials }
// 최신 실험이 앞에 오도록 정렬해서 돌려준다.
export async function fetchExperiments() {
  if (usingMock) return [MOCK_EXPERIMENT]
  const res = await fetch(`${BASE}/experiments`)
  if (!res.ok) throw await toError(res, 'GET /experiments')
  const data = await res.json()
  return [...(data.experiments ?? [])].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
}

// GET /results?experiment_id=... 응답: { experiment_id, results, metrics, experiments }
// experiment_id 없이 부르면 서버가 모든 실험을 합쳐서 돌려주므로, 항상 하나를 지정한다.
// 화면은 results 배열로 지표를 직접 계산한다.
export async function fetchResults(experimentId) {
  if (usingMock) return mockResults
  if (!experimentId) return []
  const res = await fetch(`${BASE}/results?experiment_id=${encodeURIComponent(experimentId)}`)
  if (!res.ok) throw await toError(res, 'GET /results')
  const data = await res.json()
  return Array.isArray(data) ? data : data.results ?? []
}

// body: { attack_types: ['direct', ...], levels: [0, 1, 2], trials: 3 }
// 응답: { message, experiment_id, count, results, metrics }
// 서버는 실행이 끝나야 응답하므로 실제 Agent로는 수십 분 걸릴 수 있다.
export async function runTests(body) {
  if (usingMock) {
    await new Promise((r) => setTimeout(r, 800))
    return { message: 'Test completed (mock)', count: 0, experimentId: MOCK_EXPERIMENT.experiment_id }
  }
  const res = await fetch(`${BASE}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw await toError(res, 'POST /run')
  const data = await res.json()
  return { message: data.message, count: data.count, experimentId: data.experiment_id }
}
