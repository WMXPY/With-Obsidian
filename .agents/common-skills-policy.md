# Common Skills Repository Policy

## Repository profile

With-Obsidian maintains six independent Obsidian plugins. Follow AGENTS.md.
Communicate in Chinese and write artifacts in English. Run `make validate`
at the repository root.

## Documentation and terminology

Use docs/README.md for vault behavior, README.md for development and releases,
and plugins/*/manifest.json for plugin names. Update the owning guide alongside
behavior changes. Keep temporary notes in working/ outside the contract.
Audit policy and additional documentation restrictions are not configured.

## Decision records

Not configured.

## Git repositories and commits

With-Obsidian has one root at `.` and no nested repositories. Inspect status
and history read-only. Follow the requested commit plan and existing Git
identity and history conventions. Validate before committing. Stage reviewed
paths only, excluding generated dist/, dependencies, settings and vault data.
Git writes and post-commit actions require explicit authorization per AGENTS.md.

## Dependency maintenance

Use nvm use and make install at the root with .nvmrc and package.json.
README.md, make/maintenance.mk, package.json and scripts/maintenance/ define
the sequence. Run make organize, make update-all, then make iud at the root.
Organize sorts manifests and workspace entries, refreshes config/cloc-includes.txt,
adds headers and formats code. Update-all upgrades all workspace dependencies
including majors under pnpm-workspace.yaml's 1440-minute age limit. Iud runs
a non-frozen install, update and dedupe. Run make update-self separately for
pnpm self-update, which may affect global state. ARGS=--dry-run on update and
iud targets prints commands only. Use make depcheck for available versions.
Review manifests, workspace, inventory and lockfile and run make validate.
No additional recovery restrictions.

## Version management

Run root targets from make/release.mk. README.md and scripts/release/version.mjs
define independent versions for private plugins/* packages. Use make changeset
with explicit plugin paths, including all affected shared-code consumers.
No automatic propagation. Root .changeset/*.md notes supply bumps and summaries.
`make version-dry-run` reads all notes and reports the highest bump per plugin.
`make version-packages` updates package.json and manifest.json, appends per-plugin
quarterly changelog files and consumes notes. No notes means no writes.
No Git, publishing or dependency operations are bundled. Review those outputs
together and run make validate.

## Push and CI

Inspect remotes and upstream for the explicitly requested destination.
No push-triggered effects documented. CI and job selection are not configured.

## Plan discussion and review

Consult code and the guides above first. Independent plan review is disabled.
Update documentation for agreed changes in the owning guide.

## Handoff

Use a descriptive Markdown filename in the OS temporary directory. Link existing
repository files by relative path and omit credentials and private vault data.
No extra sections required.
