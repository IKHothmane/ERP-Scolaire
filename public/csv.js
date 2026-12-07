/* Lecture / écriture CSV (séparateur ; , ou tabulation détecté, BOM, protection contre l'injection de formules) et téléchargement. */
export function parseCsv(text) {
  const source = String(text).replace(/^﻿/, '');
  const first = source.split(/\r?\n/, 1)[0] || '';
  const delimiter = [';', ',', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c === '"') { if (source[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell.replace(/\r$/, '')); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim() !== ''));
}

export const csvCell = (value) => {
  let v = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
  return /[";\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
};

export const toCsv = (rows) => '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');

export function download(name, content, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const norm = (value) => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
