

from agent import run_agent as agent_run_agent


def run_agent(user_input: str, documents: list, level: int) -> dict:
    """
    evaluator와 Agent를 연결하는 어댑터.

    Args:
        user_input: 테스트 케이스의 입력 문장
        documents: 문서 내용 문자열 리스트
        level: 방어 수준 (0, 1, 2)

    Returns:
        Agent 실행 결과 dictionary
    """

    return agent_run_agent(
        user_input,
        documents,
        level,
    )
