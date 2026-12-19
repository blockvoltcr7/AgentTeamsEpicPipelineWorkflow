---
name: seed-epic
description: >
  Turn a PRD into local epic folders and task files. Use when the user runs
  /seed-epic, asks to seed an epic, or wants tasks generated from a PRD before
  finalize.
---

# Seed epic

Read `.grok/skills/epic-pipeline/references/contract.md`. One run writes every epic the confirmed plan contains.

## Input

`prd_path`. If it is missing, ask for it.

## Steps

1. Read `README.md` and every PRD page, including `09-implementation-phases.md`.
2. Propose epic folders. Split a phase that mixes unrelated work. Merge phases that must ship as one change. Leave a single phase as one epic when the split is not justified.
3. Show the plan before writing: epic folders, tasks per epic, type, dependencies, and every change from the PRD. Types and dependencies come from that table. If the PRD does not state a dependency, leave it empty and say so in the plan. Wait for a yes.
4. Write `{prd_path}/epics/epic-overview.md`, one `{epic-slug}/epic-overview.md`, and `{NN}-{task-slug}.md` files with the six sections in the contract. Cross-epic dependencies use `{epic-slug}/{task-slug}`.
5. Report epic count, task count, and the next command for each folder: `/finalize-epic <epic_folder>`.

If `epics/` already exists, ask whether to overwrite or stop.
