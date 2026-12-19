---
name: seed-epic
description: >
  Turn a PRD into local epic folders and task files. Use when the user runs
  /seed-epic, asks to seed an epic, or wants tasks generated from a PRD before
  finalize.
---

# Seed epic

The executor is `.grok/workflows/seed-epic.js`. Do not write the epic files yourself.

Read `.grok/skills/epic-pipeline/references/contract.md` only to explain readiness, verification checkpoints, and the files the workflow writes. The module implements those rules.

## Start

The folder must be trusted. Then the user runs:

```text
/seed-epic <prd_path>
```

The workflow writes the first epic folders, reviews them with a read-only agent, improves them, and repeats that review for up to three rounds. A final read-only check writes `{prd_path}/epics/readiness.md`.

When the check is not ready, the workflow leaves the files in place, records `status: not_ready` and the gaps, and stops. Do not describe those epics as ready, and do not start `/finalize-epic`. A later `/seed-epic` on the same PRD continues the review loop on those files.

When `readiness.md` already says `ready`, the workflow stops and does not overwrite the epics.

Refuse to describe the run as started when the PRD `README.md` is missing. Point at `/seed-prd`.
