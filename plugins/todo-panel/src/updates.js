// With-Obsidian | plugins/todo-panel/src/updates.js
const { MarkdownView } = require("obsidian");
const { today, run } = require("../../../shared/util");
const { TASK_ANY_RE, UPDATE_RE, indentOf } = require("./patterns");
function addUpdate(editor) {
  let t = editor.getCursor().line;
  while (t >= 0 && !TASK_ANY_RE.test(editor.getLine(t))) {
    if (/^\s*#/.test(editor.getLine(t))) break;
    t--;
  }
  if (t < 0 || !TASK_ANY_RE.test(editor.getLine(t)))
    throw Error("Place the cursor on or below a task");
  const get = (i) => editor.getLine(i);
  let last = t;
  while (
    last + 1 < editor.lineCount() &&
    get(last + 1).trim() &&
    indentOf(get(last + 1)) > indentOf(get(t))
  )
    last++;
  const indent =
    last > t
      ? get(t + 1).match(/^\s*/)[0]
      : get(t).match(/^\s*(?:>\s*)*/)[0] + "    ";
  const text = indent + "- " + today() + ": ";
  editor.replaceRange("\n" + text, { line: last, ch: get(last).length });
  editor.setCursor({ line: last + 1, ch: text.length });
}
function registerUpdates(p) {
  p.addCommand({
    id: "add-update-to-task",
    name: "Add update to task",
    hotkeys: [{ modifiers: ["Mod", "Shift"], key: "U" }],
    editorCallback: (e) => run(() => addUpdate(e)),
  });
  p.registerDomEvent(
    document,
    "keydown",
    (e) => {
      if (
        e.key !== "Enter" ||
        e.defaultPrevented ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.shiftKey
      )
        return;
      const v = p.app.workspace.getActiveViewOfType(MarkdownView);
      if (!v?.contentEl.contains(e.target) || !e.target.closest(".cm-content"))
        return;
      const ed = v.editor,
        cur = ed.getCursor(),
        line = ed.getLine(cur.line);
      const m = line.match(UPDATE_RE);
      if (!m || cur.ch !== line.length || ed.somethingSelected()) return;
      e.preventDefault();
      e.stopPropagation();
      if (!m[2].trim())
        return ed.replaceRange("", { line: cur.line, ch: 0 }, cur);
      const next = line.match(/^\s*[-+*]\s+/)[0] + today() + ": ";
      ed.replaceRange("\n" + next, cur);
      ed.setCursor({ line: cur.line + 1, ch: next.length });
    },
    true,
  );
}
module.exports = { registerUpdates, addUpdate };
