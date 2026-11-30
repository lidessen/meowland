# Component contract status

This table is generated from the v2 static audit: 258 component entries and 44 findings (change-details: 15, legacy-state: 7, liveness: 8, props-uninspected: 7, retired-prop: 7). The [baseline](tests/unit/contract-baseline.json) tracks existing findings while individual families migrate.

The audit covers a limited set of statically recognizable legacy names, props, change signatures, liveness and owned JSX state. It does not prove behavior, accessibility, story coverage, documentation, engine use or Stable status. Missing static findings are not evidence of conformance. Tiers are retained from the existing matrix; a new entry defaults to Experimental until reviewed against the [contract](CONTRACT.md).

| Component                          | Tier         | Static v2 findings                                                                                                                |
| ---------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `accordion`                        | Beta         | None detected by these rules                                                                                                      |
| `accordion-content`                | Experimental | None detected by these rules                                                                                                      |
| `accordion-indicator`              | Experimental | None detected by these rules                                                                                                      |
| `accordion-item`                   | Experimental | liveness: `value`                                                                                                                 |
| `accordion-trigger`                | Experimental | None detected by these rules                                                                                                      |
| `action-rail`                      | Beta         | None detected by these rules                                                                                                      |
| `action-row`                       | Beta         | None detected by these rules                                                                                                      |
| `alert`                            | Beta         | None detected by these rules                                                                                                      |
| `alert-dialog`                     | Experimental | None detected by these rules                                                                                                      |
| `alert-dialog-action`              | Experimental | liveness: `value`                                                                                                                 |
| `alert-dialog-cancel`              | Experimental | liveness: `value`                                                                                                                 |
| `alert-dialog-content`             | Experimental | None detected by these rules                                                                                                      |
| `alert-dialog-description`         | Experimental | props-uninspected: `AlertDialogDescription`                                                                                       |
| `alert-dialog-title`               | Experimental | props-uninspected: `AlertDialogTitle`                                                                                             |
| `alert-dialog-trigger`             | Experimental | None detected by these rules                                                                                                      |
| `app-bar`                          | Beta         | None detected by these rules                                                                                                      |
| `aspect-ratio`                     | Beta         | None detected by these rules                                                                                                      |
| `assistant-composer`               | Beta         | props-uninspected: `AssistantComposer`                                                                                            |
| `assistant-markdown`               | Beta         | None detected by these rules                                                                                                      |
| `assistant-question`               | Beta         | props-uninspected: `AssistantQuestionView`                                                                                        |
| `assistant-steps`                  | Beta         | props-uninspected: `AssistantSteps`                                                                                               |
| `assistant-view`                   | Beta         | change-details: `onDraftChange`; change-details: `onModelChange`; change-details: `onReasoningChange`; legacy-state: `data-state` |
| `autocomplete`                     | Beta         | None detected by these rules                                                                                                      |
| `autocomplete-content`             | Experimental | None detected by these rules                                                                                                      |
| `autocomplete-empty`               | Experimental | None detected by these rules                                                                                                      |
| `autocomplete-input`               | Experimental | None detected by these rules                                                                                                      |
| `autocomplete-item`                | Experimental | liveness: `value`                                                                                                                 |
| `autocomplete-item-description`    | Experimental | None detected by these rules                                                                                                      |
| `autocomplete-item-label`          | Experimental | None detected by these rules                                                                                                      |
| `autocomplete-list`                | Experimental | None detected by these rules                                                                                                      |
| `autocomplete-status`              | Experimental | None detected by these rules                                                                                                      |
| `autocomplete-trigger`             | Experimental | None detected by these rules                                                                                                      |
| `avatar`                           | Beta         | None detected by these rules                                                                                                      |
| `badge`                            | Beta         | None detected by these rules                                                                                                      |
| `breadcrumb`                       | Beta         | None detected by these rules                                                                                                      |
| `button`                           | Beta         | None detected by these rules                                                                                                      |
| `card`                             | Beta         | None detected by these rules                                                                                                      |
| `card-action`                      | Beta         | None detected by these rules                                                                                                      |
| `card-content`                     | Beta         | None detected by these rules                                                                                                      |
| `card-description`                 | Beta         | None detected by these rules                                                                                                      |
| `card-footer`                      | Beta         | None detected by these rules                                                                                                      |
| `card-header`                      | Beta         | None detected by these rules                                                                                                      |
| `card-title`                       | Beta         | None detected by these rules                                                                                                      |
| `chart`                            | Beta         | legacy-state: `data-state`                                                                                                        |
| `chat-attachments`                 | Beta         | None detected by these rules                                                                                                      |
| `chat-bubble`                      | Beta         | None detected by these rules                                                                                                      |
| `chat-composer`                    | Beta         | change-details: `onValueChange`                                                                                                   |
| `chat-conversation`                | Beta         | None detected by these rules                                                                                                      |
| `chat-conversation-latest`         | Beta         | None detected by these rules                                                                                                      |
| `chat-frame`                       | Beta         | None detected by these rules                                                                                                      |
| `chat-header`                      | Beta         | None detected by these rules                                                                                                      |
| `chat-message`                     | Beta         | None detected by these rules                                                                                                      |
| `chat-message-actions`             | Beta         | None detected by these rules                                                                                                      |
| `chat-message-list`                | Beta         | None detected by these rules                                                                                                      |
| `chat-message-list-content`        | Beta         | None detected by these rules                                                                                                      |
| `chat-message-list-date`           | Beta         | None detected by these rules                                                                                                      |
| `chat-message-list-item`           | Beta         | None detected by these rules                                                                                                      |
| `chat-process`                     | Beta         | None detected by these rules                                                                                                      |
| `chat-question`                    | Beta         | None detected by these rules                                                                                                      |
| `chat-reasoning`                   | Beta         | legacy-state: `data-state`                                                                                                        |
| `chat-sources`                     | Beta         | None detected by these rules                                                                                                      |
| `chat-status`                      | Beta         | None detected by these rules                                                                                                      |
| `chat-task`                        | Beta         | None detected by these rules                                                                                                      |
| `chat-tool-call`                   | Beta         | None detected by these rules                                                                                                      |
| `checkbox`                         | Beta         | None detected by these rules                                                                                                      |
| `code-block`                       | Beta         | None detected by these rules                                                                                                      |
| `combobox`                         | Experimental | None detected by these rules                                                                                                      |
| `combobox-content`                 | Experimental | None detected by these rules                                                                                                      |
| `combobox-empty`                   | Experimental | None detected by these rules                                                                                                      |
| `combobox-input`                   | Experimental | None detected by these rules                                                                                                      |
| `combobox-item`                    | Experimental | liveness: `value`                                                                                                                 |
| `combobox-item-description`        | Experimental | None detected by these rules                                                                                                      |
| `combobox-item-label`              | Experimental | None detected by these rules                                                                                                      |
| `combobox-list`                    | Experimental | None detected by these rules                                                                                                      |
| `combobox-status`                  | Experimental | None detected by these rules                                                                                                      |
| `combobox-trigger`                 | Experimental | None detected by these rules                                                                                                      |
| `command-palette`                  | Beta         | change-details: `onOpenChange`                                                                                                    |
| `command-trigger`                  | Experimental | None detected by these rules                                                                                                      |
| `composer-panel`                   | Beta         | change-details: `onValueChange`                                                                                                   |
| `container`                        | Beta         | None detected by these rules                                                                                                      |
| `context-menu`                     | Beta         | None detected by these rules                                                                                                      |
| `context-menu-trigger`             | Experimental | None detected by these rules                                                                                                      |
| `credential-source`                | Beta         | None detected by these rules                                                                                                      |
| `description-item`                 | Beta         | None detected by these rules                                                                                                      |
| `description-list`                 | Beta         | None detected by these rules                                                                                                      |
| `detail-section`                   | Beta         | None detected by these rules                                                                                                      |
| `dialog`                           | Beta         | None detected by these rules                                                                                                      |
| `dialog-actions`                   | Beta         | None detected by these rules                                                                                                      |
| `dialog-close`                     | Experimental | None detected by these rules                                                                                                      |
| `dialog-content`                   | Experimental | None detected by these rules                                                                                                      |
| `dialog-description`               | Experimental | None detected by these rules                                                                                                      |
| `dialog-header`                    | Beta         | retired-prop: `descriptionId`                                                                                                     |
| `dialog-panel`                     | Beta         | None detected by these rules                                                                                                      |
| `dialog-title`                     | Experimental | None detected by these rules                                                                                                      |
| `dialog-trigger`                   | Experimental | None detected by these rules                                                                                                      |
| `diff-block`                       | Beta         | None detected by these rules                                                                                                      |
| `disclosure`                       | Beta         | None detected by these rules                                                                                                      |
| `drawer`                           | Beta         | change-details: `onOpenChange`                                                                                                    |
| `empty-state`                      | Beta         | None detected by these rules                                                                                                      |
| `entry`                            | Beta         | retired-prop: `href`                                                                                                              |
| `entry-list`                       | Beta         | None detected by these rules                                                                                                      |
| `field`                            | Beta         | None detected by these rules                                                                                                      |
| `field-control`                    | Experimental | None detected by these rules                                                                                                      |
| `field-description`                | Experimental | None detected by these rules                                                                                                      |
| `field-error`                      | Experimental | None detected by these rules                                                                                                      |
| `field-label`                      | Experimental | None detected by these rules                                                                                                      |
| `fieldset`                         | Experimental | None detected by these rules                                                                                                      |
| `fieldset-content`                 | Experimental | None detected by these rules                                                                                                      |
| `fieldset-description`             | Experimental | None detected by these rules                                                                                                      |
| `fieldset-legend`                  | Experimental | None detected by these rules                                                                                                      |
| `form`                             | Beta         | None detected by these rules                                                                                                      |
| `grid`                             | Beta         | None detected by these rules                                                                                                      |
| `hover-card`                       | Beta         | None detected by these rules                                                                                                      |
| `hover-card-content`               | Experimental | None detected by these rules                                                                                                      |
| `hover-card-copy`                  | Experimental | None detected by these rules                                                                                                      |
| `hover-card-trigger`               | Experimental | None detected by these rules                                                                                                      |
| `icon-button`                      | Beta         | None detected by these rules                                                                                                      |
| `image-lightbox`                   | Beta         | retired-prop: `trigger`                                                                                                           |
| `image-preview`                    | Beta         | None detected by these rules                                                                                                      |
| `inline`                           | Beta         | None detected by these rules                                                                                                      |
| `input`                            | Beta         | None detected by these rules                                                                                                      |
| `item`                             | Beta         | retired-prop: `as`; retired-prop: `href`                                                                                          |
| `json-block`                       | Beta         | None detected by these rules                                                                                                      |
| `json-tree`                        | Beta         | None detected by these rules                                                                                                      |
| `kbd`                              | Experimental | None detected by these rules                                                                                                      |
| `layout-item`                      | Beta         | None detected by these rules                                                                                                      |
| `link`                             | Beta         | None detected by these rules                                                                                                      |
| `list-group`                       | Beta         | None detected by these rules                                                                                                      |
| `list-row`                         | Beta         | legacy-state: `data-state`                                                                                                        |
| `markdown`                         | Beta         | None detected by these rules                                                                                                      |
| `menu`                             | Beta         | None detected by these rules                                                                                                      |
| `menu-content`                     | Experimental | None detected by these rules                                                                                                      |
| `menu-group`                       | Experimental | None detected by these rules                                                                                                      |
| `menu-group-label`                 | Experimental | None detected by these rules                                                                                                      |
| `menu-icon`                        | Experimental | None detected by these rules                                                                                                      |
| `menu-item`                        | Experimental | None detected by these rules                                                                                                      |
| `menu-label`                       | Experimental | None detected by these rules                                                                                                      |
| `menu-separator`                   | Experimental | None detected by these rules                                                                                                      |
| `menu-shortcut`                    | Experimental | None detected by these rules                                                                                                      |
| `menu-sub`                         | Experimental | None detected by these rules                                                                                                      |
| `menu-sub-content`                 | Experimental | None detected by these rules                                                                                                      |
| `menu-sub-trigger`                 | Experimental | None detected by these rules                                                                                                      |
| `menu-trigger`                     | Experimental | None detected by these rules                                                                                                      |
| `mermaid-diagram`                  | Beta         | legacy-state: `data-state`                                                                                                        |
| `meta-row`                         | Beta         | None detected by these rules                                                                                                      |
| `native-select`                    | Beta         | None detected by these rules                                                                                                      |
| `nav-item`                         | Beta         | None detected by these rules                                                                                                      |
| `nav-list`                         | Beta         | None detected by these rules                                                                                                      |
| `navigation-rail`                  | Beta         | None detected by these rules                                                                                                      |
| `navigation-rail-brand`            | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-drawer`           | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-footer`           | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-item`             | Beta         | None detected by these rules                                                                                                      |
| `navigation-rail-item-icon`        | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-item-indicator`   | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-item-label`       | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-item-meta`        | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-items`            | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-section`          | Beta         | None detected by these rules                                                                                                      |
| `navigation-rail-section-items`    | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-section-label`    | Experimental | None detected by these rules                                                                                                      |
| `navigation-rail-section-shortcut` | Experimental | None detected by these rules                                                                                                      |
| `number-input`                     | Beta         | change-details: `onValueChange`                                                                                                   |
| `output-block`                     | Beta         | None detected by these rules                                                                                                      |
| `page`                             | Beta         | None detected by these rules                                                                                                      |
| `page-frame`                       | Beta         | None detected by these rules                                                                                                      |
| `page-header`                      | Beta         | None detected by these rules                                                                                                      |
| `pagination`                       | Beta         | change-details: `onPageChange`                                                                                                    |
| `path-label`                       | Beta         | None detected by these rules                                                                                                      |
| `path-picker`                      | Beta         | None detected by these rules                                                                                                      |
| `pill`                             | Beta         | None detected by these rules                                                                                                      |
| `popover`                          | Beta         | None detected by these rules                                                                                                      |
| `popover-close`                    | Experimental | None detected by these rules                                                                                                      |
| `popover-content`                  | Experimental | None detected by these rules                                                                                                      |
| `popover-description`              | Experimental | None detected by these rules                                                                                                      |
| `popover-title`                    | Experimental | None detected by these rules                                                                                                      |
| `popover-trigger`                  | Experimental | None detected by these rules                                                                                                      |
| `process-group`                    | Beta         | None detected by these rules                                                                                                      |
| `process-step`                     | Beta         | None detected by these rules                                                                                                      |
| `progress`                         | Beta         | None detected by these rules                                                                                                      |
| `prose`                            | Beta         | None detected by these rules                                                                                                      |
| `radio-group`                      | Experimental | None detected by these rules                                                                                                      |
| `radio-group-item`                 | Experimental | None detected by these rules                                                                                                      |
| `radio-group-item-description`     | Experimental | None detected by these rules                                                                                                      |
| `radio-group-item-label`           | Experimental | None detected by these rules                                                                                                      |
| `radio-group-label`                | Experimental | None detected by these rules                                                                                                      |
| `read-block`                       | Beta         | None detected by these rules                                                                                                      |
| `region-layout`                    | Beta         | None detected by these rules                                                                                                      |
| `resource-card`                    | Beta         | None detected by these rules                                                                                                      |
| `resource-link`                    | Beta         | retired-prop: `href`                                                                                                              |
| `risk-confirmation`                | Beta         | None detected by these rules                                                                                                      |
| `risk-confirmation-action`         | Experimental | liveness: `value`                                                                                                                 |
| `scroll-area`                      | Experimental | None detected by these rules                                                                                                      |
| `scroll-area-content`              | Experimental | None detected by these rules                                                                                                      |
| `scroll-area-corner`               | Experimental | None detected by these rules                                                                                                      |
| `scroll-area-scroll-to-end`        | Experimental | None detected by these rules                                                                                                      |
| `scroll-area-scrollbar`            | Experimental | None detected by these rules                                                                                                      |
| `scroll-area-thumb`                | Experimental | None detected by these rules                                                                                                      |
| `scroll-area-viewport`             | Experimental | None detected by these rules                                                                                                      |
| `search-block`                     | Beta         | None detected by these rules                                                                                                      |
| `search-input`                     | Beta         | None detected by these rules                                                                                                      |
| `section`                          | Beta         | None detected by these rules                                                                                                      |
| `segmented-control`                | Beta         | change-details: `onValueChange`                                                                                                   |
| `select`                           | Beta         | None detected by these rules                                                                                                      |
| `select-content`                   | Experimental | None detected by these rules                                                                                                      |
| `select-empty`                     | Experimental | None detected by these rules                                                                                                      |
| `select-group`                     | Experimental | None detected by these rules                                                                                                      |
| `select-group-label`               | Experimental | None detected by these rules                                                                                                      |
| `select-icon`                      | Experimental | None detected by these rules                                                                                                      |
| `select-indicator`                 | Experimental | None detected by these rules                                                                                                      |
| `select-item`                      | Experimental | None detected by these rules                                                                                                      |
| `select-item-description`          | Experimental | None detected by these rules                                                                                                      |
| `select-item-label`                | Experimental | None detected by these rules                                                                                                      |
| `select-list`                      | Experimental | None detected by these rules                                                                                                      |
| `select-search`                    | Experimental | None detected by these rules                                                                                                      |
| `select-trigger`                   | Experimental | None detected by these rules                                                                                                      |
| `select-value`                     | Experimental | None detected by these rules                                                                                                      |
| `separator`                        | Beta         | None detected by these rules                                                                                                      |
| `sidebar`                          | Experimental | None detected by these rules                                                                                                      |
| `skeleton`                         | Beta         | None detected by these rules                                                                                                      |
| `skeleton-boundary`                | Beta         | None detected by these rules                                                                                                      |
| `slider`                           | Beta         | change-details: `onValueChange`                                                                                                   |
| `spinner`                          | Beta         | None detected by these rules                                                                                                      |
| `stack`                            | Beta         | None detected by these rules                                                                                                      |
| `stat`                             | Beta         | retired-prop: `href`                                                                                                              |
| `stat-group`                       | Experimental | None detected by these rules                                                                                                      |
| `status`                           | Beta         | None detected by these rules                                                                                                      |
| `status-dot`                       | Beta         | None detected by these rules                                                                                                      |
| `switch`                           | Beta         | None detected by these rules                                                                                                      |
| `table`                            | Beta         | change-details: `onSelectedChange`; change-details: `onSortChange`                                                                |
| `tabs`                             | Beta         | None detected by these rules                                                                                                      |
| `tabs-indicator`                   | Experimental | None detected by these rules                                                                                                      |
| `tabs-list`                        | Experimental | None detected by these rules                                                                                                      |
| `tabs-panel`                       | Experimental | liveness: `value`                                                                                                                 |
| `tabs-tab`                         | Experimental | liveness: `value`                                                                                                                 |
| `tag`                              | Beta         | None detected by these rules                                                                                                      |
| `task-list`                        | Beta         | None detected by these rules                                                                                                      |
| `terminal-block`                   | Beta         | None detected by these rules                                                                                                      |
| `text`                             | Beta         | None detected by these rules                                                                                                      |
| `text-shimmer`                     | Beta         | legacy-state: `data-state`                                                                                                        |
| `textarea`                         | Beta         | None detected by these rules                                                                                                      |
| `timeline`                         | Beta         | None detected by these rules                                                                                                      |
| `timeline-item`                    | Beta         | None detected by these rules                                                                                                      |
| `toast`                            | Beta         | None detected by these rules                                                                                                      |
| `toast-action`                     | Experimental | None detected by these rules                                                                                                      |
| `toast-close`                      | Experimental | None detected by these rules                                                                                                      |
| `toast-description`                | Experimental | props-uninspected: `ToastDescription`                                                                                             |
| `toast-region`                     | Experimental | None detected by these rules                                                                                                      |
| `toast-title`                      | Experimental | props-uninspected: `ToastTitle`                                                                                                   |
| `token-field`                      | Beta         | None detected by these rules                                                                                                      |
| `toolbar`                          | Beta         | None detected by these rules                                                                                                      |
| `tooltip`                          | Beta         | None detected by these rules                                                                                                      |
| `tooltip-content`                  | Experimental | None detected by these rules                                                                                                      |
| `tooltip-trigger`                  | Experimental | None detected by these rules                                                                                                      |
| `tree-view`                        | Beta         | change-details: `onExpandedChange`; change-details: `onSelectedChange`; legacy-state: `data-state`                                |
| `web-block`                        | Beta         | None detected by these rules                                                                                                      |
| `window-title-bar`                 | Beta         | None detected by these rules                                                                                                      |
| `work-card`                        | Beta         | None detected by these rules                                                                                                      |
