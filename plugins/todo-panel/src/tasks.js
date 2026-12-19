// With-Obsidian | plugins/todo-panel/src/tasks.js
const {
  TASK_ANY_RE,
  STAMP_RE,
  REVISIT_RE,
  UPDATE_RE,
  indentOf,
  unstampText,
  toggle,
} = require("./patterns");
function scan(raw) {
  const lines = raw.split(/\r?\n/),
    tasks = [],
    top = [];
  let fence = null,
    fm = lines[0]?.trim() === "---";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (fm) {
      if (i && /^(---|\.\.\.)\s*$/.test(line)) fm = false;
      continue;
    }
    const code = line.match(/^\s*(?:>\s*)*([\x60~]{3,})/);
    if (code) {
      if (!fence) fence = code[1];
      else if (code[1].startsWith(fence)) fence = null;
      continue;
    }
    if (fence) continue;
    const u = line.match(UPDATE_RE);
    if (u && !indentOf(line)) top.push({ date: u[1], text: u[2] });
    const m = line.match(TASK_ANY_RE);
    if (!m) continue;
    const updates = [];
    for (let j = i + 1; j < lines.length; j++) {
      if (!lines[j].trim()) continue;
      if (indentOf(lines[j]) <= indentOf(line) || TASK_ANY_RE.test(lines[j]))
        break;
      const a = lines[j].match(UPDATE_RE);
      if (a) updates.push({ date: a[1], text: a[2] });
    }
    const text = unstampText(m[4]);
    tasks.push({
      line: i,
      raw: line,
      done: m[2] !== " ",
      date: m[4].match(STAMP_RE)?.[1],
      text,
      revisit: REVISIT_RE.test(text),
      updates,
    });
  }
  return { tasks, top };
}
// Match a transition only when its identity is unambiguous.
function transitions(before, after) {
  const grouped = new Map();
  for (const t of before) {
    const list = grouped.get(t.text) || [];
    list.push(t);
    grouped.set(t.text, list);
  }
  const counts = new Map();
  for (const t of after) counts.set(t.text, (counts.get(t.text) || 0) + 1);
  return after.filter((t) => {
    const prev = grouped.get(t.text);
    return (
      prev?.length === 1 &&
      prev[0].done !== t.done &&
      t.done !== Boolean(t.date) &&
      counts.get(t.text) === 1
    );
  });
}
function patch(raw, changes) {
  const lines = raw.split(/\r?\n/);
  for (const t of changes) {
    if (lines[t.line] !== t.raw)
      throw Error("Task moved. Refresh Todo Panel and retry.");
    lines[t.line] = toggle(t.raw, t.done);
  }
  return lines.join(raw.includes("\r\n") ? "\r\n" : "\n");
}
module.exports = { scan, transitions, patch };
