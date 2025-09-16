const functions = require('firebase-functions');
const admin = require('firebase-admin');
const db = admin.firestore();

// Expect payload: { scans: [{ uid, eventId, scannedAt, deviceId, localId }] }
// Deterministic rule: first-upload-wins based on server-side attendance existence. If an attendance record
// for the uid+eventId already exists, we log a conflict and skip. Otherwise create the attendance doc.

exports.syncOfflineScans = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be signed in');
  }
  const scans = Array.isArray(data.scans) ? data.scans : [];
  const results = [];
  for (const s of scans) {
    const { uid, eventId, scannedAt, deviceId, localId } = s;
    if (!uid || !eventId) {
      results.push({ localId, status: 'error', reason: 'missing_fields' });
      continue;
    }
    // check if attendance already exists for uid+eventId
    const q = await db.collection('attendance').where('uid', '==', uid).where('eventId', '==', eventId).limit(1).get();
    if (!q.empty) {
      // conflict: someone else already marked attendance
      await db.collection('syncConflicts').add({
        uid, eventId, scannedAt: scannedAt || admin.firestore.Timestamp.now(), deviceId: deviceId || null, localId: localId || null, uploadedBy: context.auth.uid, createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
      results.push({ localId, status: 'conflict' });
      continue;
    }
    // create attendance
    try {
      const doc = {
        uid,
        eventId,
        scannedAt: scannedAt ? admin.firestore.Timestamp.fromMillis(new Date(scannedAt).getTime()) : admin.firestore.FieldValue.serverTimestamp(),
        deviceId: deviceId || null,
        syncedBy: context.auth.uid,
        syncedAt: admin.firestore.FieldValue.serverTimestamp(),
      };
      const ref = await db.collection('attendance').add(doc);
      results.push({ localId, status: 'ok', id: ref.id });
    } catch (e) {
      results.push({ localId, status: 'error', reason: e.message || String(e) });
    }
  }
  return { results };
});
