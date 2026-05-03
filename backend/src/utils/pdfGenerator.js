const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const { formatOrderNumberDisplay } = require('./formatOrderNumber');

/**
 * @param {import('stream').Writable} stream
 * @param {object} order plain from API
 */
async function buildInvoicePdf(stream, order, shop) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  doc.pipe(stream);

  doc.fontSize(20).fillColor('#FF6B35').text(shop.name || 'Amba Refreshment', { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor('#2E294E').text(shop.address || '', { align: 'center' });
  doc.text(shop.phone || '', { align: 'center' });
  doc.moveDown();
  doc.fillColor('#000000').fontSize(12).text(`Order: ${formatOrderNumberDisplay(order.order_number)}`);
  const billDate = order.service_date || new Date(order.created_at || order.createdAt).toISOString().slice(0, 10);
  doc.fontSize(10).text(`Bill date: ${billDate}`);
  if (order.daily_token != null) {
    doc.fontSize(11).fillColor('#1B998B').text(`Daily token: #${order.daily_token}`, { continued: false });
  }
  doc.fillColor('#000000').fontSize(10).text(`Placed: ${new Date(order.created_at || order.createdAt).toLocaleString()}`);
  doc.moveDown(0.5);

  const items = order.items || [];
  let y = doc.y;
  doc.fontSize(10).text('Item', 50, y, { width: 220 });
  doc.text('Qty', 280, y, { width: 40 });
  doc.text('Price', 330, y, { width: 60 });
  doc.text('Line', 400, y, { width: 60 });
  y = doc.y + 4;
  doc.moveTo(50, y).lineTo(480, y).stroke();
  y += 8;

  for (const line of items) {
    const pname = line.product?.name || 'Item';
    const qty = line.quantity;
    const unit = Number(line.price_snapshot);
    const sub = qty * unit;
    doc.fontSize(10).text(pname, 50, y, { width: 220, ellipsis: true });
    doc.text(String(qty), 280, y, { width: 40 });
    doc.text(`₹${unit.toFixed(2)}`, 330, y, { width: 60 });
    doc.text(`₹${sub.toFixed(2)}`, 400, y, { width: 60 });
    y += 18;
  }

  y += 8;
  doc.moveTo(50, y).lineTo(480, y).stroke();
  y += 12;
  doc.fontSize(14).fillColor('#1B998B').text(`Grand Total: ₹${Number(order.total_amount).toFixed(2)}`, 50, y, { align: 'right', width: 430 });

  try {
    const qr = await QRCode.toDataURL(`${order.order_number}|${order.total_amount}`);
    const base64 = qr.replace(/^data:image\/png;base64,/, '');
    const buf = Buffer.from(base64, 'base64');
    doc.image(buf, 50, y + 28, { width: 80 });
  } catch {
    /* optional */
  }

  doc.end();
}

module.exports = { buildInvoicePdf };
