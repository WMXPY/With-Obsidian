# With-Obsidian

Start with an empty test vault. Copy the contents of `examples/` to its root.
Enable Daily notes with folder `Notes`, format `YYYY-MM-DD` and template
`Metadata/Notes Template.md`. Set Templates to `Metadata/Templates`.

Extract the [built archive](../README.md#development) outside the vault.
Copy the desired plugin folders into `<vault>/.obsidian/plugins/` and enable
them under Community plugins. For upgrades, back up your vault and replace
only main.js, manifest.json and supplied styles.css. Preserve data.json.
Todo Panel can refresh support links when loaded. Try the
[manual checks](client-checks.md) before enabling plugins in a working vault.

| Plugin | Usage |
| --- | --- |
| Todo Panel | Open the sidebar to review and complete tasks. Use Mod+Shift+U to add a dated update. The panel skips Metadata and supports daily standups, ticket statuses and support files. |
| Quick Capture | Use Mod+Shift+G or Mod+Alt+K/I/M/T for tickets, daily entries, meetings and terms. Replace the example Jira base URL in settings with your browse URL. |
| Launchpad | Set the source note to `Metadata/Launchpad.md`. Use headings with #pinned, HTTP(S) links and wiki links. Search by title, group or description. |
| Daily Note Nav | Use previous, today and next on daily notes. Disable Skip to existing notes to create missing calendar days. |
| Hover Properties | Hover over a wiki link in reading view or Live Preview. Hold Ctrl or Cmd for native preview. |
| Filter Paste | Paste a nested issue link to clean its title. The whole-note command also changes matching links inside code examples. |

Mod means Command on macOS and Control on Windows or Linux. Use flat daily
filenames across all plugins. Tickets, Services and Projects use
`Folder/Name/Name.md` with support notes beside the main file and attachments
under `data/`. Quick Capture writes `Meetings/YYYY-MM-DD Topic.md` and
`Term/Category/Name.md`. Optional recurring standup items live in
`Metadata/Standup Pending Task/Monday.md` through Friday.md.

The guide combines transcribed and reconstructed behavior. Command IDs,
shortcuts, grouping and template timing may differ from earlier installations.
The manifests retain the guide's versions and minimum app version of 1.5.12.
Verify compatibility in the intended desktop or mobile client. If a template
loads late, run Generate standup in current note after it finishes.
