// CSV для Excel (русская локаль): разделитель «;», BOM для кириллицы,
// значения вида =, +, -, @ экранируются апострофом (защита от формул из пользовательских данных)
const cell = (v) => {
  if (v == null) return '';
  let s = v instanceof Date ? v.toISOString() : Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (columns, rows) =>
  '\uFEFF' + [columns.join(';'), ...rows.map((r) => columns.map((c) => cell(r[c])).join(';'))].join('\r\n');
