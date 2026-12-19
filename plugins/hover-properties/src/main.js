// With-Obsidian | plugins/hover-properties/src/main.js
const { Plugin, MarkdownView, getLinkpath } = require("obsidian");
const LINK_SELECTOR = "a.internal-link, .cm-hmd-internal-link";
module.exports = class HoverPropertiesPlugin extends Plugin {
  onload() {
    this.registerDomEvent(document, "mouseover", (e) => {
      const el = e.target.closest?.(LINK_SELECTOR);
      if (el && el === this.current) return;
      this.hide();
      if (!el || e.ctrlKey || e.metaKey) return;
      this.current = el;
      const { clientX: x, clientY: y } = e;
      this.timer = window.setTimeout(() => {
        const file = this.resolve(el);
        if (file) this.show(file, x, y);
      }, 250);
    });
    this.registerDomEvent(document, "mouseout", (e) => {
      if (this.current && !this.current.contains(e.relatedTarget)) this.hide();
    });
    this.registerDomEvent(document, "keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.key === "Escape") this.hide();
    });
    this.registerDomEvent(document, "scroll", () => this.hide(), true);
    this.register(() => this.hide());
  }
  hide() {
    window.clearTimeout(this.timer);
    this.tip?.remove();
    this.current = this.tip = null;
  }
  resolve(el) {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const sourcePath = view?.file?.path ?? "";
    const linktext = el.matches("a.internal-link")
      ? el.getAttribute("data-href") || el.getAttribute("href")
      : this.linkAtDom(view, el);
    return linktext
      ? this.app.metadataCache.getFirstLinkpathDest(
          getLinkpath(linktext),
          sourcePath,
        )
      : null;
  }
  linkAtDom(view, el) {
    if (!view?.file) return null;
    try {
      const pos = view.editor.cm.posAtDOM(el);
      const links = this.app.metadataCache.getFileCache(view.file)?.links ?? [];
      return (
        links.find(
          (l) => pos >= l.position.start.offset && pos <= l.position.end.offset,
        )?.link ?? null
      );
    } catch {
      return null;
    }
  }
  show(file, x, y) {
    const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
    const keys = fm ? Object.keys(fm).filter((k) => k !== "position") : [];
    if (!keys.length) return;
    const tip = (this.tip = document.body.createDiv({
      cls: "hover-props-tip",
    }));
    tip.createDiv({ cls: "hover-props-title", text: file.basename });
    const table = tip.createEl("table", { cls: "hover-props-table" });
    const display = (v) =>
      typeof v === "object" ? JSON.stringify(v) : String(v);
    for (const k of keys) {
      const tr = table.createEl("tr");
      tr.createEl("td", { cls: "hover-props-key", text: k });
      const td = tr.createEl("td", { cls: "hover-props-val" });
      const v = fm[k];
      if (Array.isArray(v))
        v.forEach((item) =>
          td.createSpan({ cls: "hover-props-chip", text: display(item) }),
        );
      else td.setText(display(v));
    }
    tip.style.left =
      Math.max(6, Math.min(x + 14, window.innerWidth - tip.offsetWidth - 8)) +
      "px";
    tip.style.top =
      Math.max(6, Math.min(y + 16, window.innerHeight - tip.offsetHeight - 8)) +
      "px";
  }
};
