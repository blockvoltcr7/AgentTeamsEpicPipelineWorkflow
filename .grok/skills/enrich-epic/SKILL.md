---
name: enrich-epic
description: >
  Fill task specs with file paths, implementation notes, and acceptance
  criteria from the PRD and the codebase. Use when the user runs /enrich-epic
  or asks to enrich a finalized epic.
---

# Enrich epic

Read `.grok/skills/epic-pipeline/references/contract.md`.

## Input

`epic_folder`. Refuse when `status.log` is absent and point at `/finalize-epic`.

## Steps

1. Read each task spec and the PRD pages that define scope, architecture, data, and done.
2. Score each task. Critical: missing implementation or acceptance criteria. Needs enrichment: criteria exist but name no files. Adequate: a worker could implement from the file alone.
3. Show the scores. Ask whether to enrich all, or which slugs. Wait.
4. For each chosen task, edit the weak sections in place. Keep the six headings. `## Implementation` names files and the pattern to follow. It does not contain the full implementation. Leave `status.log`, `epic-overview.md`, and `*.plan.md` unchanged.
5. Show the diff. Commit only after the user accepts it. The message is `Enrich epic: <epic-slug>`.
6. Next command: `/analyze-epic <epic_folder>`.
