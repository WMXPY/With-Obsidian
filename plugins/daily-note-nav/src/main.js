// With-Obsidian | plugins/daily-note-nav/src/main.js
const { renderDailyTemplate, coreDaily } = require("../../../shared/daily");
const { moment, Notice } = require("obsidian");
const { BasePlugin } = require("../../../shared/base");
const {
  headers,
  openNote,
  create,
  dir,
  join,
  run,
} = require("../../../shared/util");
module.exports = class DailyNoteNav extends BasePlugin {
  async onload() {
    await this.loadSettings(
      { skipToExisting: true },
      { skipToExisting: "Skip to existing notes" },
    );
    const actions = [
      ["chevron-right", "Next daily note", 1, "next"],
      ["calendar-check", "Today's daily note", 0, "today"],
      ["chevron-left", "Previous daily note", -1, "previous"],
    ];
    for (const [, title, n, id] of actions)
      this.addCommand({
        id: n ? id + "-day" : "today",
        name: n ? "Go to " + title.toLowerCase() : "Go to today's daily note",
        callback: () =>
          run(() => this.step(n, this.app.workspace.getActiveFile())),
      });
    headers(
      this,
      actions.map(([icon, title, n]) => [
        icon,
        title,
        (f) => !!this.dateOf(f),
        (f) => this.step(n, f),
      ]),
    );
  }
  dateOf(f, cfg = coreDaily(this.app)) {
    if (!f || f.extension !== "md" || dir(f.path) !== cfg.folder) return null;
    const d = moment(f.basename, cfg.format, true);
    return d.isValid() ? d : null;
  }
  async step(n, f) {
    const cfg = coreDaily(this.app);
    const d = n ? this.dateOf(f, cfg) : moment();
    if (!d) return new Notice("Not a daily note");
    if (n && this.settings.skipToExisting) {
      let best = Infinity,
        target;
      for (const file of this.app.vault.getMarkdownFiles()) {
        const date = this.dateOf(file, cfg);
        if (!date) continue;
        const gap = (date.valueOf() - d.valueOf()) * n;
        if (gap > 0 && gap < best) {
          target = file;
          best = gap;
        }
      }
      return target
        ? openNote(this.app, target)
        : new Notice(n < 0 ? "No earlier daily note" : "No later daily note");
    }
    d.add(n, "days");
    const title = d.format(cfg.format);
    if (/[\\/]/.test(title))
      throw Error("Choose a daily date format without folders");
    const path = join(cfg.folder, title + ".md");
    const file =
      this.app.vault.getAbstractFileByPath(path) ||
      (await create(
        this.app,
        path,
        await renderDailyTemplate(this.app, cfg, d, title),
      ));
    return openNote(this.app, file);
  }
};
