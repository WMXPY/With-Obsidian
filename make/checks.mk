.PHONY: validate test
validate:
	pnpm run validate
test: build
	pnpm test
