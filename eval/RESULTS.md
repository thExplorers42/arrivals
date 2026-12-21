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
