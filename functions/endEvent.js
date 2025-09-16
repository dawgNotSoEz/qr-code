const functions = require('firebase-functions');
const admin = require('firebase-admin');
const db = admin.firestore();
const logAudit = require('./logAudit');

// Callable to end an event and archive its participants and uids
exports.endEvent = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Login required');
  if (!context.auth.token || (context.auth.token.role !== 'admin' && context.auth.token.role !== 'superadmin' && context.auth.token.role !== 'eventadmin')) {
    throw new functions.https.HttpsError('permission-denied', 'Admin only');
  }
  const { eventId } = data || {};
  if (!eventId) throw new functions.https.HttpsError('invalid-argument', 'Missing eventId');

  const eventRef = db.collection('events').doc(eventId);
  const evDoc = await eventRef.get();
  if (!evDoc.exists) throw new functions.https.HttpsError('not-found', 'Event not found');
  const evData = evDoc.data();
  if (evData.status === 'ended' || evData.status === 'archived') {
    throw new functions.https.HttpsError('failed-precondition', 'Event already ended');
  }

  // mark event as ending to avoid concurrent operations
  await eventRef.update({ status: 'ending', endedAt: admin.firestore.FieldValue.serverTimestamp(), endedBy: context.auth.uid });

  // create archived event doc
  const archiveRef = db.collection('archivedEvents').doc(eventId);
  await archiveRef.set({ ...evData, id: eventId, archivedAt: admin.firestore.FieldValue.serverTimestamp(), archivedBy: context.auth.uid });

  // copy participants
  const partSnap = await db.collection('participants').where('eventId', '==', eventId).get();
  let partCount = 0;
  for (const p of partSnap.docs) {
    partCount++;
    await archiveRef.collection('participants').doc(p.id).set(p.data());
  }

  // copy uids and mark original as expired
  const uidsSnap = await db.collection('uids').where('eventId', '==', eventId).get();
  let uidCount = 0;
  for (const u of uidsSnap.docs) {
    uidCount++;
    await archiveRef.collection('uids').doc(u.id).set(u.data());
    await db.collection('uids').doc(u.id).update({ status: 'expired', expiredAt: admin.firestore.FieldValue.serverTimestamp() });
  }

  // Optionally archive attendance - copy then delete if desired
  const attSnap = await db.collection('attendance').where('eventId', '==', eventId).get();
  let attCount = 0;
  for (const a of attSnap.docs) {
    attCount++;
    await archiveRef.collection('attendance').doc(a.id).set(a.data());
  }

  await eventRef.update({ status: 'ended', archivedAt: admin.firestore.FieldValue.serverTimestamp() });

  try {
    await logAudit({ action: 'EVENT_ENDED', actorId: context.auth.uid, resourceId: eventId, details: { partCount, uidCount, attCount } });
  } catch (e) {
    console.warn('Failed to write audit for endEvent', e.message || e);
  }

  return { ok: true, archived: { participants: partCount, uids: uidCount, attendance: attCount } };
});
