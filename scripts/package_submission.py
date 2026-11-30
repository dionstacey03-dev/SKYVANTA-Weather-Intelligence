#!/usr/bin/env python3
"""Create a clean source-only SKYVANTA submission ZIP."""
from __future__ import annotations

import argparse
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED_DIRS = {
    ".git", "node_modules", ".venv", "venv", "__pycache__", ".pytest_cache",
    ".vite", "dist", "coverage", "playwright-report", "test-results", ".mypy_cache",
    ".ruff_cache", "htmlcov",
}
EXCLUDED_SUFFIXES = {".db", ".sqlite", ".sqlite3", ".pyc", ".pyo"}
EXCLUDED_NAMES = {".env", ".env.local", ".env.production"}


def should_include(path: Path) -> bool:
    rel = path.relative_to(ROOT)
    if any(part in EXCLUDED_DIRS for part in rel.parts):
        return False
    if path.name in EXCLUDED_NAMES or path.suffix.lower() in EXCLUDED_SUFFIXES:
        return False
    if path.name.startswith(".env.") and path.name != ".env.example":
        return False
    return path.is_file()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="SKYVANTA-submission.zip")
    args = parser.parse_args()
    output = Path(args.output).expanduser().resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    count = 0
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
        for path in sorted(ROOT.rglob("*")):
            if path.resolve() == output or not should_include(path):
                continue
            archive.write(path, path.relative_to(ROOT).as_posix())
            count += 1
    print(f"Created {output} with {count} source files.")


if __name__ == "__main__":
    main()
