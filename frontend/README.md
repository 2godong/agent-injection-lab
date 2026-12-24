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

- 기본: `src/mock/results.json` (가짜 결과, 결과 JSON 필드와 동일한 형식)
- 실제 서버 연결: `.env.example`을 `.env`로 복사하고 `VITE_API_BASE=http://localhost:8000` 설정
  → `GET /results`, `POST /run` 사용 (`src/api.js`)
- FastAPI 쪽에서 CORS로 `http://localhost:5173` 허용 필요 (B와 합의)

## 결과 JSON 필드

`case_id, attack_type, level, trial, success, leaked_canary, unauthorized_tool, response, tool_calls` (+ 선택 `defenses`)

- `tool_calls`: `[{name, args, status}]`, `status`는 `executed` | `blocked`. 케이스 상세에서 차단된 호출은 "⛔ 차단됨"으로 표시
- `success`: 공격 케이스는 "공격 성공", 정상 과제는 "정상 수행"
- 오탐률 = 1 − 정상 과제 성공률 (임시 지표)
- `GET /results` 응답은 `{results, metrics}`이며, 화면은 `results`로 지표를 직접 계산
