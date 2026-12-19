---
name: finalize-epic
description: >
  Validate one local epic folder and create its append-only status log. Use
  when the user runs /finalize-epic or is ready to freeze a seeded epic before
  enrichment.
---

# Finalize epic

Read `.grok/skills/epic-pipeline/references/contract.md`.

## Input

`epic_folder`. If it is missing, ask for it.

## Steps

1. Read `epic-overview.md` and every `{NN}-{task-slug}.md`. Skip `*.plan.md` and `status.log`.
2. Hard-fail, with the file path, when a task is missing `## Type`, `## Context`, `## Acceptance Criteria`, or `## Dependencies`. Warn when `## Implementation` or `## Technical Notes` is missing.
3. Hard-fail when two files share a slug, a `Depends On` slug does not resolve in this folder or a sibling epic folder, or the dependency graph has a cycle.
4. Show the validation result. Wait. On yes, append `nil->open` for each slug that is absent from `status.log`. Never rewrite existing lines. Regenerate the status table block.
5. Show `git diff` for the epic folder. Commit only after the user accepts it. The message is `Finalize epic: <epic-slug>`.
6. Next command: `/enrich-epic <epic_folder>`.

A re-run validates again and appends `nil->open` only for new slugs.
