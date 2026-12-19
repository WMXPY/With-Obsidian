// With-Obsidian | plugins/todo-panel/src/main.js
const { Notice } = require("obsidian");
const { BasePlugin } = require("../../../shared/base");
const { activateView, run, dir, today } = require("../../../shared/util");
const { VIEW_TYPE, DEFAULTS, STATUSES } = require("./patterns");
const { owner, status, daily } = require("./notes");
const { scan, transitions, patch } = require("./tasks");
const { docs, queue, syncDir } = require("./support");
const { actions } = require("./actions");
const { standup } = require("./standup");
const { registerUpdates } = require("./updates");
const { TodoView } = require("./view");
module.exports = class TodoPanelPlugin extends BasePlugin {
  async onload() {
    await this.loadSettings(DEFAULTS, {
      pendingFolder: false,
      excludeFolders: "Excluded folders (comma separated)",
      showTickets: "Show open tickets",
      autoStandup: "Auto standup on new daily note",
    });
    this.index = new Map();
    this.register(() =>
      document
        .querySelectorAll(".tp-support-folder")
        .forEach((el) => el.classList.remove("tp-support-folder")),
    );
    this.registerEvent(
      this.app.workspace.on("layout-change", () => this.markDataFolders()),
    );
    this.app.workspace.onLayoutReady(() => this.markDataFolders());
    this.registerView(VIEW_TYPE, (leaf) => new TodoView(leaf, this));
    this.addRibbonIcon("check-square", "Open Todo Panel", () =>
      activateView(this.app, VIEW_TYPE),
    );
    for (const [id, name, fn] of [
      [
        "open-todo-panel",
        "Open todo panel",
        () => activateView(this.app, VIEW_TYPE),
      ],
      ["rebuild-todo-index", "Rebuild todo index", () => this.fullScan()],
      [
        "refresh-support-links",
        "Refresh support document links in all tickets",
        () => this.syncAll(),
      ],
      [
        "generate-standup",
        "Generate standup in current note",
        async () => {
          const f = this.app.workspace.getActiveFile();
          await this.fullScan();
          await standup(this, f, true);
          new Notice("Todo Panel: standup generated.");
        },
      ],
    ])
      this.addCommand({ id, name, callback: () => run(fn) });
    registerUpdates(this);
    actions(this);
    const v = this.app.vault;
    this.listen(this.app.metadataCache, "changed", (f, data, cache) =>
      this.changed(f, data, cache),
    );
    for (const event of ["create", "rename", "delete"])
      this.listen(v, event, async (f, old) => {
        if (!this.ready) return;
        if (old) {
          this.index.delete(old);
          queue(this, old);
        }
        if (event === "delete") this.index.delete(f.path);
        else if (f.extension === "md") {
          await this.readOne(f);
          if (
            event === "create" &&
            this.settings.autoStandup &&
            daily(f, this.settings)
          )
            this.later("daily:" + f.path, 1200, () => standup(this, f, false));
        }
        queue(this, f.path);
        this.refresh();
        this.refreshHeaders();
        this.markDataFolders();
      });
    this.app.workspace.onLayoutReady(() =>
      run(async () => {
        await this.fullScan();
        this.ready = true;
        await this.syncAll();
      }),
    );
  }
  markDataFolders() {
    this.later("folders", 250, () => {
      const roots = ["ticketsFolder", "servicesFolder", "projectsFolder"].map(
        (k) => this.settings[k],
      );
      for (const el of document.querySelectorAll(
        '.nav-folder-title[data-path$="/data"],.nav-folder-title.tp-support-folder',
      )) {
        const folder = dir(el.dataset.path || "");
        const name = folder.split("/").pop();
        const owned =
          roots.includes(dir(folder)) &&
          this.app.vault.getAbstractFileByPath(folder + "/" + name + ".md");
        el.classList.toggle(
          "tp-support-folder",
          !!owned && el.dataset.path === folder + "/data",
        );
      }
    });
  }
  settingsChanged() {
    this.refreshHeaders();
    this.markDataFolders();
    return this.fullScan();
  }
  refresh() {
    this.later("render", 100, () =>
      this.app.workspace
        .getLeavesOfType(VIEW_TYPE)
        .forEach((l) => l.view.render?.()),
    );
  }
  excluded(f) {
    return this.settings.excludeFolders
      .split(/[,\n]/)
      .map((x) => x.trim().replace(/\/+$/, ""))
      .some((x) => x && f.path.startsWith(x + "/"));
  }
  record(f, data, cache) {
    if (this.excluded(f)) {
      this.index.delete(f.path);
      return;
    }
    const info = owner(f, this.settings);
    const fm = cache?.frontmatter || {};
    const ticket = info?.main && info.type === "tickets";
    const r = {
      file: f,
      info,
      ticket,
      fm,
      status: ticket ? status(fm) : null,
      ...scan(data),
    };
    this.index.set(f.path, r);
    return r;
  }
  async readOne(f) {
    const data = await this.app.vault.cachedRead(f);
    if (this.app.vault.getAbstractFileByPath(f.path) === f)
      return this.record(f, data, this.app.metadataCache.getFileCache(f));
  }
  async fullScan() {
    this.index.clear();
    for (const f of this.app.vault.getMarkdownFiles())
      if (!this.excluded(f)) await this.readOne(f);
    this.refresh();
  }
  async syncAll() {
    for (const r of this.index.values())
      if (r.info?.main) await syncDir(this, r.info.folder);
  }
  async changed(f, data, cache) {
    if (f.extension !== "md") return;
    const old = this.index.get(f.path);
    const row = this.record(f, data, cache);
    this.refresh();
    if (!this.ready || !row || !old) return;
    const edits = transitions(old.tasks, row.tasks);
    if (edits.length)
      await this.app.vault.process(f, (raw) =>
        raw === data ? patch(raw, edits) : raw,
      );
    if (
      row.ticket &&
      old.status !== row.status &&
      row.fm.StatusDate !== today()
    ) {
      await this.app.fileManager.processFrontMatter(f, (fm) => {
        if (status(fm) === row.status) fm.StatusDate = today();
      });
    }
  }
  async toggleTask(t, done) {
    try {
      await this.app.vault.process(t.file, (raw) =>
        patch(raw, [{ ...t, done }]),
      );
    } finally {
      await this.readOne(t.file);
      this.refresh();
    }
  }
  grouped() {
    const result = [];
    for (const r of this.index.values()) {
      if (r.info && !r.info.main && this.index.has(r.info.path)) continue;
      const children = r.info?.main ? docs(this, r.file) : [];
      const members = [
        r,
        ...children.map((f) => this.index.get(f.path)).filter(Boolean),
      ];
      const tasks = members.flatMap((m) =>
        m.tasks.map((t) => ({ ...t, file: m.file })),
      );
      if (!tasks.length && !r.ticket) continue;
      result.push({ ...r, docs: children, tasks });
    }
    const rank = (r) => (r.ticket ? STATUSES.indexOf(r.status) : 2);
    return result.sort(
      (a, b) => rank(a) - rank(b) || b.file.stat.mtime - a.file.stat.mtime,
    );
  }
};
