# PRD pages

Every PRD has `README.md`, `01-executive-summary.md`, `09-implementation-phases.md`, and a last definition-of-done page. Add other pages only when the effort needs them.

| Page | Use when |
| --- | --- |
| 01 Executive summary | Always. What, why, in/out scope. |
| 02 Problem statement | Current vs target is not obvious from the code. |
| 03 Goals and metrics | Success can be checked by a person or a command. |
| 04 Gap analysis | Migrating or porting existing behavior. |
| 05 Architecture | New or changed request flow and file map. |
| 06 Technical specifications | Schemas, APIs, or error shapes must be exact. |
| 07 UI changes | A component interface changes. |
| 08 Prompt or config changes | Agent instructions or env/config change. |
| 09 Implementation phases | Always. Phases, tasks, files, dependencies, deliverable. |
| 10 Risks | A failure would change the design. |
| 11 Definition of done | Always, as the last page. Checklist plus a decision table. |

`09-implementation-phases.md` is the input `/seed-epic` parses. Each phase has a one-sentence goal, tasks with files and dependencies, and a deliverable.
