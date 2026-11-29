// Sales documents: till receipts and invoices as PDF, with a QR code (link to
// the e-receipt) and a CODE128 barcode (receipt number, scanned for returns).
import { pdfDoc, pdfTable, pdfText } from './export'
import { dayDate } from './seed'

const eur = (v) => pdfText(new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(v))

export async function qrDataURL(text, size = 220) {
  const QR = await import('qrcode')
  return QR.toDataURL(text, { margin: 1, width: size, color: { dark: '#0b1f3a', light: '#ffffff' } })
}

export async function barcodeDataURL(text) {
  const { default: JsBarcode } = await import('jsbarcode')
  const c = document.createElement('canvas')
  JsBarcode(c, text, { format: 'CODE128', displayValue: true, fontSize: 16, height: 60, margin: 6 })
  return c.toDataURL('image/png')
}

const STORE = ['Carrefour Hypermarché — démonstration', '1 avenue du Commerce, 75000 Paris', 'SIRET 000 000 000 00000 · TVA FR00 000000000']

/** Narrow till receipt (80 mm roll). tx: { id, day, t, lines, order, payment, cashier } */
export async function receiptPDF(tx) {
  const { jsPDF } = await import('jspdf')
  const lineH = 4.2
  const h = 120 + tx.lines.length * lineH * 2 + (tx.order.vat?.length || 0) * lineH
  const doc = new jsPDF({ unit: 'mm', format: [80, h] })
  let y = 8
  const center = (s, size = 8, bold = false) => {
    doc.setFont('courier', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.text(pdfText(s), 40, y, { align: 'center' })
    y += size * 0.45
  }
  const row = (l, r, bold = false) => {
    doc.setFont('courier', bold ? 'bold' : 'normal')
    doc.setFontSize(8)
    doc.text(pdfText(l).slice(0, 30), 4, y)
    doc.text(pdfText(r), 76, y, { align: 'right' })
    y += lineH
  }
  const rule = () => {
    doc.setLineDashPattern([0.8, 0.8], 0)
    doc.line(4, y - 2, 76, y - 2)
    doc.setLineDashPattern([], 0)
    y += 1.5
  }
  center('CARREFOUR', 14, true)
  y += 1
  STORE.forEach((s) => center(s, 6.5))
  y += 2
  center(`Ticket ${tx.id} · ${dayDate(tx.day).toLocaleDateString('fr-FR')} ${tx.t}`, 7)
  if (tx.cashier) center(`Caisse ${tx.lane || ''} · Hôte(sse) : ${tx.cashier}`, 7)
  y += 2
  rule()
  for (const l of tx.lines) {
    row(l.name, eur(l.total))
    doc.setFontSize(7)
    doc.text(pdfText(`  ${l.qty} x ${eur(l.unitPrice)}${l.promoLabel ? ` · ${l.promoLabel}` : ''}`), 4, y - 1)
    y += lineH - 1
  }
  rule()
  const o = tx.order
  row('Sous-total', eur(o.subtotal))
  if (o.promoSavings) row('Économies promotions', '-' + eur(o.promoSavings))
  for (const d of o.discounts || []) row(`Remise ${d.label}`, '-' + eur(d.amount))
  if (o.cagnotteUsed) row('Cagnotte fidélité', '-' + eur(o.cagnotteUsed))
  y += 1
  row('TOTAL TTC', eur(o.totalTTC), true)
  rule()
  for (const v of o.vat || []) row(`TVA ${String(+(v.rate * 100).toFixed(1)).replace('.', ',')} % sur ${eur(v.base)}`, eur(v.amount))
  row('Total HT', eur(o.totalHT))
  rule()
  row(`Paiement : ${tx.payment.method}`, eur(tx.payment.paid ?? o.totalTTC))
  if (tx.payment.change) row('Rendu monnaie', eur(tx.payment.change))
  if (tx.payment.auth) row('Autorisation (simulée)', tx.payment.auth)
  y += 2
  const bc = await barcodeDataURL(tx.id)
  doc.addImage(bc, 'PNG', 10, y, 60, 16)
  y += 18
  const qr = await qrDataURL(`https://carrefour.example/e-ticket/${tx.id}`)
  doc.addImage(qr, 'PNG', 27, y, 26, 26)
  y += 29
  center('Retrouvez votre e-ticket dans l’appli', 6.5)
  center('Transaction simulée — aucune donnée bancaire', 6.5)
  center('Merci de votre visite, à bientôt !', 7.5, true)
  doc.save(`ticket-${tx.id}.pdf`)
}

/** A4 invoice for a sale or an online order. */
export async function invoicePDF({ id, day, t, customer, lines, order, payment, channel = 'Magasin' }) {
  const doc = await pdfDoc(`Facture ${id}`, `${dayDate(day).toLocaleDateString('fr-FR')} ${t || ''}`)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('Émetteur', 12, 32)
  doc.text('Client', 120, 32)
  doc.setFont('helvetica', 'normal')
  STORE.forEach((s, i) => doc.text(pdfText(s), 12, 37 + i * 4.5))
  ;[customer?.name || 'Client comptoir', customer?.email || '', customer?.card ? `Carte fidélité ${customer.card}` : ''].filter(Boolean).forEach((s, i) => doc.text(pdfText(s), 120, 37 + i * 4.5))
  doc.text(pdfText(`Canal : ${channel}`), 120, 37 + 3 * 4.5)
  const cols = [
    { key: 'name', label: 'Désignation' },
    { key: 'qty', label: 'Qté' },
    { key: 'unitPrice', label: 'PU TTC', fmt: eur },
    { key: 'promoLabel', label: 'Promotion', fmt: (v) => v || '' },
    { key: 'vat', label: 'TVA', fmt: (v) => `${String(+(v * 100).toFixed(1)).replace('.', ',')} %` },
    { key: 'total', label: 'Total TTC', fmt: eur },
  ]
  let y = pdfTable(doc, cols, lines, 60, { widths: [70, 14, 24, 40, 16, 22] })
  y += 4
  const right = (l, v, bold) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.text(pdfText(l), 150, y, { align: 'right' })
    doc.text(pdfText(v), 198, y, { align: 'right' })
    y += 5.5
  }
  right('Sous-total TTC', eur(order.subtotal))
  if (order.promoSavings) right('dont économies promotions', eur(order.promoSavings))
  if (order.discountTotal) right('Remises', '-' + eur(order.discountTotal))
  if (order.cagnotteUsed) right('Cagnotte', '-' + eur(order.cagnotteUsed))
  for (const v of order.vat || []) right(`TVA ${String(+(v.rate * 100).toFixed(1)).replace('.', ',')} % (base ${eur(v.base)})`, eur(v.amount))
  right('Total HT', eur(order.totalHT))
  right('Total TTC', eur(order.totalTTC), true)
  if (payment) right('Réglé par', payment.method)
  const qr = await qrDataURL(`https://carrefour.example/facture/${id}`)
  doc.addImage(qr, 'PNG', 12, y - 20, 28, 28)
  const bc = await barcodeDataURL(id)
  doc.addImage(bc, 'PNG', 44, y - 14, 56, 18)
  doc.setFontSize(7.5)
  doc.setTextColor(120, 120, 120)
  doc.text('Document de démonstration — paiement simulé, aucune donnée bancaire collectée.', 105, 290, { align: 'center' })
  doc.save(`facture-${id}.pdf`)
}
