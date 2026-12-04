// Helpers for Obsidian-style [[wikilinks]] embedded in free text (e.g. text cells).
// Pure string functions - no Obsidian API - so they can be unit tested.

/** A run of plain text or a parsed wikilink within a larger string. */
export type WikilinkSegment =
  | { kind: 'text'; text: string }
  | {
      kind: 'link';
      /** Full original source, e.g. "[[Note#Heading|Alias]]" */
      raw: string;
      /** Link target including any #heading / #^block, e.g. "Note#Heading" */
      target: string;
      /** Target without subpath - what gets resolved to a file, e.g. "Note" */
      linkpath: string;
      /** Subpath including the leading '#', or '' */
      subpath: string;
      /** Alias after '|', or null */
      alias: string | null;
      /** Text to show: alias, else the target */
      display: string;
    };

// [[ ... ]] with no nested brackets or newlines inside. Embeds (![[...]]) are
// intentionally treated like plain links here.
const WIKILINK_REGEX = /\[\[([^[\]\n]+?)\]\]/g;

function parseInner(raw: string, inner: string): WikilinkSegment | null {
  const pipe = inner.indexOf('|');
  const target = (pipe === -1 ? inner : inner.slice(0, pipe)).trim();
  const alias = pipe === -1 ? null : inner.slice(pipe + 1).trim() || null;
  const hash = target.indexOf('#');
  const linkpath = (hash === -1 ? target : target.slice(0, hash)).trim();
  const subpath = hash === -1 ? '' : target.slice(hash);
  if (!linkpath && !subpath) return null;
  return { kind: 'link', raw, target, linkpath, subpath, alias, display: alias ?? target };
}

/** True when the text contains at least one [[wikilink]]. */
export function hasWikilinks(text: string): boolean {
  WIKILINK_REGEX.lastIndex = 0;
  const found = WIKILINK_REGEX.test(text);
  WIKILINK_REGEX.lastIndex = 0;
  return found;
}

/** Split text into plain-text and wikilink segments, in order. */
export function parseWikilinks(text: string): WikilinkSegment[] {
  const segments: WikilinkSegment[] = [];
  let last = 0;
  const regex = new RegExp(WIKILINK_REGEX.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const index = match.index;
    const link = parseInner(match[0], match[1]);
    if (!link) continue;
    if (index > last) segments.push({ kind: 'text', text: text.slice(last, index) });
    segments.push(link);
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ kind: 'text', text: text.slice(last) });
  return segments;
}

/** All link paths (no subpath/alias) referenced in the text, de-duplicated. */
export function extractWikilinkPaths(text: string): string[] {
  const paths = new Set<string>();
  for (const seg of parseWikilinks(text)) {
    if (seg.kind === 'link' && seg.linkpath) paths.add(seg.linkpath);
  }
  return Array.from(paths);
}

/**
 * Rewrite every wikilink whose linkpath satisfies `matches` so it points at
 * `newLinkpath`, preserving any #subpath and |alias. Returns the original
 * string unchanged (same reference) when nothing matched.
 */
export function replaceWikilinkTargets(
  text: string,
  matches: (linkpath: string) => boolean,
  newLinkpath: string
): string {
  let changed = false;
  const result = text.replace(WIKILINK_REGEX, (raw: string, inner: string) => {
    const link = parseInner(raw, inner);
    if (!link || link.kind !== 'link' || !link.linkpath || !matches(link.linkpath)) return raw;
    changed = true;
    return `[[${newLinkpath}${link.subpath}${link.alias !== null ? `|${link.alias}` : ''}]]`;
  });
  return changed ? result : text;
}

/**
 * Given the text before the caret, return the partial query of an unfinished
 * "[[..." the user is typing (e.g. "Proj" for "see [[Proj"), or null.
 */
export function getOpenWikilinkQuery(textBeforeCaret: string): string | null {
  const start = textBeforeCaret.lastIndexOf('[[');
  if (start === -1) return null;
  const query = textBeforeCaret.slice(start + 2);
  if (query.includes(']]') || query.includes('\n') || query.includes('[')) return null;
  // Once the user has typed an alias separator, stop suggesting files.
  if (query.includes('|')) return null;
  return query;
}

/** Strip a trailing ".md" so a vault path can be compared with a linkpath. */
export function pathWithoutMd(path: string): string {
  return path.endsWith('.md') ? path.slice(0, -3) : path;
}
