// With-Obsidian | plugins/quick-capture/src/forms.js
module.exports = {
  ticket: {
    label: "Ticket",
    hotkey: "K",
    fields: [
      ["key", "Ticket key"],
      ["title", "Title"],
      ["jira", "Jira link"],
    ],
  },
  note: { label: "Note", hotkey: "I", fields: [["text", "Text", "textarea"]] },
  meeting: {
    label: "Meeting",
    hotkey: "M",
    fields: [
      ["topic", "Topic"],
      ["date", "Date", "date"],
    ],
  },
  term: {
    label: "Term",
    hotkey: "T",
    fields: [
      ["term", "Term"],
      ["category", "Category", "category"],
      ["full", "Full Term"],
      ["meaning", "Meaning"],
      ["related", "Related"],
      ["unsure", "Not sure", "checkbox"],
    ],
  },
};
