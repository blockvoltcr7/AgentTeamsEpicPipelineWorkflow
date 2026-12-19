---
name: seed-prd
description: >
  Write a structured PRD folder from the conversation and the code. Use when
  the user runs /seed-prd, asks to create a PRD, or wants roadmap pages before
  seeding epics.
---

# Seed PRD

Read `.grok/skills/epic-pipeline/references/contract.md` and [references/prd-structure.md](references/prd-structure.md).

## Input

One path, the PRD folder. If it is missing, ask for it.

## Steps

1. Read the files the user named and the code those files point at. When `<prd_path>/discovery/` exists, read its `brief.md`, `decisions.md`, `open-questions.md`, and `sources.md` as well. Treat `decisions.md` as chosen. Record current state, target state, and decisions the code and the pack do not answer.
2. Ask only for the decisions the code cannot answer. Wait.
3. Write the pages from the catalog. `09-implementation-phases.md` names phases, tasks, files, and dependencies so `/seed-epic` can parse it.
4. Report the folder path and the next command: `/seed-epic <prd_path>`.
