# Epic artifact contract

This file is the only home for paths, status, plans, and the phase checkpoint. Stage skills and `.grok/workflows/epic-run.js` follow it. They do not restate it.

## Layout

```text
{prd_path}/
  README.md
  01-....md
  epics/
    epic-overview.md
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

## Checkpoint

A phase is done only after a read-only check quotes evidence for every acceptance criterion. The phase commit includes the product files the workers reported. The workflow then appends `in_progress->done # code_sha=<product sha>` and makes a second commit that stores the log. Rollback of the code returns the tree to the product SHA.

## Parallelism

A task with `worktree_mode: parallel` runs in its own git worktree under `.grok/worktrees/{task-slug}`. The workflow merges those branches, then runs the phase check on the integrated tree. A parallel phase does not collapse into one agent on the current branch.

## Commits during prepare

`finalize-epic` and `enrich-epic` show the diff and wait for the user before committing. `epic-run` commits each verified phase because starting `/epic-run` is the confirmation for those commits.
