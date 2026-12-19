// With-Obsidian | shared/base.js
const { Plugin, PluginSettingTab, Setting } = require("obsidian");
const { cleanFolder, run } = require("./util");
class BasePlugin extends Plugin {
  async loadSettings(defaults, labels = {}) {
    this.settings = { ...defaults, ...(await this.loadData()) };
    this.addSettingTab(new SchemaSettingTab(this.app, this, labels));
  }
  listen(source, event, fn) {
    this.registerEvent(source.on(event, (...args) => run(() => fn(...args))));
  }
  later(key, ms, fn) {
    if (!this.timers) {
      this.timers = new Map();
      this.register(() => this.timers.forEach(clearTimeout));
    }
    clearTimeout(this.timers.get(key));
    this.timers.set(
      key,
      setTimeout(() => {
        this.timers.delete(key);
        run(fn);
      }, ms),
    );
  }
}
class SchemaSettingTab extends PluginSettingTab {
  constructor(app, p, labels) {
    super(app, p);
    this.p = p;
    this.labels = labels;
  }
  display() {
    this.containerEl.empty();
    for (const [key, value] of Object.entries(this.p.settings)) {
      if (this.labels[key] === false) continue;
      const s = new Setting(this.containerEl).setName(
        this.labels[key] || key.replace(/[A-Z]/g, (x) => " " + x.toLowerCase()),
      );
      const save = (v) =>
        run(async () => {
          if (typeof v === "string") {
            v = v.trim();
            if (/Folder$|Path$|Template$/.test(key)) cleanFolder(v);
          }
          this.p.settings[key] = v;
          await this.p.saveData(this.p.settings);
          await this.p.settingsChanged?.();
        });
      if (typeof value === "boolean")
        s.addToggle((c) => c.setValue(value).onChange(save));
      else
        s.addText((c) => {
          c.setValue(String(value));
          c.inputEl.onchange = () => save(c.getValue());
        });
    }
  }
}
module.exports = { BasePlugin, SchemaSettingTab };
