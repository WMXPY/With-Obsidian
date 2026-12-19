// With-Obsidian | scripts/maintenance/organize.mjs
import { globSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseDocument } from "yaml";
import { json } from "../plugins.mjs";
const [task, ...args] = process.argv.slice(2);
const dry = args.includes("--dry-run");
if (args.some((arg) => arg !== "--dry-run"))
  throw Error("Only --dry-run is supported");
function save(path, text) {
  if (existsSync(path) && readFileSync(path, "utf8") === text) return;
  console.log(path);
  if (!dry) writeFileSync(path, text);
}
const sorted = (items) => items.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
if (["sort-all", "sort-dependencies"].includes(task)) {
  for (const file of ["package.json", ...globSync("plugins/*/package.json")]) {
    const pkg = json(file);
    for (const key of [
      "dependencies",
      "devDependencies",
      "peerDependencies",
      "optionalDependencies",
    ]) {
      if (pkg[key])
        pkg[key] = Object.fromEntries(
          sorted(Object.keys(pkg[key])).map((name) => [name, pkg[key][name]]),
        );
    }
    save(file, JSON.stringify(pkg, null, 2) + "\n");
  }
}
if (["sort-all", "sort-workspace"].includes(task)) {
  const path = "pnpm-workspace.yaml";
  const doc = parseDocument(readFileSync(path, "utf8"));
  if (doc.errors.length) throw doc.errors[0];
  doc.get("packages").items.sort((a, b) => a.value.localeCompare(b.value));
  for (const name of ["catalog", "allowBuilds"])
    doc.get(name)?.items.sort((a, b) => a.key.value.localeCompare(b.key.value));
  save(path, doc.toString());
}
const sources = globSync("{plugins/*/src,shared,scripts,tests}/**/*.{js,mjs}");
if (task === "comment") {
  for (const path of sources) {
    const text = readFileSync(path, "utf8");
    save(
      path,
      "// With-Obsidian | " +
        path +
        "\n" +
        text.replace(/^\/\/ With-Obsidian \| .*\n/, ""),
    );
  }
}
if (["cloc", "refresh-cloc"].includes(task)) {
  const files = sorted([
    ...sources,
    ...globSync([
      "plugins/*/styles.css",
      "make/*.mk",
      "Makefile",
      "docs/**/*.md",
      "README.md",
    ]),
  ]);
  save("config/cloc-includes.txt", files.join("\n") + "\n");
  if (task === "cloc" && !dry)
    execFileSync("cloc", files, { stdio: "inherit" });
}
