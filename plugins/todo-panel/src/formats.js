// With-Obsidian | plugins/todo-panel/src/formats.js
const { parseYaml } = require("obsidian");
const FORMATS = [
  {
    ext: "json",
    aliases: [],
    empty: "{}\n",
    normalize: (raw) => JSON.stringify(JSON.parse(raw), null, 2) + "\n",
  },
  {
    ext: "yaml",
    aliases: ["yml"],
    empty: "",
    normalize: (raw) => {
      parseYaml(raw);
      return raw.replace(/\s*$/, "") + "\n";
    },
  },
  {
    ext: "txt",
    aliases: [],
    empty: "",
    normalize: (raw) => raw.replace(/\s*$/, "") + "\n",
  },
];
function formatFile(name, raw) {
  if (!name.includes(".")) name += ".json";
  const ext = name.split(".").pop().toLowerCase();
  const fmt = FORMATS.find((x) => x.ext === ext || x.aliases.includes(ext));
  if (!fmt) throw Error("Use .json, .yaml, .yml or .txt");
  return { name, body: raw.trim() ? fmt.normalize(raw) : fmt.empty };
}
module.exports = { formatFile };
