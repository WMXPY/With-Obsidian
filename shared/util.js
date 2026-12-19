// With-Obsidian | shared/util.js
const { Notice, MarkdownView } = require("obsidian");
const pad = (n) => String(n).padStart(2, "0");
const dateStr = (d = new Date()) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => dateStr();
function dateAt(str, days = 0) {
  const d = new Date(str + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d;
}
function cleanFolder(s) {
  const v = String(s || "")
    .trim()
    .replace(/^\/+|\/+$/g, "");
  if (
    v &&
    v.split("/").some((x) => !x || x.startsWith(".") || /[\\:*?"<>|]/.test(x))
  )
    throw Error("Invalid vault path: " + v);
  return v;
}
function safeName(s, max = 120) {
  const v = String(s || "")
    .replace(/[\\/:*?"<>|#^[\]\r\n]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .replace(/[. ]+$/, "");
  if (!v || v.startsWith(".")) throw Error("Enter a valid name");
  return v;
}
const join = (...parts) => parts.filter(Boolean).join("/");
const dir = (p) => p.substring(0, p.lastIndexOf("/"));
const wiki = (file, label) =>
  "[[" + file.path.replace(/\.md$/, "") + (label ? "|" + label : "") + "]]";
async function ensureDir(app, folder) {
  let p = "";
  for (const seg of cleanFolder(folder).split("/").filter(Boolean)) {
    p = join(p, seg);
    if (!app.vault.getAbstractFileByPath(p))
      try {
        await app.vault.createFolder(p);
      } catch (e) {
        if (!app.vault.getAbstractFileByPath(p)?.children) throw e;
      }
  }
}
async function create(app, path, body) {
  await ensureDir(app, dir(path));
  if (app.vault.getAbstractFileByPath(path))
    throw Error("Already exists: " + path);
  return app.vault.create(path, body);
}
async function openNote(app, f, line) {
  if (!f) return;
  await app.workspace
    .getLeaf(false)
    .openFile(f, line == null ? {} : { eState: { line } });
}
async function activateView(app, type) {
  const w = app.workspace;
  let leaf = w.getLeavesOfType(type)[0];
  if (!leaf) {
    leaf = w.getRightLeaf(false);
    if (!leaf) throw Error("No sidebar available");
    await leaf.setViewState({ type, active: true });
  }
  await w.revealLeaf(leaf);
}
function run(fn) {
  return Promise.resolve()
    .then(fn)
    .catch((e) => {
      console.error(e);
      new Notice(e.message || String(e));
    });
}
function headers(plugin, actions) {
  const w = plugin.app.workspace,
    buttons = new Map();
  function sync() {
    const active = new Set();
    for (const leaf of w.getLeavesOfType("markdown")) {
      const v = leaf.view;
      if (!(v instanceof MarkdownView)) continue;
      active.add(v);
      if (!buttons.has(v))
        buttons.set(
          v,
          actions.map(([icon, title, show, fn]) =>
            v.addAction(icon, title, () => run(() => fn(v.file, v))),
          ),
        );
      buttons
        .get(v)
        .forEach(
          (el, i) =>
            (el.style.display = v.file && actions[i][2](v.file) ? "" : "none"),
        );
    }
    for (const [v, els] of buttons)
      if (!active.has(v)) {
        els.forEach((el) => el.remove());
        buttons.delete(v);
      }
  }
  for (const ev of ["layout-change", "file-open", "active-leaf-change"])
    plugin.registerEvent(w.on(ev, sync));
  w.onLayoutReady(sync);
  plugin.register(() => {
    for (const els of buttons.values()) els.forEach((el) => el.remove());
    buttons.clear();
  });
  return sync;
}
module.exports = {
  dateStr,
  today,
  dateAt,
  cleanFolder,
  safeName,
  dir,
  join,
  wiki,
  ensureDir,
  create,
  openNote,
  activateView,
  headers,
  run,
};
