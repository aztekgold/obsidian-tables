// src/suggesters/WikilinkSuggest.ts
import { AbstractInputSuggest, App, TFile } from 'obsidian';
import { getOpenWikilinkQuery } from '../utils/wikilinks';

const MAX_SUGGESTIONS = 50;

/**
 * Note autocomplete for a contenteditable text cell: typing "[[" opens a list
 * of notes, and picking one completes it to "[[Note]]" at the caret, the same
 * way Obsidian's editor does.
 */
export class WikilinkSuggest extends AbstractInputSuggest<TFile> {
  /** Caret context captured while typing, used when a suggestion is picked. */
  private lastCtx: { node: Text; offset: number; start: number; query: string } | null = null;

  constructor(
    app: App,
    private editEl: HTMLDivElement,
    private sourcePath: string,
    private onInsert?: () => void
  ) {
    super(app, editEl);
  }

  /** The caret's text node and the unfinished "[[query" before it, if any. */
  private getContext(): { node: Text; offset: number; start: number; query: string } | null {
    const sel = activeWindow.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
    const node = sel.focusNode;
    if (!node || node.nodeType !== Node.TEXT_NODE || !this.editEl.contains(node)) return null;
    const text = node as Text;
    const offset = sel.focusOffset;
    const before = text.data.slice(0, offset);
    const query = getOpenWikilinkQuery(before);
    if (query === null) return null;
    return { node: text, offset, start: before.lastIndexOf('[['), query };
  }

  getSuggestions(_value: string): TFile[] {
    const ctx = this.getContext();
    this.lastCtx = ctx;
    if (!ctx) return [];
    const q = ctx.query.split('#')[0].trim().toLowerCase();
    const files = this.app.vault.getMarkdownFiles();
    const matches = q
      ? files.filter(f => f.basename.toLowerCase().includes(q) || f.path.toLowerCase().includes(q))
      : files;
    // Prefix matches on the note name first, then alphabetical.
    return matches
      .sort((a, b) => {
        const ap = a.basename.toLowerCase().startsWith(q) ? 0 : 1;
        const bp = b.basename.toLowerCase().startsWith(q) ? 0 : 1;
        return ap - bp || a.basename.localeCompare(b.basename);
      })
      .slice(0, MAX_SUGGESTIONS);
  }

  renderSuggestion(file: TFile, el: HTMLElement): void {
    el.addClass('mod-complex');
    const content = el.createDiv({ cls: 'suggestion-content' });
    content.createDiv({ cls: 'suggestion-title', text: file.basename });
    if (file.parent && !file.parent.isRoot()) {
      content.createDiv({ cls: 'suggestion-note', text: file.parent.path });
    }
  }

  selectSuggestion(file: TFile, _evt: MouseEvent | KeyboardEvent): void {
    // Prefer the live caret; fall back to where it was on the last keystroke
    // in case clicking the suggestion moved the selection.
    const ctx = this.getContext() ?? this.lastCtx;
    this.lastCtx = null;
    this.close();
    if (!ctx || !ctx.node.isConnected) return;

    const linktext = this.app.metadataCache.fileToLinktext(file, this.sourcePath, true);
    const data = ctx.node.data;
    let rest = data.slice(ctx.offset);
    // Keep any "#heading" the user already typed after the note name.
    const hash = ctx.query.indexOf('#');
    const subpath = hash === -1 ? '' : ctx.query.slice(hash);
    // Swallow an existing closing "]]" right after the caret so we don't double it.
    if (rest.startsWith(']]')) rest = rest.slice(2);

    const inserted = `[[${linktext}${subpath}]]`;
    ctx.node.data = data.slice(0, ctx.start) + inserted + rest;

    this.editEl.focus();
    const sel = activeWindow.getSelection();
    if (sel) {
      const range = activeDocument.createRange();
      range.setStart(ctx.node, ctx.start + inserted.length);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    this.onInsert?.();
  }
}
