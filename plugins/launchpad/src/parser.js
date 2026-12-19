// With-Obsidian | plugins/launchpad/src/parser.js
const PINNED_RE = /#pinned\b/i;
const LINK_RE =
  /^\s*[-*+]\s+(?:\[([^\]]+)\]\((https?:\/\/\S+)\)|\[\[([^\]|]+)(?:\|([^\]]+))?\]\])\s*(.*)$/i;
function parseItem(m) {
  const [iconPart, ...descParts] = (m[5] || "").split("|");
  const icon = (iconPart || "").trim();
  const desc = descParts.join("|").trim();
  return m[2]
    ? { title: m[1].trim(), url: m[2], internal: false, icon, desc }
    : {
        title: (m[4] || m[3]).trim(),
        url: m[3].trim(),
        internal: true,
        icon,
        desc,
      };
}
function parseLaunchpad(text) {
  text = text
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const groups = [];
  let current = null;
  const startGroup = (name, pinned) =>
    groups.push((current = { name: name || "Links", pinned, items: [] }));
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) {
      startGroup(
        h[1].replace(new RegExp(PINNED_RE.source, "gi"), "").trim(),
        PINNED_RE.test(h[1]),
      );
      continue;
    }
    const m = line.match(LINK_RE);
    if (!m) continue;
    if (!current) startGroup("Links", false);
    current.items.push(parseItem(m));
  }
  const nonEmpty = groups.filter((g) => g.items.length);
  return [
    ...nonEmpty.filter((g) => g.pinned),
    ...nonEmpty.filter((g) => !g.pinned),
  ];
}
module.exports = { parseLaunchpad };
