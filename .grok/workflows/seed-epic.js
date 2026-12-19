/**
 * ---
 * name: seed-epic
 * description: Generate epic folders from a PRD, then review and improve them until a read-only check marks the epics ready or the loop stops with the remaining gaps.
 * when_to_use: When the user runs /seed-epic with a PRD folder that does not already contain epics
 * phase: Generate -- One agent writes the first epic folders, tasks, and verification checkpoints
 * phase: Review -- A read-only agent checks coverage, task quality, dependencies, and verification checkpoints
 * phase: Improve -- One agent applies the review gaps to the epic files
 * phase: Ready -- A final read-only check writes readiness.md
 * ---
 */

const SAFE = /^[A-Za-z0-9._/-]+$/;
const MAX_ROUNDS = 3;
const CONTRACT = ".grok/skills/epic-pipeline/references/contract.md";

function names(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((entry) => (typeof entry === "string" ? entry : entry?.name || entry?.path || ""))
    .map((name) => String(name).split("/").pop())
    .filter(Boolean);
}

function safePath(path) {
  const text = String(path || "").replace(/^\.\//, "");
  if (!text || text.includes("..") || !SAFE.test(text)) return null;
  return text;
}

async function readOrEmpty(path) {
  try {
    return await host.read(path);
  } catch {
    return "";
  }
}

async function listDir(path) {
  try {
    return names(await host.list(path));
  } catch {
    return [];
  }
}

function resolveInput(args) {
  const raw = [args?.prd, args?.path, args?.query].find((value) => typeof value === "string" && value.trim());
  return safePath(String(raw || "").trim());
}

const reviewSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ready: { type: "boolean" },
    gaps: { type: "array", items: { type: "string" } },
  },
  required: ["ready", "gaps"],
};

const writeSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    epics: { type: "integer" },
    tasks: { type: "integer" },
    summary: { type: "string" },
    blocker: { type: "string" },
  },
  required: ["epics", "tasks", "summary", "blocker"],
};

function rules() {
  return [
    `Read ${CONTRACT} and follow it.`,
    "Read the PRD README and every PRD page, including 09-implementation-phases.md and the definition-of-done page.",
    "Inspect the target application and choose the test framework from the contract.",
    "Write epic folders, task files, epic overviews, and the verification checkpoints in the contract.",
    "Types and dependencies come from the PRD. If the PRD does not state a dependency, leave that section empty. Do not infer an edge from task order.",
    "Split a phase that mixes unrelated work. Merge phases that must ship as one change. Leave a single phase as one epic when the split is not justified.",
    "Do not write status.log, readiness.md, or any .plan.md file.",
    "Set blocker to an empty string when the write finished. If you cannot finish, set blocker to the reason.",
  ].join("\n");
}

function reviewPrompt(prd) {
  return [
    `Review the seeded epics for ${prd}. Read ${CONTRACT}, the PRD pages, and every file under ${prd}/epics.`,
    "Do not edit files.",
    "ready is true only when all of these hold:",
    "- every in-scope PRD requirement and definition-of-done item maps to a task",
    "- every task file has the six contract sections, a stated type, and acceptance criteria a check can prove",
    "- dependencies are explicit slugs, with no invented order edges, missing slugs, or cycles",
    "- each epic overview records the test framework and the unit, functional, and end-to-end checkpoints the contract requires",
    "Put each remaining problem in gaps as one sentence that names the file or missing coverage. Use an empty gaps list when ready is true.",
  ].join("\n");
}

function readinessBody(ready, rounds, gaps) {
  const status = ready ? "ready" : "not_ready";
  const lines = [`status: ${status}`, `rounds: ${rounds}`, ""];
  if (!ready) {
    lines.push("## Gaps", "");
    for (const gap of gaps) lines.push(`- ${gap}`);
    lines.push("");
  }
  return lines.join("\n");
}

async function review(prd, label) {
  const outcome = await host
    .agent(reviewPrompt(prd), { label, readonly: true, schema: reviewSchema })
    .wait();
  const gaps = Array.isArray(outcome.structured?.gaps)
    ? outcome.structured.gaps.map((gap) => String(gap).trim()).filter(Boolean)
    : [];
  const ready = outcome.status === "completed" && outcome.structured?.ready === true && gaps.length === 0;
  if (outcome.status !== "completed" && !gaps.length) gaps.push(outcome.text || "Review agent did not finish.");
  if (!ready && !gaps.length) gaps.push("Review did not confirm the epics are ready.");
  return { ready, gaps, status: outcome.status };
}

export default async function seedEpic(args) {
  const prd = resolveInput(args);
  if (!prd) return "Usage: /seed-epic <prd_path>\nThe folder needs a PRD README and implementation phases.";

  const prdFiles = await listDir(prd);
  if (!prdFiles.includes("README.md")) return `${prd} has no README.md. Run /seed-prd ${prd} first.`;

  const epicsRoot = `${prd}/epics`;
  const existing = await listDir(epicsRoot);
  const prior = await readOrEmpty(`${epicsRoot}/readiness.md`);
  if (/^status:\s*ready\s*$/m.test(prior)) {
    return `${epicsRoot} is already ready. Seed stops instead of overwriting it.`;
  }

  let generated = { structured: { epics: null, tasks: null } };
  if (!existing.length) {
    generated = await host
      .agent(
        [`Generate the first epic folders for ${prd}.`, rules(), "Return the epic count, the task count, a short summary, and blocker."].join("\n"),
        { label: "Generate/epics", schema: writeSchema },
      )
      .wait();
    const written = await listDir(epicsRoot);
    if (generated.status !== "completed" || String(generated.structured?.blocker || "").trim() || !written.length) {
      const reason = generated.structured?.blocker || generated.text || generated.status || `${epicsRoot} was not written.`;
      if (written.length) {
        await host.write(`${epicsRoot}/readiness.md`, readinessBody(false, 0, [`Generation stopped: ${reason}`]));
      }
      return `Seed stopped during generation. ${reason}`;
    }
  } else if (!existing.some((name) => name !== "readiness.md" && name !== "epic-overview.md")) {
    return `${epicsRoot} exists and has no epic folders. Seed stops instead of overwriting it.`;
  }

  let rounds = 0;
  let latest = await review(prd, "Review/round-1");
  rounds = 1;

  while (!latest.ready && rounds < MAX_ROUNDS) {
    const improved = await host
      .agent(
        [
          `Improve the seeded epics for ${prd}.`,
          rules(),
          "Apply every gap below. Change only what a gap requires.",
          latest.gaps.map((gap) => `- ${gap}`).join("\n"),
        ].join("\n"),
        { label: `Improve/round-${rounds}`, schema: writeSchema },
      )
      .wait();
    if (improved.status !== "completed" || String(improved.structured?.blocker || "").trim()) {
      const reason = improved.structured?.blocker || improved.text || improved.status;
      latest = { ready: false, gaps: [...latest.gaps, `Improve stopped: ${reason}`] };
      break;
    }
    rounds += 1;
    latest = await review(prd, `Review/round-${rounds}`);
  }

  if (latest.ready) {
    const finalCheck = await review(prd, "Ready/final");
    latest = finalCheck;
  }

  await host.write(`${epicsRoot}/readiness.md`, readinessBody(latest.ready, rounds, latest.gaps));

  if (!latest.ready) {
    return [
      `Seed stopped. ${epicsRoot} is not ready after ${rounds} review round(s).`,
      "The epic files are in place. Run /seed-epic again to continue the review loop. Finalize will refuse them until readiness is ready.",
      ...latest.gaps.map((gap) => `- ${gap}`),
    ].join("\n");
  }

  const epicFolders = (await listDir(epicsRoot)).filter((name) => name !== "epic-overview.md" && name !== "readiness.md");
  return [
    `Seed ready. ${generated.structured?.epics ?? epicFolders.length} epic(s), ${generated.structured?.tasks ?? "?"} task(s), ${rounds} review round(s).`,
    ...epicFolders.map((name) => `Next: /finalize-epic ${epicsRoot}/${name}`),
  ].join("\n");
}
