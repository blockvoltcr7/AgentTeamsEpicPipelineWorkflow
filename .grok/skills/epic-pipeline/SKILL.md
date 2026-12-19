---
name: epic-pipeline
description: >
  Route a product effort through the Grok epic harness: discovery, PRD, local
  epic folders, freeze, enrich, analyze, then /epic-run. Use when the user
  says epic pipeline, discovery, seed a PRD, seed an epic, finalize, enrich,
  analyze, or run an epic, or asks which stage comes next.
---

# Epic pipeline

Grok project skills live in `.grok/skills/<name>/SKILL.md`. Execution lives in `.grok/workflows/epic-run.js`. Artifact shapes live only in [references/contract.md](references/contract.md). Read that file before writing a PRD, task, plan, or status line.

## Stages

| Order | Skill | Writes | Next |
| --- | --- | --- | --- |
| 0 | `/discovery` | `{effort}/discovery/` pack | `/seed-prd` |
| 1 | `/seed-prd` | PRD folder | `/seed-epic` |
| 2 | `/seed-epic` | `{prd}/epics/` with one folder per epic | `/finalize-epic` per epic folder |
| 3 | `/finalize-epic` | `status.log`, status table | `/enrich-epic` |
| 4 | `/enrich-epic` | section updates on task files | `/analyze-epic` |
| 5 | `/analyze-epic` | `*.plan.md` | `/epic-run` |
| 6 | `/epic-run` | code, phase commits, `done` lines | stop |

`/seed-epic` may create several epic folders from one PRD. Later stages take one epic folder, or `/epic-run` takes the `epics/` root and orders folders by cross-epic `Depends On` slugs.

## Rules that bind every stage

- Read [references/contract.md](references/contract.md) and follow it.
- Ask when a type or a dependency is not stated. Do not infer an edge from task order.
- `/discovery` writes the discovery pack only. It does not write PRD pages.
- Show a plan and wait before `seed-epic`, `finalize-epic`, `enrich-epic`, or `analyze-epic` writes.
- `/epic-run` is the confirmation for phase commits. Do not start it from a prepare skill.

The folder must be trusted in Grok before `/epic-run` appears in `/workflow list`.
