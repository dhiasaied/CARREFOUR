// Report exports: CSV (Excel-friendly, UTF-8 BOM + semicolons), XLSX (minimal
// Office Open XML workbook zipped with fflate) and PDF tables (jsPDF).
// cols: [{ key, label, fmt? }] — fmt(value, row) returns the displayed string.

const cell = (c, r) => {
  const v = typeof c.key === 'function' ? c.key(r) : r[c.key]
  return c.fmt ? c.fmt(v, r) : v
}

function save(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function exportCSV(filename, cols, rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [cols.map((c) => esc(c.label)).join(';'), ...rows.map((r) => cols.map((c) => esc(c.raw ? (typeof c.key === 'function' ? c.key(r) : r[c.key]) : cell(c, r))).join(';'))]
  save(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), filename + '.csv')
}

const xml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const colName = (i) => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))

export async function exportXLSX(filename, cols, rows, sheet = 'Rapport') {
  const { zipSync, strToU8 } = await import('fflate')
  const valueOf = (c, r) => (c.raw || typeof (typeof c.key === 'function' ? c.key(r) : r[c.key]) === 'number' ? (typeof c.key === 'function' ? c.key(r) : r[c.key]) : cell(c, r))
  const rowXml = (vals, n, bold) =>
    `<row r="${n}">${vals
      .map((v, i) => {
        const ref = `${colName(i)}${n}`
        if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${bold ? ' s="1"' : ''}><v>${v}</v></c>`
        return `<c r="${ref}" t="inlineStr"${bold ? ' s="1"' : ''}><is><t xml:space="preserve">${xml(v)}</t></is></c>`
      })
      .join('')}</row>`
  const data = [rowXml(cols.map((c) => c.label), 1, true), ...rows.map((r, i) => rowXml(cols.map((c) => valueOf(c, r)), i + 2))].join('')
  const widths = cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(48, Math.max(10, c.label.length + 4))}" customWidth="1"/>`).join('')
  const files = {
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xml(sheet.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'),
    'xl/styles.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B4EA2"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'),
    'xl/worksheets/sheet1.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>${data}</sheetData></worksheet>`),
  }
  save(new Blob([zipSync(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename + '.xlsx')
}

/** jsPDF's standard fonts are WinAnsi: normalise spaces, drop anything outside it. */
export const pdfText = (s) =>
  String(s ?? '')
    .replace(/[   ]/g, ' ')
    .replace(/[−]/g, '-')
    .replace(/[^\x20-\x7e -ÿ€’‘“”…–—Œœ]/g, '')

export async function pdfDoc(title, subtitle) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  doc.setFillColor(11, 78, 162)
  doc.rect(0, 0, 210, 22, 'F')
  doc.setFillColor(227, 6, 19)
  doc.rect(0, 22, 210, 1.6, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('CARREFOUR', 12, 13)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(pdfText(title), 198, 10, { align: 'right' })
  if (subtitle) doc.text(pdfText(subtitle), 198, 16, { align: 'right' })
  doc.setTextColor(20, 20, 20)
  return doc
}

/** Draws a paginated table; returns the y after it. */
export function pdfTable(doc, cols, rows, y = 32, { widths } = {}) {
  const W = 186
  const ws = widths || cols.map(() => W / cols.length)
  const header = () => {
    doc.setFillColor(238, 242, 248)
    doc.rect(12, y - 4.5, W, 7, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    let x = 12
    cols.forEach((c, i) => {
      doc.text(pdfText(c.label), x + 1.5, y)
      x += ws[i]
    })
    y += 7
    doc.setFont('helvetica', 'normal')
  }
  header()
  for (const r of rows) {
    if (y > 282) {
      doc.addPage()
      y = 18
      header()
    }
    let x = 12
    cols.forEach((c, i) => {
      const txt = pdfText(cell(c, r))
      const max = ws[i] - 3
      doc.text(doc.getTextWidth(txt) > max ? doc.splitTextToSize(txt, max)[0] + '…' : txt, x + 1.5, y)
      x += ws[i]
    })
    doc.setDrawColor(230, 230, 230)
    doc.line(12, y + 2, 12 + W, y + 2)
    y += 6
  }
  return y
}

export async function exportPDF(filename, title, cols, rows, subtitle) {
  const doc = await pdfDoc(title, subtitle)
  doc.setFontSize(8)
  doc.setTextColor(110, 110, 110)
  doc.text(pdfText(`${rows.length} ligne(s) · édité le ${new Date().toLocaleString('fr-FR')}`), 12, 29)
  doc.setTextColor(20, 20, 20)
  pdfTable(doc, cols, rows, 36)
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    doc.setFontSize(7.5)
    doc.setTextColor(140, 140, 140)
    doc.text(`Page ${i}/${n} · Carrefour — document de démonstration`, 105, 292, { align: 'center' })
  }
  doc.save(filename + '.pdf')
}
