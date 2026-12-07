/** Text safe inside a Markdown table cell: a bare `|` would start a new column. */
export const escapeTableCell = (text: string): string => text.replaceAll('|', String.raw`\|`);
