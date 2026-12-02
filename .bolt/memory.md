# Project memory

## Product intent & audience

- Review/feedback analysis dashboard that ingests CSV files and surfaces insights (sentiment, themes, praise, complaints, requests, recommendations).
- Audience: product or CX teams who need quick qualitative analysis of user reviews without a backend pipeline.

## Brand personality & voice

- Data-tool tone: clear, trustworthy, insight-forward; no placeholder or sample-labeling language in production results.

## Visual design & UX direction

- React + Vite + Tailwind CSS; icons via Lucide React.
- Dashboard layout with cards for each insight category (sentiment, themes, praised features, complaints, requests, recommendations).
- Two distinct flows: demo mode (intentional sample data) and upload mode (dynamic per-file results) — UI copy must not conflate them.
- Empty/unsupported state: clear messaging when a CSV has no usable review text.

## Decisions, constraints & rationale

- Browser-only CSV analyzer — no server-side processing; all analysis computed client-side from the uploaded file.
- Previously the results page received a hard-coded sample object regardless of upload; fixed to pass the selected file into the analyzer.
- CSV column detection guards against treating columns like `review_id` as the actual review text.
- Results footer no longer claims placeholder data; copy reflects real analyzed data.
- Type check, lint, and production build all passing after fix.
- Known non-blocking build warning: outdated browser-data warning (pre-existing, not app failure).

## Open questions & assumptions

- Sentiment and theme extraction are heuristic-based in-browser; accuracy bounds and language support scope unverified.
- Expected CSV schema assumed to include a review-text column; mapping logic for arbitrary column names may need hardening.