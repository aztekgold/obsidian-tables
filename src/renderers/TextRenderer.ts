import { App, Keymap } from 'obsidian';
import { ICellRenderer } from './ICellRenderer';
import { AgentableRow, ColumnDef } from '../types';
import { cellToString } from '../utils/cellValue';
import { hasWikilinks, parseWikilinks } from '../utils/wikilinks';
import { WikilinkSuggest } from '../suggesters/WikilinkSuggest';

/**
 * Plain text cell. Text is edited in place (contentEditable). Any
 * [[wikilinks]] in the text render as clickable internal links while the cell
 * isn't being edited, and typing "[[" while editing offers note suggestions -
 * so one cell can link to any number of notes.
 */
export class TextRenderer implements ICellRenderer {
  public render(
    app: App,
    container: HTMLElement,
    value: unknown,
    column: ColumnDef,
    onChange: (newValue: unknown) => void,
    row: AgentableRow,
    columns: ColumnDef[]
  ): void {
    const isWrapped = column.constraints?.wrap || false;
    // Cell renderers aren't told which table file they belong to; '' resolves
    // links vault-wide, which is what the rest of the plugin does too.
    const sourcePath = '';

    let currentValue = value === null || value === undefined ? '' : cellToString(value);

    const el = container.createDiv({ cls: 'json-table-text-span' });
    if (isWrapped) el.addClass('is-wrapped');

    let suggest: WikilinkSuggest | null = null;
    const isEditing = () => el.contentEditable === 'true' && activeDocument.activeElement === el;
    const isSuggestOpen = () => !!activeDocument.body.querySelector('.suggestion-container');

    const renderLink = (parent: HTMLElement, target: string, linkpath: string, display: string) => {
      const resolved = linkpath ? app.metadataCache.getFirstLinkpathDest(linkpath, sourcePath) : null;
      const link = parent.createEl('a', {
        text: display,
        cls: 'internal-link json-table-text-link',
        attr: { 'data-href': target, href: target },
      });
      if (!resolved && linkpath) link.addClass('is-unresolved');

      link.addEventListener('mousedown', (e) => e.stopPropagation());
      link.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        void app.workspace.openLinkText(target, sourcePath, Keymap.isModEvent(e));
      });
      link.addEventListener('mouseover', (e) => {
        app.workspace.trigger('hover-link', {
          event: e,
          source: 'preview',
          hoverParent: { hoverPopover: null },
          targetEl: link,
          linktext: target,
          sourcePath,
        });
      });
    };

    /** Show the value: rendered links if it has any, otherwise editable text. */
    const renderDisplay = () => {
      el.empty();
      if (hasWikilinks(currentValue)) {
        el.contentEditable = 'false';
        el.addClass('has-wikilinks');
        for (const seg of parseWikilinks(currentValue)) {
          if (seg.kind === 'text') el.appendText(seg.text);
          else renderLink(el, seg.target, seg.linkpath, seg.display);
        }
      } else {
        el.contentEditable = 'true';
        el.removeClass('has-wikilinks');
        el.setText(currentValue);
      }
    };

    /** Switch to raw-text editing (a no-op for plain text, which is always editable). */
    const startEdit = () => {
      if (el.contentEditable !== 'true') {
        el.removeClass('has-wikilinks');
        el.setText(currentValue);
        el.contentEditable = 'true';
      }
      if (!suggest) suggest = new WikilinkSuggest(app, el, sourcePath);
      el.focus();
      // Put the caret at the end of the text.
      const range = activeDocument.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = activeWindow.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    };

    renderDisplay();

    // Plain-text cells are already editable; attach the suggester the first
    // time they're focused rather than for every cell up front.
    el.addEventListener('focus', () => {
      if (!suggest && el.contentEditable === 'true') suggest = new WikilinkSuggest(app, el, sourcePath);
    });

    // Clicking a linked cell anywhere except on a link starts editing.
    el.addEventListener('click', (e) => {
      if (el.contentEditable !== 'true') {
        e.preventDefault();
        startEdit();
      }
    });

    // Ensure clicking the cell padding focuses the text
    container.onclick = (e) => {
      if (e.target === container) {
        e.preventDefault();
        if (!isEditing()) startEdit();
      }
    };

    // Save on blur, then show links again
    const commit = () => {
      el.scrollLeft = 0; // Reset scroll position to beginning
      if (el.contentEditable !== 'true') return;
      const newValue = el.innerText; // innerText preserves newlines
      if (newValue !== currentValue) {
        currentValue = newValue;
        onChange(newValue);
      }
      renderDisplay();
    };
    el.addEventListener('blur', () => {
      // Clicking a note suggestion can briefly take focus; the suggester puts
      // it back, so only commit if the cell is still unfocused afterwards.
      if (isSuggestOpen()) {
        window.setTimeout(() => {
          if (activeDocument.activeElement !== el) commit();
        }, 200);
        return;
      }
      commit();
    });

    el.addEventListener('keydown', (e) => {
      // Let the note suggester handle navigation/selection keys while it's open.
      if (isSuggestOpen() && (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab')) {
        if (e.key === 'Escape') {
          e.preventDefault();
          suggest?.close();
        }
        return;
      }

      // Enter saves; Shift+Enter inserts a newline (default behaviour)
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        el.blur();
      }

      // Escape: Revert
      if (e.key === 'Escape') {
        e.preventDefault();
        el.setText(currentValue);
        el.blur();
      }
    });
  }
}
