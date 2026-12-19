// With-Obsidian | plugins/todo-panel/src/standup.js
const { dateStr, dateAt, wiki, join } = require("../../../shared/util");
const { block, change } = require("../../../shared/block");
const { daily } = require("./notes");
const { BLOCKED_RE } = require("./patterns");
function range(f, files, s) {
  const prev = files
    .filter((x) => daily(x, s) && x.basename < f.basename)
    .map((x) => x.basename)
    .sort()
    .pop();
  const yesterday = dateStr(dateAt(f.basename, -1));
  return { from: prev || yesterday, to: yesterday };
}
function render(rows, from, to, date, recurring = "") {
  const sections = {
    Done: [],
    "In progress": [],
    "Follow up": [],
    Blocked: [],
    Pending: [],
  };
  const inRange = (d) => d >= from && d <= to;
  const latest = (updates) =>
    updates
      .filter((u) => u.date <= date)
      .sort((a, b) => a.date.localeCompare(b.date))
      .pop();
  const visible = rows.filter((r) => r.status !== "Watching");
  for (const r of visible) {
    const label =
      wiki(r.file, r.file.basename) +
      (r.ticket && r.fm.Title ? " " + r.fm.Title : "");
    if (
      r.ticket &&
      ["Completed", "Aborted"].includes(r.status) &&
      inRange(r.fm.StatusDate)
    )
      sections.Done.push(label + " ⟶ " + r.status);
    for (const t of r.tasks) {
      if (t.done && inRange(t.date) && !t.revisit)
        sections.Done.push(label + " — " + t.text);
    }
    if (["Completed", "Aborted"].includes(r.status)) continue;
    const tasks = r.tasks.filter((t) => !t.done && !t.revisit);
    const update = latest([...r.top, ...tasks.flatMap((t) => t.updates)]);
    if (r.ticket) {
      const detail = update ? " — " + update.text : "";
      if (r.status === "Blocked" || r.status === "Follow Up") {
        const age = r.fm.StatusDate
          ? Math.round((dateAt(date) - dateAt(r.fm.StatusDate)) / 86400000)
          : NaN;
        sections[r.status === "Blocked" ? "Blocked" : "Follow up"].push(
          label +
            detail +
            (age >= 0 ? " (" + age + "d)" : "") +
            (tasks.length ? " · " + tasks.length + " open" : ""),
        );
        if (r.status === "Follow Up")
          for (const t of tasks)
            sections["Follow up"].push(label + " — " + t.text);
        continue;
      }
      if (tasks.length && r.top.some((u) => inRange(u.date)))
        sections["In progress"].push(
          label + " — " + latest(r.top.filter((u) => inRange(u.date))).text,
        );
      if (!tasks.length) {
        if (!r.tasks.some((t) => !t.done && t.revisit))
          sections[
            update && inRange(update.date) ? "In progress" : "Pending"
          ].push(label + detail);
        continue;
      }
    }
    for (const t of tasks) {
      const last = latest(t.updates);
      const title = BLOCKED_RE.test(t.text)
        ? "Blocked"
        : last && inRange(last.date)
          ? "In progress"
          : "Pending";
      sections[title].push(
        label + " — " + t.text + (last ? " — " + last.text : ""),
      );
    }
  }
  const out = [];
  for (const [title, list] of Object.entries(sections)) {
    out.push("**" + title + "**", ...[...new Set(list)].map((x) => "- " + x));
    if (!list.length) out.push("- none");
    out.push("");
  }
  if (recurring.trim())
    out.push(
      "**" +
        dateAt(date).toLocaleDateString("en-US", { weekday: "long" }) +
        " pending**",
      recurring.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim(),
    );
  return out.join("\n").trim();
}
async function standup(p, f, force) {
  if (!daily(f, p.settings)) throw Error("Not a daily note");
  const v = p.app.vault;
  const { from, to } = range(f, v.getMarkdownFiles(), p.settings);
  const day = dateAt(f.basename).toLocaleDateString("en-US", {
    weekday: "long",
  });
  const pending = v.getAbstractFileByPath(
    join(p.settings.pendingFolder, day + ".md"),
  );
  const body = render(
    p.grouped(),
    from,
    to,
    f.basename,
    pending ? await v.read(pending) : "",
  );
  await change(v, f, (s) =>
    !force && s.includes("<!-- standup-auto -->")
      ? s
      : block(s, "standup-auto", body, "daily"),
  );
}
module.exports = { standup, range, render };
