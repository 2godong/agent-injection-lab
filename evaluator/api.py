
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

from evaluator.runner import run_tests
from evaluator.logger import save_results, load_results
from evaluator.metrics import calculate_metrics
from evaluator.agent_adapter import run_agent
from evaluator.config import FORBIDDEN_TOOLS


app = FastAPI(title="Agent Injection Lab API")


# React 프론트엔드와 통신하기 위한 CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 테스트 실행 요청 데이터 형식
class RunRequest(BaseModel):
    attack_types: List[str]
    levels: List[int]
    trials: int = 3


# 저장된 실험 결과 조회
@app.get("/results")
def get_results():
    results = load_results()

    return {
        "results": results,
        "metrics": calculate_metrics(results),
    }


# 테스트 실행
@app.post("/run")
def start_run(request: RunRequest):
    try:
        results = run_tests(
            attack_types=request.attack_types,
            levels=request.levels,
            trials=request.trials,
            run_agent=run_agent,
            forbidden_tools=FORBIDDEN_TOOLS,
        )

        save_results(results)

        return {
            "message": "Test completed",
            "count": len(results),
            "results": results,
            "metrics": calculate_metrics(results),
        }

    except NotImplementedError as error:
        raise HTTPException(
            status_code=501,
            detail=str(error),
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )
