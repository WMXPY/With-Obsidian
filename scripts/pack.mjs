// With-Obsidian | scripts/pack.mjs
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { plugins } from "./plugins.mjs";
const files = plugins().flatMap(({ id }) =>
  ["main.js", "manifest.json", "styles.css"]
    .map((name) => id + "/" + name)
    .filter((file) => existsSync("dist/" + file)),
);
rmSync("dist/with-obsidian.zip", { force: true });
execFileSync("zip", ["-X", "with-obsidian.zip", ...files], {
  cwd: "dist",
  stdio: "inherit",
});
