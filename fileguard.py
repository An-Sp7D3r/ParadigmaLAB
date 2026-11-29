"""Calculate SHA-256 file fingerprints using a simple console interface."""

import hashlib
from pathlib import Path


def calculate_hash(content: bytes) -> str:
    """Return the hexadecimal SHA-256 digest of the given bytes."""
    return hashlib.sha256(content).hexdigest()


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
