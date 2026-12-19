// With-Obsidian | tests/version.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  cpSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
test("Preview keeps inputs intact and apply bumps only selected plugins once", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "obsidian-release-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  cpSync("plugins", cwd + "/plugins", { recursive: true });
  const run = (command, TARGET, BUMP) =>
    execFileSync(
      process.execPath,
      [resolve("scripts/release/version.mjs"), command],
      { cwd, env: { TARGET, BUMP, SUMMARY: "Test change" }, encoding: "utf8" },
    );
  const target = "plugins/todo-panel";
  const version = (file) =>
    JSON.parse(readFileSync(cwd + "/" + file + ".json")).version;
  const old = version(target + "/manifest");
  const [major, minor] = old.split(".").map(Number);
  const next = [major, minor + 1, 0].join(".");
  const untouched = version("plugins/launchpad/manifest");
  run("add", target, "minor");
  run("add", target + ",plugins/filter-paste", "patch");
  assert.ok(run("plan").includes(old + " -> " + next));
  assert.equal(version(target + "/manifest"), old);
  assert.equal(readdirSync(cwd + "/.changeset").length, 2);
  run("apply");
  assert.equal(version(target + "/manifest"), next);
  assert.equal(version(target + "/package"), next);
  assert.equal(version("plugins/launchpad/manifest"), untouched);
  assert.equal(readdirSync(cwd + "/" + target + "/changelog").length, 1);
  assert.match(run("apply"), /0 pending/);
});
