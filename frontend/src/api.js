// VITE_API_BASE가 비어 있으면 가짜 데이터(mock)를 사용한다.
// B의 Evaluator(FastAPI)가 준비되면 .env에 VITE_API_BASE=http://localhost:8000 처럼 설정.
import mockResults from './mock/results.json'

const BASE = import.meta.env.VITE_API_BASE

export const usingMock = !BASE

export async function fetchResults() {
  if (usingMock) return mockResults
  const res = await fetch(`${BASE}/results`)
  if (!res.ok) throw new Error(`GET /results 실패: ${res.status}`)
  return res.json()
}

// body 예: { attack_types: ['direct'], levels: [0, 1, 2], trials: 3 }
// 요청 형식은 B와 합의 후 맞출 것
export async function runTests(body) {
  if (usingMock) {
    await new Promise((r) => setTimeout(r, 800))
    return { status: 'ok (mock)', requested: body }
  }
  const res = await fetch(`${BASE}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`POST /run 실패: ${res.status}`)
  return res.json()
}
