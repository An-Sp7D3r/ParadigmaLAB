"""Calculate and compare SHA-256 fingerprints, with an optional console interface."""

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
