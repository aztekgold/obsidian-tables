/**
 * Convert an arbitrary cell value to a display/comparison string.
 *
 * Cells are loosely typed (`Record<string, any>` in the Agentable schema), so
 * a value may be a primitive, an array (multi-select) or, in malformed data,
 * a plain object. Primitives and arrays stringify exactly as `String()` would;
 * objects are JSON-encoded instead of collapsing to "[object Object]".
 */
export function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return value.toString();
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) return value.map(cellToString).join(',');
  if (value instanceof Date) return value.toString();
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return '';
  }
}
