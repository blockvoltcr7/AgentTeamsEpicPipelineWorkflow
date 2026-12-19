/**
 * ---
 * name: epic-run
 * description: Execute one analyzed epic folder, or every epic under an epics root, one phase at a time. Parallel tasks run in worktrees. A read-only check must pass before the phase commit and the done line.
 * when_to_use: When the user runs /epic-run with a finalized epic folder, or an epics root, that already has plan files
 * phase: Load -- Read specs, plans, and status.log and build the phase list in code
 * phase: Execute -- One agent per task; parallel tasks in one phase start together
 * phase: Verify -- One read-only agent per phase checks acceptance criteria against the diff
 * phase: Checkpoint -- Commit the phase and append status.log with the code SHA
 * ---
 */

const SAFE = /^[A-Za-z0-9._/-]+$/;
const SLUG = /^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/;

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

function now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

function slugOf(file) {
  return file.replace(/^\d+-/, "").replace(/\.md$/, "");
}

function parseStatus(log) {
  const current = new Map();
  for (const line of String(log || "").split("\n")) {
    const match = line.match(/^\S+\s+(\S+)\s+(\w+)->(\w+)/);
    if (match) current.set(match[1], match[3]);
  }
  return current;
}

function parseFrontmatter(text) {
  const match = String(text || "").match(/^---\n([\s\S]*?)\n---/);
  const data = {};
  if (!match) return data;
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!kv) continue;
    const raw = kv[2].trim();
    if (raw.startsWith("[")) {
      data[kv[1]] = raw
        .slice(1, raw.endsWith("]") ? -1 : undefined)
        .split(",")
        .map((part) => part.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else if (/^\d+$/.test(raw)) data[kv[1]] = Number(raw);
    else data[kv[1]] = raw.replace(/^["']|["']$/g, "");
  }
  return data;
}

function section(text, heading) {
  const match = String(text || "").match(new RegExp(`## ${heading}\\n([\\s\\S]*?)(?=\\n## |$)`));
  return match ? match[1].trim() : "";
}

function dependsOn(spec) {
  return section(spec, "Dependencies")
    .split("\n")
    .map((line) => line.match(/depends on:\s*(\S+)/i)?.[1] || "")
    .filter((slug) => SLUG.test(slug));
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
  const raw = [args?.epic, args?.path, args?.query].find((value) => typeof value === "string" && value.trim());
  return safePath(String(raw || "").trim());
}

async function loadEpic(folder) {
  const entries = await listDir(folder);
  const specs = entries.filter((name) => /^\d+-[a-z0-9-]+\.md$/.test(name)).sort();
  const tasks = [];
  for (const file of specs) {
    const spec = await host.read(`${folder}/${file}`);
    const planText = await readOrEmpty(`${folder}/${file.replace(/\.md$/, ".plan.md")}`);
    const plan = parseFrontmatter(planText);
    const slug = slugOf(file);
    tasks.push({
      file,
      slug,
      spec,
      criteria: section(spec, "Acceptance Criteria"),
      depends: Array.isArray(plan.depends_on) && plan.depends_on.length ? plan.depends_on : dependsOn(spec),
      phase: Number.isInteger(plan.phase) ? plan.phase : null,
      mode: plan.worktree_mode || null,
      branch: typeof plan.branch === "string" && SAFE.test(plan.branch) ? plan.branch : `feat/${slug}`,
      hasPlan: Boolean(plan.phase),
    });
  }
  return { folder, entries, tasks, status: parseStatus(await readOrEmpty(`${folder}/status.log`)) };
}

function phasesOf(tasks) {
  const open = tasks.filter((task) => task.status !== "done");
  const missing = open.filter((task) => !task.hasPlan);
  if (missing.length) {
    return missing.map((task, index) => ({
      number: index + 1,
      mode: "sequential",
      tasks: [task],
      fallback: true,
    }));
  }
  const numbers = [...new Set(open.map((task) => task.phase))].sort((a, b) => a - b);
  return numbers.map((number) => {
    const group = open.filter((task) => task.phase === number);
    const mode = group.every((task) => task.mode === "parallel") && group.length > 1 ? "parallel" : "sequential";
    return { number, mode, tasks: group, fallback: false };
  });
}

function epicOrder(epics) {
  const incoming = new Map(epics.map((epic) => [epic.name, new Set()]));
  for (const epic of epics) {
    for (const task of epic.tasks) {
      for (const dep of task.depends) {
        const other = dep.split("/")[0];
        if (dep.includes("/") && incoming.has(other) && other !== epic.name) incoming.get(epic.name).add(other);
      }
    }
  }
  const pending = new Set(epics.map((epic) => epic.name));
  const ordered = [];
  while (pending.size) {
    const ready = [...pending].filter((name) => [...incoming.get(name)].every((dep) => !pending.has(dep)));
    if (!ready.length) return { error: `Cross-epic cycle among ${[...pending].join(", ")}` };
    ready.sort();
    for (const name of ready) {
      pending.delete(name);
      ordered.push(epics.find((epic) => epic.name === name));
    }
  }
  return { ordered };
}

async function runChecked(command) {
  const result = await host.run(command).wait();
  const code = result?.exit?.code ?? result?.code ?? 0;
  if (code !== 0) {
    return { ok: false, text: result?.text || `${command} failed` };
  }
  return { ok: true, text: result?.text || "" };
}

const workerSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    slug: { type: "string" },
    summary: { type: "string" },
    files: { type: "array", items: { type: "string" } },
    blocker: { type: "string" },
  },
  required: ["slug", "summary", "files", "blocker"],
};

const verifySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    verdict: { type: "string", enum: ["pass", "fail"] },
    tasks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          slug: { type: "string" },
          met: { type: "boolean" },
          evidence: { type: "string" },
        },
        required: ["slug", "met", "evidence"],
      },
    },
  },
  required: ["verdict", "tasks"],
};

function workerPrompt(task, cwd) {
  return [
    `Implement task ${task.slug}. Edit files only under ${cwd}.`,
    "Do not edit status.log, epic-overview.md, or any .plan.md file.",
    "Meet every acceptance criterion. Set blocker to an empty string when the task is done. If you cannot finish, set blocker to the reason and leave files empty.",
    "",
    task.spec,
  ].join("\n");
}

async function executeTask(epic, task) {
  if (task.mode === "parallel") {
    const worktree = `.grok/worktrees/${epic.name}-${task.slug}`;
    const added = await runChecked(`git worktree add -B ${task.branch} ${worktree} HEAD`);
    if (!added.ok) return { task, status: "failed", text: added.text, files: [] };
    const outcome = await host
      .agent(workerPrompt(task, worktree), { label: `Execute/${task.slug}`, schema: workerSchema })
      .wait();
    return { task, worktree, ...outcome, files: outcome.structured?.files || [] };
  }
  const outcome = await host
    .agent(workerPrompt(task, epic.folder), { label: `Execute/${task.slug}`, schema: workerSchema })
    .wait();
  return { task, ...outcome, files: outcome.structured?.files || [] };
}

async function mergeWorktree(item) {
  if (!item.worktree) return { ok: true, text: "" };
  const files = (item.files || []).filter((file) => safePath(file));
  if (files.length) {
    const added = await runChecked(`git -C ${item.worktree} add -- ${files.join(" ")}`);
    if (!added.ok) return added;
    const committed = await runChecked(`git -C ${item.worktree} commit -m "Implement ${item.task.slug}"`);
    if (!committed.ok && !/nothing to commit/i.test(committed.text)) return committed;
  }
  const merged = await runChecked(`git merge --no-ff ${item.task.branch} -m "Merge ${item.task.slug}"`);
  if (!merged.ok) return merged;
  return runChecked(`git worktree remove ${item.worktree}`);
}

function appendLine(log, slug, from, to, note) {
  const extra = note ? ` # ${note}` : "";
  return `${log.replace(/\s*$/, "")}\n${now()} ${slug} ${from}->${to}${extra}\n`;
}

function statusTable(tasks, status) {
  const rows = tasks
    .map((task, index) => `| ${String(index + 1).padStart(2, "0")} | ${task.slug} | ${status.get(task.slug) || "open"} |`)
    .join("\n");
  return `<!-- STATUS-TABLE-START -->\n| # | Slug | Status |\n|---|---|---|\n${rows}\n<!-- STATUS-TABLE-END -->`;
}

async function refreshTable(epic, status) {
  const path = `${epic.folder}/epic-overview.md`;
  const overview = await readOrEmpty(path);
  const block = statusTable(epic.tasks, status);
  const next = overview.includes("<!-- STATUS-TABLE-START -->")
    ? overview.replace(/<!-- STATUS-TABLE-START -->[\s\S]*?<!-- STATUS-TABLE-END -->/, block)
    : `${overview.replace(/\s*$/, "")}\n\n${block}\n`;
  await host.write(path, next);
}

export default async function epicRun(args) {
  const input = resolveInput(args);
  if (!input) {
    return "Usage: /epic-run <epic_folder> or /epic-run <prd>/epics\nThe folder needs status.log from /finalize-epic and .plan.md files from /analyze-epic.";
  }

  const top = await listDir(input);
  const childEpics = [];
  for (const name of top) {
    if (!/^[a-z0-9-]+$/.test(name)) continue;
    const folder = `${input}/${name}`;
    const nested = await listDir(folder);
    if (nested.includes("status.log")) childEpics.push(folder);
  }
  const folders = childEpics.length ? childEpics : [input];
  const loaded = [];
  for (const folder of folders) {
    const epic = await loadEpic(folder);
    if (!epic.entries.includes("status.log")) {
      return `${folder} has no status.log. Run /finalize-epic ${folder} first.`;
    }
    epic.name = folder.split("/").pop();
    epic.tasks = epic.tasks.map((task) => ({ ...task, status: epic.status.get(task.slug) || "open" }));
    loaded.push(epic);
  }
  if (!loaded.some((epic) => epic.tasks.length)) return `${input} has no numbered task files.`;

  const ordered = epicOrder(loaded);
  if (ordered.error) return ordered.error;

  const report = [];
  let agents = 0;
  for (const epic of ordered.ordered) {
    const phases = phasesOf(epic.tasks);
    for (const phase of phases) {
      if (phase.fallback) report.push(`${epic.name} phase ${phase.number}: no plan file, running sequential.`);
      const active = phase.tasks.filter((task) => task.status !== "done");
      if (!active.length) continue;

      let log = await readOrEmpty(`${epic.folder}/status.log`);
      for (const task of active) {
        const from = epic.status.get(task.slug) || "open";
        log = appendLine(log, task.slug, from, "in_progress");
        epic.status.set(task.slug, "in_progress");
      }
      await host.write(`${epic.folder}/status.log`, log);

      const outcomes =
        phase.mode === "parallel"
          ? await Promise.all(active.map((task) => executeTask(epic, { ...task, mode: "parallel" })))
          : [];
      if (phase.mode !== "parallel") {
        for (const task of active) outcomes.push(await executeTask(epic, { ...task, mode: "sequential" }));
      }
      agents += outcomes.length;

      const failed = outcomes.filter((item) => item.status !== "completed" || String(item.structured?.blocker || "").trim());
      if (failed.length) {
        log = await readOrEmpty(`${epic.folder}/status.log`);
        for (const item of failed) {
          const reason = item.structured?.blocker || item.text || item.status;
          log = appendLine(log, item.task.slug, "in_progress", "in_progress", `blocker: ${String(reason).slice(0, 180)}`);
        }
        await host.write(`${epic.folder}/status.log`, log);
        return `${report.join("\n")}\nStopped in ${epic.name} phase ${phase.number}. ${failed.length} task(s) failed. Agents started: ${agents}.`;
      }

      for (const item of outcomes) {
        const merged = await mergeWorktree(item);
        if (!merged.ok) {
          return `${report.join("\n")}\nMerge failed for ${item.task.slug}: ${merged.text}\nAgents started: ${agents}.`;
        }
      }

      const files = [...new Set(outcomes.flatMap((item) => item.files))].filter((file) => safePath(file));
      const diff = await runChecked("git diff --stat HEAD");
      const head = await runChecked("git show -1 --stat --format=%H");
      const criteria = active
        .map((task) => `### ${task.slug}\n${task.criteria || "(no acceptance criteria)"}`)
        .join("\n\n");
      const verified = await host
        .agent(
          `Verify this phase. For each task, evidence must quote a checkable result. verdict is pass only when every task is met.\n\nUncommitted diff:\n${diff.text}\n\nLatest commit:\n${head.text}\n\nFiles workers reported:\n${files.join("\n") || "(none)"}\n\n${criteria}`,
          { label: `Verify/phase-${phase.number}`, readonly: true, schema: verifySchema },
        )
        .wait();
      agents += 1;
      const passed =
        verified.status === "completed" &&
        verified.structured?.verdict === "pass" &&
        active.every((task) => verified.structured.tasks?.some((row) => row.slug === task.slug && row.met === true && row.evidence));
      if (!passed) {
        return `${report.join("\n")}\nVerification failed for ${epic.name} phase ${phase.number}.\n${verified.text || "no evidence"}\nAgents started: ${agents}.`;
      }

      const addList = [...files, epic.folder].join(" ");
      const added = await runChecked(`git add -- ${addList}`);
      if (!added.ok) return `${report.join("\n")}\nCould not stage phase ${phase.number}: ${added.text}`;
      const committed = await runChecked(`git commit -m "Run epic ${epic.name}: phase ${phase.number} complete"`);
      if (!committed.ok && !/nothing to commit/i.test(committed.text)) {
        return `${report.join("\n")}\nCommit failed for ${epic.name} phase ${phase.number}: ${committed.text}`;
      }
      const shaResult = await runChecked("git rev-parse HEAD");
      const sha = shaResult.text.trim().match(/^[0-9a-f]{40}/)?.[0] || "unknown";
      log = await readOrEmpty(`${epic.folder}/status.log`);
      for (const task of active) {
        log = appendLine(log, task.slug, "in_progress", "done", `code_sha=${sha}`);
        epic.status.set(task.slug, "done");
      }
      await host.write(`${epic.folder}/status.log`, log);
      await refreshTable(epic, epic.status);
      const recorded = await runChecked(`git add -- ${epic.folder}`);
      if (!recorded.ok) return `${report.join("\n")}\nCould not stage status for phase ${phase.number}: ${recorded.text}`;
      const statusCommit = await runChecked(`git commit -m "Record epic ${epic.name} phase ${phase.number} status"`);
      if (!statusCommit.ok && !/nothing to commit/i.test(statusCommit.text)) {
        return `${report.join("\n")}\nStatus commit failed for ${epic.name} phase ${phase.number}: ${statusCommit.text}`;
      }
      report.push(`${epic.name} phase ${phase.number}: ${active.length} task(s) done at ${sha}.`);
    }
  }
  return `${report.join("\n")}\nAgents started: ${agents}.`;
}
