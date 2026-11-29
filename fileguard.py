"""Calculate, compare and report SHA-256 fingerprints, with a console interface."""

import hashlib
import re
from pathlib import Path


def calculate_hash(content: bytes) -> str:
    """Return the hexadecimal SHA-256 digest of the given bytes."""
    return hashlib.sha256(content).hexdigest()


def compare_hashes(actual_hash: str, expected_hash: str) -> bool:
    """Compare two valid SHA-256 digests, ignoring case and outer whitespace."""
    actual_hash = actual_hash.strip()
    expected_hash = expected_hash.strip()
    if not all(re.fullmatch(r"[0-9a-fA-F]{64}", value)
               for value in (actual_hash, expected_hash)):
        raise ValueError("Enter a valid SHA-256 hash (64 hexadecimal characters).")
    return actual_hash.lower() == expected_hash.lower()


def create_report(file_name: str, file_size: int, file_hash: str,
                  checked_at: str, reference_hash: str = "",
                  comparison_file_name: str = "", comparison_file_size: int = 0,
                  compared_at: str = "") -> str:
    """Create a plain-text report from a calculated file hash and optional comparison."""
    compare_hashes(file_hash, file_hash)
    if file_size < 0 or comparison_file_size < 0:
        raise ValueError("File sizes cannot be negative.")
    file_name = " ".join(file_name.splitlines())
    comparison_file_name = " ".join(comparison_file_name.splitlines())
    lines = [
        "FileGuard - Integrity Report",
        "",
        f"Checked at (UTC): {checked_at}",
        f"File: {file_name}",
        f"Size: {file_size} bytes",
        "Algorithm: SHA-256",
        f"SHA-256: {file_hash.strip().lower()}",
        "",
    ]
    if reference_hash:
        matches = compare_hashes(file_hash, reference_hash)
        reference_hash = reference_hash.strip().lower()
        if comparison_file_name:
            lines.extend([
                "Comparison mode: Two files",
                f"Comparison file: {comparison_file_name}",
                f"Comparison file size: {comparison_file_size} bytes",
                f"Comparison file SHA-256: {reference_hash}",
            ])
        else:
            lines.extend(["Comparison mode: Reference hash",
                          f"Reference SHA-256: {reference_hash}"])
        lines.extend([f"Compared at (UTC): {compared_at}",
                      f"Comparison: {'Match' if matches else 'Mismatch'}"])
    else:
        lines.append("Comparison: Not compared")
    return "\n".join(lines) + "\n"


def main() -> int:
    """Read a file selected by the user and display its fingerprint."""
    file_path = input("Enter the file path: ").strip()
    if not file_path:
        print("Error: Please enter a file path.")
        return 1

    try:
        content = Path(file_path).read_bytes()
    except (OSError, ValueError) as error:
        print(f"Error: Could not read the file: {error}")
        return 1

    print(f"SHA-256: {calculate_hash(content)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
