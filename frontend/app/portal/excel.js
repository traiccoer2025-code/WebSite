export const TEMPLATES = {
  members: ['name', 'email', 'phone', 'year', 'course', 'specialization', 'timeline', 'residence'],
  components: ['name', 'total', 'damaged']
};
const workbook = async () => new (await import('exceljs')).default.Workbook();

export async function downloadSheet(filename, columns, rows = []) {
  const book = await workbook(), sheet = book.addWorksheet('Data');
  sheet.columns = columns.map(c => ({ header: c, key: c, width: 24, style: c === 'phone' ? { numFmt: '@' } : {} }));
  sheet.getRow(1).font = { bold: true };
  sheet.addRows(rows);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));
  link.download = filename + '.xlsx';
  link.click();
  URL.revokeObjectURL(link.href);
}

export async function readSheet(file, columns) {
  const book = await workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0];
  const headers = columns.map((_, i) => sheet.getRow(1).getCell(i + 1).text.trim().toLowerCase());
  if (headers.join() !== columns.join()) throw new Error('Columns do not match. Use the downloaded template.');
  const rows = [];
  sheet.eachRow((row, n) => { if (n > 1) rows.push(Object.fromEntries(columns.map((c, i) => [c, row.getCell(i + 1).text.trim()]))); });
  return rows;
}

// Any sheet: headings from the first row, plus every row that has something in it.
export async function readAny(file) {
  const book = await workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0], headers = [], rows = [];
  for (let i = 1; i <= sheet.columnCount; i++) headers.push(sheet.getRow(1).getCell(i).text.trim());
  sheet.eachRow((row, n) => {
    const cells = headers.map((_, i) => row.getCell(i + 1).text.trim());
    if (n > 1 && cells.some(Boolean)) rows.push({ line: n, cells });
  });
  return { headers, rows };
}
