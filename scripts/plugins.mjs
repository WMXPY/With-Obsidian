// With-Obsidian | scripts/plugins.mjs
import { readFileSync, readdirSync } from "node:fs";
export const json = (path) => JSON.parse(readFileSync(path, "utf8"));
export function plugins() {
  return readdirSync("plugins", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name: id }) => {
      const path = "plugins/" + id;
      const manifest = json(path + "/manifest.json");
      const pkg = json(path + "/package.json");
      if (
        manifest.id !== id ||
        pkg.name !== "@with-obsidian/" + id ||
        pkg.version !== manifest.version ||
        !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(pkg.version)
      )
        throw Error("Invalid plugin identity or version in " + path);
      return { id, path, pkg, manifest };
    });
}
