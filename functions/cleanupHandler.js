const functions = require('firebase-functions');
const admin = require('firebase-admin');

const db = admin.firestore();
const storage = admin.storage();

exports.cleanupHandler = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
  const retentionDays = parseInt(process.env.RETENTION_ATTENDANCE_DAYS || '30', 10);
  const cutoff = Date.now() - (retentionDays * 24 * 60 * 60 * 1000);

  // delete attendance older than cutoff
  const oldSnap = await db.collection('attendance').where('timestamp', '<', new Date(cutoff)).get();
  const batch = db.batch();
  oldSnap.forEach(doc => batch.delete(doc.ref));
  await batch.commit();

  // Optionally purge uids older than QR retention (and delete storage files)
  const qrRetentionDays = parseInt(process.env.RETENTION_QR_DAYS || '2', 10);
  const qrCutoff = Date.now() - (qrRetentionDays * 24 * 60 * 60 * 1000);
  const uidSnap = await db.collection('uids').where('createdAt', '<', new Date(qrCutoff)).get();
  for (const d of uidSnap.docs) {
    try {
      const uid = d.id;
      const file = storage.bucket().file(`qrcodes/${uid}.png`);
      await file.delete().catch(() => {});
      await d.ref.delete();
    } catch (e) {
      console.warn('Cleanup error', e.message);
    }
  }

  return null;
});
