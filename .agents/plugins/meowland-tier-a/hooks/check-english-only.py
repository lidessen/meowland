#!/usr/bin/env python3
"""Warn when an edit leaves CJK Han characters in this English-only repository.

The hook is portable and fail-open: malformed input, missing files, binary
files and paths outside the repository all produce `{}` and exit 0.
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

HAN_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]")
SKIP_PARTS = {".git", "node_modules", "dist"}
PATH_KEYS = ("file_path", "path", "Path", "TargetFile")
MAX_REPORTED_LINES = 5
MAX_EXCERPT_CHARS = 80


def emit(payload: dict[str, str] | None = None) -> None:
    print(json.dumps(payload or {}, ensure_ascii=False, separators=(",", ":")))


def find_repo_root() -> Path:
    script = Path(__file__).resolve()
    # The script lives at <repo>/.agents/plugins/meowland-tier-a/hooks/.
    if len(script.parents) > 4:
        candidate = script.parents[4]
        if (candidate / ".agents").is_dir() or (candidate / ".git").exists():
            return candidate

    cwd = Path.cwd().resolve()
    for candidate in (cwd, *cwd.parents):
        if (candidate / ".agents").is_dir() or (candidate / ".git").exists():
            return candidate
    return cwd


def find_payload_style(payload: object) -> tuple[str, dict] | None:
    if not isinstance(payload, dict):
        return None
    if "toolCall" in payload:
        tool_call = payload.get("toolCall")
        args = tool_call.get("args") if isinstance(tool_call, dict) else None
        return ("overwriteResult", args if isinstance(args, dict) else {})
    if "tool_input" in payload:
        tool_input = payload.get("tool_input")
        return ("systemMessage", tool_input if isinstance(tool_input, dict) else {})
    return None


def resolve_target(raw_path: str, payload: dict, repo_root: Path) -> Path | None:
    raw = Path(raw_path).expanduser()
    candidates: list[Path] = []
    if raw.is_absolute():
        candidates.append(raw)
    else:
        payload_cwd = payload.get("cwd")
        if isinstance(payload_cwd, str) and payload_cwd:
            candidates.append(Path(payload_cwd) / raw)
        candidates.append(Path.cwd() / raw)
        candidates.append(repo_root / raw)

    resolved_root = repo_root.resolve()
    for candidate in candidates:
        try:
            resolved = candidate.resolve()
        except OSError:
            continue
        if resolved != resolved_root and resolved_root not in resolved.parents:
            continue
        if resolved.is_file():
            return resolved
    return None


def warning_for(target: Path, repo_root: Path) -> str | None:
    try:
        relative = target.relative_to(repo_root.resolve())
    except ValueError:
        return None
    if any(part in SKIP_PARTS for part in relative.parts):
        return None

    try:
        data = target.read_bytes()
    except OSError:
        return None
    if b"\x00" in data:
        return None
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        return None

    offending: list[tuple[int, str]] = []
    for number, line in enumerate(text.splitlines(), start=1):
        if HAN_RE.search(line):
            excerpt = " ".join(line.strip().split())
            if len(excerpt) > MAX_EXCERPT_CHARS:
                excerpt = excerpt[: MAX_EXCERPT_CHARS - 3] + "..."
            offending.append((number, excerpt))

    if not offending:
        return None

    shown = offending[:MAX_REPORTED_LINES]
    line_numbers = ", ".join(str(number) for number, _ in shown)
    if len(offending) > len(shown):
        line_numbers += f" (+{len(offending) - len(shown)} more)"
    excerpts = "; ".join(
        f'line {number}: "{excerpt}"' for number, excerpt in shown
    )
    return (
        f"English-only (Tier A) guard: {relative.as_posix()} contains CJK Han "
        f"characters on line(s) {line_numbers}: {excerpts}. Meowland is an "
        "English-only repository; the edit is already written on disk, so "
        "translate those lines to English."
    )


def main() -> None:
    try:
        raw_input = sys.stdin.buffer.read()
        payload = json.loads(raw_input)
    except Exception:
        emit()
        return

    style = find_payload_style(payload)
    if style is None:
        emit()
        return

    output_key, args = style
    raw_path = next(
        (
            args[key]
            for key in PATH_KEYS
            if isinstance(args.get(key), str) and args[key]
        ),
        None,
    )
    if raw_path is None:
        emit()
        return

    try:
        repo_root = find_repo_root()
        target = resolve_target(raw_path, payload, repo_root)
        if target is None:
            emit()
            return
        warning = warning_for(target, repo_root)
    except Exception:
        emit()
        return

    if warning is None:
        emit()
    else:
        emit({output_key: warning})


if __name__ == "__main__":
    try:
        main()
    except Exception:
        emit()
