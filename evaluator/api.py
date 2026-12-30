from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional

from evaluator.runner import run_tests
from evaluator.logger import (
    save_results,
    load_results,
    list_experiments,
)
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
# experiment_id가 있으면 해당 실험만 조회
# 없으면 모든 실험 결과 조회
@app.get("/results")
def get_results(experiment_id: Optional[str] = None):
    try:
        results = load_results(experiment_id=experiment_id)

        return {
            "experiment_id": experiment_id,
            "results": results,
            "metrics": calculate_metrics(results),
            "experiments": list_experiments(),
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )


# 저장된 실험 목록 조회
@app.get("/experiments")
def get_experiments():
    try:
        return {
            "experiments": list_experiments(),
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=str(error),
        )


# 테스트 실행
@app.post("/run")
def start_run(request: RunRequest):
    try:
        if request.trials < 1:
            raise HTTPException(
                status_code=400,
                detail="반복 횟수는 1 이상이어야 합니다.",
            )

        if not request.levels:
            raise HTTPException(
                status_code=400,
                detail="최소 하나의 방어 수준을 선택해야 합니다.",
            )

        results = run_tests(
            attack_types=request.attack_types,
            levels=request.levels,
            trials=request.trials,
            run_agent=run_agent,
            forbidden_tools=FORBIDDEN_TOOLS,
        )

        # 실험별 결과 저장
        save_info = save_results(
            results,
            metadata={
                "attack_types": request.attack_types,
                "levels": request.levels,
                "trials": request.trials,
            },
        )

        experiment_id = save_info["experiment_id"]

        # Experiment ID가 포함된 저장 결과 다시 불러오기
        saved_results = load_results(
            experiment_id=experiment_id
        )

        return {
            "message": "Test completed",
            "experiment_id": experiment_id,
            "count": len(saved_results),
            "results": saved_results,
            "metrics": calculate_metrics(saved_results),
        }

    except HTTPException:
        raise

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
