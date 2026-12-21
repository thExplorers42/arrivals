# RESULTS: reading supplier replies

Run: 2026-12-21 04:43 UTC, 48 labelled cases (`cases.jsonl`, 16 reply styles, written by a separate agent from the label rules in README.md and checked by `check_cases.py`).
The pipeline is the deployed one: Forge LLM with one forced tool call, then the code checks in `app/src/core/extract.js`.
**This was the first run. The prompt was not tuned on these cases.**

| Model | Cases correct | Harmful | Missed hand-off | Unneeded hand-off | Latency median / p90 | Tokens per reply |
|---|---|---|---|---|---|---|
| claude-sonnet-5-5 | 48/48 (100%) | 0 | 0 | 0 | 1.6 s / 2.6 s | 2,208 |
| claude-haiku-5-5 | 30/48 (63%) | 2 | 0 | 14 | 1.3 s / 1.6 s | 2,346 |

**Decision: Arrivals reads replies with Sonnet 5.5** (`app/src/llm.js`). It made no harmful errors and handed nothing to the buyer without reason. Haiku 5.5 was a little faster, but it
asked for the buyer on 14 replies that needed no one (splits, plain delays, a vague "end of month") and got two dates wrong without asking:
- `c33` (shipped_tracking): {"10": [{"qty": 6000, "kind": "shipped", "date": "2027-02-03", "window": null}]} for the reply "The six IBCs went out on 3 Feb with our own driver." (today 2027-02-05); the label is {"10": [{"qty": null, "kind": "shipped", "date": "2027-02-03"}]}
- `c41` (multi_line): {"10": [{"qty": null, "kind": "dock", "date": null, "window": {"from": "2027-02-12", "to": "2027-02-12"}}], "20": [{"qty": null, "kind": "dock", "date": "2027-02-10", "window": null}]} for the reply "Extender will be on site next Friday. Talc follows for delivery on 10 Feb." (today 2027-02-02); the label is {"10": [{"qty": null, "kind": "dock", "date": "2027-02-05"}], "20": [{"qty": null, "kind": "dock", "date": "2027-02-10"}]}

Note on `c33`: "the six IBCs" is the whole line, so Haiku's quantity 6,000 means the same as the label's "all open". The code now treats a single part for the whole open quantity as "all open" (`extract.js`), so this one was a scoring artefact. `c41` is a real wrong date. Both models are re-run in phase 6, together with a held-out set.

Statistical honesty: 48/48 means the true error rate is probably below about 6% (rule of three, 95%). It is not zero. That is why every
reading is also read back to the supplier ("noted: …, reply if that's not right"), and every change can be undone in the Arrivals panel.

Definitions are in README.md ("Scoring"). Per-case output: `results/<model>.json`.

## Held-out check (phase 6)

Run: 2026-12-21 06:56 UTC on `holdout.jsonl`: 24 new replies covering all 16 styles, written afterwards by a fresh agent (Codex) that saw only the label rules and the checker, never the prompt or the first 48 cases. The pipeline was unchanged except for one prompt sentence, added before this set existed ("a line the reply doesn't mention is not a reason to hand over").

| Model | Cases correct | Harmful | Missed hand-off | Unneeded hand-off | Latency median / p90 | Tokens per reply |
|---|---|---|---|---|---|---|
| claude-sonnet-5-5 | 24/24 (100%) | 0 | 0 | 0 | 1.9 s / 3.4 s | 2,358 |
| claude-haiku-5-5 | 16/24 (67%) | 1 | 0 | 7 | 1.2 s / 1.8 s | 2,415 |

Sonnet held up on replies the prompt had never seen. Haiku again asked for the buyer on plain delays and splits (7 times), and read "mid Feb" as 11–20 Feb where the label rule says 11–19 Feb (`h06`, a window end one day off, counted as harmful because it changes a date).

Combined: Sonnet 72/72 across both sets. By the rule of three, the true error rate is probably below about 4% (95%).
Per-case output: `results/holdout-<model>.json`.

## Re-run after the "current plan" change (phase 6, 21 Dec 2026 07:31 UTC)

A live test through Rovo found a real bug: on Monday, "the rest ships Monday" was read as *today*, and it replaced the whole line instead of only the open part. Two changes fixed it:
- The prompt now lists each line's current plan, with part ids like `[10.2]`, and a reply can say which parts it `replaces`. Parts it doesn't mention keep their dates (`mergePlan` in `apply.js`; the quantities must add up, or the whole line is replaced as before).
- A bare weekday that names today's weekday means next week's, both in the prompt and as a code check (`isBareWeekday` in `extract.js`).

Both sets were then run again on the changed prompt, with no other change:

| Set | Model | Cases correct | Harmful | Missed hand-off | Unneeded hand-off | Latency median / p90 | Tokens per reply |
|---|---|---|---|---|---|---|---|
| main (48) | claude-sonnet-5-5 | 48/48 (100%) | 0 | 0 | 0 | 1.5 s / 2.3 s | 2,459 |
| held-out (24) | claude-sonnet-5-5 | 24/24 (100%) | 0 | 0 | 0 | 1.6 s / 3.3 s | 2,571 |

No case in either set has a current plan, so these runs show the change broke nothing. They do not test it. The unit tests do (`app/test/core.test.mjs`: "the rest ships Monday replaces only part [10.2]"), and so did the live replay on PO 4500018342: "Line 10: 2,000 pcs ships Thu 24 Dec; 2,000 pcs ships Mon 28 Dec · Line 20: ships Mon 28 Dec". The per-case files in `results/` are from this re-run.
