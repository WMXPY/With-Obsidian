# With-Obsidian

Six independently versioned Obsidian plugins reconstructed from the supplied
rebuild guide. Each build bundles its shared helpers and loads only Obsidian
at runtime. See the [plugin and vault guide](docs/README.md) and the
[client checklist](docs/client-checks.md).

## Development

Use Node from `.nvmrc`, pnpm from `package.json`, and GNU Make. Run commands
from the repository root.

```sh
nvm use
make install
make validate
make pack
```

Run `make` for help. `make build TARGET=plugins/todo-panel` builds one directory.
Omit TARGET to build all plugins. `make test` builds and runs Node tests with a
simulated Obsidian host. `make validate` also checks the release plan.
`make pack` validates and uses the zip CLI to package only the runtime files
in `dist/with-obsidian.zip`. The archive contains one folder per plugin.

Keep the project outside the vault. Each `plugins/<id>/` owns a CommonJS
entry in `src/main.js`, optional CSS, a workspace package and an Obsidian
manifest. Put reusable vault operations in `shared/`. Edit source and rebuild
before testing in Obsidian. The scripts enforce source boundaries and matching
plugin IDs and versions.

## Maintenance

- `make organize` sorts dependency keys and workspace entries, refreshes
  `config/cloc-includes.txt`, updates source headers and formats JS and CSS.
  Use `make sort-all ARGS=--dry-run` or `make comment ARGS=--dry-run` to
  inspect individual stages. `make cloc` requires the external cloc CLI.
- `make depcheck` lists outdated packages. `make update-all` upgrades workspace
  dependencies including majors. There are no Actions workflows to update.
  Use `ARGS=--dry-run` with update or iud targets to list commands without executing them.
- `make iud` installs with a writable lockfile and runs `make ud`'s update
  and deduplication steps. `make update-self` separately runs pnpm self-update,
  which can affect the global installation. Review the pin and lockfile.
- Run `make validate` after maintenance. No target pushes, publishes or installs
  plugins into a vault.

## Releases

```sh
make changeset TARGET=plugins/todo-panel BUMP=patch SUMMARY="Preserve task references."
make version-dry-run
make version-packages
make pack
```

Use comma-separated plugin paths for shared changes. Include each affected
consumer of shared code. Interactive entry prompts for missing targets and
summary. The default bump is patch. Use minor for features and major for
breaking changes. Each Markdown note in `.changeset/` maps paths to bumps
in YAML frontmatter followed by a summary. The highest pending bump wins per
plugin. Preview reads all notes without writing. Apply updates each selected
package and manifest together, appends quarterly notes in its `changelog/`
and consumes the inputs. With no notes it changes nothing. Review changes
before committing. Rebuild after applying versions.
