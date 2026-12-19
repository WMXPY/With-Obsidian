// With-Obsidian | shared/block.js
// Keep all content outside a managed block, including original line endings.
function block(raw, key, content, where) {
  const start = "<!-- " + key + " -->",
    end = "<!-- " + key + "-end -->";
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const body = content
    ? [start, content.replace(/\r?\n/g, nl), end].join(nl)
    : "";
  const i = raw.indexOf(start),
    j = raw.indexOf(end);
  if (i >= 0 || j >= 0) {
    if (
      i < 0 ||
      j < i ||
      raw.lastIndexOf(start) !== i ||
      raw.lastIndexOf(end) !== j
    )
      throw Error("Check managed markers: " + key);
    return raw.slice(0, i) + body + raw.slice(j + end.length);
  }
  if (!body) return raw;
  const fm = raw.match(/^﻿?---[ \t]*\r?\n[\s\S]*?^(?:---|\.\.\.)[ \t]*$/m);
  let pos = fm?.index === 0 ? fm[0].length : 0;
  if (/^﻿?---[ \t]*\r?\n/.test(raw) && !pos)
    throw Error("Unclosed frontmatter");
  let insert = body;
  if (where === "support") {
    const e = "<!-- support-docs-end -->";
    if (raw.includes(e)) pos = raw.indexOf(e) + e.length;
  } else if (where === "daily" || where === "meeting") {
    const h = /^### Standup[ \t]*$/im.exec(raw);
    if (!h) {
      pos = raw.length;
      if (where === "daily") insert = "### Standup" + nl + body;
    } else {
      pos = h.index + h[0].length;
      if (where === "meeting") {
        const rest = raw.slice(pos),
          next = /^#{1,3} /m.exec(rest);
        pos += next ? next.index : rest.length;
      }
    }
  }
  const left = raw.slice(0, pos),
    right = raw.slice(pos);
  return (
    left +
    (left && !left.endsWith("\n") ? nl : "") +
    insert +
    (right.startsWith(nl) ? "" : nl) +
    right
  );
}
async function change(vault, f, fn) {
  const old = await vault.read(f);
  if (fn(old) !== old) await vault.process(f, fn);
}
module.exports = { block, change };
