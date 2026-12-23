"""Score a JSON Lines name resolver against a CSV with accepted-name labels."""

import argparse
import csv
import hashlib
import io
import json
import math
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

from baseline import HERE, key


@dataclass(frozen=True)
class Case:
    input: str
    accepted_name: str | None


def load_cases(data):
    reader = csv.DictReader(io.StringIO(data.decode("utf-8-sig"), newline=""))
    columns = reader.fieldnames or []
    if not {"input", "accepted_name"} <= set(columns) or len(columns) != len(set(columns)):
        raise ValueError("CSV needs unique columns including input and accepted_name")
    cases = []
    for row in reader:
        if None in row or None in row.values():
            raise ValueError(f"CSV line {reader.line_num}: wrong number of fields")
        name = row["input"]
        if not name.strip() or "\n" in name or "\r" in name:
            raise ValueError(f"CSV line {reader.line_num}: input must be one nonblank line")
        cases.append(Case(name, row["accepted_name"].strip() or None))
    if not cases:
        raise ValueError("CSV has no cases")
    return cases


def parse_predictions(cases, output):
    lines = output.removesuffix("\n").split("\n") if output else []
    if len(lines) != len(cases):
        raise ValueError(f"Expected {len(cases)} JSON lines, got {len(lines)}")

    predictions = []
    for number, (case, line) in enumerate(zip(cases, lines), 1):
        try:
            result = json.loads(line)
        except json.JSONDecodeError as error:
            raise ValueError(f"Resolver line {number}: invalid JSON ({error.msg})") from error
        fields = {"input", "usda_symbol", "accepted_name", "how"}
        if not isinstance(result, dict) or not fields <= result.keys():
            raise ValueError(f"Resolver line {number}: missing protocol fields")
        if result["input"] != case.input:
            raise ValueError(f"Resolver line {number}: input echo does not match the CSV row")
        if not isinstance(result["how"], str) or not result["how"].strip():
            raise ValueError(f"Resolver line {number}: how must be a nonblank string")
        for field in ("accepted_name", "usda_symbol"):
            value = result[field]
            if value is not None and (not isinstance(value, str) or not value.strip()):
                raise ValueError(f"Resolver line {number}: {field} must be a nonblank string or null")
        predictions.append(result["accepted_name"])
    return predictions


def score(cases, predictions):
    right = wrong = cant_tell = correct_abstentions = missed_resolvable = 0
    expected_resolvable = sum(case.accepted_name is not None for case in cases)
    for case, prediction in zip(cases, predictions, strict=True):
        if prediction is None:
            cant_tell += 1
            if case.accepted_name is None:
                correct_abstentions += 1
            else:
                missed_resolvable += 1
        elif case.accepted_name is not None and key(prediction) == key(case.accepted_name):
            right += 1
        else:
            wrong += 1
    attempted = right + wrong
    return {
        "total": len(cases),
        "right": right,
        "wrong": wrong,
        "cant_tell": cant_tell,
        "expected_resolvable": expected_resolvable,
        "correct_abstentions": correct_abstentions,
        "missed_resolvable": missed_resolvable,
        "precision": right / attempted if attempted else None,
        "recall": right / expected_resolvable if expected_resolvable else None,
    }


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    separator = argv.index("--") if "--" in argv else len(argv)
    parser = argparse.ArgumentParser(
        description=__doc__,
        usage="%(prog)s DATASET [--timeout SECONDS] [-- RESOLVER [ARG ...]]",
        epilog="With no resolver command, runs baseline.py. Results go to stdout.",
    )
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--timeout", type=float, default=120, help="resolver runtime limit (default 120 s)")
    args = parser.parse_args(argv[:separator])
    if not math.isfinite(args.timeout) or args.timeout <= 0:
        parser.error("--timeout must be positive and finite")
    command = argv[separator + 1:]
    if separator < len(argv) and not command:
        parser.error("expected a resolver command after --")
    if not command:
        command = [sys.executable, "-B", str(HERE / "baseline.py")]

    try:
        data = args.dataset.read_bytes()
        cases = load_cases(data)
        process = subprocess.run(
            command,
            input="".join(f"{case.input}\n" for case in cases),
            stdout=subprocess.PIPE,
            encoding="utf-8",
            check=True,
            timeout=args.timeout,
        )
        predictions = parse_predictions(cases, process.stdout)
        metrics = score(cases, predictions)
    except subprocess.CalledProcessError as error:
        parser.exit(2, f"Scoring failed: resolver exited with status {error.returncode}\n")
    except subprocess.TimeoutExpired:
        parser.exit(2, f"Scoring failed: resolver timed out after {args.timeout:g} seconds\n")
    except (OSError, ValueError, csv.Error) as error:
        parser.exit(2, f"Scoring failed: {error}\n")

    report = {"dataset": args.dataset.name, "dataset_sha256": hashlib.sha256(data).hexdigest(), **metrics}
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
