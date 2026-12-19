// With-Obsidian | plugins/todo-panel/src/view.js
const { ItemView, MarkdownRenderer, Component } = require("obsidian");
const { openNote, run } = require("../../../shared/util");
const { VIEW_TYPE } = require("./patterns");
const { menu } = require("./actions");
const { updateStatus } = require("./notes");
class TodoView extends ItemView {
  constructor(leaf, p) {
    super(leaf);
    this.p = p;
    this.kept = new Set();
  }
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return "Todo Panel";
  }
  getIcon() {
    return "check-square";
  }
  async onOpen() {
    const el = this.contentEl;
    el.empty();
    el.addClass("tp-panel");
    this.search = el.createEl("input", {
      type: "search",
      placeholder: "Filter tasks and notes",
    });
    this.search.oninput = () => this.render();
    el.createEl("button", { text: "Rescan" }).onclick = () =>
      run(() => {
        this.kept.clear();
        return this.p.fullScan();
      });
    this.list = el.createDiv();
    this.render();
  }
  render() {
    if (!this.list) return;
    if (this.child) this.removeChild(this.child);
    this.child = this.addChild(new Component());
    const expanded = this.list.querySelector("details")?.open;
    this.list.empty();
    const q = this.search.value.toLowerCase();
    const groups = this.p
      .grouped()
      .filter((r) => !["Watching", "Completed", "Aborted"].includes(r.status));
    const details = this.list.createEl("details");
    details.open = !!expanded;
    const summary = details.createEl("summary");
    let n = 0;
    for (const r of groups) {
      const title = r.file.basename + (r.fm.Title ? " · " + r.fm.Title : "");
      const blocked =
        r.ticket && r.status === "Blocked" && this.p.settings.showTickets;
      const show =
        r.ticket &&
        this.p.settings.showTickets &&
        ["Working", "Follow Up", "Blocked"].includes(r.status);
      const hit =
        title.toLowerCase().includes(q) ||
        r.docs.some((d) => d.basename.toLowerCase().includes(q));
      const tasks = r.tasks.filter(
        (t) =>
          (!t.done || this.kept.has(t.file.path + ":" + t.line)) &&
          (hit ||
            t.text.toLowerCase().includes(q) ||
            t.file.basename.toLowerCase().includes(q)),
      );
      for (const revisit of [false, true]) {
        const rows = blocked ? [] : tasks.filter((t) => t.revisit === revisit);
        if (!rows.length && (revisit || !show || !hit)) continue;
        if (revisit) n += rows.length;
        const box = document.createElement("section");
        if (revisit) details.appendChild(box);
        else this.list.insertBefore(box, details);
        const head = box.createDiv({ cls: "tp-head" });
        if (show && !revisit) {
          const cb = head.createEl("input", { type: "checkbox" });
          cb.onchange = () =>
            run(() => updateStatus(this.app, r.file, "Completed"));
          const dot = head.createSpan({ text: "●", cls: "tp-dot" });
          dot.title = r.status;
          dot.style.color = {
            Working: "var(--color-green)",
            "Follow Up": "var(--color-yellow)",
            Blocked: "var(--color-red)",
          }[r.status];
          dot.onclick = (e) => menu(this.p, r.file, e);
        }
        head.createSpan({
          text: blocked ? r.file.basename : title,
          cls: "tp-link",
        }).onclick = () => openNote(this.app, r.file);
        if (show && /^https?:\/\//i.test(r.fm.Jira))
          head.createEl("a", {
            text: "Jira",
            href: r.fm.Jira,
            attr: { target: "_blank", rel: "noopener" },
          });
        if (!blocked && !revisit && r.docs.length) {
          const chips = box.createDiv();
          const draw = (expanded) => {
            chips.empty();
            for (const d of r.docs.slice(
              0,
              expanded || r.docs.length <= 4 ? undefined : 3,
            ))
              chips.createSpan({
                cls: "tp-chip",
                text: d.basename.slice(r.file.basename.length + 3),
              }).onclick = () => openNote(this.app, d);
            if (!expanded && r.docs.length > 4)
              chips.createSpan({
                text: "+" + (r.docs.length - 3),
                cls: "tp-chip",
              }).onclick = () => draw(true);
          };
          draw(false);
        }
        let prev = r.file;
        for (const t of rows) {
          if (prev !== t.file) {
            box.createDiv({ text: t.file.basename, cls: "tp-link" }).onclick =
              () => openNote(this.app, t.file);
            prev = t.file;
          }
          const row = box.createDiv({ cls: "tp-row" });
          const cb = row.createEl("input", { type: "checkbox" });
          cb.checked = t.done;
          row.toggleClass("tp-done", t.done);
          const body = row.createDiv({ cls: "tp-text" });
          MarkdownRenderer.render(
            this.app,
            t.text,
            body,
            t.file.path,
            this.child,
          );
          body.onclick = (e) => {
            const a = e.target.closest("a");
            if (!a) return openNote(this.app, t.file, t.line);
            if (a.matches(".internal-link")) {
              e.preventDefault();
              e.stopPropagation();
              this.app.workspace.openLinkText(
                a.dataset.href || a.getAttribute("href"),
                t.file.path,
              );
            }
          };
          cb.onchange = () =>
            run(async () => {
              const key = t.file.path + ":" + t.line;
              if (cb.checked) this.kept.add(key);
              else this.kept.delete(key);
              try {
                await this.p.toggleTask(t, cb.checked);
              } finally {
                this.render();
              }
            });
        }
      }
    }
    summary.setText("Revisit (" + n + ")");
    details.hidden = !n;
    if (this.list.childElementCount === 1 && !n)
      this.list.createEl("p", { text: "No open tasks" });
  }
}
module.exports = { TodoView };
