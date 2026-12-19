// With-Obsidian | plugins/quick-capture/src/modal.js
const { Modal, Notice } = require("obsidian");
const { today } = require("../../../shared/util");
const FORMS = require("./forms");
module.exports = class CaptureModal extends Modal {
  constructor(plugin, type = "ticket") {
    super(plugin.app);
    this.plugin = plugin;
    this.type = type;
    this.drafts = {};
  }
  onOpen() {
    this.titleEl.setText("Quick capture");
    const tabs = this.contentEl.createDiv({ cls: "qc-tabs" });
    this.tabs = {};
    for (const [id, form] of Object.entries(FORMS)) {
      const b = tabs.createEl("button", { text: form.label });
      b.onclick = () => this.show(id);
      this.tabs[id] = b;
    }
    this.formEl = this.contentEl.createDiv({ cls: "qc-form" });
    this.show(this.type);
  }
  show(type) {
    const form = this.formEl;
    form.empty();
    for (const [id, b] of Object.entries(this.tabs))
      b.toggleClass("mod-cta", type === id);
    const data = (this.drafts[type] ??= {
      date: today(),
      category: this.plugin.settings.lastTermCategory,
    });
    const inputs = {};
    for (const [key, label, kind = "text"] of FORMS[type].fields) {
      const row = form.createEl("label", { text: label });
      const el = (inputs[key] = row.createEl(
        kind === "textarea" ? "textarea" : "input",
      ));
      if (kind !== "textarea") el.type = kind === "category" ? "text" : kind;
      if (kind === "checkbox") el.checked = !!data[key];
      else el.value = data[key] || "";
      if (kind === "category") {
        const list = row.createEl("datalist");
        list.id = "qc-cats-" + Date.now();
        el.setAttribute("list", list.id);
        for (const value of this.plugin.termCategories())
          list.createEl("option", { attr: { value } });
      }
      el.oninput = () => {
        data[key] = kind === "checkbox" ? el.checked : el.value;
        if (key === "jira") data.edited = true;
        if (key === "key" && !data.edited)
          inputs.jira.value = data.jira =
            this.plugin.settings.jiraBase + el.value.trim().toUpperCase();
      };
    }
    const save = form.createEl("button", { text: "Save", cls: "mod-cta" });
    save.onclick = async () => {
      if (this.busy) return;
      this.busy = save.disabled = true;
      try {
        await this.plugin[type](data);
        this.close();
      } catch (e) {
        new Notice(e.message);
      } finally {
        this.busy = save.disabled = false;
      }
    };
    form.onkeydown = (e) => {
      if (
        e.key === "Enter" &&
        !e.isComposing &&
        e.target.tagName !== "BUTTON" &&
        (e.target.tagName !== "TEXTAREA" || e.ctrlKey || e.metaKey)
      ) {
        e.preventDefault();
        save.click();
      }
    };
    Object.values(inputs)[0].focus();
  }
  onClose() {
    this.contentEl.empty();
  }
};
