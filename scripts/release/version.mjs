// With-Obsidian | scripts/release/version.mjs
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  unlinkSync,
  mkdirSync,
} from "node:fs";
import { parse, stringify } from "yaml";
import { plugins } from "../plugins.mjs";
import { createInterface } from "node:readline/promises";
import { randomUUID } from "node:crypto";

const targets = new Map(plugins().map((p) => [p.path, p]));
const bumps = ["patch", "minor", "major"];
function validate(entries, summary) {
  if (!entries.length || !summary.trim())
    throw Error("Provide a target and a summary");
  for (const [path, bump] of entries) {
    if (!targets.has(path) || !bumps.includes(bump))
      throw Error("Invalid target or bump: " + path + " " + bump);
  }
}
async function add() {
  let { TARGET, BUMP = "patch", SUMMARY } = process.env;
  if (process.stdin.isTTY && (!TARGET || !SUMMARY)) {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    try {
      TARGET ||= await rl.question(
        [...targets.keys()].join("\n") + "\nTargets (comma separated): ",
      );
      SUMMARY ||= await rl.question("Summary: ");
    } finally {
      rl.close();
    }
  }
  const entries = (TARGET || "").split(",").map((t) => [t.trim(), BUMP]);
  validate(entries, SUMMARY || "");
  const file = ".changeset/" + randomUUID() + ".md";
  mkdirSync(".changeset", { recursive: true });
  writeFileSync(
    file,
    "---\n" +
      stringify(Object.fromEntries(entries)) +
      "---\n\n" +
      SUMMARY.trim() +
      "\n",
    { flag: "wx" },
  );
  console.log(file);
}
function release(apply) {
  const notes = existsSync(".changeset")
    ? readdirSync(".changeset")
        .filter((f) => f.endsWith(".md") && f !== "README.md")
        .sort()
    : [];
  const plan = new Map();
  for (const name of notes) {
    const raw = readFileSync(".changeset/" + name, "utf8").replaceAll(
      "\r\n",
      "\n",
    );
    const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!match) throw Error("Malformed changeset " + name);
    const entries = Object.entries(parse(match[1]) ?? {});
    validate(entries, match[2]);
    for (const [path, bump] of entries) {
      const item = plan.get(path) ?? { rank: 0, changes: [] };
      item.rank = Math.max(item.rank, bumps.indexOf(bump));
      item.changes.push("- " + match[2].trim());
      plan.set(path, item);
    }
  }
  console.log(notes.length + " pending changesets");
  const writes = new Map();
  for (const [path, { rank, changes }] of plan) {
    const { pkg, manifest } = targets.get(path);
    const parts = pkg.version.split(".").map(Number);
    const index = 2 - rank;
    parts[index]++;
    parts.fill(0, index + 1);
    const next = parts.join(".");
    console.log(path, pkg.version, "->", next, ...changes);
    const now = new Date();
    const quarter =
      now.getUTCFullYear() + "-Q" + (1 + Math.floor(now.getUTCMonth() / 3));
    const log = path + "/changelog/" + quarter + ".md";
    const old = existsSync(log) ? readFileSync(log, "utf8") : "";
    writes.set(
      log,
      old +
        "## " +
        next +
        " (" +
        now.toISOString().slice(0, 10) +
        ")\n\n" +
        changes.join("\n") +
        "\n\n",
    );
    for (const [file, obj] of [
      ["package", pkg],
      ["manifest", manifest],
    ])
      writes.set(
        path + "/" + file + ".json",
        JSON.stringify({ ...obj, version: next }, null, 2) + "\n",
      );
  }
  if (!apply) return;
  for (const [file, body] of writes) {
    mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
    writeFileSync(file, body);
  }
  for (const name of notes) unlinkSync(".changeset/" + name);
}
const [cmd, ...extra] = process.argv.slice(2);
if (extra.length || !["plan", "apply", "add"].includes(cmd))
  throw Error("Expected add, plan or apply");
if (cmd === "add") await add();
else release(cmd === "apply");
