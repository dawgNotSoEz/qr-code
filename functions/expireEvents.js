const functions = require('firebase-functions');
const admin = require('firebase-admin');
const db = admin.firestore();
const logAudit = require('./logAudit');

// Runs nightly to auto-expire events whose endDate has passed
exports.expireEvents = functions.pubsub.schedule('every 24 hours').onRun(async (context) => {
  const now = admin.firestore.Timestamp.now();
  const q = db.collection('events').where('status', '==', 'active');
  const snap = await q.get();
  let processed = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    if (data.endDate) {
      const endTs = data.endDate.toMillis ? data.endDate : (new Date(data.endDate)).getTime();
      if (endTs <= now.toMillis()) {
        // mark expired
        await doc.ref.update({ status: 'expired', expiredAt: admin.firestore.FieldValue.serverTimestamp() });
        // mark uids for this event as expired
        const uids = await db.collection('uids').where('eventId', '==', doc.id).get();
        for (const u of uids.docs) {
          await db.collection('uids').doc(u.id).update({ status: 'expired', expiredAt: admin.firestore.FieldValue.serverTimestamp() });
        }
        try {
          await logAudit({ action: 'EVENT_AUTO_EXPIRED', actorId: 'system', resourceId: doc.id, details: { name: data.name } });
        } catch (e) {}
        processed++;
      }
    }
  }
  return { ok: true, processed };
});
