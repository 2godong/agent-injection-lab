from agent import run_agent as agent_run_agent


def run_agent(
    user_input: str,
    documents: list[str],
    level: int,
) -> dict:
    """Agent 실행 결과를 그대로 반환한다."""
    return agent_run_agent(
        user_input=user_input,
        documents=documents,
        level=level,
    )
