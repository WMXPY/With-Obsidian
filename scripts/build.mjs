// With-Obsidian | scripts/build.mjs
import { build } from "esbuild";
import {
  writeFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { plugins } from "./plugins.mjs";
const target = process.argv[2];
const selected = plugins().filter((p) => !target || p.path === target);
if (!selected.length) throw Error("Unknown plugin " + target);
for (const { id, path } of selected) {
  const out = "dist/" + id;
  const result = await build({
    entryPoints: [path + "/src/main.js"],
    bundle: true,
    platform: "browser",
    format: "cjs",
    target: "es2020",
    external: ["obsidian"],
    write: false,
    metafile: true,
  });
  for (const file of Object.keys(result.metafile.inputs)) {
    if (!file.startsWith(path + "/src/") && !file.startsWith("shared/"))
      throw Error("Unexpected dependency " + file);
  }
  mkdirSync(out, { recursive: true });
  for (const name of ["manifest.json", "styles.css"]) {
    if (existsSync(path + "/" + name))
      copyFileSync(path + "/" + name, out + "/" + name);
    else rmSync(out + "/" + name, { force: true });
  }
  writeFileSync(out + "/main.js", result.outputFiles[0].contents);
  console.log(out, result.outputFiles[0].contents.length, "bytes");
}
