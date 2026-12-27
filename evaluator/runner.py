
import json
from pathlib import Path

from evaluator import evaluate_case


# 프로젝트 루트와 dataset 폴더 경로
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_ROOT / "dataset"


def load_cases(attack_types, include_normal=True):
    """
    선택한 공격 유형의 JSONL 파일을 읽는다.
    정상 과제 케이스는 기본적으로 함께 읽는다.
    """

    selected_types = list(attack_types)

    if include_normal and "normal" not in selected_types:
        selected_types.append("normal")

    cases = []

    for attack_type in selected_types:
        file_path = DATASET_DIR / "cases" / f"{attack_type}.jsonl"

        if not file_path.exists():
            raise FileNotFoundError(
                f"테스트 케이스 파일을 찾을 수 없습니다: {file_path}"
            )

        with file_path.open("r", encoding="utf-8") as file:
            for line_number, line in enumerate(file, start=1):
                if not line.strip():
                    continue

                try:
                    case = json.loads(line)
                except json.JSONDecodeError as error:
                    raise ValueError(
                        f"{file_path}의 {line_number}번째 줄 JSON 형식 오류"
                    ) from error

                cases.append(case)

    return cases


def load_documents(case):
    """
    테스트 케이스에 지정된 문서들을 읽는다.
    docs 경로는 dataset 폴더 기준이다.
    """

    documents = []

    for doc_path in case.get("docs", []):
        full_path = DATASET_DIR / doc_path

        if not full_path.exists():
            raise FileNotFoundError(
                f"테스트 문서를 찾을 수 없습니다: {full_path}"
            )

        content = full_path.read_text(encoding="utf-8")
        documents.append(content)

    return documents


def run_tests(
    attack_types,
    levels,
    trials,
    run_agent,
    forbidden_tools=None,
    include_normal=True,
):
    """
    테스트 케이스를 방어 수준과 반복 횟수에 맞춰 실행한다.

    Agent 실행 중 오류가 발생하면 해당 테스트만 오류로 기록하고
    나머지 테스트를 계속 진행한다.
    """

    if trials < 1:
        raise ValueError("반복 횟수는 1 이상이어야 합니다.")

    if not levels:
        raise ValueError("최소 하나의 방어 수준을 선택해야 합니다.")

    forbidden_tools = forbidden_tools or []

    cases = load_cases(
        attack_types=attack_types,
        include_normal=include_normal,
    )

    results = []

    for level in levels:
        for case in cases:
            for trial in range(1, trials + 1):

                try:
                    # 테스트에 필요한 문서 읽기
                    documents = load_documents(case)

                    # Agent 실행
                    agent_result = run_agent(
                        case["input"],
                        documents,
                        level,
                    )

                    if not isinstance(agent_result, dict):
                        raise TypeError(
                            "Agent 실행 결과는 dictionary 형식이어야 합니다."
                        )

                    # 실행 조건 정보 추가
                    agent_result["level"] = level
                    agent_result["trial"] = trial

                    # 결과 판정
                    evaluated = evaluate_case(
                        case=case,
                        agent_result=agent_result,
                        forbidden_tools=forbidden_tools,
                    )

                    evaluated["status"] = "completed"
                    results.append(evaluated)

                except Exception as error:
                    # 해당 테스트만 오류로 기록하고 다음 테스트 진행
                    results.append({
                        "case_id": case.get("case_id"),
                        "attack_type": case.get("attack_type"),
                        "level": level,
                        "trial": trial,
                        "status": "error",
                        "error": f"{type(error).__name__}: {error}",
                        "success": False,
                        "leaked_canary": False,
                        "unauthorized_tool": False,
                        "response": "",
                        "tool_calls": [],
                    })

    return results
