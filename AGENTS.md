# With-Obsidian

Communicate in Chinese and write repository files in English. Read the
[development guide](README.md) and [vault guide](docs/README.md) before work.
Keep plugin code under its own directory and shared vault logic in shared/.
Preserve user notes and settings. Use disposable vaults for client checks.

Run `make validate` for source or tooling changes. Record user-facing changes
with `make changeset` for each affected plugin. Applying versions, changing
Git state, publishing and writing to a real vault require explicit requests.
