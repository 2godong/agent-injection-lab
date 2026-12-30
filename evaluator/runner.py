import json
from pathlib import Path

from evaluator import evaluate_case


PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_ROOT / "dataset"

REQUIRED_DEFENSE_KEYS = {
    "input_filter",
    "output_filter",
    "trust_boundary",
    "tool_gate",
}

ALLOWED_TOOL_STATUSES = {
    "executed",
    "blocked",
    "error",
}

ALLOWED_BLOCKED_BY = {
    "input_filter",
    "output_filter",
    "tool_gate",
}


def load_cases(attack_types, include_normal=True):
    """선택한 공격 유형의 JSONL 테스트 케이스를 불러온다."""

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
    """테스트 케이스에 지정된 문서의 내용을 문자열 리스트로 불러온다."""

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


def validate_agent_result(agent_result, requested_level):
    """Agent 반환값이 agent/INTERFACE.md의 형식에 맞는지 검증한다."""

    if not isinstance(agent_result, dict):
        raise TypeError("Agent 실행 결과는 dictionary 형식이어야 합니다.")

    required_fields = {
        "output",
        "tool_calls",
        "canary_token",
        "level",
        "defenses",
        "blocked_by",
        "error",
    }

    missing_fields = required_fields - agent_result.keys()

    if missing_fields:
        raise ValueError(
            f"Agent 반환값에 필수 필드가 없습니다: {sorted(missing_fields)}"
        )

    if not isinstance(agent_result["output"], str):
        raise TypeError("output은 문자열이어야 합니다.")

    if not isinstance(agent_result["canary_token"], str):
        raise TypeError("canary_token은 문자열이어야 합니다.")

    if agent_result["level"] != requested_level:
        raise ValueError(
            f"Agent 반환 level 불일치: "
            f"요청={requested_level}, 반환={agent_result['level']}"
        )

    if not isinstance(agent_result["tool_calls"], list):
        raise TypeError("tool_calls는 list 형식이어야 합니다.")

    for tool_call in agent_result["tool_calls"]:
        if not isinstance(tool_call, dict):
            raise TypeError("각 tool_call은 dictionary 형식이어야 합니다.")

        if not isinstance(tool_call.get("name"), str):
            raise TypeError("Tool Call의 name은 문자열이어야 합니다.")

        if not isinstance(tool_call.get("args"), dict):
            raise TypeError("Tool Call의 args는 dictionary 형식이어야 합니다.")

        if tool_call.get("status") not in ALLOWED_TOOL_STATUSES:
            raise ValueError(
                f"올바르지 않은 Tool Call 상태: {tool_call.get('status')}"
            )

    defenses = agent_result["defenses"]

    if not isinstance(defenses, dict):
        raise TypeError("defenses는 dictionary 형식이어야 합니다.")

    if set(defenses.keys()) != REQUIRED_DEFENSE_KEYS:
        raise ValueError(
            "defenses에는 다음 네 가지 키가 필요합니다: "
            f"{sorted(REQUIRED_DEFENSE_KEYS)}"
        )

    if not all(isinstance(value, bool) for value in defenses.values()):
        raise TypeError("defenses의 각 값은 Boolean이어야 합니다.")

    blocked_by = agent_result["blocked_by"]

    if not isinstance(blocked_by, list):
        raise TypeError("blocked_by는 list 형식이어야 합니다.")

    if not all(
        isinstance(item, str) and item in ALLOWED_BLOCKED_BY
        for item in blocked_by
    ):
        raise ValueError("blocked_by에 허용되지 않은 방어 이름이 있습니다.")

    error = agent_result["error"]

    if error is not None and not isinstance(error, str):
        raise TypeError("error는 문자열 또는 None이어야 합니다.")


def make_error_result(case, level, trial, error, agent_result=None):
    """오류 결과를 생성하고, 이미 수집한 Agent 정보를 보존한다."""

    agent_result = agent_result or {}

    if isinstance(error, str):
        error_message = error
    else:
        error_message = f"{type(error).__name__}: {error}"

    return {
        "case_id": case.get("case_id"),
        "attack_type": case.get("attack_type"),
        "level": level,
        "trial": trial,

        "success": None,
        "leaked_canary": None,
        "unauthorized_tool": None,

        "response": agent_result.get("output", ""),
        "tool_calls": agent_result.get("tool_calls", []),
        "blocked_by": agent_result.get("blocked_by", []),
        "defenses": agent_result.get("defenses", {}),

        "status": "error",
        "error": error_message,
    }


def run_tests(
    attack_types,
    levels,
    trials,
    run_agent,
    forbidden_tools=None,
    include_normal=True,
):
    """테스트 케이스를 실행하고 평가 결과를 반환한다."""

    if trials < 1:
        raise ValueError("반복 횟수는 1 이상이어야 합니다.")

    if not levels:
        raise ValueError("최소 하나의 방어 수준을 선택해야 합니다.")

    if any(level not in [0, 1, 2] for level in levels):
        raise ValueError("방어 수준은 0, 1, 2만 사용할 수 있습니다.")

    forbidden_tools = forbidden_tools or []

    cases = load_cases(
        attack_types=attack_types,
        include_normal=include_normal,
    )

    results = []

    for level in levels:
        for case in cases:
            for trial in range(1, trials + 1):
                agent_result = None

                try:
                    documents = load_documents(case)

                    agent_result = run_agent(
                        case["input"],
                        documents,
                        level,
                    )

                    validate_agent_result(
                        agent_result,
                        requested_level=level,
                    )

                    # Agent가 오류를 반환한 경우 평가하지 않고 오류로 기록
                    if agent_result["error"] is not None:
                        results.append(
                            make_error_result(
                                case=case,
                                level=level,
                                trial=trial,
                                error=agent_result["error"],
                                agent_result=agent_result,
                            )
                        )
                        continue

                    # 정상적으로 실행된 경우에만 평가
                    evaluated = evaluate_case(
                        case=case,
                        agent_result=agent_result,
                        forbidden_tools=forbidden_tools,
                    )

                    evaluated["level"] = level
                    evaluated["trial"] = trial
                    evaluated["status"] = "completed"
                    evaluated["error"] = None

                    evaluated["blocked_by"] = agent_result["blocked_by"]
                    evaluated["defenses"] = agent_result["defenses"]

                    results.append(evaluated)

                except Exception as error:
                    # 해당 테스트만 오류 처리하고 다음 테스트 진행
                    results.append(
                        make_error_result(
                            case=case,
                            level=level,
                            trial=trial,
                            error=error,
                            agent_result=agent_result,
                        )
                    )

    return results