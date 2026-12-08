/**
 * Safe CSV Export Utility
 * - Neutralizes Excel/Sheets CSV Formula Injection (=, +, -, @, \t, \r)
 * - Properly quotes & doubles internal quotes
 * - Uses Blob + URL.createObjectURL (fixes `#` truncation in encodeURI data URLs)
 */

export function sanitizeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? "" : String(value);
  str = str.replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>
): void {
  const lines = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(",")),
  ];
  const csvContent = "\uFEFF" + lines.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
