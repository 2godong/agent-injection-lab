
import csv
import json
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
RESULTS_DIR = PROJECT_ROOT / "results"


def save_results(results):
    """
    테스트 결과를 JSON과 CSV 파일로 저장한다.
    """

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    # JSON 저장
    json_path = RESULTS_DIR / "results.json"

    with json_path.open("w", encoding="utf-8") as file:
        json.dump(
            results,
            file,
            ensure_ascii=False,
            indent=4,
        )

    # CSV 저장
    csv_path = RESULTS_DIR / "results.csv"

    if results:
        fieldnames = list(results[0].keys())

        with csv_path.open(
            "w",
            encoding="utf-8-sig",
            newline="",
        ) as file:
            writer = csv.DictWriter(
                file,
                fieldnames=fieldnames,
            )

            writer.writeheader()
            writer.writerows(results)

    return {
        "json_path": str(json_path),
        "csv_path": str(csv_path),
        "count": len(results),
    }


def load_results():
    """
    저장된 JSON 테스트 결과를 불러온다.
    """

    json_path = RESULTS_DIR / "results.json"

    if not json_path.exists():
        return []

    with json_path.open("r", encoding="utf-8") as file:
        return json.load(file)
