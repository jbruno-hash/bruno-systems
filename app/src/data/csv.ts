// A small CSV reader, so the app can read the files in data/gonzaga_business_data without a library.
// Handles what those files use: quoted fields with commas, doubled quotes ("") inside quotes,
// line breaks inside quotes, and Windows (\r\n) or Unix (\n) line endings.

/** Splits CSV text into rows of fields. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text; // drop a byte-order mark

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new Error("CSV ends inside a quoted field (a quote is missing).");
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === "")); // skip blank lines
}

/**
 * Reads CSV text with a header row into one object per row, keyed by column name.
 * Throws when a column the caller needs is missing, naming the file, so a renamed column fails loudly.
 */
export function parseCsv(text: string, fileName: string, requiredColumns: string[] = []): Record<string, string>[] {
  const [header, ...rows] = parseCsvRows(text);
  if (!header) throw new Error(`${fileName} is empty.`);
  const columns = header.map((h) => h.trim());
  const missing = requiredColumns.filter((c) => !columns.includes(c));
  if (missing.length > 0) throw new Error(`${fileName} is missing column(s): ${missing.join(", ")}.`);
  return rows.map((cells) => Object.fromEntries(columns.map((c, i) => [c, (cells[i] ?? "").trim()])));
}
