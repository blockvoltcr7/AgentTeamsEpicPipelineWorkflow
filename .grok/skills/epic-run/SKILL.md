---
name: epic-run
description: >
  Execute an analyzed epic with the Grok workflow module. Use when the user
  runs /epic-run, asks to run an epic, or wants phase-by-phase implementation
  with worktrees and a status log.
---

# Epic run

The executor is `.grok/workflows/epic-run.js`. Do not spawn the phase workers yourself.

Read `.grok/skills/epic-pipeline/references/contract.md` only to explain status, worktrees, and the checkpoint. The module implements those rules.

## Start

The folder must be trusted. Then the user runs:

```text
/epic-run <epic_folder>
/epic-run <prd_path>/epics
```

An `epics/` root runs child folders in cross-epic dependency order. Each parallel task gets a worktree. A read-only check must pass before the module commits the phase and appends `in_progress->done # code_sha=...`.

Refuse to describe the run as started when `status.log` or the plan files are missing. Point at `/finalize-epic` or `/analyze-epic`.
