// With-Obsidian | plugins/todo-panel/src/patterns.js
const { today } = require("../../../shared/util");
const VIEW_TYPE = "todo-panel-view";
const STATUSES = [
  "Working",
  "Follow Up",
  "Blocked",
  "Watching",
  "Completed",
  "Aborted",
];
const DEFAULTS = {
  excludeFolders: "Metadata",
  ticketsFolder: "Tickets",
  servicesFolder: "Services",
  projectsFolder: "Projects",
  showTickets: true,
  autoStandup: true,
  dailyFolder: "Notes",
  pendingFolder: "Metadata/Standup Pending Task",
};
const TASK_ANY_RE = /^(\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\]\s+)(.*)$/;
const STAMP_RE = /\s*✅\s*(\d{4}-\d\d-\d\d)(?=(?:\s+\^[\w-]+)?\s*$)/;
const REVISIT_RE = /(?:^|\s)#revisit(?=(?:\s+\^[\w-]+)?\s*$)/i;
const BLOCKED_RE = /#blocked\b/i;
const UPDATE_RE = /^\s*[-*+]\s+(\d{4}-\d\d-\d\d)\s*:\s*(.*)$/;
const indentOf = (s) => s.match(/^[\t ]*/)[0].replace(/\t/g, "    ").length;
function stampText(text) {
  const stamp = " ✅ " + today();
  const m = text.match(/(\s+\^[\w-]+)\s*$/);
  return m
    ? text.slice(0, m.index) + stamp + m[1]
    : text.replace(/\s+$/, "") + stamp;
}
const unstampText = (text) => text.replace(STAMP_RE, "");
function toggle(line, done) {
  const m = line.match(TASK_ANY_RE);
  if (!m) return line;
  const clean = unstampText(m[4]);
  return m[1] + (done ? "x" : " ") + m[3] + (done ? stampText(clean) : clean);
}
module.exports = {
  VIEW_TYPE,
  STATUSES,
  DEFAULTS,
  TASK_ANY_RE,
  STAMP_RE,
  REVISIT_RE,
  BLOCKED_RE,
  UPDATE_RE,
  indentOf,
  stampText,
  unstampText,
  toggle,
};
