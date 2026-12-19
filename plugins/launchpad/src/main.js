// With-Obsidian | plugins/launchpad/src/main.js
const { ItemView, SuggestModal, Notice } = require("obsidian");
const { BasePlugin } = require("../../../shared/base");
const { activateView, cleanFolder, run } = require("../../../shared/util");
const { parseLaunchpad } = require("./parser");
const VIEW_TYPE = "launchpad-view";
const DEFAULTS = { sourcePath: "Launchpad.md" };
class LaunchpadSearch extends SuggestModal {
  constructor(plugin, items) {
    super(plugin.app);
    this.plugin = plugin;
    this.items = items;
    this.setPlaceholder("Search launchpad...");
  }
  getSuggestions(query) {
    const q = query.toLowerCase();
    return this.items.filter((i) =>
      (i.title + " " + i.group + " " + i.desc).toLowerCase().includes(q),
    );
  }
  renderSuggestion(i, el) {
    el.createDiv({ text: i.title });
    el.createEl("small", { text: i.group + " · " + i.desc });
  }
  onChooseSuggestion(i) {
    this.plugin.openItem(i);
  }
}
class LaunchpadView extends ItemView {
  constructor(leaf, p) {
    super(leaf);
    this.plugin = p;
  }
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return "Launchpad";
  }
  getIcon() {
    return "layout-grid";
  }
  async onOpen() {
    await this.render();
  }
  async render() {
    const { groups, cols } = await this.plugin.read();
    const el = this.contentEl;
    el.empty();
    if (!groups.length)
      el.createEl("p", {
        text:
          "No links found in " +
          this.plugin.settings.sourcePath +
          ". Check the source note setting.",
      });
    for (const g of groups) this.renderGroup(el, g, cols);
  }
  renderGroup(el, g, cols) {
    el.createEl("h3", {
      text: (g.pinned ? "📌 " : "") + g.name,
      cls: "launchpad-group",
    });
    const grid = el.createDiv({ cls: "launchpad-grid" });
    grid.style.setProperty("--lp-cols", String(cols));
    for (const item of g.items) {
      const tile = grid.createDiv({ cls: "launchpad-tile" });
      tile.setAttr("tabindex", "0");
      tile.setAttr("role", "button");
      if (item.desc) tile.setAttr("title", item.desc);
      tile.createDiv({
        cls: "launchpad-icon",
        text: item.icon || (item.internal ? "📄" : "🔗"),
      });
      tile.createDiv({ cls: "launchpad-title", text: item.title });
      if (item.desc) tile.createDiv({ cls: "launchpad-desc", text: item.desc });
      const go = () => this.plugin.openItem(item);
      tile.onclick = go;
      tile.onkeydown = (e) => {
        if (e.key === "Enter") go();
      };
    }
  }
}
module.exports = class LaunchpadPlugin extends BasePlugin {
  async onload() {
    await this.loadSettings(DEFAULTS, { sourcePath: "Source note" });
    this.registerView(VIEW_TYPE, (leaf) => new LaunchpadView(leaf, this));
    this.addRibbonIcon("layout-grid", "Open Launchpad", () =>
      this.activateView(),
    );
    this.addCommand({
      id: "open-launchpad",
      name: "Open launchpad",
      callback: () => this.activateView(),
    });
    this.addCommand({
      id: "search-launchpad",
      name: "Search launchpad",
      callback: () => run(() => this.openSearch()),
    });
    for (const event of ["modify", "create", "rename", "delete"])
      this.listen(this.app.vault, event, (f, old) => {
        if ([old, f.path].includes(this.settings.sourcePath))
          this.settingsChanged();
      });
  }
  settingsChanged() {
    this.app.workspace
      .getLeavesOfType(VIEW_TYPE)
      .forEach((l) => run(() => l.view.render?.()));
  }
  activateView() {
    return activateView(this.app, VIEW_TYPE);
  }
  async read() {
    const f = this.app.vault.getAbstractFileByPath(
      cleanFolder(this.settings.sourcePath),
    );
    if (!f || f.extension !== "md") return { groups: [], cols: 4 };
    const text = await this.app.vault.cachedRead(f);
    const cols =
      Number(
        text.match(/^---\r?\n(?:(?!---)[^\n]*\n)*?columns:\s*(\d+)\s*$/m)?.[1],
      ) || 4;
    return { groups: parseLaunchpad(text), cols: Math.min(12, cols) };
  }
  async openSearch() {
    const { groups } = await this.read();
    if (!groups.length) return new Notice("No links found");
    new LaunchpadSearch(
      this,
      groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.name }))),
    ).open();
  }
  openItem(item) {
    if (item.internal)
      return this.app.workspace.openLinkText(
        item.url,
        this.settings.sourcePath,
      );
    window.open(item.url, "_blank", "noopener,noreferrer");
  }
};
