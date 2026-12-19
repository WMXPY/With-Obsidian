// With-Obsidian | tests/plugins.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { block } from "../shared/block.js";
import { plugins } from "../scripts/plugins.mjs";
import { parseLaunchpad } from "../plugins/launchpad/src/parser.js";

const noop = () => {};
class Plugin {
  commands = new Map();
  events = new Map();
  app = {
    workspace: {
      onLayoutReady: noop,
      on: (key, fn) => this.events.set(key, fn),
    },
    vault: { on: noop },
    metadataCache: { on: noop },
  };
  register = noop;
  registerDomEvent = noop;
  registerEvent = noop;
  registerView = noop;
  addRibbonIcon = noop;
  loadData = noop;
  saveData = noop;
  addSettingTab = noop;
  addCommand(command) {
    this.commands.set(command.id, command);
  }
}
const stub = class {};
const host = {
  Plugin,
  PluginSettingTab: stub,
  ItemView: stub,
  SuggestModal: stub,
  Modal: stub,
  Notice: stub,
  moment: (date) => ({ isValid: () => true, valueOf: () => Date.parse(date) }),
};
async function load(id) {
  const module = {};
  runInNewContext(readFileSync("dist/" + id + "/main.js", "utf8"), {
    module,
    document: {},
    require(name) {
      assert.equal(name, "obsidian");
      return host;
    },
  });
  const plugin = new module.exports();
  await plugin.onload();
  return plugin;
}
for (const { id } of plugins())
  test("Load standalone bundle: " + id, () => load(id));
test("Replace only one intact managed block and preserve CRLF", () => {
  const before = "Notes\r\n<!-- test -->\r\nold\r\n<!-- test-end -->\r\nmanual";
  assert.equal(block(before, "test", "new"), before.replace("old", "new"));
  assert.throws(() => block(before + before, "test", "new"), /markers/);
  assert.throws(() => block("<!-- test -->\nmanual", "test", "new"), /markers/);
});
test("Do not tick a moved task or include code examples", async () => {
  const p = await load("todo-panel");
  p.refresh = noop;
  const f = { path: "Notes/work.md", extension: "md" };
  let body = "~~~\n- [ ] skip\n~~~\n- [ ] write ^ref";
  p.app.vault = {
    cachedRead: () => body,
    getAbstractFileByPath: () => f,
    process: (_, change) => {
      body = change(body);
    },
  };
  p.app.metadataCache.getFileCache = noop;
  const { tasks } = await p.readOne(f);
  assert.equal(tasks.length, 1);
  await p.toggleTask({ ...tasks[0], file: f }, true);
  assert.match(body, /- \[x\] write ✅ \d{4}-\d\d-\d\d \^ref$/);
  body = "new\n" + body;
  await assert.rejects(
    p.toggleTask({ ...tasks[0], file: f }, true),
    /Task moved/,
  );
});
test("Reopening a ticket keeps edits and meeting deletion preserves manual notes", async () => {
  const p = await load("quick-capture");
  const files = new Map();
  p.app.workspace.getLeaf = () => ({ openFile: noop });
  p.app.vault = {
    getAbstractFileByPath: (path) => files.get(path),
    createFolder: noop,
    create(path, body) {
      assert.ok(!files.has(path));
      const f = { path, body, basename: path.split("/").pop().slice(0, -3) };
      files.set(path, f);
      return f;
    },
    getMarkdownFiles: () => [...files.values()],
    read: (f) => f.body,
    process: (f, fn) => {
      f.body = fn(f.body);
    },
  };
  await p.ticket({ key: "abc-1", title: "First" });
  const ticket = files.get("Tickets/ABC-1/ABC-1.md");
  assert.match(ticket.body, /browse\/ABC-1/);
  ticket.body = "edited";
  await p.ticket({ key: "ABC-1", title: "Second" });
  assert.equal(ticket.body, "edited");
  const date = "2026-12-18";
  const daily = p.app.vault.create(
    "Notes/" + date + ".md",
    "### Standup\nmanual\n### Notes\nkeep",
  );
  await p.meeting({ date, topic: "Review" });
  assert.match(daily.body, /Meetings\/2026-12-18 Review/);
  files.delete("Meetings/" + date + " Review.md");
  await p.syncMeetings(date);
  assert.doesNotMatch(daily.body, /Review/);
  assert.match(daily.body, /manual\n+### Notes\nkeep/);
});
test("Paste intercepts only matching ticket links", async () => {
  const p = await load("filter-paste");
  let result;
  for (const text of [
    "ordinary",
    "[[ABC-1] Fix - Jira](https://example.com)",
  ]) {
    p.events.get("editor-paste")(
      {
        clipboardData: {
          getData: (type) => (type === "text/plain" ? text : ""),
        },
        preventDefault() {
          assert.notEqual(text, "ordinary");
        },
      },
      { replaceSelection: (v) => (result = v) },
    );
  }
  assert.equal(result, "[ABC-1 Fix](https://example.com)");
});
test("Pinned wiki links retain aliases and unsafe schemes are ignored", () => {
  const groups = parseLaunchpad(
    "## Web\n- [Good](https://example.com)\n- [Bad](javascript:void)\n## Notes #pinned\n- [[Daily|Today]]",
  );
  assert.equal(groups[0].items[0].title, "Today");
  assert.equal(groups[1].items.length, 1);
});
test("Daily navigation skips the weekend and files outside Notes", async () => {
  const p = await load("daily-note-nav");
  p.app.internalPlugins = {
    plugins: { "daily-notes": { instance: { options: { folder: "Notes" } } } },
  };
  const file = (day, folder = "Notes") => ({
    basename: day,
    extension: "md",
    path: folder + "/" + day + ".md",
  });
  p.app.vault.getMarkdownFiles = () => [
    file("2026-12-19", "Elsewhere"),
    file("2026-12-22"),
    file("2026-12-21"),
  ];
  let opened;
  p.app.workspace.getLeaf = () => ({ openFile: (f) => (opened = f) });
  await p.step(1, file("2026-12-18"));
  assert.equal(opened.basename, "2026-12-21");
});
test("Hover resolves a live preview link by editor position", async () => {
  const p = await load("hover-properties");
  p.app.metadataCache.getFileCache = () => ({
    links: [
      {
        link: "Target",
        position: { start: { offset: 4 }, end: { offset: 10 } },
      },
    ],
  });
  const view = { file: {}, editor: { cm: { posAtDOM: () => 7 } } };
  assert.equal(p.linkAtDom(view, {}), "Target");
});
