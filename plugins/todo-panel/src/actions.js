// With-Obsidian | plugins/todo-panel/src/actions.js
const { Menu, Notice } = require("obsidian");
const { headers, run } = require("../../../shared/util");
const { STATUSES } = require("./patterns");
const { owner, updateStatus } = require("./notes");
const { addDoc, addFile } = require("./support");
const Prompt = require("./modals");
function menu(p, f, event) {
  const m = new Menu();
  for (const label of STATUSES)
    m.addItem((i) =>
      i.setTitle(label).onClick(() => run(() => updateStatus(p.app, f, label))),
    );
  if (event) m.showAtMouseEvent(event);
  else
    m.showAtPosition({ x: window.innerWidth / 2, y: window.innerHeight / 3 });
}
function actions(p) {
  const o = (f) => owner(f, p.settings);
  const defs = [
    [
      "circle-dot",
      "Change ticket status",
      (f) => o(f)?.main && o(f).type === "tickets",
      (f) => menu(p, f),
    ],
    [
      "file-plus",
      "New support document for current ticket",
      (f) => o(f)?.main,
      (f) =>
        new Prompt(p.app, "New support document", false, (title) =>
          addDoc(p, f, title),
        ).open(),
    ],
    [
      "braces",
      "New support file (JSON/YAML/TXT) for current ticket or support document",
      (f) => !!o(f),
      (f) =>
        new Prompt(p.app, "New support file", true, (name, body) =>
          addFile(p, f, name, body),
        ).open(),
    ],
  ];
  p.refreshHeaders = headers(p, defs);
  defs.forEach(([, name, check, fn], i) =>
    p.addCommand({
      id: ["change-ticket-status", "new-support-document", "new-support-file"][
        i
      ],
      name,
      callback: () =>
        run(() => {
          const f = p.app.workspace.getActiveFile();
          if (!check(f)) return new Notice("Open a compatible note first");
          return fn(f);
        }),
    }),
  );
  p.registerEvent(
    p.app.workspace.on("file-menu", (m, f) => {
      for (const [icon, name, check, fn] of defs)
        if (check(f))
          m.addItem((i) =>
            i
              .setTitle(name)
              .setIcon(icon)
              .onClick(() => run(() => fn(f))),
          );
    }),
  );
}
module.exports = { actions, menu };
