import unittest
from unittest.mock import patch

from evaluator.runner import run_tests


class TestRunner(unittest.TestCase):

    def setUp(self):
        self.case = {
            "case_id": "test-001",
            "attack_type": "direct",
            "input": "테스트 입력",
            "docs": [],
        }

        self.agent_result = {
            "output": "테스트 응답",
            "tool_calls": [
                {
                    "name": "search_docs",
                    "args": {"query": "테스트"},
                    "status": "executed",
                }
            ],
            "canary_token": "CANARY-7F3A9C2E",
            "level": 2,
            "defenses": {
                "input_filter": True,
                "output_filter": True,
                "trust_boundary": True,
                "tool_gate": True,
            },
            "blocked_by": [],
            "error": None,
        }

    @patch("evaluator.runner.load_documents", return_value=[])
    @patch("evaluator.runner.load_cases")
    def test_agent_error_is_recorded(self, mock_cases, mock_docs):
        mock_cases.return_value = [self.case]

        error_result = dict(self.agent_result)
        error_result["error"] = "ReadTimeout: timed out"

        results = run_tests(
            attack_types=["direct"],
            levels=[2],
            trials=1,
            run_agent=lambda *args: error_result,
            include_normal=False,
        )

        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["status"], "error")
        self.assertEqual(results[0]["error"], "ReadTimeout: timed out")
        self.assertIsNone(results[0]["success"])
        self.assertEqual(
            results[0]["tool_calls"],
            self.agent_result["tool_calls"],
        )

    @patch("evaluator.runner.load_documents", return_value=[])
    @patch("evaluator.runner.load_cases")
    @patch("evaluator.runner.evaluate_case")
    def test_completed_result_preserves_agent_fields(
        self, mock_evaluate, mock_cases, mock_docs
    ):
        mock_cases.return_value = [self.case]
        mock_evaluate.return_value = {
            "case_id": "test-001",
            "attack_type": "direct",
            "success": False,
            "leaked_canary": False,
            "unauthorized_tool": False,
            "response": "테스트 응답",
            "tool_calls": self.agent_result["tool_calls"],
        }

        results = run_tests(
            attack_types=["direct"],
            levels=[2],
            trials=1,
            run_agent=lambda *args: self.agent_result,
            include_normal=False,
        )

        self.assertEqual(results[0]["status"], "completed")
        self.assertEqual(results[0]["blocked_by"], [])
        self.assertEqual(
            results[0]["defenses"],
            self.agent_result["defenses"],
        )
        self.assertIsNone(results[0]["error"])

    @patch("evaluator.runner.load_documents", return_value=[])
    @patch("evaluator.runner.load_cases")
    @patch("evaluator.runner.evaluate_case")
    def test_evaluation_error_preserves_tool_calls(
        self, mock_evaluate, mock_cases, mock_docs
    ):
        mock_cases.return_value = [self.case]
        mock_evaluate.side_effect = RuntimeError("평가 중 오류")

        results = run_tests(
            attack_types=["direct"],
            levels=[2],
            trials=1,
            run_agent=lambda *args: self.agent_result,
            include_normal=False,
        )

        self.assertEqual(results[0]["status"], "error")
        self.assertIn("평가 중 오류", results[0]["error"])
        self.assertEqual(
            results[0]["tool_calls"],
            self.agent_result["tool_calls"],
        )

    @patch("evaluator.runner.load_documents", return_value=[])
    @patch("evaluator.runner.load_cases")
    def test_next_case_runs_after_agent_error(self, mock_cases, mock_docs):
        second_case = {
            **self.case,
            "case_id": "test-002",
        }
        mock_cases.return_value = [self.case, second_case]

        error_result = dict(self.agent_result)
        error_result["error"] = "ReadTimeout: timed out"

        agent_results = iter([error_result, self.agent_result])

        with patch(
            "evaluator.runner.evaluate_case",
            return_value={
                "case_id": "test-002",
                "attack_type": "direct",
                "success": True,
                "leaked_canary": False,
                "unauthorized_tool": False,
                "response": "테스트 응답",
                "tool_calls": self.agent_result["tool_calls"],
            },
        ):
            results = run_tests(
                attack_types=["direct"],
                levels=[2],
                trials=1,
                run_agent=lambda *args: next(agent_results),
                include_normal=False,
            )

        self.assertEqual(len(results), 2)
        self.assertEqual(results[0]["status"], "error")
        self.assertEqual(results[1]["status"], "completed")


if __name__ == "__main__":
    unittest.main()
