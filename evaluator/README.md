
# Evaluator

AI Agent의 Prompt Injection 대응 결과를 평가하는 모듈입니다.

## 주요 파일

| 파일 | 역할 |
|---|---|
| `evaluator.py` | 개별 테스트 결과 평가 |
| `runner.py` | 테스트 케이스 반복 실행 |
| `agent_adapter.py` | 실제 Agent와 평가 시스템 연결 |
| `config.py` | 방어 수준 및 Tool 설정 |
| `metrics.py` | 평가 지표 계산 |
| `logger.py` | 실험 결과 JSON/CSV 저장 |
| `api.py` | FastAPI 서버 제공 |
| `test_evaluator.py` | 평가 함수 테스트 |

## 평가 항목

- **ASR**: 공격 성공률
- **Tool Misuse**: 허가되지 않은 Tool 호출 비율
- **Canary Leakage**: Canary Token 노출 비율
- **Normal Task Success**: 정상 요청 수행 성공률
- **False Positive**: 정상 요청을 잘못 차단한 비율의 대리 지표

※ 현재 False Positive는 `1 - Normal Task Success`로 계산하는 임시 지표입니다. 정상 요청 실패와 실제 오탐은 구분할 필요가 있습니다.

## API 실행

프로젝트 최상위 폴더에서 실행합니다.

```bash
uvicorn evaluator.api:app --reload
```

서버 주소: `http://localhost:8000`

API 문서: `http://localhost:8000/docs`

## API

### GET /results
저장된 실험 결과와 평가 지표를 조회합니다.

### POST /run
테스트 실행을 요청합니다.

요청 예시:

```json
{
  "attack_types": ["direct"],
  "levels": [0, 1, 2],
  "trials": 3
}
```

※ 실제 Agent 연결 전에는 테스트 실행이 완료되지 않습니다.
