const functions = require('firebase-functions');
const admin = require('firebase-admin');

const logAudit = require('./logAudit');
const db = admin.firestore();

exports.scanUid = functions.https.onCall(async (data, context) => {
  const { uid, eventId, scannerId } = data || {};
  if (!uid) throw new functions.https.HttpsError('invalid-argument', 'Missing uid');

  const docRef = db.collection('uids').doc(uid);
  const doc = await docRef.get();
  if (!doc.exists) {
    return { success: false, message: 'UID not found' };
  }
  const obj = doc.data();
  // Reject if UID has been marked expired
  if (obj.status === 'expired') {
    try {
      await logAudit({ action: 'ATTENDANCE_REJECTED_EXPIRED_UID', actorId: context.auth && context.auth.uid, resourceId: uid, details: { reason: 'uid_expired', eventId: obj.eventId || eventId || null } });
    } catch (e) {}
    return { success: false, message: 'This UID has expired and cannot be used.' };
  }
  // If eventId provided, ensure it matches the UID's event
  if (eventId && obj.eventId && obj.eventId !== eventId) {
    return { success: false, message: 'UID does not belong to this event' };
  }
  if (obj.isUsed) {
    return { success: false, message: 'This QR has already been scanned. Entry denied.' };
  }

  // If the event has ended or is not active, reject
  const evId = obj.eventId || eventId || null;
  if (evId) {
    const evDoc = await db.collection('events').doc(evId).get();
    if (evDoc.exists) {
      const evData = evDoc.data();
      if (evData.status && evData.status !== 'active') {
        try {
          await logAudit({ action: 'ATTENDANCE_REJECTED_EVENT_ENDED', actorId: context.auth && context.auth.uid, resourceId: uid, details: { eventStatus: evData.status, eventId: evId } });
        } catch (e) {}
        return { success: false, message: 'Event has ended. Scans are no longer accepted.' };
      }
    }
  }

  // mark used and log attendance
  await docRef.update({ isUsed: true, usedAt: admin.firestore.FieldValue.serverTimestamp() });
  const attendanceRef = await db.collection('attendance').add({ uid, participantId: obj.participantId, eventId: obj.eventId || eventId || null, scannedBy: scannerId || (context.auth && context.auth.uid) || 'scanner', timestamp: admin.firestore.FieldValue.serverTimestamp() });

  // Audit log
  try {
    await logAudit({
      action: 'ATTENDANCE_MARKED',
      actorId: scannerId || (context.auth && context.auth.uid) || 'scanner',
      resourceId: attendanceRef.id,
      details: { uid, participantId: obj.participantId, eventId: obj.eventId || eventId || null }
    });
  } catch (e) {
    console.warn('Failed to write audit log for attendance:', e.message || e);
  }

  return { success: true, message: 'Entry recorded', attendanceId: attendanceRef.id };
});
