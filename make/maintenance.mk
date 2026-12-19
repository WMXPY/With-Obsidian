MAINTENANCE := organize sort sort-all sort-workspace sort-dependencies cloc refresh-cloc comment depcheck update-all update-dependencies update-self ud iud
.PHONY: $(MAINTENANCE) update-actions
organize:
ifdef ARGS
	$(error organize takes no ARGS)
endif
	pnpm run organize
$(filter-out organize,$(MAINTENANCE)):
	pnpm run $@ $(ARGS)
update-actions:
	$(error No GitHub Actions workflows configured)
