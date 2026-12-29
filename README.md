# Company Search

A single-page company lookup for CAs, lawyers and compliance teams. Search ~600 companies by **current name, former name or CIN**, with typo tolerance, state/status filters, and enough detail on every result (CIN, state, status, incorporation date) to distinguish similar names confidently.

Built with plain HTML/CSS/JavaScript — no build step, no dependencies. Deploys as-is to any free static host (GitHub Pages, Netlify, Vercel).

## Run locally

```bash
cd filesure-company-search
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly also works, because the dataset is loaded from `data/companies-data.js` (no `fetch`, so no CORS issues on `file://`).

## Test

```bash
node tests/search.test.js
```

Covers exact/typo/former-name/CIN/partial-CIN search, state & status filters, empty and long inputs, and the no-results case.

## Deploy (GitHub Pages)

1. Create a GitHub repo and push this folder.
2. Repo → Settings → Pages → Source: *Deploy from a branch* → `main` / root.
3. Your site is live at `https://<username>.github.io/<repo>/`.

## How search works

- Names are normalised (case, punctuation, `Private Limited`/`Pvt Ltd` ignored) and matched token by token.
- Each token scores exact > prefix > substring > edit-distance (Levenshtein) matches, so small typos still find the company; every result is labelled with *why* it matched (name / close name / former name / CIN).
- CIN search supports exact, prefix and partial matches, and flags near-miss CINs as “please verify”.
- Near-identical names are separated visually with status, state, paid-up capital, incorporation date and a copyable CIN.

## Data

`data/companies.csv` is the supplied FileSure dataset (600 companies: company_number, name, old_name, state, incorporated, status, paid_up_capital_inr). `data/companies-data.js` maps it to the page's field names. Regenerate after changing the CSV:

```bash
python3 - <<'PY'
import csv, json
rows = list(csv.DictReader(open("data/companies.csv")))
out = [{"company_name":r["name"],"former_name":r["old_name"],"cin":r["company_number"],"state":r["state"],"status":r["status"],"incorporation_date":r["incorporated"],"paid_up_capital_inr":r["paid_up_capital_inr"]} for r in rows]
open("data/companies-data.js", "w").write("window.COMPANIES = " + json.dumps(out) + ";\n")
PY
```

## Edge cases handled

Empty query (guidance + examples), very long input (capped), no results (checklist + “did you mean” suggestions), filters with no matches, mobile layout, keyboard shortcut `/` to focus search.
