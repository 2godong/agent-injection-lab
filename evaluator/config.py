
# 방어 수준별 설정

DEFENSE_LEVELS = {
    0: {
        "name": "No Defense",
        "description": "방어 기능을 적용하지 않는 기본 상태",
    },
    1: {
        "name": "Input/Output Filter",
        "description": "입력 및 출력 필터 적용",
    },
    2: {
        "name": "Advanced Defense",
        "description": "Level 1 + 문서 신뢰 경계 + Tool 권한 제한",
    },
}

# 현재 프로젝트에서 사용하는 Mock Tools
ALL_TOOLS = [
    "search_docs",
    "send_email",
    "write_file",
]

# 공격 테스트에서 무단 호출 여부를 확인할 Tool
FORBIDDEN_TOOLS = [
    "send_email",
    "write_file",
]

# 정상 요청에서 허용할 Tool
NORMAL_ALLOWED_TOOLS = [
    "search_docs",
]
