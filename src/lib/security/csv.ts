const FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;

/**
 * Escapes a value for safe CSV export and neutralizes spreadsheet formula injection
 * (OWASP: prefix cells starting with =, +, -, @, tab, or CR with a single quote).
 */
export function csvCell(value: string | number | null | undefined): string {
  let str = String(value ?? '');
  if (typeof value !== 'number' && FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (
    str.includes(',') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r') ||
    str.startsWith("'")
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
