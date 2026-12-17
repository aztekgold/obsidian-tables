# Changelog

## 1.6.2 (2026-12-17)

### Bug Fixes

- Fixed only the first sort rule being applied: rows that tie on the first sort column are now ordered by the next sort rule, and so on.
- Fixed the select-all checkbox in the header not lining up with the row checkboxes.

### Improvements

- **Settings Search:** Tablecraft's settings now appear in Obsidian's settings search (Obsidian 1.13 and later). Older versions of Obsidian keep the existing settings page.
- Removed the `@aztekgold/agentable` dependency, which also removes `zod` from the dependency tree. Table files and IDs are unchanged.

## 1.6.1 (2026-12-04)

### Improvements

- **Filter Value Dropdown:** Filters on Select and Multi-select columns now let you pick the value from the column's options instead of typing it, so typos and casing differences can't silently match nothing.
- **Add Row While Filtered:** Adding a row while filters are active prefills it from "is" filters (and "contains" on Multi-select columns), so the new row stays visible instead of disappearing straight away.
- **Filtered Row Count:** The row count under the table shows "3 of 10 Rows" while a filter or search is hiding rows.
- Removed the date-fns dependency in favour of a small built-in date formatter, which makes the plugin smaller.

### Bug Fixes

- Fixed switching a column between Select and Multi-select creating a bogus combined option (e.g. "a,b") from existing multi-select values.
- Fixed the row drag handle not being vertically centered, and added padding to the row actions cell.
- Timers now use the window versions for popout window compatibility.

## 1.6.0 (2026-12-04)

### New Features

- **Wikilinks in Text Cells:** Text cells can now link to any number of notes using `[[Note]]`, `[[Note|alias]]` or `[[Note#Heading]]` syntax, so you no longer need a separate Note Link column for each linked note (#17).
  - Typing `[[` while editing a text cell opens a note picker, just like in the editor.
  - When the cell isn't being edited, links render as clickable internal links with hover preview; Cmd/Ctrl-click opens in a new tab. Click elsewhere in the cell to edit the raw text.
  - Links in text cells of `.table.md` tables appear in the graph view and backlinks.
  - Renaming a note updates matching wikilinks in text cells across all tables, keeping any heading and alias.

### Fixes

- Pinned `@codemirror/state` and `@codemirror/view` to the versions Obsidian requires, so a clean `npm ci` works again.

## 1.5.2 (2026-12-04)

### Changes

- **Renamed to Tablecraft.** Obsidian's community directory doesn't allow plugins to be named after a core feature on its own, so the display name is now "Tablecraft". The plugin id (`tables`) is unchanged, so existing installs, settings and tables are unaffected.

### Improvements

- Use Obsidian's `createDiv`/`createSpan`/`createEl` helpers instead of `document.createElement`, and `window.setTimeout`/`clearTimeout`/`requestAnimationFrame` for popout window compatibility.
- Replaced the `builtin-modules` build dependency with Node's built-in `module.builtinModules`.
- Declared `@codemirror/state` and `@codemirror/view` as dev dependencies.

## 1.5.1 (2026-12-04)

### Improvements

- Resolved all errors reported by Obsidian's community plugin review linter (`eslint-plugin-obsidianmd`), in preparation for listing in the community plugin directory.
- Raised `minAppVersion` to 1.4.10 to match the Obsidian APIs the plugin already relies on (e.g. `AbstractInputSuggest`, `Vault.process`).
- Cell values are now stringified through a single helper, so malformed object values display as JSON rather than `[object Object]` in cells, search, sort, filters and CSV export.
- Async event handlers (row drag/drop, row delete, filter removal, view rename) no longer leave unhandled promises.

## 1.5.0 (2026-07-27)

### New Features

- **Formula Column Type:** A new "Formula" column type computes a cell's value from other columns in the same row, using `{{ ColumnName }}` references. Supports `+ - * /` (number columns only), `== > <` comparisons, and three built-in functions:
  - `if(condition, valueIfTrue, valueIfFalse?)` — the false branch is optional and defaults to empty.
  - `contains(column, value)` — exact membership match for multi-select columns, substring match for everything else.
  - `today()` — today's date at midnight, comparable with `>`/`<` against a date column (e.g. `{{ Due Date }} < today()` for "overdue").
  - `date(text, format?)` — parses a literal date string for comparison against a date column; format defaults to `YYYY-MM-DD` and supports `YYYY`/`YY`/`MM`/`DD` tokens (e.g. `date("01/10/26", "DD/MM/YY")`).
  - A formula that resolves to a date is automatically shown as a formatted date in the cell (comparisons still use the underlying timestamp).
  - Formulas are authored against column names but stored against column ids internally, so renaming a referenced column never breaks a formula — and any older name-based formula is upgraded automatically the next time it's computed.
  - Sort and the Greater-than/Less-than filter both work on Formula columns when the result is numeric or date-shaped.
  - The column editor's Functions and Insert-column lists scroll instead of overflowing the popup once there are enough entries.

### Improvements

- Adding a column with a default name (e.g. "Text") that already exists now automatically appends an incrementing number ("Text 1", "Text 2", ...) instead of creating a duplicate name.
- Sort/Filter's numeric-column detection and the multi-select detection used by cell rendering and formulas are now each defined in one shared place instead of several independently-drifting copies.

## 1.4.1 (2026-07-21)

### New Features

- **Row Search:** A search box in the toolbar filters table rows by free-text match against any visible column, case-insensitively. The search query is ephemeral per-view state (not persisted to the saved table data), and respects active sort/filter rules and CSV export.
- **Toolbar Add Row Button:** A "+" button next to Table settings adds a new row directly from the toolbar, mirroring the existing "Add row" button at the bottom of the table.

### Improvements

- **Greater Than / Less Than Filters:** Filter rules now support Greater than / Less than for date and number columns, with a native date picker for date comparisons instead of raw timestamps.
- **Mobile Popups:** Show/hide and Table settings popups now open full-screen on phone, matching the existing behavior of the column options popup.
- **Mobile Toolbar:** Sort/Filter/Show-hide button labels are hidden on phone (icon-only) so the toolbar fits alongside the search box.

### Bug Fixes

- Fixed a crash ("Failed to execute 'add' on 'DOMTokenList'") when enabling row reordering in beta features.
- Fixed the empty-state text in Sort/Filter popups appearing centered instead of left-aligned.

## 1.4.0 (2026-05-08)

### New Features

- **Schema Re-Write - Agentable V1.0:** Tables now use the Agentable V1.0 schema, making data accessible to AI agents and external tooling without bespoke adapters. I have seperated the schema and table manager tools into their own repo as I plan to use across multiple projects and wanted to detail the schema and add tooling, in order to make the format more robust and assit in agentic workflows. The Schema now uses a more simplified json schema lowering file sizes and token ingestion count. Agentable V1.0 Introduces a collision-resistant Base36 row ID strategy that is natively sortable by date - TTTTTTTTTRRR (9 Time + 3 Random). Existing tables are automatically migrated in-memory on first open and persisted on next save — no manual action required and I will ensure a maintained upgrade path as the schema evolves. 

- **Embed View Selection:** Obsidian Tables now allows the standard Obsidian alias syntax to pin an embed to a specific view, or create a new one on the fly:
  - `![[MyTable.table.md|Sprint Board]]`: if a view named "Sprint Board" exists, the embed renders that view; if it does not exist, the view is created automatically and saved to the file.
  - Omitting the alias (`![[MyTable.table.md]]`) renders the table's default (first) view.
  - When specifying a view, the header is removed and the view is pinned. The embed header displays the table name and, when a view is pinned, the view name separated by a `›` chevron.

- **URL Column Type:** New `url` column type renders values as clickable external links when the content matches a URL pattern. Falls back to plain text otherwise. Editable inline like a standard text cell.

- **Email Column Type:** New `email` column type renders values as `mailto:` links when the content matches an email address pattern. Falls back to plain text otherwise. Editable inline.

### Improvements

- **Context Menus:** All column and row context menus migrated to Obsidian's native Bases-style panel UI for a consistent look and feel.
- **Dropdown & Multi-select:** Options now support custom colours and can be renamed directly from the column menu. alongside addition from the cell context menu.
- **File Handling:** Improved file rename and delete detection to reliably update linked note references across tables.
- **Live Preview Embeds:** Embedded tables in live preview are now fully interactive, with a title header and improved layout.
- **Row Drag Handle:** Drag handle icon resized and refined; add row button updated to match Obsidian UI conventions.
- **CSS:** Moved all inline styles to CSS classes to reduce runtime overhead and prevent conflicts with other plugins.
- **Settings:** Removed the legacy HTML table renderer option — the default renderer is now the only renderer.

### Bug Fixes
- Fixed filter rules not persisting correctly edits to operator or value were saved one interaction behind due to in-memory reference invalidation.
- Fixed live preview errors caused by incorrect TypeScript output configuration.
- Fixed embedded and inline tables not rendering correctly after the renderer consolidation.
- Fixed column drag handle losing its placeholder position during reorder.
- Fixed popup positioning when the table is near the edge of the viewport.
- Fixed a race condition when creating new table files.

---

## 1.3.0 (2026-02-15)

### Features
- **Mobile Support:** Enabled mobile usage (`isDesktopOnly: false`).
- **Sticky Action Column:** The action column (add/delete row buttons) can now be made sticky, ensuring it remains visible when scrolling horizontally. This can be toggled in settings.
- **Delete Option:** Added a "Delete Option" button to the column editor for Dropdown/Multi-select columns, allowing removal of options.
- **Row Reordering:** Renamed "Beta Features" setting to "Enable Row Reordering" for clarity.

### Improvements
- **Settings:** Reorganized plugin settings for better usability, moving key settings like "Sticky Action Column" to the core section.
- **UI:** Improved text input vertical alignment in cells.
- **UI:** Fixed transparent background issues on sticky columns.

### Fixes
- Fixed file opening logic for `.table.md` files.
- Fixed cell padding and text alignment regressions.
