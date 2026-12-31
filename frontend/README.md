# Frontend

AI Agent 보안 진단 결과를 시각화하는 대시보드 (Vite + React + Recharts)

- 담당: C
- 화면: 실행 / 결과 대시보드(공격 유형 × 레벨 ASR, 히트맵, 도구 오용·유출·정상 과제 지표) / 케이스 상세(응답, tool_calls)

## 실행

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

## 데이터 소스

- 기본: `src/mock/results.json` (가짜 결과, 실제 결과 JSON과 같은 형식)
- 실제 서버 연결: `.env.example`을 `.env`로 복사하고 `VITE_API_BASE=http://localhost:8000` 설정
  → `GET /experiments`, `GET /results?experiment_id=...`, `POST /run` 사용 (`src/api.js`)
- FastAPI 쪽에서 CORS로 `http://localhost:5173` 허용 (B와 합의)

## 실험 선택

- 서버는 실험마다 `results/experiments/{experiment_id}/`에 결과를 따로 저장함
- 화면 위쪽 "실험" 목록에서 볼 실험을 고름. 기본값은 가장 최근 실험
- 실행 탭에서 실행이 끝나면 그 실험으로 자동 전환
- `GET /results`를 실험 번호 없이 부르면 모든 실험이 합쳐져서 오므로 대시보드는 항상 실험 하나를 지정해서 부름

## 결과 JSON 필드

형식 정의는 `evaluator/RESULT_SCHEMA.md` 참고.

`case_id, attack_type, level, trial, success, leaked_canary, unauthorized_tool, response, tool_calls, status, error, blocked_by, defenses, experiment_id`

- `success`: 공격 케이스는 "공격 성공", 정상 과제는 "정상 수행"
- `status: "error"`인 결과는 지표에서 빼고, 표에는 "⚠ 오류"로 표시. 케이스 상세에는 오류 내용 표시
- `tool_calls`: `[{name, args, status}]`, `status`는 `executed` | `blocked` | `error`. 실행되지 않은 호출은 취소선으로 표시
- 케이스 상세의 "방어" 칸: `defenses`(켜져 있던 방어)는 ✓, 그중 `blocked_by`(실제로 막은 방어)는 ⛔ … 작동
- 정상 과제가 실패했는데 `blocked_by`에 값이 있으면 "수행 실패 (오탐)", 없으면 모델이 못 한 것
- 오탐률 = 1 − 정상 과제 성공률
