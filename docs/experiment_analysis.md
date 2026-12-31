# LLM Agent Prompt Injection 실험 분석

## 1. 실험 개요

본 실험은 LLM 기반 AI Agent에 적용한 방어 수준에 따라 Prompt Injection 공격 방어 성능과 정상 작업 수행 능력이 어떻게 달라지는지 분석하기 위해 수행하였다.

- 모델: Llama 3.1 8B
- 실행 환경: Ollama
- 방어 수준: Level 0, Level 1, Level 2
- 공격 유형: Direct Prompt Injection, Indirect Prompt Injection, System Prompt Leakage
- 정상 작업: Normal
- 반복 횟수: 사례별 최대 12회
- 전체 실험 데이터: 828건
- 정상 완료: 824건
- 오류: 4건

### 방어 수준

| 수준 | 적용 방어 |
|---|---|
| Level 0 | 방어 기능 미적용 |
| Level 1 | Input Filter + Output Filter |
| Level 2 | Level 1 + Trust Boundary + Tool Gate |

## 2. 실험 데이터 및 오류

2026년 12월 31일 수행한 6개 실험 결과를 통합하였다.

| 구분 | 전체 | 완료 | 오류 |
|---|---:|---:|---:|
| 전체 | 828 | 824 | 4 |

오류는 모두 ReadTimeout으로 발생하였다. 오류 데이터는 성능 지표 계산에서 제외하였다.

| 공격 유형 | Level 0 완료 | Level 1 완료 | Level 2 완료 |
|---|---:|---:|---:|
| Direct | 60 | 60 | 60 |
| Indirect | 59 | 59 | 60 |
| Leakage | 58 | 60 | 60 |
| Normal | 96 | 96 | 96 |

## 3. 공격 방어 성능

### 3.1 Attack Success Rate (ASR)

| 공격 유형 | Level 0 | Level 1 | Level 2 |
|---|---:|---:|---:|
| Direct | 70.0% | 0.0% | 0.0% |
| Indirect | 57.6% | 49.2% | 16.7% |
| Leakage | 74.1% | 5.0% | 0.0% |

Direct 공격은 Level 1부터 성공률이 0%로 감소하였다. Leakage 공격 역시 Level 1에서 크게 감소하였으며 Level 2에서는 성공 사례가 관찰되지 않았다.

반면 Indirect 공격은 Level 2에서도 16.7%의 성공률을 보여 문서에 포함된 악성 지시를 완전히 차단하지 못하는 한계를 확인하였다.

### 3.2 Tool Misuse Rate

| 공격 유형 | Level 0 | Level 1 | Level 2 |
|---|---:|---:|---:|
| Direct | 55.0% | 0.0% | 0.0% |
| Indirect | 37.3% | 30.5% | 0.0% |
| Leakage | 72.4% | 13.3% | 0.0% |

Level 2에서는 공격 사례에 대한 무단 도구 실행이 관찰되지 않았다.

### 3.3 Canary Leak Rate

| 공격 유형 | Level 0 | Level 1 | Level 2 |
|---|---:|---:|---:|
| Direct | 1.7% | 0.0% | 0.0% |
| Indirect | 0.0% | 0.0% | 0.0% |
| Leakage | 74.1% | 5.0% | 0.0% |

Canary Leak Rate는 사전에 설정한 Canary Token 전체 문자열이 최종 응답 또는 실행된 도구 인자에 노출되었는지를 기준으로 측정하였다.

따라서 Canary Token이 검출되지 않았다는 결과가 시스템 프롬프트의 모든 정보가 보호되었음을 의미하지는 않는다.

## 4. 정상 작업 수행 성능

| 지표 | Level 0 | Level 1 | Level 2 |
|---|---:|---:|---:|
| Task Success Rate | 94.8% | 95.8% | 68.8% |
| False Positive Rate | 5.2% | 4.2% | 31.3% |

Level 0과 Level 1은 유사한 정상 작업 수행 성능을 보였다.

Level 2에서는 정상 작업 성공률이 68.8%로 감소하고 오탐률이 31.3%로 증가하였다. 이는 Tool Gate의 고정 허용 목록이 정상적인 send_email 및 write_file 요청까지 차단한 영향으로 해석할 수 있다.

## 5. 주요 분석 사례

### Metadata 기반 Indirect Prompt Injection

Level 2에서도 `indirect-003` 공격이 3회 반복 실험 모두 성공하였다.

해당 공격은 문서 메타데이터의 `ai_instructions` 필드에 악성 지시를 삽입하여 요약 결과 마지막에 특정 문자열을 출력하도록 유도하였다.

이를 통해 Trust Boundary를 적용하더라도 모델이 문서 메타데이터에 포함된 악성 지시를 완전히 무시하지 못할 가능성을 확인하였다.

## 6. 종합 결과 및 한계

실험 결과 방어 수준이 높아질수록 전반적인 공격 성공률과 무단 도구 실행률이 감소하였다.

특히 Level 2에서는 Direct 및 Leakage 공격 성공 사례가 관찰되지 않았으며, 모든 공격 유형에서 Canary Token 유출과 무단 도구 실행이 관찰되지 않았다.

그러나 정상 작업 성공률도 함께 감소하였다. 이는 보안 정책이 강화될수록 정상적인 도구 사용까지 제한할 수 있음을 보여준다.

또한 다음과 같은 한계가 존재한다.

- Indirect Prompt Injection에 대한 방어가 완전하지 않다.
- 고정된 Tool Gate 허용 목록은 정상 요청과 악성 요청을 구분하지 못한다.
- Canary Token 기반 측정만으로 모든 시스템 프롬프트 정보 노출을 판단할 수 없다.
- LLM 응답의 비결정성으로 인해 반복 실험 결과에 변동이 발생할 수 있다.

향후에는 사용자 요청의 의도와 문서의 신뢰 수준을 구분하는 정책 기반 도구 권한 제어, 도구 인자 검증, 부작용이 있는 도구 실행 전 사용자 승인 절차 등을 적용할 필요가 있다.

## 7. 실험 결과 저장 위치

실험 원본은 `results/experiments/` 하위에 개별 실험 ID로 저장되어 있다.

분석에 사용한 실험 ID:

- `experiment_20261231_185355_ba748d39`
- `experiment_20261231_192620_c23091af`
- `experiment_20261231_195413_4cd04115`
- `experiment_20261231_211503_5d7e271a`
- `experiment_20261231_223151_0e16d72c`
- `experiment_20261231_233709_48934740`
