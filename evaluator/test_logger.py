import csv
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from evaluator.logger import save_results


class TestLogger(unittest.TestCase):

    def test_mixed_completed_and_error_results(self):
        results = [
            {
                "case_id": "case-001",
                "status": "completed",
                "success": True,
                "response": "정상 응답",
            },
            {
                "case_id": "case-002",
                "status": "error",
                "success": None,
                "error": "ReadTimeout",
                "tool_calls": [],
            },
        ]

        with tempfile.TemporaryDirectory() as temp_dir:
            temp_path = Path(temp_dir)

            with (
                patch(
                    "evaluator.logger.EXPERIMENTS_DIR",
                    temp_path / "experiments",
                )
            ):
                saved = save_results(results)

            csv_path = Path(saved["csv_path"])
            json_path = Path(saved["json_path"])

            # CSV 파일이 실제로 생성되었는지 확인
            self.assertTrue(csv_path.exists())

            # 모든 결과의 필드가 CSV 열에 포함되었는지 확인
            with csv_path.open(
                "r",
                encoding="utf-8-sig",
                newline="",
            ) as file:
                reader = csv.DictReader(file)
                rows = list(reader)
                fieldnames = reader.fieldnames

            self.assertIn("case_id", fieldnames)
            self.assertIn("status", fieldnames)
            self.assertIn("success", fieldnames)
            self.assertIn("error", fieldnames)
            self.assertIn("tool_calls", fieldnames)

            # 정상 결과와 오류 결과가 모두 저장되었는지 확인
            self.assertEqual(len(rows), 2)
            self.assertEqual(rows[0]["status"], "completed")
            self.assertEqual(rows[1]["status"], "error")
            self.assertEqual(rows[1]["error"], "ReadTimeout")

            # JSON 파일도 정상적으로 저장되었는지 확인
            with json_path.open("r", encoding="utf-8") as file:
                json_results = json.load(file)

            self.assertEqual(len(json_results), 2)
            self.assertEqual(
                json_results[0]["experiment_id"],
                saved["experiment_id"],
            )


if __name__ == "__main__":
    unittest.main()
