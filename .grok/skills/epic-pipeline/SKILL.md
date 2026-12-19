---
name: epic-pipeline
description: >
  Route a product effort through the Grok epic harness: discovery, PRD, local
  epic folders, freeze, enrich, analyze, then /epic-run. Use when the user
  says epic pipeline, discovery, seed a PRD, seed an epic, finalize, enrich,
  analyze, or run an epic, or asks which stage comes next.
---

# Epic pipeline

Grok project skills live in `.grok/skills/<name>/SKILL.md`. Epic generation lives in `.grok/workflows/seed-epic.js`. Execution lives in `.grok/workflows/epic-run.js`. Artifact shapes live only in [references/contract.md](references/contract.md). Read that file before writing a PRD, task, plan, readiness file, or status line.

## Stages

| Order | Skill | Writes | Next |
| --- | --- | --- | --- |
| 0 | `/discovery` | `{effort}/discovery/` pack | `/seed-prd` |
| 1 | `/seed-prd` | PRD folder | `/seed-epic` |
| 2 | `/seed-epic` | `{prd}/epics/` and `readiness.md` | `/finalize-epic` per epic folder, only when readiness is `ready` |
| 3 | `/finalize-epic` | `status.log`, status table | `/enrich-epic` |
| 4 | `/enrich-epic` | section updates on task files | `/analyze-epic` |
| 5 | `/analyze-epic` | `*.plan.md` | `/epic-run` |
| 6 | `/epic-run` | code, phase commits, `done` lines | stop |

`/seed-epic` may create several epic folders from one PRD. Later stages take one epic folder, or `/epic-run` takes the `epics/` root and orders folders by cross-epic `Depends On` slugs.

## Rules that bind every stage

- Read [references/contract.md](references/contract.md) and follow it.
- Ask when a type or a dependency is not stated. Do not infer an edge from task order.
- `/discovery` writes the discovery pack only. It does not write PRD pages.
- `/seed-prd` still asks for decisions the code and the discovery pack do not answer.
- Prepare stages `seed-epic`, `finalize-epic`, `enrich-epic`, and `analyze-epic` write and commit without waiting for a yes.
- A seed that stays `not_ready` stops. Finalize does not run on those epics.
- `/epic-run` is the confirmation for phase commits. Do not start it from a prepare skill.

The folder must be trusted in Grok before `/seed-epic` or `/epic-run` appears in `/workflow list`.
