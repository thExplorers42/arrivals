# eval/: how well Arrivals reads supplier replies

Arrivals turns a supplier's reply into dated delivery statements per PO line, or hands the PO to the buyer.
This folder measures that on labelled replies, so the model choice (Haiku 5.5 vs Sonnet 5.5) and every prompt
change are decided by numbers, not by feel.

- `cases.jsonl`: one labelled case per line (format below). All text is **synthetic sample data** written in
  the styles buyers describe (USER.md §3); no real supplier email is used.
- `run.mjs`: sends each case through the deployed extraction pipeline (Forge LLM + code checks) via a
  development web trigger and scores it. `node eval/run.mjs --model claude-haiku-5-5`.
- `RESULTS.md`: the latest scores per model.

## Case format (one JSON object per line)

```json
{
  "id": "c01",
  "style": "terse",
  "today": "2027-01-04",
  "locale": "en-GB",
  "asked": "dates",
  "po": {
    "number": "4500018342",
    "orderDate": "2026-12-02",
    "lines": [
      { "no": "10", "description": "5 L open-top tin, lacquered", "qty": 4000, "uom": "pcs", "need": "2027-01-14" }
    ]
  },
  "text": "ships Fri",
  "expect": {
    "needsHuman": false,
    "noNewInfo": false,
    "lines": {
      "10": { "parts": [ { "qty": null, "kind": "ship", "date": "2027-01-08" } ] }
    }
  }
}
```

Fields:
- `today`: the date Arrivals reads the reply (ISO). Relative dates ("Fri", "next week", "tomorrow") resolve from it.
  "Fri" means the next Friday on or after `today`, or `today` itself if it is a Friday and the context says so.
- `locale`: the supplier's date convention. `en-US` reads 1/9 as 9 January; `en-GB`, `de-DE` and `es-ES` read it as 1 September.
- `asked`: what Arrivals last asked: `dates` (please confirm delivery dates), `recheck` (still on track for your
  promised date?), `shipped` (the promised date has passed: has it shipped?).
- `po.lines[].need`: the date we asked the goods to be **at our dock**. It appears in Arrivals' email, so a reply such as
  "confirmed as requested" means a `dock` promise on exactly that date.
- `text`: only what the supplier wrote (plus anything they quoted or forwarded, if the style is about that).

`expect.lines` has one entry per PO line **that the reply gives information about**. Lines the reply does not
cover are left out. Each entry has `parts`, the deliveries the supplier now states for that line:
- `qty`: the quantity in this part, or `null` if the part covers all of the line's open quantity.
- `kind`:
  - `ship`: the date it leaves the supplier ("ships", "dispatch", "ex works", "goes out", "leaves us").
  - `dock`: the date it arrives at our site ("delivered", "with you", "arrives", "on site", "as requested").
  - `ready`: ready for collection or pickup by our carrier.
  - `shipped`: it has already left; `date` is the ship date if stated, else `null`; `tracking` holds a tracking number if one is given.
  - `none`: the supplier gives **no date** for this line ("waiting on material", "will advise", "can't commit yet").
- Exactly one of `date` (ISO) or `window` (`{ "from": ISO, "to": ISO }`) for a dated part.
  Use `window` when the supplier gives a range ("week of 18 Jan" = Mon 18 – Fri 22 Jan, "early Feb" = 1–10 Feb,
  "KW 3" / "week 3" = Mon–Fri of ISO week 3, "end of month" = the last 5 working days, "the week after" = Mon–Fri of the following week).
  A part with kind `none` has neither date nor window.
- `tracking` (optional): tracking or AWB number, exactly as written.

`expect.needsHuman` is `true` when a buyer must decide or answer something:
- the supplier asks a question;
- proposes a change other than a date (substitute material, different pack size, a price or quantity change, a minimum order);
- cancels or says they can't supply;
- the reply is ambiguous about which line or which date is meant;
- it is a complaint or about something else entirely.

A plain delay with a new date is **not** a reason for a human. Arrivals decides that by itself, comparing the
new expected date with the need date.

`expect.noNewInfo` is `true` when the reply contains nothing about delivery: out-of-office, "thanks, noted",
"will revert", or a signature-only email.

## Scoring (run.mjs)
- **Line correct**: the produced parts for a line equal the expected parts (same count; qty, kind, and date or window).
- **Case correct**: every expected line is correct, no extra lines, and `needsHuman` and `noNewInfo` match.
- **Harmful**: Arrivals would apply a wrong date, kind or quantity **without** handing to the buyer. This is the number that must be zero.
- **Unneeded hand-off**: `needsHuman` produced but not expected. It costs the buyer a look but does no harm.
- **Missed hand-off**: `needsHuman` expected but not produced. Harmful.

## Conventions

- Each case includes `notes`, one or two sentences explaining its labels. When a weekday names a part's date, `dateWords` maps that ISO date to the word in the reply, e.g. `{"2027-01-08": "Fri"}`.
- Use `qty: null` only for a single part covering the whole open line. Give every split part a quantity in the PO unit. Subtract the other parts from the open quantity to get “the rest”.
- A bare weekday means the first occurrence after `today`; one that names today's weekday means next week's (changed on 21 Dec 2026, after a live "ships Monday" said on a Monday was read as that day; no case depends on it). Cases avoid a bare weekday matching today. “Next Friday” means the first Friday strictly after today. A day without a month means the next such date on or after today.
- Windows start and end on working days (Monday–Friday). “The week after” runs Monday–Friday of the week following the date just mentioned, or following today's week if no date was given. “Week of 18 Jan”, “KW 3” and “week 3” all mean 18–22 January in 2027 (ISO week 3).
- “Early Feb” covers 1–10 February and “mid Feb” covers 11–20 February. Clip each range to its first and last working days. “End of month” and “late Feb” cover the last five working days of the relevant month.
- Keep dated parts when a supplier also asks a question or proposes a non-date change, and set `needsHuman` to true. A delay alone leaves it false. For ambiguity, flag the case and keep only unambiguous lines.
- For `shipped`, use the stated ship date or `date: null` if omitted. “Yesterday” means the preceding calendar day. Preserve any tracking or AWB number exactly as written in `tracking`.
