# Epic artifact contract

This file is the only home for paths, status, plans, readiness, verification checkpoints, and the phase checkpoint. Stage skills, `.grok/workflows/seed-epic.js`, and `.grok/workflows/epic-run.js` follow it. They do not restate it.

## Layout

```text
{prd_path}/
  README.md
  01-....md
  epics/
    epic-overview.md
    readiness.md
    {epic-slug}/
      epic-overview.md
      status.log
      {NN}-{task-slug}.md
      {NN}-{task-slug}.plan.md
```

`{NN}` is a two-digit sort prefix. The task identity is `{task-slug}`, the filename with `^\d+-` removed. An epic slug is the folder name.

## Task sections

Every task file has `## Type`, `## Context`, `## Implementation`, `## Acceptance Criteria`, `## Dependencies`, and `## Technical Notes`.

`## Dependencies` uses one slug per line:

```markdown
## Dependencies
- Depends On: setup-auth
- Depends On: shared-infra/{task-slug}
- Blocks: add-logout
```

A cross-epic reference is `{epic-slug}/{task-slug}`. An empty section means no known dependency. Nothing invents an edge from filename order.

## Status

`status.log` is append-only. The last line for a slug is the current status. Allowed states are `open`, `in_progress`, and `done`.

```text
2026-04-14T12:00:00Z setup-auth nil->open
2026-04-14T14:30:00Z setup-auth open->in_progress
2026-04-14T14:52:14Z setup-auth in_progress->done # code_sha=<40-hex>
```

A blocker stays `in_progress`:

```text
2026-04-14T14:40:00Z setup-auth in_progress->in_progress # blocker: <reason>
```

Only `finalize-epic` and the `epic-run` workflow append to the log. Workers do not.

`epic-overview.md` may contain a generated table between `<!-- STATUS-TABLE-START -->` and `<!-- STATUS-TABLE-END -->`. The log is the source of truth. Regenerating the table replaces only the block between the markers.

## Plans

`analyze-epic` is the only writer of `*.plan.md`. Re-runs overwrite the sidecar and leave the spec alone.

```markdown
---
phase: 2
worktree_mode: parallel
conflict_risk: low
branch: feat/add-login
depends_on: [setup-auth, shared-infra/provision-redis]
blocks: [add-logout]
---
```

`worktree_mode` is `parallel`, `sequential`, or `main`. `depends_on` keeps cross-epic slugs. Same-phase tasks share a mode. When file overlap is unclear, the mode is `sequential`.

## Conflict zones

Two tasks that both modify the same path, or any path listed here, stay sequential:

- `lib/drizzle/schema/index.ts`
- `drizzle.config.ts`
- `lib/env.ts`
- `app/layout.tsx`

An epic overview may replace this list with a `## Conflict Zones` section, one path per line. That section is the list for that epic.

## Verification checkpoints

Unit tests alone do not make an epic ready. Seed writes the verification plan before finalize.

Each epic `epic-overview.md` contains `## Test framework` and `## Verification checkpoints`.

```markdown
## Test framework

- Framework: vitest
- Why: package.json already runs vitest
- Unit: npm test
- Functional: npm test -- functional
- End to end: npx playwright test
```

Use the test runner the application already has. When the application has none, choose a runner that fits it: a browser application gets a browser end-to-end runner, and an API or library gets the runner that matches its language and existing toolchain. Record the choice and the file or application type that decided it. Do not add a second framework when one already fits.

```markdown
## Verification checkpoints

- Functional: creating a booking returns the saved slot — tests/booking.functional.test.ts
- End to end: a signed-in user books a slot from the calendar — e2e/booking.spec.ts
```

Each task `## Acceptance Criteria` names the unit or functional check that proves that task. A functional checkpoint proves the epic's behavior. An end-to-end checkpoint proves the user or system path the epic changes. Write `End to end: none` only when the epic changes no user-visible or cross-system path, and give the reason.

## Readiness

`{prd_path}/epics/readiness.md` is the seed result. The seed workflow is its only writer.

```markdown
status: ready
rounds: 2
```

```markdown
status: not_ready
rounds: 3

## Gaps

- 09-implementation-phases.md requires a booking receipt, and no task covers it
```

`ready` means a read-only review found that the epics cover the in-scope PRD requirements and definition of done, every task has the six sections and a checkable acceptance criterion, dependencies are explicit, and the test framework and verification checkpoints are recorded. `not_ready` keeps the generated files and lists the gaps that remain. A later `/seed-epic` continues the review loop on a `not_ready` folder and does not regenerate it. Finalize refuses a missing or `not_ready` readiness file.

## Checkpoint

A phase is done only after a read-only check quotes evidence for every acceptance criterion. The phase commit includes the product files the workers reported. The workflow then appends `in_progress->done # code_sha=<product sha>` and makes a second commit that stores the log. Rollback of the code returns the tree to the product SHA.

## Parallelism

A task with `worktree_mode: parallel` runs in its own git worktree under `.grok/worktrees/{task-slug}`. The workflow merges those branches, then runs the phase check on the integrated tree. A parallel phase does not collapse into one agent on the current branch.

## Commits during prepare

Prepare stages write and commit without waiting for a yes. `finalize-epic` commits `Finalize epic: <epic-slug>`. `enrich-epic` commits `Enrich epic: <epic-slug>` when it changed a task. `analyze-epic` commits `Analyze epic: <epic-slug>` when it wrote plan files. A failed validation writes nothing further and does not commit. `epic-run` commits each verified phase. Seed writes the epic files and `readiness.md` and leaves the freeze commit to finalize.
