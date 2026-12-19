---
name: analyze-epic
description: >
  Build phase plan files for a finalized epic, including cross-epic slugs and
  parallel or sequential mode. Use when the user runs /analyze-epic or asks
  for an execution plan before /epic-run.
---

# Analyze epic

Read `.grok/skills/epic-pipeline/references/contract.md`. This skill writes `*.plan.md` only.

## Input

`epic_folder`. Refuse when `status.log` is absent and point at `/finalize-epic`.

## Steps

1. Read task specs. Skip slugs whose last status is `done`.
2. Build the graph from `Depends On` lines, including `{epic-slug}/{task-slug}`. Hard-fail on a cycle or an unresolved slug. A task with an empty dependency section is independent. Do not chain it to the previous file.
3. Assign phases by topological order. A phase with one task is `sequential`. A phase with several tasks is `parallel` only when no pair shares a file path or a conflict-zone path from the contract. Otherwise the phase is `sequential`.
4. On a hard-fail, report the cycle or unresolved slug and stop. Do not write plan files.
5. Overwrite `{NN}-{task-slug}.plan.md` for each task using the frontmatter in the contract. `depends_on` includes cross-epic slugs.
6. Commit the epic folder. The message is `Analyze epic: <epic-slug>`.
7. Next command: `/epic-run <epic_folder>`. To run every epic under the PRD, pass the `epics/` root instead.
