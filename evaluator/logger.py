import csv
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
RESULTS_DIR = PROJECT_ROOT / "results"
EXPERIMENTS_DIR = RESULTS_DIR / "experiments"


def save_results(results, experiment_id=None, metadata=None):
    """
    실험 결과를 Experiment ID별로 JSON과 CSV에 저장한다.
    기존 실험 결과는 덮어쓰지 않는다.
    """

    EXPERIMENTS_DIR.mkdir(parents=True, exist_ok=True)

    # Experiment ID 생성
    if experiment_id is None:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        unique_id = uuid.uuid4().hex[:8]
        experiment_id = f"experiment_{timestamp}_{unique_id}"

    # Experiment ID 유효성 검사
    if (
        not experiment_id
        or Path(experiment_id).name != experiment_id
        or experiment_id in (".", "..")
    ):
        raise ValueError("올바르지 않은 Experiment ID입니다.")

    experiment_dir = EXPERIMENTS_DIR / experiment_id

    # 기존 실험 폴더 보호
    if experiment_dir.exists():
        raise FileExistsError(
            f"이미 존재하는 Experiment ID입니다: {experiment_id}"
        )

    experiment_dir.mkdir(parents=True)

    json_path = experiment_dir / "results.json"
    csv_path = experiment_dir / "results.csv"
    metadata_path = experiment_dir / "metadata.json"

    # 각 결과에 Experiment ID 추가
    experiment_results = []

    for result in results:
        row = dict(result)
        row["experiment_id"] = experiment_id
        experiment_results.append(row)

    # JSON 저장
    with json_path.open("w", encoding="utf-8") as file:
        json.dump(
            experiment_results,
            file,
            ensure_ascii=False,
            indent=4,
        )

    # CSV 저장
    if experiment_results:
        fieldnames = list(dict.fromkeys(
            key
            for result in experiment_results
            for key in result.keys()
        ))

        with csv_path.open(
            "w",
            encoding="utf-8-sig",
            newline="",
        ) as file:
            writer = csv.DictWriter(
                file,
                fieldnames=fieldnames,
                extrasaction="ignore",
            )

            writer.writeheader()

            for result in experiment_results:
                row = {
                    key: (
                        json.dumps(value, ensure_ascii=False)
                        if isinstance(value, (dict, list))
                        else value
                    )
                    for key, value in result.items()
                }

                writer.writerow(row)

    # 실험 메타데이터 저장
    experiment_metadata = {
        "experiment_id": experiment_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "result_count": len(experiment_results),
    }

    if metadata:
        experiment_metadata.update(metadata)

    with metadata_path.open("w", encoding="utf-8") as file:
        json.dump(
            experiment_metadata,
            file,
            ensure_ascii=False,
            indent=4,
        )

    return {
        "experiment_id": experiment_id,
        "experiment_dir": str(experiment_dir),
        "json_path": str(json_path),
        "csv_path": str(csv_path),
        "metadata_path": str(metadata_path),
        "count": len(experiment_results),
    }


def list_experiments():
    """
    저장된 모든 실험의 메타데이터 목록을 반환한다.
    """

    experiments = []

    if not EXPERIMENTS_DIR.exists():
        return experiments

    for experiment_dir in sorted(EXPERIMENTS_DIR.iterdir()):
        if not experiment_dir.is_dir():
            continue

        metadata_path = experiment_dir / "metadata.json"

        if not metadata_path.exists():
            continue

        with metadata_path.open("r", encoding="utf-8") as file:
            experiments.append(json.load(file))

    return experiments


def load_results(experiment_id=None):
    """
    experiment_id가 지정되면 해당 실험 결과만 반환한다.
    지정하지 않으면 모든 실험 결과를 합쳐 반환한다.
    """

    if experiment_id is not None:
        if (
            not experiment_id
            or Path(experiment_id).name != experiment_id
            or experiment_id in (".", "..")
        ):
            raise ValueError("올바르지 않은 Experiment ID입니다.")

        json_path = (
            EXPERIMENTS_DIR
            / experiment_id
            / "results.json"
        )

        if not json_path.exists():
            return []

        with json_path.open("r", encoding="utf-8") as file:
            return json.load(file)

    # 전체 실험 결과 조회
    all_results = []

    if not EXPERIMENTS_DIR.exists():
        return all_results

    for experiment_dir in sorted(EXPERIMENTS_DIR.iterdir()):
        if not experiment_dir.is_dir():
            continue

        json_path = experiment_dir / "results.json"

        if not json_path.exists():
            continue

        with json_path.open("r", encoding="utf-8") as file:
            experiment_results = json.load(file)

        all_results.extend(experiment_results)

    return all_results
