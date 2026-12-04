const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = MONTH_NAMES.map(m => m.slice(0, 3));

// Minimal stand-in for date-fns's format(), supporting only the tokens this
// plugin's fixed set of display patterns actually use. Order matters: longer
// tokens must be substituted before their shorter prefixes (MMMM before MMM
// before MM, dd before d) so a replaced token's output text is never
// re-matched by a later, shorter pattern.
export function formatDate(date: Date, pattern: string): string {
    // Match date-fns: callers rely on an invalid date throwing so they can
    // fall back to showing the raw value.
    if (isNaN(date.getTime())) throw new RangeError('Invalid time value');
    const pad2 = (n: number) => String(n).padStart(2, '0');
    return pattern
        .replace(/yyyy/g, String(date.getFullYear()))
        .replace(/MMMM/g, MONTH_NAMES[date.getMonth()])
        .replace(/MMM/g, MONTH_SHORT[date.getMonth()])
        .replace(/MM/g, pad2(date.getMonth() + 1))
        .replace(/dd/g, pad2(date.getDate()))
        .replace(/d/g, String(date.getDate()));
}
