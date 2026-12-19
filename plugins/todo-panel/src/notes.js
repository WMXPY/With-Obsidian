// With-Obsidian | plugins/todo-panel/src/notes.js
const { dir, cleanFolder, today } = require("../../../shared/util");
const { STATUSES } = require("./patterns");
function owner(f, s) {
  if (!f || f.extension !== "md") return null;
  const folder = dir(f.path),
    parent = dir(folder),
    name = folder.split("/").pop();
  if (!parent || !name) return null;
  const type = ["tickets", "services", "projects"].find(
    (k) => cleanFolder(s[k + "Folder"]) === parent,
  );
  if (!type) return null;
  const main = f.basename === name;
  if (!main && !f.basename.startsWith(name + " - ")) return null;
  return {
    name,
    folder,
    type,
    main,
    path: folder + "/" + name + ".md",
    title: main ? "" : f.basename.slice(name.length + 3),
  };
}
function status(fm) {
  return (
    STATUSES.find(
      (s) => s.toLowerCase() === String(fm.Status || "").toLowerCase(),
    ) || (String(fm.Closed) === "true" ? "Completed" : "Working")
  );
}
async function updateStatus(app, f, label) {
  if (!STATUSES.includes(label)) throw Error("Unknown ticket status");
  await app.fileManager.processFrontMatter(f, (fm) => {
    if (fm.Status === label && fm.StatusDate) return;
    fm.Status = label;
    fm.StatusDate = today();
  });
}
function daily(f, s) {
  return (
    f?.extension === "md" &&
    dir(f.path) === cleanFolder(s.dailyFolder) &&
    /^\d{4}-\d\d-\d\d$/.test(f.basename)
  );
}
module.exports = { owner, status, updateStatus, daily };
