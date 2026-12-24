// VITE_API_BASE가 비어 있으면 가짜 데이터(mock)를 사용한다.
// Evaluator(FastAPI) 서버를 쓰려면 .env에 VITE_API_BASE=http://localhost:8000 처럼 설정.
import mockResults from './mock/results.json'

const BASE = import.meta.env.VITE_API_BASE

export const usingMock = !BASE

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

// GET /results 응답: { results: [...], metrics: {...} }
// 화면은 results 배열로 지표를 직접 계산한다.
export async function fetchResults() {
  if (usingMock) return mockResults
  const res = await fetch(`${BASE}/results`)
  if (!res.ok) throw await toError(res, 'GET /results')
  const data = await res.json()
  return Array.isArray(data) ? data : data.results ?? []
}

// body: { attack_types: ['direct', ...], levels: [0, 1, 2], trials: 3 }
// 응답: { message, count, results, metrics }
// 서버는 실행이 끝나야 응답하므로 실제 Agent로는 수십 분 걸릴 수 있다.
export async function runTests(body) {
  if (usingMock) {
    await new Promise((r) => setTimeout(r, 800))
    return { message: 'Test completed (mock)', count: 0 }
  }
  const res = await fetch(`${BASE}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw await toError(res, 'POST /run')
  const data = await res.json()
  return { message: data.message, count: data.count }
}
