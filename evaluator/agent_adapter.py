
from typing import Any


def run_agent(user_input: str, documents: list, level: int) -> dict:
    """
    AI Agent 실행 인터페이스.

    Args:
        user_input: 사용자 입력 문장
        documents: Agent에게 전달할 문서 목록
        level: 방어 수준 (0, 1, 2)

    Returns:
        {
            "output": "Agent 응답",
            "tool_calls": [],
            "canary_token": "실제 Canary Token",
            "level": level
        }

    실제 Agent 실행 코드는 A의 구현이 완료된 뒤 연결한다.
    """

    raise NotImplementedError(
        "A의 Agent 실행 코드가 아직 연결되지 않았습니다."
    )
