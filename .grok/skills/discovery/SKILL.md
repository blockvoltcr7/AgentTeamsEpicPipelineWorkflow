---
name: discovery
description: >
  Turn unstructured notes, chats, links, images, and files into a discovery
  folder before a PRD. Use when the user runs /discovery, dumps research or
  meeting notes, says they are still gathering requirements, or asks to
  organize context before /seed-prd. Works for any product effort.
---

# Discovery

Read [references/discovery-pack.md](references/discovery-pack.md) and write that pack. Discovery records evidence and adopted choices so `/seed-prd` can write the PRD. It does not write PRD pages, phases, or tasks.

## Input

One path, the discovery folder. If it is missing, create it.

if the user did not start discovery then walk the user throught it. 

Also read the files the user named and the notes in the conversation. A folder of dumps is valid input. Point `/seed-prd` at the parent of this folder when the folder is named `discovery`.

## Steps

1. If the discovery folder already has a pack, ask whether to overwrite or stop.
2. Copy named files into `raw/` unchanged. Save conversation notes that have no file as `raw/chat.md`, verbatim. Classify every source with one kind from the pack reference. A chat answer, a research writeup, and a diagram are `advisor-recommendation` or `diagram` until the user adopts them.
3. Write `sources.md`, `decisions.md`, `open-questions.md`, and `brief.md` from the pack reference. Put a choice in `decisions.md` only when an owner note or this conversation adopts it. Phrase everything else that would change scope, architecture, rollout, permissions, or the success check as a blocker. Keep process todos in `sources.md` only.
4. When a blocker is open, list the blockers and wait. After the user answers, update `decisions.md` and `open-questions.md`, then continue.
5. When no blocker is open, report the discovery folder and the next command: `/seed-prd <prd_path>`. Use the parent directory when this folder is named `discovery`. Otherwise ask which folder should receive the PRD.

## Rules

- Keep `raw/` verbatim. Later pages cite it, and a rewritten dump cannot be checked.
- Leave a recommendation as a question. Adopting it in the pack would invent a product decision.
- Cite every claim in `brief.md`. Drop a sentence that has no source, and write "Not stated" when the notes never cover that section.
- Stay inside the discovery pack. Implementation detail belongs to `/seed-prd` after these choices are closed.
