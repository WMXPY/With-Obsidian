.PHONY: changeset version-dry-run version-packages
BUMP ?= patch
export TARGET
export BUMP
export SUMMARY := $(value SUMMARY)
changeset:
	pnpm run changeset
version-dry-run:
	node scripts/release/version.mjs plan
version-packages:
	pnpm run version:packages
