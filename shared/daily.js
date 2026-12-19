// With-Obsidian | shared/daily.js
const { moment } = require("obsidian");
const { cleanFolder } = require("./util");
async function renderDailyTemplate(app, cfg, d, title) {
  let path = cleanFolder(cfg.template);
  if (!path) return "";
  if (!path.endsWith(".md")) path += ".md";
  const f = app.vault.getAbstractFileByPath(path);
  if (!f) return "";
  return (await app.vault.read(f)).replace(
    /\{\{(title|date|time)(?::([^}]+))?\}\}/gi,
    (_, key, fmt) => {
      switch (key.toLowerCase()) {
        case "title":
          return title;
        case "date":
          return d.format(fmt || "YYYY-MM-DD");
        default:
          return moment().format(fmt || "HH:mm");
      }
    },
  );
}
function coreDaily(app) {
  const cfg =
    app.internalPlugins?.plugins?.["daily-notes"]?.instance?.options || {};
  return {
    folder: cleanFolder(cfg.folder),
    format: cfg.format || "YYYY-MM-DD",
    template: cfg.template || "",
  };
}
module.exports = { renderDailyTemplate, coreDaily };
