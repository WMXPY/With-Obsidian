// With-Obsidian | plugins/todo-panel/src/support.js
const { owner } = require("./notes");
const { block, change } = require("../../../shared/block");
const {
  wiki,
  dir,
  create,
  safeName,
  openNote,
} = require("../../../shared/util");
const { formatFile } = require("./formats");
const byName = (a, b) =>
  a.path.localeCompare(b.path, undefined, { numeric: true });
function docs(p, f) {
  const o = owner(f, p.settings);
  if (!o?.main) return [];
  return (f.parent?.children || [])
    .filter(
      (d) => d.extension === "md" && d.basename.startsWith(o.name + " - "),
    )
    .sort(byName);
}
function dataDir(o) {
  return o.folder + "/data" + (o.main ? "" : "/" + o.title);
}
function list(title, links) {
  return links.length
    ? "**" + title + "**\n" + links.map((l) => "- " + l).join("\n")
    : "";
}
async function sync(p, f) {
  const v = p.app.vault,
    o = owner(f, p.settings);
  if (!o || !v.getAbstractFileByPath(o.path)) return;
  const folder = dataDir(o);
  const files = (await v.adapter.exists(folder))
    ? (await v.adapter.list(folder)).files
        .filter((x) => /\.(json|ya?ml|txt)$/i.test(x))
        .sort()
    : [];
  const links = files.map(
    (path) => "[[" + path + "|" + path.split("/").pop() + "]]",
  );
  const children = docs(p, f).map((d) => wiki(d, owner(d, p.settings).title));
  await change(v, f, (raw) => {
    if (o.main)
      raw = block(raw, "support-docs", list("Support documents", children));
    return block(raw, "support-json", list("Support files", links), "support");
  });
}
async function syncDir(p, folder) {
  const key = folder.split("/").pop();
  const f = p.app.vault.getAbstractFileByPath(folder + "/" + key + ".md");
  if (!f || !owner(f, p.settings)?.main) return;
  await sync(p, f);
  for (const d of docs(p, f)) await sync(p, d);
}
async function addDoc(p, f, title) {
  const o = owner(f, p.settings);
  if (!o?.main) throw Error("Open a ticket, service or project");
  const name = o.name + " - " + safeName(title);
  const type = { tickets: "Ticket", services: "Service", projects: "Project" }[
    o.type
  ];
  const child = await create(
    p.app,
    o.folder + "/" + name + ".md",
    type + ": [[" + o.name + "]]\n\n",
  );
  await sync(p, f);
  await openNote(p.app, child);
}
async function addFile(p, f, name, raw) {
  const o = owner(f, p.settings);
  if (!o || !p.app.vault.getAbstractFileByPath(o.path))
    throw Error("Open a main note or support document");
  const data = formatFile(safeName(name), raw);
  await create(p.app, dataDir(o) + "/" + data.name, data.body);
  await sync(p, f);
}
function queue(p, path) {
  if (!path) return;
  const folder = path.includes("/data/") ? path.split("/data/")[0] : dir(path);
  if (
    ![
      p.settings.ticketsFolder,
      p.settings.servicesFolder,
      p.settings.projectsFolder,
    ].includes(dir(folder))
  )
    return;
  p.later("docs:" + folder, 300, () => syncDir(p, folder));
}
module.exports = { docs, sync, syncDir, addDoc, addFile, queue };
