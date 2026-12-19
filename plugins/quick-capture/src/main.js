// With-Obsidian | plugins/quick-capture/src/main.js
const { renderDailyTemplate, coreDaily } = require("../../../shared/daily");
const { moment, Notice } = require("obsidian");
const { BasePlugin } = require("../../../shared/base");
const {
  today,
  cleanFolder,
  safeName,
  join,
  create,
  openNote,
  wiki,
} = require("../../../shared/util");
const { block, change } = require("../../../shared/block");
const FORMS = require("./forms");
const CaptureModal = require("./modal");
const DEFAULTS = {
  dailyFolder: "Notes",
  ticketsFolder: "Tickets",
  jiraBase: "https://jira.example.com/browse/",
  termsFolder: "Term",
  meetingsFolder: "Meetings",
  meetingTemplate: "Metadata/Meeting Template.md",
  termLogDaily: false,
  lastTermCategory: "",
};
const val = (s) => (s ? JSON.stringify(s) : "");
module.exports = class QuickCapturePlugin extends BasePlugin {
  async onload() {
    await this.loadSettings(DEFAULTS, {
      lastTermCategory: false,
      termLogDaily: "Log new terms in daily note",
      jiraBase: "Jira base URL",
    });
    this.addRibbonIcon("zap", "Quick capture", () =>
      new CaptureModal(this).open(),
    );
    this.addCommand({
      id: "quick-capture",
      name: "Quick capture",
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "G" }],
      callback: () => new CaptureModal(this).open(),
    });
    for (const [type, f] of Object.entries(FORMS))
      this.addCommand({
        id: "capture-" + type,
        name: "Capture " + type,
        hotkeys: [{ modifiers: ["Mod", "Alt"], key: f.hotkey }],
        callback: () => new CaptureModal(this, type).open(),
      });
    for (const ev of ["create", "rename", "delete"])
      this.listen(this.app.vault, ev, (f, old) => {
        if (!this.ready) return;
        for (const path of [old, f.path]) {
          const date = this.meetingDate(path);
          if (date) this.later(date, 300, () => this.syncMeetings(date));
        }
      });
    this.app.workspace.onLayoutReady(() => (this.ready = true));
  }
  async ticket(d) {
    const name = safeName((d.key || "").toUpperCase());
    const path = join(
      cleanFolder(this.settings.ticketsFolder),
      name,
      name + ".md",
    );
    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing) return openNote(this.app, existing);
    const jira = d.jira || this.settings.jiraBase + name;
    const body = [
      "---",
      "Title: " + val(d.title),
      "Jira: " + val(jira),
      "Status: Working",
      "---",
      "",
    ].join("\n");
    return openNote(this.app, await create(this.app, path, body));
  }
  async dailyFor(date) {
    const path = join(cleanFolder(this.settings.dailyFolder), date + ".md");
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file) return file;
    const cfg = coreDaily(this.app);
    cfg.template = cfg.template || "Metadata/Notes Template.md";
    return create(
      this.app,
      path,
      await renderDailyTemplate(
        this.app,
        cfg,
        moment(date, "YYYY-MM-DD", true),
        date,
      ),
    );
  }
  async note(d) {
    if (!d.text?.trim()) throw Error("Enter a note");
    const f = await this.dailyFor(today());
    await this.app.vault.process(
      f,
      (s) => s + (s && !s.endsWith("\n") ? "\n" : "") + d.text + "\n",
    );
    new Notice("Added to " + f.basename);
  }
  async meeting(d) {
    const topic = safeName(d.topic || "");
    if (!d.date || !moment(d.date, "YYYY-MM-DD", true).isValid())
      throw Error("Invalid date");
    const path = join(
      cleanFolder(this.settings.meetingsFolder),
      d.date + " " + topic + ".md",
    );
    let file = this.app.vault.getAbstractFileByPath(path);
    if (!file)
      file = await create(
        this.app,
        path,
        await renderDailyTemplate(
          this.app,
          { template: this.settings.meetingTemplate },
          moment(d.date, "YYYY-MM-DD"),
          topic,
        ),
      );
    await this.syncMeetings(d.date);
    await openNote(this.app, file);
  }
  meetingDate(path) {
    if (!path) return null;
    const prefix = cleanFolder(this.settings.meetingsFolder) + "/";
    if (!path.startsWith(prefix)) return null;
    const date = path
      .slice(prefix.length)
      .match(/^(\d{4}-\d\d-\d\d) [^/]+\.md$/)?.[1];
    return date && moment(date, "YYYY-MM-DD", true).isValid() ? date : null;
  }
  async syncMeetings(date) {
    const v = this.app.vault;
    const files = v
      .getMarkdownFiles()
      .filter((f) => this.meetingDate(f.path) === date)
      .sort((a, b) => a.path.localeCompare(b.path));
    const f = files.length
      ? await this.dailyFor(date)
      : v.getAbstractFileByPath(join(this.settings.dailyFolder, date + ".md"));
    if (!f) return;
    const body = files.length
      ? "### Meetings\n" +
        files.map((m) => "- " + wiki(m, m.basename.slice(11))).join("\n")
      : "";
    await change(v, f, (s) => block(s, "meetings-auto", body, "meeting"));
  }
  termsRoot() {
    return cleanFolder(this.settings.termsFolder) || DEFAULTS.termsFolder;
  }
  termCategories() {
    const root = this.termsRoot() + "/";
    return [
      ...new Set(
        this.app.vault
          .getAllLoadedFiles()
          .filter((f) => f.children && f.path.startsWith(root))
          .map((f) => f.path.slice(root.length)),
      ),
    ].sort();
  }
  async term(d) {
    const name = safeName(d.term || "");
    const root = this.termsRoot();
    const old = this.app.vault
      .getMarkdownFiles()
      .find(
        (f) =>
          f.path.startsWith(root + "/") &&
          f.basename.toLowerCase() === name.toLowerCase(),
      );
    if (old) return openNote(this.app, old);
    const category = cleanFolder(d.category);
    const lines = [
      "---",
      "Full Term: " + val(d.full),
      "Meaning: " + val(d.meaning),
    ];
    if (d.unsure) lines.push("Verified: false");
    lines.push("---");
    if (!d.full || !d.meaning) lines.push("- [ ] Fill this");
    if (d.related) lines.push("This is related " + d.related);
    const file = await create(
      this.app,
      join(root, category, name + ".md"),
      lines.join("\n") + "\n",
    );
    if (category !== this.settings.lastTermCategory) {
      this.settings.lastTermCategory = category;
      await this.saveData(this.settings);
    }
    if (this.settings.termLogDaily)
      await this.note({ text: "- New term: [[" + file.basename + "]]" });
    new Notice("Term " + name + " added");
  }
};
