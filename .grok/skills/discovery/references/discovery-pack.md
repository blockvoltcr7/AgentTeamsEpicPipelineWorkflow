# Discovery pack

`/discovery` writes this pack and nothing else. `/seed-prd` reads it. The pack records what people said and which choices they adopted. It does not plan phases, tasks, or implementation.

## Folder

```text
{discovery_path}/
  brief.md
  sources.md
  decisions.md
  open-questions.md
  raw/
```

`raw/` is the evidence. Copy each named file there unchanged. Save chat text that has no file as `raw/chat.md`, verbatim. Leave `raw/` untouched after that copy.

## Source kinds

Use one kind per source:

| Kind | Meaning |
| --- | --- |
| `owner-note` | The person accountable for the product stated it. |
| `advisor-recommendation` | Research, a chat answer, or a proposal. Not chosen until someone adopts it. |
| `official-doc` | A vendor or project document. |
| `diagram` | An image or drawing. |
| `process-todo` | Work about the project process, such as "write the PRD". |

## sources.md

```markdown
# Sources

| Source | Kind | What it contains |
| --- | --- | --- |
| raw/chat.md | owner-note | Pasted notes from the working session |
```

One row per file, link, or image. A sentence is enough in the last column.

## decisions.md

```markdown
# Decisions

| Decision | Choice | Why | Source |
| --- | --- | --- | --- |
| Generation cap | Three free generations, then a contact address | Stated as the rule for launch | raw/notes.md |
```

A row belongs here only when an owner note or this conversation adopts the choice. A recommendation, a diagram, and a document can support the Why cell. They do not create the row on their own. Leave the table header in place when nothing is adopted.

## open-questions.md

```markdown
# Open questions

## Blockers

Choices that would change scope, architecture, rollout, permissions, or the success check.

- [ ] Adopt the proposed runtime, or choose a different one? — raw/session.md

## Notes

Unknowns that can travel into the PRD as named open points.

- [ ] Which existing screen shows the current empty state? — raw/chat.md
```

Phrase an unadopted recommendation as a question, and point at the source. A blocker stops `/seed-prd`. A note does not.

## brief.md

```markdown
# Discovery brief

## Effort

One sentence on what is being explored. (raw/chat.md)

## Audience

Who it is for. Write "Not stated" when the notes do not say.

## Current state

What exists today. Cite the source, or write "Not stated".

## Target state

What should be true when the effort is done. Cite the source, or write "Not stated".

## Constraints

Limits the owner already set: capacity, permissions, rollout, compatibility, cost, or a deadline. Cite the source. Omit this section's body when none are stated.

## Read next

Files and links for `/seed-prd`:

- raw/notes.md
- https://example.com/docs
```

Every claim cites a file in `raw/` or a link from `sources.md`. A sentence with no source is omitted. "Not stated" is the honest placeholder.
