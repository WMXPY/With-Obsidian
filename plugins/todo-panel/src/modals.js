// With-Obsidian | plugins/todo-panel/src/modals.js
const { Modal, Notice } = require("obsidian");
module.exports = class Prompt extends Modal {
  constructor(app, title, file, fn) {
    super(app);
    this.title = title;
    this.file = file;
    this.fn = fn;
  }
  onOpen() {
    this.titleEl.setText(this.title);
    const name = this.contentEl.createEl("input", {
      placeholder: this.file ? "Name.json / .yaml / .txt" : "Title",
    });
    name.style.width = "100%";
    const raw = this.file
      ? this.contentEl.createEl("textarea", { placeholder: "Optional content" })
      : null;
    if (raw) raw.style.cssText = "width:100%;min-height:12em;margin:10px 0";
    const b = this.contentEl.createEl("button", {
      text: "Create",
      cls: "mod-cta",
    });
    b.onclick = async () => {
      b.disabled = true;
      try {
        await this.fn(name.value, raw?.value || "");
        this.close();
      } catch (e) {
        new Notice(e.message);
      } finally {
        b.disabled = false;
      }
    };
    name.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) b.click();
    };
    name.focus();
  }
  onClose() {
    this.contentEl.empty();
  }
};
