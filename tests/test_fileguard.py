"""Regression checks for the shared Python core and console entry point."""

import subprocess
import sys
import unittest
from pathlib import Path

from fileguard import calculate_hash, compare_hashes, create_report

ROOT = Path(__file__).resolve().parents[1]
SAMPLE_HASH = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"


class FileGuardTests(unittest.TestCase):
    def test_known_vectors(self):
        self.assertEqual(calculate_hash(b"abc"), SAMPLE_HASH)
        self.assertEqual(calculate_hash(b""),
                         "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")

    def test_binary_file(self):
        self.assertEqual(calculate_hash(b"\x00"),
                         "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d")

    def test_reference_normalization(self):
        self.assertTrue(compare_hashes(SAMPLE_HASH, " \n" + SAMPLE_HASH.upper() + "\t"))

    def test_modified_content_does_not_match(self):
        self.assertFalse(compare_hashes(calculate_hash(b"abd"), SAMPLE_HASH))

    def test_invalid_hashes(self):
        for value in ("", "abc", "g" * 64, "0" * 63, "0" * 65, "0" * 31 + " " + "0" * 32):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    compare_hashes(SAMPLE_HASH, value)
                with self.assertRaises(ValueError):
                    compare_hashes(value, SAMPLE_HASH)

    def test_report_without_comparison(self):
        report = create_report("sample.txt", 3, SAMPLE_HASH, "2026-11-29T03:00:00Z")
        self.assertIn("File: sample.txt\nSize: 3 bytes", report)
        self.assertIn("Checked at (UTC): 2026-11-29T03:00:00Z", report)
        self.assertIn(f"SHA-256: {SAMPLE_HASH}", report)
        self.assertIn("Comparison: Not compared", report)
        self.assertNotIn("Comparison: Match", report)

    def test_report_with_reference(self):
        report = create_report("sample.txt", 3, SAMPLE_HASH, "checked",
                               reference_hash=" " + SAMPLE_HASH.upper() + " ",
                               compared_at="compared")
        self.assertIn("Comparison mode: Reference hash", report)
        self.assertIn(f"Reference SHA-256: {SAMPLE_HASH}", report)
        self.assertIn("Compared at (UTC): compared", report)
        self.assertIn("Comparison: Match", report)

    def test_report_with_two_different_files(self):
        other_hash = calculate_hash(b"abd")
        report = create_report("original.txt", 3, SAMPLE_HASH, "checked",
                               reference_hash=other_hash,
                               comparison_file_name="modified.txt",
                               comparison_file_size=3, compared_at="compared")
        self.assertIn("Comparison mode: Two files", report)
        self.assertIn("Comparison file: modified.txt", report)
        self.assertIn("Comparison file size: 3 bytes", report)
        self.assertIn(f"Comparison file SHA-256: {other_hash}", report)
        self.assertIn("Comparison: Mismatch", report)

    def test_report_rejects_invalid_data(self):
        with self.assertRaises(ValueError):
            create_report("sample.txt", 3, "invalid", "checked")
        with self.assertRaises(ValueError):
            create_report("sample.txt", 3, SAMPLE_HASH, "checked", reference_hash="bad")
        with self.assertRaises(ValueError):
            create_report("sample.txt", -1, SAMPLE_HASH, "checked")

    def test_report_keeps_file_names_on_one_line(self):
        report = create_report("sample\nname.txt", 3, SAMPLE_HASH, "checked")
        self.assertIn("File: sample name.txt\n", report)

    def test_sample_console(self):
        self.assertEqual((ROOT / "examples/sample.txt").read_bytes(), b"abc")
        result = self.run_console("examples/sample.txt")
        self.assertEqual(result.returncode, 0)
        self.assertIn(SAMPLE_HASH, result.stdout)
        self.assertEqual(result.stderr, "")

    def test_console_read_errors(self):
        for path in ("", "examples", "examples/missing-fileguard-test.txt"):
            with self.subTest(path=path):
                result = self.run_console(path)
                self.assertEqual(result.returncode, 1)
                self.assertIn("Error:", result.stdout)
                self.assertEqual(result.stderr, "")

    def test_import_does_not_start_console(self):
        result = subprocess.run(
            [sys.executable, "-c", "import fileguard"], cwd=ROOT,
            input="", text=True, capture_output=True, timeout=10)
        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")
        self.assertEqual(result.stderr, "")

    @staticmethod
    def run_console(path):
        return subprocess.run(
            [sys.executable, "fileguard.py"], cwd=ROOT,
            input=path + "\n", text=True, capture_output=True, timeout=10)


if __name__ == "__main__":
    unittest.main()
