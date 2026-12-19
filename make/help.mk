.PHONY: help
help:
	@echo 'Development   install  build [TARGET=plugins/todo-panel]  pack'
	@echo 'Checks        test  validate (build, tests, version plan)'
	@echo 'Maintenance   $(MAINTENANCE)'
	@echo 'Releases      changeset [TARGET=plugins/todo-panel BUMP=patch SUMMARY="..."]'
	@echo '              version-dry-run  version-packages'
	@echo 'Unavailable   update-actions (no workflows)'
