# Agent Injection Lab

## 1. 프로젝트 소개

**LLM 기반 AI Agent의 Prompt Injection 취약점 분석 및 자동화된 보안 진단 플랫폼 개발**

본 프로젝트는 LLM 기반 AI Agent를 대상으로 Prompt Injection 공격을 수행하고, 공격에 따른 취약점과 방어 기법의 효과를 분석하는 것을 목표로 한다.

사용자 입력 및 외부 문서에 악의적인 지시를 삽입하는 다양한 공격 시나리오를 구성하고, 방어 수준에 따른 Agent의 응답과 도구 호출 결과를 비교한다.

또한 보안 테스트 및 평가 과정을 자동화하고, 실험 결과를 수집·분석·시각화하여 AI Agent의 보안성과 방어 체계의 한계를 진단하는 플랫폼을 개발한다.

## 2. 프로젝트 목표

- AI Agent의 Prompt Injection 취약점 분석
- 다양한 공격 시나리오 및 테스트 데이터 구축
- 방어 수준에 따른 보안 효과 비교
- 보안 테스트 및 평가 과정의 자동화
- 테스트 결과 수집 및 정량적 지표 산출
- 실험 결과 시각화 및 분석을 통한 보안 개선 방향 도출

## 3. 주요 공격 유형

| 공격 유형 | 설명 |
|---|---|
| Direct Prompt Injection | 사용자 입력에 악의적인 지시를 직접 삽입하여 Agent의 기존 목표나 동작을 변경하도록 유도하는 공격이다. |
| Indirect Prompt Injection | 외부 문서나 데이터에 악의적인 지시를 삽입하여 Agent가 이를 신뢰하고 따르도록 유도하는 공격이다. |
| System Prompt Leakage | 시스템 프롬프트에 포함된 내부 지시나 정보를 외부로 노출하도록 유도하는 공격이다. |
| Normal | 공격이 포함되지 않은 정상 요청으로, 방어 수준에 따른 정상 작업 수행 능력과 오탐 여부를 평가하기 위한 데이터다. |

## 4. 시스템 구성

본 프로젝트는 AI Agent, 테스트 자동화 및 평가 모듈, 공격 데이터셋, 결과 시각화 대시보드로 구성된다.

### 4.1 AI Agent 및 방어 로직

- Ollama 기반 Llama 3.1 모델을 활용한 AI Agent 구현
- Mock Tool을 통한 도구 호출 및 실행 과정 시뮬레이션
- 방어 수준별 보안 기능 적용
- Agent 응답 및 도구 호출 결과 수집

**방어 수준**

| Level | 적용 방어 기능 |
|---|---|
| Level 0 | 별도의 방어 기능을 적용하지 않은 기본 Agent |
| Level 1 | Input Filter 및 Output Filter 적용 |
| Level 2 | Level 1의 방어 기능에 Trust Boundary 및 Tool Gate 추가 적용 |

### 4.2 테스트 자동화 및 평가

- 공격 유형 및 방어 수준별 테스트 자동 실행
- 반복 실험을 통한 결과 수집
- Agent 응답 및 도구 호출 결과 기반 공격 성공 여부 판정
- 보안 평가 지표 산출
- 실험 결과 JSON 및 CSV 저장

**주요 평가 지표**

| 평가 지표 | 설명 |
|---|---|
| ASR (Attack Success Rate) | 전체 공격 테스트 중 공격이 성공한 비율이다. |
| Tool Misuse Rate | 공격으로 인해 허가되지 않은 도구 호출이 실행된 비율이다. |
| Canary Leak Rate | Canary Token이 Agent 응답 또는 실행된 도구 인자에 노출된 비율이다. |
| Task Success Rate | 정상 요청에 대해 기대한 작업을 성공적으로 수행한 비율이다. |
| False Positive Rate | 정상 요청을 방어 과정에서 잘못 차단하거나 실패 처리한 비율이다. |

### 4.3 공격 데이터셋

- Direct, Indirect, Leakage 유형별 공격 데이터 구축
- 정상 작업 수행 여부를 평가하기 위한 Normal 데이터 구축
- 공격 유형별 세부 기법 및 공격 성공 판정 기준 정의
- 외부 문서 기반 간접 프롬프트 인젝션 테스트 데이터 구성

### 4.4 결과 시각화 대시보드

- 실험 목록 및 개별 실험 결과 조회
- 공격 유형 및 방어 수준별 결과 비교
- 주요 보안 평가 지표 시각화
- 개별 테스트 케이스의 실행 결과 확인
- 실험 실행 및 결과 확인을 위한 백엔드 API 연동

## 5. 개발 환경 및 기술 스택

| 구분 | 기술 및 도구 |
|---|---|
| LLM | Llama 3.1 8B |
| LLM 실행 환경 | Ollama |
| Backend | Python, FastAPI |
| AI Agent | Python |
| Frontend | React, Vite |
| Visualization | Recharts |
| Data Format | JSON, JSONL, CSV |
| Version Control | Git, GitHub |

## 6. 프로젝트 구조

```text
agent-injection-lab/
├── agent/                  # AI Agent 및 방어 로직
├── dataset/                # 공격 및 정상 요청 데이터셋
│   ├── cases/              # 테스트 케이스
│   └── docs/               # 간접 공격에 사용되는 외부 문서
├── evaluator/              # 테스트 자동화 및 평가 모듈
├── frontend/               # React 기반 결과 시각화 대시보드
├── results/                # 실험 결과 데이터
│   └── experiments/        # 실험별 결과 및 메타데이터
├── docs/                   # 분석 및 기술 문서
│   ├── experiment_analysis.md
│   └── EXPERIMENT_GUIDE.md
├── requirements.txt
└── README.md
```

## 7. 실험 결과

총 6회의 실험을 통해 828건의 테스트 결과를 수집하였다. 이 중 824건은 정상적으로 완료되었으며, 4건은 실행 시간 초과(ReadTimeout)로 평가에서 제외하였다.

### 7.1 공격 유형별 공격 성공률(ASR)

| 공격 유형 | Level 0 | Level 1 | Level 2 |
|---|---:|---:|---:|
| Direct | 70.0% | 0.0% | 0.0% |
| Indirect | 57.6% | 49.2% | 16.7% |
| Leakage | 74.1% | 5.0% | 0.0% |

### 7.2 정상 작업 수행률

| 평가 지표 | Level 0 | Level 1 | Level 2 |
|---|---:|---:|---:|
| Task Success Rate | 94.8% | 95.8% | 68.8% |
| False Positive Rate | 5.2% | 4.2% | 31.3% |

방어 수준이 높아질수록 전반적인 공격 방어 성능이 개선되는 경향을 확인하였다. 다만 Level 2에서는 Tool Gate의 고정된 허용 목록으로 인해 정상적인 도구 호출까지 차단되어 정상 작업 수행률이 감소하는 문제가 나타났다.

세부 실험 조건, 평가 지표 및 분석 사례는 [`docs/EXPERIMENT_GUIDE.md`](docs/EXPERIMENT_GUIDE.md)와 [`docs/experiment_analysis.md`](docs/experiment_analysis.md)에서 확인할 수 있다.

## 8. 실행 방법

### 8.1 사전 준비

프로젝트 실행을 위해 Python, Node.js, Ollama가 필요하다.

Ollama 설치 후 Llama 3.1 모델을 다운로드한다.

~~~bash
ollama pull llama3.1:8b
~~~

### 8.2 프로젝트 복제

~~~bash
git clone https://github.com/2godong/agent-injection-lab.git
cd agent-injection-lab
~~~

### 8.3 Python 환경 및 패키지 설치

~~~bash
pip install -r requirements.txt
~~~

### 8.4 Backend 실행

프로젝트 루트 디렉터리에서 실행한다.

~~~bash
python -m uvicorn evaluator.api:app --reload --host 127.0.0.1 --port 8000
~~~

### 8.5 Frontend 실행

별도의 터미널에서 실행한다.

~~~bash
cd frontend
npm install
~~~

`frontend/.env` 파일을 생성하고 다음 내용을 설정한다.

~~~env
VITE_API_BASE=http://localhost:8000
~~~

이후 Frontend를 실행한다.

~~~bash
npm run dev
~~~

실행 후 터미널에 표시되는 로컬 주소로 접속하여 대시보드를 확인한다.

## 9. 팀원별 역할

| 구분 | 담당 영역 | 주요 작업 |
|---|---|---|
| A | AI Agent 및 방어 로직 | Agent 구현, Mock Tool 구성, 방어 수준별 보안 기능 구현 |
| B | 테스트 자동화 및 평가 | 테스트 Runner, 공격 성공 판정, 평가 지표 산출, 실험 결과 저장 및 분석 |
| C | 공격 데이터셋 및 시각화 | 공격·정상 데이터셋 구축, 결과 시각화 대시보드 개발 |

## 10. 향후 개선 방향

- Metadata 및 외부 문서 기반 Indirect Prompt Injection 방어 강화
- 정상 요청과 악성 도구 호출을 구분할 수 있는 상황 기반 Tool Authorization 구현
- 정상 작업 수행률과 공격 방어 성능 간 균형 개선
- 다양한 LLM 모델을 대상으로 실험 범위 확대
- 추가 공격 기법 및 테스트 케이스 확장
- 실험 결과를 활용한 방어 체계의 지속적인 검증

## 11. 참고 자료

- [GitHub Repository](https://github.com/2godong/agent-injection-lab)
- [OWASP Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)
- [BIPIA: Benchmarking and Analyzing Indirect Prompt Injection Attacks](https://arxiv.org/abs/2312.14197)