// With-Obsidian | plugins/filter-paste/src/main.js
const { Plugin, Notice } = require("obsidian");
const NESTED_LINK =
  /\[\[([A-Za-z][A-Za-z0-9]*-\d+)\]\s*([^\]\n]*?)\]\((https?:\/\/[^\s)]+)\)/g;
function cleanTitle(title) {
  let t = title.trim();
  t = t.replace(/^\[([A-Za-z][A-Za-z0-9]*-\d+)\]\s*/, "$1 ");
  t = t.replace(/\s+-\s+Jira$/i, "");
  t = t.replace(/\s+[·•-]\s*GitLab$/i, "");
  t = t.replace(/\\?([\[\]])/g, "\\$1");
  return t.trim();
}
function fixMarkdown(text) {
  return text.replace(
    NESTED_LINK,
    (_, key, title, url) =>
      "[" + cleanTitle(key + " " + title) + "](" + url + ")",
  );
}
const ticketLinks = {
  name: "ticket link",
  html(html) {
    if (!html) return null;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const anchors = doc.querySelectorAll("a[href]");
    if (anchors.length !== 1) return null;
    const a = anchors[0];
    const href = a.getAttribute("href");
    if (!/^https?:\/\//i.test(href)) return null;
    const linkText = (a.textContent || "").trim();
    if ((doc.body.textContent || "").trim() !== linkText) return null;
    if (!/^\[[A-Za-z][A-Za-z0-9]*-\d+\]/.test(linkText)) return null;
    return (
      "[" +
      cleanTitle(linkText) +
      "](" +
      href.replace(/\(/g, "%28").replace(/\)/g, "%29") +
      ")"
    );
  },
  text(plain) {
    NESTED_LINK.lastIndex = 0;
    if (!plain || !NESTED_LINK.test(plain)) return null;
    NESTED_LINK.lastIndex = 0;
    return fixMarkdown(plain);
  },
};
const FILTERS = [ticketLinks];
module.exports = class FilterPastePlugin extends Plugin {
  onload() {
    this.registerEvent(
      this.app.workspace.on("editor-paste", (evt, editor) => {
        if (evt.defaultPrevented || !evt.clipboardData) return;
        const html = evt.clipboardData.getData("text/html");
        const plain = evt.clipboardData.getData("text/plain");
        for (const f of FILTERS) {
          const result = f.html(html) ?? f.text(plain);
          if (result !== null && result !== undefined) {
            evt.preventDefault();
            editor.replaceSelection(result);
            new Notice("Filter Paste: cleaned " + f.name);
            return;
          }
        }
      }),
    );
    this.addCommand({
      id: "filter-paste-fix-current-note",
      name: "Fix ticket links in current note",
      editorCallback: (editor) => {
        const before = editor.getValue();
        const after = fixMarkdown(before);
        if (after !== before) {
          editor.setValue(after);
          new Notice("Filter Paste: fixed ticket links in this note.");
        } else new Notice("Filter Paste: nothing to fix.");
      },
    });
  }
};
