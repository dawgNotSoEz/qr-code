const functions = require('firebase-functions');
const admin = require('firebase-admin');
const { Parser } = require('json2csv');
const PDFDocument = require('pdfkit');
const { Storage } = require('@google-cloud/storage');
const storage = new Storage();
const db = admin.firestore();

// Exports analytics for an event to CSV or PDF (PDF generation is scaffolded)
exports.exportAnalytics = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  const { eventId, type = 'csv', startDate, endDate } = data || {};
  if (!eventId) throw new functions.https.HttpsError('invalid-argument', 'Missing eventId');

  // Authorization: read users/{uid} and ensure role is superadmin or admin and event access
  const uid = context.auth.uid;
  const userDoc = await db.collection('users').doc(uid).get();
  if (!userDoc.exists) throw new functions.https.HttpsError('permission-denied', 'Not allowed');
  const user = userDoc.data();
  const role = user.role || (context.auth.token && context.auth.token.role) || null;
  const adminEvents = user.adminEvents || (context.auth.token && context.auth.token.adminEvents) || [];
  const allowedRoles = ['superadmin', 'admin'];
  const hasRole = allowedRoles.includes(role);
  const hasEventAccess = Array.isArray(adminEvents) ? adminEvents.includes(eventId) : false;
  if (!(hasRole && hasEventAccess)) {
    throw new functions.https.HttpsError('permission-denied', 'Not allowed');
  }

  // Query attendance
  let q = db.collection('attendance').where('eventId', '==', eventId);
  if (startDate) q = q.where('timestamp', '>=', new Date(startDate));
  if (endDate) q = q.where('timestamp', '<=', new Date(endDate));
  const snap = await q.get();
  const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  if (type === 'csv') {
    const parser = new Parser();
    const csv = parser.parse(rows);
    const bucketName = process.env.GCLOUD_STORAGE_BUCKET || admin.app().options.storageBucket;
    const fileName = `reports/event-${eventId}-${Date.now()}.csv`;
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(fileName);
    await file.save(csv, { contentType: 'text/csv' });
    const [url] = await file.getSignedUrl({ action: 'read', expires: Date.now() + 1000 * 60 * 60 });
    return { url };
  }

  if (type === 'pdf') {
    // Generate a nicer tabular PDF using PDFKit
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('error', (e) => { throw e; });

    const title = `Event Report - ${eventId}`;
    doc.fontSize(16).text(title, { align: 'center' });
    doc.moveDown(0.5);

    // Build columns from the first row (limit to 8 columns)
    const cols = Object.keys(rows[0] || {}).slice(0, 8);
    const usableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const colWidth = usableWidth / Math.max(cols.length, 1);

    // Header with shaded background
    const headerY = doc.y;
    const headerHeight = 18;
    doc.save();
    doc.rect(doc.page.margins.left, headerY, usableWidth, headerHeight).fill('#f0f0f0');
    doc.fillColor('#000').font('Helvetica-Bold').fontSize(10);
    cols.forEach((c, i) => {
      doc.text(String(c).toUpperCase(), doc.page.margins.left + i * colWidth + 4, headerY + 4, { width: colWidth - 8, align: 'left' });
    });
    doc.moveDown();
    doc.restore();

    // Row rendering with wrapping
    const maxRowsPerPage = 30;
    let rowCount = 0;
    doc.font('Helvetica').fontSize(9).fillColor('#000');
    function addFooterIfNeeded() {
      // footer
      const footerText = `Generated on ${new Date().toLocaleString()}`;
      doc.fontSize(8).fillColor('#666');
      doc.text(footerText, doc.page.margins.left, doc.page.height - doc.page.margins.bottom - 20, { align: 'left' });
    }

    for (const r of rows) {
      if (rowCount >= maxRowsPerPage) {
        addFooterIfNeeded();
        doc.addPage();
        // re-draw header on new page
        const hY = doc.y;
        doc.save();
        doc.rect(doc.page.margins.left, hY, usableWidth, headerHeight).fill('#f0f0f0');
        doc.fillColor('#000').font('Helvetica-Bold').fontSize(10);
        cols.forEach((c, i) => {
          doc.text(String(c).toUpperCase(), doc.page.margins.left + i * colWidth + 4, hY + 4, { width: colWidth - 8, align: 'left' });
        });
        doc.moveDown();
        doc.restore();
        doc.font('Helvetica').fontSize(9).fillColor('#000');
        rowCount = 0;
      }

      // For each column, wrap text into the column width
      const cellHeights = [];
      const cellTexts = cols.map((c) => {
        const raw = r[c] === undefined || r[c] === null ? '' : String(r[c]);
        // manual wrap: split on spaces into chunks that fit
        const words = raw.split(/\s+/);
        const lines = [];
        let line = '';
        for (const w of words) {
          const test = line ? line + ' ' + w : w;
          const metrics = doc.widthOfString(test, { width: colWidth - 8 });
          // widthOfString doesn't accept width option; approximate by measuring length
          if (doc.widthOfString(test) > colWidth - 8) {
            if (line) { lines.push(line); }
            line = w;
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        cellHeights.push(lines.length);
        return lines.join('\n');
      });

      // Determine row height
      const rowHeight = Math.max(...cellHeights) * 12 + 6;

      // Render each cell
      cols.forEach((c, i) => {
        const x = doc.page.margins.left + i * colWidth + 4;
        const y = doc.y;
        doc.text(cellTexts[i], x, y, { width: colWidth - 8, align: 'left' });
      });

      // move down by rowHeight
      doc.moveDown(rowHeight / 12);
      rowCount += 1;
    }

    // final footer
    addFooterIfNeeded();
    doc.end();
    const pdfBuffer = Buffer.concat(chunks);
    const bucketName = process.env.GCLOUD_STORAGE_BUCKET || admin.app().options.storageBucket;
    const fileName = `reports/event-${eventId}-${Date.now()}.pdf`;
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(fileName);
    await file.save(pdfBuffer, { contentType: 'application/pdf' });
    const [url] = await file.getSignedUrl({ action: 'read', expires: Date.now() + 1000 * 60 * 60 });
    return { url };
  }

  return { ok: false };
});
