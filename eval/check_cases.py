"""Validate Arrivals' synthetic sample data with the Python standard library."""

import json
import math
import re
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

import sys
CASES = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("cases.jsonl")
STYLES = """
terse as_requested ship_vs_dock split no_date window forwarded_chain revised_date
non_english shipped_tracking change_or_question cannot_supply multi_line
numeric_dates no_new_info ambiguous
""".split()
WEEKDAYS = {
    word: index
    for index, names in enumerate((
        "mon monday", "tue tues tuesday", "wed weds wednesday",
        "thu thur thurs thursday", "fri friday", "sat saturday", "sun sunday",
    ))
    for word in names.split()
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs), "duplicate JSON key")
    return obj


def fields(obj, required, optional=""):
    require(isinstance(obj, dict), "expected an object")
    missing = set(required.split()) - obj.keys()
    extra = obj.keys() - set(required.split() + optional.split())
    require(not missing, f"missing fields {missing}")
    require(not extra, f"unexpected fields {extra}")


def nonempty(value):
    return isinstance(value, str) and value.strip()


def quantity(value):
    require(type(value) in (int, float) and 0 < value < math.inf,
            f"invalid quantity {value!r}")
    return value


def iso(value, working=False):
    require(nonempty(value), f"missing ISO date {value!r}")
    result = date.fromisoformat(value)
    require(result.isoformat() == value, f"expected YYYY-MM-DD, got {value!r}")
    require(not working or result.weekday() < 5, f"weekend endpoint {value}")
    return result


def check_part(part, text, today):
    fields(part, "kind qty", "date window tracking")
    kind = part["kind"]
    require(kind in ("ship", "dock", "ready", "shipped", "none"), f"bad kind {kind}")
    if "tracking" in part:
        tracking = part["tracking"]
        require(kind == "shipped" and nonempty(tracking) and tracking in text,
                "tracking must be copied from a shipped reply")

    if kind == "none":
        require("date" not in part and "window" not in part, "none must be undated")
    elif kind == "shipped":
        require("date" in part and "window" not in part, "shipped requires date or null")
        if part["date"] is not None:
            require(iso(part["date"]) <= today, "already shipped in the future")
    else:
        require(("date" in part) != ("window" in part), "expected exactly one date or window")
        if "date" in part:
            iso(part["date"])
        else:
            window = part["window"]
            fields(window, "from to")
            require(iso(window["from"], True) <= iso(window["to"], True), "reversed window")


def check_weekdays(case, today, dated):
    words = case.get("dateWords", {})
    require(isinstance(words, dict), "dateWords must be an object")
    mentioned = set(re.findall(r"[a-z]+", case["text"].lower())) & WEEKDAYS.keys()
    for value, word in words.items():
        require(value in dated, f"dateWords key {value} does not match a dated part")
        require(nonempty(word) and word.lower() in mentioned, f"bad weekday {word!r}")
        target = WEEKDAYS[word.lower()]
        offset = (target - today.weekday()) % 7
        require(iso(value).weekday() == target, f"{value} is not {word}")
        require(offset and iso(value) == today + timedelta(days=offset),
                f"{value} is not the upcoming {word}")
    require(mentioned == {word.lower() for word in words.values()}, "missing dateWords entry")


def check_case(case, index):
    fields(case, "id style today locale asked po text expect notes", "dateWords")
    prefix = "h" if CASES.name.startswith("holdout") else "c"
    require(case["id"] == f"{prefix}{index:02}", f"expected {prefix}{index:02}")
    require(case["style"] in STYLES, "unknown style")
    require(case["asked"] in ("dates", "recheck", "shipped"), "unknown asked value")
    require(case["locale"] in ("en-US", "en-GB", "de-DE", "es-ES", "nl-NL"), "bad locale")
    require(nonempty(case["notes"]) and nonempty(case["text"]), "missing notes or reply")
    today = iso(case["today"])
    require(date(2026, 12, 14) <= today <= date(2027, 2, 5), "today out of range")

    po = case["po"]
    fields(po, "number orderDate lines")
    require(nonempty(po["number"]) and re.fullmatch(r"45[0-9]{8}", po["number"]), "bad PO number")
    require(14 <= (today - iso(po["orderDate"])).days <= 56, "order age outside 2–8 weeks")
    require(isinstance(po["lines"], list) and po["lines"], "expected PO lines")
    quantities = {}
    for line in po["lines"]:
        fields(line, "no description qty uom need")
        no = line["no"]
        require(no in ("10", "20", "30") and no not in quantities, f"invalid or duplicate line {no}")
        require(nonempty(line["description"]) and nonempty(line["uom"]), "missing item description or unit")
        iso(line["need"], working=True)
        quantities[no] = quantity(line["qty"])

    expect = case["expect"]
    fields(expect, "needsHuman noNewInfo lines")
    for flag in ("needsHuman", "noNewInfo"):
        require(type(expect[flag]) is bool, f"{flag} must be boolean")
    lines = expect["lines"]
    require(isinstance(lines, dict), "expected lines object")
    require(not expect["noNewInfo"] or not lines, "noNewInfo requires empty lines")
    dated = set()
    for no, entry in lines.items():
        require(no in quantities, f"unknown PO line {no}")
        fields(entry, "parts")
        parts = entry["parts"]
        require(isinstance(parts, list) and parts, f"line {no} needs parts")
        total = 0
        for part in parts:
            check_part(part, case["text"], today)
            if part.get("date"):
                dated.add(part["date"])
            if part["qty"] is None:
                require(len(parts) == 1, f"line {no} has a split without explicit quantities")
                total = quantities[no]
            else:
                total += quantity(part["qty"])
        require(total <= quantities[no], f"line {no} exceeds its open quantity")
    check_weekdays(case, today, dated)


def main():
    styles, human, empty = Counter(), Counter(), Counter()
    for index, raw in enumerate(CASES.read_text(encoding="utf-8").splitlines(), 1):
        try:
            case = json.loads(raw, object_pairs_hook=unique_object)
            check_case(case, index)
        except ValueError as exc:
            raise SystemExit(f"{CASES.name}:{index}: {exc}") from exc
        styles[case["style"]] += 1
        human[case["expect"]["needsHuman"]] += 1
        empty[case["expect"]["noNewInfo"]] += 1

    count = sum(styles.values())
    want = 24 if CASES.name.startswith("holdout") else 48
    if count != want or set(styles) != set(STYLES):
        raise SystemExit(f"Expected {want} cases and all styles, got {count} cases and {len(styles)} styles")
    print(f"Validated {count} cases ({CASES.name})")
    for style in STYLES:
        print(f"  {style}: {styles[style]}")
    print(f"needsHuman: true={human[True]} false={human[False]}")
    print(f"noNewInfo: true={empty[True]} false={empty[False]}")


if __name__ == "__main__":
    main()
