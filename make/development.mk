.PHONY: install build pack
install:
	pnpm install --frozen-lockfile
build:
	pnpm run build $(TARGET)
pack: validate
	node scripts/pack.mjs
